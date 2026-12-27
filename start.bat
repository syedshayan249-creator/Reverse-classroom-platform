
@echo off
title Reverse Classroom Launcher

echo =====================================
echo       REVERSE CLASSROOM PROJECT
echo =====================================
echo.

if not exist "%~dp0rc-web\backend\package.json" (
    echo ERROR: Backend folder not found!
    pause
    exit /b
)

if not exist "%~dp0rc-web\frontend\package.json" (
    echo ERROR: Frontend folder not found!
    pause
    exit /b
)

echo Starting Backend...
start "Reverse Classroom Backend" cmd /k "cd /d ""%~dp0rc-web\backend"" && npm start"

timeout /t 3 /nobreak >nul

echo Starting Frontend...
start "Reverse Classroom Frontend" cmd /k "cd /d ""%~dp0rc-web\frontend"" && npm run dev"

echo.
echo Both servers are starting!
echo Keep both terminal windows open.
echo.
pause
