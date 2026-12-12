const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

// Determine Release Type & Versioning Rules
const args = process.argv.slice(2);
const isMajor = args.includes('--major') || args.includes('-m');
let targetVersion = '0.45';
let updateType = 'patch';
let updateTitle = 'Bug Fix & Performance Patch';
let updateSummary = 'Panel produktivitas, perbaikan penerjemah, dan pengurangan kerja latar belakang.';

if (isMajor) {
  updateType = 'major';
  const majorIdx = args.findIndex(a => a === '--major' || a === '-m');
  if (majorIdx !== -1 && args[majorIdx + 1] && !args[majorIdx + 1].startsWith('-')) {
    targetVersion = args[majorIdx + 1];
  } else {
    targetVersion = '0.46';
  }
  updateTitle = `Pembaruan Fitur MONO Toolkit v${targetVersion}`;
  updateSummary = 'Pembaruan fitur mutakhir dan peningkatan kapabilitas sistem.';
}

const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
let currentBuild = Number(todayStr + '01');
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');
const signingKeyPath = process.env.MONO_OTA_SIGNING_KEY;
const signingKey = signingKeyPath ? crypto.createPrivateKey(fs.readFileSync(signingKeyPath)) : null;
if (signingKey && signingKey.asymmetricKeyType !== 'ed25519') {
  throw new Error('MONO_OTA_SIGNING_KEY must point to an Ed25519 private key');
}
const existingManifestPath = path.join(rootDir, 'mono-manifest.json');
if (fs.existsSync(existingManifestPath)) {
  try {
    const prev = JSON.parse(fs.readFileSync(existingManifestPath, 'utf8'));
    if (prev.build && typeof prev.build === 'number') {
      currentBuild = Math.max(currentBuild, prev.build + 1);
    }
  } catch (e) {}
}

console.log('====================================================');
console.log(`⚡  MONO Toolkit PC Distribution Builder v${targetVersion}`);
console.log(`    Build: ${currentBuild} | Update Type: ${updateType.toUpperCase()}`);
console.log('====================================================\n');
const releaseDir = path.join(rootDir, 'release', 'MONO-Toolkit-PC');
const coreDir = path.join(releaseDir, 'core');

if (fs.existsSync(releaseDir)) {
  fs.rmSync(releaseDir, { recursive: true, force: true });
}
fs.mkdirSync(coreDir, { recursive: true });
fs.copyFileSync(path.join(rootDir, 'LICENSE'), path.join(releaseDir, 'LICENSE'));
fs.copyFileSync(path.join(rootDir, 'CREDITS.md'), path.join(releaseDir, 'CREDITS.md'));

// 1. SECURITY AUDIT
console.log('[1/5] Melakukan Pemeriksaan Keamanan (Security Audit)...');
const otaFiles = ['toolkit-ui.js', 'toolkit-engine.js', 'desktop-app-installer.js'];

function prepareCleanCode(code, moduleName) {
  return `/* ============================================================================
 * MONO Toolkit Runtime v0.45 - [${moduleName}]
 * SPDX-License-Identifier: GPL-3.0-only
 * Open-source toolkit for Discord Desktop and Chromium browsers
 * ============================================================================ */
${code.replace(/\r\n/g, '\n')}
`;
}

const packagedModules = new Map();
for (const file of [...otaFiles, 'mono-update-guard.js']) {
  const code = fs.readFileSync(path.join(srcDir, file), 'utf8');
  if (/(?:[A-Z]:\\Users\\|\/Users\/)[a-zA-Z0-9._-]+/i.test(code)) {
    throw new Error(`Path lokal pribadi ditemukan di ${file}`);
  }
  const bundledCode = prepareCleanCode(code, file);
  packagedModules.set(file, bundledCode);
  fs.writeFileSync(path.join(coreDir, file), bundledCode, 'utf8');
}

console.log('[2/5] Menyiapkan aset dan manifest paket...');

// Copy brand logo assets to release directory and core directory
const releaseAssetsDir = path.join(releaseDir, 'assets');
const coreAssetsDir = path.join(coreDir, 'assets');
fs.mkdirSync(releaseAssetsDir, { recursive: true });
fs.mkdirSync(coreAssetsDir, { recursive: true });

