<p align="center"><img src="assets/icon.png" width="88" height="88" alt="Logo MONO Toolkit"></p>

<h1 align="center">MONO Toolkit</h1>

<p align="center">Terjemahkan obrolan, lindungi tampilan saat streaming, dan simpan arsip chat Discord.</p>

<p align="center">
  <a href="https://github.com/just-mono/monotoolkit/releases/latest">Unduh rilis terbaru</a> ·
  <a href="#pemasangan">Panduan pemasangan</a> ·
  <a href="LICENSE">GPL-3.0</a>
</p>

MONO Toolkit adalah proyek open source independen untuk komunitas multibahasa, streamer, dan pengguna yang ingin menyimpan arsip percakapan. Panelnya membuka Live Translator secara langsung dan menyediakan alat privasi, media, serta pengelolaan ruang kerja dalam satu tempat.

## Unduhan

| Paket | Untuk siapa | Unduh |
| --- | --- | --- |
| Installer Windows | Pengguna Discord Desktop di Windows | [MONO-Toolkit-Windows.zip](https://github.com/just-mono/monotoolkit/releases/latest/download/MONO-Toolkit-Windows.zip) |
| Ekstensi Chromium | Chrome, Edge, Brave, dan browser Android yang mendukung ekstensi | [MONO-Toolkit-Chromium.zip](https://github.com/just-mono/monotoolkit/releases/latest/download/MONO-Toolkit-Chromium.zip) |
| Userscript | Browser yang mendukung pengelola userscript | [mono-toolkit.user.js](https://github.com/just-mono/monotoolkit/releases/latest/download/mono-toolkit.user.js) |

File [checksum SHA-256](https://github.com/just-mono/monotoolkit/releases/latest/download/SHA256SUMS.txt) tersedia untuk memeriksa integritas paket unduhan.

## Fitur

- **Live Translator** menampilkan terjemahan di bawah pesan dan dapat menyiapkan pratinjau terjemahan sebelum sebuah pesan dikirim.
- **Streamer Masker** mengaburkan teks, nama, avatar, dan media yang dipilih saat layar dibagikan.
- **Arsip chat offline** mengekspor percakapan ke HTML, TXT, atau JSON.
- **Alat media dan ruang kerja** mencakup pratinjau emoji, soundboard, penyimpanan media, pembersih pesan, dan penataan channel serta izin server.
- **Tema dan privasi** mencakup pilihan tema, log lokal, serta pemeriksaan tautan mencurigakan.

## Pemasangan

### Browser Chromium

1. Ekstrak ZIP ekstensi.
2. Buka `chrome://extensions` atau `edge://extensions` dan aktifkan **Developer mode**.
3. Pilih **Load unpacked**, lalu buka folder yang berisi `manifest.json`.
4. Muat ulang tab Discord dan klik ikon MONO untuk membuka panel.

### Windows Desktop

1. Ekstrak ZIP installer dan jalankan `PASANG-MONO-TOOLKIT.bat`.
2. Buka kembali Discord Desktop jika diperlukan.
3. Untuk mencopotnya, jalankan `COPOT-MONO-TOOLKIT.bat` dari paket yang sama.

Installer mengubah integrasi lokal Discord Desktop. Paket rilis ini menggunakan instalasi manual. Pindah akun melalui **Switch Accounts** bawaan Discord.

### Android dan userscript

Gunakan browser yang mendukung paket pilihanmu, lalu ikuti [panduan pemasangan mobile](docs/PANDUAN-TESTER-MOBILE.md).

## Pintasan

| Pintasan | Tindakan |
| --- | --- |
| `Alt + Q` | Buka atau tutup panel MONO |
| `Alt + S` | Aktifkan atau nonaktifkan Streamer Masker |
| `Alt + T` | Aktifkan atau nonaktifkan penerjemahan pesan keluar |
| `Alt + Enter` | Kirim pesan asli atau terjemahkan sesuai mode aktif |
| `Alt` + klik pesan | Terjemahkan pesan ke Bahasa Indonesia |

## Privasi, bantuan, dan kontribusi

MONO menyimpan preferensi secara lokal. Saat penerjemahan dipakai, teks yang relevan dikirim ke penyedia terjemahan eksternal. Baca [kebijakan privasi](PRIVACY.md) untuk detail mode masuk, keluar, dan manual.

- Laporkan bug melalui [GitHub Issues](https://github.com/just-mono/monotoolkit/issues). Sertakan versi MONO, platform, langkah reproduksi, serta hasil yang diharapkan.
- Laporkan kerentanan melalui jalur privat di [Security Policy](SECURITY.md).
- Untuk berkontribusi, lihat [arsitektur proyek](docs/ARCHITECTURE.md) dan jalankan `npm run test:extension` serta `npm run scan` sebelum mengirim perubahan.
- Proyek ini menggunakan [GNU GPL v3](LICENSE). Atribusi tercantum di [CREDITS.md](CREDITS.md).
