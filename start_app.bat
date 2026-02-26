@echo off
echo Starting Mindful AI Diary...

:: 1. Check if Python is installed
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo Python is not installed or not in your PATH.
    echo Please install Python to run the AI backend.
    pause
    exit /b
)

:: 2. Install dependencies if needed (optional, good for first run)
if not exist "venv" (
    echo Creating virtual environment...
    python -m venv venv
)

:: Activate venv
call venv\Scripts\activate

:: Install requirements if requirements.txt exists
if exist "requirements.txt" (
    echo Installing dependencies...
    echo Installing dependencies...
    pip install -r requirements.txt
)

:: 3. Start Backend Server in a new window
echo Starting Backend Server...
start "Mindful AI Server" cmd /k "python start_server.py"

:: 4. Wait a moment for server to initialize
timeout /t 3 /nobreak >nul

:: 5. Open Frontend in Browser
:: handled by start_server.py which opens http://localhost:8000/mindful_home_dashboard/index.html
:: echo Opening Application...
:: start "" "mindful_home_dashboard\index.html"

echo Done! The app is running.
echo Close the "Mindful AI Server" window to stop the backend.
timeout /t 5 >nul
exit
