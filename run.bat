@echo off
title DO-178C / DO-254 Document Generator
setlocal

cls
echo.
echo  ============================================================
echo   DATA PATTERNS (INDIA) LIMITED - Avionics Division
echo   DO-178C / DO-254 Document Generator
echo  ============================================================
echo.

:: ── .env API key setup ──────────────────────────────────────────────────────
if not exist "%~dp0backend\.env" (
    if exist "%~dp0backend\.env.example" (
        echo  [INFO] No .env found - copying .env.example to .env
        copy "%~dp0backend\.env.example" "%~dp0backend\.env" >nul
        echo  [ACTION] IMPORTANT: Open backend\.env and add your API keys before proceeding!
        echo.
        notepad "%~dp0backend\.env"
        echo  Press any key once you have saved your API keys...
        pause >nul
    )
) else (
    echo  [OK] backend\.env found.
)

:: ── Pre-flight checks ─────────────────────────────────────────────────────

where python >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python not found. Install Python 3.10+ and retry.
    pause & exit /b 1
)
echo  [OK] Python found.

where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js not found. Install Node.js 18+ and retry.
    pause & exit /b 1
)
echo  [OK] Node.js found.

where pandoc >nul 2>&1
if errorlevel 1 (
    echo  [INFO] pandoc not found - PDF export may be limited.
    echo         Install from: https://pandoc.org/installing.html
) else (
    echo  [OK] pandoc found - PDF export enabled.
)

python -c "import fastapi, uvicorn" >nul 2>&1
if errorlevel 1 (
    echo  [WAIT] Installing Python packages...
    cd /d %~dp0backend
    pip install -r requirements.txt
    if errorlevel 1 ( echo [ERROR] pip install failed. Run setup.bat first. & pause & exit /b 1 )
    echo  [OK] Python packages installed.
) else (
    :: Always ensure requirements are up to date (picks up new packages like pypdf)
    echo  [WAIT] Checking Python packages...
    cd /d %~dp0backend
    pip install -q -r requirements.txt --break-system-packages >nul 2>&1
)

if not exist "%~dp0frontend\node_modules" (
    echo  [WAIT] Installing Node modules...
    cd /d %~dp0frontend
    npm install
    if errorlevel 1 ( echo [ERROR] npm install failed. Run setup.bat first. & pause & exit /b 1 )
    echo  [OK] Node modules installed.
)

:: ── Clear Vite cache (prevents Windows file-lock errors on restart) ─────────
echo  [WAIT] Clearing Vite cache...
if exist "%~dp0frontend\node_modules\.vite" (
    rmdir /s /q "%~dp0frontend\node_modules\.vite" >nul 2>&1
    echo  [OK] Vite cache cleared.
) else (
    echo  [OK] No stale Vite cache found.
)

echo.
echo  ============================================================
echo   STARTING SERVICES
echo  ============================================================
echo.

:: NOTE: --no-reload avoids Windows file-watcher crashes.
:: Restart run.bat after making code changes.
echo  [1/2] Starting FastAPI backend on http://localhost:8000 ...
start "Backend - FastAPI" cmd /k "cd /d %~dp0backend && python -m uvicorn main:app --port 8000 --host 0.0.0.0"

:: Wait until backend responds (up to 15 s)
echo  [    ] Waiting for backend to be ready...
set /a tries=0
:waitloop
timeout /t 2 /nobreak >nul
python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/api/health')" >nul 2>&1
if not errorlevel 1 goto backend_ok
set /a tries+=1
if %tries% lss 7 goto waitloop
echo  [WARN] Backend health check timed out — check the Backend window for errors.
goto start_frontend

:backend_ok
echo  [OK]  Backend is ready.

:start_frontend
echo  [2/2] Starting React frontend on http://localhost:5173 ...
start "Frontend - Vite" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo  Opening browser in 4 seconds...
timeout /t 4 /nobreak >nul
start http://localhost:5173

echo.
echo  ============================================================
echo   Application Running
echo.
echo    Frontend : http://localhost:5173
echo    Backend  : http://localhost:8000
echo    API Docs : http://localhost:8000/docs
echo.
echo   NOTE: To apply code changes, close the Backend window
echo         and run run.bat again (or restart just the backend).
echo.
echo   Close the two terminal windows to stop.
echo  ============================================================
echo.
endlocal
