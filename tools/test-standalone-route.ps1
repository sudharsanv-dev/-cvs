# tools/test-standalone-route.ps1
# Exercises standalone Next.js -> Spring Boot API rewrite route, idempotency, and CSP nonces

$ErrorActionPreference = "Stop"

Write-Host "=== 1. Testing Two Independent HTML Responses for Fresh CSP Nonces ==="
$resp1 = Invoke-WebRequest -Uri "http://localhost:3050/about" -Headers @{ "User-Agent" = "TestAgent" } -UseBasicParsing
$csp1 = $resp1.Headers["Content-Security-Policy"]
if ($csp1 -match "nonce-([A-Za-z0-9+/=]+)") {
    $nonce1 = $Matches[1]
    Write-Host "Response 1 Nonce: $nonce1"
} else {
    throw "Failed to extract nonce from Response 1 CSP header"
}

# Verify rendered script in body contains nonce1
if ($resp1.Content -match "nonce=['""]$([regex]::Escape($nonce1))['""]") {
    Write-Host "OK: Response 1 rendered script matches its CSP nonce."
} else {
    throw "Rendered script nonce does not match CSP header nonce!"
}

$resp2 = Invoke-WebRequest -Uri "http://localhost:3050/about" -Headers @{ "User-Agent" = "TestAgent" } -UseBasicParsing
$csp2 = $resp2.Headers["Content-Security-Policy"]
if ($csp2 -match "nonce-([A-Za-z0-9+/=]+)") {
    $nonce2 = $Matches[1]
    Write-Host "Response 2 Nonce: $nonce2"
} else {
    throw "Failed to extract nonce from Response 2 CSP header"
}

if ($nonce1 -ne $nonce2) {
    Write-Host "OK: Two independent HTML responses produced distinct random nonces ($nonce1 != $nonce2)."
} else {
    throw "FAIL: Two requests returned the same nonce!"
}

Write-Host "`n=== 2. Testing Browser-to-API Standalone Rewrite Route & Idempotency ==="

# Payload and unique UUID key
$key = [guid]::NewGuid().ToString()
$payload = @{
    inquiryType = "Oracle Fusion HCM consulting"
    fullName = "Standalone Route Tester"
    email = "tester@example.com"
    message = "Testing standalone proxy route and idempotent replay."
    privacyAccepted = $true
    privacyNoticeVersion = "2026-11"
} | ConvertTo-Json

$headers = @{
    "Content-Type" = "application/json"
    "Idempotency-Key" = $key
    "Origin" = "http://localhost:3050"
}

Write-Host "Sending First Request through Next.js (port 3050) -> Spring Boot (port 8080)..."
$post1 = Invoke-WebRequest -Uri "http://localhost:3050/api/v1/inquiries" -Method POST -Headers $headers -Body $payload -UseBasicParsing
Write-Host "First Response Status: $($post1.StatusCode)"
$body1 = $post1.Content | ConvertFrom-Json
$ref1 = $body1.referenceId
Write-Host "First Receipt Reference ID: $ref1"

if ($post1.StatusCode -ne 201) {
    throw "First submission did not return HTTP 201"
}

Write-Host "Sending Second Request with Identical Key and Payload (Replay)..."
$post2 = Invoke-WebRequest -Uri "http://localhost:3050/api/v1/inquiries" -Method POST -Headers $headers -Body $payload -UseBasicParsing
Write-Host "Second Response Status: $($post2.StatusCode)"
$body2 = $post2.Content | ConvertFrom-Json
$ref2 = $body2.referenceId
Write-Host "Second Receipt Reference ID: $ref2"

if ($post2.StatusCode -ne 201) {
    throw "Second submission did not return HTTP 201"
}

if ($ref1 -eq $ref2) {
    Write-Host "OK: Both submissions returned identical receipt reference ID: $ref1"
} else {
    throw "FAIL: Reference IDs do not match! $ref1 != $ref2"
}

Write-Host "`n=== Standalone Verification Completed Successfully ==="
