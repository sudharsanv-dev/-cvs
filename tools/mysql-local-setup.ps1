<#
  One-time LOCAL MySQL 8.4 setup for the Cloud Vantage website (development only).

  What it does:
    1. Creates C:\ProgramData\MySQL\MySQL Server 8.4\my.ini (port 3306, localhost only, utf8mb4)
    2. Initializes the data folder
    3. Installs and starts the Windows service "MySQL84" (starts automatically with Windows)
    4. Asks YOU for two new passwords (typed hidden, never printed or saved in this script):
         - MySQL root password
         - app password for user cvs_app
    5. Creates database cvs_inquiry and user cvs_app@localhost (rights on cvs_inquiry only)
    6. Writes C:\website\own cvs\api\.env.local (git-ignored) with DB_URL / DB_USERNAME / DB_PASSWORD

  Run once, in PowerShell **as Administrator**:
    powershell -ExecutionPolicy Bypass -File "C:\website\own cvs\tools\mysql-local-setup.ps1"
#>

$ErrorActionPreference = "Stop"

$base     = "C:\Program Files\MySQL\MySQL Server 8.4"
$bin      = Join-Path $base "bin"
$progData = "C:\ProgramData\MySQL\MySQL Server 8.4"
$dataDir  = Join-Path $progData "Data"
$ini      = Join-Path $progData "my.ini"
$service  = "MySQL84"
$envFile  = "C:\website\own cvs\api\.env.local"

function Read-NewPassword([string]$label) {
  while ($true) {
    $a = Read-Host "Enter new $label password" -AsSecureString
    $b = Read-Host "Repeat $label password" -AsSecureString
    $pa = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($a))
    $pb = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($b))
    if ($pa -ne $pb) { Write-Host "Passwords do not match. Try again." -ForegroundColor Yellow; continue }
    if ($pa.Length -lt 8) { Write-Host "Use at least 8 characters." -ForegroundColor Yellow; continue }
    if ($pa -match '[\s#"''\\]') { Write-Host "Please avoid spaces, #, quotes and backslashes (they break the .env file)." -ForegroundColor Yellow; continue }
    return $pa
  }
}

# --- 0. Safety checks -------------------------------------------------------
$principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  throw "Please run this script in PowerShell as Administrator."
}
if (-not (Test-Path (Join-Path $bin "mysqld.exe"))) { throw "MySQL 8.4 is not installed at $base" }
if (Test-Path $envFile) { throw "$envFile already exists, so setup was already completed. Nothing changed." }

# mysqld/mysql print normal progress to stderr; in Windows PowerShell 5.1 that must
# not stop the script. Native commands are checked via $LASTEXITCODE instead.
$ErrorActionPreference = "Continue"

# --- 1. Config file -----------------------------------------------------------
New-Item -ItemType Directory -Force -Path $progData | Out-Null
@"
[mysqld]
basedir="$($base -replace '\\','/')"
datadir="$($dataDir -replace '\\','/')"
port=3306
bind-address=127.0.0.1
character-set-server=utf8mb4
collation-server=utf8mb4_0900_ai_ci

[client]
port=3306
"@ | Set-Content -Path $ini -Encoding ascii
Write-Host "1/6 Config written: $ini"

# --- 2. Initialize data folder (root starts with NO password, localhost only) --
if (Test-Path (Join-Path $dataDir "mysql")) {
  Write-Host "2/6 Data folder already initialized (skipped)"
} else {
  & (Join-Path $bin "mysqld.exe") "--defaults-file=$ini" --initialize-insecure --console
  if ($LASTEXITCODE -ne 0) { throw "mysqld --initialize failed (exit $LASTEXITCODE)" }
  Write-Host "2/6 Data folder initialized"
}

# --- 3. Windows service ---------------------------------------------------------
if (Get-Service -Name $service -ErrorAction SilentlyContinue) {
  Write-Host "3/6 Service $service already exists (skipped install)"
} else {
  & (Join-Path $bin "mysqld.exe") --install $service "--defaults-file=$ini"
  if ($LASTEXITCODE -ne 0) { throw "Service install failed (exit $LASTEXITCODE)" }
}
Set-Service -Name $service -StartupType Automatic
Start-Service $service -ErrorAction Stop
Start-Sleep -Seconds 3
if ((Get-Service $service).Status -ne "Running") { throw "Service $service did not start. See the .err file in $dataDir" }
Write-Host "3/6 Service $service installed and running"

# Root must still have no password at this point; otherwise setup was done before.
"SELECT 1;" | & (Join-Path $bin "mysql.exe") -u root -h 127.0.0.1 --port=3306 *> $null
if ($LASTEXITCODE -ne 0) { throw "Cannot log in as root without a password. Root was probably already set up; nothing else changed." }

# --- 4. Passwords (typed by you, hidden) ---------------------------------------
$rootPw = Read-NewPassword "MySQL root"
$appPw  = Read-NewPassword "app (cvs_app)"

# --- 5. Database, app user, then lock root -----------------------------------
$sql = @"
CREATE DATABASE IF NOT EXISTS cvs_inquiry CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'cvs_app'@'localhost' IDENTIFIED BY '$appPw';
GRANT ALL PRIVILEGES ON cvs_inquiry.* TO 'cvs_app'@'localhost';
ALTER USER 'root'@'localhost' IDENTIFIED BY '$rootPw';
FLUSH PRIVILEGES;
"@
# SQL goes through stdin, so passwords never appear on a command line.
$sql | & (Join-Path $bin "mysql.exe") -u root -h 127.0.0.1 --port=3306
if ($LASTEXITCODE -ne 0) { throw "Creating database/user failed" }
Write-Host "5/6 Database cvs_inquiry and user cvs_app created; root password set"

# --- 6. Local env file for the API (git-ignored by .env*.local) --------------
New-Item -ItemType Directory -Force -Path (Split-Path $envFile) | Out-Null
@"
DB_URL=jdbc:mysql://localhost:3306/cvs_inquiry
DB_USERNAME=cvs_app
DB_PASSWORD=$appPw
"@ | Set-Content -Path $envFile -Encoding ascii
Write-Host "6/6 Wrote $envFile (private, not committed)"

$rootPw = $null; $appPw = $null; $sql = $null
Write-Host ""
Write-Host "Done. Keep your root password somewhere safe (e.g. a password manager)." -ForegroundColor Green
