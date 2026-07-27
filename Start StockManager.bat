@echo off
title StockManager Pro

cd /d "%~dp0"

echo.
echo =============================================
echo  StockManager Pro - Starting Up
echo =============================================
echo.

node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed.
    echo Please install from: https://nodejs.org
    echo.
    pause
    exit /b
)

echo Node.js ... OK

if not exist "node_modules" (
    echo Installing root packages, please wait...
    call npm install
)

if not exist "backend\node_modules" (
    echo Installing backend packages...
    call npm install --prefix backend
)

if not exist "frontend\node_modules" (
    echo Installing frontend packages...
    call npm install --prefix frontend
)

echo.
echo Building app (compiling latest features)...
echo Please wait 15-30 seconds...
echo.

call npm run build --prefix frontend

if %errorlevel% neq 0 (
    echo.
    echo ERROR: Build failed. See error above.
    echo.
    pause
    exit /b
)

echo.
echo Build done! Starting server...
echo.
echo =============================================
echo  App URL:    http://localhost:5000
echo  Mobile URL: Open same link on your phone
echo              (must be on same Wi-Fi)
echo =============================================
echo.
echo Browser opens in 4 seconds...
echo Do NOT close this window.
echo.

start "" cmd /c "timeout /t 4 /nobreak >nul && start http://localhost:5000"

npm start --prefix backend

echo.
echo App has stopped.
pause
