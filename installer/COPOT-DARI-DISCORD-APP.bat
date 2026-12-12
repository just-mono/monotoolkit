@echo off
title MONO Toolkit - Uninstaller Discord Desktop
cd /d "%~dp0.."
echo ==============================================================
echo 🗑️  COPOT PEMASANGAN MONO TOOLKIT DARI DISCORD DESKTOP
echo ==============================================================
echo.
echo Sedang mencopot MONO Toolkit dan mengembalikan file Discord...
echo.
node src\desktop-app-installer.js --uninstall
echo.
echo Tekan sembarang tombol untuk keluar...
pause >nul
