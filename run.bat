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

echo [1/6] Launching Container Infrastructure (PostgreSQL & Qdrant)...
docker compose up -d 2>nul
if %errorlevel% neq 0 (
    echo [NOTICE] Docker not running or unavailable. Continuing with local mode...
)
echo.

echo [2/6] Starting Local Ollama AI Engine (Llama 3 / Mistral)...
where ollama >nul 2>nul
if %errorlevel% equ 0 (
    start "Ollama Local LLM Engine" cmd /k "ollama serve"
    echo [OK] Ollama service triggered in background.
) else (
    echo [NOTICE] Ollama executable not found on PATH. RAG Chatbot will run in local fallback mode.
)
echo.

echo [3/6] Launching PyTorch Credit Scoring Microservice (Port 8000)...
start "FinPilot ML Microservice" cmd /k "cd /d ""%FINPILOT_ROOT%\ml_service"" && ""%PYTHON_EXE%"" -m uvicorn app:app --host 127.0.0.1 --port 8000 --reload"

echo [4/6] Launching Python RAG LLM Advisor Microservice (Port 8001)...
start "FinPilot RAG Service" cmd /k "cd /d ""%FINPILOT_ROOT%\ml_service"" && ""%PYTHON_EXE%"" -m uvicorn rag_service:app --host 127.0.0.1 --port 8001 --reload"

echo [5/6] Launching Node.js Core Backend Gateway (Port 4000)...
start "FinPilot Core Backend" cmd /k "set ""PATH=%PATH%"" && cd /d ""%FINPILOT_ROOT%"" && npm run dev"

echo [6/6] Launching Next.js Visual UI Dashboard (Port 3000)...
start "FinPilot Visual Frontend" cmd /k "set ""PATH=%PATH%"" && cd /d ""%FINPILOT_ROOT%\frontend"" && npm run dev"

echo.
echo ===================================================
echo     FinPilot Started Successfully!
echo ===================================================
echo  - Visual UI Dashboard : http://localhost:3000/login
echo  - Swagger API Portal   : http://localhost:4000/docs
echo  - Core Backend Health  : http://localhost:4000/health
echo  - PyTorch ML Engine    : http://localhost:8000/health
echo  - Python RAG AI Engine : http://localhost:8001/health
echo ===================================================
echo.

timeout /t 5 >nul
start http://localhost:3000/login
