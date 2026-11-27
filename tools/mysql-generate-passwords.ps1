<#
  Generates strong random passwords for the LOCAL development MySQL and applies them.
    api\.env.local       DB_URL / DB_USERNAME / DB_PASSWORD  (app user cvs_app, used by the API)
    api\.env.root.local  ROOT_PASSWORD                       (keep in a password manager, then you may delete it)
  Both files are git-ignored (.env*.local). Passwords are never printed.
#>
$mysql    = "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe"
$appFile  = "C:\website\own cvs\api\.env.local"
$rootFile = "C:\website\own cvs\api\.env.root.local"

function New-RandomPassword([int]$length = 24) {
  $chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789".ToCharArray()
  $bytes = New-Object byte[] ($length * 4)
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  $rng.GetBytes($bytes)
  -join (0..($length - 1) | ForEach-Object { $chars[[BitConverter]::ToUInt32($bytes, $_ * 4) % $chars.Length] })
}

try {
  "SELECT 1;" | & $mysql -u root -h 127.0.0.1 --port=3306 *> $null
  if ($LASTEXITCODE -ne 0) { throw "Root already has a password or MySQL is not running. Nothing changed." }

  $rootPw = New-RandomPassword
  $appPw  = New-RandomPassword

  $sql = "CREATE USER IF NOT EXISTS 'cvs_app'@'localhost' IDENTIFIED BY '$appPw';`n" +
         "GRANT ALL PRIVILEGES ON cvs_inquiry.* TO 'cvs_app'@'localhost';`n" +
         "ALTER USER 'root'@'localhost' IDENTIFIED BY '$rootPw';`n" +
         "FLUSH PRIVILEGES;`n"
  $out = $sql | & $mysql -u root -h 127.0.0.1 --port=3306 2>&1
  $code = $LASTEXITCODE; $sql = $null
  if ($code -ne 0) { throw "MySQL error: $(($out | ForEach-Object { "$_" }) -join ' ')" }

  Set-Content -Path $appFile -Encoding ascii -Value @(
    "DB_URL=jdbc:mysql://localhost:3306/cvs_inquiry",
    "DB_USERNAME=cvs_app",
    "DB_PASSWORD=$appPw"
  )
  Set-Content -Path $rootFile -Encoding ascii -Value @(
    "# Local MySQL root password (development only). Copy it to a password manager, then you may delete this file.",
    "ROOT_PASSWORD=$rootPw"
  )
  $rootPw = $null; $appPw = $null
  "OK"
}
catch {
  "ERROR: $($_.Exception.Message)"
  exit 1
}
