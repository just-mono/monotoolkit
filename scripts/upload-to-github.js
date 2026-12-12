const { spawnSync } = require('child_process');
const path = require('path');

const root = path.resolve(__dirname, '..');
const allowedRemotes = new Set([
  'https://github.com/just-mono/monotoolkit',
  'https://github.com/just-mono/monotoolkit.git',
  'git@github.com:just-mono/monotoolkit.git'
]);

function run(command, args, { capture = false, allowChanges = false } = {}) {
  const result = spawnSync(command, args, { cwd: root, encoding: 'utf8', stdio: capture ? 'pipe' : 'inherit' });
  if (result.error || (result.status !== 0 && !(allowChanges && result.status === 1))) {
    throw new Error(result.error?.message || `${command} ${args[0]} gagal (${result.status ?? result.signal})`);
  }
  return result;
}

try {
  const branch = run('git', ['branch', '--show-current'], { capture: true }).stdout.trim();
  if (branch !== 'main') throw new Error('Jalankan pengunggah dari branch main.');

  const head = run('git', ['rev-parse', '--quiet', '--verify', 'HEAD'], { capture: true, allowChanges: true });
  if (head.status === 0) {
    const legacyPaths = ['quest-code.js', 'src/quest-code.js', 'release/ota/quest-code.js',
      'tools/standalone-console.js', 'tools/bot-runner.js', 'tools/legacy'];
    const legacyCommit = run('git', ['log', '-1', '--format=%h', '--', ...legacyPaths], { capture: true }).stdout.trim();
    if (legacyCommit) {
      throw new Error('Riwayat branch masih memuat runner lama. Gunakan snapshot publik pada repositori Git baru.');
    }
  }

  const remotes = run('git', ['remote', 'get-url', '--push', '--all', 'origin'], { capture: true })
    .stdout.trim().toLowerCase().split(/\r?\n/);
  if (remotes.length !== 1 || !allowedRemotes.has(remotes[0])) {
    throw new Error('URL push origin harus menunjuk ke just-mono/monotoolkit.');
  }

  run(process.execPath, ['tools/validate-extension.js']);
  run(process.execPath, ['tools/scan-clean.js']);
  run('git', ['add', '-A']);
  run(process.execPath, ['tools/scan-clean.js', '--index']);

  const staged = run('git', ['diff', '--cached', '--quiet'], { allowChanges: true });
  if (staged.status === 1) {
    run('git', ['commit', '-m', 'Update MONO Toolkit']);
  }
  run('git', ['push', '-u', 'origin', 'main']);
  console.log('MONO Toolkit berhasil di-push ke GitHub.');
} catch (error) {
  console.error(`Upload berhenti. ${error.message}`);
  process.exitCode = 1;
}
