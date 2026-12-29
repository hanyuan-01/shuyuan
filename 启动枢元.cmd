@echo off
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Node.js is required. This computer must have node.exe on PATH.
  pause
  exit /b 1
)
powershell.exe -NoProfile -STA -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0apps\personal\personal.ps1"
if errorlevel 1 pause
