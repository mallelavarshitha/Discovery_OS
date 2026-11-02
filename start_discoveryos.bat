@echo off
TITLE DiscoveryOS - Launch Full Stack
echo ============================================================
echo   DISCOVERYOS: AUTONOMOUS SCIENTIFIC INNOVATION ENGINE
echo ============================================================
echo.
echo [1/2] Starting Backend Server (Django on http://127.0.0.1:8000)...
start "DiscoveryOS Backend" cmd /k "cd /d %~dp0backend && venv\Scripts\python.exe manage.py runserver 8000"

echo [2/2] Starting Frontend Server (Next.js on http://localhost:3000)...
start "DiscoveryOS Frontend" cmd /k "cd /d %~dp0frontend && npx next start -p 3000"

echo.
echo ============================================================
echo   DiscoveryOS is now running!
echo   - Frontend: http://localhost:3000
echo   - Backend:  http://127.0.0.1:8000
echo.
echo   Demo Credentials:
echo   - Admin/PI:     varshitha / StrongPassword123!
echo   - Scientist:    chinni / DiscoveryOS2026!
echo   - Professor:    rajasekharan / DiscoveryOS2026!
echo ============================================================
echo.
pause
