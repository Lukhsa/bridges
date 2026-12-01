@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Please install Node.js 22 or newer, or use the standalone Isles-and-Bridges.html file.
  pause
  exit /b 1
)
if not exist node_modules call npm ci
if errorlevel 1 goto failure
call npm run build
if errorlevel 1 goto failure
start "" http://127.0.0.1:4173/
node scripts/play.mjs
pause
exit /b 0
:failure
echo The game could not be built. Please check the message above.
pause
exit /b 1
