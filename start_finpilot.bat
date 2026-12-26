@echo off
title Launching FinPilot...
color 0A
cls

echo =======================================================================
echo              Starting FinPilot Financial Engine
echo =======================================================================
echo.
echo Launching all microservices silently in the background...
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

:: Stop any previous stale instances
taskkill /F /IM node.exe >nul 2>&1
taskkill /F /IM python.exe >nul 2>&1

:: 1. Launch Ollama Engine if installed
where ollama >nul 2>nul
if %errorlevel% equ 0 (
    echo  + Launching Ollama Local LLM Engine...
    wscript.exe "%FINPILOT_ROOT%\run_background.vbs" "ollama serve > ""%FINPILOT_ROOT%\logs\ollama.log"" 2>&1"
)

:: 2. Launch PyTorch ML Credit Scoring Engine
echo  + Launching PyTorch Credit Scoring Microservice on Port 8000...
wscript.exe "%FINPILOT_ROOT%\run_background.vbs" "cd /d ""%FINPILOT_ROOT%\ml_service"" && ""%PYTHON_EXE%"" -m uvicorn app:app --host 0.0.0.0 --port 8000 > ""%FINPILOT_ROOT%\logs\ml_service.log"" 2>&1"

:: 3. Launch Python RAG AI Service
echo  + Launching Python RAG AI Microservice on Port 8001...
wscript.exe "%FINPILOT_ROOT%\run_background.vbs" "cd /d ""%FINPILOT_ROOT%\ml_service"" && ""%PYTHON_EXE%"" -m uvicorn rag_service:app --host 0.0.0.0 --port 8001 > ""%FINPILOT_ROOT%\logs\rag_service.log"" 2>&1"

:: 4. Launch Node.js Core Backend Gateway
echo  + Launching Express Core Backend Gateway on Port 4000...
wscript.exe "%FINPILOT_ROOT%\run_background.vbs" "cd /d ""%FINPILOT_ROOT%"" && node dist/index.js > ""%FINPILOT_ROOT%\logs\backend.log"" 2>&1"

:: 5. Launch Next.js Visual UI
echo  + Launching Next.js Visual Frontend on Port 3000...
wscript.exe "%FINPILOT_ROOT%\run_background.vbs" "cd /d ""%FINPILOT_ROOT%\frontend"" && npm run dev > ""%FINPILOT_ROOT%\logs\frontend.log"" 2>&1"

echo.
echo Waiting for Visual UI on port 3000...
for /L %%i in (1,1,15) do (
    netstat -ano | findstr ":3000 " | findstr "LISTENING" >nul 2>&1
    if not errorlevel 1 goto :ready
    ping 127.0.0.1 -n 2 >nul
)
:ready

echo =======================================================================
echo              FinPilot Started Successfully!
echo =======================================================================
echo  - Visual UI Dashboard : http://localhost:3000/login
echo  - Core Backend API    : http://localhost:4000
echo  - PyTorch ML Service  : http://localhost:8000
echo  - RAG AI Microservice : http://localhost:8001
echo  - Logs                : %FINPILOT_ROOT%\logs\
echo =======================================================================
echo Opening FinPilot Login in your default browser...
echo.

start http://localhost:3000/login
