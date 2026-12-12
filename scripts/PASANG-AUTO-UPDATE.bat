@echo off
title MONO Toolkit - Pengaktif Auto-Update Watchdog
cd /d "%~dp0.."
echo ==============================================================
echo 🔄  PENGAKTIF AUTO-UPDATE WATCHDOG MONO TOOLKIT
echo ==============================================================
echo.
echo Memeriksa dan memperbarui hook ke seluruh folder Discord...
node src\desktop-app-installer.js
echo.
echo Memasang penjaga pembaruan otomatis (Update Guard Startup)...
node src\mono-update-guard.js --install-startup
echo.
echo ✅ Penjagaan otomatis telah aktif!
echo    Saat Discord melakukan update berkala di kemudian hari,
echo    MONO Toolkit akan otomatis mendeteksi dan tertambal kembali.
echo.
pause
