@echo off
rem Starts the game and opens it in the browser. Close this window to stop it.
title Happy Happy Christmas Time
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js is missing. Install it from https://nodejs.org and try again.
  pause
  exit /b 1
)

if not exist node_modules\.bin\vite.cmd (
  echo Installing what the game needs. This happens only once.
  call npm install
  if errorlevel 1 (
    echo The installation failed. See the message above.
    pause
    exit /b 1
  )
)

rem The browser keeps saved villages separately for each port, so the game must not move to another one.
call npm run dev -- --open --strictPort
if errorlevel 1 (
  echo.
  echo The game did not start. If port 5173 is in use, it may already be running: http://localhost:5173/
  pause
  exit /b 1
)
