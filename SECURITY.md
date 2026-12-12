# Security Policy

## Local-Only Architecture

MONO Toolkit is designed as a 100% client-side, open-source toolkit:

- **Zero External Telemetry or Backend**: The project contains no remote command-and-control server, analytics endpoint, or credential-exfiltration code.
- **Account Switching**: Use Discord's built-in Account Switcher. MONO removes saved session credentials from its retired account vault when the updated panel starts.
- **Signed Desktop Updates**: The updated desktop client accepts OTA updates over HTTPS from the repository's fixed endpoint. It requires a trusted local `ota-public-key.pem`, an Ed25519 manifest signature, and SHA-256 checksums for all update files.
- **Upload Checks**: The upload command validates extension structure and scans both the working tree and staged files for known secret patterns.

Build signed packages with `npm run build:release` and set `MONO_OTA_SIGNING_KEY` to the path of your Ed25519 private key outside the repository. The installer package includes the public key. Publish `mono-manifest.json.sig` together with the manifest and runtime files. Establish trust by distributing that installer through your trusted release channel before enabling OTA. Clients running the previous updater need to reinstall to get signature verification.

## Reporting a Vulnerability

If you discover a security bug or privacy issue in this repository, please report it privately via GitHub Security Advisories at:
https://github.com/just-mono/monotoolkit/security/advisories

Please do not open public issues with sensitive vulnerability details or private credentials.
