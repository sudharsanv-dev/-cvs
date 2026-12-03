# Local mirror of the CI production smoke journey (.github/workflows/ci.yml, docker-build job):
#   Web (Next.js standalone) -> API (production profile) -> MySQL -> outbox -> SMTP sink over STARTTLS
# with one synthetic inquiry and one idempotent replay (same receipt, 1 inquiry, 1 outbox SENT, 1 email).
#
# SAFETY
# - Use a DISPOSABLE MySQL database only. The script refuses database names that do not end in
#   _test or _smoke, never touches any other database, and needs the credentials from the environment
#   (SMOKE_DB_USERNAME / SMOKE_DB_PASSWORD) - no passwords live in this file.
# - The API runs from a temporary working directory, so api/.env.local (real SMTP credentials) is
#   never imported; SMTP AUTH is off and mail only goes to the local sink (tools/smtp-sink.mjs).
# - The sink requires STARTTLS with a throwaway self-signed certificate generated into a temporary
#   folder and deleted afterwards (never committed).
#
# Prerequisites: api/build/libs/corporate-inquiry-1.0.0.jar (gradlew bootJar), node, openssl
# (Git for Windows ships one), curl.exe, mysql.exe; for the web leg a standalone build whose
# /api/v1 rewrite points at http://localhost:<ApiPort> (or pass -SkipWeb to post to the API directly).
#
# Example:
#   $env:SMOKE_DB_USERNAME = 'cvs_app'; $env:SMOKE_DB_PASSWORD = '<disposable db password>'
#   powershell -File tools/test-e2e-smoke-journey.ps1 -DbName cvs_inquiry_smoke -ResetTestTables -SkipWeb
param(
    [string]$DbHost = "127.0.0.1",
    [int]$DbPort = 3306,
    [string]$DbName = "cvs_inquiry_test",
    [string]$MysqlExe = "",
    [string]$OpenSslExe = "",
    [string]$Jar = "api/build/libs/corporate-inquiry-1.0.0.jar",
    [string]$WebServer = ".next/standalone/server.js",
    [int]$ApiPort = 8095,
    [int]$WebPort = 3050,
    [int]$SinkSmtpPort = 9525,
    [int]$SinkHttpPort = 9526,
    [switch]$SkipWeb,
    [switch]$ResetTestTables
)
$ErrorActionPreference = "Stop"

if ($DbName -notmatch '^[A-Za-z0-9_]+_(test|smoke)$') { throw "Refusing to run against '$DbName': use a disposable database whose name ends in _test or _smoke." }
$dbUser = $env:SMOKE_DB_USERNAME
$dbPass = $env:SMOKE_DB_PASSWORD
if (-not $dbUser -or -not $dbPass) { throw "Set SMOKE_DB_USERNAME and SMOKE_DB_PASSWORD for the disposable database." }

if (-not $MysqlExe) { $MysqlExe = (Get-Command mysql.exe -ErrorAction SilentlyContinue).Source }
if (-not $MysqlExe) { foreach ($c in "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe", "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe") { if (Test-Path $c) { $MysqlExe = $c; break } } }
if (-not $MysqlExe) { throw "mysql.exe not found; pass -MysqlExe." }
if (-not $OpenSslExe) { $OpenSslExe = (Get-Command openssl.exe -ErrorAction SilentlyContinue).Source }
if (-not $OpenSslExe -and (Test-Path "C:\Program Files\Git\usr\bin\openssl.exe")) { $OpenSslExe = "C:\Program Files\Git\usr\bin\openssl.exe" }
if (-not $OpenSslExe) { throw "openssl.exe not found; pass -OpenSslExe." }