const assetFiles = fs.readdirSync(path.join(rootDir, 'assets'));
for (const file of assetFiles) {
  fs.copyFileSync(path.join(rootDir, 'assets', file), path.join(releaseAssetsDir, file));
  fs.copyFileSync(path.join(rootDir, 'assets', file), path.join(coreAssetsDir, file));
}

console.log('  ✓ Brand logo & assets disertakan.\n');

// 2.1 OTA Manifest & Distribution Generation (Zero VPS / Free GitHub CDN)
console.log('[2.1/5] Menyiapkan Paket OTA Auto-Update (Zero VPS / GitHub CDN)...');
const releaseOtaDir = path.join(rootDir, 'release', 'ota');
if (fs.existsSync(releaseOtaDir)) {
  fs.rmSync(releaseOtaDir, { recursive: true, force: true });
}
fs.mkdirSync(releaseOtaDir, { recursive: true });

const filesMeta = otaFiles.map(name => {
  const code = packagedModules.get(name);
  fs.writeFileSync(path.join(releaseOtaDir, name), code, 'utf8');
  const sha256 = crypto.createHash('sha256').update(code, 'utf8').digest('hex');
  return { name, sha256 };
});

const otaManifest = {
  version: targetVersion,
  build: currentBuild,
  updateType: updateType,
  title: updateTitle,
  summary: updateSummary,
  releaseDate: new Date().toISOString(),
  files: filesMeta
};

const otaConfig = {
  enabled: true,
  checkIntervalHours: 4
};

const manifestJsonStr = JSON.stringify(otaManifest, null, 2);
const otaConfigStr = JSON.stringify(otaConfig, null, 2);

// Write to coreDir (installed to user PC via BAT)
fs.writeFileSync(path.join(coreDir, 'mono-manifest.json'), manifestJsonStr, 'utf8');
fs.writeFileSync(path.join(coreDir, 'ota-config.json'), otaConfigStr, 'utf8');

// Write to local project root for dev testing
fs.writeFileSync(path.join(rootDir, 'mono-manifest.json'), manifestJsonStr, 'utf8');
fs.writeFileSync(path.join(rootDir, 'ota-config.json'), otaConfigStr, 'utf8');

// Write to release/ota/ (ready to push to GitHub for friend updates)
fs.writeFileSync(path.join(releaseOtaDir, 'mono-manifest.json'), manifestJsonStr, 'utf8');
fs.writeFileSync(path.join(releaseOtaDir, 'manifest.json'), manifestJsonStr, 'utf8');
if (signingKey) {
  const signature = crypto.sign(null, Buffer.from(manifestJsonStr), signingKey).toString('base64');
  fs.writeFileSync(path.join(releaseOtaDir, 'mono-manifest.json.sig'), signature, 'ascii');
  const publicKey = crypto.createPublicKey(signingKey).export({ format: 'pem', type: 'spki' });
  fs.writeFileSync(path.join(coreDir, 'ota-public-key.pem'), publicKey);
} else {
  console.log('  OTA belum ditandatangani. Build ini hanya untuk instalasi manual.');
}

const otaGuide = `========================================================================
⚡ MONO TOOLKIT - PAKET SUNTIKAN PEMBARUAN OTA (ZERO VPS / GITHUB CDN)
========================================================================
Versi Tampil : v${targetVersion}
Nomor Build  : ${currentBuild}
Tipe Update  : ${updateType.toUpperCase()} (${updateType === 'patch' ? 'Patch Kecil / Bugfix - Versi Tetap v' + targetVersion : 'Update Besar - Versi Berubah'})
Rilis Pada   : ${new Date().toLocaleString()}

------------------------------------------------------------------------
👉 CARA MENYUNTIKKAN PEMBARUAN KE TEMAN / PENGGUNA (HANYA 1 LANGKAH):
------------------------------------------------------------------------
1. Seluruh isi folder 'release/ota/' ini adalah paket pembaruan resmi.
2. Upload atau push seluruh file dalam folder ini ke repository GitHub:
   https://github.com/just-mono/monotoolkit/tree/main/release/ota

3. Publikasikan pembaruan OTA hanya jika mono-manifest.json.sig tersedia.
   Pengguna harus memasang terlebih dahulu versi dengan kunci publik tepercaya.
   Untuk build tanpa tanda tangan, gunakan ZIP untuk instalasi manual.
========================================================================
`;
fs.writeFileSync(path.join(releaseOtaDir, 'PANDUAN-UPDATE-GITHUB.txt'), otaGuide, 'utf8');

