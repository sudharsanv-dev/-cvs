$headers_base = @{
    "Content-Type" = "application/json"
    "Origin" = "http://localhost:3050"
}

for ($i = 1; $i -le 7; $i++) {
    $idempotency = [guid]::NewGuid().ToString()
    $body = @{
        fullName = "QA Rate Limit Test"
        email = "qa-limit$i@example.com"
        inquiryType = "cloud-delivery"
        message = "Testing hops=0 rate limit with fake headers $i"
        privacyAccepted = $true
        privacyNoticeVersion = "2026-v1"
    } | ConvertTo-Json

    $headers = @{
        "Content-Type" = "application/json"
        "Origin" = "http://localhost:3050"
        "Idempotency-Key" = $idempotency
        "X-Forwarded-For" = "198.51.100.$i"
        "X-Real-IP" = "203.0.113.$i"
    }

    try {
        $resp = Invoke-WebRequest -Uri "http://localhost:3050/api/v1/inquiries" -Method Post -Headers $headers -Body $body -UseBasicParsing
        Write-Host "Request $i with fake IP 198.51.100.$i / 203.0.113.$i -> Status $($resp.StatusCode)"
    } catch {
        $status = $_.Exception.Response.StatusCode.value__
        Write-Host "Request $i with fake IP 198.51.100.$i / 203.0.113.$i -> Status $status"
    }
}
