@echo off
echo ============================================================
echo   BUILD FRONTEND REACT KUMANGO TEKNIK UNTUK XAMPP
echo ============================================================
echo.
call npm install
if errorlevel 1 (
    echo [ERROR] npm install gagal. Pastikan Node.js sudah terpasang!
    pause
    exit /b 1
)
call npm run build
if errorlevel 1 (
    echo [ERROR] npm run build gagal!
    pause
    exit /b 1
)
echo.
echo Menyalin hasil build ke folder root XAMPP...
xcopy /E /Y /I dist\* .\
echo.
echo [SELESAI] Sekarang buka http://localhost/kumango-teknik/ di browser!
pause