console.log(`  ✓ mono-manifest.json siap (Build ${currentBuild}, Type: ${updateType}, Display: v${targetVersion})`);
console.log(signingKey
  ? `  ✓ Folder distribusi OTA bertanda tangan: 'release/ota/'.\n`
  : `  ✓ File build OTA lokal: 'release/ota/'.\n`);

// 2.2 Universal Web/Mobile Userscript Generation
console.log('[2.2/5] Menyiapkan Universal Userscript (dist/mono-toolkit.user.js)...');
const distDir = path.join(rootDir, 'dist');
if (!fs.existsSync(distDir)) fs.mkdirSync(distDir, { recursive: true });

const userscriptHeader = `// ==UserScript==
// @name         MONO Toolkit Mobile & Web
// @namespace    https://github.com/just-mono/monotoolkit
// @version      ${isMajor ? targetVersion + '.0' : require(path.join(rootDir, 'manifest.json')).version}
// @description  Modular Web Productivity Suite: Live Translator, Chat Backup, Custom Media, Themes & Privacy Mask
// @author       Han (@just-mono) & Team
// @match        https://*.discord.com/*
// @match        https://*.discordapp.com/*
// @exclude      https://*/login*
// @exclude      https://*/register*
// @exclude      https://*/reset*
// @exclude      https://*/oauth2*
// @grant        none
// @run-at       document-idle
// ==/UserScript==
`;

const userscriptContent = `${userscriptHeader}
(function() {
  'use strict';
  if (window.__MONO_BOOTSTRAPPED_READY__ && document.getElementById('MonoToolkitButton')) return;

  function mountMono() {
    if (!document.body) {
      setTimeout(mountMono, 120);
      return;
    }

    try {
      window.__MONO_DESKTOP_ENV__ = true;
      window.__MONO_MOBILE_ENV__ = true;

      // 2. Core Engine & State Dispatcher
${packagedModules.get('toolkit-engine.js')}

      // 3. UI Controller & Interface
${packagedModules.get('toolkit-ui.js')}

      window.__MONO_BOOTSTRAPPED_READY__ = true;
      console.log('%c[MONO Toolkit] 🚀 Universal Mobile & Web Edition Berhasil Dimuat!', 'color: #10B981; font-weight: bold; font-size: 13px;');
    } catch (err) {
      console.error('[MONO Toolkit] Mounting error:', err);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountMono);
  } else {
    mountMono();
  }
})();
`;

fs.writeFileSync(path.join(distDir, 'mono-toolkit.user.js'), userscriptContent, 'utf8');
console.log('  ✓ dist/mono-toolkit.user.js berhasil dikompilasi secara bersih & transparan.\n');

// 3. GENERATE BATCH & POWERSHELL DUAL-ENGINE INSTALLERS
console.log('[3/5] Menyiapkan Installer Otomatis (Dual-Engine: Node + Native PowerShell)...');

// 3.1 Pre-built hook code for zero-Node environments
const { buildHookCode } = require(path.join(srcDir, 'desktop-app-installer.js'));
const staticHook = buildHookCode('%LOCALAPPDATA%\\MONO-Toolkit');
fs.writeFileSync(path.join(coreDir, 'hook.js'), staticHook.replace(/\r?\n/g, '\r\n'), 'utf8');

