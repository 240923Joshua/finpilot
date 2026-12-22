@echo off
title Launching FinPilot...
color 0A
cls

echo =======================================================================
echo              Starting FinPilot Financial Engine
echo =======================================================================
echo.
echo Launching all microservices in the background...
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

:: Stop any previous stale instances
taskkill /F /IM node.exe 2>nul
taskkill /F /IM python.exe 2>nul

:: 1. Launch Ollama Engine if installed
where ollama >nul 2>nul
if %errorlevel% equ 0 (
    echo  + Launching Ollama Local LLM Engine...
    powershell -NoProfile -WindowStyle Hidden -Command "Start-Process -FilePath 'ollama' -ArgumentList 'serve' -WindowStyle Hidden"
)

:: 2. Launch PyTorch ML Credit Scoring Engine
echo  + Launching PyTorch Credit Scoring Microservice on Port 8000...
powershell -NoProfile -WindowStyle Hidden -Command "Start-Process -FilePath '%PYTHON_EXE%' -ArgumentList '-m uvicorn app:app --host 0.0.0.0 --port 8000' -WorkingDirectory '%FINPILOT_ROOT%\ml_service' -WindowStyle Hidden"

:: 3. Launch Python RAG AI Service
echo  + Launching Python RAG AI Microservice on Port 8001...
powershell -NoProfile -WindowStyle Hidden -Command "Start-Process -FilePath '%PYTHON_EXE%' -ArgumentList '-m uvicorn rag_service:app --host 0.0.0.0 --port 8001' -WorkingDirectory '%FINPILOT_ROOT%\ml_service' -WindowStyle Hidden"

:: 4. Launch Node.js Core Backend Gateway
echo  + Launching Express Core Backend Gateway on Port 4000...
powershell -NoProfile -WindowStyle Hidden -Command "Start-Process -FilePath 'node' -ArgumentList 'dist/index.js' -WorkingDirectory '%FINPILOT_ROOT%' -WindowStyle Hidden"

:: 5. Launch Next.js Visual UI
echo  + Launching Next.js Visual Frontend on Port 3000...
powershell -NoProfile -WindowStyle Hidden -Command "Start-Process -FilePath 'cmd.exe' -ArgumentList '/c npm run dev' -WorkingDirectory '%FINPILOT_ROOT%\frontend' -WindowStyle Hidden"

echo.
echo =======================================================================
echo              FinPilot Started Successfully!
echo =======================================================================
echo  - Visual UI Dashboard : http://localhost:3000/login
echo  - Core Backend API    : http://localhost:4000
echo  - PyTorch ML Service  : http://localhost:8000
echo  - RAG AI Microservice : http://localhost:8001
echo =======================================================================
echo Opening FinPilot Login in your default browser...
echo.

ping 127.0.0.1 -n 4 >nul
start http://localhost:3000/login
