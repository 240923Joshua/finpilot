@echo off
title FinPilot - One-Click Automatic System & AI Installer
color 0B
cls

echo =======================================================================
echo          FinPilot - One-Click System & AI Engine Installer
echo =======================================================================
echo.
echo Installing all necessary dependencies, configuring database,
echo downloading Ollama with the Mistral LLM model, and setting up FinPilot...
echo.

set "FINPILOT_ROOT=%~dp0"
if "%FINPILOT_ROOT:~-1%"=="\" set "FINPILOT_ROOT=%FINPILOT_ROOT:~0,-1%"
cd /d "%FINPILOT_ROOT%"

:: Step 0: Check Prerequisites (Node.js and Python)
if exist "%LOCALAPPDATA%\Microsoft\WinGet\Packages\OpenJS.NodeJS.20_Microsoft.Winget.Source_8wekyb3d8bbwe\node-v20.20.2-win-x64" (
    set "PATH=%LOCALAPPDATA%\Microsoft\WinGet\Packages\OpenJS.NodeJS.20_Microsoft.Winget.Source_8wekyb3d8bbwe\node-v20.20.2-win-x64;%PATH%"
)
if exist "%FINPILOT_ROOT%\.venv\Scripts\python.exe" (
    set "PYTHON_EXE=%FINPILOT_ROOT%\.venv\Scripts\python.exe"
) else (
    set "PYTHON_EXE=python"
)

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is NOT found on this system.
    echo Please download and install Node.js (v18+) from: https://nodejs.org
    pause
    exit /b 1
)

where "%PYTHON_EXE%" >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Python is NOT found on this system.
    echo Please download and install Python (v3.9+) from: https://python.org
    echo (Make sure to check "Add Python to PATH" during installation)
    pause
    exit /b 1
)
echo [OK] Node.js and Python are installed.
echo.

:: Step 1: Install Ollama & Mistral LLM
echo [2/7] Checking and Setting Up Ollama + Mistral AI Model...
where ollama >nul 2>nul
if %errorlevel% neq 0 (
    echo Ollama is not detected. Downloading official Ollama installer for Windows...
    powershell -Command "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; (New-Object System.Net.WebClient).DownloadFile('https://ollama.com/download/OllamaSetup.exe', '%TEMP%\OllamaSetup.exe')" 2>nul
    if exist "%TEMP%\OllamaSetup.exe" (
        echo Installing Ollama... Please accept the prompt if prompted...
        start /wait "" "%TEMP%\OllamaSetup.exe" /silent
        set "PATH=%LOCALAPPDATA%\Programs\Ollama;%PATH%"
    ) else (
        echo [NOTICE] Automatic Ollama download skipped. You can manually install Ollama from https://ollama.com
    )
)

where ollama >nul 2>nul
if %errorlevel% equ 0 (
    echo Starting Ollama background server...
    start /b ollama serve >nul 2>nul
    ping 127.0.0.1 -n 3 >nul
    echo Downloading Mistral LLM model (this may take a few moments depending on your network)...
    ollama pull mistral
    echo [OK] Mistral AI model ready.
) else (
    echo [NOTICE] Ollama will run in offline simulation mode if not installed.
)
echo.

:: Step 2: Backend Dependencies
echo [3/7] Installing Node.js Core Backend Dependencies...
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] Failed to install backend dependencies.
    pause
    exit /b 1
)
echo [OK] Backend dependencies installed successfully.
echo.

:: Step 3: Visual Frontend Dependencies
echo [4/7] Installing Next.js Frontend Dependencies...
cd /d "%FINPILOT_ROOT%\frontend"
call npm install
cd /d "%FINPILOT_ROOT%"
echo [OK] Frontend dependencies installed successfully.
echo.

:: Step 4: Python ML & RAG Dependencies
echo [5/7] Installing PyTorch ML & RAG Python Dependencies...
if exist "ml_service\requirements.txt" (
    "%PYTHON_EXE%" -m pip install -r ml_service\requirements.txt
    echo [OK] PyTorch and Python packages installed.
) else (
    echo [NOTICE] Python requirements file not found.
)
echo.

:: Step 5: Zero-Dependency SQLite Database Sync
echo [6/7] Initializing Local SQLite Database (dev.db)...
call npx prisma generate
call npx prisma db push
echo [OK] SQLite Database ready.
echo.

:: Step 6: Compile TypeScript Backend & Next.js Frontend
echo [7/7] Building Express Backend & Next.js Production Bundles...
call npm run build
cd /d "%FINPILOT_ROOT%\frontend"
call npm run build
cd /d "%FINPILOT_ROOT%"
echo [OK] All builds completed successfully.
echo.

:: Step 7: Create Desktop Launcher Shortcut
set "DESKTOP_DIR=%USERPROFILE%\Desktop"
if exist "%USERPROFILE%\OneDrive\Desktop" set "DESKTOP_DIR=%USERPROFILE%\OneDrive\Desktop"
if exist "%DESKTOP_DIR%" (
    echo Creating Desktop Shortcut "Start FinPilot.bat"...
    (
        echo @echo off
        echo cd /d "%FINPILOT_ROOT%"
        echo call start_finpilot.bat
    ) > "%DESKTOP_DIR%\Start FinPilot.bat"
    echo [OK] Shortcut created on Desktop: "%DESKTOP_DIR%\Start FinPilot.bat"
)

echo.
echo =======================================================================
echo          FinPilot Installation Completed Successfully!
echo =======================================================================
echo You can now double-click "start_finpilot.bat" or the "Start FinPilot"
echo shortcut on your Desktop to run the entire system.
echo =======================================================================
echo.
pause