// 3.2 Native PowerShell installer & uninstaller scripts
const installPs1Content = `# ==============================================================
# MONO Toolkit v0.45 - Native Windows Discord Installer
# ==============================================================
$ErrorActionPreference = 'SilentlyContinue'

$targetDir = $env:LOCALAPPDATA + '\\MONO-Toolkit'
$roots = @($env:LOCALAPPDATA, $env:APPDATA)
$installed = $false

Write-Host "==============================================================" -ForegroundColor Cyan
Write-Host "   MONO TOOLKIT v0.45 - INSTALLER MONO UNTUK DISCORD DESKTOP" -ForegroundColor Cyan
Write-Host "==============================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "[1/3] Menyiapkan integrasi Discord Desktop..." -ForegroundColor White

# Method 1: Check if Node.js is installed
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if ($nodeCmd -and (Test-Path "$targetDir\\desktop-app-installer.js")) {
    Write-Host "      Menggunakan runtime Node.js..." -ForegroundColor DarkGray
    & node "$targetDir\\desktop-app-installer.js" --silent
    if ($LASTEXITCODE -eq 0) {
        $installed = $true
    }
    if (Test-Path "$targetDir\\mono-update-guard.js") {
        & node "$targetDir\\mono-update-guard.js" --install-startup | Out-Null
    }
}

# Method 2: Native PowerShell Hook Injection (Zero Node.js Dependency)
if (-not $installed) {
    Write-Host "      Menggunakan native engine..." -ForegroundColor DarkGray
    $hookFile = Join-Path $targetDir "hook.js"
    $hookCode = ""
    $escDir = $targetDir.Replace('\\', '\\\\')
    if (Test-Path $hookFile) {
        $hookCode = [System.IO.File]::ReadAllText($hookFile)
        $hookCode = $hookCode.Replace('%LOCALAPPDATA%\\\\MONO-Toolkit', $escDir).Replace('%LOCALAPPDATA%\\MONO-Toolkit', $escDir)
    } else {
        $hookCode = "// --- [DISCORD-AUTO-QUEST-START] ---\`r\`ntry { const p = '$escDir'; const i = require('path').join(p, 'desktop-app-installer.js'); if (require('fs').existsSync(i)) require(i); } catch(e){}\`r\`n// --- [DISCORD-AUTO-QUEST-END] ---"
    }

    $startMarker = '// --- [DISCORD-AUTO-QUEST-START] ---'
    $endMarker = '// --- [DISCORD-AUTO-QUEST-END] ---'

    foreach ($r in $roots) {
        if (Test-Path $r) {
            $targets = Get-ChildItem -Path $r -Filter 'index.js' -Recurse -Depth 7 -ErrorAction SilentlyContinue | Where-Object { $_.FullName -like '*discord_desktop_core*index.js' }
            foreach ($t in $targets) {
                try {
                    $raw = [System.IO.File]::ReadAllText($t.FullName)
                    $sIdx = $raw.IndexOf($startMarker)
                    $eIdx = $raw.LastIndexOf($endMarker)
                    if ($sIdx -ne -1 -and $eIdx -ne -1) {
                        $raw = ($raw.Substring(0, $sIdx) + $raw.Substring($eIdx + $endMarker.Length)).Trim()
                    }
                    if ([string]::IsNullOrWhiteSpace($raw)) {
                        $raw = "module.exports = require('./core.asar');"
                    }
                    $patched = $hookCode + "\`r\`n" + $raw + "\`r\`n"
                    [System.IO.File]::WriteAllText($t.FullName, $patched)
                    $installed = $true
                    Write-Host "  [+] Terpasang di: $($t.FullName)" -ForegroundColor Green
                } catch {}
            }
        }
    }
}

Write-Host ""
if (-not $installed) {
    Write-Error 'Pemasangan MONO Toolkit gagal. Discord tidak akan dimulai ulang.' -ErrorAction Continue
    exit 1
}
Write-Host "[2/3] Memulai ulang Discord..." -ForegroundColor White
Get-Process -Name Discord -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

$discordUpdate = "$env:LOCALAPPDATA\\Discord\\Update.exe"
if (Test-Path $discordUpdate) {
    Start-Process $discordUpdate -ArgumentList "--processStart Discord.exe"
} else {
    $alt = Get-ChildItem -Path "$env:LOCALAPPDATA\\Discord\\app-*\\Discord.exe" -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($alt) { Start-Process $alt.FullName }
}

Write-Host ""
Write-Host "==============================================================" -ForegroundColor Green
if ($installed) {
    Write-Host "  BERHASIL! MONO Toolkit sekarang sudah AKTIF di Discord." -ForegroundColor Green
    Write-Host ""
    Write-Host "  * Buka Discord, tombol MONO Toolkit ada di pojok kanan bawah!" -ForegroundColor White
    Write-Host "  * Pintasan Alt + Q : Buka / Tutup panel MONO Toolkit" -ForegroundColor White
    Write-Host "  * Pintasan Alt + S : Nyalakan / Matikan Sensor Privasi Streamer" -ForegroundColor White
    Write-Host "  * Pintasan Alt + T : Nyalakan / Matikan Live Translation Subtitle" -ForegroundColor White
} else {
    Write-Host "  Catatan: Pastikan aplikasi Discord Desktop sudah terinstal." -ForegroundColor Yellow
}
Write-Host "==============================================================" -ForegroundColor Green
Write-Host ""
`;
fs.writeFileSync(path.join(coreDir, 'install.ps1'), installPs1Content.replace(/\r?\n/g, '\r\n'), 'utf8');

