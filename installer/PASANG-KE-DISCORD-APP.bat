@echo off
title MONO Toolkit - Installer Aplikasi Discord Desktop
cd /d "%~dp0.."
echo ==============================================================
echo ⚡ MONO TOOLKIT - INSTALLER MONO UNTUK DISCORD DESKTOP
echo ==============================================================
echo.
echo Sedang mendeteksi dan memasang hook ke Discord Desktop...
node src\desktop-app-installer.js
if errorlevel 1 (
    echo Pemasangan gagal. Discord tidak akan dimulai ulang.
    pause
    exit /b 1
)
echo.
echo Menutup proses Discord agar pembaruan langsung aktif...
taskkill /F /IM Discord.exe /T >nul 2>&1
timeout /t 2 /nobreak >nul
echo Membuka kembali aplikasi Discord...
set "LAUNCHED="
if exist "%LOCALAPPDATA%\Discord\Update.exe" (
    start "" "%LOCALAPPDATA%\Discord\Update.exe" --processStart Discord.exe
    set "LAUNCHED=1"
)
if not defined LAUNCHED (
    for /f "delims=" %%D in ('dir /b /ad /o-n "%LOCALAPPDATA%\Discord\app-*" 2^>nul') do (
        if not defined LAUNCHED (
            if exist "%LOCALAPPDATA%\Discord\%%D\Discord.exe" (
                start "" "%LOCALAPPDATA%\Discord\%%D\Discord.exe"
                set "LAUNCHED=1"
            )
        )
    )
)
echo.
echo ==============================================================
echo 🎉 Selesai! Discord dibuka kembali dengan MONO Toolkit aktif.
echo    Tombol MONO Toolkit terletak di pojok kanan bawah Discord.
echo    Gunakan shortcut Alt + Q jika tombol tersembunyi.
echo ==============================================================
pause
