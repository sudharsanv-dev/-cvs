$mysql = "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe"
$envFile = "C:\website\own cvs\api\.env.local"

if (-not (Test-Path $envFile)) { Write-Host "ERROR: $envFile not found." -ForegroundColor Red; exit 1 }
$pwdLine = Get-Content $envFile | Where-Object { $_ -match '^DB_PASSWORD=' } | Select-Object -First 1
$env:MYSQL_PWD = ($pwdLine -split '=', 2)[1]

$sql = @"
SELECT 'cvs_inquiry.inquiry count:' as label, count(*) as cnt FROM cvs_inquiry.inquiry;
SELECT 'cvs_inquiry_test.inquiry count:' as label, count(*) as cnt FROM cvs_inquiry_test.inquiry;
"@

$out = $sql | & $mysql -u cvs_app -h 127.0.0.1 --port=3306 2>&1 | Where-Object { "$_" -notmatch 'Using a password' }
$code = $LASTEXITCODE
$env:MYSQL_PWD = $null; $pwdLine = $null

if ($code -eq 0) {
    $out | ForEach-Object { Write-Host $_ }
} else {
    Write-Host "ERROR: query failed" -ForegroundColor Red
}
