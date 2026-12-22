@echo off
title Stopping FinPilot...
color 0C
cls

echo =======================================================================
echo                     Stopping FinPilot Services...
echo =======================================================================
echo.

taskkill /F /IM node.exe 2>nul
if %errorlevel% equ 0 (
    echo  [OK] Node.js Core Backend & Next.js Frontend stopped.
) else (
    echo  [OK] No active Node.js processes found.
)

taskkill /F /IM python.exe 2>nul
if %errorlevel% equ 0 (
    echo  [OK] PyTorch ML & Python RAG AI Services stopped.
) else (
    echo  [OK] No active Python processes found.
)

taskkill /F /IM ollama.exe 2>nul
taskkill /F /IM "ollama app.exe" 2>nul
if %errorlevel% equ 0 (
    echo  [OK] Ollama Local LLM Engine stopped.
) else (
    echo  [OK] No active Ollama processes found.
)

echo.
echo =======================================================================
echo              FinPilot All Services Stopped Cleanly.
echo =======================================================================
ping 127.0.0.1 -n 2 >nul
