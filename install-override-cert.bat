@echo off
:: Younes POS - QZ Tray Enterprise Override Certificate Installer
:: Run this file as Administrator (Right click -> Run as administrator)

echo ======================================================================
echo Younes POS - Installing QZ Tray Enterprise Root Trust Certificate
echo ======================================================================
echo.

set SOURCE_CERT=C:\ProgramData\YounesPos\certs\override.crt
set TARGET_DIR=C:\Program Files\QZ Tray
set TARGET_CERT=%TARGET_DIR%\override.crt

if not exist "%SOURCE_CERT%" (
    echo [ERROR] Source certificate not found at %SOURCE_CERT%!
    echo Please make sure the POS Backend has generated the certificate.
    pause
    exit /b 1
)

if not exist "%TARGET_DIR%" (
    echo [ERROR] QZ Tray installation folder not found at %TARGET_DIR%!
    echo Please make sure QZ Tray is installed.
    pause
    exit /b 1
)

echo Copying override.crt to QZ Tray directory...
copy /Y "%SOURCE_CERT%" "%TARGET_CERT%"

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Failed to copy certificate. Please ensure you ran this script as Administrator!
    pause
    exit /b 1
)

echo.
echo [SUCCESS] override.crt successfully installed to %TARGET_CERT%!
echo.
echo Restarting QZ Tray service...
taskkill /F /IM javaw.exe 2>nul
timeout /t 2 /nobreak >nul
start "" "%TARGET_DIR%\qz-tray.exe"

echo.
echo ======================================================================
echo QZ Tray trust configuration completed successfully.
echo Silent printing is now active with zero security prompts!
echo ======================================================================
pause