const uninstallPs1Content = `# ==============================================================
# MONO Toolkit - Copot Pemasangan Discord Desktop
# ==============================================================
$ErrorActionPreference = 'SilentlyContinue'

$targetDir = $env:LOCALAPPDATA + '\\MONO-Toolkit'
$roots = @($env:LOCALAPPDATA, $env:APPDATA)
$startMarker = '// --- [DISCORD-AUTO-QUEST-START] ---'
$endMarker = '// --- [DISCORD-AUTO-QUEST-END] ---'

Write-Host "==============================================================" -ForegroundColor Yellow
Write-Host "  COPOT PEMASANGAN MONO TOOLKIT DARI DISCORD DESKTOP" -ForegroundColor Yellow
Write-Host "==============================================================" -ForegroundColor Yellow
Write-Host ""
Write-Host "Sedang membersihkan hook MONO Toolkit dari Discord kamu..." -ForegroundColor White

$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if ($nodeCmd -and (Test-Path "$targetDir\\desktop-app-installer.js")) {
    & node "$targetDir\\desktop-app-installer.js" --uninstall --silent
}
if ($nodeCmd -and (Test-Path "$targetDir\\mono-update-guard.js")) {
    & node "$targetDir\\mono-update-guard.js" --remove-startup
}
Remove-ItemProperty -Path "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" -Name "MONOToolkitUpdateGuard" -ErrorAction SilentlyContinue

foreach ($r in $roots) {
    if (Test-Path $r) {
        $targets = Get-ChildItem -Path $r -Filter 'index.js' -Recurse -Depth 7 -ErrorAction SilentlyContinue | Where-Object { $_.FullName -like '*discord_desktop_core*index.js' }
        foreach ($t in $targets) {
            try {
                $raw = [System.IO.File]::ReadAllText($t.FullName)
                $sIdx = $raw.IndexOf($startMarker)
                $eIdx = $raw.LastIndexOf($endMarker)
                if ($sIdx -ne -1 -and $eIdx -ne -1) {
                    $clean = ($raw.Substring(0, $sIdx) + $raw.Substring($eIdx + $endMarker.Length)).Trim()
                    if ([string]::IsNullOrWhiteSpace($clean)) {
                        $clean = "module.exports = require('./core.asar');"
                    }
                    [System.IO.File]::WriteAllText($t.FullName, $clean + "\`r\`n")
                    Write-Host "  [-] Dicopot dari: $($t.FullName)" -ForegroundColor Yellow
                }
            } catch {}
        }
    }
}

if (Test-Path $targetDir) {
    Remove-Item -Path $targetDir -Recurse -Force -ErrorAction SilentlyContinue
}

Write-Host ""
Write-Host "Memulai ulang Discord..." -ForegroundColor White
Get-Process -Name Discord -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

$discordUpdate = "$env:LOCALAPPDATA\\Discord\\Update.exe"
if (Test-Path $discordUpdate) {
    Start-Process $discordUpdate -ArgumentList "--processStart Discord.exe"
}

Write-Host ""
Write-Host "==============================================================" -ForegroundColor Green
Write-Host "  SUKSES! Hook MONO Toolkit telah dicopot bersih dari Discord." -ForegroundColor Green
Write-Host "==============================================================" -ForegroundColor Green
Write-Host ""
`;
fs.writeFileSync(path.join(coreDir, 'uninstall.ps1'), uninstallPs1Content.replace(/\r?\n/g, '\r\n'), 'utf8');

