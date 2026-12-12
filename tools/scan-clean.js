const fs = require('fs');
const { execFileSync } = require('child_process');
const path = require('path');

const root = path.resolve(__dirname, '..');
const scanIndex = process.argv.includes('--index');
const git = args => execFileSync('git', args, { cwd: root, maxBuffer: 32 * 1024 * 1024 });
const fileArgs = scanIndex ? ['--cached'] : ['--cached', '--others', '--exclude-standard'];
const files = new Set(git(['ls-files', '-z', ...fileArgs]).toString('utf8').split('\0').filter(Boolean));

const patterns = [
  { name: 'discord mod', regex: /discord\s*mods?\b/i },
  { name: 'client mod', regex: /client\s*mods?\b/i },
  { name: 'fake nitro', regex: /fake\s*nitro/i },
  { name: 'free nitro', regex: /free\s*nitro/i },
  { name: 'self-bot', regex: /self[-_\s]*bot/i },
  { name: 'grabber', regex: /grabber/i },
  { name: 'stealer', regex: /stealer/i },
  { name: 'token grab', regex: /token\s*grab/i },
  { name: 'dayutari', regex: /dayutari/i },
  { name: 'vencord', regex: /vencord/i },
  { name: 'betterdiscord', regex: /betterdiscord/i },
  { name: 'powercord', regex: /powercord/i },
  { name: 'hack', regex: /hack/i },
  { name: 'exploit', regex: /exploit/i },
  { name: 'spammer', regex: /spammer/i },
  { name: 'nuker', regex: /nuker/i },
  { name: 'modding', regex: /modding/i },
  { name: 'bypass', regex: /bypass/i },
  { name: 'spoof', regex: /spoof/i },
  { name: 'leveldb token extraction', regex: /Local Storage[\\/]+leveldb|dQw4w9WgXcQ/i },
  { name: 'personal path leak', regex: /(?:[a-z]:\\Users\\[\w.-]+|\/Users\/[\w.-]+|file:\/\/\/[a-z]:\/)/i },
  { name: 'personal email', regex: /[a-z0-9._%+-]+@(?:gmail|yahoo|hotmail|outlook)\.com/i },
  { name: 'hardcoded discord webhook', regex: /https:\/\/(?:ptb\.|canary\.)?discord(?:app)?\.com\/api\/(?:v\d+\/)?webhooks\/\d{16,24}\/[A-Za-z0-9_-]{30,}/i },
  { name: 'private key', regex: /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/ },
  { name: 'GitHub credential', regex: /\b(?:gh[pousr]_[a-z0-9]{30,}|github_pat_[a-z0-9_]{55,})\b/i },
  { name: 'Discord credential', regex: /\b(?:mfa\.[\w-]{70,}|[\w-]{23,28}\.[\w-]{6,8}\.[\w-]{27,110})\b/ },
  { name: 'AWS access key ID', regex: /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/ },
  { name: 'Google API key', regex: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { name: 'Slack credential', regex: /\bxox[baprs]-[0-9A-Za-z-]{15,}/ }
];

const publicMetadataPatterns = [
  { name: 'public flagged term (auto quest)', regex: /auto\s*quest/i },
  { name: 'public flagged term (claim orbs)', regex: /claim\s*orbs/i },
  { name: 'public flagged term (store game currency)', regex: /\b(robux|valorant\s*vp)\b/i }
];

const isPublicDocOrMeta = (file) => (
  file === 'README.md' ||
  file === 'PRIVACY.md' ||
  file === 'SECURITY.md' ||
  file === 'CREDITS.md' ||
  file === 'package.json' ||
  file === 'manifest.json' ||
  file.startsWith('docs/')
);

const binaryExts = new Set(['.png', '.jpg', '.jpeg', '.gif', '.ico', '.zip', '.webp', '.woff', '.woff2']);
let totalHits = 0;

for (const file of files) {
  if (file === 'tools/scan-clean.js') continue;
  const lower = file.toLowerCase();
  if ([...binaryExts].some(ext => lower.endsWith(ext))) continue;

  try {
    const filePath = path.join(root, file);
    if (!scanIndex && !fs.existsSync(filePath)) continue;
    const content = (scanIndex ? git(['show', ':' + file]) : fs.readFileSync(filePath)).toString('utf8');
    const lines = content.split('\n');
    const activePatterns = isPublicDocOrMeta(file)
      ? [...patterns, ...publicMetadataPatterns]
      : patterns;

    for (const p of activePatterns) {
      if (p.regex.test(content)) {
        lines.forEach((line, idx) => {
          if (p.regex.test(line)) {
            console.log(`[HIT] "${p.name}" in ${file}:${idx + 1}`);
            totalHits++;
          }
        });
      }
    }
  } catch (e) {
    console.error(`Could not scan ${file}`);
    totalHits++;
  }
}

console.log('Total hits:', totalHits);
if (totalHits > 0) {
  process.exitCode = 1;
}
