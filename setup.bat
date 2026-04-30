@echo off
title DO-178C Document Generator - First-Time Setup
setlocal

echo ============================================================
echo  DO-178C / DO-254 Document Generator - Setup
echo  Data Patterns (India) Limited
echo ============================================================
echo.

:: ── 1. Python deps ──────────────────────────────────────────────────────────
echo [1/3] Installing Python dependencies...
cd /d %~dp0backend
pip install -r requirements.txt
if errorlevel 1 (
    echo ERROR: pip install failed. Make sure Python 3.10+ is installed and on PATH.
    pause
    exit /b 1
)
echo      Python deps installed OK.
echo.

:: ── 2. Node deps ────────────────────────────────────────────────────────────
echo [2/3] Installing Node dependencies...
cd /d %~dp0frontend
npm install
if errorlevel 1 (
    echo ERROR: npm install failed. Make sure Node.js 18+ is installed.
    pause
    exit /b 1
)
echo      Node deps installed OK.
echo.

:: ── 3. Pandoc (optional — required for PDF export) ──────────────────────────
echo [3/3] Checking for pandoc (required for PDF export)...
where pandoc >nul 2>&1
if errorlevel 1 (
    echo      pandoc not found. Attempting to install via winget...
    winget install --id JohnMacFarlane.Pandoc -e --accept-package-agreements --accept-source-agreements
    if errorlevel 1 (
        echo.
        echo      [INFO] winget install failed or not available.
        echo      PDF export will be disabled until pandoc is installed.
        echo      Manual install: https://pandoc.org/installing.html
        echo      Or via Chocolatey:  choco install pandoc
        echo      Or via Scoop:       scoop install pandoc
        echo.
    ) else (
        echo      pandoc installed successfully via winget.
    )
) else (
    for /f "tokens=*" %%v in ('pandoc --version 2^>^&1 ^| findstr /r "pandoc [0-9]"') do (
        echo      %%v found.
    )
    echo      pandoc OK - PDF export enabled.
)
echo.

echo ============================================================
echo  Setup complete!
echo  Run run.bat to start the application.
echo ============================================================
pause
endlocal
