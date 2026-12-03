<#
  Creates a SEPARATE test database so automated tests never touch real inquiries.
    - database cvs_inquiry_test (utf8mb4)
    - grants cvs_app rights on cvs_inquiry_test only
  Reads the root password from api\.env.root.local and never prints it.
  Run it yourself:  powershell -ExecutionPolicy Bypass -File "C:\website\own cvs\tools\mysql-create-test-db.ps1"
#>
$mysql    = "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe"
$rootFile = "C:\website\own cvs\api\.env.root.local"

if (-not (Test-Path $rootFile)) { Write-Host "ERROR: $rootFile not found." -ForegroundColor Red; exit 1 }
$line = Get-Content $rootFile | Where-Object { $_ -match '^ROOT_PASSWORD=' } | Select-Object -First 1
$env:MYSQL_PWD = ($line -split '=', 2)[1]

$sql = @"
CREATE DATABASE IF NOT EXISTS cvs_inquiry_test CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
GRANT ALL PRIVILEGES ON cvs_inquiry_test.* TO 'cvs_app'@'localhost';
FLUSH PRIVILEGES;
"@
$out = $sql | & $mysql -u root -h 127.0.0.1 --port=3306 2>&1 | Where-Object { "$_" -notmatch 'Using a password' }
$code = $LASTEXITCODE
$env:MYSQL_PWD = $null; $line = $null

if ($code -eq 0) { Write-Host "OK: cvs_inquiry_test created; cvs_app can use it." -ForegroundColor Green }
else { Write-Host ("ERROR: " + (($out | ForEach-Object { "$_" }) -join ' ')) -ForegroundColor Red; exit 1 }
