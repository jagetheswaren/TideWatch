@echo off
cd /d C:\Users\jaget\Desktop\G-W
start "Backend" cmd /c "npm run dev:server > logs/backend.log 2>&1"
start "Frontend" cmd /c "npm run dev:web > logs/web.log 2>&1"
echo Servers started. Backend:5000, Frontend:5173.
echo Press any key to exit...
pause >nul