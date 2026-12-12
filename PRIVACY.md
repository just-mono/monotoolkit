# Privacy Policy for MONO Toolkit

**Last Updated:** 2026-12-13

## Data Handling

MONO Toolkit runs locally on your device and does not operate any developer backend, analytics server, or telemetry collector:

- It reads session context from Discord's active client runtime only inside your local browser/Discord session.
- It uses your active session solely when performing user-initiated actions directly against official Discord endpoints (`discord.com`).
- MONO stores preferences locally. When the updated panel starts, it removes entries from MONO's retired account vault. Account switching is handled by Discord.
- Live Chat Translation sends text to external translation providers. Manual translation sends the text you choose. Incoming translation and outgoing preview send the relevant chat text when you enable those modes.

## Permissions & Scope

When installed as a Chromium MV3 Extension:

- **Host permissions** (`discord.com`, `canary.discord.com`, `ptb.discord.com`) allow the UI and scripts to operate inside Discord tabs.
- **ActiveTab** lets the toolbar action identify the current Discord tab and open the MONO panel. The background translation fallback uses the `translate.googleapis.com` host permission.
- **DeclarativeNetRequest** applies local request header/privacy rules defined in `src/rules.json`.

## User Responsibility

Internal web runtime structures are not a public third-party API. Review the source code before installing and use the toolkit responsibly in accordance with applicable terms and local laws.

## Repository & Contact

For issues, audits, or questions, open an issue on the official repository:
[https://github.com/just-mono/monotoolkit](https://github.com/just-mono/monotoolkit)
