@echo off
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (
  py -3 server.py --configure --open
) else (
  python server.py --configure --open
)
pause
