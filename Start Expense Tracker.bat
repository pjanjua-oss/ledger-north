@echo off
rem Launches the app on this PC and opens it in the default browser.
rem Double-click this file; leave the window open while you use the app.
rem
rem Note the `|| goto` error handling: `if errorlevel` does not reliably catch a
rem failure from `call npm`, because npm.cmd resets the code on its way out.
setlocal
cd /d "%~dp0"

rem Already running? Just show the window. Without this, a second click hits
rem strictPort, dies with "port 5180 is already in use", and looks broken even
rem though the app is up and fine.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\open-app.ps1" -OnlyIfRunning
if not errorlevel 1 exit /b 0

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
echo   Personnel Expense Tracker
echo   ---------------------------------------------------
echo   The app is opening in its own window.
echo.
echo   THIS WINDOW IS THE APP'S ENGINE. Minimise it, but
echo   leave it running. Closing it shuts the app down.
echo.

rem Opening the browser is delegated to a helper that waits for the port and
rem then launches a chrome-less app window; Vite's own --open would drop the app
rem into a tab with an address bar.
start "" powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0scripts\open-app.ps1"

call npm run dev

echo.
echo   Server stopped.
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
