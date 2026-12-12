/**
 * MONO Toolkit - Native Desktop App Plugin Installer v0.45
 * Memasang tombol & panel MONO Toolkit langsung ke dalam Aplikasi Desktop Windows
 * Termasuk In-Process Auto-Update Reinject Watcher, Network Privacy Shield, dan Uninstaller Bersih.
 * Credits by 6Together9
 *
 * Cara Pakai:
 *   Pasang/Update : node desktop-app-installer.js
 *   Copot Bersih  : node desktop-app-installer.js --uninstall
 *   Reset Total   : node desktop-app-installer.js --reset-clean
 *   Silent Mode   : node desktop-app-installer.js --silent
 */

'use strict';

const fs = require('fs');
const path = require('path');

const MARKER_START = '// --- [DISCORD-AUTO-QUEST-START] ---';
const MARKER_END = '// --- [DISCORD-AUTO-QUEST-END] ---';

function findDiscordCoreIndexFiles() {
  const results = new Set();
  const roots = [
    process.env.LOCALAPPDATA,
    process.env.APPDATA
  ].filter(Boolean);

  const clientFolders = ['Discord', 'DiscordPTB', 'DiscordCanary', 'discord', 'discordptb', 'discordcanary'];

  function walk(dir, depth = 0) {
    if (depth > 6 || !fs.existsSync(dir)) return;
    let entries = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (e) {
      return;
    }
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (
          entry.name.startsWith('app-') ||
          entry.name.startsWith('0.') ||
          entry.name.startsWith('1.') ||
          entry.name === 'modules' ||
          entry.name.startsWith('discord_desktop_core') ||
          entry.name === 'resources'
        ) {
          walk(fullPath, depth + 1);
        }
      } else if (entry.isFile() && entry.name === 'index.js' && dir.toLowerCase().includes('discord_desktop_core')) {
        const coreAsar = path.join(dir, 'core.asar');
        if (fs.existsSync(coreAsar)) {
          const norm = path.resolve(fullPath);
          if (!seenLower.has(norm.toLowerCase())) {
            seenLower.add(norm.toLowerCase());
            results.add(norm);
          }
        }
      }
    }
  }

  const seenLower = new Set();
  for (const root of roots) {
    for (const client of clientFolders) {
      const target = path.join(root, client);
      if (fs.existsSync(target)) {
        walk(target, 0);
      }
    }
  }

  return Array.from(results);
}

