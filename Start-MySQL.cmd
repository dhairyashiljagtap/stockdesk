@echo off
setlocal
cd /d "%~dp0"
set "SPRING_PROFILES_ACTIVE=mysql"
set "DB_USER=stockdesk"
set "DB_URL=jdbc:mysql://localhost:3306/stockdesk"
set "SERVER_ADDRESS=127.0.0.1"
set "PORT=8080"
set "JAR=StockDesk.jar"
if exist "target\stockdesk-1.0.0.jar" set "JAR=target\stockdesk-1.0.0.jar"
if not exist "%JAR%" (
 echo Run mvn clean verify in this folder first.
 pause
 exit /b 1
)
echo StockDesk - Java 21 required. Back up the stockdesk database before first use.
echo The first password is for MySQL user stockdesk. The second is for the manager login.
echo When Started StockDesk appears, open http://localhost:8080
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $env:DB_PASSWORD=[System.Net.NetworkCredential]::new('',(Read-Host 'MySQL stockdesk password' -AsSecureString)).Password; $env:APP_PASSWORD=[System.Net.NetworkCredential]::new('',(Read-Host 'Manager password for this run' -AsSecureString)).Password; if(!$env:DB_PASSWORD -or !$env:APP_PASSWORD){throw 'Both passwords are required'}; java -jar $env:JAR"
pause
