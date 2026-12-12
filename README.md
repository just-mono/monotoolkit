<p align="center"><img src="assets/icon.png" width="88" height="88" alt="MONO Toolkit logo"></p>

<h1 align="center">MONO Toolkit</h1>

<p align="center">Translate conversations, protect your screen while streaming, and save Discord chat archives.</p>

<p align="center"><a href="https://github.com/just-mono/monotoolkit/releases/latest">Download the latest release</a> · <a href="#installation">Installation</a> · <a href="LICENSE">GPL-3.0</a></p>

MONO Toolkit is an independent open-source project for multilingual communities, streamers, and people who want to archive conversations. Its panel brings translation, privacy, media, and workspace tools together.

## Downloads

| Package | Platform | Download |
| --- | --- | --- |
| Windows installer | Discord Desktop on Windows | [MONO-Toolkit-Windows.zip](https://github.com/just-mono/monotoolkit/releases/latest/download/MONO-Toolkit-Windows.zip) |
| Chromium extension | Chrome, Edge, Brave, and compatible Android browsers | [MONO-Toolkit-Chromium.zip](https://github.com/just-mono/monotoolkit/releases/latest/download/MONO-Toolkit-Chromium.zip) |
| Userscript | Browsers with a userscript manager | [mono-toolkit.user.js](https://github.com/just-mono/monotoolkit/releases/latest/download/mono-toolkit.user.js) |

Use [SHA-256 checksums](https://github.com/just-mono/monotoolkit/releases/latest/download/SHA256SUMS.txt) to verify your downloads.

## Features

- **Live Translator** displays translations below messages and can preview outgoing translations before sending.
- **Streamer Masker** blurs selected messages, names, avatars, and media when sharing your screen.
- **Offline chat archive** exports conversations to HTML, TXT, or JSON.
- **Media and workspace tools** include emoji previews, soundboard audio, media downloads, message cleanup, and server channel and permission tools.
- **Themes and privacy** include appearance presets, local logs, and suspicious-link checks.

## Installation

### Chromium browser

1. Extract the extension ZIP.
2. Open `chrome://extensions` or `edge://extensions` and enable **Developer mode**.
3. Select **Load unpacked** and choose the folder containing `manifest.json`.
4. Reload Discord and click the MONO icon to open the panel.

### Windows Desktop

1. Extract the installer ZIP and run `PASANG-MONO-TOOLKIT.bat`.
2. Reopen Discord Desktop if needed.
3. To uninstall, run `COPOT-MONO-TOOLKIT.bat` from the same package.

The installer modifies the local Discord Desktop integration. This release uses manual installation. Use Discord's built-in **Switch Accounts** to change accounts.

### Android and userscripts

Use a compatible browser and follow the [mobile installation guide](docs/PANDUAN-TESTER-MOBILE.md).

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Alt + Q` | Open or close the MONO panel |
| `Alt + S` | Toggle Streamer Masker |
| `Alt + T` | Toggle outgoing message translation |
| `Alt + Enter` | Send the original message or translate it, depending on the active mode |
| `Alt` + click a message | Translate the message into Indonesian |

## Privacy, support, and contributions

MONO stores preferences locally. When translation is enabled, relevant text is sent to external translation providers. Read the [privacy policy](PRIVACY.md) for details about incoming, outgoing, and manual translation.

- Report bugs through [GitHub Issues](https://github.com/just-mono/monotoolkit/issues). Include your MONO version, platform, reproduction steps, and expected behavior.
- Report security vulnerabilities privately as described in the [security policy](SECURITY.md).
- To contribute, read the [project architecture](docs/ARCHITECTURE.md) and run `npm run test:extension` and `npm run scan` before submitting changes.
- This project uses the [GNU GPL v3](LICENSE). See [CREDITS.md](CREDITS.md) for attribution.
