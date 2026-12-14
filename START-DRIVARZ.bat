@echo off
title DRIVARZ — Acting Driver Platform
echo ============================================
echo   DRIVARZ.COM / DRIVARZ.IN — Local Preview
echo ============================================
echo.

where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
  echo [ERROR] Node.js is not installed. Please install Node.js LTS from https://nodejs.org/
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Installing packages for first-time run...
  call npm install
  if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
)

echo.
echo Starting DRIVARZ app at http://localhost:3000 ...
echo Keep this window open while previewing!
echo Demo Login: admin@drivarz.demo / Admin@123
echo.
start "" /b cmd /c "timeout /t 4 >nul & start http://localhost:3000"
call npm run dev
pause