// 3.3 Bulletproof ASCII Batch Launchers with CRLF
const installBatContent = `@echo off
setlocal
cd /d "%~dp0"
title MONO Toolkit - Pemasang Otomatis Discord Desktop

echo ==============================================================
echo    MONO TOOLKIT v0.45 - INSTALLER MONO UNTUK DISCORD DESKTOP
echo ==============================================================
echo.
echo [1/3] Menyiapkan modul sistem MONO Toolkit...
set "TARGET_DIR=%LOCALAPPDATA%\\MONO-Toolkit"
if not exist "%TARGET_DIR%" mkdir "%TARGET_DIR%" >nul 2>&1
xcopy /s /e /y /q "core\\*" "%TARGET_DIR%\\" >nul 2>&1
if errorlevel 1 (
    echo Gagal menyalin file MONO Toolkit.
    pause >nul
    exit /b 1
)

echo [2/3] Memasang integrasi ke aplikasi Discord Desktop...
powershell -NoProfile -ExecutionPolicy Unrestricted -File "%TARGET_DIR%\\install.ps1"
if errorlevel 1 (
    pause >nul
    exit /b 1
)

echo.
echo Tekan tombol apa saja untuk menutup jendela ini...
pause >nul
`;
fs.writeFileSync(path.join(releaseDir, 'PASANG-MONO-TOOLKIT.bat'), installBatContent.replace(/\r?\n/g, '\r\n'), 'utf8');

const uninstallBatContent = `@echo off
setlocal
cd /d "%~dp0"
title MONO Toolkit - Copot Pemasangan Discord Desktop

echo ==============================================================
echo    COPOT PEMASANGAN MONO TOOLKIT DARI DISCORD DESKTOP
echo ==============================================================
echo.
set "TARGET_DIR=%LOCALAPPDATA%\\MONO-Toolkit"
if exist "%TARGET_DIR%\\uninstall.ps1" (
    powershell -NoProfile -ExecutionPolicy Unrestricted -File "%TARGET_DIR%\\uninstall.ps1"
) else (
    powershell -NoProfile -ExecutionPolicy Unrestricted -File "%~dp0core\\uninstall.ps1"
)

echo.
echo Tekan tombol apa saja untuk menutup jendela ini...
pause >nul
`;
fs.writeFileSync(path.join(releaseDir, 'COPOT-MONO-TOOLKIT.bat'), uninstallBatContent.replace(/\r?\n/g, '\r\n'), 'utf8');

// 4. CREATE USER-FRIENDLY INSTRUCTIONS
console.log('[4/5] Menulis Panduan Pemakaian Ramah Pemula (README-CARA-PAKAI.txt)...');

