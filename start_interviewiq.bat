@echo off
title InterviewIQ Launcher
echo ===================================================
echo           Starting InterviewIQ Services
echo ===================================================
echo.

echo [1/2] Launching Backend on http://localhost:8000 ...
start "InterviewIQ Backend" cmd /k "cd /d ""%~dp0backend"" && .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"

echo [2/2] Launching Frontend on http://localhost:5173 ...
start "InterviewIQ Frontend" cmd /k "cd /d ""%~dp0frontend"" && npm run dev"

echo.
echo ===================================================
echo Both services have been launched!
echo - Frontend: http://localhost:5173
echo - Backend:  http://localhost:8000
echo ===================================================
ping -n 3 127.0.0.1 >nul
start http://localhost:5173
