@echo off
rem Serves the app over HTTPS on your home network so an iPhone can install it.
rem iOS refuses to register a service worker over plain HTTP, so this is the
rem only way to add the app to the Home Screen from a phone on the same Wi-Fi.
rem
rem Port 5181, not 5180: the desktop launcher serves plain HTTP on 5180, and
rem taking that port would leave the desktop app window loading forever.
setlocal
cd /d "%~dp0"

rem Already serving? Say so and stop, rather than letting Vite abort with a raw
rem "Port 5181 is already in use" stack trace that reads like a crash.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\open-app.ps1" -OnlyIfRunning -NoBrowser -Url "https://localhost:5181"
if not errorlevel 1 goto :alreadyrunning

where npm >nul 2>&1 || goto :nonode

rem node_modules has no package.json of its own; the vite launcher is the thing
rem we actually need, so test for that instead.
if not exist "node_modules\.bin\vite.cmd" (
  echo.
  echo   First run - installing dependencies. This takes a minute.
  echo.
  call npm install || goto :installfailed
)

echo.
echo   Building the app for your phone. Takes about 15 seconds.
echo.
call npm run build || goto :buildfailed

echo.
echo   Personnel Expense Tracker - iPhone mode
echo   ---------------------------------------------------
echo   The https:// address for your phone is printed below.
echo.
echo   On the iPhone, in SAFARI (no other browser can install it):
echo     1. Open that address
echo     2. Certificate warning: Show Details, then visit this website
echo     3. Share button, then Add to Home Screen
echo     4. Open it from the new icon, not from Safari
echo.
echo   Your PC and phone must be on the same Wi-Fi, and this
echo   window must stay open.
echo.
echo   IF THE PHONE CANNOT REACH THE ADDRESS, Windows Firewall is
echo   blocking it. Either answer "Allow access" to the popup, or
echo   run this once in an ADMIN PowerShell:
echo.
echo     New-NetFirewallRule -DisplayName "Expense Tracker" -Direction Inbound
echo       -LocalPort 5181 -Protocol TCP -Action Allow -Profile Private
echo.

rem preview, not dev: this serves the real build with a real service worker,
rem which is what makes the installed app work offline and survive the PC
rem being switched off mid-session.
call npm run preview:https

echo.
echo   Server stopped.
pause
exit /b 0

:alreadyrunning
echo.
echo   The phone server is already running in another window.
echo   On the iPhone, open the https://192.168.x.x:5181/ address
echo   printed in that window.
echo.
pause
exit /b 0

:nonode
echo.
echo   Node.js is not installed, or npm is not on the PATH.
echo   Install Node.js from https://nodejs.org and run this again.
echo.
pause
exit /b 1

:installfailed
echo.
echo   Installing dependencies failed. Check the messages above.
echo.
pause
exit /b 1

:buildfailed
echo.
echo   The build failed. Check the messages above.
echo.
pause
exit /b 1
