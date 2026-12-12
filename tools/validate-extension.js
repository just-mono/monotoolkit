const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const manifestPath = path.join(root, 'manifest.json');

function fail(message) {
  console.error(`VALIDATION FAILED: ${message}`);
  process.exitCode = 1;
}

function exists(filePath) {
  return fs.existsSync(filePath);
}

function resolveLocalPath(relativePath) {
  const resolved = path.resolve(root, relativePath);
  const relative = path.relative(root, resolved);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error(`Manifest path escapes project directory: ${relativePath}`);
  }
  return resolved;
}

try {
  if (!exists(manifestPath)) {
    throw new Error('Manifest file not found');
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (manifest.manifest_version !== 3) {
    throw new Error('Manifest must use version 3');
  }

  const requiredFiles = ['src/background.js', 'src/toolkit-ui.js', 'src/toolkit-engine.js'];
  const missingFiles = requiredFiles.filter((file) => !exists(path.join(root, file)));
  if (missingFiles.length > 0) {
    throw new Error(`Missing required files: ${missingFiles.join(', ')}`);
  }

  if (!manifest.background?.service_worker) {
    throw new Error('Manifest is missing a service worker');
  }

  const declaredFiles = [
    manifest.background.service_worker,
    ...(manifest.content_scripts || []).flatMap((entry) => [...(entry.js || []), ...(entry.css || [])]),
    ...Object.values(manifest.icons || {}),
    ...Object.values(manifest.action?.default_icon || {})
  ];

  for (const file of declaredFiles) {
    if (!exists(resolveLocalPath(file))) {
      throw new Error(`Manifest file reference missing: ${file}`);
    }
  }

  const hostPermissions = manifest.host_permissions || [];
  for (const entry of manifest.content_scripts || []) {
    for (const match of entry.matches || []) {
      if (!hostPermissions.includes(match)) {
        throw new Error(`Content script match has no matching host permission: ${match}`);
      }
    }
  }

  const requiredPermissions = ['declarativeNetRequestWithHostAccess', 'activeTab'];
  for (const permission of requiredPermissions) {
    if (!(manifest.permissions || []).includes(permission)) {
      throw new Error(`Manifest permission missing: ${permission}`);
    }
  }

  const resources = (manifest.web_accessible_resources || []).flatMap((item) => item.resources || []);
  for (const resource of resources) {
    const wildcardIndex = resource.indexOf('*');
    const localPath = wildcardIndex === -1 ? resource : resource.slice(0, wildcardIndex);
    const resolved = resolveLocalPath(localPath || '.');
    if (!exists(resolved)) {
      throw new Error(`web_accessible_resources path missing: ${resource}`);
    }
  }

  const jsFiles = fs.readdirSync(path.join(root, 'src')).filter((file) => file.endsWith('.js'));
  for (const file of jsFiles) {
    const absolute = path.join(root, 'src', file);
    const result = spawnSync(process.execPath, ['--check', absolute], { stdio: 'pipe' });
    if (result.status !== 0) {
      throw new Error(`${file} failed syntax validation: ${result.stderr.toString().trim() || result.stdout.toString().trim()}`);
    }
  }

  console.log(`Extension structure passed: ${declaredFiles.length} manifest references and ${jsFiles.length} JavaScript files checked.`);
} catch (error) {
  fail(error.message);
}