$repo = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$jarPath = (Resolve-Path (Join-Path $repo $Jar)).Path
$work = Join-Path ([System.IO.Path]::GetTempPath()) ("cvs-smoke-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $work | Out-Null
$sinkUrl = "http://127.0.0.1:$SinkHttpPort"

function Invoke-Sql([string]$sql) {
    # Password through MYSQL_PWD (not on the command line); the database is always the disposable one.
    $env:MYSQL_PWD = $dbPass
    $ErrorActionPreference = "Continue"
    try { $r = & $MysqlExe -h $DbHost -P $DbPort -u $dbUser -s -N -D $DbName -e $sql 2>&1; $code = $LASTEXITCODE }
    finally { Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue; $ErrorActionPreference = "Stop" }
    if ($code -ne 0) { throw "mysql failed ($code): $sql`n$r" }
    return $r
}

# Starts a process with extra environment variables, restoring the caller's environment afterwards.
function Start-WithEnv([string]$file, [string[]]$arguments, [hashtable]$vars, [string]$name, [string]$cwd) {
    $saved = @{}
    foreach ($k in $vars.Keys) { $saved[$k] = [Environment]::GetEnvironmentVariable($k, "Process"); [Environment]::SetEnvironmentVariable($k, $vars[$k], "Process") }
    try {
        $p = Start-Process -FilePath $file -ArgumentList $arguments -WorkingDirectory $cwd -PassThru -NoNewWindow `
            -RedirectStandardOutput (Join-Path $work "$name.log") -RedirectStandardError (Join-Path $work "$name-err.log")
        $null = $p.Handle
        return $p
    } finally {
        foreach ($k in $vars.Keys) { [Environment]::SetEnvironmentVariable($k, $saved[$k], "Process") }
    }
}

# Polls $check once a second; fails early when the watched process has exited.
function Wait-Until([scriptblock]$check, [int]$seconds, [string]$what, $process = $null, [string]$log = "") {
    for ($i = 0; $i -lt $seconds; $i++) {
        try { if (& $check) { return } } catch { }
        if ($process -and $process.HasExited) {
            $tail = if ($log -and (Test-Path $log)) { (Get-Content $log -Tail 30) -join "`n" } else { "" }
            throw "$what failed: process exited with code $($process.ExitCode)`n$tail"
        }
        Start-Sleep -Seconds 1
    }
    throw "Timed out waiting for $what"
}

