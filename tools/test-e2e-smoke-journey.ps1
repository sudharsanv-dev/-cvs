$ErrorActionPreference = "Stop"

Write-Host "=== Starting End-to-End Production Smoke Journey ==="

# 1. Reset cvs_inquiry_test DB tables
Write-Host "Resetting cvs_inquiry_test tables..."
$dbPass = "jSS7f3MF4b3uPopaDMS3YPAc"
$mysqlPath = "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe"
& $mysqlPath -u cvs_app "-p$dbPass" -e "DELETE FROM cvs_inquiry_test.outbox_event; DELETE FROM cvs_inquiry_test.inquiry;"

# Verify production DB row count before test
$prodCountBefore = & $mysqlPath -u cvs_app "-p$dbPass" -s -N -e "SELECT COUNT(*) FROM cvs_inquiry.inquiry;"
Write-Host "cvs_inquiry row count before test: $prodCountBefore"
if ([int]$prodCountBefore -ne 73) {
    throw "Production DB count is not 73! Aborting for safety."
}

# 2. Start SMTP Sink
Write-Host "Starting Mock SMTP Sink..."
$smtpSinkProc = Start-Process -FilePath "node" -ArgumentList "tools/smtp-sink.mjs" `
    -RedirectStandardOutput "smtp-sink.log" -RedirectStandardError "smtp-sink-err.log" -PassThru
Start-Sleep -Seconds 1

# Check SMTP Sink health
$sinkHealth = Invoke-RestMethod -Uri "http://localhost:1026/health"
Write-Host "SMTP Sink status: $($sinkHealth.status) on port $($sinkHealth.port)"

# 3. Start Spring Boot API in Production Profile
Write-Host "Starting Spring Boot API (production profile)..."
$apiProc = Start-Process -FilePath "java" -ArgumentList `
    "-Dspring.profiles.active=production", `
    "-DDB_URL=jdbc:mysql://localhost:3306/cvs_inquiry_test?characterEncoding=utf8&useSSL=false&allowPublicKeyRetrieval=true", `
    "-Dspring.datasource.url=jdbc:mysql://localhost:3306/cvs_inquiry_test?characterEncoding=utf8&useSSL=false&allowPublicKeyRetrieval=true", `
    "-Dspring.datasource.username=cvs_app", `
    "-Dspring.datasource.password=$dbPass", `
    "-Dserver.port=8080", `
    "-Dmanagement.server.port=8081", `
    "-Dspring.mail.host=127.0.0.1", `
    "-Dspring.mail.port=1025", `
    "-Dinquiry.mail.enabled=true", `
    "-Dinquiry.mail.from=inquiries@cloudvantagesolutions.com", `
    "-Dinquiry.mail.to=leads@cloudvantagesolutions.com", `
    "-Dinquiry.outbox.delay-ms=1000", `
    "-Dsite.origins=http://localhost:3050", `
    "-Dinquiry.trusted-proxies.hops=0", `
    "-jar", "api/build/libs/corporate-inquiry-1.0.0.jar" `
    -RedirectStandardOutput "api-smoke.log" -RedirectStandardError "api-smoke-err.log" -PassThru

Write-Host "Waiting for API to be healthy..."
$apiReady = $false
for ($i = 0; $i -lt 30; $i++) {
    try {
        $health = Invoke-RestMethod -Uri "http://localhost:8080/api/v1/public/health" -TimeoutSec 1
        if ($health.status -eq "UP") {
            $apiReady = $true
            break
        }
    } catch {
        Start-Sleep -Seconds 1
    }
}

if (-not $apiReady) {
    Stop-Process -Id $apiProc.Id -Force
    Stop-Process -Id $smtpSinkProc.Id -Force
    throw "API failed to start or return UP health within 30 seconds"
}
Write-Host "API is UP and healthy!"

# 4. Start Next.js Standalone Server
Write-Host "Starting Next.js Standalone Server on port 3050..."
$env:PORT = "3050"
$env:SITE_URL = "http://localhost:3050"
$env:INQUIRY_API_URL = "http://localhost:8080"
$env:NODE_ENV = "production"

