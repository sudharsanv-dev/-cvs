# Negative startup checks for the API under the production profile (mirrors the CI docker-build job).
#
#  1. Mail not configured                    -> "Production startup failed: inquiry.mail.enabled must be true in production."
#  2. Mail configured, STARTTLS not required -> "SMTP_STARTTLS_REQUIRED must be true under the production profile: ..."
#  3. Control: same as 2 with SMTP_STARTTLS_REQUIRED=true -> startup gets past the mail guard.
#
# No database is needed: Flyway is switched off for these runs only and DB_URL points at a closed local
# port (Hikari connects lazily), so startup reaches the mail guards. The API runs from a temporary
# working directory, so api/.env.local (real credentials) is never imported. No mail is sent.
#
# Usage (repo root):  cd api; .\gradlew.bat bootJar --offline; cd ..; powershell -File tools/test-negative-startup.ps1
param(
    [string]$Jar = "api/build/libs/corporate-inquiry-1.0.0.jar",
    [int]$ApiPort = 8095,
    [int]$TimeoutSeconds = 60
)
$ErrorActionPreference = "Stop"

$jarPath = (Resolve-Path $Jar).Path
$workDir = Join-Path ([System.IO.Path]::GetTempPath()) ("cvs-negative-startup-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $workDir | Out-Null

$guardMissingMail = "Production startup failed: inquiry.mail.enabled must be true in production."
$guardStarttls = "SMTP_STARTTLS_REQUIRED must be true under the production profile: mail could otherwise be sent without encryption if the server does not offer STARTTLS."

$baseEnv = @{
    SPRING_PROFILES_ACTIVE = "production"
    SPRING_FLYWAY_ENABLED  = "false"
    DB_URL                 = "jdbc:mysql://127.0.0.1:1/cvs_negative_startup?connectTimeout=2000"
    DB_USERNAME            = "negative_startup_check"
    DB_PASSWORD            = "not-a-real-password"
    SERVER_PORT            = "$ApiPort"
    MANAGEMENT_SERVER_PORT = "$ApiPort"
    SITE_ORIGINS           = "http://localhost:3050"
}
$mailEnv = @{
    INQUIRY_MAIL_ENABLED = "true"
    INQUIRY_MAIL_FROM    = "inquiries@example.com"
    INQUIRY_MAIL_TO      = "leads@example.com"
    SPRING_MAIL_HOST     = "127.0.0.1"
    SPRING_MAIL_PORT     = "1"
}
# Every variable any case sets; cleared for the cases that do not set it so the caller's shell cannot leak in.
$allNames = @($baseEnv.Keys) + @($mailEnv.Keys) + @("SMTP_STARTTLS_REQUIRED", "SPRING_MAIL_USERNAME", "SPRING_MAIL_PASSWORD")

function Invoke-ApiStartup([string]$name, [hashtable]$vars, [switch]$ExpectStart) {
    $out = Join-Path $workDir "$name-out.log"
    $err = Join-Path $workDir "$name-err.log"
    $saved = @{}
    foreach ($n in $allNames) { $saved[$n] = [Environment]::GetEnvironmentVariable($n, "Process"); [Environment]::SetEnvironmentVariable($n, $null, "Process") }
    foreach ($k in $vars.Keys) { [Environment]::SetEnvironmentVariable($k, $vars[$k], "Process") }
    try {
        # Empty --spring.mail.username/password: no SMTP AUTH and nothing inherited from the environment.
        $proc = Start-Process -FilePath "java" -WorkingDirectory $workDir -NoNewWindow -PassThru `
            -ArgumentList "-jar", "`"$jarPath`"", "--spring.mail.username=", "--spring.mail.password=" `
            -RedirectStandardOutput $out -RedirectStandardError $err
        $null = $proc.Handle # keeps ExitCode available after exit (Windows PowerShell 5.1)
    } finally {
        foreach ($n in $allNames) { [Environment]::SetEnvironmentVariable($n, $saved[$n], "Process") }
    }

    $started = $false
    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    while (-not $proc.HasExited -and (Get-Date) -lt $deadline) {
        Start-Sleep -Milliseconds 500
        if ($ExpectStart -and (Test-Path $out) -and (Select-String -Path $out -SimpleMatch "Started InquiryApplication" -Quiet)) { $started = $true; break }
    }
    if (-not $proc.HasExited) { Stop-Process -Id $proc.Id -Force; $proc.WaitForExit() }
    $combined = (Get-Content $out -Raw -ErrorAction SilentlyContinue) + "`n" + (Get-Content $err -Raw -ErrorAction SilentlyContinue)
    return [pscustomobject]@{ ExitCode = $proc.ExitCode; Started = $started; Output = $combined }
}

$failures = 0
try {
    Write-Host "=== 1. Production startup without mail settings ==="
    $r = Invoke-ApiStartup "missing-mail" $baseEnv
    Write-Host "Exit code: $($r.ExitCode)"
    if ($r.ExitCode -ne 0 -and $r.Output.Contains($guardMissingMail)) {
        Write-Host "OK: $guardMissingMail"
    } else { $failures++; Write-Host "FAILED: expected guard message not found."; Write-Host $r.Output.Substring([Math]::Max(0, $r.Output.Length - 1500)) }

    Write-Host "`n=== 2. Production startup with mail configured but STARTTLS not required ==="
    $r = Invoke-ApiStartup "starttls-not-required" ($baseEnv + $mailEnv)
    Write-Host "Exit code: $($r.ExitCode)"
    if ($r.ExitCode -ne 0 -and $r.Output.Contains($guardStarttls) -and -not $r.Output.Contains("Started InquiryApplication")) {
        Write-Host "OK: $guardStarttls"
    } else { $failures++; Write-Host "FAILED: expected STARTTLS guard message not found."; Write-Host $r.Output.Substring([Math]::Max(0, $r.Output.Length - 1500)) }

    Write-Host "`n=== 3. Control: STARTTLS required passes the mail guard ==="
    $r = Invoke-ApiStartup "starttls-required" ($baseEnv + $mailEnv + @{ SMTP_STARTTLS_REQUIRED = "true" }) -ExpectStart
    if ($r.Started -and -not $r.Output.Contains($guardStarttls) -and -not $r.Output.Contains("Production startup failed")) {
        Write-Host "OK: the API started with SMTP_STARTTLS_REQUIRED=true (stopped again)."
    } else { $failures++; Write-Host "FAILED: the API did not get past the mail guard with SMTP_STARTTLS_REQUIRED=true."; Write-Host $r.Output.Substring([Math]::Max(0, $r.Output.Length - 1500)) }
} finally {
    Remove-Item -Recurse -Force $workDir -ErrorAction SilentlyContinue
}

if ($failures -gt 0) { throw "Negative startup checks failed: $failures" }
Write-Host "`nAll negative startup checks passed."
