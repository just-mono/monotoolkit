/**
 * MONO Toolkit - Discord Auto-Update Guard & Persistence Service
 * Menjaga MONO Toolkit tetap terpasang secara otomatis setiap kali Discord memperbarui versinya.
 * Credits by 6Together9
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const projectDir = __dirname;
const installerScript = path.join(projectDir, 'desktop-app-installer.js');
const { findDiscordCoreIndexFiles, MARKER_START } = require(installerScript);

const REG_KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
const REG_VALUE = 'MONOToolkitUpdateGuard';

function getGuardDataDir() {
  const base = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'MONO-Toolkit') : projectDir;
  if (!fs.existsSync(base)) {
    fs.mkdirSync(base, { recursive: true });
  }
  return base;
}

function getPidFilePath() {
  return path.join(getGuardDataDir(), 'guard.pid');
}

function getVbsPath() {
  return path.join(getGuardDataDir(), 'mono-guard-launcher.vbs');
}

function needsPatching() {
  const files = findDiscordCoreIndexFiles();
  for (const file of files) {
    try {
      const content = fs.readFileSync(file, 'utf8');
      if (!content.includes(MARKER_START)) {
        return true;
      }
    } catch (e) {}
  }
  return false;
}

function runReinject() {
  if (!fs.existsSync(installerScript)) return false;
  try {
    const res = spawnSync(process.execPath, [installerScript, '--silent'], {
      stdio: 'pipe',
      windowsHide: true
    });
    return res.status === 0;
  } catch (e) {
    return false;
  }
}

function isProcessAlive(pid) {
  if (!pid || Number.isNaN(Number(pid))) return false;
  try {
    process.kill(Number(pid), 0);
    return true;
  } catch (e) {
    return false;
  }
}

function acquireSingleInstanceLock() {
  const pidFile = getPidFilePath();
  try {
    if (fs.existsSync(pidFile)) {
      const existingPid = Number(fs.readFileSync(pidFile, 'utf8').trim());
      if (existingPid && existingPid !== process.pid && isProcessAlive(existingPid)) {
        return false;
      }
    }
    fs.writeFileSync(pidFile, String(process.pid), 'utf8');
    const cleanup = () => {
      try {
        if (fs.existsSync(pidFile) && fs.readFileSync(pidFile, 'utf8').trim() === String(process.pid)) {
          fs.unlinkSync(pidFile);
        }
      } catch (e) {}
    };
    process.on('exit', cleanup);
    process.on('SIGINT', () => { cleanup(); process.exit(0); });
    process.on('SIGTERM', () => { cleanup(); process.exit(0); });
    return true;
  } catch (e) {
    return true;
  }
}

function installStartupGuard() {
  const vbsPath = getVbsPath();
  const nodePath = process.execPath.replace(/"/g, '""');
  const scriptPath = __filename.replace(/"/g, '""');
  const vbsContent = [
    'Set WshShell = CreateObject("WScript.Shell")',
    `WshShell.Run """${nodePath}"" ""${scriptPath}"" --watch", 0, False`
  ].join('\r\n');
  fs.writeFileSync(vbsPath, vbsContent + '\r\n', 'utf8');

  const cmdValue = `wscript.exe //B //Nologo "${vbsPath}"`;
  const regRes = spawnSync('reg', ['add', REG_KEY, '/v', REG_VALUE, '/t', 'REG_SZ', '/d', cmdValue, '/f'], {
    stdio: 'pipe',
    windowsHide: true
  });

  // Restart watcher if not already running
  const pidFile = getPidFilePath();
  let alreadyRunning = false;
  try {
    if (fs.existsSync(pidFile)) {
      const existingPid = Number(fs.readFileSync(pidFile, 'utf8').trim());
      if (existingPid && isProcessAlive(existingPid)) {
        alreadyRunning = true;
      }
    }
  } catch (e) {}

  if (!alreadyRunning) {
    const child = spawn('wscript.exe', ['//B', '//Nologo', vbsPath], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true
    });
    child.unref();
  }

  return regRes.status === 0;
}

function removeStartupGuard() {
  try {
    spawnSync('reg', ['delete', REG_KEY, '/v', REG_VALUE, '/f'], {
      stdio: 'ignore',
      windowsHide: true
    });
  } catch (e) {}

  const pidFile = getPidFilePath();
  try {
    if (fs.existsSync(pidFile)) {
      const existingPid = Number(fs.readFileSync(pidFile, 'utf8').trim());
      if (existingPid && existingPid !== process.pid && isProcessAlive(existingPid)) {
        try { process.kill(existingPid); } catch (e) {}
      }
      fs.unlinkSync(pidFile);
    }
  } catch (e) {}

  try {
    const vbsPath = getVbsPath();
    if (fs.existsSync(vbsPath)) fs.unlinkSync(vbsPath);
  } catch (e) {}
}

function startWatchLoop() {
  if (!acquireSingleInstanceLock()) {
    return;
  }

  runReinject();

  let sweepScheduled = false;
  const scheduleSweep = () => {
    if (sweepScheduled) return;
    sweepScheduled = true;
    for (const delay of [3000, 10000, 25000]) {
      setTimeout(() => {
        if (delay === 25000) sweepScheduled = false;
        if (needsPatching()) {
          runReinject();
        }
      }, delay);
    }
  };

  const localAppData = process.env.LOCALAPPDATA;
  if (localAppData) {
    const clientFolders = ['Discord', 'DiscordPTB', 'DiscordCanary', 'discord', 'discordptb', 'discordcanary'];
    for (const client of clientFolders) {
      const clientDir = path.join(localAppData, client);
      if (fs.existsSync(clientDir)) {
        try {
          fs.watch(clientDir, (eventType, filename) => {
            if (!filename || filename.startsWith('app-') || filename === 'packages' || filename === 'download-app' || filename === 'install-state') {
              scheduleSweep();
            }
          });
        } catch (e) {}
        try {
          for (const sub of fs.readdirSync(clientDir, { withFileTypes: true })) {
            if (sub.isDirectory() && sub.name.startsWith('app-')) {
              const modDir = path.join(clientDir, sub.name, 'modules');
              if (fs.existsSync(modDir)) {
                try {
                  fs.watch(modDir, () => scheduleSweep());
                } catch (e) {}
              }
            }
          }
        } catch (e) {}
      }
    }
  }

  // Fallback check setiap 60 detik untuk mendeteksi update saat Discord tidak terbuka
  setInterval(() => {
    if (needsPatching()) {
      runReinject();
    }
  }, 60 * 1000);
}

function main() {
  const isWatch = process.argv.includes('--watch') || process.argv.includes('-w');
  const isInstallStartup = process.argv.includes('--install-startup');
  const isRemoveStartup = process.argv.includes('--remove-startup');

  if (isRemoveStartup) {
    removeStartupGuard();
    return;
  }

  if (isInstallStartup) {
    const ok = installStartupGuard();
    console.log(ok
      ? '✅ Update Guard otomatis berhasil dipasang di Windows Startup & berjalan di latar belakang.'
      : '⚠️ Update Guard berjalan, namun gagal mendaftar di Windows Startup.');
    return;
  }

  if (isWatch) {
    console.log('👀 Mode Watchdog AKTIF: Memantau pembaruan Discord di latar belakang...');
    startWatchLoop();
    return;
  }

  console.log('==============================================================');
  console.log('🛡️  MONO Toolkit - Discord Auto-Update Guard');
  console.log('==============================================================');

  const success = runReinject();
  if (success) {
    console.log('✅ Pemindaian selesai: Seluruh versi Discord telah diverifikasi dan tertambal.');
  } else {
    console.log('⚠️  Pemindaian selesai dengan beberapa peringatan.');
  }
  console.log('💡 Tip: Jalankan dengan --install-startup atau PASANG-AUTO-UPDATE.bat untuk penjagaan otomatis.');
  console.log('==============================================================');
}

main();