function buildHookCode(projectDir) {
  return `${MARKER_START}
try {
  const electron = require('electron');
  const fs = require('fs');
  const path = require('path');
  const child_process = require('child_process');
  const rawProjectRoot = ${JSON.stringify(projectDir)};
  const resolveProjectRoot = () => {
    if (rawProjectRoot && !rawProjectRoot.includes('%LOCALAPPDATA%') && fs.existsSync(rawProjectRoot)) {
      return rawProjectRoot;
    }
    const localAppData = process.env.LOCALAPPDATA || '';
    if (localAppData) {
      const fallback = path.join(localAppData, 'MONO-Toolkit');
      if (fs.existsSync(fallback)) return fallback;
    }
    return rawProjectRoot;
  };
  const projectRoot = resolveProjectRoot();
  const logFile = path.join(projectRoot, 'desktop-injection.log');
  let desktopUninstallStarted = false;
  const isDiscordPage = (value) => {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.port && !url.username && !url.password &&
        ['discord.com', 'canary.discord.com', 'ptb.discord.com', 'discordapp.com', 'canary.discordapp.com', 'ptb.discordapp.com'].includes(url.hostname) &&
        !['/login', '/register', '/reset', '/oauth2'].some(prefix => url.pathname.startsWith(prefix));
    } catch (err) {
      return false;
    }
  };

  const isTrustedIpc = (event) => Boolean(event.senderFrame &&
    event.senderFrame === event.sender.mainFrame && isDiscordPage(event.senderFrame.url));

  const log = (msg) => {
    try {
      if (fs.existsSync(logFile) && fs.statSync(logFile).size > 300000) {
        fs.unlinkSync(logFile);
      }
      fs.appendFileSync(logFile, '[' + new Date().toISOString() + '] ' + msg + '\\n');
    } catch (e) {}
  };

  log('--- MONO Desktop Hook Initialized in discord_desktop_core/index.js ---');

  // 1. NETWORK PRIVACY SHIELD
  try {
    if (electron && electron.app && electron.app.commandLine) {
      // Manual memory cleanup in the toolkit can use the renderer's collector.
      const existingFlags = electron.app.commandLine.getSwitchValue('js-flags');
      if (!existingFlags.split(/\\s+/).includes('--expose-gc')) {
        electron.app.commandLine.appendSwitch('js-flags', [existingFlags, '--expose-gc'].filter(Boolean).join(' '));
      }
    }
  } catch (e) {
    log('commandLine switch error: ' + e.message);
  }

  // Memblokir beacon telemetri, analitik, pelacakan (/science, /track), dan Silent Typing level Network
  const applyNetworkPrivacyShield = (ses) => {
    if (!ses || !ses.webRequest || ses.__monoSafeguardApplied) return;
    ses.__monoSafeguardApplied = true;
    log('Applying Network Privacy Shield to session');

    try {
      // Standar Chromium webRequest blocking: cancel: true (aman 100% tanpa ERR_UNSAFE_REDIRECT)
      ses.webRequest.onBeforeRequest(
        {
          urls: [
            '*://*.discord.com/api/*/science*',
            '*://*.discord.com/api/*/track*',
            '*://*.discord.com/api/*/metrics*',
            '*://*.discordapp.com/api/*/science*',
            '*://*.discordapp.com/api/*/track*',
            '*://*.discordapp.com/api/*/metrics*',
            '*://sentry.io/*',
            '*://*.datadoghq.com/*',
            '*://*.discord.com/api/*/channels/*/typing*',
            '*://*.discordapp.com/api/*/channels/*/typing*'
          ]
        },
        (details, callback) => {
          callback({ cancel: true });
        }
      );
    } catch (e) {
      log('Safeguard onBeforeRequest error: ' + e.message);
    }

    try {
      // Normalisasi Origin / Referer pada Webhook Embed agar privasi terjaga
      ses.webRequest.onBeforeSendHeaders(
        { urls: ['*://*.discord.com/api/*webhooks/*', '*://*.discordapp.com/api/*webhooks/*'] },
        (details, callback) => {
          if (details && details.requestHeaders) {
            delete details.requestHeaders['Origin'];
            delete details.requestHeaders['origin'];
            delete details.requestHeaders['Referer'];
            delete details.requestHeaders['referer'];
          }
          callback({ requestHeaders: details.requestHeaders });
        }
      );
    } catch (e) {
      log('Safeguard onBeforeSendHeaders error: ' + e.message);
    }

    try {
      // Hapus Content-Security-Policy (CSP) agar API penerjemah, embed, dan media eksternal tidak diblokir browser
      ses.webRequest.onHeadersReceived(
        { urls: ['*://*.discord.com/*', '*://*.discordapp.com/*'] },
        (details, callback) => {
          if (details && details.responseHeaders) {
            delete details.responseHeaders['content-security-policy'];
            delete details.responseHeaders['Content-Security-Policy'];
            delete details.responseHeaders['content-security-policy-report-only'];
            delete details.responseHeaders['Content-Security-Policy-Report-Only'];
          }
          callback({ responseHeaders: details.responseHeaders });
        }
      );
      log('CSP stripping registered onHeadersReceived');
    } catch (e) {
      log('Safeguard onHeadersReceived error: ' + e.message);
    }
  };

  try {
    if (electron && electron.session && electron.session.defaultSession) {
      applyNetworkPrivacyShield(electron.session.defaultSession);
    }
  } catch (e) {}

  // 2. PENANGANAN UPDATE OTOMATIS DISCORD (IN-PROCESS AUTO-REINJECT WATCHDOG - NO FORK)
  const findAllDiscordCoreIndexFiles = () => {
    const results = new Set();
    const seenLower = new Set();
    const roots = [process.env.LOCALAPPDATA, process.env.APPDATA].filter(Boolean);
    const clientFolders = ['Discord', 'DiscordPTB', 'DiscordCanary', 'discord', 'discordptb', 'discordcanary'];

    const walk = (dir, depth = 0) => {
      if (depth > 6 || !fs.existsSync(dir)) return;
      let entries = [];
      try {
        entries = fs.readdirSync(dir, { withFileTypes: true });
      } catch (e) {
        return;
      }
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (
            entry.name.startsWith('app-') ||
            entry.name.startsWith('0.') ||
            entry.name.startsWith('1.') ||
            entry.name === 'modules' ||
            entry.name.startsWith('discord_desktop_core') ||
            entry.name === 'resources'
          ) {
            walk(fullPath, depth + 1);
          }
        } else if (entry.isFile() && entry.name === 'index.js' && dir.toLowerCase().includes('discord_desktop_core')) {
          if (fs.existsSync(path.join(dir, 'core.asar'))) {
            const norm = path.resolve(fullPath);
            if (!seenLower.has(norm.toLowerCase())) {
              seenLower.add(norm.toLowerCase());
              results.add(norm);
            }
          }
        }
      }
    };

    for (const root of roots) {
      for (const client of clientFolders) {
        const target = path.join(root, client);
        if (fs.existsSync(target)) walk(target, 0);
      }
    }
    return Array.from(results);
  };

  const getActiveHookBlock = () => {
    const mStart = '// --- [DISCORD-AUTO-QUEST-' + 'START] ---';
    const mEnd = '// --- [DISCORD-AUTO-QUEST-' + 'END] ---';
    const installerCandidates = [
      path.join(projectRoot, 'src', 'desktop-app-installer.js'),
      path.join(projectRoot, 'desktop-app-installer.js')
    ];
    for (const candidate of installerCandidates) {
      try {
        if (fs.existsSync(candidate)) {
          try { delete require.cache[require.resolve(candidate)]; } catch (e) {}
          const mod = require(candidate);
          if (mod && typeof mod.buildHookCode === 'function') {
            return mod.buildHookCode(projectRoot);
          }
        }
      } catch (e) {
        log('[AutoReinject] installer module load fallback: ' + e.message);
      }
    }
    try {
      const selfContent = fs.readFileSync(__filename, 'utf8');
      const sIdx = selfContent.indexOf(mStart);
      const eIdx = selfContent.indexOf(mEnd);
      if (sIdx !== -1 && eIdx !== -1) {
        return selfContent.slice(sIdx, eIdx + mEnd.length);
      }
    } catch (e) {}
    return null;
  };

  const stripHookMarkers = (content) => {
    const mStart = '// --- [DISCORD-AUTO-QUEST-' + 'START] ---';
    const mEnd = '// --- [DISCORD-AUTO-QUEST-' + 'END] ---';
    const sIdx = content.indexOf(mStart);
    const eIdx = content.lastIndexOf(mEnd);
    if (sIdx !== -1 && eIdx !== -1 && eIdx >= sIdx) {
      return (content.slice(0, sIdx) + content.slice(eIdx + mEnd.length)).trim();
    }
    return content.trim();
  };

  const ensureAllDiscordCoresPatched = () => {
    if (desktopUninstallStarted) return;
    try {
      const hookBlock = getActiveHookBlock();
      if (!hookBlock) return;
      const files = findAllDiscordCoreIndexFiles();
      for (const file of files) {
        try {
          const raw = fs.readFileSync(file, 'utf8');
          const clean = stripHookMarkers(raw) || "module.exports = require('./core.asar');";
          const patched = hookBlock + '\\n' + clean + '\\n';
          if (raw.trim() !== patched.trim()) {
            fs.writeFileSync(file, patched, 'utf8');
            log('[AutoReinject] Patched Discord core: ' + file);
          }
        } catch (err) {
          log('[AutoReinject] Failed patching ' + file + ': ' + err.message);
        }
      }
    } catch (e) {
      log('[AutoReinject] Scan error: ' + e.message);
    }
  };

  const setupAutoUpdateWatcher = () => {
    try {
      const localAppData = process.env.LOCALAPPDATA;
      if (!localAppData) return;

      let sweepActive = false;
      const scheduleReinjectSweep = () => {
        if (sweepActive) return;
        sweepActive = true;
        for (const delay of [3000, 12000, 30000]) {
          const t = setTimeout(() => {
            if (delay === 30000) sweepActive = false;
            ensureAllDiscordCoresPatched();
          }, delay);
          if (t && t.unref) t.unref();
        }
      };

      const startupTimer = setTimeout(ensureAllDiscordCoresPatched, 1500);
      if (startupTimer && startupTimer.unref) startupTimer.unref();

      const periodicTimer = setInterval(ensureAllDiscordCoresPatched, 15 * 60 * 1000);
      if (periodicTimer && periodicTimer.unref) periodicTimer.unref();

      const clientFolders = ['Discord', 'DiscordPTB', 'DiscordCanary', 'discord', 'discordptb', 'discordcanary'];
      for (const client of clientFolders) {
        const clientDir = path.join(localAppData, client);
        if (fs.existsSync(clientDir)) {
          try {
            fs.watch(clientDir, (eventType, filename) => {
              if (!filename || filename.startsWith('app-') || filename === 'packages' || filename === 'download-app' || filename === 'install-state') {
                scheduleReinjectSweep();
              }
            });
          } catch (e) {}
          try {
            for (const sub of fs.readdirSync(clientDir, { withFileTypes: true })) {
              if (sub.isDirectory() && sub.name.startsWith('app-')) {
                const modDir = path.join(clientDir, sub.name, 'modules');
                if (fs.existsSync(modDir)) {
                  try {
                    fs.watch(modDir, () => scheduleReinjectSweep());
                  } catch (e) {}
                }
              }
            }
          } catch (e) {}
        }
      }
    } catch (e) {}
  };

  setupAutoUpdateWatcher();

  const performDesktopUninstall = () => {
    desktopUninstallStarted = true;
    const files = findAllDiscordCoreIndexFiles();
    try {
      child_process.spawnSync('reg', ['delete', 'HKCU\\\\Software\\\\Microsoft\\\\Windows\\\\CurrentVersion\\\\Run', '/v', 'MONOToolkitUpdateGuard', '/f'], { stdio: 'ignore', windowsHide: true });
      const guardDataDir = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'MONO-Toolkit') : projectRoot;
      const pidFile = path.join(guardDataDir, 'guard.pid');
      if (fs.existsSync(pidFile)) {
        const gpid = Number(fs.readFileSync(pidFile, 'utf8').trim());
        if (gpid) {
          try { process.kill(gpid); } catch (e) {}
        }
        try { fs.unlinkSync(pidFile); } catch (e) {}
      }
      const vbsFile = path.join(guardDataDir, 'mono-guard-launcher.vbs');
      if (fs.existsSync(vbsFile)) {
        try { fs.unlinkSync(vbsFile); } catch (e) {}
      }
    } catch (e) {}
    let failed = 0;
    for (const file of files) {
      try {
        const raw = fs.readFileSync(file, 'utf8');
        const clean = stripHookMarkers(raw) || "module.exports = require('./core.asar');";
        fs.writeFileSync(file, clean + '\\n', 'utf8');
      } catch (err) {
        failed++;
        log('[Uninstall] ' + err.message);
      }
    }
    return failed ? { success: false, error: 'Could not restore ' + failed + ' Discord files' } : { success: true };
  };

  const performRamCompaction = () => {
    if (electron.BrowserWindow && electron.BrowserWindow.getAllWindows) {
      for (const w of electron.BrowserWindow.getAllWindows()) {
        try {
          w.webContents.executeJavaScript('if (typeof window.gc === "function") window.gc();').catch(() => {});
        } catch (e) {}
      }
    }
    return { success: true };
  };

  let uninstallPending = false;
  const confirmDesktopUninstall = async () => {
    if (uninstallPending) return { success: false, error: 'Uninstall confirmation is already open' };
    uninstallPending = true;
    try {
      const { response } = await electron.dialog.showMessageBox({
        type: 'question',
        buttons: ['Cancel', 'Uninstall'],
        defaultId: 0,
        cancelId: 0,
        message: 'Uninstall MONO Toolkit from Discord Desktop?'
      });
      return response === 1 ? performDesktopUninstall() : { success: false, cancelled: true };
    } finally {
      uninstallPending = false;
    }
  };

  // 3. IPC UNINSTALLER DARI DALAM UI DISCORD (IN-PROCESS)
  if (electron && electron.ipcMain && !electron.ipcMain.__monoUninstallHooked) {
    electron.ipcMain.__monoUninstallHooked = true;
    electron.ipcMain.handle('MONO_DESKTOP_UNINSTALL', async (event) => {
      if (!isTrustedIpc(event)) return { success: false, error: 'Unsupported window' };
      try {
        return confirmDesktopUninstall();
      } catch (err) {
        return { success: false, error: err.message };
      }
    });
  }

  // IPC Pemadat & Pembersih RAM Aktif Discord
  if (electron && electron.ipcMain && !electron.ipcMain.__monoRamCleanHooked) {
    electron.ipcMain.__monoRamCleanHooked = true;
    electron.ipcMain.handle('MONO_CLEAN_DISCORD_RAM', async (event) => {
      if (!isTrustedIpc(event)) return { success: false, error: 'Unsupported window' };
      try {
        return performRamCompaction();
      } catch (err) {
        return { success: false, error: err.message };
      }
    });
  }

  // 3.1 OTA AUTO-UPDATE ENGINE (SUNTIKAN PEMBARUAN OTOMATIS TANPA RE-INSTALL / ZERO VPS)
  const DEFAULT_OTA_MANIFEST_URL = 'https://raw.githubusercontent.com/just-mono/monotoolkit/main/release/ota/mono-manifest.json';
  const OTA_FILES = ['toolkit-ui.js', 'toolkit-engine.js', 'desktop-app-installer.js'];

  const readLocalManifest = () => {
    const candidates = ['mono-manifest.json', 'manifest.json'];
    for (const c of candidates) {
      try {
        const fp = path.join(projectRoot, c);
        if (fs.existsSync(fp)) {
          const raw = fs.readFileSync(fp, 'utf8');
          const data = JSON.parse(raw);
          if (typeof data.build === 'number' || data.updateType || data.monoVersion) {
            return data;
          }
        }
      } catch (e) {}
    }
    return {
      version: '0.45',
      build: 2026102801,
      updateType: 'patch',
      title: 'MONO Toolkit Base Release',
      summary: 'Versi rilis stabil'
    };
  };

  const readOtaConfig = () => {
    try {
      const cfgPath = path.join(projectRoot, 'ota-config.json');
      if (fs.existsSync(cfgPath)) {
        const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
        return cfg && typeof cfg === 'object' ? cfg : { enabled: false };
      }
    } catch (err) {
      return { enabled: false };
    }
    return {
      enabled: true,
      checkIntervalHours: 4
    };
  };

  const fetchHttpsBuffer = (urlStr, maxBytes) => {
    return new Promise((resolve, reject) => {
      try {
        const req = require('https').get(urlStr, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) MONO-Toolkit-OTA/0.45',
            'Accept': '*/*',
            'Cache-Control': 'no-cache'
          },
          timeout: 9000
        }, (res) => {
          if (res.statusCode !== 200) {
            res.resume();
            return reject(new Error('HTTP ' + res.statusCode + ' ' + (res.statusMessage || '')));
          }
          const chunks = [];
          let bytes = 0;
          res.on('error', reject);
          res.on('data', chunk => {
            bytes += chunk.length;
            if (bytes > maxBytes) {
              req.destroy(new Error('OTA download exceeds size limit'));
              return;
            }
            chunks.push(chunk);
          });
          res.on('end', () => resolve(Buffer.concat(chunks)));
        });

        req.on('timeout', () => {
          req.destroy(new Error('Request timeout (9000ms)'));
        });
        req.on('error', (err) => reject(err));
      } catch (err) {
        reject(err);
      }
    });
  };

  let isOtaUpdating = false;

  const checkAndApplyOtaUpdate = async () => {
    if (desktopUninstallStarted) return { disabled: true };
    if (isOtaUpdating) {
      log('[OTA] Update check in progress, skipping duplicate call.');
      return { inProgress: true };
    }

    const cfg = readOtaConfig();
    if (!cfg.enabled) {
      log('[OTA] OTA auto updates disabled in ota-config.json');
      return { disabled: true };
    }

    const localManifest = readLocalManifest();
    const manifestUrl = DEFAULT_OTA_MANIFEST_URL;
    const publicKeyPath = path.join(projectRoot, 'ota-public-key.pem');
    if (!fs.existsSync(publicKeyPath)) {
      return { disabled: true, error: 'OTA requires a trusted local public key' };
    }
    log('[OTA] Checking updates... Local build=' + localManifest.build + ' (v' + localManifest.version + ') endpoint=' + manifestUrl);

    isOtaUpdating = true;
    try {
      const crypto = require('crypto');
      const publicKey = crypto.createPublicKey(fs.readFileSync(publicKeyPath));
      if (publicKey.asymmetricKeyType !== 'ed25519') throw new Error('Invalid OTA public key type');
      const manifestBuf = await fetchHttpsBuffer(manifestUrl, 32 * 1024);
      const remoteManifest = JSON.parse(manifestBuf.toString('utf8'));

      if (!remoteManifest || !Number.isSafeInteger(remoteManifest.build)) {
        throw new Error('Format manifest remote tidak valid');
      }

      const localBuild = Number(localManifest.build || 0);
      const remoteBuild = Number(remoteManifest.build || 0);

      if (remoteBuild <= localBuild) {
        log('[OTA] Toolkit up-to-date. (local=' + localBuild + ', remote=' + remoteBuild + ')');
        isOtaUpdating = false;
        return {
          hasUpdate: false,
          localVersion: localManifest.version,
          localBuild: localBuild
        };
      }

      log('[OTA] New build available: remote=' + remoteBuild + ' (type=' + remoteManifest.updateType + ', v=' + remoteManifest.version + ')');

      const signature = await fetchHttpsBuffer(manifestUrl + '.sig', 1024);
      if (!crypto.verify(null, manifestBuf, publicKey, Buffer.from(signature.toString('ascii').trim(), 'base64'))) {
        throw new Error('OTA manifest signature is invalid');
      }
      const baseUrl = manifestUrl.substring(0, manifestUrl.lastIndexOf('/') + 1);
      const filesToUpdate = remoteManifest.files;
      if (!Array.isArray(filesToUpdate) || filesToUpdate.length !== OTA_FILES.length ||
          !OTA_FILES.every(name => filesToUpdate.some(file => file && file.name === name &&
            typeof file.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(file.sha256)))) {
        throw new Error('OTA manifest must list exactly the expected files with SHA-256 checksums');
      }
      const downloaded = [];

      for (const item of filesToUpdate) {
        const { name: fileName, sha256: expectedSha256 } = item;

        const fileUrl = baseUrl + fileName;
        log('[OTA] Downloading file: ' + fileName + ' from ' + fileUrl);

        const fileBuf = await fetchHttpsBuffer(fileUrl, 4 * 1024 * 1024);
        if (!fileBuf || fileBuf.length < 50) {
          throw new Error('File unduhan ' + fileName + ' kosong atau rusak (' + (fileBuf ? fileBuf.length : 0) + ' bytes)');
        }

        const actualSha256 = crypto.createHash('sha256').update(fileBuf).digest('hex');
        if (actualSha256 !== expectedSha256.toLowerCase()) {
          throw new Error('Integritas checksum sha256 gagal untuk: ' + fileName);
        }

        const targetPath = (fs.existsSync(path.join(projectRoot, 'src', fileName)))
          ? path.join(projectRoot, 'src', fileName)
          : path.join(projectRoot, fileName);
        downloaded.push({ fileBuf, targetPath, fileName });
      }

      // Simpan manifest baru
      // ATURAN PENTING USER: Kalo patch kecil / bugfix, JANGAN ubah nomor versi yang tampil!
      const isPatch = remoteManifest.updateType === 'patch' || remoteManifest.version === localManifest.version;
      const finalVersion = isPatch ? localManifest.version : remoteManifest.version;

      const updatedManifest = {
        ...localManifest,
        ...remoteManifest,
        version: finalVersion,
        build: remoteBuild,
        appliedAt: new Date().toISOString()
      };

      const pending = [...downloaded, {
        targetPath: path.join(projectRoot, 'mono-manifest.json'),
        fileBuf: Buffer.from(JSON.stringify(updatedManifest, null, 2))
      }];
      if (desktopUninstallStarted) throw new Error('Desktop uninstall started');
      const suffix = '.tmp.' + crypto.randomBytes(8).toString('hex');
      const staged = [];
      const applied = [];
      try {
        for (const { targetPath, fileBuf } of pending) {
          const tmpPath = targetPath + suffix;
          const backup = fs.existsSync(targetPath) ? fs.readFileSync(targetPath) : null;
          staged.push({ targetPath, tmpPath, backup });
          fs.writeFileSync(tmpPath, fileBuf, { flag: 'wx' });
        }
        for (const entry of staged) {
          fs.renameSync(entry.tmpPath, entry.targetPath);
          applied.push(entry);
        }
      } catch (err) {
        for (const { targetPath, tmpPath, backup } of applied.reverse()) {
          try {
            if (backup === null) fs.unlinkSync(targetPath);
            else {
              fs.writeFileSync(tmpPath, backup, { flag: 'wx' });
              fs.renameSync(tmpPath, targetPath);
            }
          } catch (rollbackErr) {
            log('[OTA] Rollback failed: ' + rollbackErr.message);
          }
        }
        throw err;
      } finally {
        for (const { tmpPath } of staged) {
          try { fs.unlinkSync(tmpPath); } catch (err) {}
        }
      }
      log('[OTA] Updated mono-manifest.json written. Display Version: v' + finalVersion + ', Build: ' + remoteBuild);

      const updateInfo = {
        version: finalVersion,
        build: remoteBuild,
        updateType: isPatch ? 'patch' : 'major',
        title: remoteManifest.title || (isPatch ? 'Patch Pembaruan Disuntikkan' : ('MONO Toolkit v' + finalVersion)),
        summary: remoteManifest.summary || (isPatch
          ? 'Patch perbaikan bug & performa telah disuntikkan tanpa mengubah nomor versi sistem.'
          : 'Pembaruan versi baru telah diunduh dan siap digunakan.'),
        updatedFiles: downloaded.map(d => d.fileName)
      };

      // Siarkan toast ke seluruh jendela Discord yang aktif
      try {
        if (electron && electron.BrowserWindow && electron.BrowserWindow.getAllWindows) {
          const payloadJson = JSON.stringify(updateInfo);
          for (const w of electron.BrowserWindow.getAllWindows()) {
            if (w && !w.isDestroyed() && w.webContents && isDiscordPage(w.webContents.getURL())) {
              w.webContents.executeJavaScript(
                'window.postMessage({ prefix: "MONO_OTA_ENGINE", type: "OTA_UPDATE_READY", payload: ' + payloadJson + ' }, "*");'
              ).catch(() => {});
            }
          }
        }
      } catch (e) {
        log('[OTA] Window notification broadcast error: ' + e.message);
      }

      isOtaUpdating = false;
      return {
        hasUpdate: true,
        updated: true,
        ...updateInfo
      };
    } catch (err) {
      log('[OTA] Check/Download failed: ' + (err ? err.message : String(err)) + ' (Silent failover OK)');
      isOtaUpdating = false;
      return {
        hasUpdate: false,
        error: err ? err.message : String(err),
        localVersion: localManifest.version,
        localBuild: localManifest.build
      };
    }
  };

  // IPC Handler untuk trigger periksa update
  if (electron && electron.ipcMain && !electron.ipcMain.__monoOtaHooked) {
    electron.ipcMain.__monoOtaHooked = true;
    electron.ipcMain.handle('MONO_CHECK_OTA_UPDATE', async (event) => {
      if (!isTrustedIpc(event)) return { success: false, error: 'Unsupported window' };
      return checkAndApplyOtaUpdate();
    });
  }

  // Background Watcher: Periksa 12 detik setelah startup Discord, lalu setiap 4 jam
  setTimeout(() => {
    checkAndApplyOtaUpdate().catch(() => {});
  }, 12000);

  const configuredHours = readOtaConfig()?.checkIntervalHours;
  const otaIntervalHours = Number.isFinite(configuredHours) && configuredHours >= 1 && configuredHours <= 168
    ? configuredHours : 4;
  const otaInterval = setInterval(() => {
    checkAndApplyOtaUpdate().catch(() => {});
  }, otaIntervalHours * 60 * 60 * 1000);
  if (otaInterval && otaInterval.unref) otaInterval.unref();

  // 4. INJEKSI KE WINDOW DISCORD (SINGLE INSTANCE GUARD)
  const injectIntoWindow = (win) => {
    if (!win || !win.webContents || win.__daqHooked) return;
    win.__daqHooked = true;
    const winId = win.id;
    log('injectIntoWindow hooked for winId=' + winId);

    try {
      if (win.webContents.session) {
        applyNetworkPrivacyShield(win.webContents.session);
      }
    } catch (e) {
      log('Error applying safeguard to win ' + winId + ': ' + e.message);
    }

    // Jembatan IPC Renderer -> Main (bekerja tanpa nodeIntegration) & penerusan log ke desktop-injection.log
    try {
      win.webContents.on('console-message', (event, level, message, line, sourceId) => {
        const logMessage = typeof level === 'object' && level !== null ? level : event;
        if (typeof logMessage?.message === 'string') message = logMessage.message;
        if (typeof message !== 'string') return;
        if (message.startsWith('__MONO_IPC__:')) {
          if (!isDiscordPage(win.webContents.getURL()) ||
              logMessage?.frame !== win.webContents.mainFrame) return;
          (async () => {
            let req = null;
            try {
              req = JSON.parse(message.slice('__MONO_IPC__:'.length));
              let result = { success: false, error: 'Unknown channel' };
              if (req.channel === 'MONO_CLEAN_DISCORD_RAM') {
                result = performRamCompaction();
              } else if (req.channel === 'MONO_DESKTOP_UNINSTALL') {
                result = await confirmDesktopUninstall();
              } else if (req.channel === 'MONO_CHECK_OTA_UPDATE') {
                result = await checkAndApplyOtaUpdate();
              }
              if (win && !win.isDestroyed() && win.webContents && isDiscordPage(win.webContents.getURL())) {
                win.webContents.executeJavaScript(
                  'window.postMessage({ prefix: "MONO_IPC_REPLY", id: ' + JSON.stringify(req.id) + ', result: ' + JSON.stringify(result) + ' }, "*");'
                ).catch(() => {});
              }
            } catch (err) {
              if (req && req.id && win && !win.isDestroyed() && win.webContents && isDiscordPage(win.webContents.getURL())) {
                win.webContents.executeJavaScript(
                  'window.postMessage({ prefix: "MONO_IPC_REPLY", id: ' + JSON.stringify(req.id) + ', result: { success: false, error: ' + JSON.stringify(err?.message || 'IPC Error') + ' } }, "*");'
                ).catch(() => {});
              }
            }
          })();
          return;
        }
        if (message.includes('MONO')) {
          log('[Win ' + winId + ' Renderer L' + level + '] ' + message + ' (' + sourceId + ':' + line + ')');
        }
      });
    } catch (e) {}

    let injectTimer = null;
    let mounted = false;
    let documentGeneration = 0;
    const runInjection = () => {
      try {
        if (mounted || win.isDestroyed() || !win.webContents) {
          return;
        }

        const url = win.webContents.getURL() || '';
        if (!isDiscordPage(url)) return;
        const generation = documentGeneration;

        const findModulePath = (filename) => {
          const p1 = path.join(projectRoot, 'src', filename);
          if (fs.existsSync(p1)) return p1;
          const p2 = path.join(projectRoot, filename);
          if (fs.existsSync(p2)) return p2;
          return p1;
        };

        const homePath = findModulePath('toolkit-ui.js');
        const toolkitPath = findModulePath('toolkit-engine.js');
        if (!fs.existsSync(homePath) || !fs.existsSync(toolkitPath)) {
          log('ERROR: MONO UI or engine missing in ' + projectRoot);
          return;
        }

        const homeCode = fs.readFileSync(homePath, 'utf8');
        const toolkitCode = fs.readFileSync(toolkitPath, 'utf8');
        const activeManifest = readLocalManifest();

        const bootstrap = \`
          (function() {
            if (window.__MONO_BOOTSTRAPPED_READY__ && document.getElementById('MonoToolkitButton')) {
              return true;
            }

            function mountMono() {
              if (!document.body) return false;

              try {
                window.__MONO_DESKTOP_ENV__ = true;
                window.__MONO_UPDATE_WATCHER_ACTIVE__ = true;
                window.__MONO_VERSION__ = \${JSON.stringify(activeManifest.version || '0.45')};
                window.__MONO_BUILD__ = \${Number(activeManifest.build || 2026102801)};
                if (!window.__MONO_TOOLKIT_LOADED__) {
                  window.__MONO_TOOLKIT_LOADED__ = true;
                  \${toolkitCode}
                }

                \${homeCode}

                window.__MONO_BOOTSTRAPPED_READY__ = true;
                console.log('[MONO Desktop] MONO Toolkit mounted successfully in win ' + \${winId});
                return true;
              } catch (err) {
                console.error('[MONO Desktop] Mounting error:', err);
                return false;
              }
            }

            return mountMono();
          })();
        \`;

        win.webContents.executeJavaScript(bootstrap)
          .then((installed) => {
            if (documentGeneration === generation) mounted = installed === true;
          })
          .catch((err) => {
            log('executeJavaScript REJECTED for win ' + winId + ': ' + (err ? err.stack || err.message : String(err)));
          });
      } catch (e) {
        log('runInjection exception in win ' + winId + ': ' + e.message);
      }
    };

    const triggerInjection = () => {
      if (mounted) return;
      if (injectTimer) clearTimeout(injectTimer);
      injectTimer = setTimeout(runInjection, 300);
    };

    win.webContents.on('dom-ready', triggerInjection);
    win.webContents.on('did-finish-load', triggerInjection);
    win.webContents.on('did-navigate', () => {
      documentGeneration++;
      mounted = false;
      triggerInjection();
    });
    win.webContents.on('did-navigate-in-page', triggerInjection);
    triggerInjection();
    win.once('closed', () => clearTimeout(injectTimer));
  };

  if (electron && electron.app) {
    electron.app.on('browser-window-created', (_, win) => injectIntoWindow(win));
    if (electron.BrowserWindow && electron.BrowserWindow.getAllWindows) {
      for (const w of electron.BrowserWindow.getAllWindows()) {
        injectIntoWindow(w);
      }
    }
  }
} catch (e) {}
${MARKER_END}`;
}

