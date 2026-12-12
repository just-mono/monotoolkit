@echo off
title MONO Toolkit - Pembersih Cache Discord
color 0B
echo ==============================================================
echo 🧹 MONO Toolkit - Pembersih Cache & Memori Discord
echo ==============================================================
echo Menutup Discord untuk membersihkan cache yang menumpuk...
taskkill /F /IM Discord.exe /T >nul 2>&1
timeout /t 2 /nobreak >nul

echo Membersihkan folder Cache Discord...
if exist "%APPDATA%\discord\Cache" (
    rd /s /q "%APPDATA%\discord\Cache" >nul 2>&1
    echo [+] Folder Cache dibersihkan.
)
if exist "%APPDATA%\discord\Code Cache" (
    rd /s /q "%APPDATA%\discord\Code Cache" >nul 2>&1
    echo [+] Folder Code Cache dibersihkan.
)
if exist "%APPDATA%\discord\GPUCache" (
    rd /s /q "%APPDATA%\discord\GPUCache" >nul 2>&1
    echo [+] Folder GPU Cache dibersihkan.
)

echo.
echo ==============================================================
echo 🎉 Pembersihan Cache Selesai! Ratusan MB memori telah dibebaskan.
echo Silakan buka kembali aplikasi Discord Anda.
echo ==============================================================
pause
