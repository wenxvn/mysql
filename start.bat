@echo off
chcp 65001 >nul
setlocal

cd /d "%~dp0"

set DB_HOST=127.0.0.1
set DB_PORT=3306
set DB_USER=root
set DB_PASSWORD=123456
set DB_NAME=campus_club_system
set DB_URL=mysql://%DB_USER%:%DB_PASSWORD%@%DB_HOST%:%DB_PORT%/%DB_NAME%
set SESSION_SECRET=campus-club-system-local-session-secret

echo.
echo ==========================================
echo   Campus Club System - one click start
echo ==========================================
echo.
echo This script uses local MySQL: %DB_HOST%:%DB_PORT% / %DB_USER%.
echo Docker Compose uses 127.0.0.1:3307 / club_admin / club_password. See README.md for details.
echo.

if not exist ".env" (
  echo Creating .env from .env.example
  copy ".env.example" ".env" >nul
)

echo Using local MySQL: %DB_HOST%:%DB_PORT% / %DB_USER%
powershell -NoProfile -ExecutionPolicy Bypass -Command "$path='.env'; $line='DATABASE_URL=%DB_URL%'; $lines=@(); if(Test-Path $path){$lines=Get-Content -LiteralPath $path}; if($lines -match '^DATABASE_URL='){$lines=$lines | ForEach-Object { if($_ -match '^DATABASE_URL='){$line}else{$_} }} else {$lines=@($line)+$lines}; Set-Content -LiteralPath $path -Value $lines -Encoding UTF8"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$path='.env'; $line='SESSION_SECRET=%SESSION_SECRET%'; $lines=@(); if(Test-Path $path){$lines=Get-Content -LiteralPath $path}; if($lines -match '^SESSION_SECRET='){$lines=$lines | ForEach-Object { if($_ -match '^SESSION_SECRET=' -and ($_ -match 'replace-with-a-long-random-secret' -or $_ -match '^SESSION_SECRET=\"?\"?$')){$line}else{$_} }} else {$lines=$lines+@($line)}; Set-Content -LiteralPath $path -Value $lines -Encoding UTF8"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Please install Node.js first.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo npm was not found. Please install Node.js/npm first.
  pause
  exit /b 1
)

where mysql >nul 2>nul
if errorlevel 1 (
  echo MySQL command line client was not found.
  echo Please add MySQL bin directory to PATH, for example:
  echo C:\Program Files\MySQL\MySQL Server 8.0\bin
  pause
  exit /b 1
)

echo Stopping old app servers and project Node processes if they exist...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ports=3000,3001; $processIds=@(); foreach($port in $ports){ $items=Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue; foreach($item in $items){ if($item.OwningProcess -gt 0){ $processIds += [int]$item.OwningProcess } } }; $project=(Get-Location).Path; $nodes=Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'node.exe' -and $_.CommandLine -like ('*' + $project + '*') }; $processIds += ($nodes | ForEach-Object { [int]$_.ProcessId }); $processIds=$processIds | Sort-Object -Unique; foreach($processId in $processIds){ Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue; Write-Host ('Stopped process '+$processId) }; if($processIds.Count -gt 0){ Start-Sleep -Milliseconds 500 }"

if not exist "node_modules" (
  echo Installing dependencies...
  call npm install
  if errorlevel 1 goto fail
)

echo Checking MySQL connection...
mysql --host=localhost --port=%DB_PORT% --user=%DB_USER% --password=%DB_PASSWORD% -e "SELECT 1;" >nul
if errorlevel 1 goto dbfail

echo Creating database if needed...
mysql --host=localhost --port=%DB_PORT% --user=%DB_USER% --password=%DB_PASSWORD% -e "CREATE DATABASE IF NOT EXISTS `%DB_NAME%` DEFAULT CHARACTER SET utf8mb4 DEFAULT COLLATE utf8mb4_unicode_ci;"
if errorlevel 1 goto dbfail

echo Generating Prisma Client...
call npm run prisma:generate
if errorlevel 1 goto fail

echo Pushing database schema...
call npm run db:push
if errorlevel 1 goto dbfail

echo Checking demo data...
call npm run db:seed:if-empty
if errorlevel 1 goto fail

echo Building optimized app...
call npm run build
if errorlevel 1 goto fail

echo.
echo App URL: http://127.0.0.1:3000
echo Navicat local MySQL connection:
echo   Host: %DB_HOST%
echo   Port: %DB_PORT%
echo   User: %DB_USER%
echo   Password: %DB_PASSWORD%
echo   Database: %DB_NAME%
echo.

start "" powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://127.0.0.1:3000'"
call npm run start -- --hostname 127.0.0.1 --port 3000
goto end

:dbfail
echo.
echo Database initialization failed.
echo Current script uses local MySQL:
echo   Host: %DB_HOST%
echo   Port: %DB_PORT%
echo   User: %DB_USER%
echo   Password: %DB_PASSWORD%
echo Please confirm MySQL80 service is running and the password is correct.
pause
exit /b 1

:fail
echo.
echo Start failed. Please check the error above.
pause
exit /b 1

:end
endlocal
