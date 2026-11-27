$ErrorActionPreference = "Continue"

Write-Host "=== Negative Smoke Test: Production Startup Without Mail Settings ==="

# Local app password comes from api\.env.local (git-ignored). Never hard-code it here.
$envFile = Join-Path $PSScriptRoot "..\api\.env.local"
if (-not (Test-Path $envFile)) { Write-Host "ERROR: $envFile not found." -ForegroundColor Red; exit 1 }
$dbPassword = ((Get-Content $envFile | Where-Object { $_ -match '^DB_PASSWORD=' } | Select-Object -First 1) -split '=', 2)[1]

$proc = Start-Process -FilePath "java" -ArgumentList `
    "-Dspring.profiles.active=production", `
    "-Dspring.datasource.url=jdbc:mysql://localhost:3306/cvs_inquiry_test?characterEncoding=utf8&useSSL=false&allowPublicKeyRetrieval=true", `
    "-Dspring.datasource.username=cvs_app", `
    "-Dspring.datasource.password=$dbPassword", `
    "-Dserver.port=8089", `
    "-jar", "api/build/libs/corporate-inquiry-1.0.0.jar" `
    -NoNewWindow -PassThru `
    -RedirectStandardError "api-negative-startup-err.log" `
    -RedirectStandardOutput "api-negative-startup-out.log"

$finished = $proc.WaitForExit(15000)

Write-Host "Process Finished:" $finished
Write-Host "Process Exit Code:" $proc.ExitCode

$out = ""
if (Test-Path "api-negative-startup-out.log") {
    $out = Get-Content "api-negative-startup-out.log" -Raw
}
$err = ""
if (Test-Path "api-negative-startup-err.log") {
    $err = Get-Content "api-negative-startup-err.log" -Raw
}

$combined = "$out`n$err"

if ($proc.ExitCode -ne 0 -and $combined -match "Production startup failed: inquiry\.mail\.enabled must be true in production") {
    Write-Host "SUCCESS: Application failed fast at startup with expected exception:"
    Write-Host "Production startup failed: inquiry.mail.enabled must be true in production."
} else {
    Write-Host "Combined output tail:"
    Write-Host ($combined.Substring([Math]::Max(0, $combined.Length - 1000)))
    throw "Negative smoke test failed: application did not exit with expected failure!"
}

Remove-Item -Force "api-negative-startup-*.log" -ErrorAction SilentlyContinue