$procs = @()
try {
    Write-Host "=== Production smoke journey (database $DbName on ${DbHost}:$DbPort) ==="

    # 1. Throwaway certificate for the sink (CN/SAN smtp-sink, localhost, 127.0.0.1).
    $cert = Join-Path $work "smtp-sink.crt"; $key = Join-Path $work "smtp-sink.key"
    $env:MSYS_NO_PATHCONV = "1"
    $ErrorActionPreference = "Continue" # openssl writes progress to stderr
    & $OpenSslExe req -x509 -newkey rsa:2048 -nodes -days 1 -subj "/CN=smtp-sink" `
        -addext "subjectAltName=DNS:smtp-sink,DNS:localhost,IP:127.0.0.1" -keyout $key -out $cert 2>&1 | Out-Null
    $ErrorActionPreference = "Stop"
    Remove-Item Env:MSYS_NO_PATHCONV -ErrorAction SilentlyContinue
    if (-not (Test-Path $cert)) { throw "openssl did not create the certificate" }

    # 2. SMTP sink with STARTTLS required.
    $procs += Start-WithEnv "node" @("`"$repo\tools\smtp-sink.mjs`"") @{
        SMTP_PORT = "$SinkSmtpPort"; HTTP_PORT = "$SinkHttpPort"; SINK_HOST = "127.0.0.1"
        SINK_TLS_CERT = $cert; SINK_TLS_KEY = $key; SINK_REQUIRE_TLS = "true"
    } "smtp-sink" $repo
    Wait-Until { (Invoke-RestMethod "$sinkUrl/health" -TimeoutSec 2).status -eq "UP" } 20 "SMTP sink" $procs[-1] (Join-Path $work "smtp-sink-err.log")
    $health = Invoke-RestMethod "$sinkUrl/health"
    if ($health.tls -ne "required") { throw "SMTP sink is not in STARTTLS-required mode (tls=$($health.tls))" }
    Write-Host "OK: SMTP sink UP on $SinkSmtpPort with STARTTLS required."

    # Plaintext delivery must be refused with 530.
    $probe = Join-Path $work "plain-probe.eml"
    [System.IO.File]::WriteAllText($probe, "Subject: plaintext probe`r`n`r`nplaintext probe`r`n")
    $ErrorActionPreference = "Continue" # curl reports the expected 530 on stderr
    $plainOut = & curl.exe --silent --show-error --url "smtp://127.0.0.1:$SinkSmtpPort" --mail-from probe@example.com --mail-rcpt leads@example.com --upload-file $probe 2>&1
    $plainExit = $LASTEXITCODE
    $ErrorActionPreference = "Stop"
    if ($plainExit -eq 0 -or -not ("$plainOut" -match "530")) { throw "Sink did not reject a plaintext MAIL FROM with 530 ($plainOut)" }
    if ((Invoke-RestMethod "$sinkUrl/messages").count -ne 0) { throw "Plaintext probe reached the sink" }
    Write-Host "OK: plaintext MAIL FROM rejected with 530."

    # 3. API in the production profile, STARTTLS required, trusting only the throwaway certificate.
    $procs += Start-WithEnv "java" @("-jar", "`"$jarPath`"", "--spring.mail.username=", "--spring.mail.password=") @{
        SPRING_PROFILES_ACTIVE = "production"
        DB_URL = "jdbc:mysql://${DbHost}:$DbPort/${DbName}?characterEncoding=utf8&useSSL=false&allowPublicKeyRetrieval=true"
        DB_USERNAME = $dbUser; DB_PASSWORD = $dbPass
        SERVER_PORT = "$ApiPort"; MANAGEMENT_SERVER_PORT = "$ApiPort"
        SPRING_MAIL_HOST = "127.0.0.1"; SPRING_MAIL_PORT = "$SinkSmtpPort"
        SMTP_STARTTLS_REQUIRED = "true"
        SPRING_SSL_BUNDLE_PEM_SMTPSINK_TRUSTSTORE_CERTIFICATE = "file:" + ($cert -replace '\\', '/')
        SPRING_MAIL_SSL_BUNDLE = "smtpsink"
        INQUIRY_MAIL_ENABLED = "true"
        INQUIRY_MAIL_FROM = "inquiries@cloudvantagesolutions.com"
        INQUIRY_MAIL_TO = "leads@cloudvantagesolutions.com"
        INQUIRY_OUTBOX_DELAY_MS = "1000"
        SITE_ORIGINS = "http://localhost:$WebPort"
        INQUIRY_TRUSTED_PROXIES_HOPS = "0"
    } "api" $work
    Wait-Until { (Invoke-RestMethod "http://127.0.0.1:$ApiPort/api/v1/public/health" -TimeoutSec 2).status -eq "UP" } 90 "API startup" $procs[-1] (Join-Path $work "api.log")
    Write-Host "OK: API UP on $ApiPort (production profile)."

    if ($ResetTestTables) {
        Invoke-Sql "DELETE FROM outbox_event; DELETE FROM inquiry_activity; DELETE FROM inquiry;" | Out-Null
        Write-Host "Reset outbox_event and inquiry in $DbName."
    }
    if ([int](Invoke-Sql "SELECT COUNT(*) FROM inquiry;") -ne 0) { throw "$DbName.inquiry is not empty: use a fresh disposable database or -ResetTestTables." }

    # 4. Web (standalone) unless skipped.
    $base = "http://127.0.0.1:$ApiPort"
    if (-not $SkipWeb) {
        $serverJs = if ([System.IO.Path]::IsPathRooted($WebServer)) { $WebServer } else { Join-Path $repo $WebServer }
        $procs += Start-WithEnv "node" @("`"$serverJs`"") @{
            PORT = "$WebPort"; HOSTNAME = "127.0.0.1"; NODE_ENV = "production"
            SITE_URL = "http://localhost:$WebPort"; SITE_INDEXABLE = "false"; INQUIRY_API_URL = "http://localhost:$ApiPort"
        } "web" (Split-Path $serverJs)
        Wait-Until { (Invoke-WebRequest "http://127.0.0.1:$WebPort/about" -UseBasicParsing -TimeoutSec 5).StatusCode -eq 200 } 60 "web /about" $procs[-1] (Join-Path $work "web-err.log")
        $base = "http://127.0.0.1:$WebPort"
        Write-Host "OK: web UP on $WebPort."
    }

    # 5. One synthetic inquiry + one idempotent replay (same payload as CI).
    $headers = @{ "Idempotency-Key" = [guid]::NewGuid().ToString(); "Origin" = "http://localhost:$WebPort" }
    $payload = '{"inquiryType":"Implementation","serviceInterest":"payroll","originPath":"/services/payroll","fullName":"CI Smoke Tester","email":"ci-smoke@example.com","message":"Testing CI end-to-end production smoke flow.","privacyAccepted":true,"privacyNoticeVersion":"2026-11"}'
    $r1 = Invoke-WebRequest "$base/api/v1/inquiries" -Method POST -Headers $headers -ContentType "application/json" -Body $payload -UseBasicParsing
    if ($r1.StatusCode -ne 201) { throw "First submission returned $($r1.StatusCode)" }
    $ref1 = ($r1.Content | ConvertFrom-Json).referenceId
    $r2 = Invoke-WebRequest "$base/api/v1/inquiries" -Method POST -Headers $headers -ContentType "application/json" -Body $payload -UseBasicParsing
    if ($r2.StatusCode -ne 201) { throw "Replay returned $($r2.StatusCode)" }
    $ref2 = ($r2.Content | ConvertFrom-Json).referenceId
    if (-not $ref1 -or $ref1 -ne $ref2) { throw "Replay receipt mismatch ($ref1 / $ref2)" }
    Write-Host "OK: receipt $ref1 returned twice (idempotent replay)."

    # 6. Outbox -> sink.
    Wait-Until { [int](Invoke-Sql "SELECT COUNT(*) FROM outbox_event WHERE status = 'SENT';") -eq 1 } 30 "outbox SENT"
    $inquiries = [int](Invoke-Sql "SELECT COUNT(*) FROM inquiry;")
    $sent = [int](Invoke-Sql "SELECT COUNT(*) FROM outbox_event WHERE status = 'SENT';")
    if ($inquiries -ne 1 -or $sent -ne 1) { throw "Expected 1 inquiry and 1 outbox SENT, found $inquiries / $sent" }
    Write-Host "OK: inquiry count 1, outbox SENT 1."

    $sink = Invoke-RestMethod "$sinkUrl/messages"
    if ($sink.count -ne 1) { throw "Expected exactly 1 message in the sink, found $($sink.count)" }
    $m = $sink.messages[0]
    if ($m.tls -ne $true) { throw "The notification did not arrive over STARTTLS (tls=$($m.tls))" }
    if (-not ($m.to -contains "<leads@cloudvantagesolutions.com>")) { throw "Unexpected recipients: $($m.to -join ', ')" }
    foreach ($needle in @($ref1, "Interested in: payroll", "Came from: /services/payroll")) {
        if (-not $m.data.Contains($needle)) { throw "Notification is missing '$needle'" }
    }
    Write-Host "OK: exactly 1 notification over STARTTLS ($($m.tlsProtocol)) with the receipt and expected fields."
    Write-Host "`nSMOKE JOURNEY PASSED"
} finally {
    foreach ($p in $procs) { if ($p -and -not $p.HasExited) { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue } }
    Remove-Item -Recurse -Force $work -ErrorAction SilentlyContinue
    Write-Host "Stopped the processes started by this script and removed $work."
}
