@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 22.12 or newer, then open this file again.
  pause
  exit /b 1
)

if not exist "node_modules\vite\bin\vite.js" (
  where pnpm.cmd >nul 2>nul
  if errorlevel 1 (
    call npm.cmd install
  ) else (
    call pnpm.cmd install --frozen-lockfile
  )
  if errorlevel 1 (
    echo Dependency installation failed.
    pause
    exit /b 1
  )
)

node "node_modules\vite\bin\vite.js" --host 127.0.0.1 --port 5173 --strictPort --open
if errorlevel 1 pause
