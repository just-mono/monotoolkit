@echo off
title MONO Toolkit - Reset Bersih Total
cd /d "%~dp0.."
echo ==============================================================
echo 🧹  RESET BERSIH TOTAL MONO TOOLKIT
echo ==============================================================
echo.
echo Tindakan ini akan:
echo 1. Mencopot seluruh hook MONO Toolkit dari semua versi Discord
echo 2. Mengembalikan file Discord ke kondisi asli pabrik
echo 3. Membersihkan seluruh sisa konfigurasi dan cache
echo.
set /p confirm="Apakah Anda yakin ingin melakukan Reset Bersih? (Y/N): "
if /i "%confirm%" neq "Y" goto cancel

echo.
echo Menjalankan proses Reset Bersih...
node src\desktop-app-installer.js --reset-clean
echo.
echo Selesai! Discord kini kembali bersih seperti semula.
goto end

:cancel
echo.
echo Reset Bersih dibatalkan.
goto end

:end
echo.
pause
