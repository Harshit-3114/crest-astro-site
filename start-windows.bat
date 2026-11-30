@echo off
setlocal
cd /d "%~dp0"

echo ========================================
echo Crest Automotive Care - Astro Website
echo ========================================

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install Node.js 22.23.4+ LTS from https://nodejs.org/ and run this file again.
  pause
  exit /b 1
)

REM The project uses pnpm (see package.json "packageManager"). corepack
REM ships with Node.js and installs the pinned pnpm version for us.
where corepack >nul 2>nul
if errorlevel 1 (
  echo corepack was not found. It ships with Node.js 22. Install Node.js 22.23.4+ and run this file again.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Installing dependencies...
  call corepack pnpm install
  if errorlevel 1 (
    echo Dependency installation failed.
    pause
    exit /b 1
  )
)

echo Starting the website at http://localhost:4321
call corepack pnpm run dev

if errorlevel 1 (
  echo.
  echo The Astro server stopped with an error.
  pause
)
endlocal