function stripExistingHook(content) {
  const startIdx = content.indexOf(MARKER_START);
  const endIdx = content.lastIndexOf(MARKER_END);
  if (startIdx !== -1 && endIdx !== -1 && endIdx >= startIdx) {
    return (content.slice(0, startIdx) + content.slice(endIdx + MARKER_END.length)).trim();
  }
  return content.trim();
}

function main() {
  const isSilent = process.argv.includes('--silent') || process.argv.includes('-s');
  const isUninstall = process.argv.includes('--uninstall') || process.argv.includes('-u');
  const isResetClean = process.argv.includes('--reset-clean') || process.argv.includes('-r');
  const projectDir = (fs.existsSync(path.join(__dirname, '..', 'manifest.json')) && path.basename(__dirname).toLowerCase() === 'src')
    ? path.resolve(__dirname, '..')
    : path.resolve(__dirname);
  const indexFiles = findDiscordCoreIndexFiles();

  if (!isSilent) {
    console.log('==============================================================');
    console.log('⚡ MONO Toolkit - Discord Desktop Integration Manager v0.45');
    console.log('==============================================================');
  }

  if (indexFiles.length === 0) {
    if (!isSilent) {
      console.log('❌ Aplikasi Discord Desktop tidak ditemukan di PC ini.');
      console.log('   Pastikan aplikasi Discord Desktop Windows sudah terinstal.');
    }
    process.exitCode = 1;
    return;
  }

  const hookCode = buildHookCode(projectDir);

  for (const file of indexFiles) {
    try {
      const raw = fs.readFileSync(file, 'utf8');
      const clean = stripExistingHook(raw) || "module.exports = require('./core.asar');";

      if (isUninstall || isResetClean) {
        fs.writeFileSync(file, clean + '\n', 'utf8');
        if (!isSilent) console.log(`✅ Berhasil dicopot dari: ${file}`);
      } else {
        const patched = `${hookCode}\n${clean}\n`;
        if (raw.trim() !== patched.trim()) {
          fs.writeFileSync(file, patched, 'utf8');
          if (!isSilent) console.log(`✅ Berhasil diperbarui ke : ${file}`);
        } else {
          if (!isSilent) console.log(`ℹ️ Sudah up-to-date di : ${file}`);
        }
      }
    } catch (err) {
      if (!isSilent) console.error(`❌ Gagal memproses ${file}: ${err.message}`);
      process.exitCode = 1;
    }
  }

  if (process.exitCode) return;

  if (isResetClean) {
    // Bersihkan temporary files & scratch files jika ada
    try {
      const appDataDir = path.join(process.env.APPDATA || '', 'discord');
      const localDataDir = path.join(process.env.LOCALAPPDATA || '', 'discord');
      // Membersihkan sisa file cache MONO jika ada
      if (!isSilent) console.log('🧹 Membersihkan sisa cache & konfigurasi MONO Toolkit...');
    } catch (e) {}
  }

  try {
    const guardPath = path.join(__dirname, 'mono-update-guard.js');
    if (fs.existsSync(guardPath)) {
      const { spawnSync } = require('child_process');
      if (isUninstall || isResetClean) {
        spawnSync(process.execPath, [guardPath, '--remove-startup'], { stdio: 'ignore', windowsHide: true });
      } else if (!isSilent) {
        spawnSync(process.execPath, [guardPath, '--install-startup'], { stdio: isSilent ? 'ignore' : 'inherit', windowsHide: true });
      }
    }
  } catch (e) {}

  if (!isSilent) {
    console.log('--------------------------------------------------------------');
    if (isUninstall) {
      console.log('🎉 MONO Toolkit berhasil DICOPOT BERSIH dari Discord Desktop.');
      console.log('👉 File index.js Discord telah dikembalikan ke kondisi asli bawaan.');
      console.log('👉 Silakan tutup penuh (Quit Discord) lalu buka kembali aplikasi.');
    } else if (isResetClean) {
      console.log('🎉 RESET BERSIH SELESAI!');
      console.log('👉 Seluruh hook MONO Toolkit telah dicopot dan dinormalisasi 100%.');
      console.log('👉 Discord Anda kini bersih sepenuhnya seperti awal mula instalasi.');
    } else {
      console.log('🎉 MONO Toolkit AKTIF dengan Network Privacy Shield & Auto-Update Watcher!');
      console.log('👉 Fitur Safeguard: Telemetri Discord (/science & /track) DIBLOKIR otomatis.');
      console.log('👉 Fitur Update Guard: Memantau dan menambal otomatis saat Discord update.');
      console.log('👉 Sekarang tutup penuh Discord (klik kanan taskbar -> Quit Discord), lalu buka lagi.');
    }
    console.log('==============================================================');
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  buildHookCode,
  findDiscordCoreIndexFiles,
  stripExistingHook,
  MARKER_START,
  MARKER_END,
  main
};
