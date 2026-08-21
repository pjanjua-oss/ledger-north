@echo off
rem Launches the app on this PC and opens it in the default browser.
rem Double-click this file; leave the window open while you use the app.
rem
rem Note the `|| goto` error handling: `if errorlevel` does not reliably catch a
rem failure from `call npm`, because npm.cmd resets the code on its way out.
setlocal
cd /d "%~dp0"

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
echo   -------------------------------------------
echo   Opening http://localhost:5180 in your browser.
echo.
echo   Keep this window open while you use the app.
echo   Press Ctrl+C, or just close this window, to stop.
echo.

rem --open lets Vite launch the browser once the port is actually listening,
rem which beats guessing with a sleep.
call npm run dev -- --open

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