$webProc = Start-Process -FilePath "node" -ArgumentList ".next/standalone/server.js" `
    -RedirectStandardOutput "web-smoke.log" -RedirectStandardError "web-smoke-err.log" -PassThru

Write-Host "Waiting for Next.js to respond..."
$webReady = $false
for ($i = 0; $i -lt 30; $i++) {
    $code = & curl.exe -s -o /dev/null -w "%{http_code}" http://localhost:3050/about
    if ($code -eq "200") {
        $webReady = $true
        break
    }
    Start-Sleep -Seconds 1
}

if (-not $webReady) {
    if (Test-Path "web-smoke-err.log") { Get-Content "web-smoke-err.log" }
    Stop-Process -Id $webProc.Id -Force -ErrorAction SilentlyContinue
    Stop-Process -Id $apiProc.Id -Force -ErrorAction SilentlyContinue
    Stop-Process -Id $smtpSinkProc.Id -Force -ErrorAction SilentlyContinue
    throw "Web server failed to start within 30 seconds"
}
Write-Host "Next.js Web server is UP and responding HTTP 200!"

try {
    # 5. Submit First Inquiry via Standalone Web -> Spring Boot -> DB
    Write-Host "`n--- Step 1: Submitting First Inquiry ---"
    $key = [guid]::NewGuid().ToString()
    $payload = @{
        inquiryType = "Oracle Fusion HCM consulting"
        fullName = "Production Smoke Tester"
        email = "smoke-tester@example.com"
        message = "Testing production profile CI smoke journey with SMTP sink."
        privacyAccepted = $true
        privacyNoticeVersion = "2026-11"
    } | ConvertTo-Json

    $headers = @{
        "Content-Type" = "application/json"
        "Idempotency-Key" = $key
        "Origin" = "http://localhost:3050"
    }

    $resp1 = Invoke-WebRequest -Uri "http://localhost:3050/api/v1/inquiries" -Method POST -Headers $headers -Body $payload -UseBasicParsing
    Write-Host "First Response Status: $($resp1.StatusCode)"
    if ($resp1.StatusCode -ne 201) { throw "First request failed with status $($resp1.StatusCode)" }
    $data1 = $resp1.Content | ConvertFrom-Json
    $refId1 = $data1.referenceId
    Write-Host "First Receipt Reference ID: $refId1"

    # 6. Replay Identical Request (Same Key & Payload)
    Write-Host "`n--- Step 2: Submitting Replay Inquiry (Idempotency Check) ---"
    $resp2 = Invoke-WebRequest -Uri "http://localhost:3050/api/v1/inquiries" -Method POST -Headers $headers -Body $payload -UseBasicParsing
    Write-Host "Second Response Status: $($resp2.StatusCode)"
    if ($resp2.StatusCode -ne 201) { throw "Replay request failed with status $($resp2.StatusCode)" }
    $data2 = $resp2.Content | ConvertFrom-Json
    $refId2 = $data2.referenceId
    Write-Host "Second Receipt Reference ID: $refId2"

    if ($refId1 -ne $refId2) {
        throw "Idempotency replay reference ID mismatch! $refId1 != $refId2"
    }
    Write-Host "OK: Idempotency replay returned identical receipt reference ID."

    # 7. Wait for Outbox Dispatcher (runs every 1000ms)
    Write-Host "`nWaiting for Outbox Dispatcher to deliver event to SMTP Sink..."
    Start-Sleep -Seconds 3

    # 8. Assert Database Row Counts
    Write-Host "`n--- Step 3: Verifying Database Records ---"
    $inquiryCount = & $mysqlPath -u cvs_app "-p$dbPass" -s -N -e "SELECT COUNT(*) FROM cvs_inquiry_test.inquiry;"
    $outboxCount = & $mysqlPath -u cvs_app "-p$dbPass" -s -N -e "SELECT COUNT(*) FROM cvs_inquiry_test.outbox_event;"
    $outboxSentCount = & $mysqlPath -u cvs_app "-p$dbPass" -s -N -e "SELECT COUNT(*) FROM cvs_inquiry_test.outbox_event WHERE status = 'SENT';"

    Write-Host "Inquiries in cvs_inquiry_test: $inquiryCount (expected: 1)"
    Write-Host "Outbox events in cvs_inquiry_test: $outboxCount (expected: 1)"
    Write-Host "Outbox events marked SENT: $outboxSentCount (expected: 1)"

    if ([int]$inquiryCount -ne 1) { throw "Expected exactly 1 inquiry row, found $inquiryCount" }
    if ([int]$outboxCount -ne 1) { throw "Expected exactly 1 outbox event row, found $outboxCount" }
    if ([int]$outboxSentCount -ne 1) { throw "Expected exactly 1 outbox event marked SENT, found $outboxSentCount" }

    # 9. Assert SMTP Sink Messages
    Write-Host "`n--- Step 4: Verifying SMTP Sink Receipt ---"
    $sinkData = Invoke-RestMethod -Uri "http://localhost:1026/messages"
    Write-Host "Messages received by SMTP sink: $($sinkData.count) (expected: 1)"

    if ($sinkData.count -ne 1) {
        throw "Expected exactly 1 message delivered to SMTP sink, found $($sinkData.count)"
    }

    $msg = $sinkData.messages[0]
    Write-Host "Recipient: $($msg.to -join ', ')"
    Write-Host "Subject in email content: $($msg.data -match 'Subject:.*' | Out-Null; $Matches[0])"
    Write-Host "OK: Exactly 1 email delivered to SMTP sink despite replay!"

    # 10. Check Production DB untouched
    $prodCountAfter = & $mysqlPath -u cvs_app "-p$dbPass" -s -N -e "SELECT COUNT(*) FROM cvs_inquiry.inquiry;"
    Write-Host "`nProduction DB cvs_inquiry row count after test: $prodCountAfter (expected: 73)"
    if ([int]$prodCountAfter -ne 73) {
        throw "CRITICAL: Production DB cvs_inquiry was modified! Count: $prodCountAfter"
    }

    Write-Host "`n========================================================"
    Write-Host "E2E SMOKE JOURNEY PASSED ALL ASSERTIONS SUCCESSFULLY!"
    Write-Host "========================================================"

} finally {
    Write-Host "`nCleaning up processes..."
    Stop-Process -Id $webProc.Id -Force -ErrorAction SilentlyContinue
    Stop-Process -Id $apiProc.Id -Force -ErrorAction SilentlyContinue
    Stop-Process -Id $smtpSinkProc.Id -Force -ErrorAction SilentlyContinue
    Write-Host "All processes stopped."
}
