@echo off
title PJ Business Suite Canada
set PATH=C:\Program Files\nodejs;%PATH%
cd /d "%~dp0"
echo Starting PJ Business Suite Canada... this window must stay open while the app is running.
call npm run dev
pause
