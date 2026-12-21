@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0"
if not exist "runtime\python.exe" (
    echo Extract the entire release first. For a Git checkout see README.md.
    pause
    exit /b 1
)
set "CAMPUSLAB_AI_URL="
set "CAMPUSLAB_AI_MODEL="
set "CAMPUSLAB_AI_KEY="
set "BROWSER="
set "OPEN=--open-browser"
if /i "%~1"=="--headless" set "OPEN="
"runtime\python.exe" -X utf8 -B -m campuslab.web --port 0 --runtime-zip "vendor\python-3.13.17-embed-amd64.zip" %OPEN%
if errorlevel 1 pause