const readmeText = `========================================================================
   ⚡ MONO TOOLKIT v0.45 - OFFICIAL TESTER RELEASE (WINDOWS PC)
========================================================================

Terima kasih sudah bersedia menjadi tester MONO Toolkit!
Toolkit ini menambahkan fitur-fitur canggih langsung ke dalam aplikasi
Discord Desktop Windows resmi tanpa perlu aplikasi pihak ketiga yang berat.

------------------------------------------------------------------------
🚀 CARA PASANG (HANYA 3 LANGKAH MUDAH):
------------------------------------------------------------------------
1. Pastikan folder ini TIDAK di dalam file zip (Ekstrak dulu jika masih .zip).
   Letakkan folder ini di tempat yang aman (misalnya: Dokumen atau Desktop).

2. Klik 2x file: "PASANG-MONO-TOOLKIT.bat".
   (Jendela hitam akan otomatis mendeteksi Discord, memasang hook,
    dan membuka kembali Discord kamu).

3. Selesai! Buka aplikasi Discord kamu.
   Tombol "MONO Toolkit" sekarang sudah muncul di pojok kanan bawah!
   (Klik tombol tersebut untuk membuka seluruh fitur).

------------------------------------------------------------------------
🎯 FITUR-FITUR UNGGULAN YANG BISA KAMU COBA:
------------------------------------------------------------------------
1. [Aktivitas > Task Runner]
   - Klik "Scan / Run" untuk menjalankan pemantauan & progres aktivitas secara paralel.

2. [Aktivitas > Custom Emoji & Audio]
   - Kirim custom emoji server mana saja ke chat dengan mudah.
   - Putar dan unduh file Soundboard server dengan 1-klik.

3. [Privasi > Streamer Masker]
   - Sensor otomatis seluruh pesan chat, gambar/video, dan foto profil.
   - Tekan tombol keyboard "Alt + S" kapan saja untuk toggle seketika!
   - Arahkan kursor mouse (hover) ke teks atau foto yang disensor
     untuk mengintipnya seketika (Peek-on-Hover).

4. [Privasi > Pencatat & Log]
   - Mencatat pesan yang dihapus atau diedit oleh orang lain.
   - Mendeteksi Ghost Ping (orang yang mention kamu lalu hapus pesannya).

5. [Tools > Live Chat Translator]
   - Auto-Translate Dua Arah Real-time: Chat asing (Inggris, Spanyol, dll.) otomatis di-subtitle ke bahasa Indonesia tanpa menimpa chat asli.
   - Auto-Translate Ketikan Keluar: Ketik bahasa Indo santai, otomatis terkirim dalam bahasa Inggris gaul/natural.
   - Dilengkapi Pill Quick Switch di atas kotak chat & live preview saat mengetik.

6. [Tools > Backup Obrolan]
   - Unduh riwayat chat DM atau channel server menjadi file HTML interaktif
     offline yang rapi lengkap dengan foto dan bubble chat.

7. [Tools > Store & Server]
   - Auto Setup Server (Store, Gaming, Content Creator, Tech) dengan
     penguncian permission dasar yang rapi.
   - Tersedia tombol "Instant Permission Lock" untuk mengunci izin @everyone
     di server aktif dalam 1-klik tanpa merombak channel.
   - Preset Katalog & Format Order, Metode Pembayaran, dan TOS siap kirim 1-klik.

8. [Sistem > Kustomisasi Tema]
   - Ubah tampilan warna Discord secara instan: OLED Pure Black, Tokyo Night,
     Catppuccin Mocha, Midnight Emerald, Crimson Dark, Cyberpunk Cyan.

------------------------------------------------------------------------
⌨️ PINTASAN KEYBOARD (SHORTCUTS):
------------------------------------------------------------------------
• Alt + Q  : Sembunyikan / Tampilkan panel MONO Toolkit.
• Alt + S  : Nyalakan / Matikan Sensor Privasi Streamer & Screenshot.
• Alt + T  : Nyalakan / Matikan Auto-Translate & munculkan / sembunyikan bubble.
• Alt + Enter : Kirim pesan asli (saat Auto-Translate AKTIF) atau Translate on-demand (saat NONAKTIF).
• Alt + Klik pada teks chat : Penerjemah Instan (Translate pesan ke Indo).

------------------------------------------------------------------------
🗑️ CARA COPOT PEMASANGAN (UNINSTALL):
------------------------------------------------------------------------
Jika suatu saat ingin berhenti menggunakan toolkit ini, cukup klik 2x
file "COPOT-MONO-TOOLKIT.bat". Discord akan kembali 100% seperti semula.

========================================================================
Developed with ❤️ by Han (@just-mono) & MONO Team
========================================================================
`;

fs.writeFileSync(path.join(releaseDir, 'README-CARA-PAKAI.txt'), readmeText.replace(/\r?\n/g, '\r\n'), 'utf8');

// 5. PACKAGING ZIP ARCHIVE
console.log('[5/5] Membuat File ZIP Siap Bagikan (MONO-Toolkit-PC-v0.45.zip)...');

const zipDest = path.join(rootDir, 'MONO-Toolkit-PC-v0.45.zip');
if (fs.existsSync(zipDest)) fs.unlinkSync(zipDest);

try {
  const literal = value => "'" + value.replace(/'/g, "''") + "'";
  const zipScript = `$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'; Compress-Archive -LiteralPath ${literal(releaseDir)} -DestinationPath ${literal(zipDest)} -Force`;
  const encoded = Buffer.from(zipScript, 'utf16le').toString('base64');
  execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded]);
  const stat = fs.statSync(zipDest);
  console.log(`\n========================================================================`);
  console.log(`🎉 SUKSES BESAR! Distribution Build Selesai.`);
  console.log(`📦 Installer ZIP Teman : ${zipDest} (${Math.round(stat.size / 1024)} KB)`);
  console.log(`🚀 Folder Distribusi OTA: ${releaseOtaDir}`);
  console.log(`------------------------------------------------------------------------`);
  console.log(signingKey
    ? 'OTA memakai paket bertanda tangan untuk klien dengan kunci publik tepercaya.'
    : 'Paket ZIP dibuat untuk instalasi manual. OTA memerlukan paket bertanda tangan.');
  console.log(`========================================================================\n`);
} catch (err) {
  console.error('Gagal membuat ZIP:', err.message);
  process.exit(1);
}

console.log('Semua langkah selesai dengan sukses!');
