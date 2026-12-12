# MONO Toolkit architecture

| Location | Purpose |
| --- | --- |
| `src/toolkit-ui.js` | Panel, shortcuts, translator, screen masking, and feature views. |
| `src/toolkit-engine.js` | Discord runtime integration, local logs, exports, media, and server tools. |
| `src/background.js` and `src/rules.json` | Toolbar action, translation fallback, and Chromium extension request rules. |
| `src/desktop-app-installer.js` and `src/mono-update-guard.js` | Installation, removal, and monitoring of the Windows desktop integration. |
| `installer/` | Windows installation and maintenance scripts. |
| `scripts/` and `tools/` | Packaging, assets, and validation. |
| `assets/` | MONO icons and branding. |

## How the components connect

The MV3 extension declares the panel and engine in `manifest.json`. They communicate through messages in the same window. The engine handles interactions with Discord's runtime. The panel handles display, preferences, and user input. The service worker handles translation fallback requests and opens the panel when the extension icon is clicked.

The Windows package uses the same UI and engine modules. Desktop integration starts once the Discord page is ready. The watchdog handles Discord installation updates. See the [security policy](../SECURITY.md) for signed desktop updates.

## Development and distribution

Run `npm run test:extension` and `npm run scan` to validate changes. Run `npm run build:release` on Windows to build the installer, userscript, and local OTA files. User packages are distributed through [GitHub Releases](https://github.com/just-mono/monotoolkit/releases). Publish OTA files only after signing the manifest.
