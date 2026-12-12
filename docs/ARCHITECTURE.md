# Arsitektur MONO Toolkit

| Lokasi | Peran |
| --- | --- |
| `src/toolkit-ui.js` | Panel, pintasan, penerjemah, masker layar, dan tampilan fitur. |
| `src/toolkit-engine.js` | Integrasi runtime Discord, log lokal, ekspor, media, dan alat server. |
| `src/background.js` dan `src/rules.json` | Tombol toolbar, fallback terjemahan, dan aturan request ekstensi Chromium. |
| `src/desktop-app-installer.js` dan `src/mono-update-guard.js` | Pemasangan, pencopotan, dan pemantauan integrasi desktop Windows. |
| `installer/` | Skrip pemasangan dan pemeliharaan Windows. |
| `scripts/` dan `tools/` | Pembuatan paket, aset, dan validasi. |
| `assets/` | Ikon dan logo MONO. |

## Cara komponen terhubung

Ekstensi MV3 mendeklarasikan panel dan engine di `manifest.json`. Keduanya berkomunikasi menggunakan pesan di jendela yang sama. Engine menangani interaksi dengan runtime Discord. Panel menangani tampilan, preferensi, dan input pengguna. Service worker menerima permintaan fallback terjemahan dan mengarahkan klik ikon ekstensi ke panel.

Paket Windows menggunakan modul UI dan engine yang sama. Integrasi desktop berjalan setelah halaman Discord siap. Watchdog menangani instalasi Discord yang diperbarui. Lihat [Security Policy](../SECURITY.md) untuk proses pembaruan desktop bertanda tangan.

## Pengembangan dan distribusi

```sh
npm run test:extension
npm run scan
```

Jalankan `npm run build:release` di Windows untuk membuat installer, userscript, dan berkas OTA lokal. Paket pengguna didistribusikan lewat [GitHub Releases](https://github.com/just-mono/monotoolkit/releases). Publikasikan berkas OTA hanya setelah manifest ditandatangani.
