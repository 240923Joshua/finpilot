@echo off
title FinPilot - One-Click Full Stack Launcher
color 0A

echo ===================================================
echo       FinPilot Complete Platform Launcher
echo ===================================================
echo.

set "FINPILOT_ROOT=%~dp0"
if "%FINPILOT_ROOT:~-1%"=="\" set "FINPILOT_ROOT=%FINPILOT_ROOT:~0,-1%"
cd /d "%FINPILOT_ROOT%"

if exist "%LOCALAPPDATA%\Microsoft\WinGet\Packages\OpenJS.NodeJS.20_Microsoft.Winget.Source_8wekyb3d8bbwe\node-v20.20.2-win-x64" (
    set "PATH=%LOCALAPPDATA%\Microsoft\WinGet\Packages\OpenJS.NodeJS.20_Microsoft.Winget.Source_8wekyb3d8bbwe\node-v20.20.2-win-x64;%PATH%"
)
if exist "%FINPILOT_ROOT%\.venv\Scripts\python.exe" (
    set "PYTHON_EXE=%FINPILOT_ROOT%\.venv\Scripts\python.exe"
) else (
    set "PYTHON_EXE=python"
)

if not exist "%FINPILOT_ROOT%\logs" mkdir "%FINPILOT_ROOT%\logs"

echo [1/6] Launching Container Infrastructure (PostgreSQL & Qdrant)...
docker compose up -d >nul 2>&1
if %errorlevel% neq 0 (
    echo [NOTICE] Docker not running or unavailable. Continuing with local mode...
)
echo.

:: Stop any stale instances before starting fresh
taskkill /F /IM node.exe >nul 2>&1
taskkill /F /IM python.exe >nul 2>&1

echo [2/6] Starting Local Ollama AI Engine (Mistral)...
where ollama >nul 2>nul
if %errorlevel% equ 0 (
    wscript.exe "%FINPILOT_ROOT%\run_background.vbs" "ollama serve > ""%FINPILOT_ROOT%\logs\ollama.log"" 2>&1"
    echo [OK] Ollama service running in background.
) else (
    echo [NOTICE] Ollama executable not found on PATH. RAG Chatbot will run in local fallback mode.
)

echo [3/6] Launching PyTorch Credit Scoring Microservice (Port 8000)...
wscript.exe "%FINPILOT_ROOT%\run_background.vbs" "cd /d ""%FINPILOT_ROOT%\ml_service"" && ""%PYTHON_EXE%"" -m uvicorn app:app --host 127.0.0.1 --port 8000 > ""%FINPILOT_ROOT%\logs\ml_service.log"" 2>&1"

echo [4/6] Launching Python RAG LLM Advisor Microservice (Port 8001)...
wscript.exe "%FINPILOT_ROOT%\run_background.vbs" "cd /d ""%FINPILOT_ROOT%\ml_service"" && ""%PYTHON_EXE%"" -m uvicorn rag_service:app --host 127.0.0.1 --port 8001 > ""%FINPILOT_ROOT%\logs\rag_service.log"" 2>&1"

echo [5/6] Launching Node.js Core Backend Gateway (Port 4000)...
wscript.exe "%FINPILOT_ROOT%\run_background.vbs" "cd /d ""%FINPILOT_ROOT%"" && npm run dev > ""%FINPILOT_ROOT%\logs\backend.log"" 2>&1"

echo [6/6] Launching Next.js Visual UI Dashboard (Port 3000)...
wscript.exe "%FINPILOT_ROOT%\run_background.vbs" "cd /d ""%FINPILOT_ROOT%\frontend"" && npm run dev > ""%FINPILOT_ROOT%\logs\frontend.log"" 2>&1"

echo.
echo Waiting for Visual UI on port 3000...
for /L %%i in (1,1,15) do (
    netstat -ano | findstr ":3000 " | findstr "LISTENING" >nul 2>&1
    if not errorlevel 1 goto :ready
    ping 127.0.0.1 -n 2 >nul
)
:ready

echo ===================================================
echo     FinPilot Started Successfully in Background!
echo ===================================================
echo  - Visual UI Dashboard : http://localhost:3000/login
echo  - Swagger API Portal   : http://localhost:4000/docs
echo  - Core Backend Health  : http://localhost:4000/health
echo  - PyTorch ML Engine    : http://localhost:8000/health
echo  - Python RAG AI Engine : http://localhost:8001/health
echo  - Service Logs         : %FINPILOT_ROOT%\logs\
echo ===================================================
echo.

start http://localhost:3000/login
