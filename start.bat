@echo off
setlocal

cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo [MindGraph] npm was not found. Please install Node.js first.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [MindGraph] Installing dependencies...
  call npm install
  if errorlevel 1 (
    echo [MindGraph] npm install failed.
    pause
    exit /b 1
  )
)

echo [MindGraph] Starting dev server at http://127.0.0.1:1421
start "" "http://127.0.0.1:1421"
call npm run dev -- --host 127.0.0.1 --port 1421

endlocal
