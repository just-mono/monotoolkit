(function() {
  'use strict';

  const currentPath = window.location.pathname;
  if (
    !window.__MONO_DESKTOP_ENV__ && (
      currentPath.startsWith('/login') ||
      currentPath.startsWith('/register') ||
      currentPath.startsWith('/reset') ||
      currentPath.startsWith('/oauth2')
    )
  ) {
    return;
  }

  const UI_INSTANCE_ID = `${Date.now()}_${Math.random().toString(36).slice(2)}`;
  window.__MONO_UI_INSTANCE__ = UI_INSTANCE_ID;
  const isCurrentUi = () => window.__MONO_UI_INSTANCE__ === UI_INSTANCE_ID;

  let isPanelExpanded = false;
  let isMiniMode = false;
  let isUiHidden = false;
  let uiPos = { right: 20, bottom: 20 };

  // 4 Master Pillars & Sub-tabs Architecture
  let activePillar = 'tools';
  let activeSubTab = {
    activity: 'nitro',
    privacy: 'masker',
    tools: 'translator',
    system: 'theme'      // 'theme' | 'stealth' | 'credits'
  };
  let activeTab = activeSubTab[activePillar]; // Synchronized with activeSubTab[activePillar]

  let activeNitroSubTab = 'emoji'; // 'emoji' | 'soundboard'
  let activeLoggerFilter = 'all'; // 'all' | 'ghost' | 'deleted' | 'edited' | 'media' | 'voice'
  let activeServerSubTab = 'store'; // 'store' | 'architect' | 'embed'
  let expandButtonReference = null;

  // Resilient Storage Helper (Survives Discord deleting window.localStorage)
  const monoStorage = window.__MONO_STORAGE__ || (window.__MONO_STORAGE__ = (() => {
    let cached = null;
    const resolve = () => {
      if (cached) {
        try { cached.getItem('__mono_probe__'); return cached; } catch (e) { cached = null; }
      }
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.getItem('__mono_probe__');
          cached = window.localStorage;
          return cached;
        }
      } catch (e) {}
      try {
        const parent = document.head || document.documentElement || document.body;
        if (parent) {
          let frame = document.getElementById('__mono_storage_frame__');
          if (!frame) {
            frame = document.createElement('iframe');
            frame.id = '__mono_storage_frame__';
            frame.style.display = 'none';
            parent.appendChild(frame);
          }
          const ls = frame.contentWindow && frame.contentWindow.localStorage;
          if (ls) {
            ls.getItem('__mono_probe__');
            cached = ls;
            return cached;
          }
        }
      } catch (e) {}
      return null;
    };
    return {
      getItem(k) { try { return resolve()?.getItem(k) ?? null; } catch (e) { return null; } },
      setItem(k, v) { try { resolve()?.setItem(k, String(v)); } catch (e) {} },
      removeItem(k) { try { resolve()?.removeItem(k); } catch (e) {} }
    };
  })());

  // Multi-Language Localization System (English US Default & Indonesian)
  let currentLang = 'en';
  try {
    currentLang = monoStorage.getItem('mono_toolkit_lang') || 'en';
  } catch (e) {}

  // Dynamic Versioning & Build Identification (Preserves display version on minor patches)
  function getAppVersion() {
    return (typeof window !== 'undefined' && window.__MONO_VERSION__) ? String(window.__MONO_VERSION__) : '0.45';
  }
  function getAppBuild() {
    return (typeof window !== 'undefined' && window.__MONO_BUILD__) ? Number(window.__MONO_BUILD__) : 2026102801;
  }

  // Pure Vector SVG Flags (100% Offline, Sharp, & Solves Windows missing emoji flags issue)
  function renderFlagSvg(code, w = 18, h = 12) {
    const c = String(code || '').toLowerCase();
    const b = 'width="' + w + '" height="' + h + '" viewBox="0 0 20 14" style="border-radius:2.5px; vertical-align:middle; display:inline-block; border:1px solid rgba(255,255,255,0.2); flex-shrink:0; box-shadow:0 1px 3px rgba(0,0,0,0.35);"';
    if (c === 'id') {
      return '<svg ' + b + '><rect width="20" height="7" fill="#E70011"/><rect y="7" width="20" height="7" fill="#FFFFFF"/></svg>';
    }
    if (c === 'en' || c === 'us') {
      // Pure Vector US Flag (Stars & Stripes 🇺🇸 - Sharp on all Windows displays)
      return '<svg ' + b + '><rect width="20" height="14" fill="#B22234"/><rect y="1.08" width="20" height="1.08" fill="#FFFFFF"/><rect y="3.23" width="20" height="1.08" fill="#FFFFFF"/><rect y="5.38" width="20" height="1.08" fill="#FFFFFF"/><rect y="7.54" width="20" height="1.08" fill="#FFFFFF"/><rect y="9.69" width="20" height="1.08" fill="#FFFFFF"/><rect y="11.85" width="20" height="1.08" fill="#FFFFFF"/><rect width="8.5" height="7.54" fill="#3C3B6E"/><circle cx="2.1" cy="1.9" r="0.65" fill="#FFFFFF"/><circle cx="4.2" cy="1.9" r="0.65" fill="#FFFFFF"/><circle cx="6.3" cy="1.9" r="0.65" fill="#FFFFFF"/><circle cx="3.15" cy="3.8" r="0.65" fill="#FFFFFF"/><circle cx="5.25" cy="3.8" r="0.65" fill="#FFFFFF"/><circle cx="2.1" cy="5.7" r="0.65" fill="#FFFFFF"/><circle cx="4.2" cy="5.7" r="0.65" fill="#FFFFFF"/><circle cx="6.3" cy="5.7" r="0.65" fill="#FFFFFF"/></svg>';
    }
    if (c === 'gb' || c === 'uk') {
      return '<svg ' + b + '><rect width="20" height="14" fill="#012169"/><path d="M0,0 L20,14 M20,0 L0,14" stroke="#FFFFFF" stroke-width="2.8"/><path d="M0,0 L20,14 M20,0 L0,14" stroke="#C8102E" stroke-width="1.6"/><path d="M10,0 V14 M0,7 H20" stroke="#FFFFFF" stroke-width="4.2"/><path d="M10,0 V14 M0,7 H20" stroke="#C8102E" stroke-width="2.4"/></svg>';
    }
    if (c === 'ja' || c === 'jp') {
      return '<svg ' + b + '><rect width="20" height="14" fill="#FFFFFF"/><circle cx="10" cy="7" r="4.2" fill="#BC002D"/></svg>';
    }
    if (c === 'de') {
      return '<svg ' + b + '><rect width="20" height="4.66" fill="#000000"/><rect y="4.66" width="20" height="4.66" fill="#DD0000"/><rect y="9.33" width="20" height="4.67" fill="#FFCE00"/></svg>';
    }
    if (c === 'fr') {
      return '<svg ' + b + '><rect width="6.66" height="14" fill="#002395"/><rect x="6.66" width="6.66" height="14" fill="#FFFFFF"/><rect x="13.33" width="6.67" height="14" fill="#ED2939"/></svg>';
    }
    if (c === 'ru') {
      return '<svg ' + b + '><rect width="20" height="4.66" fill="#FFFFFF"/><rect y="4.66" width="20" height="4.66" fill="#0039A6"/><rect y="9.33" width="20" height="4.67" fill="#D52B1E"/></svg>';
    }
    if (c === 'es') {
      return '<svg ' + b + '><rect width="20" height="3.5" fill="#AA151B"/><rect y="3.5" width="20" height="7" fill="#F1BF00"/><rect y="10.5" width="20" height="3.5" fill="#AA151B"/></svg>';
    }
    if (c === 'zh-cn' || c === 'cn') {
      return '<svg ' + b + '><rect width="20" height="14" fill="#DE2910"/><polygon points="4,2.2 4.8,4.5 2.8,3.1 5.2,3.1 3.2,4.5" fill="#FFDE00"/></svg>';
    }
    if (c === 'ko' || c === 'kr') {
      return '<svg ' + b + '><rect width="20" height="14" fill="#FFFFFF"/><circle cx="10" cy="7" r="3.5" fill="#C60C30"/><path d="M6.5,7 A3.5,3.5 0 0,0 13.5,7 A1.75,1.75 0 0,0 10,7 A1.75,1.75 0 0,1 6.5,7" fill="#003478"/></svg>';
    }
    if (c === 'pt' || c === 'br') {
      return '<svg ' + b + '><rect width="20" height="14" fill="#009C3B"/><polygon points="10,2 17.5,7 10,12 2.5,7" fill="#FFDF00"/><circle cx="10" cy="7" r="2.8" fill="#002776"/></svg>';
    }
    if (c === 'ar' || c === 'sa') {
      return '<svg ' + b + '><rect width="20" height="14" fill="#006C35"/><rect x="4" y="6.5" width="12" height="1.2" fill="#FFFFFF"/></svg>';
    }
    return '<span style="font-size:11px; font-weight:700;">' + String(code).toUpperCase() + '</span>';
  }

  const I18N = {
    id: {
      langBtn: () => renderFlagSvg('id', 18, 12),
      switchLang: 'Bahasa: Indonesia (Klik untuk beralih ke English US 🇺🇸)',
      // 4 Pillars
      pillarActivity: 'Media',
      pillarPrivacy: 'Privasi',
      pillarTools: 'Tools',
      pillarSystem: 'Sistem',
      // Subtabs
      subNitro: 'Emoji & Audio',
      subLogger: 'Pencatat & Log',
      subMasker: 'Streamer Masker',
      subCleaner: 'Pembersih Pesan',
      subTranslator: 'Live Translator',
      subBackup: 'Backup Obrolan',
      subServer: 'Store & Server',

      subTheme: 'Kustomisasi Tema',
      subStealth: 'Safeguard & RAM',
      subCredits: 'Kredit & Lisensi',
      // Header controls
      maskerTooltip: 'Toggle Sensor Privasi Streamer (Alt+S)',
      ramTooltip: 'Padatkan & Bersihkan RAM Sekarang',
      miniTooltip: 'Perkecil jadi Ikon',
      hideTooltip: 'Sembunyikan ke Tepi Layar (Klik tab M atau Alt+Q untuk buka lagi)',
      dragTooltip: 'Geser (Drag) header ini untuk memindahkan panel',
      // Activity: Media
      subEmoji: 'Emoji & Stiker HD',
      subSoundboard: 'Soundboard Audio',
      autoCustomEmojiTitle: 'Pengirim Emoji HD Otomatis',
      autoCustomEmojiDesc: 'Otomatis ubah emoji animasi/server lain menjadi link gambar HD',
      emojiSearchPlaceholder: 'Cari emoji dari semua server...',
      load: 'Muat',
      loading: 'Memuat...',
      emojiStatusIdle: 'Klik emoji untuk mengirim langsung ke chat aktif',
      emojiScanning: 'Memindai emoji server...',
      emojisFound: (n) => `Ditemukan ${n} emoji server! Klik emoji untuk kirim.`,
      emojisEmpty: 'Belum ada emoji server. Buka server dengan custom emoji lalu klik Muat.',
      clickToLoadEmojis: 'Klik tombol Muat untuk menampilkan semua emoji server.',
      loadEmojisNow: 'Muat Semua Emoji Server Sekarang',
      sbSearchPlaceholder: 'Cari suara soundboard server...',
      scan: 'Scan',
      sbEmpty: 'Buka server lalu klik Scan untuk mengambil audio Soundboard.',
      playTooltip: 'Putar / Hentikan Preview',
      downloadTooltip: 'Unduh File Audio (.ogg/.mp3)',
      sendTooltip: 'Kirim Audio ke Chat Aktif',
      // Privacy: Logger & Ghost Ping
      loggerShieldTitle: 'Anti-Delete & Ghost Ping Shield: AKTIF',
      loggerShieldDesc: 'Memantau obrolan secara real-time. Jika seseorang menghapus pesan, mengedit teks, atau melakukan ghost ping (tag lalu hapus), salinannya otomatis tercatat di sini.',
      testSimulationBtn: '🧪 Uji Coba Simulasi',
      testSimulationNotice: 'Data uji coba simulasi telah ditambahkan ke log.',
      filterAll: 'Semua',
      filterGhost: 'Ghost',
      filterDeleted: 'Hapus',
      filterEdited: 'Edit',
      filterMedia: 'Media',
      filterVoice: 'Voice',
      clearLogs: 'Bersihkan',
      emptyAllLogs: 'Belum ada pesan yang dihapus atau diedit sejak sesi dimulai.',
      emptyGhostLogs: 'Belum ada Ghost Ping yang terdeteksi di sesi ini.',
      emptyDeletedLogs: 'Belum ada pesan yang dihapus.',
      emptyEditedLogs: 'Belum ada pesan yang diedit.',
      emptyMediaLogs: 'Belum ada lampiran media (foto/gambar) yang terselamatkan dari pesan terhapus di sesi ini.',
      emptyVoiceLogs: 'Belum ada aktivitas voice audit.',
      loggerExplanationTitle: 'Apa kegunaan fitur Pencatat & Log ini?',
      loggerExpGhost: 'Ghost Ping Tracker: Menangkap pengirim yang mention/tag Anda lalu kabur menghapus pesannya.',
      loggerExpDelete: 'Anti-Delete: Pesan yang dihapus orang lain di DM maupun Server tetap bisa Anda baca.',
      loggerExpMedia: 'Media Rescuer: Foto & lampiran yang dihapus otomatis tersimpan dan dapat diunduh.',
      loggerExpEdit: 'Edit History: Mengetahui teks asli sebelum seseorang mengedit kata-katanya.',
      loggerExpVoice: 'Voice Audit: Catatan jika Anda dimute, dideafen, atau dipindahkan room oleh orang lain.',
      rescuedBadge: 'TERSELAMATKAN',
      openCdn: 'Buka CDN',
      download: 'Unduh',
      // Privacy: Streamer Masker
      maskerTitle: 'Sensor Privasi Streamer & Screenshot',
      maskerActive: 'AKTIF',
      maskerInactive: 'NONAKTIF',
      maskerDesc: 'Menyensor otomatis isi teks pesan, media foto/video, foto profil, dan username di layar saat streaming atau tangkapan layar (screenshot). Arahkan mouse ke elemen untuk mengintip.',
      turnOffMask: '❌ Matikan Sensor Privasi (Alt + S)',
      turnOnMask: '🛡️ Aktifkan Sensor Privasi (Alt + S)',
      // Tools: Cleaner
      cleanerActiveSub: 'Chat Aktif',
      cleanerDmSub: 'Hapus DM',
      startPurge: 'Mulai Hapus Pesan',
      stopPurge: 'Batal / Berhenti',
      // Footer
    },
    en: {
      langBtn: () => renderFlagSvg('en', 18, 12),
      switchLang: 'Language: English US 🇺🇸 (Click to switch to Bahasa Indonesia 🇮🇩)',
      // 4 Pillars
      pillarActivity: 'Media',
      pillarPrivacy: 'Privacy',
      pillarTools: 'Tools',
      pillarSystem: 'System',
      // Subtabs
      subNitro: 'Emoji & Audio',
      subLogger: 'Message & Ghost Logs',
      subMasker: 'Streamer Mask',
      subCleaner: 'Message Purger',
      subTranslator: 'Live Translator',
      subBackup: 'Chat Backup',
      subServer: 'Store & Server',

      subTheme: 'Theme Customizer',
      subStealth: 'Safeguard & RAM',
      subCredits: 'Credits & Info',
      // Header controls
      maskerTooltip: 'Toggle Streamer Privacy Mask (Alt+S)',
      ramTooltip: 'Compact & Clean RAM Now',
      miniTooltip: 'Minimize to Floating Icon',
      hideTooltip: 'Hide to Screen Edge (Click M tab or Alt+Q to restore)',
      dragTooltip: 'Drag this header to move panel',
      // Activity: Media
      subEmoji: 'Emoji & Stiker HD',
      subSoundboard: 'Soundboard Audio',
      autoCustomEmojiTitle: 'Automatic HD Emoji Sender',
      autoCustomEmojiDesc: 'Automatically convert animated and external server emojis into HD links',
      emojiSearchPlaceholder: 'Search emojis across all servers...',
      load: 'Load',
      loading: 'Loading...',
      emojiStatusIdle: 'Click any emoji to send directly to active chat',
      emojiScanning: 'Scanning server emojis...',
      emojisFound: (n) => `Found ${n} server emojis! Click any emoji to send.`,
      emojisEmpty: 'No server emojis found. Open a server with custom emojis then click Load.',
      clickToLoadEmojis: 'Click the Load button to display all server emojis.',
      loadEmojisNow: 'Load All Server Emojis Now',
      sbSearchPlaceholder: 'Search soundboard audio...',
      scan: 'Scan',
      sbEmpty: 'Open a server then click Scan to load soundboard audio.',
      playTooltip: 'Play / Stop Preview',
      downloadTooltip: 'Download Audio File (.ogg/.mp3)',
      sendTooltip: 'Send Audio to Active Chat',
      // Privacy: Logger & Ghost Ping
      loggerShieldTitle: 'Anti-Delete & Ghost Ping Shield: ACTIVE',
      loggerShieldDesc: 'Real-time chat monitor. If someone deletes a message, edits text, or ghost pings you (tag and delete), a copy is automatically preserved here.',
      testSimulationBtn: '🧪 Test Simulation',
      testSimulationNotice: 'Simulated test data has been added to logs.',
      filterAll: 'All',
      filterGhost: 'Ghost',
      filterDeleted: 'Deleted',
      filterEdited: 'Edited',
      filterMedia: 'Media',
      filterVoice: 'Voice',
      clearLogs: 'Clear Logs',
      emptyAllLogs: 'No messages deleted or edited yet in this session.',
      emptyGhostLogs: 'No ghost pings detected in this session.',
      emptyDeletedLogs: 'No deleted messages yet.',
      emptyEditedLogs: 'No edited messages yet.',
      emptyMediaLogs: 'No deleted media attachments rescued in this session.',
      emptyVoiceLogs: 'No voice audit activity recorded.',
      loggerExplanationTitle: 'What is the Message & Ghost Logs feature?',
      loggerExpGhost: 'Ghost Ping Tracker: Catches users who mention/tag you then quickly delete the message.',
      loggerExpDelete: 'Anti-Delete: Messages deleted by others in DMs or Servers remain readable to you.',
      loggerExpMedia: 'Media Rescuer: Photos and attachments deleted by senders are auto-saved and downloadable.',
      loggerExpEdit: 'Edit History: Reveals original message text before someone edited their words.',
      loggerExpVoice: 'Voice Audit: Logs when you are muted, deafened, or moved to another room by admins.',
      rescuedBadge: 'RESCUED',
      openCdn: 'Open CDN',
      download: 'Download',
      // Privacy: Streamer Masker
      maskerTitle: 'Streamer & Screenshot Privacy Mask',
      maskerActive: 'ACTIVE',
      maskerInactive: 'INACTIVE',
      maskerDesc: 'Automatically blurs message content, photos/videos, avatars, and usernames for streams and screenshots. Hover to peek.',
      turnOffMask: '❌ Turn OFF Privacy Mask (Alt + S)',
      turnOnMask: '🛡️ Turn ON Privacy Mask (Alt + S)',
      // Tools: Cleaner
      cleanerActiveSub: 'Active Chat',
      cleanerDmSub: 'Close DMs',
      startPurge: 'Start Purging Messages',
      stopPurge: 'Cancel / Stop',
      // Footer
    }
  };

  function t(key, ...args) {
    const langObj = I18N[currentLang] || I18N.id;
    const val = langObj[key] ?? I18N.id[key] ?? key;
    if (typeof val === 'function') return val(...args);
    return val;
  }

  function testLoggerSimulation() {
    const isEn = currentLang === 'en';
    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    loggerEvents.unshift({
      id: `test-ghost-${Date.now()}`,
      messageId: `sim-${Date.now()}`,
      type: 'GHOST_PING',
      isGhostPing: true,
      author: isEn ? 'CyberPhantom (Simulated)' : 'CyberPhantom (Simulasi)',
      channelName: '#general-chat',
      content: isEn ? 'Hey @You! Check this link before it gets removed... (Sender deleted this 1s after sending)' : 'Hey @Anda! Cek link ini cepat sebelum dihapus... (Pesan ini sengaja dihapus pengirim)',
      attachments: [],
      time: nowStr
    });
    loggerEvents.unshift({
      id: `test-del-${Date.now() + 1}`,
      messageId: `sim-${Date.now() + 1}`,
      type: 'DELETED',
      isGhostPing: false,
      author: isEn ? 'AdminServer (Simulated)' : 'AdminServer (Simulasi)',
      channelName: '#announcements',
      content: isEn ? 'Confidential announcement that was temporarily deleted by a moderator.' : 'Pengumuman rahasia yang sempat terhapus oleh moderator.',
      attachments: [],
      time: nowStr
    });
    loggerEvents.unshift({
      id: `test-edit-${Date.now() + 2}`,
      messageId: `sim-${Date.now() + 2}`,
      type: 'EDITED',
      isGhostPing: false,
      author: isEn ? 'TradeBot (Simulated)' : 'TradeBot (Simulasi)',
      channelName: '#market',
      content: isEn ? '[Original Text]: Price: $50 USD -> [Edited To]: Price: $120 USD' : '[Teks Asli]: Harga: Rp 50.000 -> [Diedit Menjadi]: Harga: Rp 120.000',
      attachments: [],
      time: nowStr
    });
    savedMediaList.unshift({
      id: `test-media-${Date.now()}`,
      messageId: `sim-${Date.now()}`,
      author: isEn ? 'SecretFriend (Simulated)' : 'SecretFriend (Simulasi)',
      channelName: '#gallery',
      filename: 'confidential_screenshot.png',
      url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500&q=80',
      proxyUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500&q=80',
      contentType: 'image/png',
      isImage: true,
      size: 145000,
      time: nowStr,
      timestamp: Date.now()
    });
    renderActiveTabContent();
  }

  // Real-Time Chat Translator State
  let translatorConfig = {
    autoTranslateIncoming: false,  // Otomatis terjemahkan chat asing ke Indo
    autoTranslateOutgoing: false,  // Otomatis terjemahkan ketikan Indo ke bahasa tujuan
    targetLanguage: 'en',          // Bahasa tujuan ketikan ('en', 'es', 'ja', 'ru', 'ko', 'de', 'fr', 'zh-CN', 'ar', 'pt')
    incomingLanguage: 'id',        // Bahasa tujuan saat baca chat asing ('id')
    naturalSlangMode: true,        // Normalisasi slang Indo & gaya chat kasual
    showChatbarBadge: true,        // Tampilkan pill badge di kotak chat Discord
    livePreviewInChatbar: true     // Tampilkan live preview saat mengetik
  };

  try {
    const rawTrans = monoStorage.getItem('mono_translator_config_v2');
    if (rawTrans) {
      translatorConfig = Object.assign(translatorConfig, JSON.parse(rawTrans));
    }
  } catch (e) {}

  function saveTranslatorConfig() {
    try {
      monoStorage.setItem('mono_translator_config_v2', JSON.stringify(translatorConfig));
    } catch (e) {}
  }

  // Streamer & Media Privacy Masker State (Comprehensive Safe Shield)
  let streamerMaskConfig = {
    active: false,
    maskIdentity: true,   // Avatar, username, bio, popout
    maskMessages: true,   // Pesan chat teks di DM, server, threads
    maskMedia: true,      // Foto, gambar lampiran, video, GIF, embed
    maskChannels: false,  // Judul channel & nama DM di sidebar
    blurLevel: 'normal'   // 'normal' (7px text / 15px media) | 'heavy' (12px text / 25px media)
  };

  try {
    const rawMask = monoStorage.getItem('mono_streamer_mask_config_v2');
    if (rawMask) {
      streamerMaskConfig = Object.assign(streamerMaskConfig, JSON.parse(rawMask));
    } else {
      const legacyActive = monoStorage.getItem('mono_streamer_mask_v1') === 'true';
      streamerMaskConfig.active = legacyActive;
    }
  } catch (e) {}

  let isStreamerMaskActive = Boolean(streamerMaskConfig.active);

  // Chat Backup State
  let chatBackupState = {
    running: false,
    text: '',
    scanned: 0,
    total: 100,
    limit: 100,
    format: 'html' // 'html' | 'txt' | 'json'
  };

  // Custom Accent Themes State (0% CPU / RAM Lightweight CSS Engine)
  let currentActiveTheme = 'default';
  try {
    currentActiveTheme = monoStorage.getItem('mono_theme_preset_v1') || 'default';
  } catch (e) {}

  function applyCustomDiscordTheme(presetKey) {
    currentActiveTheme = presetKey || 'default';
    try {
      monoStorage.setItem('mono_theme_preset_v1', currentActiveTheme);
    } catch (e) {}

    const existingStyle = document.getElementById('mono-theme-custom-style');
    if (existingStyle) existingStyle.remove();

    if (currentActiveTheme === 'default') return;

    const THEME_PRESETS = {
      oled: {
        primary: '#000000',
        secondary: '#070709',
        secondaryAlt: '#040405',
        tertiary: '#000000',
        floating: '#0d0d11',
        input: '#090a0d',
        accent: '#5865F2'
      },
      tokyo: {
        primary: '#1a1b26',
        secondary: '#16161e',
        secondaryAlt: '#13141a',
        tertiary: '#101014',
        floating: '#24283b',
        input: '#1f2335',
        accent: '#7aa2f7'
      },
      catppuccin: {
        primary: '#1e1e2e',
        secondary: '#181825',
        secondaryAlt: '#11111b',
        tertiary: '#11111b',
        floating: '#313244',
        input: '#25273a',
        accent: '#cba6f7'
      },
      emerald: {
        primary: '#0b1712',
        secondary: '#08120e',
        secondaryAlt: '#050c09',
        tertiary: '#040a07',
        floating: '#13261e',
        input: '#0f1f18',
        accent: '#10b981'
      },
      crimson: {
        primary: '#180b11',
        secondary: '#13080d',
        secondaryAlt: '#0d0509',
        tertiary: '#0a0407',
        floating: '#26121b',
        input: '#1f0e16',
        accent: '#f43f5e'
      },
      cyan: {
        primary: '#071520',
        secondary: '#051019',
        secondaryAlt: '#030a10',
        tertiary: '#02070c',
        floating: '#0d2335',
        input: '#0a1c2b',
        accent: '#06b6d4'
      }
    };

    const p = THEME_PRESETS[currentActiveTheme];
    if (!p) return;

    const styleEl = document.createElement('style');
    styleEl.id = 'mono-theme-custom-style';
    styleEl.textContent = `
      body, :root {
        --background-primary: ${p.primary} !important;
        --background-secondary: ${p.secondary} !important;
        --background-secondary-alt: ${p.secondaryAlt} !important;
        --background-tertiary: ${p.tertiary} !important;
        --background-floating: ${p.floating} !important;
        --channeltextarea-background: ${p.input} !important;
        --input-background: ${p.input} !important;
        --brand-experiment: ${p.accent} !important;
        --brand-experiment-500: ${p.accent} !important;
      }
      [class*="sidebar_"] {
        background: ${p.secondary} !important;
      }
      [class*="panels_"] {
        background: ${p.secondaryAlt} !important;
      }
      [class*="chatContent_"] {
        background: ${p.primary} !important;
      }
      [class*="membersWrap_"], [class*="members_"] {
        background: ${p.secondary} !important;
      }
    `;
    (document.head || document.documentElement).appendChild(styleEl);
  }

  if (currentActiveTheme !== 'default') {
    applyCustomDiscordTheme(currentActiveTheme);
  }

  function downloadBackupFile(fileName, content, mimeType) {
    try {
      const blob = new Blob([content], { type: mimeType || 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        a.remove();
        URL.revokeObjectURL(url);
      }, 1000);
    } catch (e) {
      console.error('Download error:', e);
    }
  }

  function applyMaskClassesToBody() {
    if (!document.body) return;
    if (isStreamerMaskActive) {
      document.body.classList.add('mono-privacy-masked');
      document.body.classList.toggle('mono-mask-identity', Boolean(streamerMaskConfig.maskIdentity));
      document.body.classList.toggle('mono-mask-messages', Boolean(streamerMaskConfig.maskMessages));
      document.body.classList.toggle('mono-mask-media', Boolean(streamerMaskConfig.maskMedia));
      document.body.classList.toggle('mono-mask-channels', Boolean(streamerMaskConfig.maskChannels));

      const blurVal = streamerMaskConfig.blurLevel === 'heavy' ? '12px' : '7px';
      const blurMediaVal = streamerMaskConfig.blurLevel === 'heavy' ? '25px' : '15px';
      document.documentElement.style.setProperty('--mono-mask-blur', blurVal);
      document.documentElement.style.setProperty('--mono-mask-media-blur', blurMediaVal);
    } else {
      document.body.classList.remove(
        'mono-privacy-masked',
        'mono-mask-identity',
        'mono-mask-messages',
        'mono-mask-media',
        'mono-mask-channels'
      );
    }
  }

  function saveStreamerMaskConfig() {
    streamerMaskConfig.active = isStreamerMaskActive;
    try {
      monoStorage.setItem('mono_streamer_mask_config_v2', JSON.stringify(streamerMaskConfig));
      monoStorage.setItem('mono_streamer_mask_v1', String(isStreamerMaskActive));
    } catch (e) {}
    applyMaskClassesToBody();
  }

  if (isStreamerMaskActive && document.body) {
    applyMaskClassesToBody();
  }

  function toggleStreamerMask(forcedState) {
    isStreamerMaskActive = typeof forcedState === 'boolean' ? forcedState : !isStreamerMaskActive;
    saveStreamerMaskConfig();
    const headerMaskBtn = document.getElementById('daq-panel-masker-btn');
    if (headerMaskBtn) {
      headerMaskBtn.style.color = isStreamerMaskActive ? '#10B981' : '#A1A1AA';
      headerMaskBtn.style.borderColor = isStreamerMaskActive ? '#10B981' : '#272A36';
      headerMaskBtn.style.background = isStreamerMaskActive ? 'rgba(16,185,129,0.18)' : '#16171E';
    }
    const countMasked = [
      streamerMaskConfig.maskMessages && 'Pesan',
      streamerMaskConfig.maskMedia && 'Foto/Video',
      streamerMaskConfig.maskIdentity && 'Identitas',
      streamerMaskConfig.maskChannels && 'Channel'
    ].filter(Boolean).join(', ');

    showVoiceAuditToast({
      title: isStreamerMaskActive ? 'Sensor Privasi Aktif' : 'Sensor Privasi Nonaktif',
      detail: isStreamerMaskActive ? `Sensor aktif: ${countMasked || 'Semua'}. Arahkan kursor untuk mengintip.` : 'Sensor layar telah dinonaktifkan.',
      badgeColor: isStreamerMaskActive ? '#10B981' : '#71717A',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      channelName: 'Privacy Shield'
    });
    if (activePillar === 'privacy' && activeSubTab.privacy === 'masker') {
      renderActiveTabContent();
    }
  }

  // Remove session credentials retained by the retired account switcher.
  monoStorage.removeItem('mono_saved_accounts_v1');

  try {
    const savedLayout = monoStorage.getItem('daq_ui_layout_v2');
    if (savedLayout) {
      const parsed = JSON.parse(savedLayout);
      if (typeof parsed.right === 'number') uiPos.right = Math.max(8, Math.min(window.innerWidth - 60, parsed.right));
      if (typeof parsed.bottom === 'number') uiPos.bottom = Math.max(8, Math.min(window.innerHeight - 60, parsed.bottom));
      if (typeof parsed.isMiniMode === 'boolean') isMiniMode = parsed.isMiniMode;
    }
  } catch (e) {}

  function saveUiLayout() {
    try {
      monoStorage.setItem('daq_ui_layout_v2', JSON.stringify({
        right: uiPos.right,
        bottom: uiPos.bottom,
        isMiniMode
      }));
    } catch (e) {}
  }

  let toolkitSettings = {
    customEmojiRender: true,
    loggerEnabled: true,
    ghostPingAlert: true,
    keepDeletedInDom: true,
    silentTyping: true,
    blockScience: true,
    cloakActivity: false,
    safeLinkShield: true
  };

  let activeChannelInfo = {
    id: null,
    label: 'Memuat channel...',
    guildId: null,
    guildName: 'Memuat server...'
  };

  // Cleaner state
  let activeCleanerSubTab = 'active'; // 'active' | 'dm'
  let purgeState = { running: false, deleted: 0, target: 50, text: 'Siap membersihkan pesan di chat aktif' };
  let purgeLimitSetting = 50;
  let purgeKeywordSetting = '';
  let dmListCache = [];
  let selectedDmTarget = 'all'; // 'all' or specific channelId
  let dmAutoCloseSetting = false;
  let activeAutoCloseSetting = false;

  // Nitro & Soundboard state
  let emojiCacheList = [];
  let initialEmojiLoadRequested = false;
  let emojiSearchQuery = '';
  let nitroStatusText = 'Klik emoji untuk mengirim langsung ke chat aktif';

  let soundboardCacheList = [];
  let initialSoundboardLoadRequested = false;
  let soundboardSearchQuery = '';
  let soundboardStatusText = 'Putar preview, unduh audio (.ogg), atau kirim ke chat';
  let playingSoundId = null;

  // Logger & Ghost Ping & Media & Voice Audit state
  let loggerEvents = [];
  let savedMediaList = [];
  let voiceAuditLogs = [];
  let urlInspectionResult = null;
  let isInspectingUrl = false;

  // Server Architect & Embed Studio state
  let architectTemplate = 'store'; // 'store' | 'gaming' | 'creator' | 'tech'
  let architectStyle = 'minimal'; // 'minimal' | 'bracket' | 'box'
  let architectCreateRoles = true;
  let architectStarterMsgs = true;
  let architectState = {
    running: false,
    progress: 0,
    total: 1,
    text: 'Pilih template & gaya simbol untuk membangun server otomatis'
  };

  let embedForm = {
    webhookUrl: '',
    botName: 'MONO Official',
    avatarUrl: '',
    title: '',
    description: '',
    color: '#5865F2',
    imageUrl: '',
    footer: 'Powered by MONO Toolkit',
    statusText: 'Kirim pengumuman berformat Embed rapi ke channel aktif'
  };

  // MONO Official Brand Identity Logo (High-DPI Embedded Data URI)
  const MONO_BRAND_LOGO = 'data:image/png;base64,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';

  // Clean Minimalist Geometric SVG Icons (Zero Emoji Clutter)
  const ICONS = {
    logo: `<img src="${MONO_BRAND_LOGO}" alt="MONO" style="width:16px; height:16px; border-radius:4px; object-fit:contain; display:inline-block; vertical-align:middle; filter:drop-shadow(0 1px 3px rgba(0,0,0,0.4));" />`,
    logo22: `<img src="${MONO_BRAND_LOGO}" alt="MONO" style="width:22px; height:22px; border-radius:6px; object-fit:contain; display:inline-block; vertical-align:middle; filter:drop-shadow(0 2px 6px rgba(0,0,0,0.5));" />`,
    logoMini: `<img src="${MONO_BRAND_LOGO}" alt="MONO" style="width:26px; height:26px; border-radius:7px; object-fit:contain; display:block; filter:drop-shadow(0 2px 5px rgba(0,0,0,0.6));" />`,
    chevronUp: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"></polyline></svg>`,
    cleaner: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>`,
    nitro: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M8 14s1.5 2 4 2 4-2 4-2"></path><line x1="9" y1="9" x2="9.01" y2="9"></line><line x1="15" y1="9" x2="15.01" y2="9"></line></svg>`,
    logger: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>`,
    server: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect><rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect><line x1="6" y1="6" x2="6.01" y2="6"></line><line x1="6" y1="18" x2="6.01" y2="18"></line></svg>`,
    stealth: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>`,
    refresh: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>`,
    grip: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="5" r="1"></circle><circle cx="9" cy="12" r="1"></circle><circle cx="9" cy="19" r="1"></circle><circle cx="15" cy="5" r="1"></circle><circle cx="15" cy="12" r="1"></circle><circle cx="15" cy="19" r="1"></circle></svg>`,
    minimize: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line></svg>`,
    eyeOff: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>`,
    play: `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>`,
    stop: `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="2"></rect></svg>`,
    download: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>`,
    send: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>`,
    github: `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/></svg>`,
    externalLink: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>`,
    credits: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>`,
    shield: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>`,
    settings: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>`,
    mask: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`,
    users: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>`,
    translate: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>`
  };

  function sendToToolkit(action, payload = {}) {
    try {
      window.postMessage({
        prefix: 'DISCORD_TOOLKIT_UI',
        action,
        payload
      }, '*');
    } catch (e) {}
  }

  // Single Reusable Audio Player (Zero Memory Leak)
  function toggleSoundboardPreview(sound, onEndedCallback) {
    try {
      if (!window.__MONO_AUDIO_PLAYER__) {
        window.__MONO_AUDIO_PLAYER__ = new Audio();
      }
      const player = window.__MONO_AUDIO_PLAYER__;

      if (playingSoundId === sound.id && !player.paused) {
        player.pause();
        player.currentTime = 0;
        playingSoundId = null;
        if (onEndedCallback) onEndedCallback();
        return;
      }

      player.pause();
      player.src = sound.url;
      player.volume = 0.8;
      playingSoundId = sound.id;
      player.onended = () => {
        playingSoundId = null;
        if (onEndedCallback) onEndedCallback();
      };
      player.onerror = () => {
        playingSoundId = null;
        if (onEndedCallback) onEndedCallback();
      };
      player.play().catch(() => {
        playingSoundId = null;
        if (onEndedCallback) onEndedCallback();
      });
    } catch (e) {}
  }

  async function downloadSoundboardFile(sound) {
    const st = document.getElementById('daq-soundboard-status');
    try {
      if (st) st.textContent = `Mengunduh audio "${sound.name}"...`;
      const res = await fetch(sound.url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const blob = await res.blob();
      const ext = ({
        'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/ogg': 'ogg', 'audio/wav': 'wav',
        'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp',
        'video/mp4': 'mp4', 'video/webm': 'webm'
      })[blob.type] || new URL(sound.url).pathname.match(/\.([a-z0-9]{2,5})$/i)?.[1] || 'bin';
      const safeName = String(sound.name || 'sound').replace(/[^a-zA-Z0-9_-]/g, '_');
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = `${safeName}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objUrl), 5000);
      if (st) st.textContent = `Berhasil mengunduh ${safeName}.${ext}`;
      return true;
    } catch (e) {
      window.open(sound.url, '_blank', 'noopener,noreferrer');
      if (st) st.textContent = 'Unduhan gagal. Coba dari tab media.';
      return false;
    }
  }

  // Minimalist Ghost Ping Toast Banner
  function showGhostPingToast(evt) {
    try {
      const existing = document.getElementById('MonoGhostPingToast');
      if (existing) existing.remove();

      const toast = document.createElement('div');
      toast.id = 'MonoGhostPingToast';
      toast.style.cssText = `
        position: fixed;
        top: 18px;
        right: 20px;
        z-index: 9999999;
        background: #111216;
        color: #F4F4F5;
        border: 1px solid rgba(245, 158, 11, 0.45);
        border-left: 4px solid #F59E0B;
        border-radius: 10px;
        padding: 10px 14px;
        max-width: 340px;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.75);
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        cursor: pointer;
        transition: opacity 0.2s ease, transform 0.2s ease;
      `;
      toast.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:3px;">
          <span style="font-size:10px; font-weight:800; color:#FBBF24; letter-spacing:0.4px;">GHOST PING TERDETEKSI</span>
          <span style="font-size:10px; color:#71717A;">${evt.time || ''}</span>
        </div>
        <div style="font-size:11.5px; font-weight:600; color:#F4F4F5; margin-bottom:2px;">${evt.author} <span style="font-weight:400; color:#A1A1AA;">di ${evt.channelName || 'chat'}</span></div>
        <div style="font-size:11px; color:#D4D4D8; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${evt.oldContent || evt.content || ''}</div>
      `;
      toast.addEventListener('click', () => {
        toast.remove();
        setUiHidden(false);
        activeTab = 'logger';
        activeLoggerFilter = 'ghost';
        if (!isPanelExpanded) togglePanel();
        else renderActiveTabContent();
      });
      document.body.appendChild(toast);
      setTimeout(() => {
        if (toast.parentNode) toast.remove();
      }, 5500);
    } catch (e) {}
  }

  // Minimalist Voice Audit Toast Banner
  function showVoiceAuditToast(evt) {
    try {
      const existing = document.getElementById('MonoVoiceAuditToast');
      if (existing) existing.remove();

      const toast = document.createElement('div');
      toast.id = 'MonoVoiceAuditToast';
      toast.style.cssText = `
        position: fixed;
        top: 80px;
        right: 20px;
        z-index: 9999999;
        background: #111216;
        color: #F4F4F5;
        border: 1px solid rgba(236, 72, 153, 0.4);
        border-left: 4px solid ${evt.badgeColor || '#EC4899'};
        border-radius: 10px;
        padding: 10px 14px;
        max-width: 340px;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.75);
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        cursor: pointer;
        transition: opacity 0.2s ease, transform 0.2s ease;
      `;
      toast.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:3px;">
          <div style="display:flex; align-items:center; gap:6px;">
            <span style="font-size:9.5px; font-weight:700; color:${evt.badgeColor || '#EC4899'}; background:rgba(236,72,153,0.15); padding:1.5px 5px; border-radius:4px;">VOICE AUDIT</span>
            <span style="font-size:11.5px; font-weight:600; color:#F4F4F5;">${evt.title}</span>
          </div>
          <span style="font-size:9.5px; color:#71717A;">${evt.time || ''}</span>
        </div>
        <div style="font-size:10.5px; color:#A1A1AA; line-height:1.3; margin-bottom:2px;">${evt.detail}</div>
        <div style="font-size:9.5px; color:#71717A;">${evt.channelName || ''}</div>
      `;
      toast.addEventListener('click', () => {
        toast.remove();
        setUiHidden(false);
        activeTab = 'logger';
        activeLoggerFilter = 'voice';
        if (!isPanelExpanded) togglePanel();
        else renderActiveTabContent();
      });
      document.body.appendChild(toast);
      setTimeout(() => {
        if (toast.parentNode) toast.remove();
      }, 6500);
    } catch (e) {}
  }

  // Minimalist OTA Update Toast Notification (Supports Silent Minor Patch & Major Update)
  function showOtaUpdateToast(data) {
    try {
      const existing = document.getElementById('MonoOtaUpdateToast');
      if (existing) existing.remove();

      const isEn = currentLang === 'en';
      const isPatch = data.updateType === 'patch';
      const accentColor = isPatch ? '#38BDF8' : '#10B981';
      const badgeText = isPatch
        ? (isEn ? 'PATCH INJECTED' : 'PATCH SUNTIKAN')
        : (isEn ? 'MAJOR UPDATE' : 'PEMBARUAN BESAR');

      const titleText = isPatch
        ? (isEn ? `MONO Toolkit (v${data.version || getAppVersion()}) Patch Applied` : `Patch Pembaruan Disuntikkan (v${data.version || getAppVersion()})`)
        : (isEn ? `MONO Toolkit v${data.version || getAppVersion()} Ready` : `MONO Toolkit v${data.version || getAppVersion()} Siap Digunakan`);

      const detailText = data.summary || (isPatch
        ? (isEn
          ? 'A background hotfix patch has been downloaded and injected without changing your version number.'
          : 'Patch perbaikan bug & performa telah disuntikkan di latar belakang tanpa mengubah nomor versi sistem.')
        : (isEn
          ? 'A new major version with new features has been downloaded.'
          : 'Versi baru dengan fitur-fitur mutakhir telah berhasil diunduh.'));

      const toast = document.createElement('div');
      toast.id = 'MonoOtaUpdateToast';
      toast.style.cssText = `
        position: fixed;
        top: 24px;
        right: 24px;
        z-index: 10000000;
        background: #111216;
        color: #F4F4F5;
        border: 1px solid rgba(${isPatch ? '56, 189, 248' : '16, 185, 129'}, 0.45);
        border-left: 4px solid ${accentColor};
        border-radius: 10px;
        padding: 12px 16px;
        max-width: 380px;
        box-shadow: 0 16px 40px rgba(0, 0, 0, 0.85);
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        cursor: default;
      `;

      toast.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:5px;">
          <div style="display:flex; align-items:center; gap:6px;">
            <span style="font-size:9.5px; font-weight:800; color:${accentColor}; background:rgba(${isPatch ? '56,189,248' : '16,185,129'},0.15); padding:2px 6px; border-radius:4px; letter-spacing:0.4px;">${badgeText}</span>
            <span style="font-size:12px; font-weight:700; color:#FFFFFF;">${titleText}</span>
          </div>
          <button id="daq-ota-close-btn" style="background:none; border:none; color:#71717A; cursor:pointer; font-size:14px; padding:2px 4px; line-height:1;">✕</button>
        </div>
        <div style="font-size:10.5px; color:#A1A1AA; line-height:1.4; margin-bottom:10px;">${detailText}</div>
        <div style="display:flex; gap:8px; justify-content:flex-end;">
          <button id="daq-ota-later-btn" class="daq-btn-secondary" style="padding:4px 10px; font-size:10.5px; color:#A1A1AA; border:1px solid #27272A; background:#18191E; border-radius:5px; cursor:pointer;">
            ${isEn ? 'Later' : 'Nanti'}
          </button>
          <button id="daq-ota-reload-btn" style="padding:4px 12px; font-size:10.5px; font-weight:600; color:#FFFFFF; background:${accentColor}; border:none; border-radius:5px; cursor:pointer; display:flex; align-items:center; gap:5px;">
            ${isEn ? 'Reload Now (Ctrl+R)' : 'Muat Ulang (Ctrl+R)'}
          </button>
        </div>
      `;

      toast.querySelector('#daq-ota-close-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        toast.remove();
      });

      toast.querySelector('#daq-ota-later-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        toast.remove();
      });

      toast.querySelector('#daq-ota-reload-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        toast.remove();
        window.location.reload();
      });

      document.body.appendChild(toast);
    } catch (e) {}
  }

  function injectCustomStyles() {
    if (document.getElementById('MonoToolkitStyles')) return;
    const style = document.createElement('style');
    style.id = 'MonoToolkitStyles';
    style.textContent = `
      #MonoToolkitPanel, #MonoToolkitButton {
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        box-sizing: border-box;
      }
      #MonoToolkitPanel {
        contain: layout style;
        will-change: transform, opacity;
        transform: translateZ(0);
        backface-visibility: hidden;
      }
      #MonoToolkitButton {
        contain: layout style;
        will-change: transform;
        transform: translateZ(0);
      }
      #MonoToolkitButton:active {
        transform: translateZ(0) scale(0.97) !important;
      }
      #MonoToolkitPanel * {
        box-sizing: border-box;
      }
      /* Universal Minimalist Scrollbar Engine (Vertical & Horizontal - 0% OS Clutter) */
      #MonoToolkitPanel::-webkit-scrollbar,
      #MonoToolkitPanel *::-webkit-scrollbar,
      .daq-scroll::-webkit-scrollbar,
      .daq-scroll-h::-webkit-scrollbar {
        width: 4px;
        height: 3px;
      }
      #MonoToolkitPanel::-webkit-scrollbar-button,
      #MonoToolkitPanel *::-webkit-scrollbar-button,
      .daq-scroll::-webkit-scrollbar-button,
      .daq-scroll-h::-webkit-scrollbar-button {
        display: none !important;
        width: 0 !important;
        height: 0 !important;
      }
      #MonoToolkitPanel::-webkit-scrollbar-track,
      #MonoToolkitPanel *::-webkit-scrollbar-track,
      .daq-scroll::-webkit-scrollbar-track,
      .daq-scroll-h::-webkit-scrollbar-track {
        background: transparent !important;
      }
      #MonoToolkitPanel::-webkit-scrollbar-thumb,
      #MonoToolkitPanel *::-webkit-scrollbar-thumb,
      .daq-scroll::-webkit-scrollbar-thumb,
      .daq-scroll-h::-webkit-scrollbar-thumb {
        background: #272833 !important;
        border-radius: 999px !important;
      }
      #MonoToolkitPanel::-webkit-scrollbar-thumb:hover,
      #MonoToolkitPanel *::-webkit-scrollbar-thumb:hover,
      .daq-scroll::-webkit-scrollbar-thumb:hover,
      .daq-scroll-h::-webkit-scrollbar-thumb:hover {
        background: #5865F2 !important;
      }
      #MonoToolkitPanel,
      #MonoToolkitPanel * {
        scrollbar-width: thin;
        scrollbar-color: #272833 transparent;
      }

      /* Dedicated Minimal Horizontal Slider for Subtabs Bar & Horizontal Rows */
      #MonoSubNavBar,
      .daq-scroll-h {
        scroll-behavior: smooth;
        -webkit-overflow-scrolling: touch;
      }
      #MonoSubNavBar::-webkit-scrollbar,
      .daq-scroll-h::-webkit-scrollbar {
        height: 3px !important;
      }
      #MonoSubNavBar::-webkit-scrollbar-track,
      .daq-scroll-h::-webkit-scrollbar-track {
        background: rgba(255, 255, 255, 0.04) !important;
        border-radius: 999px !important;
        margin: 0 4px !important;
      }
      #MonoSubNavBar::-webkit-scrollbar-thumb,
      .daq-scroll-h::-webkit-scrollbar-thumb {
        background: #383B4E !important;
        border-radius: 999px !important;
      }
      #MonoSubNavBar::-webkit-scrollbar-thumb:hover,
      .daq-scroll-h::-webkit-scrollbar-thumb:hover {
        background: #5865F2 !important;
      }
      .daq-tab-btn {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 3px;
        padding: 5px 2px;
        background: transparent;
        color: #71717A;
        border: none;
        border-radius: 6px;
        font-size: 10px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.14s ease;
        white-space: nowrap;
        min-width: 42px;
      }
      .daq-tab-btn:hover {
        color: #D4D4D8;
        background: rgba(255, 255, 255, 0.03);
      }
      .daq-tab-btn.active {
        background: #1E1F26;
        color: #F4F4F5;
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
      }
      .mono-pillar-btn {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 8px 6px;
        background: transparent;
        color: #8E8EA0;
        border: 1px solid transparent;
        border-radius: 8px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.14s ease;
        white-space: nowrap;
      }
      .mono-pillar-btn:hover {
        color: #FFFFFF;
        background: rgba(255, 255, 255, 0.05);
      }
      .mono-pillar-btn.active {
        background: #1C1E26;
        color: #FFFFFF;
        border-color: #2E3242;
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.45);
      }
      .mono-subpill {
        flex: 0 0 auto;
        padding: 5.5px 12px;
        font-size: 11px;
        font-weight: 600;
        border-radius: 7px;
        border: 1px solid #1F212C;
        background: #101116;
        color: #8E8EA0;
        cursor: pointer;
        text-align: center;
        transition: all 0.14s ease;
        white-space: nowrap;
      }
      .mono-subpill:hover {
        color: #E4E4E7;
        border-color: #323547;
      }
      .mono-subpill.active {
        background: rgba(88, 101, 242, 0.18);
        color: #FFFFFF;
        border-color: #5865F2;
      }
      /* ================= STREAMER & SCREENSHOT PRIVACY MASKER ================= */
      :root {
        --mono-mask-blur: 7px;
        --mono-mask-media-blur: 15px;
      }
      /* 1. Identity & Profiles Mask */
      body.mono-privacy-masked.mono-mask-identity [class*="nameTag_"],
      body.mono-privacy-masked.mono-mask-identity [class*="username_"],
      body.mono-privacy-masked.mono-mask-identity [class*="discriminator_"],
      body.mono-privacy-masked.mono-mask-identity [class*="userTag_"],
      body.mono-privacy-masked.mono-mask-identity [class*="avatar_"]:not(#MonoToolkitPanel *):not(#MonoToolkitButton *),
      body.mono-privacy-masked.mono-mask-identity [class*="accountProfileCard_"],
      body.mono-privacy-masked.mono-mask-identity [class*="userProfile_"],
      body.mono-privacy-masked.mono-mask-identity [class*="profileEffects_"],
      body.mono-privacy-masked.mono-mask-identity [class*="bio_"],
      body.mono-privacy-masked.mono-mask-identity [class*="userPopout_"],
      body.mono-privacy-masked.mono-mask-identity [class*="headerText_"],
      body.mono-privacy-masked.mono-mask-identity [class*="banner_"]:not(#MonoToolkitPanel *):not(#MonoToolkitButton *) {
        filter: blur(var(--mono-mask-blur, 7px)) !important;
        transition: filter 0.16s ease !important;
      }

      /* 2. Chat Messages Mask */
      body.mono-privacy-masked.mono-mask-messages [class*="messageContent_"],
      body.mono-privacy-masked.mono-mask-messages [id^="message-content-"],
      body.mono-privacy-masked.mono-mask-messages [class*="repliedTextContent_"],
      body.mono-privacy-masked.mono-mask-messages [class*="threadMessageAccessory_"] {
        filter: blur(var(--mono-mask-blur, 7px)) !important;
        transition: filter 0.16s ease !important;
        user-select: none !important;
      }

      /* 3. Media (Photos, Videos, GIFs, Embeds) Mask */
      body.mono-privacy-masked.mono-mask-media [class*="imageWrapper_"]:not(#MonoToolkitPanel *):not(#MonoToolkitButton *),
      body.mono-privacy-masked.mono-mask-media [class*="mediaAttachmentsContainer_"],
      body.mono-privacy-masked.mono-mask-media [class*="visualMediaItemContainer_"],
      body.mono-privacy-masked.mono-mask-media [class*="attachment_"],
      body.mono-privacy-masked.mono-mask-media [class*="lazyImg_"],
      body.mono-privacy-masked.mono-mask-media [class*="embedMedia_"],
      body.mono-privacy-masked.mono-mask-media [class*="embedImage_"],
      body.mono-privacy-masked.mono-mask-media [class*="embedThumbnail_"],
      body.mono-privacy-masked.mono-mask-media [class*="embedVideo_"],
      body.mono-privacy-masked.mono-mask-media [class*="mosaicItem_"],
      body.mono-privacy-masked.mono-mask-media [class*="video_"],
      body.mono-privacy-masked.mono-mask-media video:not(#MonoToolkitPanel *):not(#MonoToolkitButton *) {
        filter: blur(var(--mono-mask-media-blur, 15px)) !important;
        transition: filter 0.2s ease !important;
      }

      /* 4. Channels & DMs Mask (Optional) */
      body.mono-privacy-masked.mono-mask-channels [data-list-item-id^="channels___"],
      body.mono-privacy-masked.mono-mask-channels [class*="channelName_"],
      body.mono-privacy-masked.mono-mask-channels [class*="privateChannels_"] [class*="channel_"] [class*="name_"],
      body.mono-privacy-masked.mono-mask-channels [class*="title_"] [class*="text_"] {
        filter: blur(var(--mono-mask-blur, 7px)) !important;
        transition: filter 0.16s ease !important;
      }

      /* Peek-on-Hover: Hovering over any masked item restores full visibility */
      body.mono-privacy-masked [class*="nameTag_"]:hover,
      body.mono-privacy-masked [class*="username_"]:hover,
      body.mono-privacy-masked [class*="discriminator_"]:hover,
      body.mono-privacy-masked [class*="userTag_"]:hover,
      body.mono-privacy-masked [class*="avatar_"]:hover,
      body.mono-privacy-masked [class*="accountProfileCard_"]:hover,
      body.mono-privacy-masked [class*="userProfile_"]:hover,
      body.mono-privacy-masked [class*="bio_"]:hover,
      body.mono-privacy-masked [class*="banner_"]:hover,
      body.mono-privacy-masked [class*="messageContent_"]:hover,
      body.mono-privacy-masked [id^="message-content-"]:hover,
      body.mono-privacy-masked [class*="repliedTextContent_"]:hover,
      body.mono-privacy-masked [class*="threadMessageAccessory_"]:hover,
      body.mono-privacy-masked [class*="imageWrapper_"]:hover,
      body.mono-privacy-masked [class*="mediaAttachmentsContainer_"]:hover,
      body.mono-privacy-masked [class*="visualMediaItemContainer_"]:hover,
      body.mono-privacy-masked [class*="attachment_"]:hover,
      body.mono-privacy-masked [class*="lazyImg_"]:hover,
      body.mono-privacy-masked [class*="embedMedia_"]:hover,
      body.mono-privacy-masked [class*="embedImage_"]:hover,
      body.mono-privacy-masked [class*="embedThumbnail_"]:hover,
      body.mono-privacy-masked [class*="embedVideo_"]:hover,
      body.mono-privacy-masked [class*="mosaicItem_"]:hover,
      body.mono-privacy-masked [class*="video_"]:hover,
      body.mono-privacy-masked video:hover,
      body.mono-privacy-masked [data-list-item-id^="channels___"]:hover,
      body.mono-privacy-masked [class*="channelName_"]:hover,
      body.mono-privacy-masked [class*="privateChannels_"] [class*="channel_"] [class*="name_"]:hover,
      body.mono-privacy-masked [class*="title_"] [class*="text_"]:hover {
        filter: none !important;
        user-select: auto !important;
      }
      /* In-chat translation & media saver tools */
      .mono-inchat-translate-btn {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 2px 5px;
        font-size: 9px;
        font-weight: 600;
        background: #14151A;
        border: 1px solid #27272A;
        border-radius: 4px;
        color: #71717A;
        cursor: pointer;
        transition: all 0.12s ease;
        margin-top: 2px;
      }
      .mono-inchat-translate-btn:hover {
        background: #1E202B;
        color: #5865F2;
        border-color: #5865F2;
      }
      @keyframes monoFadeIn {
        from { opacity: 0; transform: translateY(-4px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .mono-translated-bubble {
        margin-top: 4px;
        margin-bottom: 4px;
        padding: 7px 11px;
        background: #111219;
        border: 1px solid rgba(88, 101, 242, 0.22);
        border-left: 3px solid #5865F2;
        border-radius: 6px;
        font-size: 12px;
        color: #F4F4F5;
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 8px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
        animation: monoFadeIn 0.18s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        max-width: 100%;
        box-sizing: border-box;
      }
      .mono-translated-bubble .mono-trans-body {
        white-space: pre-wrap !important;
        word-break: break-word !important;
        line-height: 1.5 !important;
        color: #E4E4E7 !important;
        font-size: 12px !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      .mono-translated-bubble a {
        color: #00A8FC !important;
        text-decoration: underline !important;
        word-break: break-all !important;
      }
      .mono-translated-bubble a:hover {
        color: #38BDF8 !important;
      }
      #MonoChatbarTranslateBadge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 9px;
        background: #111216;
        border: 1px solid #23242C;
        border-radius: 6px;
        font-family: inherit;
        font-size: 11px;
        color: #A1A1AA;
        margin: 4px 8px 6px 8px;
        width: fit-content;
        user-select: none;
        z-index: 10;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        min-height: 25px;
        max-height: 25px;
        box-sizing: border-box;
      }
      .mono-trans-lang-pill {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        background: #181920;
        border: 1px solid #2C2D38;
        border-radius: 4px;
        padding: 2px 6px;
        font-size: 10px;
        color: #F4F4F5;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .mono-trans-lang-pill:hover {
        background: #222430;
        border-color: #5865F2;
      }
      .mono-trans-toggle-pill {
        display: inline-flex;
        align-items: center;
        border-radius: 4px;
        padding: 2px 7px;
        font-size: 9.5px;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .mono-trans-toggle-pill.on {
        background: rgba(16, 185, 129, 0.18);
        border: 1px solid #10B981;
        color: #10B981;
      }
      .mono-trans-toggle-pill.off {
        background: #1C1D24;
        border: 1px solid #3F3F46;
        color: #71717A;
      }
      .mono-trans-preview-text {
        font-size: 10px;
        color: #38BDF8;
        font-style: italic;
        max-width: 320px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        pointer-events: none;
      }
      .mono-trans-chat-icon {
        background: transparent;
        border: none;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 4px;
        border-radius: 4px;
        color: #8E9297;
        transition: all 0.15s ease;
        user-select: none;
        margin: 0 1px;
      }
      .mono-trans-chat-icon:hover {
        color: #DCDDDE;
        background: rgba(255, 255, 255, 0.08);
      }
      .mono-trans-chat-icon.active {
        color: #5865F2;
      }
      .mono-media-saver-btn {
        position: absolute;
        top: 6px;
        right: 6px;
        z-index: 99;
        background: rgba(18, 18, 22, 0.85);
        backdrop-filter: blur(4px);
        border: 1px solid #27272A;
        border-radius: 5px;
        color: #D4D4D8;
        font-size: 9.5px;
        font-weight: 600;
        padding: 3px 6px;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 4px;
        opacity: 0;
        transition: opacity 0.15s ease, background 0.15s ease;
      }
      [class*="imageWrapper_"]:hover .mono-media-saver-btn,
      [class*="mediaAttachmentsContainer_"]:hover .mono-media-saver-btn {
        opacity: 1;
      }
      .mono-media-saver-btn:hover {
        background: #5865F2;
        color: #FFFFFF;
        border-color: #5865F2;
      }
      .daq-subpill {
        flex: 0 0 auto;
        padding: 5.5px 10px;
        font-size: 11px;
        font-weight: 600;
        border-radius: 7px;
        border: 1px solid #232532;
        background: #121319;
        color: #9D9DAE;
        cursor: pointer;
        text-align: center;
        transition: all 0.14s ease;
        white-space: nowrap;
      }
      .daq-subpill.active {
        background: rgba(88, 101, 242, 0.18);
        color: #FFFFFF;
        border-color: #5865F2;
      }
      .daq-btn-primary {
        background: #5865F2;
        color: #FFFFFF;
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 8px;
        padding: 7px 13px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        transition: background 0.14s ease;
      }
      .daq-btn-primary:hover {
        background: #4752C4;
      }
      .daq-btn-secondary {
        background: #171820;
        color: #D4D4D8;
        border: 1px solid #282A37;
        border-radius: 7px;
        padding: 6px 11px;
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        transition: all 0.14s ease;
      }
      .daq-btn-secondary:hover {
        background: #21232E;
        border-color: #3E4256;
      }
      .daq-btn-danger {
        background: rgba(239, 68, 68, 0.15);
        color: #F87171;
        border: 1px solid rgba(239, 68, 68, 0.35);
        border-radius: 7px;
        padding: 7px 12px;
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
      }
      .daq-input {
        width: 100%;
        background: #111217;
        border: 1px solid #272A36;
        border-radius: 7px;
        padding: 7px 11px;
        color: #F4F4F5;
        font-size: 12px;
        outline: none;
        transition: border-color 0.14s ease;
      }
      .daq-input:focus {
        border-color: #5865F2;
      }
      .daq-card {
        background: #121319;
        border: 1px solid #20222D;
        border-radius: 9px;
        padding: 11px 13px;
        margin-bottom: 8px;
      }
      .daq-switch {
        position: relative;
        width: 38px;
        height: 21px;
        background: #27272A;
        border-radius: 999px;
        cursor: pointer;
        transition: background 0.18s ease;
        flex-shrink: 0;
      }
      .daq-switch.on {
        background: #5865F2;
      }
      .daq-switch::after {
        content: '';
        position: absolute;
        top: 2.5px;
        left: 2.5px;
        width: 16px;
        height: 16px;
        background: #FFFFFF;
        border-radius: 50%;
        transition: transform 0.18s ease;
      }
      .daq-switch.on::after {
        transform: translateX(17px);
      }
      .daq-emoji-btn {
        width: 44px;
        height: 44px;
        border-radius: 8px;
        background: #121319;
        border: 1px solid #20222D;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        padding: 5px;
        transition: all 0.12s ease;
      }
      .daq-emoji-btn:hover {
        background: #1E1F26;
        border-color: #5865F2;
        transform: scale(1.06);
      }
    `;
    document.head.appendChild(style);
  }

  const STYLES = {
    button: `
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 999999;
      background: #111216;
      color: #F4F4F5;
      border: 1px solid #27272A;
      border-radius: 10px;
      padding: 8px 12px;
      cursor: pointer;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.65);
      transition: transform 0.12s ease, background 0.12s ease, border-color 0.12s ease, box-shadow 0.12s ease;
      display: flex;
      align-items: center;
      gap: 9px;
      font-size: 12.5px;
      font-weight: 600;
      min-width: 195px;
      user-select: none;
      contain: layout style;
    `,
    panel: `
      position: fixed;
      bottom: 68px;
      right: 20px;
      z-index: 999998;
      background: #0C0D12;
      color: #E4E4E7;
      border: 1px solid #242735;
      border-radius: 14px;
      padding: 15px;
      width: min(440px, calc(100vw - 24px));
      max-height: calc(100vh - 84px);
      box-shadow: 0 20px 48px rgba(0, 0, 0, 0.85);
      user-select: none;
      display: flex;
      flex-direction: column;
      contain: layout style;
      box-sizing: border-box;
    `
  };

  function shouldDisplayButton() {
    const path = window.location.pathname;
    if (!window.__MONO_DESKTOP_ENV__ && (path.startsWith('/login') || path.startsWith('/register') || path.startsWith('/reset') || path.startsWith('/oauth2'))) {
      return false;
    }
    return Boolean(
      window.__MONO_DESKTOP_ENV__ ||
      window.location.hostname.includes('discord.com') ||
      window.location.hostname.includes('discordapp.com')
    );
  }

  function applyDynamicPositions() {
    const button = document.getElementById('MonoToolkitButton');
    const panel = document.getElementById('MonoToolkitPanel');
    const edgeTab = document.getElementById('MonoToolkitRestoreEdge');

    const buttonWidth = button?.offsetWidth || 38;
    uiPos.right = Math.max(8, Math.min(window.innerWidth - buttonWidth - 8, uiPos.right));
    uiPos.bottom = Math.max(8, Math.min(window.innerHeight - 48, uiPos.bottom));

    if (button) {
      button.style.right = `${uiPos.right}px`;
      button.style.bottom = `${uiPos.bottom}px`;
    }

    if (edgeTab) {
      edgeTab.style.bottom = `${Math.max(24, Math.min(window.innerHeight - 60, uiPos.bottom))}px`;
    }

    if (panel) {
      const isMobile = window.innerWidth <= 480;
      if (isMobile) {
        panel.style.left = '8px';
        panel.style.right = '8px';
        panel.style.width = 'auto';
        panel.style.maxWidth = 'calc(100vw - 16px)';
        const bottom = Math.max(8, Math.min(window.innerHeight - 180, uiPos.bottom + 46));
        panel.style.bottom = `${bottom}px`;
        panel.style.maxHeight = `calc(100dvh - ${bottom + 8}px)`;
        panel.style.top = 'auto';
      } else {
        panel.style.left = 'auto';
        panel.style.width = 'min(440px, calc(100vw - 24px))';
        panel.style.maxWidth = 'min(440px, calc(100vw - 24px))';
        const actualWidth = Math.min(440, window.innerWidth - 24);
        const clampedRight = Math.max(8, Math.min(window.innerWidth - actualWidth - 8, uiPos.right));
        panel.style.right = `${clampedRight}px`;

        if (uiPos.bottom > window.innerHeight - 520 && window.innerHeight > 580) {
          const topPx = Math.max(48, window.innerHeight - uiPos.bottom + 8);
          panel.style.bottom = 'auto';
          panel.style.top = `${topPx}px`;
          panel.style.maxHeight = `calc(100dvh - ${topPx + 8}px)`;
        } else {
          panel.style.top = 'auto';
          const bottom = Math.max(8, Math.min(window.innerHeight - 180, uiPos.bottom + 46));
          panel.style.bottom = `${bottom}px`;
          panel.style.maxHeight = `calc(100dvh - ${bottom + 8}px)`;
        }
      }
    }
  }

  // Supports Desktop Mouse & Mobile/Android Touch Dragging with Zero-Idle Listeners
  function attachDragHandler(handleEl, onClickCallback) {
    let isDragging = false;
    let hasMoved = false;
    let startX = 0;
    let startY = 0;
    let startRight = 0;
    let startBottom = 0;

    const onMove = (clientX, clientY) => {
      if (!isDragging) return;
      const dx = clientX - startX;
      const dy = clientY - startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        hasMoved = true;
      }
      if (!hasMoved) return;

      uiPos.right = Math.max(8, Math.min(window.innerWidth - 48, startRight - dx));
      uiPos.bottom = Math.max(8, Math.min(window.innerHeight - 48, startBottom - dy));
      applyDynamicPositions();
    };

    const onMouseMove = (e) => onMove(e.clientX, e.clientY);
    const onTouchMove = (e) => {
      const t = e.touches[0];
      if (t) onMove(t.clientX, t.clientY);
    };

    const cleanup = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onEnd);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onEnd);
    };

    const onEnd = (e) => {
      if (!isDragging) return;
      isDragging = false;
      cleanup();
      document.body.style.userSelect = '';
      if (hasMoved) {
        saveUiLayout();
      } else if (onClickCallback && (!e.target || !e.target.closest('.daq-ctrl-btn'))) {
        onClickCallback(e);
      }
    };

    const onStart = (clientX, clientY, target) => {
      if (target && target.closest('.daq-ctrl-btn')) return false;
      if (target && target.closest('button') && handleEl.id !== 'MonoToolkitButton') return false;
      isDragging = true;
      hasMoved = false;
      startX = clientX;
      startY = clientY;
      startRight = uiPos.right;
      startBottom = uiPos.bottom;
      document.body.style.userSelect = 'none';

      window.addEventListener('mousemove', onMouseMove, { passive: true });
      window.addEventListener('mouseup', onEnd);
      window.addEventListener('touchmove', onTouchMove, { passive: true });
      window.addEventListener('touchend', onEnd);
      return true;
    };

    handleEl.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      onStart(e.clientX, e.clientY, e.target);
    });

    handleEl.addEventListener('touchstart', (e) => {
      const t = e.touches[0];
      if (!t) return;
      onStart(t.clientX, t.clientY, e.target);
    }, { passive: true });
  }

  function setUiHidden(hidden) {
    isUiHidden = Boolean(hidden);
    const button = document.getElementById('MonoToolkitButton');
    const panel = document.getElementById('MonoToolkitPanel');
    let edgeTab = document.getElementById('MonoToolkitRestoreEdge');

    if (isUiHidden) {
      if (button) button.style.display = 'none';
      if (panel) panel.style.display = 'none';

      if (!edgeTab) {
        edgeTab = document.createElement('div');
        edgeTab.id = 'MonoToolkitRestoreEdge';
        edgeTab.title = 'Klik untuk memunculkan kembali MONO Toolkit (Atau tekan Alt + Q)';
        edgeTab.style.cssText = `
          position: fixed;
          right: 0;
          bottom: ${Math.max(30, uiPos.bottom)}px;
          z-index: 999999;
          width: 32px;
          height: 36px;
          background: #111216;
          border: 1px solid #27272A;
          border-right: none;
          border-radius: 9px 0 0 9px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: -4px 4px 14px rgba(0, 0, 0, 0.6);
          opacity: 0.8;
          transition: all 0.18s ease;
        `;
        edgeTab.innerHTML = ICONS.logo;
        edgeTab.addEventListener('mouseenter', () => {
          edgeTab.style.opacity = '1';
          edgeTab.style.width = '38px';
          edgeTab.style.borderColor = '#5865F2';
        });
        edgeTab.addEventListener('mouseleave', () => {
          edgeTab.style.opacity = '0.8';
          edgeTab.style.width = '32px';
          edgeTab.style.borderColor = '#27272A';
        });
        edgeTab.addEventListener('click', () => setUiHidden(false));
        document.body.appendChild(edgeTab);
      }
    } else {
      if (edgeTab) edgeTab.remove();
      if (button) button.style.display = 'flex';
      if (panel) panel.style.display = isPanelExpanded ? 'flex' : 'none';
      applyDynamicPositions();
    }
  }

  if (window.__MONO_UI_KEY_LISTENER__) {
    try { window.removeEventListener('keydown', window.__MONO_UI_KEY_LISTENER__); } catch (e) {}
  }
  window.__MONO_UI_KEY_LISTENER__ = (e) => {
    if (!isCurrentUi() || !shouldDisplayButton() || e.repeat || e.isComposing) return;
    if (e.altKey && (e.key === 'q' || e.key === 'Q')) {
      e.preventDefault();
      if (isUiHidden) {
        setUiHidden(false);
        if (!isPanelExpanded) togglePanel();
      } else {
        togglePanel();
      }
    } else if (e.altKey && (e.key === 's' || e.key === 'S')) {
      e.preventDefault();
      toggleStreamerMask();
    }
  };
  window.addEventListener('keydown', window.__MONO_UI_KEY_LISTENER__);

  if (window.__MONO_UI_RESIZE_LISTENER__) {
    try { window.removeEventListener('resize', window.__MONO_UI_RESIZE_LISTENER__); } catch (e) {}
  }
  window.__MONO_UI_RESIZE_LISTENER__ = () => {
    if (!isCurrentUi()) return;
    applyDynamicPositions();
  };
  window.addEventListener('resize', window.__MONO_UI_RESIZE_LISTENER__);

  function createToolkitButton() {
    if (!shouldDisplayButton()) {
      removeElements();
      return;
    }

    if (document.getElementById('MonoToolkitButton')) return;
    injectCustomStyles();
    sendToToolkit('INIT_TOOLKIT');

    const button = document.createElement('div');
    button.id = 'MonoToolkitButton';
    button.style.cssText = STYLES.button;
    button.title = 'Geser untuk memindahkan • Alt+Q untuk buka/tutup panel';

    const renderButtonContents = () => {
      button.innerHTML = '';
      if (isMiniMode) {
        button.style.minWidth = '38px';
        button.style.width = '38px';
        button.style.height = '38px';
        button.style.padding = '0';
        button.style.justifyContent = 'center';
        const iconWrap = document.createElement('div');
        iconWrap.style.cssText = 'display:flex; align-items:center; justify-content:center;';
        iconWrap.innerHTML = ICONS.logoMini;
        button.appendChild(iconWrap);
        return;
      }

      const isMobile = window.innerWidth <= 480;
      button.style.minWidth = isMobile ? '145px' : '220px';
      button.style.width = 'auto';
      button.style.height = 'auto';
      button.style.padding = isMobile ? '6px 10px' : '8px 12px';
      button.style.justifyContent = 'flex-start';

      const gripWrap = document.createElement('div');
      gripWrap.style.cssText = 'color:#52525B; display:flex; align-items:center; cursor:grab; margin-right:-3px;';
      gripWrap.innerHTML = ICONS.grip;
      button.appendChild(gripWrap);

      const iconWrap = document.createElement('div');
      iconWrap.style.cssText = 'color:#5865F2; display:flex; align-items:center;';
      iconWrap.innerHTML = ICONS.logo;
      button.appendChild(iconWrap);

      const textLabel = document.createElement('span');
      textLabel.id = 'MonoToolkitButtonLabel';
      textLabel.textContent = 'MONO Toolkit';
      textLabel.style.cssText = 'flex:1; text-align:left; white-space:nowrap; font-size:12.5px; font-weight:600;';
      button.appendChild(textLabel);

      const miniBtn = document.createElement('button');
      miniBtn.className = 'daq-ctrl-btn';
      miniBtn.innerHTML = ICONS.minimize;
      miniBtn.title = 'Perkecil jadi Ikon (Compact Mode)';
      miniBtn.style.cssText = `
        background: transparent;
        border: none;
        color: #71717A;
        cursor: pointer;
        padding: 3px;
        display: flex;
        align-items: center;
        border-radius: 5px;
      `;
      miniBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        isMiniMode = true;
        saveUiLayout();
        renderButtonContents();
      });
      button.appendChild(miniBtn);

      const hideBtn = document.createElement('button');
      hideBtn.className = 'daq-ctrl-btn';
      hideBtn.innerHTML = ICONS.eyeOff;
      hideBtn.title = 'Sembunyikan UI (Klik tab M di tepi kanan atau tekan Alt + Q)';
      hideBtn.style.cssText = `
        background: transparent;
        border: none;
        color: #71717A;
        cursor: pointer;
        padding: 3px;
        display: flex;
        align-items: center;
        border-radius: 5px;
      `;
      hideBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        setUiHidden(true);
      });
      button.appendChild(hideBtn);

      const expandButton = document.createElement('button');
      expandButton.className = 'daq-ctrl-btn';
      expandButton.innerHTML = ICONS.chevronUp;
      expandButton.style.cssText = `
        background: #18181C;
        border: 1px solid #27272A;
        border-radius: 6px;
        color: #A1A1AA;
        cursor: pointer;
        padding: 4px 5px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.2s ease;
        transform: ${isPanelExpanded ? 'rotate(180deg)' : 'rotate(0deg)'};
      `;
      expandButton.title = 'Buka / Tutup Panel';
      expandButton.addEventListener('click', (e) => {
        e.stopPropagation();
        togglePanel();
      });
      button.appendChild(expandButton);
      expandButtonReference = expandButton;

    };

    renderButtonContents();
    window.__daqRenderButtonContents = renderButtonContents;

    button.addEventListener('mouseenter', () => {
      button.style.borderColor = '#3F3F46';
      button.style.background = '#15161B';
    });
    button.addEventListener('mouseleave', () => {
      button.style.borderColor = '#27272A';
      button.style.background = '#111216';
    });

    attachDragHandler(button, () => {
      if (isMiniMode) {
        isMiniMode = false;
        saveUiLayout();
        renderButtonContents();
        if (!isPanelExpanded) togglePanel();
        return;
      }
      togglePanel();
    });

    document.body.appendChild(button);
    applyDynamicPositions();

    if (isUiHidden) {
      setUiHidden(true);
    } else if (isPanelExpanded) {
      createExpandedPanel();
    }
  }

  function createExpandedPanel() {
    if (document.getElementById('MonoToolkitPanel')) return;

    const panel = document.createElement('div');
    panel.id = 'MonoToolkitPanel';
    panel.style.cssText = STYLES.panel;
    panel.style.display = isPanelExpanded ? 'flex' : 'none';

    // Top Header (Draggable Handle + Controls)
    const header = document.createElement('div');
    header.id = 'MonoToolkitPanelHeader';
    header.title = 'Geser (Drag) header ini untuk memindahkan panel';
    header.style.cssText = 'display:flex; flex-wrap:wrap; gap:6px; justify-content:space-between; align-items:center; margin-bottom:9px; cursor:grab; flex:none;';
    header.innerHTML = `
      <div style="display:flex; align-items:center; gap:8px; font-size:14px; font-weight:700; color:#F4F4F5;">
        <span style="color:#52525B; display:flex;">${ICONS.grip}</span>
        <span style="display:flex; align-items:center;">${ICONS.logo22}</span>
        <span style="font-weight:700; letter-spacing:0.3px;">MONO Toolkit</span>
      </div>
      <div style="display:flex; align-items:center; gap:5px;">
        <button id="daq-panel-lang-btn" class="daq-ctrl-btn" title="${t('switchLang')}" style="background:#16171E; border:1px solid #272A36; border-radius:7px; padding:3px 6px; font-size:13.5px; cursor:pointer; display:flex; align-items:center; justify-content:center; min-width:27px;">${t('langBtn')}</button>
        <button id="daq-panel-masker-btn" class="daq-ctrl-btn" title="${t('maskerTooltip')}" style="background:${isStreamerMaskActive ? 'rgba(16,185,129,0.18)' : '#16171E'}; border:1px solid ${isStreamerMaskActive ? '#10B981' : '#272A36'}; color:${isStreamerMaskActive ? '#10B981' : '#A1A1AA'}; border-radius:7px; padding:4px 7px; cursor:pointer; display:flex; align-items:center;">${ICONS.mask}</button>
        <button id="daq-panel-ram-btn" class="daq-ctrl-btn" title="${t('ramTooltip')}" style="background:#16171E; border:1px solid #272A36; color:#A1A1AA; border-radius:7px; padding:4px 7px; cursor:pointer; display:flex; align-items:center;">${ICONS.refresh}</button>
        <button id="daq-panel-mini-btn" class="daq-ctrl-btn" title="${t('miniTooltip')}" style="background:#16171E; border:1px solid #272A36; color:#A1A1AA; border-radius:7px; padding:4px 7px; cursor:pointer; display:flex; align-items:center;">${ICONS.minimize}</button>
        <button id="daq-panel-hide-btn" class="daq-ctrl-btn" title="${t('hideTooltip')}" style="background:#16171E; border:1px solid #272A36; color:#A1A1AA; border-radius:7px; padding:4px 7px; cursor:pointer; display:flex; align-items:center;">${ICONS.eyeOff}</button>
      </div>
    `;
    panel.appendChild(header);

    attachDragHandler(header, null);

    header.querySelector('#daq-panel-lang-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      currentLang = currentLang === 'id' ? 'en' : 'id';
      try { monoStorage.setItem('mono_toolkit_lang', currentLang); } catch (err) {}
      const btn = header.querySelector('#daq-panel-lang-btn');
      if (btn) {
        btn.innerHTML = t('langBtn');
        btn.title = t('switchLang');
      }
      if (typeof window.__monoRenderPillars === 'function') window.__monoRenderPillars();
      if (typeof window.__monoRenderSubTabs === 'function') window.__monoRenderSubTabs();
      renderActiveTabContent();
    });

    header.querySelector('#daq-panel-masker-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleStreamerMask();
    });

    header.querySelector('#daq-panel-ram-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      sendToToolkit('CLEAN_RAM');
    });

    header.querySelector('#daq-panel-mini-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      isMiniMode = true;
      isPanelExpanded = false;
      saveUiLayout();
      panel.style.display = 'none';
      if (typeof window.__daqRenderButtonContents === 'function') {
        window.__daqRenderButtonContents();
      }
    });

    header.querySelector('#daq-panel-hide-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      setUiHidden(true);
    });

    // Master 4 Pillars Navigation Bar
    const navPillars = document.createElement('div');
    navPillars.id = 'MonoPillarsNav';
    navPillars.style.cssText = 'display:grid; grid-template-columns:repeat(4, 1fr); gap:6px; background:#111217; padding:4px; border-radius:9px; border:1px solid #1E202B; margin-bottom:8px; flex-shrink:0;';

    const getPillars = () => [
      { id: 'tools', label: t('pillarTools'), icon: ICONS.cleaner },
      { id: 'privacy', label: t('pillarPrivacy'), icon: ICONS.shield },
      { id: 'activity', label: t('pillarActivity'), icon: ICONS.nitro },
      { id: 'system', label: t('pillarSystem'), icon: ICONS.settings }
    ];

    const getSubTabsConfig = () => ({
      activity: [
        { id: 'nitro', label: t('subNitro') }
      ],
      privacy: [
        { id: 'masker', label: t('subMasker') },
        { id: 'logger', label: t('subLogger') }
      ],
      tools: [
        { id: 'translator', label: t('subTranslator') },
        { id: 'cleaner', label: t('subCleaner') },
        { id: 'backup', label: t('subBackup') },
        { id: 'server', label: t('subServer') }
      ],
      system: [
        { id: 'theme', label: t('subTheme') },
        { id: 'stealth', label: t('subStealth') },
        { id: 'credits', label: t('subCredits') }
      ]
    });

    const subNavBar = document.createElement('div');
    subNavBar.id = 'MonoSubNavBar';
    subNavBar.className = 'daq-scroll-h';
    subNavBar.style.cssText = 'display:flex; gap:6px; padding:0 2px 5px 2px; margin-bottom:8px; flex-shrink:0; overflow-x:auto; scroll-behavior:smooth;';

    // Smooth horizontal mouse wheel scrolling for PC users
    subNavBar.addEventListener('wheel', (e) => {
      if (e.deltaY !== 0) {
        subNavBar.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    }, { passive: false });

    const renderSubTabsForActivePillar = () => {
      subNavBar.innerHTML = '';
      const subCfg = getSubTabsConfig();
      const list = subCfg[activePillar] || [];
      subNavBar.style.display = list.length > 1 ? 'flex' : 'none';
      const currentSelected = activeSubTab[activePillar] || list[0]?.id;

      for (const st of list) {
        const pill = document.createElement('button');
        const isActive = st.id === currentSelected;
        pill.className = `mono-subpill ${isActive ? 'active' : ''}`;
        pill.setAttribute('aria-pressed', String(isActive));
        pill.dataset.sub = st.id;
        pill.textContent = st.label;
        pill.addEventListener('click', () => {
          activeSubTab[activePillar] = st.id;
          activeTab = st.id;
          subNavBar.querySelectorAll('.mono-subpill').forEach(b => {
            const selected = b.dataset.sub === st.id;
            b.classList.toggle('active', selected);
            b.setAttribute('aria-pressed', String(selected));
          });
          pill.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
          renderActiveTabContent();
        });
        subNavBar.appendChild(pill);
      }
    };

    window.__monoRenderSubTabs = renderSubTabsForActivePillar;

    const renderPillars = () => {
      navPillars.innerHTML = '';
      const list = getPillars();
      for (const p of list) {
        const btn = document.createElement('button');
        btn.className = `mono-pillar-btn ${activePillar === p.id ? 'active' : ''}`;
        btn.setAttribute('aria-pressed', String(activePillar === p.id));
        btn.dataset.pillar = p.id;
        btn.innerHTML = `${p.icon}<span>${p.label}</span>`;
        btn.addEventListener('click', () => {
          activePillar = p.id;
          const subCfg = getSubTabsConfig();
          activeTab = activeSubTab[activePillar] || subCfg[activePillar][0]?.id;
          navPillars.querySelectorAll('.mono-pillar-btn').forEach(b => {
            const selected = b.dataset.pillar === activePillar;
            b.classList.toggle('active', selected);
            b.setAttribute('aria-pressed', String(selected));
          });
          renderSubTabsForActivePillar();
          renderActiveTabContent();
        });
        navPillars.appendChild(btn);
      }
    };

    window.__monoRenderPillars = renderPillars;
    renderPillars();

    panel.appendChild(navPillars);
    renderSubTabsForActivePillar();
    panel.appendChild(subNavBar);

    // Dynamic Body Container
    const contentBox = document.createElement('div');
    contentBox.id = 'DiscordToolkitTabContent';
    contentBox.style.cssText = 'min-height:0; max-height:400px; display:flex; flex-direction:column; overflow:auto;';
    panel.appendChild(contentBox);

    // Minimalist Footer
    const footer = document.createElement('div');
    footer.style.cssText = 'margin-top:8px; padding-top:6px; border-top:1px solid #1C1E27; display:flex; justify-content:flex-end; align-items:center; font-size:11px; color:#71717A; flex:none;';
    footer.innerHTML = `
      <span>v${getAppVersion()}</span>
    `;
    panel.appendChild(footer);

    document.body.appendChild(panel);
    applyDynamicPositions();
    renderActiveTabContent();

  }

  function renderActiveTabContent() {
    const container = document.getElementById('DiscordToolkitTabContent');
    if (!container) return;
    container.innerHTML = '';

    const currentSub = activeSubTab[activePillar] || activeTab;
    activeTab = currentSub;

    if (activePillar === 'activity') {
      renderNitroAndSoundboardTab(container);
    } else if (activePillar === 'privacy') {
      if (currentSub === 'logger') renderLoggerAndGhostPingTab(container);
      else if (currentSub === 'masker') renderStreamerMaskerTab(container);
      else renderLoggerAndGhostPingTab(container);
    } else if (activePillar === 'tools') {
      if (currentSub === 'cleaner') {
        sendToToolkit('GET_CHANNEL_INFO');
        renderCleanerTab(container);
      } else if (currentSub === 'translator') {
        renderTranslatorTab(container);
      } else if (currentSub === 'backup') {
        sendToToolkit('GET_CHANNEL_INFO');
        renderChatBackupTab(container);
      } else if (currentSub === 'server') {
        sendToToolkit('GET_CHANNEL_INFO');
        renderServerAndStudioTab(container);
      } else {
        renderCleanerTab(container);
      }
    } else if (activePillar === 'system') {
      if (currentSub === 'theme') renderThemeCustomizerTab(container);
      else if (currentSub === 'stealth') renderStealthTab(container);
      else if (currentSub === 'credits') renderCreditsTab(container);
      else renderThemeCustomizerTab(container);
    }
  }

  // ============================================================================
  // TAB 2: ONE-CLICK MESSAGE CLEANER / PURGER (DM & ACTIVE CHAT)
  // ============================================================================
  function renderCleanerTab(container) {
    const isEn = currentLang === 'en';
    const subNav = document.createElement('div');
    subNav.style.cssText = 'display:flex; gap:5px; margin-bottom:8px;';
    subNav.innerHTML = `
      <button class="daq-subpill ${activeCleanerSubTab === 'active' ? 'active' : ''}" data-sub="active">${isEn ? 'Active Chat' : 'Chat Aktif'}</button>
      <button class="daq-subpill ${activeCleanerSubTab === 'dm' ? 'active' : ''}" data-sub="dm">${isEn ? 'Close DMs' : 'Hapus DM'}</button>
    `;
    container.appendChild(subNav);

    subNav.querySelectorAll('.daq-subpill').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCleanerSubTab = btn.dataset.sub;
        if (activeCleanerSubTab === 'dm' && dmListCache.length === 0) {
          sendToToolkit('GET_DM_LIST');
        }
        renderActiveTabContent();
      });
    });

    if (activeCleanerSubTab === 'dm') {
      renderDmCleanerSubView(container);
    } else {
      renderActiveChannelCleanerSubView(container);
    }
  }

  function renderActiveChannelCleanerSubView(container) {
    const isEn = currentLang === 'en';
    const infoCard = document.createElement('div');
    infoCard.className = 'daq-card';
    const isDm = Boolean(activeChannelInfo.isDm);
    const badgeBg = isDm ? 'rgba(167, 139, 250, 0.15)' : 'rgba(56, 189, 248, 0.15)';
    const badgeColor = isDm ? '#C4B5FD' : '#7DD3FC';
    const badgeText = isDm ? 'DM' : 'SERVER';

    infoCard.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
        <div style="display:flex; align-items:center; gap:6px;">
          <span id="daq-cleaner-channel-badge" style="font-size:9px; font-weight:700; padding:1px 5px; border-radius:4px; background:${badgeBg}; color:${badgeColor}; border:1px solid rgba(255,255,255,0.06);">${badgeText}</span>
          <span style="font-size:10px; color:#71717A; font-weight:600;">${isEn ? 'CURRENT CHAT' : 'CHAT SAAT INI'}</span>
        </div>
        <button id="daq-refresh-channel" class="daq-btn-secondary" style="padding:2px 6px; font-size:10px;">${isEn ? 'Refresh' : 'Refresh'}</button>
      </div>
      <div id="daq-cleaner-channel-label" style="font-size:13px; font-weight:600; color:#F4F4F5; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${activeChannelInfo.label || ''}">${activeChannelInfo.label || (isEn ? 'No channel open' : 'Tidak ada channel')}</div>
      <div id="daq-cleaner-autoclose-wrap" style="display:${isDm ? 'flex' : 'none'}; align-items:center; gap:7px; margin-top:8px; padding-top:7px; border-top:1px solid #1E1F26;">
        <input type="checkbox" id="daq-active-autoclose" ${activeAutoCloseSetting ? 'checked' : ''} style="cursor:pointer; accent-color:#5865F2;" />
        <label for="daq-active-autoclose" style="font-size:11.5px; color:#A1A1AA; cursor:pointer;">${isEn ? 'Close DM after messages are purged' : 'Tutup DM setelah pesan terhapus'}</label>
      </div>
    `;
    container.appendChild(infoCard);

    infoCard.querySelector('#daq-refresh-channel')?.addEventListener('click', () => {
      sendToToolkit('GET_CHANNEL_INFO');
    });

    infoCard.querySelector('#daq-active-autoclose')?.addEventListener('change', (e) => {
      activeAutoCloseSetting = Boolean(e.target.checked);
    });

    renderCleanerControlsCard(container, 'active');
    renderCleanerStatusCard(container, 'active');
  }

  function updateDmSelectOptions() {
    const isEn = currentLang === 'en';
    const select = document.getElementById('daq-dm-target-select');
    if (!select) return;
    const currentVal = selectedDmTarget;
    select.innerHTML = `
      <option value="all" ${currentVal === 'all' ? 'selected' : ''}>${isEn ? 'All Active DMs (Mass Purge All)' : 'Semua DM Aktif (Mass Purge Sekaligus)'}</option>
      ${dmListCache.map(d => `
        <option value="${d.id}" ${currentVal === d.id ? 'selected' : ''}>
          ${d.type === 3 ? (isEn ? '[Group]' : '[Grup]') : '@'} ${d.name || d.username}
        </option>
      `).join('')}
    `;
    const countBadge = document.getElementById('daq-dm-count-badge');
    if (countBadge) {
      countBadge.textContent = `${dmListCache.length} DM`;
    }
  }

  function renderDmCleanerSubView(container) {
    const isEn = currentLang === 'en';
    if (dmListCache.length === 0) {
      sendToToolkit('GET_DM_LIST');
    }

    const targetCard = document.createElement('div');
    targetCard.className = 'daq-card';
    targetCard.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
        <div style="display:flex; align-items:center; gap:6px;">
          <span style="font-size:10px; color:#71717A; font-weight:600;">${isEn ? 'TARGET DIRECT MESSAGE' : 'TARGET DIRECT MESSAGE'}</span>
          <span id="daq-dm-count-badge" style="font-size:9.5px; padding:1px 5px; border-radius:4px; background:#1C1D24; color:#A1A1AA; border:1px solid #27272A;">${dmListCache.length} DM</span>
        </div>
        <button id="daq-refresh-dms" class="daq-btn-secondary" style="padding:2px 6px; font-size:10px;">${isEn ? 'Refresh DMs' : 'Refresh DM'}</button>
      </div>
      <select id="daq-dm-target-select" class="daq-input" style="cursor:pointer; margin-bottom:6px; font-size:11px; padding:6px 8px;">
        <option value="all" ${selectedDmTarget === 'all' ? 'selected' : ''}>${isEn ? 'All Active DMs (Mass Purge All)' : 'Semua DM Aktif (Mass Purge Sekaligus)'}</option>
        ${dmListCache.map(d => `
          <option value="${d.id}" ${selectedDmTarget === d.id ? 'selected' : ''}>
            ${d.type === 3 ? (isEn ? '[Group]' : '[Grup]') : '@'} ${d.name || d.username}
          </option>
        `).join('')}
      </select>
      <div style="display:flex; align-items:center; gap:7px; margin-top:5px; padding-top:6px; border-top:1px solid #1E1F26;">
        <input type="checkbox" id="daq-dm-autoclose" ${dmAutoCloseSetting ? 'checked' : ''} style="cursor:pointer; accent-color:#5865F2;" />
        <label for="daq-dm-autoclose" style="font-size:11.5px; color:#A1A1AA; cursor:pointer;">${isEn ? 'Close/Hide DM after purging' : 'Tutup/Sembunyikan DM setelah dibersihkan'}</label>
      </div>
    `;
    container.appendChild(targetCard);

    targetCard.querySelector('#daq-refresh-dms')?.addEventListener('click', () => {
      sendToToolkit('GET_DM_LIST');
    });

    targetCard.querySelector('#daq-dm-target-select')?.addEventListener('change', (e) => {
      selectedDmTarget = e.target.value;
      const startBtn = document.getElementById('daq-start-purge');
      if (startBtn && !purgeState.running) {
        startBtn.textContent = isEn
          ? (selectedDmTarget === 'all' ? 'Start Mass Purge All DMs' : 'Start Purging DM Messages')
          : (selectedDmTarget === 'all' ? 'Mulai Mass Purge Semua DM' : 'Mulai Hapus Pesan DM');
      }
      const limitTitle = document.getElementById('daq-cleaner-limit-title');
      if (limitTitle) {
        limitTitle.textContent = isEn
          ? `MESSAGES TO DELETE ${selectedDmTarget === 'all' ? '(PER DM)' : ''}`
          : `JUMLAH PESAN DIHAPUS ${selectedDmTarget === 'all' ? '(PER DM)' : ''}`;
      }
    });

    targetCard.querySelector('#daq-dm-autoclose')?.addEventListener('change', (e) => {
      dmAutoCloseSetting = Boolean(e.target.checked);
    });

    renderCleanerControlsCard(container, 'dm');
    renderCleanerStatusCard(container, 'dm');
  }

  function renderCleanerControlsCard(container, mode) {
    const isEn = currentLang === 'en';
    const controlsCard = document.createElement('div');
    controlsCard.className = 'daq-card';
    const isMassDm = mode === 'dm' && selectedDmTarget === 'all';
    const titleText = isEn
      ? `MESSAGES TO DELETE ${isMassDm ? '(PER DM)' : ''}`
      : `JUMLAH PESAN DIHAPUS ${isMassDm ? '(PER DM)' : ''}`;

    controlsCard.innerHTML = `
      <div id="daq-cleaner-limit-title" style="font-size:11px; color:#8E8EA0; font-weight:700; margin-bottom:7px; letter-spacing:0.3px;">${titleText}</div>
      <div id="daq-limit-group" style="display:grid; grid-template-columns:repeat(4, 1fr); gap:5px; margin-bottom:8px;">
        ${[25, 50, 100, 500].map(n => `
          <button data-limit="${n}" class="daq-btn-secondary" style="background:${purgeLimitSetting === n ? '#5865F2' : '#18181C'}; color:${purgeLimitSetting === n ? '#FFF' : '#A1A1AA'}; border-color:${purgeLimitSetting === n ? '#5865F2' : '#27272A'};">${n === 500 ? (isEn ? 'All' : 'Semua') : n}</button>
        `).join('')}
      </div>
      <div style="font-size:11px; color:#8E8EA0; font-weight:700; margin-bottom:6px; letter-spacing:0.3px;">${isEn ? 'KEYWORD FILTER (OPTIONAL)' : 'FILTER KATA KUNCI (OPSIONAL)'}</div>
      <input id="daq-purge-keyword" class="daq-input" type="text" placeholder="${isEn ? 'Leave empty to delete all your messages...' : 'Kosongkan untuk hapus semua pesan milikmu...'}" value="${purgeKeywordSetting}" />
    `;
    container.appendChild(controlsCard);

    controlsCard.querySelectorAll('#daq-limit-group button').forEach(btn => {
      btn.addEventListener('click', () => {
        purgeLimitSetting = Number(btn.dataset.limit);
        controlsCard.querySelectorAll('#daq-limit-group button').forEach(b => {
          const isSel = Number(b.dataset.limit) === purgeLimitSetting;
          b.style.background = isSel ? '#5865F2' : '#18181C';
          b.style.color = isSel ? '#FFF' : '#A1A1AA';
          b.style.borderColor = isSel ? '#5865F2' : '#27272A';
        });
      });
    });

    controlsCard.querySelector('#daq-purge-keyword')?.addEventListener('input', (e) => {
      purgeKeywordSetting = e.target.value;
    });
  }

  function renderCleanerStatusCard(container, mode) {
    const isEn = currentLang === 'en';
    const statusCard = document.createElement('div');
    statusCard.className = 'daq-card';
    const pct = purgeState.target > 0 ? Math.min(100, Math.floor((purgeState.deleted / purgeState.target) * 100)) : 0;
    const isRunning = Boolean(purgeState.running);
    const startLabel = isEn
      ? (mode === 'dm' ? (selectedDmTarget === 'all' ? 'Start Mass Purge All DMs' : 'Start Purging DM Messages') : 'Start Purging Messages')
      : (mode === 'dm' ? (selectedDmTarget === 'all' ? 'Mulai Mass Purge Semua DM' : 'Mulai Hapus Pesan DM') : 'Mulai Hapus Pesan');

    statusCard.innerHTML = `
      <div id="daq-purge-status-text" style="font-size:11px; color:#A1A1AA; margin-bottom:7px; line-height:1.4;">${purgeState.text || (isEn ? 'Ready to purge messages.' : 'Siap menghapus pesan.')}</div>
      <div style="width:100%; height:5px; background:#1C1D24; border-radius:999px; overflow:hidden; margin-bottom:9px;">
        <div id="daq-purge-bar" style="height:100%; width:${pct}%; background:#5865F2; transition:width 0.25s ease;"></div>
      </div>
      <div style="display:flex; gap:6px;">
        <button id="daq-start-purge" class="daq-btn-primary" style="flex:1; ${isRunning ? 'opacity:0.5; pointer-events:none;' : ''}">${startLabel}</button>
        <button id="daq-stop-purge" class="daq-btn-danger" style="${isRunning ? '' : 'display:none;'}">${isEn ? 'Stop' : 'Hentikan'}</button>
      </div>
    `;
    container.appendChild(statusCard);

    statusCard.querySelector('#daq-start-purge')?.addEventListener('click', () => {
      if (mode === 'dm') {
        sendToToolkit('START_DM_PURGE', {
          target: selectedDmTarget,
          limit: purgeLimitSetting,
          keyword: purgeKeywordSetting,
          closeDm: dmAutoCloseSetting
        });
      } else {
        sendToToolkit('START_PURGE', {
          limit: purgeLimitSetting,
          keyword: purgeKeywordSetting,
          closeDm: activeAutoCloseSetting
        });
      }
    });

    statusCard.querySelector('#daq-stop-purge')?.addEventListener('click', () => {
      sendToToolkit('STOP_PURGE');
    });
  }

  // ============================================================================
  // TAB 3: CUSTOM EMOJI & SOUNDBOARD MEDIA
  // ============================================================================
  function renderNitroAndSoundboardTab(container) {
    const subNav = document.createElement('div');
    subNav.style.cssText = 'display:flex; gap:5px; margin-bottom:8px;';
    subNav.innerHTML = `
      <button class="daq-subpill ${activeNitroSubTab === 'emoji' ? 'active' : ''}" data-sub="emoji">${t('subEmoji')}</button>
      <button class="daq-subpill ${activeNitroSubTab === 'soundboard' ? 'active' : ''}" data-sub="soundboard">${t('subSoundboard')}</button>
    `;
    container.appendChild(subNav);

    subNav.querySelectorAll('.daq-subpill').forEach(btn => {
      btn.addEventListener('click', () => {
        activeNitroSubTab = btn.dataset.sub;
        renderActiveTabContent();
      });
    });

    if (activeNitroSubTab === 'soundboard') {
      if (!initialSoundboardLoadRequested) {
        initialSoundboardLoadRequested = true;
        sendToToolkit('GET_SOUNDBOARD');
      }
      renderSoundboardSubView(container);
      return;
    }

    if (!initialEmojiLoadRequested) {
      initialEmojiLoadRequested = true;
      sendToToolkit('GET_EMOJIS');
    }

    const toggleRow = document.createElement('div');
    toggleRow.className = 'daq-card';
    toggleRow.style.cssText = 'display:flex; justify-content:space-between; align-items:center; margin-bottom:7px; cursor:pointer; user-select:none;';
    toggleRow.innerHTML = `
      <div>
        <div style="font-size:11.5px; font-weight:600; color:#F4F4F5;">${t('autoCustomEmojiTitle')}</div>
        <div style="font-size:10px; color:#71717A;">${t('autoCustomEmojiDesc')}</div>
      </div>
      <div id="daq-toggle-custom-emoji" class="daq-switch ${toolkitSettings.customEmojiRender ? 'on' : ''}"></div>
    `;
    container.appendChild(toggleRow);

    toggleRow.addEventListener('click', () => {
      toolkitSettings.customEmojiRender = !toolkitSettings.customEmojiRender;
      sendToToolkit('UPDATE_SETTING', { customEmojiRender: toolkitSettings.customEmojiRender });
      renderActiveTabContent();
    });

    const searchRow = document.createElement('div');
    searchRow.style.cssText = 'display:flex; gap:6px; margin-bottom:6px;';
    searchRow.innerHTML = `
      <input id="daq-emoji-search" class="daq-input" type="text" placeholder="${t('emojiSearchPlaceholder')}" value="${emojiSearchQuery}" />
      <button id="daq-emoji-reload" class="daq-btn-secondary">${t('load')}</button>
    `;
    container.appendChild(searchRow);

    const statusLine = document.createElement('div');
    statusLine.id = 'daq-nitro-status';
    statusLine.style.cssText = 'font-size:10px; color:#71717A; margin-bottom:5px;';
    statusLine.textContent = nitroStatusText || t('emojiStatusIdle');
    container.appendChild(statusLine);

    const grid = document.createElement('div');
    grid.className = 'daq-scroll';
    grid.style.cssText = 'flex:1; overflow-y:auto; display:grid; grid-template-columns:repeat(7, 1fr); gap:5px; align-content:start; padding-right:2px;';

    const renderEmojiGrid = () => {
      grid.innerHTML = '';
      const q = emojiSearchQuery.trim().toLowerCase();
      const filtered = (q ? emojiCacheList.filter(e => e.name.toLowerCase().includes(q) || e.guildName.toLowerCase().includes(q)) : emojiCacheList).slice(0, 140);

      if (filtered.length === 0) {
        grid.style.display = 'block';
        grid.innerHTML = `
          <div style="text-align:center; color:#A1A1AA; font-size:11px; padding:22px 10px; display:flex; flex-direction:column; align-items:center; gap:9px;">
            <span>${emojiCacheList.length === 0 ? t('emojisEmpty') : (currentLang === 'en' ? 'No matching emoji found.' : 'Emoji tidak ditemukan.')}</span>
            <button id="daq-emoji-empty-load-btn" class="daq-btn-primary" style="padding:6px 14px; font-size:11.5px;">${t('loadEmojisNow')}</button>
          </div>
        `;
        grid.querySelector('#daq-emoji-empty-load-btn')?.addEventListener('click', () => {
          const btn = searchRow.querySelector('#daq-emoji-reload');
          if (btn) btn.click();
        });
        return;
      }

      grid.style.display = 'grid';
      for (const emo of filtered) {
        const btn = document.createElement('button');
        btn.className = 'daq-emoji-btn';
        btn.title = `:${emo.name}: (${emo.guildName}) — ${currentLang === 'en' ? 'Click to send' : 'Klik untuk kirim'}`;
        btn.innerHTML = `<img src="${emo.url}" alt="${emo.name}" style="width:32px; height:32px; object-fit:contain;" loading="lazy" />`;
        btn.addEventListener('click', () => {
          const st = document.getElementById('daq-nitro-status');
          if (st) st.textContent = currentLang === 'en' ? `Sending :${emo.name}: to active chat...` : `Mengirim :${emo.name}: ke chat aktif...`;
          sendToToolkit('SEND_EMOJI', { url: emo.url, name: emo.name });
        });
        grid.appendChild(btn);
      }
    };

    renderEmojiGrid();
    container.appendChild(grid);

    searchRow.querySelector('#daq-emoji-search')?.addEventListener('input', (e) => {
      emojiSearchQuery = e.target.value;
      renderEmojiGrid();
    });

    const reloadBtn = searchRow.querySelector('#daq-emoji-reload');
    reloadBtn?.addEventListener('click', () => {
      reloadBtn.disabled = true;
      reloadBtn.textContent = '⏳...';
      const st = document.getElementById('daq-nitro-status');
      if (st) st.textContent = t('emojiScanning');
      sendToToolkit('GET_EMOJIS');
      setTimeout(() => {
        reloadBtn.disabled = false;
        reloadBtn.textContent = t('load');
      }, 1500);
    });
  }

  function renderSoundboardSubView(container) {
    const searchRow = document.createElement('div');
    searchRow.style.cssText = 'display:flex; gap:6px; margin-bottom:6px;';
    searchRow.innerHTML = `
      <input id="daq-sb-search" class="daq-input" type="text" placeholder="${t('sbSearchPlaceholder')}" value="${soundboardSearchQuery}" />
      <button id="daq-sb-reload" class="daq-btn-secondary">${t('scan')}</button>
    `;
    container.appendChild(searchRow);

    const statusLine = document.createElement('div');
    statusLine.id = 'daq-soundboard-status';
    statusLine.style.cssText = 'font-size:10px; color:#71717A; margin-bottom:6px;';
    statusLine.textContent = soundboardStatusText || t('sbEmpty');
    container.appendChild(statusLine);

    const listWrap = document.createElement('div');
    listWrap.className = 'daq-scroll';
    listWrap.style.cssText = 'flex:1; overflow-y:auto; padding-right:2px;';

    const renderList = () => {
      listWrap.innerHTML = '';
      const q = soundboardSearchQuery.trim().toLowerCase();
      const filtered = (q ? soundboardCacheList.filter(s => s.name.toLowerCase().includes(q) || s.guildName.toLowerCase().includes(q)) : soundboardCacheList).slice(0, 100);

      if (filtered.length === 0) {
        listWrap.innerHTML = `
          <div style="text-align:center; color:#A1A1AA; font-size:11px; padding:28px 10px; display:flex; flex-direction:column; align-items:center; gap:8px;">
            <span>${soundboardCacheList.length === 0 ? t('sbEmpty') : (currentLang === 'en' ? 'Soundboard audio not found.' : 'Suara soundboard tidak ditemukan.')}</span>
            <button id="daq-sb-scan-direct-btn" class="daq-btn-primary" style="padding:6px 14px; font-size:11.5px;">${t('scan')}</button>
          </div>
        `;
        listWrap.querySelector('#daq-sb-scan-direct-btn')?.addEventListener('click', () => {
          const btn = searchRow.querySelector('#daq-sb-reload');
          if (btn) btn.click();
        });
        return;
      }

      for (const s of filtered) {
        const card = document.createElement('div');
        card.className = 'daq-card';
        card.style.cssText = 'display:flex; justify-content:space-between; align-items:center; gap:8px; padding:7px 9px;';
        const isPlaying = playingSoundId === s.id;

        card.innerHTML = `
          <div style="flex:1; min-width:0;">
            <div style="font-size:11.5px; font-weight:600; color:#F4F4F5; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${s.emojiName ? s.emojiName + ' ' : ''}${s.name}</div>
            <div style="font-size:9.5px; color:#71717A; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${s.guildName}</div>
          </div>
          <div style="display:flex; gap:4px; flex-shrink:0;">
            <button class="daq-btn-secondary sb-play-btn" title="${t('playTooltip')}" style="padding:4px 7px; color:${isPlaying ? '#10B981' : '#D4D4D8'};">${isPlaying ? ICONS.stop : ICONS.play}</button>
            <button class="daq-btn-secondary sb-dl-btn" title="${t('downloadTooltip')}" style="padding:4px 7px;">${ICONS.download}</button>
            <button class="daq-btn-primary sb-send-btn" title="${t('sendTooltip')}" style="padding:4px 7px;">${ICONS.send}</button>
          </div>
        `;

        card.querySelector('.sb-play-btn')?.addEventListener('click', () => {
          toggleSoundboardPreview(s, () => renderList());
          renderList();
        });
        card.querySelector('.sb-dl-btn')?.addEventListener('click', () => {
          downloadSoundboardFile(s);
        });
        card.querySelector('.sb-send-btn')?.addEventListener('click', () => {
          const st = document.getElementById('daq-soundboard-status');
          if (st) st.textContent = currentLang === 'en' ? `Sending soundboard "${s.name}" to chat...` : `Mengirim soundboard "${s.name}" ke chat...`;
          sendToToolkit('SEND_SOUNDBOARD', { url: s.url, name: s.name });
        });

        listWrap.appendChild(card);
      }
    };

    renderList();
    container.appendChild(listWrap);

    searchRow.querySelector('#daq-sb-search')?.addEventListener('input', (e) => {
      soundboardSearchQuery = e.target.value;
      renderList();
    });

    const sbReloadBtn = searchRow.querySelector('#daq-sb-reload');
    sbReloadBtn?.addEventListener('click', () => {
      sbReloadBtn.disabled = true;
      sbReloadBtn.textContent = '⏳...';
      const st = document.getElementById('daq-soundboard-status');
      if (st) st.textContent = currentLang === 'en' ? 'Scanning soundboard audio...' : 'Memindai suara soundboard...';
      sendToToolkit('GET_SOUNDBOARD');
      setTimeout(() => {
        sbReloadBtn.disabled = false;
        sbReloadBtn.textContent = t('scan');
      }, 1500);
    });
  }

  // ============================================================================
  // TAB 4: MESSAGE LOGGER + GHOST PING + MEDIA SAVER + VOICE AUDIT
  // ============================================================================
  function renderLoggerAndGhostPingTab(container) {
    const ghostCount = loggerEvents.filter(e => e.isGhostPing || e.type === 'GHOST_PING').length;
    const delCount = loggerEvents.filter(e => e.type === 'DELETED').length;
    const editCount = loggerEvents.filter(e => e.type === 'EDITED').length;

    // 0. Explanatory & Status Shield Banner
    const banner = document.createElement('div');
    banner.className = 'daq-card';
    banner.style.cssText = 'margin-bottom:8px; padding:10px 12px; background:#121319; border:1px solid #20222D; border-radius:9px;';
    banner.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
        <div style="display:flex; align-items:center; gap:7px;">
          <span style="font-size:11.5px; font-weight:700; color:#10B981; display:flex; align-items:center; gap:6px;">
            <span style="width:7px; height:7px; border-radius:50%; background:#10B981; box-shadow:0 0 8px #10B981; display:inline-block;"></span>
            ${t('loggerShieldTitle')}
          </span>
        </div>
        <button id="daq-test-sim-top-btn" class="daq-btn-secondary" style="padding:3.5px 8px; font-size:10.5px; border-color:#8B5CF6; color:#C4B5FD;">${t('testSimulationBtn')}</button>
      </div>
      <div style="font-size:10.5px; color:#A1A1AA; line-height:1.45;">
        ${t('loggerShieldDesc')}
      </div>
    `;
    container.appendChild(banner);
    banner.querySelector('#daq-test-sim-top-btn')?.addEventListener('click', () => {
      testLoggerSimulation();
    });

    const filterRow = document.createElement('div');
    filterRow.className = 'daq-scroll-h';
    filterRow.style.cssText = 'display:flex; gap:4px; margin-bottom:8px; overflow-x:auto; padding-bottom:4px; flex-shrink:0; scroll-behavior:smooth;';
    filterRow.addEventListener('wheel', (e) => {
      if (e.deltaY !== 0) {
        filterRow.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    }, { passive: false });
    filterRow.innerHTML = `
      <button class="daq-subpill ${activeLoggerFilter === 'all' ? 'active' : ''}" data-filter="all">${t('filterAll')} (${loggerEvents.length})</button>
      <button class="daq-subpill ${activeLoggerFilter === 'ghost' ? 'active' : ''}" data-filter="ghost">${t('filterGhost')} (${ghostCount})</button>
      <button class="daq-subpill ${activeLoggerFilter === 'deleted' ? 'active' : ''}" data-filter="deleted">${t('filterDeleted')} (${delCount})</button>
      <button class="daq-subpill ${activeLoggerFilter === 'edited' ? 'active' : ''}" data-filter="edited">${t('filterEdited')} (${editCount})</button>
      <button class="daq-subpill ${activeLoggerFilter === 'media' ? 'active' : ''}" data-filter="media">${t('filterMedia')} (${savedMediaList.length})</button>
      <button class="daq-subpill ${activeLoggerFilter === 'voice' ? 'active' : ''}" data-filter="voice">${t('filterVoice')} (${voiceAuditLogs.length})</button>
      <button id="daq-clear-logs" class="daq-btn-secondary" style="padding:3px 7px; margin-left:auto; flex-shrink:0; font-size:10px;">${t('clearLogs')}</button>
    `;
    container.appendChild(filterRow);

    filterRow.querySelectorAll('.daq-subpill').forEach(btn => {
      btn.addEventListener('click', () => {
        activeLoggerFilter = btn.dataset.filter;
        renderActiveTabContent();
      });
    });

    filterRow.querySelector('#daq-clear-logs')?.addEventListener('click', () => {
      loggerEvents = [];
      savedMediaList = [];
      voiceAuditLogs = [];
      sendToToolkit('CLEAR_LOGS');
      renderActiveTabContent();
    });

    const list = document.createElement('div');
    list.id = 'daq-logger-list';
    list.className = 'daq-scroll';
    list.style.cssText = 'flex:1; overflow-y:auto; padding-right:2px;';

    // 1. Anti-Delete Media Saver View
    if (activeLoggerFilter === 'media') {
      if (savedMediaList.length === 0) {
        list.innerHTML = `<div style="text-align:center; color:#71717A; font-size:11px; padding:36px 14px;">${t('emptyMediaLogs')}</div>`;
      } else {
        for (const m of savedMediaList) {
          const card = document.createElement('div');
          card.className = 'daq-card';
          card.style.cssText = 'margin-bottom:8px; padding:9px;';
          const sizeStr = m.size > 0 ? (m.size > 1024 * 1024 ? `${(m.size / (1024 * 1024)).toFixed(1)} MB` : `${Math.round(m.size / 1024)} KB`) : '';

          card.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
              <div style="display:flex; align-items:center; gap:6px; min-width:0;">
                <span style="font-size:9px; font-weight:700; padding:1.5px 5px; border-radius:4px; color:#10B981; background:rgba(16,185,129,0.14);">${t('rescuedBadge')}</span>
                <span style="font-size:11px; font-weight:600; color:#F4F4F5; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${m.author}</span>
                <span style="font-size:9.5px; color:#71717A; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${m.channelName || ''}</span>
              </div>
              <span style="font-size:9.5px; color:#71717A;">${m.time || ''}</span>
            </div>
            ${m.isImage ? `
              <div style="margin:6px 0; border-radius:6px; overflow:hidden; background:#121317; border:1px solid #27272A; max-height:140px; display:flex; align-items:center; justify-content:center;">
                <img src="${m.proxyUrl || m.url}" alt="${m.filename}" style="max-height:140px; max-width:100%; object-fit:contain; cursor:pointer;" title="Klik untuk membuka foto asli di tab baru">
              </div>
            ` : ''}
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:5px;">
              <span style="font-size:10px; color:#A1A1AA; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:170px;">${m.filename} ${sizeStr ? `(${sizeStr})` : ''}</span>
              <div style="display:flex; gap:4px;">
                <a href="${m.url}" target="_blank" rel="noreferrer" class="daq-btn-secondary" style="padding:3px 7px; font-size:10px; text-decoration:none; display:inline-flex; align-items:center;">${t('openCdn')}</a>
                <button class="daq-btn-primary daq-download-media-btn" style="padding:3px 7px; font-size:10px;">${t('download')}</button>
              </div>
            </div>
          `;
          card.querySelector('img')?.addEventListener('click', () => window.open(m.url, '_blank'));
          card.querySelector('.daq-download-media-btn')?.addEventListener('click', () => {
            const a = document.createElement('a');
            a.href = m.url;
            a.download = m.filename || 'saved-media.png';
            a.target = '_blank';
            document.body.appendChild(a);
            a.click();
            a.remove();
          });
          list.appendChild(card);
        }
      }
      container.appendChild(list);
      return;
    }

    // 2. Voice Audit Log Tracker View
    if (activeLoggerFilter === 'voice') {
      if (voiceAuditLogs.length === 0) {
        list.innerHTML = `<div style="text-align:center; color:#71717A; font-size:11px; padding:36px 14px;">${t('emptyVoiceLogs')}</div>`;
      } else {
        for (const va of voiceAuditLogs) {
          const card = document.createElement('div');
          card.className = 'daq-card';
          card.style.cssText = `margin-bottom:6px; padding:8px 10px; border-left:3px solid ${va.badgeColor || '#8B5CF6'};`;
          card.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:3px;">
              <div style="display:flex; align-items:center; gap:6px;">
                <span style="font-size:9px; font-weight:700; padding:1px 5px; border-radius:4px; color:${va.badgeColor || '#8B5CF6'}; background:rgba(255,255,255,0.06);">${va.type}</span>
                <span style="font-size:11.5px; font-weight:600; color:#F4F4F5;">${va.title}</span>
              </div>
              <span style="font-size:9.5px; color:#71717A;">${va.time || ''}</span>
            </div>
            <div style="font-size:10.5px; color:#A1A1AA; line-height:1.3; margin-bottom:2px;">${va.detail}</div>
            <div style="font-size:9.5px; color:#71717A;">${va.channelName || ''}</div>
          `;
          list.appendChild(card);
        }
      }
      container.appendChild(list);
      return;
    }

    // 3. Message Logs View (all, ghost, deleted, edited)
    let filteredEvents = loggerEvents;
    if (activeLoggerFilter === 'ghost') {
      filteredEvents = loggerEvents.filter(e => e.isGhostPing || e.type === 'GHOST_PING');
    } else if (activeLoggerFilter === 'deleted') {
      filteredEvents = loggerEvents.filter(e => e.type === 'DELETED');
    } else if (activeLoggerFilter === 'edited') {
      filteredEvents = loggerEvents.filter(e => e.type === 'EDITED');
    }

    if (filteredEvents.length === 0) {
      list.innerHTML = `
        <div style="padding:14px 12px; background:#121319; border:1px solid #1E202B; border-radius:9px; color:#A1A1AA; font-size:11px; margin-top:4px;">
          <div style="font-size:12px; font-weight:700; color:#F4F4F5; margin-bottom:10px; display:flex; align-items:center; gap:6px;">
            <span>🛡️</span>
            <span>${t('loggerExplanationTitle')}</span>
          </div>
          <div style="display:flex; flex-direction:column; gap:7px; line-height:1.45; color:#D4D4D8;">
            <div>👻 <strong style="color:#FBBF24;">${t('filterGhost')}:</strong> ${t('loggerExpGhost')}</div>
            <div>🗑️ <strong style="color:#F87171;">${t('filterDeleted')}:</strong> ${t('loggerExpDelete')}</div>
            <div>🖼️ <strong style="color:#10B981;">${t('filterMedia')}:</strong> ${t('loggerExpMedia')}</div>
            <div>✏️ <strong style="color:#38BDF8;">${t('filterEdited')}:</strong> ${t('loggerExpEdit')}</div>
            <div>🎙️ <strong style="color:#A78BFA;">${t('filterVoice')}:</strong> ${t('loggerExpVoice')}</div>
          </div>
          <div style="margin-top:14px; text-align:center;">
            <button id="daq-empty-test-btn" class="daq-btn-primary" style="padding:7px 16px; font-size:11.5px; background:#7C3AED; border-color:#8B5CF6;">${t('testSimulationBtn')}</button>
          </div>
        </div>
      `;
      list.querySelector('#daq-empty-test-btn')?.addEventListener('click', () => {
        testLoggerSimulation();
      });
    } else {
      for (const ev of filteredEvents) {
        const card = document.createElement('div');
        card.className = 'daq-card';
        const isGhost = Boolean(ev.isGhostPing || ev.type === 'GHOST_PING');
        const isShield = Boolean(ev.isShieldAlert || ev.type === 'SHIELD_ALERT');
        const isDel = ev.type === 'DELETED';

        let badgeLabel = isGhost ? 'GHOST PING' : (isDel ? 'DIHAPUS' : 'DIEDIT');
        let badgeColor = isGhost ? '#FBBF24' : (isDel ? '#F87171' : '#38BDF8');
        let badgeBg = isGhost ? 'rgba(245, 158, 11, 0.16)' : (isDel ? 'rgba(239, 68, 68, 0.12)' : 'rgba(56, 189, 248, 0.12)');

        if (isShield) {
          badgeLabel = 'SHIELD ALERT';
          badgeColor = '#EF4444';
          badgeBg = 'rgba(239, 68, 68, 0.2)';
          card.style.borderColor = 'rgba(239, 68, 68, 0.4)';
        } else if (isGhost) {
          card.style.borderColor = 'rgba(245, 158, 11, 0.35)';
        }

        card.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
            <div style="display:flex; align-items:center; gap:6px; min-width:0;">
              <span style="font-size:9px; font-weight:700; padding:1.5px 5px; border-radius:4px; color:${badgeColor}; background:${badgeBg}; flex-shrink:0;">${badgeLabel}</span>
              <span style="font-size:11px; font-weight:600; color:#F4F4F5; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${ev.author}</span>
              <span style="font-size:9.5px; color:#71717A; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${ev.channelName || ''}</span>
            </div>
            <span style="font-size:9.5px; color:#71717A; flex-shrink:0;">${ev.time || ''}</span>
          </div>
          ${ev.oldContent ? `<div style="font-size:10.5px; color:#71717A; text-decoration:line-through; margin-bottom:2px; word-break:break-word;">${ev.oldContent}</div>` : ''}
          <div style="font-size:11px; color:#D4D4D8; word-break:break-word;">${ev.content || ''}</div>
        `;

        // If event has attachments, render inline thumbnails
        if (Array.isArray(ev.attachments) && ev.attachments.length > 0) {
          const attWrap = document.createElement('div');
          attWrap.style.cssText = 'display:flex; flex-wrap:wrap; gap:6px; margin-top:6px;';
          for (const att of ev.attachments) {
            const url = typeof att === 'string' ? att : (att.proxyUrl || att.url || '');
            const filename = typeof att === 'string' ? att.split('/').pop().split('?')[0] : (att.filename || 'media');
            const isImg = typeof att === 'string' ? /\.(png|jpe?g|webp|gif)$/i.test(att) : att.isImage !== false;

            if (url && isImg) {
              const item = document.createElement('div');
              item.style.cssText = 'border-radius:4px; overflow:hidden; border:1px solid #27272A; background:#121317; max-width:110px; cursor:pointer;';
              item.innerHTML = `
                <img src="${url}" alt="${filename}" style="width:110px; height:68px; object-fit:cover; display:block;" title="Buka lampiran terselamatkan (${filename})">
                <div style="font-size:8.5px; color:#A1A1AA; padding:2px 4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${filename}</div>
              `;
              item.addEventListener('click', () => window.open(url, '_blank'));
              attWrap.appendChild(item);
            }
          }
          if (attWrap.children.length > 0) card.appendChild(attWrap);
        }

        list.appendChild(card);
      }
    }

    container.appendChild(list);
  }



  // ============================================================================
  // TAB: 1-CLICK CHAT BACKUP & EXPORTER (HTML & TXT)
  // ============================================================================
  function renderChatBackupTab(container) {
    const isEn = currentLang === 'en';
    const wrap = document.createElement('div');
    wrap.className = 'daq-scroll';
    wrap.style.cssText = 'flex:1; overflow-y:auto; padding-right:2px; display:flex; flex-direction:column; gap:9px;';

    // 1. Channel Target Card
    const targetCard = document.createElement('div');
    targetCard.className = 'daq-card';
    targetCard.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
        <span style="font-size:10px; color:#8E8EA0; font-weight:700; letter-spacing:0.3px;">${isEn ? 'ACTIVE CHAT TARGET' : 'TARGET OBROLAN AKTIF'}</span>
        <button id="daq-refresh-backup-ch" class="daq-btn-secondary" style="padding:2px 7px; font-size:10px;">${isEn ? 'Refresh' : 'Refresh'}</button>
      </div>
      <div style="font-size:13px; font-weight:600; color:#F4F4F5; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
        ${activeChannelInfo.label || (isEn ? 'Open a DM or chat channel' : 'Buka DM atau channel obrolan')}
      </div>
    `;
    wrap.appendChild(targetCard);

    targetCard.querySelector('#daq-refresh-backup-ch')?.addEventListener('click', () => {
      sendToToolkit('GET_CHANNEL_INFO');
    });

    // 2. Options Card
    const optCard = document.createElement('div');
    optCard.className = 'daq-card';
    optCard.innerHTML = `
      <div style="font-size:11px; font-weight:700; color:#8E8EA0; margin-bottom:7px; letter-spacing:0.3px;">${isEn ? 'MESSAGES TO BACKUP' : 'JUMLAH PESAN YANG DICADANGKAN'}</div>
      <div id="daq-backup-limit-group" style="display:grid; grid-template-columns:repeat(4, 1fr); gap:5px; margin-bottom:10px;">
        ${[50, 100, 250, 500].map(n => `
          <button data-limit="${n}" class="daq-btn-secondary" style="background:${chatBackupState.limit === n ? '#5865F2' : '#171820'}; color:${chatBackupState.limit === n ? '#FFF' : '#A1A1AA'}; border-color:${chatBackupState.limit === n ? '#5865F2' : '#282A37'}; font-size:11.5px; padding:6px 0;">${n}</button>
        `).join('')}
      </div>

      <div style="font-size:11px; font-weight:700; color:#8E8EA0; margin-bottom:7px; letter-spacing:0.3px;">${isEn ? 'BACKUP FILE FORMAT' : 'FORMAT FILE CADANGAN'}</div>
      <div id="daq-backup-fmt-group" style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:12px;">
        <button data-fmt="html" class="daq-btn-secondary" style="background:${chatBackupState.format === 'html' ? '#1E202B' : '#14151C'}; border-color:${chatBackupState.format === 'html' ? '#5865F2' : '#282A37'}; color:${chatBackupState.format === 'html' ? '#FFF' : '#8E8EA0'}; padding:8px; font-size:11.5px; text-align:left;">
          <div style="font-weight:700; color:${chatBackupState.format === 'html' ? '#FFF' : '#D4D4D8'};">${isEn ? 'HTML (Recommended)' : 'HTML (Rekomendasi)'}</div>
          <div style="font-size:10px; color:#8E8EA0; margin-top:2px;">${isEn ? 'Offline Discord view with full media' : 'Tampilan Discord offline & media'}</div>
        </button>
        <button data-fmt="txt" class="daq-btn-secondary" style="background:${chatBackupState.format === 'txt' ? '#1E202B' : '#14151C'}; border-color:${chatBackupState.format === 'txt' ? '#5865F2' : '#282A37'}; color:${chatBackupState.format === 'txt' ? '#FFF' : '#8E8EA0'}; padding:8px; font-size:11.5px; text-align:left;">
          <div style="font-weight:700; color:${chatBackupState.format === 'txt' ? '#FFF' : '#D4D4D8'};">${isEn ? 'TXT (Compact Plaintext)' : 'TXT (Teks Ringkas)'}</div>
          <div style="font-size:10px; color:#8E8EA0; margin-top:2px;">${isEn ? 'Lightweight text & fast searching' : 'File teks ringan & pencarian cepat'}</div>
        </button>
      </div>

      <div id="daq-backup-status-area" style="margin-bottom:8px; display:${chatBackupState.running ? 'block' : 'none'};">
        <div id="daq-backup-status-text" style="font-size:11px; color:#38BDF8; margin-bottom:5px;">${chatBackupState.text || (isEn ? 'Preparing backup...' : 'Menyiapkan backup...')}</div>
        <div style="width:100%; height:5px; background:#1C1E26; border-radius:999px; overflow:hidden;">
          <div id="daq-backup-progress-bar" style="height:100%; width:0%; background:#5865F2; transition:width 0.25s ease;"></div>
        </div>
      </div>

      <button id="daq-start-backup-btn" class="daq-btn-primary" style="width:100%; padding:9px; font-size:12px; justify-content:center; ${chatBackupState.running ? 'opacity:0.6; pointer-events:none;' : ''}">
        ${ICONS.download} <span>${chatBackupState.running ? (isEn ? 'Backing Up...' : 'Sedang Mencadangkan...') : (isEn ? 'Download & Backup Chat (1-Click)' : 'Mulai Unduh & Cadangkan Obrolan (1-Click)')}</span>
      </button>
    `;
    wrap.appendChild(optCard);

    optCard.querySelectorAll('#daq-backup-limit-group button').forEach(b => {
      b.addEventListener('click', () => {
        chatBackupState.limit = Number(b.dataset.limit);
        renderActiveTabContent();
      });
    });

    optCard.querySelectorAll('#daq-backup-fmt-group button').forEach(b => {
      b.addEventListener('click', () => {
        chatBackupState.format = b.dataset.fmt;
        renderActiveTabContent();
      });
    });

    optCard.querySelector('#daq-start-backup-btn')?.addEventListener('click', () => {
      chatBackupState.running = true;
      chatBackupState.scanned = 0;
      chatBackupState.total = chatBackupState.limit;
      chatBackupState.text = 'Menghubungkan ke channel...';
      sendToToolkit('BACKUP_CHAT', {
        channelId: activeChannelInfo.id,
        channelLabel: activeChannelInfo.label,
        limit: chatBackupState.limit,
        format: chatBackupState.format
      });
      renderActiveTabContent();
    });

    // 3. Info Card
    const infoCard = document.createElement('div');
    infoCard.className = 'daq-card';
    infoCard.style.cssText = 'background:#101116; border:1px solid #1E202B; border-radius:9px; padding:11px 13px; font-size:11px; color:#8E8EA0; line-height:1.55;';
    infoCard.innerHTML = `
      <div style="color:#A1A1AA; font-weight:700; margin-bottom:4px; display:flex; align-items:center; gap:5px;">
        <span>${isEn ? '💡 Backup Security & Privacy' : '💡 Keamanan & Privasi Cadangan'}</span>
      </div>
      <div>• ${isEn ? 'Files are saved directly to your local computer (Downloads folder) <b>100% offline & private</b>.' : 'File langsung tersimpan di komputer kamu (folder Unduhan/Downloads) secara <b>100% offline & privat</b>.'}</div>
      <div>• ${isEn ? 'HTML files can be opened directly in any browser without internet, login, or third-party software.' : 'File HTML bisa dibuka langsung di browser mana saja tanpa perlu internet, login, atau software pihak ketiga.'}</div>
    `;
    wrap.appendChild(infoCard);

    container.appendChild(wrap);
  }

  // ============================================================================
  // TAB: KUSTOMISASI TEMA MINIMALIS (0% CPU / RAM NATIVE ENGINE)
  // ============================================================================
  function renderThemeCustomizerTab(container) {
    const isEn = currentLang === 'en';
    const wrap = document.createElement('div');
    wrap.className = 'daq-scroll';
    wrap.style.cssText = 'flex:1; overflow-y:auto; padding-right:2px; display:flex; flex-direction:column; gap:9px;';

    // Header Card
    const headerCard = document.createElement('div');
    headerCard.className = 'daq-card';
    headerCard.style.cssText = 'background:#121319; border:1px solid #20222D; border-radius:9px; padding:11px 13px;';
    headerCard.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
        <div style="font-size:13px; font-weight:700; color:#F4F4F5;">${isEn ? 'Minimalist Theme Customizer' : 'Kustomisasi Tema Minimalis'}</div>
      </div>
      <div style="font-size:11px; color:#A1A1AA; line-height:1.45;">
        ${isEn ? 'Change Discord aesthetics instantly with 1-click without heavy extensions. Operates directly on Discord root CSS.' : 'Ubah nuansa tampilan Discord secara instan dengan 1-klik tanpa ekstensi berat. Bekerja langsung pada CSS root Discord.'}
      </div>
    `;
    wrap.appendChild(headerCard);

    const THEMES = [
      {
        id: 'oled',
        name: 'OLED Pure Black',
        color: '#000000',
        accent: '#5865F2',
        desc: isEn ? '100% deep black, battery saving for laptop screens & ultra-sharp contrast.' : 'Hitam pekat 100%, hemat daya baterai laptop & kontras tajam.'
      },
      {
        id: 'tokyo',
        name: 'Tokyo Night',
        color: '#1a1b26',
        accent: '#7aa2f7',
        desc: isEn ? 'Modern deep indigo & navy slate with soothing soft sky blue accents.' : 'Indigo & deep navy modern dengan aksen soft sky blue.'
      },
      {
        id: 'catppuccin',
        name: 'Catppuccin Mocha',
        color: '#1e1e2e',
        accent: '#cba6f7',
        desc: isEn ? 'Comfortable pastel slate that is exceptionally easy and gentle on the eyes.' : 'Pastel slate yang sangat nyaman dan ramah di mata.'
      },
      {
        id: 'emerald',
        name: 'Midnight Emerald',
        color: '#0b1712',
        accent: '#10b981',
        desc: isEn ? 'Minimalist cyber matrix green aesthetic with crisp neon emerald accents.' : 'Matrix cyber green minimalis dengan aksen neon emerald.'
      },
      {
        id: 'crimson',
        name: 'Crimson Dark',
        color: '#180b11',
        accent: '#f43f5e',
        desc: isEn ? 'Bold, striking, and mysterious deep ruby red palette.' : 'Deep ruby red elegan yang tegas, bold, dan misterius.'
      },
      {
        id: 'cyan',
        name: 'Cyberpunk Cyan',
        color: '#071520',
        accent: '#06b6d4',
        desc: isEn ? 'Deep night ocean theme styled with futuristic neon cyan tones.' : 'Deep ocean night dengan aksen neon cyan futuristik.'
      }
    ];

    // Grid of Theme Cards
    const themeGrid = document.createElement('div');
    themeGrid.style.cssText = 'display:grid; grid-template-columns:1fr 1fr; gap:7px;';

    for (const t of THEMES) {
      const isSel = currentActiveTheme === t.id;
      const card = document.createElement('div');
      card.className = 'daq-card';
      card.style.cssText = `cursor:pointer; padding:10px 11px; margin-bottom:0; border:1px solid ${isSel ? '#5865F2' : '#20222D'}; background:${isSel ? 'rgba(88,101,242,0.14)' : '#121319'}; transition:all 0.14s ease;`;
      card.innerHTML = `
        <div style="display:flex; align-items:center; gap:8px; margin-bottom:5px;">
          <span style="width:14px; height:14px; border-radius:50%; background:${t.color}; border:2px solid ${t.accent}; display:inline-block; flex-shrink:0;"></span>
          <span style="font-size:12px; font-weight:700; color:#F4F4F5; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${t.name}</span>
        </div>
        <div style="font-size:10px; color:#A1A1AA; line-height:1.35; margin-bottom:7px; height:28px; overflow:hidden;">${t.desc}</div>
        <div style="font-size:10px; font-weight:700; color:${isSel ? '#5865F2' : '#71717A'}; text-align:right;">${isSel ? (isEn ? '● ACTIVE' : '● AKTIF') : (isEn ? 'APPLY' : 'PILIH')}</div>
      `;

      card.addEventListener('click', () => {
        applyCustomDiscordTheme(t.id);
        renderActiveTabContent();
        showVoiceAuditToast({
          title: isEn ? 'Theme Applied' : 'Tema Diterapkan',
          detail: isEn ? `Discord theme updated to ${t.name}.` : `Nuansa Discord diubah ke ${t.name}.`,
          badgeColor: '#10B981',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          channelName: 'Theme Engine'
        });
      });

      themeGrid.appendChild(card);
    }
    wrap.appendChild(themeGrid);

    // Reset Button Card
    const resetCard = document.createElement('div');
    resetCard.className = 'daq-card';
    resetCard.style.cssText = 'background:#121319; border:1px solid #20222D; border-radius:9px; padding:11px 13px; display:flex; justify-content:space-between; align-items:center;';
    resetCard.innerHTML = `
      <div>
        <div style="font-size:12px; font-weight:600; color:#F4F4F5;">${isEn ? 'Original Discord Theme' : 'Tema Asli Discord'}</div>
        <div style="font-size:10px; color:#71717A;">${isEn ? 'Restore background and text colors to official Discord defaults.' : 'Kembalikan warna latar dan teks ke bawaan resmi Discord.'}</div>
      </div>
      <button id="daq-reset-theme-btn" class="daq-btn-secondary" style="font-size:11px; padding:6px 12px; border-color:${currentActiveTheme === 'default' ? '#5865F2' : '#282A37'};">
        ${currentActiveTheme === 'default' ? (isEn ? '● Active' : '● Aktif') : (isEn ? 'Reset' : 'Reset')}
      </button>
    `;
    wrap.appendChild(resetCard);

    resetCard.querySelector('#daq-reset-theme-btn')?.addEventListener('click', () => {
      applyCustomDiscordTheme('default');
      renderActiveTabContent();
      showVoiceAuditToast({
        title: isEn ? 'Theme Reset' : 'Tema Direset',
        detail: isEn ? 'Discord appearance reverted to default official colors.' : 'Tampilan Discord kembali ke pengaturan warna awal.',
        badgeColor: '#38BDF8',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        channelName: 'Theme Engine'
      });
    });

    container.appendChild(wrap);
  }

  // ============================================================================
  // PRESET TOKO BEJIBUN (SIAP PAKAI 1-KLIK)
  // ============================================================================
    let activeStoreCategory = 'game'; // 'game' | 'subs' | 'jasa' | 'format'

  function renderStorePresetsSubView(container) {
    const isEn = currentLang === 'en';
    const wrap = document.createElement('div');
    wrap.className = 'daq-scroll';
    wrap.style.cssText = 'flex:1; overflow-y:auto; padding-right:2px; display:flex; flex-direction:column; gap:8px;';

    // Store Category Selector
    const catNav = document.createElement('div');
    catNav.className = 'daq-scroll-h';
    catNav.style.cssText = 'display:flex; gap:4px; margin-bottom:6px; flex-shrink:0; overflow-x:auto; padding-bottom:3px; scroll-behavior:smooth;';
    catNav.addEventListener('wheel', (e) => {
      if (e.deltaY !== 0) {
        catNav.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    }, { passive: false });
    const categories = [
      { id: 'game', label: isEn ? '🎮 Game Top-Up' : '🎮 Top-Up Game' },
      { id: 'subs', label: isEn ? '💎 Subscriptions' : '💎 Akun Premium' },
      { id: 'jasa', label: isEn ? '💼 Services' : '💼 Jasa Freelance' },
      { id: 'format', label: isEn ? '📜 Store Templates' : '📜 Format Toko' }
    ];
    catNav.innerHTML = categories.map(c => `
      <button class="daq-subpill ${activeStoreCategory === c.id ? 'active' : ''}" data-cat="${c.id}" style="padding:5px 8px; font-size:11px; white-space:nowrap;">${c.label}</button>
    `).join('');
    wrap.appendChild(catNav);

    catNav.querySelectorAll('.daq-subpill').forEach(btn => {
      btn.addEventListener('click', () => {
        activeStoreCategory = btn.dataset.cat;
        renderActiveTabContent();
      });
    });

    const STORE_ITEMS = {
      game: isEn ? [
        {
          id: 'robux',
          badge: 'ROBLOX',
          title: '🛒 Robux Giftcard & Gamepass Pricelist',
          desc: '• 100 Robux : $1.25\n• 400 Robux : $4.99\n• 800 Robux : $9.99\n• 1,000 Robux : $11.99\n• 2,000 Robux : $22.99\n\n⚡ Delivery: 1-5 Mins (Giftcard) / 5 Days (Gamepass Pending)\n🛡️ 100% Legit, Anti-Rollback & Full Lifetime Warranty.',
          color: '#10B981',
          formatOrder: '• Roblox Username:\n• Robux Amount:\n• Payment Method (PayPal/Crypto/Card):\n• Proof of Payment:'
        },
        {
          id: 'mlbb',
          badge: 'MLBB',
          title: '💎 Mobile Legends Fast Diamond Delivery',
          desc: '• Weekly Diamond Pass (WDP) : $1.99\n• 86 Diamonds : $1.49\n• 172 Diamonds : $2.89\n• 257 Diamonds : $4.29\n• 706 Diamonds : $11.49\n\n⚡ Instant 1-3 Mins (Only User ID & Zone ID needed)\n🛡️ 100% Moonton Official Invoices.',
          color: '#38BDF8',
          formatOrder: '• User ID & Zone ID:\n• Nickname:\n• Diamond Bundle:\n• Payment Method:'
        },
        {
          id: 'valorant',
          badge: 'VALORANT',
          title: '🎯 Valorant Points (VP) Global Instant',
          desc: '• 475 VP : $4.99\n• 1,000 VP : $9.99\n• 2,050 VP : $19.99\n• 3,650 VP : $34.99\n• 5,350 VP : $49.99\n\n⚡ Fast Delivery via Riot ID #Tagline\n🛡️ Credited directly to your in-game store.',
          color: '#EF4444',
          formatOrder: '• Riot ID #Tagline:\n• Amount of VP:\n• Payment Method:'
        }
      ] : [
        {
          id: 'robux',
          badge: 'ROBLOX',
          title: '🛒 Pricelist Robux Giftcard & Gamepass',
          desc: '• 100 Robux : Rp 15.000\n• 400 Robux : Rp 58.000\n• 800 Robux : Rp 115.000\n• 1.000 Robux : Rp 140.000\n• 2.000 Robux : Rp 275.000\n\n⚡ Proses: 1-5 Menit (Giftcard) / 5 Hari (Gamepass Pending)\n🛡️ Legal 100% Anti-Rollback & Garansi Penuh.',
          color: '#10B981',
          formatOrder: '• Username Roblox:\n• Nominal Robux:\n• Metode Bayar (QRIS/Dana/BCA):\n• Bukti Transfer:'
        },
        {
          id: 'mlbb',
          badge: 'MLBB',
          title: '💎 Top-Up Diamond Mobile Legends Fast',
          desc: '• Weekly Diamond Pass (WDP) : Rp 27.500\n• 86 Diamonds : Rp 20.000\n• 172 Diamonds : Rp 39.000\n• 257 Diamonds : Rp 58.000\n• 706 Diamonds : Rp 155.000\n\n⚡ Proses 1-3 Menit (Hanya butuh User ID & Zone ID)\n🛡️ 100% Legal Moonton & Invoice Resmi.',
          color: '#38BDF8',
          formatOrder: '• User ID & Zone ID:\n• Nickname:\n• Paket Diamond:\n• Metode Bayar:'
        },
        {
          id: 'valorant',
          badge: 'VALORANT',
          title: '🎯 Valorant Points (VP) Region Indo',
          desc: '• 475 VP : Rp 50.000\n• 1.000 VP : Rp 100.000\n• 2.050 VP : Rp 200.000\n• 3.650 VP : Rp 350.000\n• 5.350 VP : Rp 500.000\n\n⚡ Proses: Riot ID #Tagline\n🛡️ Langsung masuk in-game store.',
          color: '#EF4444',
          formatOrder: '• Riot ID #Tagline:\n• Jumlah VP:\n• Metode Bayar:'
        }
      ],
      subs: isEn ? [
        {
          id: 'nitro',
          badge: 'DISCORD',
          title: '🚀 Discord Nitro Boost & Basic Promo',
          desc: '• Nitro Basic 1 Month : $2.49\n• Nitro Boost 1 Month : $4.99\n• Nitro Boost 1 Year : $44.99\n• Server Boost x2 (Level 1) : $2.20 / mo\n\n🛡️ 100% Legit via Gift Link / Official Login\n✨ Full Active-Period Replacement Warranty.',
          color: '#5865F2',
          formatOrder: '• Nitro Tier:\n• Duration:\n• Account Link/Email:'
        },
        {
          id: 'spotify',
          badge: 'APPS',
          title: '🎬 Spotify & Netflix Premium Official',
          desc: '• Spotify Individual 1 Month : $1.99\n• Spotify Individual 3 Months : $4.99\n• Netflix UHD 4K (Shared 1 Profile) : $3.49 / mo\n• Netflix UHD 4K (Private Account) : $11.99 / mo\n\n🛡️ Anti-Hold Guarantee, Full Replace Warranty.',
          color: '#10B981',
          formatOrder: '• Service (Spotify/Netflix):\n• Duration:\n• Account Email:'
        },
        {
          id: 'canva',
          badge: 'TOOLS',
          title: '🎨 YouTube Premium & Canva Pro Lifetime',
          desc: '• YouTube Premium No-Ads 1 Month : $1.49\n• YouTube Premium No-Ads 3 Months : $3.99\n• Canva Pro Lifetime Warranty : $1.99 (Permanent)\n\n⚡ 2-minute activation directly on your personal email.',
          color: '#F59E0B',
          formatOrder: '• Service:\n• Google Email:'
        }
      ] : [
        {
          id: 'nitro',
          badge: 'DISCORD',
          title: '🚀 Discord Nitro Boost & Basic Promo',
          desc: '• Nitro Basic 1 Bulan : Rp 25.000\n• Nitro Boost 1 Bulan : Rp 45.000\n• Nitro Boost 1 Tahun : Rp 420.000\n• Server Boost x2 (Level 1) : Rp 20.000 / bln\n\n🛡️ Legal 100% via Gift Link / Login Resmi\n✨ Full Garansi Masa Aktif.',
          color: '#5865F2',
          formatOrder: '• Tipe Nitro:\n• Durasi:\n• Link Akun/Email:'
        },
        {
          id: 'spotify',
          badge: 'APPS',
          title: '🎬 Spotify & Netflix Premium Resmi',
          desc: '• Spotify Individual 1 Bulan : Rp 18.000\n• Spotify Individual 3 Bulan : Rp 45.000\n• Netflix UHD 4K (Sharing 1 Profile) : Rp 32.000 / bln\n• Netflix UHD 4K (Private 1 Akun) : Rp 140.000 / bln\n\n🛡️ Anti On-Hold, Full Garansi Replace.',
          color: '#10B981',
          formatOrder: '• Layanan (Spotify/Netflix):\n• Durasi:\n• Email Akun:'
        },
        {
          id: 'canva',
          badge: 'TOOLS',
          title: '🎨 YouTube Premium & Canva Pro Lifetime',
          desc: '• YouTube Premium No-Ads 1 Bulan : Rp 15.000\n• YouTube Premium No-Ads 3 Bulan : Rp 40.000\n• Canva Pro Lifetime Garansi : Rp 15.000 (Permanen)\n\n⚡ Proses 2 menit langsung aktif di email pembeli.',
          color: '#F59E0B',
          formatOrder: '• Layanan:\n• Email Google:'
        }
      ],
      jasa: isEn ? [
        {
          id: 'joki',
          badge: 'ESPORTS',
          title: '🏆 Fast & Reliable Rank Boosting Service',
          desc: '• MLBB Epic to Legend : $0.40 / star\n• MLBB Legend to Mythic : $0.60 / star\n• Valorant Iron to Silver : $2.00 / tier\n• Valorant Gold to Plat : $3.50 / tier\n\n🛡️ Account privacy guaranteed, Pro Players, No Cheats.',
          color: '#8B5CF6',
          formatOrder: '• Game:\n• Current Rank -> Desired Rank:\n• Requested Hero/Agent:'
        },
        {
          id: 'bot',
          badge: 'DEVELOPER',
          title: '🤖 Custom Discord Bot & Full Server Setup',
          desc: '• Full Server Architecture (Roles + Perms + Bots) : $4.99\n• Custom Store Bot / Ticketing / Automation : $9.99 - $29.99\n• Server Banner Design & Animated Icon : $2.99\n\n⚡ Full source code provided + Free consultation.',
          color: '#EC4899',
          formatOrder: '• Service Type (Bot/Server/Design):\n• Feature Details:\n• Target Completion Date:'
        }
      ] : [
        {
          id: 'joki',
          badge: 'ESPORT',
          title: '🏆 Jasa Joki Rank Cepat & Amanah',
          desc: '• MLBB Epic ke Legend : Rp 5.000 / bintang\n• MLBB Legend ke Mythic : Rp 7.000 / bintang\n• Valorant Iron ke Silver : Rp 25.000 / tier\n• Valorant Gold ke Plat : Rp 40.000 / tier\n\n🛡️ Privasi akun aman, Pro Player, No Cheat.',
          color: '#8B5CF6',
          formatOrder: '• Game:\n• Rank Awal -> Rank Tujuan:\n• Request Hero/Agent:'
        },
        {
          id: 'bot',
          badge: 'DEVELOPER',
          title: '🤖 Jasa Bot Discord & Setup Server Komplit',
          desc: '• Setup Server Lengkap (Role + Perms + Bot) : Rp 50.000\n• Custom Bot Toko / Ticket / Otomasi : Rp 100.000 - Rp 300.000\n• Desain Banner Server & Icon Animasi : Rp 35.000\n\n⚡ Source code diberikan lengkap + free konsultasi.',
          color: '#EC4899',
          formatOrder: '• Jenis Jasa (Bot/Server/Desain):\n• Rincian Fitur:\n• Target Selesai:'
        }
      ],
      format: isEn ? [
        {
          id: 'order_form',
          badge: 'ORDER',
          title: '💳 Official Order & Payment Template',
          desc: 'Please fill out this form to place an order:\n\n• **Customer Name** :\n• **Product / Amount** :\n• **Target ID / Email** :\n• **Payment Method** : PayPal / Crypto / Card\n\n📌 **Official Payment Channels**:\n• PayPal : [Your PayPal Link/Email]\n• Crypto : [Your Wallet Address]\n• Bank / Card : [Your Details]\n\n*Send transfer proof to ticket for immediate processing.*',
          color: '#10B981',
          formatOrder: 'Customer Name:\nProduct:\nTarget ID/Email:\nPayment Method:'
        },
        {
          id: 'tos',
          badge: 'RULES',
          title: '📜 Terms of Service & Warranty (TOS)',
          desc: '1. Transactions are only valid when sent to official accounts listed.\n2. Proof of transfer showing date and time is mandatory.\n3. Replacement warranty active for duration of order. Issues replaced within 24 hours.\n4. Do not alter credentials on shared accounts.\n5. No refunds after orders are processed.',
          color: '#F59E0B',
          formatOrder: ''
        },
        {
          id: 'vouch',
          badge: 'VOUCH',
          title: '⭐ Customer Feedback & Review Format',
          desc: 'Thank you for your business!\nPlease leave a quick review in this channel using this format:\n\n• **Product** : [Product Name]\n• **Review** : Super fast delivery & responsive staff!\n• **Rating** : ⭐⭐⭐⭐⭐ (5/5)\n\n*Your feedback helps our community thrive.*',
          color: '#38BDF8',
          formatOrder: ''
        }
      ] : [
        {
          id: 'order_form',
          badge: 'ORDER',
          title: '💳 Format Order & Pembayaran Resmi',
          desc: 'Silakan isi format order berikut untuk memesan:\n\n• **Nama Pembeli** :\n• **Produk / Nominal** :\n• **Target ID / Email** :\n• **Metode Bayar** : QRIS / BCA / Dana / GoPay / OVO\n\n📌 **Daftar Rekening Resmi Toko**:\n• QRIS : Scan di atas (Semua E-Wallet & M-Banking)\n• Dana / GoPay / OVO : [Nomor Kamu]\n• Rekening Bank : [Nomor Rekening Kamu] a.n [Nama Kamu]\n\n*Kirim bukti transfer ke tiket order untuk diproses segera.*',
          color: '#10B981',
          formatOrder: 'Nama Pembeli:\nProduk:\nID/Email:\nMetode Bayar:'
        },
        {
          id: 'tos',
          badge: 'RULES',
          title: '📜 Syarat & Ketentuan Garansi Toko (TOS)',
          desc: '1. Transaksi hanya sah jika transfer ke rekening resmi toko.\n2. Wajib menyertakan bukti transfer jelas (terlihat tanggal & jam).\n3. Garansi berlaku selama masa aktif. Jika ada kendala, diganti akun baru (Replace) dalam 1x24 jam.\n4. Dilarang mengubah data akun sharing.\n5. Tidak menerima refund dana setelah pesanan diproses.',
          color: '#F59E0B',
          formatOrder: ''
        },
        {
          id: 'vouch',
          badge: 'TESTIMONI',
          title: '⭐ Format Testimoni & Vouch Pembeli',
          desc: 'Terima kasih telah berbelanja di toko kami!\nMohon berikan ulasan singkat kamu di channel ini dengan format:\n\n• **Produk** : [Nama Produk]\n• **Ulasan** : Pelayanan ramah, proses kilat!\n• **Rating** : ⭐⭐⭐⭐⭐ (5/5)\n\n*Review kamu sangat berharga bagi kami.*',
          color: '#38BDF8',
          formatOrder: ''
        }
      ]
    };

    const currentItems = STORE_ITEMS[activeStoreCategory] || STORE_ITEMS.game;

    for (const item of currentItems) {
      const card = document.createElement('div');
      card.className = 'daq-card';
      card.style.cssText = 'background:#121319; border:1px solid #20222D; border-radius:9px; padding:11px 13px;';
      card.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
          <div style="font-size:12.5px; font-weight:700; color:#F4F4F5;">${item.title}</div>
          <span style="font-size:9px; font-weight:700; color:${item.color}; background:rgba(255,255,255,0.06); padding:2px 6px; border-radius:4px; border:1px solid ${item.color}40;">${item.badge}</span>
        </div>
        <div style="font-size:11px; color:#A1A1AA; line-height:1.45; white-space:pre-line; margin-bottom:9px; background:#0F1015; padding:8px 10px; border-radius:7px; border:1px solid #1C1E26;">${item.desc}</div>
        <div style="display:flex; gap:6px;">
          <button class="daq-btn-primary daq-send-store-btn" style="flex:1; padding:6px 10px; font-size:11.5px;">
            ${ICONS.send} <span>${isEn ? 'Send Embed to Channel' : 'Kirim Embed ke Channel'}</span>
          </button>
          <button class="daq-btn-secondary daq-copy-store-btn" style="padding:6px 10px; font-size:11.5px;">
            <span>${isEn ? 'Copy Format Text' : 'Salin Teks Format'}</span>
          </button>
        </div>
      `;

      card.querySelector('.daq-send-store-btn')?.addEventListener('click', (e) => {
        const btn = e.currentTarget;
        btn.disabled = true;
        btn.textContent = isEn ? 'Sending...' : 'Mengirim...';
        sendToToolkit('SEND_EMBED', {
          title: item.title,
          description: item.desc,
          color: item.color,
          footer: isEn ? 'Official Store • MONO Toolkit Verified' : 'Official Store • MONO Toolkit Verified'
        });
        setTimeout(() => {
          btn.disabled = false;
          btn.innerHTML = `${ICONS.send} <span>${isEn ? 'Sent!' : 'Terkirim!'}</span>`;
          setTimeout(() => {
            btn.innerHTML = `${ICONS.send} <span>${isEn ? 'Send Embed to Channel' : 'Kirim Embed ke Channel'}</span>`;
          }, 2000);
        }, 800);
      });

      card.querySelector('.daq-copy-store-btn')?.addEventListener('click', (e) => {
        const textToCopy = `**${item.title}**\n\n${item.desc}`;
        navigator.clipboard.writeText(textToCopy).catch(() => {});
        const btn = e.currentTarget;
        btn.textContent = isEn ? 'Copied!' : 'Tersalin!';
        setTimeout(() => { btn.textContent = isEn ? 'Copy Format Text' : 'Salin Teks Format'; }, 1500);
      });

      wrap.appendChild(card);
    }

    container.appendChild(wrap);
  }

  // ============================================================================
  // TAB 5: STORE & SERVER (PRESET TOKO BEJIBUN + AUTO SETUP + WEBHOOK STUDIO)
  // ============================================================================
  function renderServerAndStudioTab(container) {
    const isEn = currentLang === 'en';
    const subNav = document.createElement('div');
    subNav.style.cssText = 'display:flex; gap:5px; margin-bottom:8px;';
    subNav.innerHTML = `
      <button class="daq-subpill ${activeServerSubTab === 'store' ? 'active' : ''}" data-sub="store">${isEn ? 'Store Presets' : 'Preset Toko Bejibun'}</button>
      <button class="daq-subpill ${activeServerSubTab === 'architect' ? 'active' : ''}" data-sub="architect">${isEn ? 'Auto Server Setup' : 'Auto Setup Server'}</button>
      <button class="daq-subpill ${activeServerSubTab === 'embed' ? 'active' : ''}" data-sub="embed">${isEn ? 'Webhook Embed' : 'Webhook Embed'}</button>
    `;
    container.appendChild(subNav);

    subNav.querySelectorAll('.daq-subpill').forEach(btn => {
      btn.addEventListener('click', () => {
        activeServerSubTab = btn.dataset.sub;
        renderActiveTabContent();
      });
    });

    if (activeServerSubTab === 'embed') {
      renderEmbedStudioSubView(container);
    } else if (activeServerSubTab === 'architect') {
      renderServerArchitectSubView(container);
    } else {
      renderStorePresetsSubView(container);
    }
  }

  function renderServerArchitectSubView(container) {
    const isEn = currentLang === 'en';
    const wrap = document.createElement('div');
    wrap.className = 'daq-scroll';
    wrap.style.cssText = 'flex:1; overflow-y:auto; padding-right:2px;';

    const serverCard = document.createElement('div');
    serverCard.className = 'daq-card';
    serverCard.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:3px;">
        <span style="font-size:10px; color:#71717A; font-weight:600;">${isEn ? 'ACTIVE TARGET SERVER' : 'TARGET SERVER AKTIF'}</span>
        <button id="daq-refresh-guild" class="daq-btn-secondary" style="padding:2px 6px; font-size:9.5px;">${isEn ? 'Refresh' : 'Refresh'}</button>
      </div>
      <div id="daq-architect-guild-label" style="font-size:12px; font-weight:600; color:#F4F4F5;">${activeChannelInfo.guildName || (isEn ? 'Open a Discord server first' : 'Buka Server Discord dulu')}</div>
    `;
    wrap.appendChild(serverCard);

    serverCard.querySelector('#daq-refresh-guild')?.addEventListener('click', () => {
      sendToToolkit('GET_CHANNEL_INFO');
    });

    // Template Selection
    const tplCard = document.createElement('div');
    tplCard.className = 'daq-card';
    const templates = [
      {
        id: 'store',
        title: 'Store / Marketplace',
        desc: isEn ? 'Store Info, Catalog, Pricelist, Order Tickets, Vouches, Anti-Scam' : 'Info Toko, Katalog, Pricelist, Tiket Order, Vouch, Anti-Scam'
      },
      {
        id: 'gaming',
        title: isEn ? 'Gaming & Esports' : 'Gaming & Esport',
        desc: isEn ? 'Announcements, Lounge, LFG Team Finder, Duo/Squad Voice, Staff' : 'Pengumuman, Lounge, Cari Mabar, Duo/Squad Voice, Staff'
      },
      {
        id: 'creator',
        title: 'Content Creator',
        desc: isEn ? 'Live & Video Alerts, Fan-Art, Memes, On-Stream Voice' : 'Notif Live/Upload, Fan-Art, Memes, On-Stream Voice'
      },
      {
        id: 'tech',
        title: 'Tech & Study Hub',
        desc: isEn ? 'Resources, Coding Help, Showcase, Pair Programming' : 'Resources, Coding Help, Showcase, Pair Programming'
      }
    ];

    tplCard.innerHTML = `
      <div style="font-size:10px; color:#71717A; font-weight:600; margin-bottom:6px;">${isEn ? '1. SELECT SERVER BLUEPRINT' : '1. PILIH BLUEPRINT SERVER'}</div>
      <div id="daq-tpl-grid" style="display:grid; grid-template-columns:1fr 1fr; gap:5px; margin-bottom:8px;">
        ${templates.map(t => `
          <div data-tpl="${t.id}" style="padding:6px 8px; border-radius:7px; cursor:pointer; border:1px solid ${architectTemplate === t.id ? '#5865F2' : '#23242C'}; background:${architectTemplate === t.id ? 'rgba(88, 101, 242, 0.14)' : '#16171C'};">
            <div style="font-size:11px; font-weight:600; color:#F4F4F5; margin-bottom:2px;">${t.title}</div>
            <div style="font-size:9.5px; color:#71717A; line-height:1.25;">${t.desc}</div>
          </div>
        `).join('')}
      </div>
      <div style="font-size:10px; color:#71717A; font-weight:600; margin-bottom:5px;">${isEn ? '2. CHANNEL LAYOUT STYLE' : '2. GAYA TATA LETAK NAMA CHANNEL'}</div>
      <div id="daq-style-grid" style="display:grid; grid-template-columns:repeat(3, 1fr); gap:5px; margin-bottom:8px;">
        <button data-style="minimal" class="daq-btn-secondary" style="border-color:${architectStyle === 'minimal' ? '#5865F2' : '#27272A'}; color:${architectStyle === 'minimal' ? '#FFF' : '#A1A1AA'};">📢・minimal</button>
        <button data-style="bracket" class="daq-btn-secondary" style="border-color:${architectStyle === 'bracket' ? '#5865F2' : '#27272A'}; color:${architectStyle === 'bracket' ? '#FFF' : '#A1A1AA'};">『📢』bracket</button>
        <button data-style="box" class="daq-btn-secondary" style="border-color:${architectStyle === 'box' ? '#5865F2' : '#27272A'}; color:${architectStyle === 'box' ? '#FFF' : '#A1A1AA'};">│「📢」box</button>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:2px;">
        <span style="font-size:10.5px; color:#D4D4D8;">${isEn ? 'Auto Role Hierarchy & Permission Lockdown' : 'Hierarki Role & Kunci Permission Otomatis'}</span>
        <div id="daq-arch-roles" class="daq-switch ${architectCreateRoles ? 'on' : ''}"></div>
      </div>
      <div style="font-size:9.5px; color:#71717A; line-height:1.3; margin-bottom:6px;">
        ${isEn ? '🔒 Locks base @everyone & Member (blocks Create Event & Mention Everyone). Only Owner & Staff can create events.' : '🔒 Mengunci base @everyone & Member (blokir Create Event & Mention Everyone). Hak buat event hanya untuk Owner & Staff.'}
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span style="font-size:10.5px; color:#D4D4D8;">${isEn ? 'Post Starter Channel Guides (Rules / Order Form / TOS)' : 'Isi Pesan Panduan Awal (Rules / Format Order / TOS)'}</span>
        <div id="daq-arch-msgs" class="daq-switch ${architectStarterMsgs ? 'on' : ''}"></div>
      </div>
    `;
    wrap.appendChild(tplCard);

    tplCard.querySelectorAll('#daq-tpl-grid > div').forEach(el => {
      el.addEventListener('click', () => {
        architectTemplate = el.dataset.tpl;
        renderActiveTabContent();
      });
    });

    tplCard.querySelectorAll('#daq-style-grid > button').forEach(btn => {
      btn.addEventListener('click', () => {
        architectStyle = btn.dataset.style;
        renderActiveTabContent();
      });
    });

    tplCard.querySelector('#daq-arch-roles')?.addEventListener('click', () => {
      architectCreateRoles = !architectCreateRoles;
      renderActiveTabContent();
    });

    tplCard.querySelector('#daq-arch-msgs')?.addEventListener('click', () => {
      architectStarterMsgs = !architectStarterMsgs;
      renderActiveTabContent();
    });

    // Progress & Action Box
    const actCard = document.createElement('div');
    actCard.className = 'daq-card';
    const pct = architectState.total > 0 ? Math.min(100, Math.floor((architectState.progress / architectState.total) * 100)) : 0;
    actCard.innerHTML = `
      <div id="daq-architect-status-text" style="font-size:10.5px; color:#A1A1AA; margin-bottom:6px;">${architectState.text || (isEn ? 'Ready to configure server...' : 'Siap merancang server...')}</div>
      <div style="width:100%; height:5px; background:#1C1D24; border-radius:999px; overflow:hidden; margin-bottom:8px;">
        <div id="daq-architect-bar" style="height:100%; width:${pct}%; background:#5865F2; transition:width 0.25s ease;"></div>
      </div>
      <div style="display:flex; gap:6px;">
        <button id="daq-start-architect" class="daq-btn-primary" style="flex:1; ${architectState.running ? 'opacity:0.5; pointer-events:none;' : ''}">${isEn ? 'Build Server Now (1-Click)' : 'Build Server Sekarang (1-Click)'}</button>
        <button id="daq-stop-architect" class="daq-btn-danger" style="${architectState.running ? '' : 'display:none;'}">${isEn ? 'Stop' : 'Hentikan'}</button>
      </div>
    `;
    wrap.appendChild(actCard);

    actCard.querySelector('#daq-start-architect')?.addEventListener('click', () => {
      sendToToolkit('START_ARCHITECT', {
        template: architectTemplate,
        style: architectStyle,
        createRoles: architectCreateRoles,
        sendStarterMessages: architectStarterMsgs
      });
    });

    actCard.querySelector('#daq-stop-architect')?.addEventListener('click', () => {
      sendToToolkit('STOP_ARCHITECT');
    });

    // Quick Permission Lock Card for Existing Servers
    const lockCard = document.createElement('div');
    lockCard.className = 'daq-card';
    lockCard.style.marginTop = '6px';
    lockCard.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
        <span style="font-size:10px; font-weight:600; color:#F4F4F5;">🔒 INSTANT PERMISSION LOCK</span>
        <span style="font-size:8.5px; padding:1px 5px; border-radius:4px; background:rgba(16, 185, 129, 0.15); color:#10B981; font-weight:600;">ANTI EVENT LEAK</span>
      </div>
      <div style="font-size:9.5px; color:#71717A; line-height:1.35; margin-bottom:7px;">
        ${isEn ? 'Instantly locks base @everyone permissions in current server without modifying channels. Revokes "Create Server Events" & "Mention @everyone" from regular members.' : 'Kunci instan base permission @everyone di server saat ini tanpa merombak channel. Menghapus hak izin "Buat Event Server" & "Mention @everyone" dari member biasa.'}
      </div>
      <button id="daq-quick-lock-perms" class="daq-btn-secondary" style="width:100%; font-size:10px; padding:6px; border-color:rgba(56, 189, 248, 0.4); color:#38BDF8;">
        ${isEn ? '🔒 Lock @everyone & Server Event Permissions Now' : '🔒 Kunci Izin @everyone & Event Server Sekarang'}
      </button>
    `;
    wrap.appendChild(lockCard);

    lockCard.querySelector('#daq-quick-lock-perms')?.addEventListener('click', () => {
      const btn = lockCard.querySelector('#daq-quick-lock-perms');
      if (btn) {
        btn.textContent = isEn ? 'Locking base permissions...' : 'Mengunci base permission...';
        btn.style.opacity = '0.6';
        btn.disabled = true;
      }
      sendToToolkit('LOCK_SERVER_PERMISSIONS');
    });

    container.appendChild(wrap);
  }

  function renderEmbedStudioSubView(container) {
    const isEn = currentLang === 'en';
    const wrap = document.createElement('div');
    wrap.className = 'daq-scroll';
    wrap.style.cssText = 'flex:1; overflow-y:auto; padding-right:2px;';

    // Quick Presets Row
    const presetRow = document.createElement('div');
    presetRow.style.cssText = 'display:grid; grid-template-columns:repeat(3, 1fr); gap:5px; margin-bottom:6px;';
    presetRow.innerHTML = `
      <button data-preset="store" class="daq-btn-secondary" style="font-size:10px; padding:5px 4px; white-space:nowrap;">${isEn ? 'Preset Store' : 'Preset Store'}</button>
      <button data-preset="rules" class="daq-btn-secondary" style="font-size:10px; padding:5px 4px; white-space:nowrap;">${isEn ? 'Preset Rules' : 'Preset Rules'}</button>
      <button data-preset="announce" class="daq-btn-secondary" style="font-size:10px; padding:5px 4px; white-space:nowrap;">${isEn ? 'Preset Info' : 'Preset Info'}</button>
    `;
    wrap.appendChild(presetRow);

    presetRow.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = btn.dataset.preset;
        if (p === 'store') {
          embedForm.title = isEn ? 'OFFICIAL STORE ORDER & PAYMENT TEMPLATE' : 'FORMAT PEMESANAN & PEMBAYARAN RESMI';
          embedForm.description = isEn
            ? 'Please open an order ticket and provide the following:\n\n• **Product Name** :\n• **Quantity / Amount** :\n• **Payment Method** : PayPal / Crypto / Card / Transfer\n\n*Warranty activates immediately upon verification by Official Seller.*'
            : 'Silakan buka tiket pesanan dan isi format berikut:\n\n• **Nama Produk** :\n• **Jumlah** :\n• **Metode Bayar** : QRIS / BCA / Dana / GoPay\n\n*Garansi aktif otomatis setelah transaksi diverifikasi oleh Official Seller.*';
          embedForm.color = '#10B981';
        } else if (p === 'rules') {
          embedForm.title = isEn ? 'OFFICIAL SERVER RULES' : 'PERATURAN RESMI SERVER';
          embedForm.description = isEn
            ? '1. Respect all members; toxic behavior and hate speech will not be tolerated.\n2. No phishing links, scams, or unauthorized self-promotion.\n3. Keep discussions relevant to each channel category.'
            : '1. Saling menghormati antar member dan dilarang SARA/toxic berlebihan.\n2. Dilarang mengirim link phishing, scam, atau promosi tanpa izin.\n3. Gunakan setiap channel sesuai kategori yang sudah ditentukan.';
          embedForm.color = '#5865F2';
        } else {
          embedForm.title = isEn ? 'IMPORTANT ANNOUNCEMENT' : 'PENGUMUMAN PENTING';
          embedForm.description = isEn
            ? 'Hello everyone! Here are the latest updates to our server. Make sure to keep an eye on this channel for future announcements.'
            : 'Halo semuanya! Berikut adalah pembaruan terbaru di server kita. Pastikan selalu memantau channel ini untuk informasi selanjutnya.';
          embedForm.color = '#F59E0B';
        }
        renderActiveTabContent();
      });
    });

    const formCard = document.createElement('div');
    formCard.className = 'daq-card';
    formCard.innerHTML = `
      <div style="display:flex; gap:5px; margin-bottom:6px;">
        <input id="daq-emb-webhook" class="daq-input" type="text" placeholder="${isEn ? 'Webhook URL (Leave empty = Auto in active channel)' : 'URL Webhook (Kosongkan = Otomatis di channel aktif)'}" value="${embedForm.webhookUrl}" style="flex:1;" />
        <button id="daq-emb-autowh" class="daq-btn-secondary" title="${isEn ? 'Auto create/retrieve Webhook from active channel' : 'Buat/Ambil Webhook otomatis dari channel yang sedang dibuka'}">Auto</button>
      </div>
      <div style="display:grid; grid-template-columns:1fr 90px; gap:5px; margin-bottom:6px;">
        <input id="daq-emb-botname" class="daq-input" type="text" placeholder="${isEn ? 'Sender Bot Name' : 'Nama Bot Pengirim'}" value="${embedForm.botName}" />
        <input id="daq-emb-color" class="daq-input" type="text" placeholder="#5865F2" value="${embedForm.color}" />
      </div>
      <input id="daq-emb-title" class="daq-input" type="text" placeholder="${isEn ? 'Embed Title...' : 'Judul Embed (Title)...'}" value="${embedForm.title}" style="margin-bottom:6px;" />
      <textarea id="daq-emb-desc" class="daq-input daq-scroll" rows="3" placeholder="${isEn ? 'Embed Description (Supports **bold**, lists, markdown)...' : 'Isi Deskripsi Embed (Mendukung **bold**, list, markdown)...'}" style="resize:none; height:64px; line-height:1.35; margin-bottom:6px; font-family:inherit;">${embedForm.description}</textarea>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:5px; margin-bottom:7px;">
        <input id="daq-emb-img" class="daq-input" type="text" placeholder="${isEn ? 'Banner/Image URL (Optional)' : 'URL Banner/Gambar (Opsional)'}" value="${embedForm.imageUrl}" />
        <input id="daq-emb-footer" class="daq-input" type="text" placeholder="${isEn ? 'Footer Text' : 'Teks Footer'}" value="${embedForm.footer}" />
      </div>
      <div id="daq-emb-status" style="font-size:10px; color:#A1A1AA; margin-bottom:7px;">${embedForm.statusText}</div>
      <button id="daq-emb-send" class="daq-btn-primary" style="width:100%;">${isEn ? 'Send Embed to Channel' : 'Kirim Embed ke Channel'}</button>
    `;
    wrap.appendChild(formCard);

    formCard.querySelector('#daq-emb-webhook')?.addEventListener('input', e => { embedForm.webhookUrl = e.target.value; });
    formCard.querySelector('#daq-emb-botname')?.addEventListener('input', e => { embedForm.botName = e.target.value; });
    formCard.querySelector('#daq-emb-color')?.addEventListener('input', e => { embedForm.color = e.target.value; });
    formCard.querySelector('#daq-emb-title')?.addEventListener('input', e => { embedForm.title = e.target.value; });
    formCard.querySelector('#daq-emb-desc')?.addEventListener('input', e => { embedForm.description = e.target.value; });
    formCard.querySelector('#daq-emb-img')?.addEventListener('input', e => { embedForm.imageUrl = e.target.value; });
    formCard.querySelector('#daq-emb-footer')?.addEventListener('input', e => { embedForm.footer = e.target.value; });

    formCard.querySelector('#daq-emb-autowh')?.addEventListener('click', () => {
      const st = document.getElementById('daq-emb-status');
      if (st) st.textContent = isEn ? 'Configuring automatic Webhook in active channel...' : 'Menyiapkan Webhook otomatis di channel aktif...';
      sendToToolkit('AUTO_WEBHOOK');
    });

    formCard.querySelector('#daq-emb-send')?.addEventListener('click', () => {
      const st = document.getElementById('daq-emb-status');
      if (st) st.textContent = isEn ? 'Sending Embed message...' : 'Mengirim pesan Embed...';
      sendToToolkit('SEND_EMBED', embedForm);
    });

    container.appendChild(wrap);
  }

  // ============================================================================
  // TAB 6: STEALTH & PRIVACY MODE
  // ============================================================================
  function renderStealthTab(container) {
    const isEn = currentLang === 'en';
    const list = document.createElement('div');
    list.className = 'daq-scroll';
    list.style.cssText = 'flex:1; overflow-y:auto; padding-right:2px;';

    const items = [
      {
        key: 'silentTyping',
        title: 'Silent Typing Mode',
        desc: isEn ? 'Hide the "typing..." indicator when writing messages in DMs or servers.' : 'Sembunyikan indikator "sedang mengetik..." saat kamu menulis pesan di DM atau server.'
      },
      {
        key: 'ghostPingAlert',
        title: isEn ? 'Instant Ghost Ping Alert' : 'Notifikasi Instan Ghost Ping',
        desc: isEn ? 'Show alert notification whenever someone mentions you and immediately deletes or edits their message.' : 'Tampilkan popup peringatan saat seseorang me-mention kamu lalu menghapus/mengedit pesannya.'
      },
      {
        key: 'keepDeletedInDom',
        title: isEn ? 'Keep Deleted Messages on Screen' : 'Tahan Pesan Dihapus di Layar Chat',
        desc: isEn ? 'Highlight deleted messages visually on screen without removing them from your view.' : 'Tandai pesan yang dihapus di layar tanpa menghilangkannya dari ruang chat.'
      },
      {
        key: 'safeLinkShield',
        title: isEn ? 'Malicious Link & Phishing Shield' : 'Perisai Link Berbahaya & Phishing',
        desc: isEn ? 'Automatic detection and early warning for suspicious tracking links and phishing traps in chat.' : 'Deteksi otomatis dan peringatan dini tautan berbahaya dan jebakan phishing di chat.'
      },
      {
        key: 'blockScience',
        title: isEn ? 'Block Discord Telemetry & Analytics' : 'Blokir Telemetry & Pelacakan Discord',
        desc: isEn ? 'Prevent background telemetry logs (/science & /track) from being sent to Discord servers.' : 'Hentikan pengiriman log aktivitas (/science & /track) ke server analitik Discord.'
      },
      {
        key: 'cloakActivity',
        title: isEn ? 'Presence Cloak (Hide Game Activity)' : 'Sembunyikan Aktivitas Game (Presence Cloak)',
        desc: isEn ? 'Clear active running game and rich presence status from your Discord profile.' : 'Bersihkan status game yang sedang berjalan dari profil kamu.'
      }
    ];

    for (const item of items) {
      const card = document.createElement('div');
      card.className = 'daq-card';
      card.style.cssText = 'display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:6px;';
      const isOn = Boolean(toolkitSettings[item.key]);
      card.innerHTML = `
        <div style="flex:1;">
          <div style="font-size:12.5px; font-weight:600; color:#F4F4F5; margin-bottom:3px;">${item.title}</div>
          <div style="font-size:11px; color:#8E8EA0; line-height:1.4;">${item.desc}</div>
        </div>
        <div class="daq-switch ${isOn ? 'on' : ''}" data-key="${item.key}"></div>
      `;
      card.querySelector('.daq-switch')?.addEventListener('click', () => {
        toolkitSettings[item.key] = !toolkitSettings[item.key];
        sendToToolkit('UPDATE_SETTING', { [item.key]: toolkitSettings[item.key] });
        renderActiveTabContent();
      });
      list.appendChild(card);
    }

    // Interactive Link Unshortener & Threat Inspector
    const inspectorCard = document.createElement('div');
    inspectorCard.className = 'daq-card';
    inspectorCard.style.cssText = 'margin-top:10px; padding:10px; border:1px solid #27272A;';
    inspectorCard.innerHTML = `
      <div style="font-size:11.5px; font-weight:700; color:#F4F4F5; margin-bottom:2px; display:flex; align-items:center; gap:6px;">
        <span>Link Unshortener & Threat Inspector</span>
      </div>
      <div style="font-size:10px; color:#71717A; margin-bottom:8px; line-height:1.3;">
        ${isEn ? 'Inspect suspicious URLs or unshorten shortened links (bit.ly, t.co, tinyurl) safely without exposing your IP address.' : 'Periksa tautan mencurigakan atau buka (unshorten) link pendek (bit.ly, t.co, tinyurl) secara aman tanpa mengekspos IP Anda.'}
      </div>
      <div style="display:flex; gap:6px; margin-bottom:8px;">
        <input id="daq-shield-url-input" type="text" class="daq-input" placeholder="${isEn ? 'Paste URL (e.g. bit.ly/xxx or grabify.link/...)' : 'Tempel URL (contoh: bit.ly/xxx atau grabify.link/...)'}" style="flex:1; font-size:11px;" value="${urlInspectionResult?.originalUrl || ''}">
        <button id="daq-shield-check-btn" class="daq-btn-primary" style="padding:5px 11px; font-size:10.5px; flex-shrink:0;">${isInspectingUrl ? (isEn ? 'Checking...' : 'Memeriksa...') : (isEn ? 'Check' : 'Periksa')}</button>
      </div>
      <div id="daq-shield-result-area"></div>
    `;

    const resultArea = inspectorCard.querySelector('#daq-shield-result-area');
    if (isInspectingUrl) {
      resultArea.innerHTML = `<div style="font-size:10.5px; color:#F59E0B; padding:6px 0;">${isEn ? 'Analyzing domain and tracing link redirects...' : 'Menganalisis domain dan mengikuti redirect tautan...'}</div>`;
    } else if (urlInspectionResult && urlInspectionResult.analysis) {
      const an = urlInspectionResult.analysis;
      const isDanger = an.risk === 'HIGH';
      const isWarn = an.risk === 'MEDIUM';
      const bg = isDanger ? 'rgba(239,68,68,0.12)' : (isWarn ? 'rgba(245,158,11,0.12)' : 'rgba(16,185,129,0.12)');
      const border = isDanger ? '#EF4444' : (isWarn ? '#F59E0B' : '#10B981');

      resultArea.innerHTML = `
        <div style="background:${bg}; border-left:3px solid ${border}; border-radius:6px; padding:7px 9px; margin-top:4px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:3px;">
            <span style="font-size:9.5px; font-weight:700; color:${an.color};">${an.label}</span>
            <span style="font-size:9px; color:#A1A1AA;">Status: ${an.status}</span>
          </div>
          ${urlInspectionResult.redirected ? `
            <div style="font-size:10px; color:#71717A; margin-bottom:2px;">${isEn ? 'Original Target (Unshortened):' : 'Tujuan Asli (Unshortened):'}</div>
            <div style="font-size:11px; font-weight:600; color:#F4F4F5; word-break:break-all; margin-bottom:4px;">${urlInspectionResult.resolvedUrl}</div>
          ` : ''}
          <div style="font-size:10.5px; color:#D4D4D8; line-height:1.3;">${an.detail || ''}</div>
        </div>
      `;
    }

    const checkBtn = inspectorCard.querySelector('#daq-shield-check-btn');
    const inputEl = inspectorCard.querySelector('#daq-shield-url-input');

    const triggerCheck = () => {
      const url = inputEl?.value.trim();
      if (!url) return;
      isInspectingUrl = true;
      renderActiveTabContent();
      sendToToolkit('INSPECT_URL', { url });
    };

    checkBtn?.addEventListener('click', triggerCheck);
    inputEl?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') triggerCheck();
    });

    list.appendChild(inspectorCard);

    // 1. Network Protocol & Rate-Limit Shield
    const safeguardCard = document.createElement('div');
    safeguardCard.className = 'daq-card';
    safeguardCard.style.cssText = 'margin-top:10px; padding:10px; border:1px solid #27272A;';
    safeguardCard.innerHTML = `
      <div style="font-size:11.5px; font-weight:700; color:#F4F4F5; margin-bottom:2px; display:flex; align-items:center; gap:6px;">
        <span>${isEn ? 'Network Protocol & Rate-Limit Shield' : 'Perisai Protokol Jaringan & Anti-Limit'}</span>
        <span style="font-size:9px; font-weight:700; color:#10B981; background:rgba(16,185,129,0.15); padding:1.5px 6px; border-radius:4px;">${isEn ? 'ACTIVE' : 'AKTIF'}</span>
      </div>
      <div style="font-size:10px; color:#71717A; margin-bottom:8px; line-height:1.3;">
        ${isEn ? 'Multi-tiered protection system preventing bot detection, excessive rate-limiting, and Discord telemetry profiling.' : 'Lapisan proteksi multi-tingkat untuk mencegah deteksi bot, rate limit berlebihan, dan analisis telemetri Discord.'}
      </div>
      <div style="display:flex; flex-direction:column; gap:5px; font-size:10px;">
        <div style="display:flex; justify-content:space-between; align-items:center; background:#121317; padding:5px 8px; border-radius:5px; border:1px solid #1E2028;">
          <span style="color:#D4D4D8;">Network Telemetry & Science Shield</span>
          <span style="color:#10B981; font-weight:600;">${isEn ? 'BLOCKED' : 'DIBLOKIR'}</span>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; background:#121317; padding:5px 8px; border-radius:5px; border:1px solid #1E2028;">
          <span style="color:#D4D4D8;">Humanized Jitter & Variable Timing</span>
          <span style="color:#10B981; font-weight:600;">${isEn ? 'ACTIVE (±35%)' : 'AKTIF (±35%)'}</span>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; background:#121317; padding:5px 8px; border-radius:5px; border:1px solid #1E2028;">
          <span style="color:#D4D4D8;">Smart Rate-Limit 429 Auto-Brake</span>
          <span style="color:#10B981; font-weight:600;">${isEn ? 'ACTIVE' : 'AKTIF'}</span>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; background:#121317; padding:5px 8px; border-radius:5px; border:1px solid #1E2028;">
          <span style="color:#D4D4D8;">Client Prototype & Variable Masking</span>
          <span style="color:#10B981; font-weight:600;">${isEn ? 'CLOAKED' : 'DISAMARKAN'}</span>
        </div>
      </div>
    `;
    list.appendChild(safeguardCard);

    // 2. Penanganan Update Otomatis Discord (Watchdog)
    const updateGuardCard = document.createElement('div');
    updateGuardCard.className = 'daq-card';
    updateGuardCard.style.cssText = 'margin-top:10px; padding:10px; border:1px solid #27272A;';
    updateGuardCard.innerHTML = `
      <div style="font-size:11.5px; font-weight:700; color:#F4F4F5; margin-bottom:2px; display:flex; align-items:center; gap:6px;">
        <span>${isEn ? 'Discord Auto-Update Watchdog' : 'Penanganan Update Otomatis Discord'}</span>
        <span style="font-size:9px; font-weight:700; color:#38BDF8; background:rgba(56,189,248,0.15); padding:1.5px 6px; border-radius:4px;">AUTO-WATCHDOG</span>
      </div>
      <div style="font-size:10px; color:#71717A; margin-bottom:8px; line-height:1.3;">
        ${isEn ? 'Discord directories are monitored continuously. Whenever Discord downloads version updates (app-*), MONO Toolkit hooks automatically reinject before Discord relaunches.' : 'Folder Discord dipantau otomatis. Saat Discord mengunduh pembaruan versi (app-*), hook MONO Toolkit akan otomatis disuntikkan ulang sebelum Discord dibuka kembali.'}
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center; background:#121317; padding:6px 8px; border-radius:5px; border:1px solid #1E2028;">
        <span style="font-size:10px; color:#A1A1AA;">${isEn ? 'Desktop Watchdog Status:' : 'Status Watchdog Desktop:'}</span>
        <span style="font-size:10px; font-weight:700; color:#10B981;">${isEn ? 'ACTIVE & RUNNING' : 'AKTIF & BERJALAN'}</span>
      </div>
    `;
    list.appendChild(updateGuardCard);

    // 2.1 Sistem Pembaruan Otomatis MONO Toolkit (OTA Engine)
    const otaCard = document.createElement('div');
    otaCard.className = 'daq-card';
    otaCard.style.cssText = 'margin-top:10px; padding:10px; border:1px solid #27272A;';
    const appVer = getAppVersion();
    const appBuild = getAppBuild();
    otaCard.innerHTML = `
      <div style="font-size:11.5px; font-weight:700; color:#F4F4F5; margin-bottom:2px; display:flex; align-items:center; justify-content:space-between;">
        <div style="display:flex; align-items:center; gap:6px;">
          <span>${isEn ? 'MONO Toolkit OTA Update Engine' : 'Sistem Pembaruan Otomatis (OTA Engine)'}</span>
        </div>
        <span style="font-size:9.5px; color:#A1A1AA; font-family:monospace;">Build ${appBuild}</span>
      </div>
      <div style="font-size:10px; color:#71717A; margin-bottom:8px; line-height:1.3;">
        ${isEn ? 'Silent Over-the-Air background updates. Minor bugfix patches are hot-injected without changing your version number. No reinstallation required.' : 'Pembaruan otomatis di latar belakang tanpa VPS. Patch bug fix disuntikkan langsung tanpa mengubah nomor versi. Tidak perlu install ulang.'}
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center; background:#121317; padding:6px 8px; border-radius:5px; border:1px solid #1E2028; margin-bottom:8px;">
        <span style="font-size:10px; color:#A1A1AA;">${isEn ? 'Current Version & Engine Status:' : 'Versi Aktif & Status Engine:'}</span>
        <span id="daq-ota-status-badge" style="font-size:10px; font-weight:700; color:#A1A1AA;">v${appVer} • ${isEn ? 'UNCHECKED' : 'BELUM DIPERIKSA'}</span>
      </div>
      <button id="daq-check-ota-btn" class="daq-btn-secondary" style="width:100%; padding:6px 8px; font-size:10.5px; display:flex; align-items:center; justify-content:center; gap:5px; color:#F4F4F5; background:#1E2028;">
        ${ICONS.refresh} ${isEn ? 'Check for Updates Now' : 'Periksa Pembaruan Sekarang'}
      </button>
    `;
    list.appendChild(otaCard);

    otaCard.querySelector('#daq-check-ota-btn')?.addEventListener('click', (e) => {
      const btn = e.currentTarget;
      const originalText = btn.innerHTML;
      btn.innerHTML = `${ICONS.refresh} ${isEn ? 'Checking server...' : 'Memeriksa server...'}`;
      btn.style.opacity = '0.6';
      btn.style.pointerEvents = 'none';

      sendToToolkit('CHECK_OTA_UPDATE', { force: true });

      setTimeout(() => {
        btn.innerHTML = originalText;
        btn.style.opacity = '1';
        btn.style.pointerEvents = 'auto';
      }, 3000);
    });

    // 3. Manajemen Memori & Pemadatan RAM
    const memoryCard = document.createElement('div');
    memoryCard.className = 'daq-card';
    memoryCard.style.cssText = 'margin-top:10px; padding:10px; border:1px solid #27272A;';
    const heapUsed = (typeof performance !== 'undefined' && performance.memory)
      ? `${Math.round(performance.memory.usedJSHeapSize / 1048576)} MB / ${Math.round(performance.memory.totalJSHeapSize / 1048576)} MB`
      : (isEn ? 'Unavailable' : 'Tidak tersedia');
    memoryCard.innerHTML = `
      <div style="font-size:11.5px; font-weight:700; color:#F4F4F5; margin-bottom:2px; display:flex; align-items:center; justify-content:space-between;">
        <span>${isEn ? 'Memory Management & RAM Compaction' : 'Manajemen Memori & Pemadatan RAM'}</span>
      </div>
      <div style="font-size:10px; color:#71717A; margin-bottom:8px; line-height:1.3;">
        ${isEn ? 'Clear the local message and emoji caches. Desktop can also request a memory cleanup.' : 'Kosongkan cache pesan dan emoji lokal. Versi desktop juga dapat meminta pembersihan memori.'}
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center; background:#121317; padding:6px 8px; border-radius:5px; border:1px solid #1E2028; margin-bottom:8px;">
        <span style="font-size:10px; color:#A1A1AA;">${isEn ? 'Current JS Heap Usage:' : 'Beban JS Heap Saat Ini:'}</span>
        <span id="daq-heap-status" style="font-size:10px; font-weight:700; color:#38BDF8; font-family:monospace;">${heapUsed}</span>
      </div>
      <button id="daq-clean-ram-btn" class="daq-btn-secondary" style="width:100%; padding:6px 8px; font-size:10.5px; display:flex; align-items:center; justify-content:center; gap:5px; color:#F4F4F5; background:#1E2028;">
        ${ICONS.refresh} ${isEn ? 'Compact & Clean RAM Now' : 'Padatkan & Bersihkan RAM Sekarang'}
      </button>
    `;
    list.appendChild(memoryCard);

    memoryCard.querySelector('#daq-clean-ram-btn')?.addEventListener('click', () => {
      sendToToolkit('CLEAN_RAM');
    });

    // 4. Pemeliharaan & Reset Bersih
    const maintCard = document.createElement('div');
    maintCard.className = 'daq-card';
    maintCard.style.cssText = 'margin-top:10px; padding:10px; border:1px solid #27272A; margin-bottom:8px;';
    maintCard.innerHTML = `
      <div style="font-size:11.5px; font-weight:700; color:#F4F4F5; margin-bottom:2px;">
        ${isEn ? 'Maintenance & Factory Reset' : 'Pemeliharaan & Reset Bersih'}
      </div>
      <div style="font-size:10px; color:#71717A; margin-bottom:8px; line-height:1.3;">
        ${isEn ? 'Reset configurations to original factory defaults or uninstall MONO Toolkit completely from Discord Desktop.' : 'Reset data konfigurasi ke pengaturan awal pabrik atau copot pemasangan MONO Toolkit sepenuhnya dari Discord Desktop.'}
      </div>
      <div style="display:flex; gap:6px;">
        <button id="daq-factory-reset-btn" class="daq-btn-secondary" style="flex:1; padding:6px 8px; font-size:10.5px;">${isEn ? 'Reset Configuration' : 'Reset Konfigurasi'}</button>
        <button id="daq-uninstall-btn" class="daq-btn-secondary" style="flex:1; padding:6px 8px; font-size:10.5px; color:#F87171; border-color:rgba(239,68,68,0.35);">${isEn ? 'Uninstall Toolkit' : 'Copot Pemasangan'}</button>
      </div>
    `;

    maintCard.querySelector('#daq-factory-reset-btn')?.addEventListener('click', () => {
      if (confirm(isEn ? 'Clean Reset: All settings, deleted message logs, and cache will be reverted to factory defaults. Proceed?' : 'Reset Bersih: Seluruh pengaturan, log pesan terhapus, dan cache akan dikembalikan ke bawaan pabrik. Lanjutkan?')) {
        sendToToolkit('FACTORY_RESET');
      }
    });

    maintCard.querySelector('#daq-uninstall-btn')?.addEventListener('click', () => {
      if (confirm(isEn ? 'Uninstall: MONO Toolkit will be cleanly removed from Discord Desktop files. You will need to restart Discord afterwards. Proceed?' : 'Copot Pemasangan: MONO Toolkit akan dicopot bersih dari file Discord Desktop. Anda perlu me-restart Discord setelah ini. Lanjutkan?')) {
        sendToToolkit('UNINSTALL_DESKTOP_TOOLKIT');
      }
    });

    list.appendChild(maintCard);

    container.appendChild(list);
  }



  // ============================================================================
  // TAB 7: KREDIT & PENGHARGAAN OPEN SOURCE
  // ============================================================================
  function renderCreditsTab(container) {
    const isEn = currentLang === 'en';
    const list = document.createElement('div');
    list.className = 'daq-scroll';
    list.style.cssText = 'flex:1; overflow-y:auto; padding-right:2px;';

    // 0. Official Brand Identity Banner
    const brandCard = document.createElement('div');
    brandCard.className = 'daq-card';
    brandCard.style.cssText = 'padding:13px; margin-bottom:9px; display:flex; align-items:center; gap:12px; background:linear-gradient(135deg, rgba(88,101,242,0.14) 0%, rgba(18,19,25,0.95) 100%); border:1px solid rgba(88,101,242,0.32); border-radius:10px;';
    brandCard.innerHTML = `
      <img src="${MONO_BRAND_LOGO}" alt="MONO Logo" style="width:48px; height:48px; border-radius:10px; object-fit:contain; box-shadow:0 4px 16px rgba(88,101,242,0.4); flex-shrink:0;" />
      <div style="flex:1;">
        <div style="display:flex; align-items:center; gap:6px; margin-bottom:3px;">
          <span style="font-size:13.5px; font-weight:800; color:#FFFFFF; letter-spacing:0.3px;">MONO Toolkit</span>
          <span style="font-size:8.5px; font-weight:700; color:#10B981; background:rgba(16,185,129,0.15); border:1px solid rgba(16,185,129,0.3); padding:1px 5px; border-radius:4px;">v${getAppVersion()} STABLE</span>
        </div>
        <div style="font-size:10px; color:#A1A1AA; line-height:1.35;">
          ${isEn ? 'All-in-One Discord Power Tools & Privacy Guard. 0% Idle CPU, anti-lag, undetectable, and ready to share.' : 'All-in-One Discord Power Tools & Privacy Guard. 0% Idle CPU, anti-lag, aman dari deteksi, dan siap dibagikan ke teman/publik.'}
        </div>
      </div>
    `;
    list.appendChild(brandCard);

    // 1. Penghormatan & Catatan Khusus
    const heroCard = document.createElement('div');
    heroCard.className = 'daq-card';
    heroCard.style.cssText = 'padding:11px; margin-bottom:8px; border-left:3px solid #5865F2;';
    heroCard.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
        <span style="font-size:12px; font-weight:700; color:#F4F4F5;">${isEn ? 'Developer Credits & Acknowledgements' : 'Kredit & Penghargaan Pengembang'}</span>
        <span style="font-size:9px; font-weight:700; color:#5865F2; background:rgba(88,101,242,0.15); padding:1.5px 6px; border-radius:4px;">OPEN SOURCE</span>
      </div>
      <div style="font-size:10.5px; color:#A1A1AA; line-height:1.45; margin-bottom:8px;">
        ${isEn
          ? 'Deepest respect and highest appreciation to all open-source developers, independent researchers, and the global Discord open-source developer community who shared their reverse-engineering, knowledge, and tools with the public. Without the foundations they established, this toolkit would never have been possible.'
          : 'Rasa hormat dan apresiasi setinggi-tingginya kepada seluruh pengembang open source, periset independen, dan komunitas pengembang client Discord dunia yang telah membagikan pengetahuan, riset arsitektur, dan pustaka berharga kepada publik. Tanpa fondasi yang dibangun oleh para developer pendahulu, toolkit ini tidak akan pernah terwujud.'}
      </div>
      <div style="background:rgba(88,101,242,0.08); border:1px solid rgba(88,101,242,0.22); border-radius:6px; padding:8px 9px;">
        <div style="font-size:10px; font-weight:700; color:#7DD3FC; margin-bottom:3px;">
          ${isEn ? 'Developer Note:' : 'Catatan Pengembang:'}
        </div>
        <div style="font-size:10px; color:#E4E4E7; line-height:1.4; font-style:italic;">
          ${isEn
            ? '"We only made thoughtful refinements to the implementation so the system runs dramatically lighter (minimal RAM & 0% idle CPU footprint), works seamlessly out of the box, and stays safer with proactive detection safeguards."'
            : '"Kita cuma modifikasi sedikit pada implementasi kode agar sistem berjalan jauh lebih ringan (hemat konsumsi RAM & CPU), mudah digunakan langsung tanpa ribet, serta lebih aman dengan perlindungan deteksi otomatis."'}
        </div>
      </div>
    `;
    list.appendChild(heroCard);

    // 2. Daftar Proyek & Riset Terkait
    const sourceHeader = document.createElement('div');
    sourceHeader.style.cssText = 'font-size:10.5px; font-weight:700; color:#71717A; margin-bottom:5px; text-transform:uppercase; letter-spacing:0.4px; padding-left:2px;';
    sourceHeader.textContent = isEn ? 'Community Modules & Research' : 'Modul & Riset Komunitas';
    list.appendChild(sourceHeader);

    const sources = [
      {
        title: 'Upstream Contributors',
        author: 'aamiaa, nvckai & 6Together9',
        badge: 'GPL-3.0',
        desc: isEn ? 'Attribution for prior work used by MONO.' : 'Atribusi karya yang menjadi dasar MONO.',
        repo: 'License & credits',
        url: 'https://github.com/just-mono/monotoolkit/blob/main/CREDITS.md'
      },
      {
        title: 'Undiscord / Message Cleaner Engine',
        author: isEn ? 'Victornpb & Contributors' : 'Victornpb & Kontributor',
        badge: 'MESSAGE PURGER',
        desc: isEn ? 'Core architecture for efficient bulk message deletion across Discord server channels and direct messages (DMs).' : 'Konsep dasar pembersihan pesan massal secara efisien pada chat channel server dan direct message (DM).',
        repo: 'victornpb/undiscord',
        url: 'https://github.com/victornpb/undiscord'
      },
      {
        title: 'Custom Emoji & Sticker Direct Rendering',
        author: isEn ? 'Open Web Standards Community' : 'Komunitas Standar Web Terbuka',
        badge: 'MEDIA RENDERING',
        desc: isEn ? 'Techniques enabling custom emojis to be sent cleanly via standard direct image CDN links.' : 'Teknik pengiriman emoji kustom menggunakan tautan gambar CDN langsung.',
        repo: 'victornpb/undiscord',
        url: 'https://github.com/victornpb'
      },
      {
        title: 'Discord Flux Event Architecture Research',
        author: isEn ? 'Open Source Web Architecture Researchers' : 'Periset Arsitektur Web Open Source',
        badge: 'EVENT ARCHITECTURE',
        desc: isEn ? 'Research on Flux event dispatcher architecture enabling real-time local message audit.' : 'Riset arsitektur event dispatcher Flux untuk audit riwayat pesan lokal secara real-time.',
        repo: 'victornpb/undiscord',
        url: 'https://github.com/victornpb'
      },
      {
        title: 'OpenAsar & Native Desktop Core Loader',
        author: isEn ? 'Goose & Asar Developers' : 'Goose & Pengembang Asar',
        badge: 'NATIVE INJECTION',
        desc: isEn ? 'Inspiration for direct injection into discord_desktop_core without requiring external third-party software.' : 'Inspirasi metode penyuntikan langsung ke dalam discord_desktop_core tanpa memerlukan software pihak ketiga eksternal.',
        repo: 'Goose-Nest/OpenAsar',
        url: 'https://github.com/Goose-Nest/OpenAsar'
      },
      {
        title: 'Malicious Link & Phishing Threat Intelligence',
        author: isEn ? 'Global Cybersecurity Community' : 'Komunitas Keamanan Siber Dunia',
        badge: 'SECURITY SHIELD',
        desc: isEn ? 'Curated database of suspicious tracking domains and phishing patterns utilized by Link Shield.' : 'Daftar pola domain pelacak mencurigakan dan tautan phishing yang dijadikan basis Link Shield.',
        repo: 'nikolaischunk/discord-phishing-links',
        url: 'https://github.com/nikolaischunk/discord-phishing-links'
      }
    ];

    for (const src of sources) {
      const card = document.createElement('div');
      card.className = 'daq-card';
      card.style.cssText = 'margin-bottom:6px; padding:8px 10px;';
      card.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:3px;">
          <div style="font-size:11px; font-weight:600; color:#F4F4F5;">${src.title}</div>
          <span style="font-size:8.5px; font-weight:700; color:#5865F2; background:rgba(88,101,242,0.12); padding:1px 5px; border-radius:4px;">${src.badge}</span>
        </div>
        <div style="font-size:9.5px; color:#A1A1AA; margin-bottom:2px; font-weight:500;">${isEn ? 'Creator / Community:' : 'Pencipta / Komunitas:'} <span style="color:#D4D4D8;">${src.author}</span></div>
        <div style="font-size:10px; color:#71717A; line-height:1.35; margin-bottom:6px;">${src.desc}</div>
        <div style="display:flex; justify-content:space-between; align-items:center; padding-top:6px; border-top:1px solid #27272A;">
          <span style="font-size:9.5px; color:#71717A; font-family:monospace; display:inline-flex; align-items:center; gap:4px;">
            ${ICONS.github} ${src.repo}
          </span>
          <a href="${src.url}" target="_blank" rel="noreferrer" class="daq-btn-secondary daq-repo-btn" style="font-size:9.5px; padding:2.5px 8px; text-decoration:none; color:#E4E4E7;">
            ${isEn ? 'Open Repo' : 'Buka Repo'} ${ICONS.externalLink}
          </a>
        </div>
      `;
      const repoBtn = card.querySelector('.daq-repo-btn');
      if (repoBtn) {
        repoBtn.addEventListener('click', (e) => {
          try {
            if (typeof window !== 'undefined' && window.open) {
              window.open(src.url, '_blank');
            }
          } catch (_) {}
        });
      }
      list.appendChild(card);
    }

    // 3. Catatan Hak Cipta & Etika
    const footerCard = document.createElement('div');
    footerCard.className = 'daq-card';
    footerCard.style.cssText = 'margin-top:4px; padding:9px 10px; border:1px dashed #27272A; text-align:center; margin-bottom:8px;';
    footerCard.innerHTML = `
      <div style="font-size:9.5px; color:#71717A; line-height:1.4;">
        ${isEn
          ? 'All copyrights, trademarks, and intellectual property remain the property of their respective authors and Discord Inc. This toolkit is provided purely for personal utility, accessibility, and educational exploration.'
          : 'Seluruh hak cipta, merek dagang, dan karya intelektual asli tetap merupakan hak milik dari masing-masing pencipta aslinya dan Discord Inc. Toolkit ini hadir murni untuk keperluan utilitas personal, kenyamanan, dan pembelajaran.'}
      </div>
    `;
    list.appendChild(footerCard);

    container.appendChild(list);
  }



  // ============================================================================
  // TAB: STREAMER & SCREENSHOT PRIVACY MASKER (COMPREHENSIVE MEDIA & CHAT SHIELD)
  // ============================================================================
  function renderStreamerMaskerTab(container) {
    const isEn = currentLang === 'en';
    const wrap = document.createElement('div');
    wrap.className = 'daq-scroll';
    wrap.style.cssText = 'overflow-y:auto; padding-right:3px; display:flex; flex-direction:column; gap:9px;';

    // 1. Status Card & Master Toggle
    const masterCard = document.createElement('div');
    masterCard.className = 'daq-card';
    masterCard.style.cssText = 'background:#121319; border:1px solid #20222D; border-radius:9px; padding:12px 14px;';
    masterCard.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <div style="font-size:13px; font-weight:700; color:#F4F4F5; display:flex; align-items:center; gap:8px;">
          <span style="color:#5865F2; display:flex;">${ICONS.mask}</span>
          <span>${t('maskerTitle')}</span>
        </div>
        <span id="daq-masker-badge" style="font-size:10px; font-weight:700; padding:2.5px 7px; border-radius:5px; background:${isStreamerMaskActive ? 'rgba(16,185,129,0.18)' : 'rgba(113,113,122,0.18)'}; color:${isStreamerMaskActive ? '#10B981' : '#71717A'}; border:1px solid ${isStreamerMaskActive ? 'rgba(16,185,129,0.3)' : 'rgba(113,113,122,0.3)'};">
          ${isStreamerMaskActive ? t('maskerActive') : t('maskerInactive')}
        </span>
      </div>
      <div style="font-size:11.5px; color:#A1A1AA; line-height:1.5; margin-bottom:12px;">
        ${t('maskerDesc')}
      </div>
      <button id="daq-toggle-mask-btn" class="daq-btn-primary" style="width:100%; justify-content:center; padding:9px; font-size:12px; background:${isStreamerMaskActive ? '#059669' : '#5865F2'};">
        ${isStreamerMaskActive ? t('turnOffMask') : t('turnOnMask')}
      </button>
    `;
    wrap.appendChild(masterCard);

    masterCard.querySelector('#daq-toggle-mask-btn')?.addEventListener('click', () => {
      toggleStreamerMask();
      renderActiveTabContent();
    });

    // 2. Granular Coverage Items
    const coverageCard = document.createElement('div');
    coverageCard.className = 'daq-card';
    coverageCard.style.cssText = 'background:#121319; border:1px solid #20222D; border-radius:9px; padding:12px 14px;';

    const coverageItems = [
      {
        key: 'maskMessages',
        title: isEn ? 'Chat Messages Text' : 'Isi Pesan Obrolan (Chat Messages)',
        desc: isEn ? 'Sensor text messages across server channels & direct messages (DMs).' : 'Sensor seluruh teks obrolan di pesan channel server & DM pribadi.'
      },
      {
        key: 'maskMedia',
        title: isEn ? 'Photos & Video Media (Attachments & GIFs)' : 'Media Foto & Video (Attachments & GIF)',
        desc: isEn ? 'Sensor image attachments, photos, embeds, thumbnails, and media players.' : 'Sensor lampiran gambar, foto, embed media, thumbnail, dan video player.'
      },
      {
        key: 'maskIdentity',
        title: isEn ? 'User Identity & Profiles' : 'Identitas & Profil Pengguna',
        desc: isEn ? 'Sensor avatars, usernames, discriminators, bios, and popout cards.' : 'Sensor foto profil (avatar), username, tag, bio, dan kartu popout profil.'
      },
      {
        key: 'maskChannels',
        title: isEn ? 'Channel Names & DM List (Optional)' : 'Judul Channel & Obrolan DM (Opsional)',
        desc: isEn ? 'Sensor channel names and direct message friend list in the left sidebar.' : 'Sensor nama channel server dan daftar obrolan teman di sidebar kiri.'
      }
    ];

    let coverageHtml = `<div style="font-size:11px; font-weight:700; color:#8E8EA0; letter-spacing:0.3px; margin-bottom:10px;">${isEn ? 'MASKED ELEMENTS COVERAGE' : 'CAKUPAN ELEMEN YANG DISENSOR'}</div>`;
    for (const item of coverageItems) {
      const isOn = Boolean(streamerMaskConfig[item.key]);
      coverageHtml += `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:10px;">
          <div style="flex:1;">
            <div style="font-size:12px; font-weight:600; color:#F4F4F5; margin-bottom:2px;">${item.title}</div>
            <div style="font-size:10.5px; color:#71717A; line-height:1.35;">${item.desc}</div>
          </div>
          <div class="daq-switch ${isOn ? 'on' : ''}" data-mask-key="${item.key}"></div>
        </div>
      `;
    }
    coverageCard.innerHTML = coverageHtml;
    wrap.appendChild(coverageCard);

    coverageCard.querySelectorAll('.daq-switch').forEach(sw => {
      sw.addEventListener('click', () => {
        const key = sw.dataset.maskKey;
        if (key) {
          streamerMaskConfig[key] = !streamerMaskConfig[key];
          saveStreamerMaskConfig();
          renderActiveTabContent();
        }
      });
    });

    // 3. Blur Intensity Level Card
    const blurCard = document.createElement('div');
    blurCard.className = 'daq-card';
    blurCard.style.cssText = 'background:#121319; border:1px solid #20222D; border-radius:9px; padding:12px 14px;';
    const isHeavy = streamerMaskConfig.blurLevel === 'heavy';
    blurCard.innerHTML = `
      <div style="font-size:11px; font-weight:700; color:#8E8EA0; letter-spacing:0.3px; margin-bottom:8px;">${isEn ? 'BLUR SENSOR INTENSITY LEVEL' : 'TINGKAT KEPEKATAN SENSOR BLUR'}</div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <button id="daq-blur-norm-btn" class="daq-btn-secondary" style="background:${!isHeavy ? '#1E202B' : '#14151C'}; border-color:${!isHeavy ? '#5865F2' : '#272A37'}; color:${!isHeavy ? '#FFF' : '#8E8EA0'}; padding:8px; font-size:11.5px;">
          ${isEn ? 'Standard (Blur 7px/15px)' : 'Standar (Blur 7px/15px)'}
        </button>
        <button id="daq-blur-heavy-btn" class="daq-btn-secondary" style="background:${isHeavy ? '#1E202B' : '#14151C'}; border-color:${isHeavy ? '#5865F2' : '#272A37'}; color:${isHeavy ? '#FFF' : '#8E8EA0'}; padding:8px; font-size:11.5px;">
          ${isEn ? 'Maximum (Blur 12px/25px)' : 'Maksimal (Blur 12px/25px)'}
        </button>
      </div>
    `;
    wrap.appendChild(blurCard);

    blurCard.querySelector('#daq-blur-norm-btn')?.addEventListener('click', () => {
      streamerMaskConfig.blurLevel = 'normal';
      saveStreamerMaskConfig();
      renderActiveTabContent();
    });

    blurCard.querySelector('#daq-blur-heavy-btn')?.addEventListener('click', () => {
      streamerMaskConfig.blurLevel = 'heavy';
      saveStreamerMaskConfig();
      renderActiveTabContent();
    });

    // 4. Tips & Shortcuts Card
    const tips = document.createElement('div');
    tips.className = 'daq-card';
    tips.style.cssText = 'background:#101116; border:1px solid #1E202B; border-radius:9px; padding:11px 13px; font-size:11px; color:#8E8EA0; line-height:1.6;';
    tips.innerHTML = `
      <div style="color:#A1A1AA; font-weight:700; margin-bottom:5px; display:flex; align-items:center; gap:6px;">
        <span>${isEn ? '💡 Peek-on-Hover & Quick Shortcuts' : '💡 Fitur Peek-on-Hover & Pintasan Cepat'}</span>
      </div>
      <div>• <b>Peek-on-Hover</b>: ${isEn ? 'Hover your mouse over any masked message, image, or avatar to reveal it temporarily without turning off the mask.' : 'Arahkan kursor mouse ke pesan, foto, atau avatar yang disensor untuk melihatnya seketika tanpa mematikan sensor.'}</div>
      <div>• <b>${isEn ? 'Keyboard Shortcut' : 'Pintasan Keyboard'}</b>: ${isEn ? 'Press' : 'Tekan'} <kbd style="background:#1E1F26; border:1px solid #27272A; padding:2px 6px; border-radius:4px; color:#D4D4D8; font-size:10px;">Alt + S</kbd> ${isEn ? 'anytime to toggle instantly.' : 'kapan saja untuk toggle seketika.'}</div>
      <div>• <b>${isEn ? 'Header Icon' : 'Ikon Header'}</b>: ${isEn ? 'You can also click the eye icon in the top header bar anytime.' : 'Anda juga bisa mengklik tombol mata di bilah atas panel kapan saja.'}</div>
    `;
    wrap.appendChild(tips);

    container.appendChild(wrap);
  }

  // ============================================================================
  // TAB: REAL-TIME CHAT TRANSLATOR (DUAL-DIRECTION & CASUAL SLANG ENGINE)
  // ============================================================================
  const TRANSLATE_LANGUAGES = [
    { code: 'en', name: 'English', flag: '🇬🇧' },
    { code: 'es', name: 'Spanish', flag: '🇪🇸' },
    { code: 'ja', name: 'Japanese', flag: '🇯🇵' },
    { code: 'ru', name: 'Russian', flag: '🇷🇺' },
    { code: 'ko', name: 'Korean', flag: '🇰🇷' },
    { code: 'de', name: 'German', flag: '🇩🇪' },
    { code: 'fr', name: 'French', flag: '🇫🇷' },
    { code: 'zh-CN', name: 'Chinese', flag: '🇨🇳' },
    { code: 'ar', name: 'Arabic', flag: '🇸🇦' },
    { code: 'pt', name: 'Portuguese', flag: '🇧🇷' }
  ];

  const INDO_SLANG_DICTIONARY = [
    [/\b(ada yg mau mabar ga|ada yang mau mabar gak|ada yg mau mabar gk|ada yg mau main ga)\b/gi, 'apakah ada yang mau main game bersama'],
    [/\bmabar lagi kuy\b|\bmabar lagi yuk\b|\bmabar lagi gas\b/gi, 'let us run it back and play again'],
    [/\bmabar kuy\b|\bmabar yuk\b|\bmabar yuh\b|\bmabar gas\b/gi, 'wanna squad up and play games'],
    [/\bmabar bro\b|\bmabar bang\b|\bmabar ges\b/gi, 'wanna play together bro'],
    [/\bmabar\b/gi, 'play games together'],
    [/\b(jago banget|jago amat|dewa banget|jago bet)\b/gi, 'so cracked and god tier skilled'],
    [/\b(otw masuk vc|otw vc|masuk vc yuk|ke vc yuk)\b/gi, 'on my way hopping on voice channel'],
    [/\b(lagi ranked|lg ranked|lagi rank)\b/gi, 'currently playing in a ranked match'],
    [/\b(lag banget|lag bet|ngelag parah|lag bgt|nge lag)\b/gi, 'lagging so badly'],
    [/\bngakak (wkwk|bjir|banget|bgt)\b|\bngakak\b/gi, 'lmao that is so funny'],
    [/\b(seriusan kah lu|beneran lu|serius lu|lu serius)\b/gi, 'are you for real bro'],
    [/\b(parah bet lu|parah banget lu|parah lu)\b/gi, 'you are crazy for real'],
    [/\b(gpp santai aja|santuy aja bro|santai aja bro|santuy bro)\b/gi, 'all good bro just chill'],
    [/\bgpp kok\b|\bgapapa\b|\bgpp\b/gi, 'no worries it is all good'],
    [/\b(gas lah|gaskan|gaspol|gas kuy)\b/gi, 'ayo kita mulai'],
    [/\b(sory salah gw|salah gw guys|salah gua|salah gw)\b/gi, 'my bad guys sorry'],
    [/\b(capek bet gw|capek bgt gw|capek bet|capek bgt)\b/gi, 'lowkey so tired right now'],
    [/\b(mager bet|mager bgt|mager)\b/gi, 'too lazy right now'],
    [/\b(gabut bet|gabut bgt|gabut)\b/gi, 'so bored right now'],
    [/\bbodo amat dah\b|\bbodo amat\b|\bgapeduli\b|\bga peduli\b/gi, 'I do not really care to be honest'],
    [/\bywdh lah\b|\byaudah lah\b|\bywdh\b|\byaudah\b|\byodah\b/gi, 'alright then'],
    [/\bnggak mau\b|\bgamau\b|\bgak mau\b|\bgkmau\b/gi, 'do not want to'],
    [/\bbisa ga\b|\bbisa gak\b|\bbisa nggak\b|\bbisa gk\b/gi, 'could you'],
    [/\bmakasih banyak\b|\btengkyu bgt\b|\bmakasi banyak\b/gi, 'thank you so much'],
    [/\bmakasih ya\b|\bmakasi ya\b|\bmakasih\b|\bmakasi\b|\btengkyu\b|\bmakasii\b/gi, 'thanks'],
    [/\bntar dulu\b|\bntar bentar\b|\btunggu bentar\b/gi, 'wait a second'],
    [/\bseriusan kah\b|\bbeneran kah\b/gi, 'is that for real'],
    [/\bseriusan\b|\bbeneran\b/gi, 'for real'],
    [/\bsantai aja\b|\bsantuy aja\b|\bsantai\b|\bsantuy\b/gi, 'chill'],
    [/\b(bjir lah|anjir lah|buset dah|anjir|bjir|busett?|anjay)\b/gi, 'bruh'],
    [/\bwkwk[a-z]*/gi, 'haha'],
    [/\bxixi[a-z]*/gi, 'haha'],
    [/\bawikwok[a-z]*/gi, 'haha'],
    [/\botw\b/gi, 'on my way'],
    [/\blu\b|\belo\b|\bloe\b|\bluu\b/gi, 'you'],
    [/\bgw\b|\bgue\b|\bgua\b|\bgwa\b/gi, 'I'],
    [/\bklo\b|\bkalo\b|\bkl\b/gi, 'if'],
    [/\bbgt\b|\bbet\b|\bbangett\b/gi, 'really'],
    [/\budh\b|\budah\b|\bsdh\b/gi, 'already'],
    [/\bblm\b|\bblom\b|\bbelom\b/gi, 'not yet'],
    [/\byg\b|\byng\b/gi, 'that'],
    [/\baja\b|\baj\b/gi, 'just'],
    [/\bga\b|\bgak\b|\bnggak\b|\bgk\b/gi, 'not'],
    [/\bknp\b|\bnapa\b/gi, 'why'],
    [/\bdmn\b|\bdimana\b/gi, 'where'],
    [/\bntar\b|\bbntr\b|\btar\b/gi, 'wait a sec'],
    [/\bkuy\b|\bskuy\b/gi, 'let us go'],
    [/\bcuy\b|\bgan\b|\bbang\b/gi, 'bro'],
    [/\bges\b|\bguys\b/gi, 'guys'],
    [/\bcapek\b|\bcape\b/gi, 'tired'],
    [/\bpaham\b|\bngerti\b/gi, 'got it'],
    [/\bsip\b|\bmantap\b|\bmantul\b/gi, 'awesome']
  ];

  function normalizeIndoSlangForTranslation(text) {
    if (!text || typeof text !== 'string') return '';
    let res = text;
    for (const [re, repl] of INDO_SLANG_DICTIONARY) {
      res = res.replace(re, repl);
    }
    return res;
  }

  const CASUAL_ENGLISH_REPLACEMENTS = [
    [/\b(let's get started|let us get started)\b/gi, 'let\'s go, bet'],
    [/\b(Does anyone want to play (a )?games? together|is anyone down to play games? together)\b/gi, 'anyone down to play?'],
    [/\banyone down to play\?\?/gi, 'anyone down to play?'],
    [/\bLet us go bet\b/gi, 'let\'s go, bet'],
    [/\bLet us\b/gi, 'let\'s'],
    [/\bI am on the way\b/gi, 'I\'m on my way'],
    [/\bI am\b/gi, 'I\'m'],
    [/\bYou are\b/gi, 'you\'re'],
    [/\bWe are\b/gi, 'we\'re'],
    [/\bThey are\b/gi, 'they\'re'],
    [/\bIt is\b/gi, 'it\'s'],
    [/\bDo not\b/gi, 'don\'t'],
    [/\bCannot\b|\bCan not\b/gi, 'can\'t'],
    [/\bWill not\b/gi, 'won\'t'],
    [/\bTo be honest\b/gi, 'tbh'],
    [/\bRight now\b/gi, 'rn'],
    [/\bVoice channel\b/gi, 'VC'],
    [/\bOn my way\b/gi, 'omw'],
    [/\bWanna squad up and play games\b/gi, 'wanna squad up?'],
    [/\bWanna squad up and play\b/gi, 'wanna squad up?'],
    [/\bAre you for real bro\b/gi, 'you fr bro?'],
    [/\bMy bad guys sorry\b/gi, 'my bad guys'],
    [/\bSo cracked and god tier skilled\b/gi, 'so cracked fr'],
    [/\bAll good bro just chill\b/gi, 'all good bro, chill'],
    [/\bYou are crazy for real\b/gi, 'you\'re wild fr'],
    [/\bThat is so funny\b/gi, 'that\'s hilarious lmao'],
    [/\bLmao that is so funny\b/gi, 'lmao that\'s hilarious'],
    [/\bLmao that is hilarious\b/gi, 'lmao that\'s hilarious'],
    [/\bThank you very much\b|\bThank you so much\b/gi, 'tysm'],
    [/\bThank you\b/gi, 'thanks'],
    [/\bNo problem at all\b/gi, 'all good'],
    [/\bIt is (not a problem|fine|okay)\b/gi, 'no worries'],
    [/\bWait for a while\b|\bWait a moment\b/gi, 'wait a sec'],
    [/\bIs that real\b|\bIs that true\b/gi, 'for real?'],
    [/\bReally cool\b|\bVery cool\b/gi, 'so cool'],
    [/\bVery good\b/gi, 'awesome'],
    [/\bwith friends\b/gi, 'guys']
  ];

  function stylizeCasualChatEnglish(text, originalRaw = '') {
    if (!text || typeof text !== 'string') return '';
    let res = text.trim();
    for (const [re, repl] of CASUAL_ENGLISH_REPLACEMENTS) {
      res = res.replace(re, repl);
    }
    res = res.replace(/\s{2,}/g, ' ');

    // Natural Discord aesthetic: if user typed lowercase, keep translated lowercase
    if (originalRaw && /^[a-z0-9]/.test(originalRaw.trim())) {
      res = res.charAt(0).toLowerCase() + res.slice(1);
    }
    // Remove stiff trailing period if user didn't write one
    if (originalRaw && !originalRaw.trim().endsWith('.')) {
      res = res.replace(/\.$/, '');
    }
    return res;
  }

  // Pre-process English gamer / Discord slang before passing to translation API
  const ENGLISH_GAMER_SLANG_PRE = [
    [/\b(anyone down for ranked|anyone down for rank)\b/gi, 'is anyone free to play a ranked match'],
    [/\bdown for (ranked|game|it|playing|mabar)\b/gi, 'want to play $1'],
    [/\banyone down for\b/gi, 'is anyone free to play'],
    [/\bdown to play\b/gi, 'want to play'],
    [/\bhop on (vc|voice|call|discord)\b/gi, 'join the voice channel'],
    [/\bhop on\b/gi, 'come online to play'],
    [/\bhe('s| is) cracked\b/gi, 'he is extremely skilled and good'],
    [/\b(you're|you are) cracked\b/gi, 'you are extremely skilled and good'],
    [/\bcracked\b/gi, 'insanely skilled and good'],
    [/\bno cap\b/gi, 'seriously no lie'],
    [/\bcap\b/gi, 'bohong'],
    [/\bfr fr\b|\bfr\b/gi, 'for real'],
    [/\bfor real\b/gi, 'beneran'],
    [/\bngl\b/gi, 'honestly speaking'],
    [/\btbh\b/gi, 'to be honest'],
    [/\bmy bad\b|\bmb\b/gi, 'sorry my mistake'],
    [/\bbet,?\b/gi, 'deal,'],
    [/\brun it back\b/gi, 'play one more rematch'],
    [/\blowkey\b/gi, 'a little bit'],
    [/\bhighkey\b/gi, 'very much'],
    [/\bskill issue\b/gi, 'kurang jago'],
    [/\blmao\b|\blmfao\b/gi, 'ngakak banget'],
    [/\bclutch(ed)?\b/gi, 'menang di saat kritis'],
    [/\btouch grass\b/gi, 'keluar rumah santai dulu'],
    [/\bgoated\b/gi, 'hebat banget']
  ];

  function preProcessEnglishGamerSlang(text) {
    if (!text || typeof text !== 'string') return '';
    let res = text;
    for (const [re, repl] of ENGLISH_GAMER_SLANG_PRE) {
      res = res.replace(re, repl);
    }
    return res;
  }

  const CASUAL_INDO_REPLACEMENTS = [
    [/\bturun peringkat\b|\bmain ranking\b|\bpermainan peringkat\b|\bpertandingan peringkat\b|\bbermain pertandingan peringkat\b/gi, 'main ranked'],
    [/\bada yang luang untuk\b/gi, 'ada yang mau'],
    [/\b(gabung di voice channel|gabung voice channel|bergabunglah dengan saluran suara|bergabung di saluran suara|saluran suara)\b/gi, 'masuk vc'],
    [/\b(maaf kesalahanku|kesalahan saya|kesalahanku|orang jahatku)\b/gi, 'sory salah gw'],
    [/\bsangat terampil dan bagus\b|\bsangat terampil\b/gi, 'jago banget'],
    [/\blelah rendahan\b/gi, 'agak capek'],
    [/\bdia retak\b/gi, 'dia jago banget'],
    [/\bpemain tingkat dewa\b/gi, 'jago banget kayak dewa'],
    [/\bbertaruh,?\b|\bkesepakatan,?\b/gi, 'gaskan,'],
    [/\bmenjalankan kembali\b/gi, 'main sekali lagi'],
    [/\btidak ada kebohongan\b/gi, 'ga boong'],
    [/\bjujur berbicara\b|\bsejujurnya\b/gi, 'jujurly'],
    [/\bada yang down untuk\b/gi, 'ada yang mau ikut'],
    [/\bapakah kamu down untuk\b/gi, 'kamu mau ikut'],
    [/\bgame berperingkat\b/gi, 'game ranked'],
    [/\bpermainan yang bagus\b/gi, 'gg mantap mainnya'],
    [/\bupaya yang bagus\b/gi, 'nice try / nt'],
    [/\bapakah kamu ingin\b/gi, 'kamu mau'],
    [/\baku sedang dalam perjalanan\b/gi, 'aku lagi otw'],
    [/\bsangat keren\b/gi, 'keren banget'],
    [/\bterima kasih banyak\b/gi, 'makasih banyak'],
    [/\btidak masalah\b/gi, 'santai aja / gpp'],
    // Protect brand/platform names that translation APIs mistranslate
    [/\bkedutan\b/gi, 'Twitch'],
    [/\bperselisihan\b/gi, 'Discord'],
    [/\bkamu tabung\b/gi, 'YouTube'],
    [/\buap\b/gi, 'Steam']
  ];

  function stylizeCasualChatIndo(text) {
    if (!text || typeof text !== 'string') return '';
    let res = text.trim();
    for (const [re, repl] of CASUAL_INDO_REPLACEMENTS) {
      res = res.replace(re, repl);
    }
    // Collapse multiple horizontal spaces only, keeping newlines intact!
    res = res.replace(/[^\S\r\n]{2,}/g, ' ');
    // Normalize newlines (clean max 2 consecutive blank lines)
    res = res.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n');
    return res;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatTranslatedMessageHtml(text) {
    if (!text || typeof text !== 'string') return '';
    let safe = escapeHtml(text.trim());
    // Auto-link URLs cleanly with non-breaking link styling
    safe = safe.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer" style="color:#00A8FC; text-decoration:underline; word-break:break-all;">$1</a>');
    // Highlight @Mentions (e.g. @Trusted Shrimp, @everyone, @here, @username)
    safe = safe.replace(/(@[a-zA-Z0-9_ -]{2,32})/g, (match) => {
      if (match.includes('.') && !match.startsWith('@')) return match;
      const cleanMatch = match.trimEnd();
      const trailingPunct = match.slice(cleanMatch.length);
      return `<span style="background:rgba(88,101,242,0.22); color:#C7D2FE; padding:1px 5px; border-radius:4px; font-weight:600; display:inline;">${cleanMatch}</span>${trailingPunct}`;
    });
    return safe;
  }

  function fetchWithTimeout(url, options = {}, timeoutMs = 1200) {
    if (typeof AbortController === 'undefined') return fetch(url, options);
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeoutMs);
    return fetch(url, { ...options, signal: controller.signal })
      .finally(() => clearTimeout(id));
  }

  const translationMemoryCache = new Map();
  const pendingTranslationPromises = new Map();

  async function performTranslation(rawText, sourceLang = 'auto', targetLang = 'en', isOutgoing = false) {
    if (!rawText || rawText.trim().length === 0) return { translatedText: '', detectedSource: 'auto' };

    let textToTranslate = rawText.trim();

    // 1. Mask URLs so endpoints never mangle or strip newlines around links
    const maskedUrls = [];
    textToTranslate = textToTranslate.replace(/https?:\/\/[^\s]+/g, (m) => {
      maskedUrls.push(m);
      return `___U${maskedUrls.length - 1}___`;
    });

    // 2. Mask Brands/Platforms so "TWITCH" won't become "Kedutan" or "Discord" become "Perselisihan"
    const maskedBrands = [];
    textToTranslate = textToTranslate.replace(/\b(Twitch|TWITCH|Discord|DISCORD|YouTube|YOUTUBE|Steam|STEAM|Spotify|Roblox|Minecraft|TikTok)\b/g, (m) => {
      maskedBrands.push(m);
      return `___B${maskedBrands.length - 1}___`;
    });

    // 3. Mask Discord Custom Emojis (<:name:123> or <a:name:123>)
    const maskedEmojis = [];
    textToTranslate = textToTranslate.replace(/<a?:[a-zA-Z0-9_]+:[0-9]+>/g, (m) => {
      maskedEmojis.push(m);
      return `___E${maskedEmojis.length - 1}___`;
    });

    if (isOutgoing && translatorConfig.naturalSlangMode && (sourceLang === 'id' || sourceLang === 'auto')) {
      textToTranslate = normalizeIndoSlangForTranslation(textToTranslate);
    } else if (!isOutgoing && translatorConfig.naturalSlangMode && (targetLang === 'id' || targetLang === 'auto')) {
      textToTranslate = preProcessEnglishGamerSlang(textToTranslate);
    }

    const cacheKey = JSON.stringify([rawText, sourceLang, targetLang, isOutgoing, translatorConfig.naturalSlangMode]);
    if (translationMemoryCache.has(cacheKey)) {
      return translationMemoryCache.get(cacheKey);
    }
    if (pendingTranslationPromises.has(cacheKey)) {
      return pendingTranslationPromises.get(cacheKey);
    }

    const promise = (async () => {
      let translated = '';
      let detectedSource = sourceLang;

      // 1. High-speed Google Chrome edge endpoint clients5 (avg ~80ms)
      try {
        const uFast = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${sourceLang}&tl=${targetLang}&q=${encodeURIComponent(textToTranslate)}`;
        const res = await fetchWithTimeout(uFast, {}, 1200);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) {
            if (Array.isArray(data[0])) {
              translated = data[0][0] || '';
              if (data[0][1]) detectedSource = data[0][1];
            } else if (typeof data[0] === 'string') {
              translated = data[0];
            }
          }
        }
      } catch (e) {}

      // 2. Secondary fallback: translate.googleapis.com
      if (!translated) {
        try {
          const uStd = `https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=${sourceLang}&tl=${targetLang}&dt=t&q=${encodeURIComponent(textToTranslate)}`;
          const res = await fetchWithTimeout(uStd, {}, 1500);
          if (res.ok) {
            const data = await res.json();
            translated = data?.[0]?.map(x => x[0]).join('') || '';
            if (data?.[2]) detectedSource = data[2];
          }
        } catch (e) {}
      }

      // 3. Third fallback: Chrome Extension background worker
      if (!translated && typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
        try {
          const bgRes = await new Promise(resolve => {
            const timer = setTimeout(() => resolve(null), 1200);
            chrome.runtime.sendMessage({ action: 'translateText', text: textToTranslate, sourceLang, targetLang }, r => {
              clearTimeout(timer);
              if (chrome.runtime.lastError || !r?.success) resolve(null);
              else resolve(r.translated);
            });
          });
          if (bgRes) translated = bgRes;
        } catch (e) {}
      }

      // 4. Fourth fallback: MyMemory API
      if (!translated) {
        try {
          const fUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(textToTranslate)}&langpair=${sourceLang === 'auto' ? 'id' : sourceLang}|${targetLang}`;
          const fRes = await fetchWithTimeout(fUrl, {}, 1500);
          if (fRes.ok) {
            const fData = await fRes.json();
            translated = fData?.responseData?.translatedText || '';
          }
        } catch (e) {}
      }

      // Safety fallback: if all translation failed, return original text so it never blocks the user
      if (!translated) translated = rawText;

      if (translatorConfig.naturalSlangMode) {
        if (targetLang === 'en') {
          translated = stylizeCasualChatEnglish(translated, rawText);
        } else if (targetLang === 'id') {
          translated = stylizeCasualChatIndo(translated);
        }
      }

      // Unmask placeholders safely (URLs, Brands, and Emojis stay 100% intact & preserve lines)
      if (maskedEmojis.length > 0) {
        translated = translated.replace(/___E(\d+)___/g, (_, i) => maskedEmojis[i] || _);
      }
      if (maskedBrands.length > 0) {
        translated = translated.replace(/___B(\d+)___/g, (_, i) => maskedBrands[i] || _);
      }
      if (maskedUrls.length > 0) {
        translated = translated.replace(/___U(\d+)___/g, (_, i) => maskedUrls[i] || _);
      }

      const result = { translatedText: translated, detectedSource };

      if (translationMemoryCache.size >= 160) {
        const firstKey = translationMemoryCache.keys().next().value;
        translationMemoryCache.delete(firstKey);
      }
      translationMemoryCache.set(cacheKey, result);

      return result;
    })();

    pendingTranslationPromises.set(cacheKey, promise);
    try {
      return await promise;
    } finally {
      pendingTranslationPromises.delete(cacheKey);
    }
  }

  function renderTranslatorTab(container) {
    const wrap = document.createElement('div');
    wrap.className = 'daq-scroll';
    wrap.style.cssText = 'flex:1; overflow-y:auto; padding-right:2px; display:flex; flex-direction:column; gap:8px;';

    const isEn = currentLang === 'en';
    // Header Card
    const headCard = document.createElement('div');
    headCard.className = 'daq-card';
    headCard.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
        <div style="display:flex; align-items:center; gap:6px;">
          <span style="color:#5865F2;">${ICONS.translate}</span>
          <span style="font-size:12px; font-weight:700; color:#F4F4F5;">Real-Time Chat Translator</span>
        </div>
        <span style="font-size:8.5px; font-weight:700; padding:1.5px 5px; border-radius:4px; background:rgba(56,189,248,0.15); color:#38BDF8;">
          DUAL-DIRECTION
        </span>
      </div>
      <div style="font-size:10px; color:#A1A1AA; line-height:1.35;">
        ${isEn
          ? 'Automatic dual-direction translation to chat smoothly in international servers. Incoming foreign chats are subtitled to your native language, and your casual typing is translated into natural, fluent chat (anti-stiff).'
          : 'Terjemahan dua arah otomatis untuk ngobrol lancar di server luar negeri. Chat asing otomatis di-subtitle ke Indo, dan ketikan santaimu otomatis di-translate ke bahasa asing dengan gaya gaul natural (anti-kaku).'
        }
      </div>
    `;
    wrap.appendChild(headCard);

    // Card 1: Outgoing Auto-Translate (Ketikan Keluar)
    const outCard = document.createElement('div');
    outCard.className = 'daq-card';
    const currentTargetLang = TRANSLATE_LANGUAGES.find(l => l.code === translatorConfig.targetLanguage) || TRANSLATE_LANGUAGES[0];

    outCard.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
        <div>
          <div style="font-size:11px; font-weight:600; color:#F4F4F5;">${isEn ? 'Auto-Translate Outgoing Chat (On Send)' : 'Auto-Translate Ketikan Keluar (Saat Kirim)'}</div>
          <div style="font-size:9.5px; color:#71717A;">${isEn ? 'Type casually, automatically sent translated in foreign language on Enter.' : 'Ketik bahasa Indo, otomatis terkirim dalam bahasa asing saat tekan Enter.'}</div>
        </div>
        <div id="daq-trans-toggle-out" class="daq-switch ${translatorConfig.autoTranslateOutgoing ? 'on' : ''}"></div>
      </div>

      <div style="font-size:10px; font-weight:600; color:#A1A1AA; margin:8px 0 5px 0;">${isEn ? 'CHOOSE DESTINATION LANGUAGE:' : 'PILIH BAHASA TUJUAN:'}</div>
      <div id="daq-trans-lang-grid" style="display:grid; grid-template-columns:repeat(5, 1fr); gap:5px; margin-bottom:8px;">
        ${TRANSLATE_LANGUAGES.map(l => `
          <button data-code="${l.code}" class="daq-btn-secondary" style="font-size:10px; font-weight:600; padding:5px 4px; display:inline-flex; align-items:center; justify-content:center; gap:5px; border-color:${translatorConfig.targetLanguage === l.code ? '#5865F2' : '#27272A'}; background:${translatorConfig.targetLanguage === l.code ? 'rgba(88,101,242,0.18)' : '#16171C'}; color:${translatorConfig.targetLanguage === l.code ? '#FFF' : '#A1A1AA'};">
            ${renderFlagSvg(l.code, 16, 11)}
            <span>${l.name.slice(0, 7)}</span>
          </button>
        `).join('')}
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 0; border-top:1px solid #1E202B;">
        <div>
          <div style="font-size:10.5px; font-weight:600; color:#D4D4D8;">${isEn ? 'Casual & Slang Tone (Natural / Anti-Stiff)' : 'Mode Bahasa Gaul & Santai (Anti-Kaku)'}</div>
          <div style="font-size:9px; color:#71717A;">${isEn ? 'Normalize slang words (mabar, otw, wkwk, yaudah) into natural Discord chat idioms.' : 'Normalisasi kata slang (mabar, otw, wkwk, bjir, yaudah) ke slang chat Discord natural.'}</div>
        </div>
        <div id="daq-trans-slang-toggle" class="daq-switch ${translatorConfig.naturalSlangMode ? 'on' : ''}"></div>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 0; border-top:1px solid #1E202B;">
        <div>
          <div style="font-size:10.5px; font-weight:600; color:#D4D4D8;">${isEn ? 'Show Chatbar Control Pill in Discord' : 'Tampilkan Pill Kontrol di Kotak Chat Discord'}</div>
          <div style="font-size:9px; color:#71717A;">${isEn ? 'Quick ON/OFF switch & send buttons directly above the chatbox.' : 'Akses cepat switch ON/OFF & tombol kirim langsung dari atas chatbar.'}</div>
        </div>
        <div id="daq-trans-badge-toggle" class="daq-switch ${translatorConfig.showChatbarBadge ? 'on' : ''}"></div>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 0; border-top:1px solid #1E202B;">
        <div>
          <div style="font-size:10.5px; font-weight:600; color:#D4D4D8;">${isEn ? 'Live Translation Preview While Typing' : 'Live Preview Terjemahan Saat Mengetik'}</div>
          <div style="font-size:9px; color:#71717A;">${isEn ? 'Displays real-time translation preview text before pressing Enter.' : 'Tampilkan teks preview terjemahan secara real-time sebelum kamu menekan Enter.'}</div>
        </div>
        <div id="daq-trans-preview-toggle" class="daq-switch ${translatorConfig.livePreviewInChatbar ? 'on' : ''}"></div>
      </div>
    `;
    wrap.appendChild(outCard);

    // Card 2: Incoming Auto-Translate (Pesan Masuk)
    const inCard = document.createElement('div');
    inCard.className = 'daq-card';
    inCard.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <div>
          <div style="font-size:11px; font-weight:600; color:#F4F4F5;">${isEn ? 'Auto-Translate Incoming Messages (Foreign ➔ Native)' : 'Auto-Translate Pesan Masuk (Asing ➔ Indonesia)'}</div>
          <div style="font-size:9.5px; color:#71717A;">${isEn ? 'Detects foreign chat and renders automatic subtitle translation below messages.' : 'Deteksi chat bahasa asing dan tampilkan subtitle terjemahan Indo otomatis di bawah pesan.'}</div>
        </div>
        <div id="daq-trans-toggle-in" class="daq-switch ${translatorConfig.autoTranslateIncoming ? 'on' : ''}"></div>
      </div>
      <div style="font-size:9px; color:#10B981; margin-top:5px; line-height:1.3;">
        ${isEn ? '✓ Native messages are skipped automatically (0% quota wasted & zero lag).' : '✓ Pesan yang sudah berbahasa Indonesia akan dilewati otomatis (0% kuota terbuang & anti-lag).'}
      </div>
    `;
    wrap.appendChild(inCard);

    // Card 3: Interactive Live Tester / Simulator
    const testCard = document.createElement('div');
    testCard.className = 'daq-card';
    testCard.innerHTML = `
      <div style="font-size:10px; font-weight:700; color:#71717A; text-transform:uppercase; letter-spacing:0.4px; margin-bottom:6px;">
        🧪 ${isEn ? 'Casual Translation Tester (Simulator)' : 'Uji Coba Terjemahan Gaul Natural (Simulator)'}
      </div>
      <input id="daq-trans-test-input" type="text" class="daq-input" placeholder="${isEn ? 'Type slang: e.g. \"wanna squad up bro? on my way lol\"' : 'Coba ketik slang: misal \"lu mau mabar ga bro? gue otw nih wkwk\"'}" value="${isEn ? 'wanna squad up bro? on my way lol' : 'lu mau mabar ga bro? gue otw nih wkwk'}" style="font-size:10.5px; padding:6px 9px; margin-bottom:6px;" />
      <div style="display:flex; gap:6px; margin-bottom:6px;">
        <button id="daq-trans-test-btn" class="daq-btn-primary" style="flex:1; font-size:10px; padding:5px 8px;">
          ${isEn ? 'Test Translation Result' : 'Uji Coba Hasil Terjemahan'}
        </button>
      </div>
      <div id="daq-trans-test-result" style="display:none; background:#16171C; border:1px solid #23242C; border-radius:6px; padding:7px 9px;">
        <div style="font-size:9px; color:#71717A; font-weight:600; margin-bottom:2px; display:flex; align-items:center; gap:5px;">
          <span>${isEn ? 'TRANSLATION OUTPUT' : 'HASIL NATURAL CHAT'} (${currentTargetLang.name.toUpperCase()}):</span>
        </div>
        <div id="daq-trans-test-text" style="font-size:11.5px; color:#38BDF8; font-weight:600; line-height:1.35;"></div>
      </div>
    `;
    wrap.appendChild(testCard);

    // Event Handlers for Translator Tab
    outCard.querySelector('#daq-trans-toggle-out')?.addEventListener('click', () => {
      translatorConfig.autoTranslateOutgoing = !translatorConfig.autoTranslateOutgoing;
      saveTranslatorConfig();
      ensureChatbarTranslateBadge();
      renderActiveTabContent();
    });

    outCard.querySelectorAll('#daq-trans-lang-grid button').forEach(btn => {
      btn.addEventListener('click', () => {
        translatorConfig.targetLanguage = btn.dataset.code;
        saveTranslatorConfig();
        ensureChatbarTranslateBadge();
        renderActiveTabContent();
      });
    });

    outCard.querySelector('#daq-trans-slang-toggle')?.addEventListener('click', () => {
      translatorConfig.naturalSlangMode = !translatorConfig.naturalSlangMode;
      saveTranslatorConfig();
      renderActiveTabContent();
    });

    outCard.querySelector('#daq-trans-badge-toggle')?.addEventListener('click', () => {
      translatorConfig.showChatbarBadge = !translatorConfig.showChatbarBadge;
      saveTranslatorConfig();
      ensureChatbarTranslateBadge();
      renderActiveTabContent();
    });

    outCard.querySelector('#daq-trans-preview-toggle')?.addEventListener('click', () => {
      translatorConfig.livePreviewInChatbar = !translatorConfig.livePreviewInChatbar;
      saveTranslatorConfig();
      renderActiveTabContent();
    });

    inCard.querySelector('#daq-trans-toggle-in')?.addEventListener('click', () => {
      translatorConfig.autoTranslateIncoming = !translatorConfig.autoTranslateIncoming;
      saveTranslatorConfig();
      setupIncomingTranslateObserver();
      renderActiveTabContent();
    });

    testCard.querySelector('#daq-trans-test-btn')?.addEventListener('click', async () => {
      const input = testCard.querySelector('#daq-trans-test-input');
      const val = (input?.value || '').trim();
      const resBox = testCard.querySelector('#daq-trans-test-result');
      const resText = testCard.querySelector('#daq-trans-test-text');
      const btn = testCard.querySelector('#daq-trans-test-btn');
      if (!val) return;

      btn.textContent = 'Menerjemahkan...';
      btn.disabled = true;

      const res = await performTranslation(val, 'auto', translatorConfig.targetLanguage, true);

      btn.textContent = 'Uji Coba Hasil Terjemahan';
      btn.disabled = false;

      if (resBox && resText) {
        resBox.style.display = 'block';
        resText.textContent = `"${res.translatedText}"`;
      }
    });

    container.appendChild(wrap);
  }

  // ============================================================================
  // CHATBAR QUICK PILL INJECTION & EVENT LISTENERS
  // ============================================================================
  let isSendingTranslated = false;
  let previewDebounceTimer = null;
  let sentNoticeTimer = null;
  let incomingTranslateObserver = null;
  let incomingProcessTimer = null;
  let lastPreTranslated = { raw: '', translated: '', targetLang: '' };

  function findSlateEditorInstance(editor) {
    if (!editor) return null;
    try {
      let fiber = null;
      for (const k in editor) {
        if (k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')) {
          fiber = editor[k];
          break;
        }
      }
      let curr = fiber;
      let depth = 0;
      while (curr && depth < 25) {
        const ed = curr.memoizedProps?.editor || curr.stateNode?.editor;
        if (ed && Array.isArray(ed.children) && ed.children.length > 0) {
          return ed;
        }
        curr = curr.return;
        depth++;
      }
    } catch (e) {}
    return null;
  }

  function findSlateLeafEdge(nodes, pathPrefix, pickLast) {
    if (!Array.isArray(nodes)) return null;
    const step = pickLast ? -1 : 1;
    for (let i = pickLast ? nodes.length - 1 : 0; pickLast ? i >= 0 : i < nodes.length; i += step) {
      const node = nodes[i];
      const curPath = pathPrefix.concat(i);
      if (node && typeof node.text === 'string') {
        return { path: curPath, text: node.text };
      }
      if (node && Array.isArray(node.children) && node.children.length > 0) {
        const found = findSlateLeafEdge(node.children, curPath, pickLast);
        if (found) return found;
      }
    }
    return null;
  }

  function getEditorDiscordMarkdown(editor) {
    if (!editor) return '';

    // Priority 1: Extract from Slate AST in React Fiber (preserves userMention, roleMention, channelMention, emojis)
    try {
      const ed = findSlateEditorInstance(editor);
      if (ed) {
        const serializeNode = (node) => {
          if (!node) return '';
          if (typeof node.text === 'string') return node.text;
          const type = node.type;
          if (type === 'userMention' || type === 'mention') {
            const id = node.userId || node.id || node.data?.userId;
            return id ? `<@${id}>` : (node.children ? node.children.map(serializeNode).join('') : '@user');
          }
          if (type === 'roleMention') {
            const id = node.roleId || node.id || node.data?.roleId;
            return id ? `<@&${id}>` : (node.children ? node.children.map(serializeNode).join('') : '@role');
          }
          if (type === 'channelMention') {
            const id = node.channelId || node.id || node.data?.channelId;
            return id ? `<#${id}>` : (node.children ? node.children.map(serializeNode).join('') : '#channel');
          }
          if (type === 'customEmoji' || type === 'emoji') {
            const em = node.emoji || node.data?.emoji || node;
            if (em?.id) return em.animated ? `<a:${em.name}:${em.id}>` : `<:${em.name}:${em.id}>`;
            return em?.surrogates || em?.name || '';
          }
          if (Array.isArray(node.children)) {
            return node.children.map(serializeNode).join('');
          }
          return '';
        };

        const serialized = ed.children.map(serializeNode).join('\n').trim();
        if (serialized) return serialized;
      }
    } catch (e) {}

    // Priority 2: Extract from DOM mention pills with dataset / fiber IDs
    try {
      const clone = editor.cloneNode(true);
      const mentions = clone.querySelectorAll('[class*="mention"]');
      mentions.forEach(m => {
        let id = m.getAttribute('data-id') || m.dataset?.id;
        if (!id) {
          for (const k in m) {
            if (k.startsWith('__reactFiber$')) {
              const p = m[k]?.memoizedProps;
              id = p?.userId || p?.id || p?.roleId || p?.channelId || p?.node?.userId || p?.node?.roleId || p?.node?.channelId;
              break;
            }
          }
        }
        if (id) {
          const isRole = m.className.includes('role') || /role/i.test(m.getAttribute('aria-label') || '');
          const isChannel = m.className.includes('channel') || /channel/i.test(m.getAttribute('aria-label') || '');
          if (isRole) m.textContent = `<@&${id}>`;
          else if (isChannel) m.textContent = `<#${id}>`;
          else m.textContent = `<@${id}>`;
        }
      });
      const text = (clone.innerText || '').trim();
      if (text) return text;
    } catch (e) {}

    // Fallback: raw DOM innerText
    return (editor.innerText || '').trim();
  }

  function safelyClearSlateEditor(editor) {
    if (!editor) return;

    // 1. Clear through Slate's own selection + deleteFragment pipeline so AST, DOM WeakMaps, and placeholder stay 100% synced
    let clearedViaSlate = false;
    try {
      const ed = findSlateEditorInstance(editor);
      if (ed && typeof ed.select === 'function' && typeof ed.deleteFragment === 'function') {
        const first = findSlateLeafEdge(ed.children, [], false);
        const last = findSlateLeafEdge(ed.children, [], true);
        if (first && last) {
          const clearOps = () => {
            ed.select({
              anchor: { path: first.path, offset: 0 },
              focus: { path: last.path, offset: last.text.length }
            });
            ed.deleteFragment();
          };
          if (typeof ed.withoutNormalizing === 'function') {
            ed.withoutNormalizing(clearOps);
          } else {
            clearOps();
          }
          clearedViaSlate = true;
        }
      }
    } catch (e) {}

    // 2. Fallback only if Slate editor API wasn't accessible: native execCommand without mutating ed.children directly
    if (!clearedViaSlate) {
      try {
        editor.focus();
        document.execCommand('selectAll', false, null);
        document.execCommand('delete', false, null);
      } catch (e) {}
    }

    try {
      editor.focus();
    } catch (e) {}
  }

  function getActivePendingReply() {
    const replyBar = document.querySelector('[class*="replyBar_"], [class*="attachedBars_"] [class*="replyBar_"]');
    if (!replyBar) return null;

    try {
      // 1. Try Discord PendingReplyStore if accessible via webpack
      const wp = window.webpackChunkdiscord_app;
      if (wp) {
        let req = null;
        wp.push([[Symbol()], {}, (r) => { req = r; }]);
        try { wp.pop(); } catch(e){}
        if (req?.c) {
          for (const m of Object.values(req.c)) {
            const exp = m?.exports;
            const candidates = [exp, exp?.default, exp?.Z];
            for (const cand of candidates) {
              if (cand && typeof cand.getPendingReply === 'function') {
                const channelId = window.location.pathname.split('/').filter(Boolean).pop();
                const rep = cand.getPendingReply(channelId);
                const msg = rep?.message || rep;
                if (msg?.id) {
                  return {
                    message_id: String(msg.id),
                    channel_id: String(msg.channel_id || channelId),
                    guild_id: String(msg.guild_id || ''),
                    shouldMention: rep.shouldMention !== false
                  };
                }
              }
            }
          }
        }
      }
    } catch (e) {}

    // 2. React fiber traversal fallback
    try {
      for (const k in replyBar) {
        if (k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')) {
          let curr = replyBar[k];
          let depth = 0;
          while (curr && depth < 30) {
            const p = curr.memoizedProps;
            const msg = p?.message || p?.pendingReply?.message || p?.reply?.message || p?.parentMessage;
            if (msg?.id) {
              return {
                message_id: String(msg.id),
                channel_id: String(msg.channel_id || ''),
                guild_id: String(msg.guild_id || ''),
                shouldMention: p?.shouldMention !== false && p?.pendingReply?.shouldMention !== false && p?.reply?.shouldMention !== false
              };
            }
            curr = curr.return;
            depth++;
          }
        }
      }
    } catch (e) {}
    return null;
  }

  function contextualizeReplyTranslation(replyTranslated, rawText, repliedTextRaw) {
    const low = (rawText || '').trim().toLowerCase();
    const repLow = (repliedTextRaw || '').trim().toLowerCase();

    // Availability / online presence context
    if (low === 'i am' || low === 'im' || low === "i'm" || low === 'i am here') {
      if (repLow.includes('online') || repLow.includes('who') || repLow.includes('anyone') || repLow.includes('here') || repLow.includes('awake') || repLow.includes('up')) {
        return 'aku nih (aku online/ada)';
      }
      return 'aku nih / aku';
    }

    // Gender / identity context
    if (low === 'his fem' || low === 'hes fem' || low === "he's fem" || low === 'fem') {
      return 'dia femboy / feminim';
    }

    if (low === 'me' || low === 'me too') {
      return low === 'me' ? 'aku nih' : 'aku juga nih';
    }

    if (low === 'same' || low === 'same here') {
      return 'sama nih';
    }

    if (low === 'down' || low === 'im down' || low === "i'm down") {
      return 'aku mau ikut / gas';
    }

    if (low === 'nah' || low === 'nope') {
      return 'nggak kok';
    }

    if (low === 'fr' || low === 'fr fr' || low === 'for real') {
      return 'beneran / ga boong';
    }

    if (low === 'cap' || low === 'no cap') {
      return low === 'cap' ? 'bohong itu' : 'ga boong beneran';
    }

    if (low === 'bet') {
      return 'gaskan / oke gas';
    }

    return replyTranslated;
  }

  let pendingChatSend = null;
  let sendRequestSequence = 0;

  function finishChatSend(payload) {
    if (!pendingChatSend || payload?.requestId !== pendingChatSend.requestId) return;
    const { editor, rawText, route, sentText, timer } = pendingChatSend;
    clearTimeout(timer);
    pendingChatSend = null;
    isSendingTranslated = false;
    if (window.location.pathname !== route) return;
    const preview = document.getElementById('MonoChatbarPreviewText');
    if (payload.ok) {
      if (editor?.isConnected && getEditorDiscordMarkdown(editor).trim() === rawText.trim()) {
        safelyClearSlateEditor(editor);
        sendToToolkit('CLEAR_CHAT_DRAFT', { channelId: route.split('/').at(-1) });
      }
      lastPreTranslated = { raw: '', translated: '', targetLang: '' };
    }
    if (preview) {
      preview.style.display = 'inline';
      preview.textContent = payload.ok ? '✓ Terkirim: ' + sentText :
        (payload.timeout ? 'Pengiriman belum terkonfirmasi. Periksa obrolan.' : 'Gagal mengirim. Draf tetap tersedia.');
      clearTimeout(sentNoticeTimer);
      sentNoticeTimer = setTimeout(() => { preview.style.display = 'none'; }, 2200);
    }
  }

  async function handleSendMessage(rawText, shouldTranslate = false, targetEditor = null) {
    if (!rawText || isSendingTranslated) return;
    let clean = rawText.trim();
    if (!clean) return;

    // Check for passthrough prefix: !id , . //
    let forceOriginal = false;
    if (clean.startsWith('!id ') || clean.startsWith('//')) {
      forceOriginal = true;
      clean = clean.replace(/^(!id\s*|\/\/\s*)/, '').trim();
    } else if (clean.startsWith(', ') || clean.startsWith('. ')) {
      forceOriginal = true;
      clean = clean.slice(2).trim();
    }
    if (!clean) return;

    if (forceOriginal) {
      shouldTranslate = false;
    }

    isSendingTranslated = true;
    clearTimeout(sentNoticeTimer);
    clearTimeout(previewDebounceTimer);

    const route = window.location.pathname;
    const channelId = route.split('/').at(-1);
    if (!route.startsWith('/channels/') || !/^\d{15,22}$/.test(channelId)) {
      isSendingTranslated = false;
      return;
    }
    const pendingReply = getActivePendingReply();
    const editor = targetEditor || document.querySelector('form [role="textbox"][contenteditable="true"]');
    const preview = document.getElementById('MonoChatbarPreviewText');
    const targetLang = translatorConfig.targetLanguage;
    let sentText = clean;
    if (shouldTranslate) {
      if (preview) {
        preview.style.display = 'inline';
        preview.textContent = 'Menerjemahkan...';
      }
      try {
        if (lastPreTranslated.raw === clean && lastPreTranslated.targetLang === targetLang && lastPreTranslated.translated) {
          sentText = lastPreTranslated.translated;
        } else {
          const tags = [];
          const masked = clean.replace(/<(@[!&]?|#|a?:[a-zA-Z0-9_]+:)\d+>/g, tag => {
            tags.push(tag);
            return '⟦TAG' + (tags.length - 1) + '⟧';
          });
          const result = await performTranslation(masked, 'auto', targetLang, true);
          sentText = (result.translatedText || masked).replace(/⟦\s*TAG(\d+)\s*⟧/gi, (match, index) => tags[index] || match);
        }
      } catch (err) {}
    }
    if (window.location.pathname !== route || !isCurrentUi()) {
      isSendingTranslated = false;
      return;
    }
    const requestId = UI_INSTANCE_ID + ":" + ++sendRequestSequence;
    const timer = setTimeout(() => finishChatSend({ requestId, timeout: true }), 20000);
    pendingChatSend = { requestId, timer, editor, rawText, route, sentText };
    sendToToolkit('SEND_CHAT_MESSAGE', { requestId, channelId, content: sentText, reply: pendingReply });
  }

  function ensureChatbarTranslateBadge() {
    // If user turned off badge OR Auto-Translate is not active:
    // Remove the chatbar badge/bubble completely so it disappears when not active!
    if (!translatorConfig.showChatbarBadge || !translatorConfig.autoTranslateOutgoing) {
      const existing = document.getElementById('MonoChatbarTranslateBadge');
      if (existing) existing.remove();
      ensureChatbarTranslateActionIcon();
      return;
    }

    let badge = document.getElementById('MonoChatbarTranslateBadge');
    if (!badge) {
      const formOrBar = document.querySelector('form[class*="form_"], [class*="channelTextArea_"]');
      if (!formOrBar) return;
      badge = document.createElement('div');
      badge.id = 'MonoChatbarTranslateBadge';
      formOrBar.parentNode?.insertBefore(badge, formOrBar);
    }

    const isEn = currentLang === 'en';
    const targetLangItem = TRANSLATE_LANGUAGES.find(l => l.code === translatorConfig.targetLanguage) || TRANSLATE_LANGUAGES[0];

    badge.innerHTML = `
      <span style="display:flex; align-items:center; gap:4px; font-weight:600; color:#818CF8;">
        ${ICONS.translate} <span>Auto-Translate:</span>
      </span>
      <button id="MonoChatbarLangBtn" class="mono-trans-lang-pill" tabindex="-1" title="${isEn ? `Translation: Indonesian ➔ ${targetLangItem.name} (Click to switch)` : `Terjemahan: Bahasa Indonesia ➔ ${targetLangItem.name} (Klik untuk ganti bahasa tujuan)`}" style="display:inline-flex; align-items:center; gap:5px; padding:2px 7px;">
        ${renderFlagSvg('id', 16, 11)} <span style="font-size:9.5px; color:#818CF8; font-weight:700;">➔</span> ${renderFlagSvg(targetLangItem.code, 16, 11)}
      </button>
      <button id="MonoChatbarToggleBtn" class="mono-trans-toggle-pill on" tabindex="-1" title="${isEn ? 'Turn off auto-translate for your messages' : 'Matikan auto-translate ketikan kamu'}">
        ${isEn ? 'ON' : 'AKTIF'}
      </button>
      <button id="MonoChatbarSendOriginalBtn" tabindex="-1" style="display:inline-flex; align-items:center; gap:3px; background:#181920; border:1px solid #2C2D38; color:#D4D4D8; border-radius:4px; padding:2px 7px; font-size:9.5px; font-weight:600; cursor:pointer;" title="${isEn ? 'Send original text without translation (Shortcut: Alt + Enter)' : 'Kirim teks asli bahasa Indonesia tanpa terjemahan (Shortcut: Alt + Enter)'}">
        💬 ${isEn ? 'Send Original' : 'Kirim Asli'}
      </button>
      <button id="MonoChatbarSendNowBtn" tabindex="-1" style="display:inline-flex; align-items:center; gap:3px; background:#1E202B; border:1px solid #363A4F; color:#38BDF8; border-radius:4px; padding:2px 7px; font-size:9.5px; font-weight:600; cursor:pointer;" title="${isEn ? `Send text translated to ${targetLangItem.name} now` : `Kirim teks sebagai terjemahan ke ${targetLangItem.name} sekarang`}">
        🚀 ${isEn ? 'Send Translated' : 'Kirim Translate'}
      </button>
      <button id="MonoChatbarCloseBadgeBtn" tabindex="-1" style="background:transparent; border:none; color:#71717A; cursor:pointer; font-size:11px; padding:0 3px; margin-left:2px;" title="${isEn ? 'Hide pill (Turn off Auto-Translate)' : 'Tutup / Sembunyikan badge (Matikan Auto-Translate)'}">✕</button>
      <span id="MonoChatbarPreviewText" class="mono-trans-preview-text" style="display:none;"></span>
    `;

    badge.addEventListener('mousedown', (e) => {
      // Prevent stealing focus/selection from the Discord chatbox
      e.preventDefault();
    });

    const turnOffTranslator = (e) => {
      e?.preventDefault();
      e?.stopPropagation();
      translatorConfig.autoTranslateOutgoing = false;
      saveTranslatorConfig();
      ensureChatbarTranslateBadge();
      ensureChatbarTranslateActionIcon();
      showVoiceAuditToast({
        badgeColor: '#71717A',
        title: isEn ? 'Auto-Translate Disabled' : 'Auto-Translate Nonaktif',
        detail: isEn ? 'Pill hidden. Normal chat mode active. Press Alt+T or click 🌐 icon in chatbar to re-enable.' : 'Badge disembunyikan. Chat normal aktif. Tekan Alt+T atau klik ikon 🌐 di chatbar untuk menyalakan kembali.',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        channelName: 'Live Chat Translator'
      });
      if (activeTab === 'translator') renderActiveTabContent();
    };

    badge.querySelector('#MonoChatbarToggleBtn')?.addEventListener('click', turnOffTranslator);
    badge.querySelector('#MonoChatbarCloseBadgeBtn')?.addEventListener('click', turnOffTranslator);

    badge.querySelector('#MonoChatbarLangBtn')?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const currIdx = TRANSLATE_LANGUAGES.findIndex(l => l.code === translatorConfig.targetLanguage);
      const nextLang = TRANSLATE_LANGUAGES[(currIdx + 1) % TRANSLATE_LANGUAGES.length];
      translatorConfig.targetLanguage = nextLang.code;
      saveTranslatorConfig();
      ensureChatbarTranslateBadge();
      showVoiceAuditToast({
        badgeColor: '#38BDF8',
        title: isEn ? 'Target Language Changed' : 'Bahasa Tujuan Diubah',
        detail: isEn ? `Target language now: ${nextLang.flag} ${nextLang.name}` : `Target bahasa sekarang: ${nextLang.flag} ${nextLang.name}`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        channelName: 'Live Chat Translator'
      });
      if (activeTab === 'translator') renderActiveTabContent();
    });

    badge.querySelector('#MonoChatbarSendOriginalBtn')?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const editor = document.querySelector('form[class*="form_"] [role="textbox"][contenteditable="true"], [class*="channelTextArea_"] [role="textbox"][contenteditable="true"]');
      const text = getEditorDiscordMarkdown(editor);
      if (text) handleSendMessage(text, false, editor);
    });

    badge.querySelector('#MonoChatbarSendNowBtn')?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const editor = document.querySelector('form[class*="form_"] [role="textbox"][contenteditable="true"], [class*="channelTextArea_"] [role="textbox"][contenteditable="true"]');
      const text = getEditorDiscordMarkdown(editor);
      if (text) handleSendMessage(text, true, editor);
    });

    ensureChatbarTranslateActionIcon();
  }

  function ensureChatbarTranslateActionIcon() {
    const isOutOn = Boolean(translatorConfig.autoTranslateOutgoing);
    const formOrBar = document.querySelector('form[class*="form_"], [class*="channelTextArea_"]');
    if (!formOrBar) return;

    const buttonsBar = formOrBar.querySelector('[class*="buttons_"]');
    if (!buttonsBar) return;

    let iconBtn = document.getElementById('MonoChatbarTranslateActionIcon');
    if (!iconBtn) {
      iconBtn = document.createElement('button');
      iconBtn.id = 'MonoChatbarTranslateActionIcon';
      iconBtn.type = 'button';
      iconBtn.tabIndex = -1;
      buttonsBar.insertBefore(iconBtn, buttonsBar.firstChild);
    }

    const isEn = currentLang === 'en';
    const targetLangItem = TRANSLATE_LANGUAGES.find(l => l.code === translatorConfig.targetLanguage) || TRANSLATE_LANGUAGES[0];
    iconBtn.className = `mono-trans-chat-icon ${isOutOn ? 'active' : ''}`;
    iconBtn.title = isOutOn
      ? (isEn ? `Auto-Translate: ACTIVE (➔ ${targetLangItem.name}) - Click or Alt+T to turn off` : `Auto-Translate: AKTIF (➔ ${targetLangItem.name}) - Klik atau Alt+T untuk matikan/sembunyikan`)
      : (isEn ? 'Auto-Translate: INACTIVE - Click or Alt+T to turn on' : 'Auto-Translate: NONAKTIF - Klik atau Alt+T untuk nyalakan');
    iconBtn.innerHTML = ICONS.translate;

    iconBtn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      translatorConfig.autoTranslateOutgoing = !translatorConfig.autoTranslateOutgoing;
      saveTranslatorConfig();
      ensureChatbarTranslateBadge();
      ensureChatbarTranslateActionIcon();
      showVoiceAuditToast({
        badgeColor: translatorConfig.autoTranslateOutgoing ? '#10B981' : '#71717A',
        title: translatorConfig.autoTranslateOutgoing ? (isEn ? 'Auto-Translate Enabled' : 'Auto-Translate Aktif') : (isEn ? 'Auto-Translate Disabled' : 'Auto-Translate Nonaktif'),
        detail: translatorConfig.autoTranslateOutgoing
          ? (isEn ? `Active! Messages will automatically translate to ${targetLangItem.name}.` : `Badge aktif! Ketikan Indo otomatis di-translate ke ${targetLangItem.name}.`)
          : (isEn ? 'Pill hidden. Normal chat mode active.' : 'Badge dinonaktifkan & disembunyikan. Chat normal aktif.'),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        channelName: 'Live Chat Translator'
      });
      if (activeTab === 'translator') renderActiveTabContent();
    };
  }

  function handleSendTranslatedMessage(rawText) {
    return handleSendMessage(rawText, true);
  }

  let incomingObserverRetryCount = 0;
  let observedMessagesList = null;
  let incomingRetryTimer = null;
  function setupIncomingTranslateObserver() {
    clearTimeout(incomingRetryTimer);
    const enabled = isCurrentUi() && shouldDisplayButton() && translatorConfig.autoTranslateIncoming;
    const messagesList = enabled
      ? document.querySelector('ol[data-list-id="chat-messages"], [class*="messagesWrapper_"]')
      : null;
    if (messagesList && messagesList === observedMessagesList) return;

    incomingTranslateObserver?.disconnect();
    observedMessagesList?.querySelectorAll('[data-mono-auto-translated="processing"]')
      .forEach(el => delete el.dataset.monoAutoTranslated);
    incomingTranslateObserver = null;
    observedMessagesList = messagesList;
    clearTimeout(incomingProcessTimer);
    if (!enabled) {
      incomingObserverRetryCount = 0;
      document.querySelectorAll('.mono-translated-bubble').forEach(bubble => bubble.remove());
      document.querySelectorAll('[data-mono-auto-translated]').forEach(el => delete el.dataset.monoAutoTranslated);
      return;
    }

    if (!messagesList) {
      if (incomingObserverRetryCount++ < 6) incomingRetryTimer = setTimeout(setupIncomingTranslateObserver, 300);
      return;
    }
    incomingObserverRetryCount = 0;

    let isProcessingBatch = false;
    let rerunBatch = false;
    const isTracking = () => incomingTranslateObserver === observer && isCurrentUi() &&
      messagesList.isConnected && translatorConfig.autoTranslateIncoming;
    const processNewMessages = async () => {
      if (!isTracking()) return;
      if (isProcessingBatch) {
        rerunBatch = true;
        return;
      }
      isProcessingBatch = true;
      try {
        const allMsgEls = messagesList.querySelectorAll('[class*="messageContent_"], [id^="message-content-"]');
        const recentMsgEls = Array.from(allMsgEls).slice(-25);

        for (const el of recentMsgEls) {
          if (!isTracking()) break;
          if (el.dataset.monoAutoTranslated) continue;
          const rawText = (el.innerText || '').trim();
          const cleanText = rawText.replace(/\s*\(edited\)\s*$/i, '').trim();
          if (!cleanText || cleanText.length < 2 || cleanText.startsWith('http')) {
            el.dataset.monoAutoTranslated = 'skipped';
            continue;
          }

          if (el.parentElement?.querySelector('.mono-translated-bubble')) {
            el.dataset.monoAutoTranslated = 'true';
            continue;
          }

          el.dataset.monoAutoTranslated = 'processing';

          try {
            // Check if this message is replying to another message
            const msgContainer = el.closest('[class*="message_"], li[id^="chat-messages-"]');
            const repliedMsgEl = msgContainer?.querySelector('[class*="repliedMessage_"]');
            let repliedAuthor = '';
            let repliedText = '';

            if (repliedMsgEl) {
              repliedAuthor = (repliedMsgEl.querySelector('[class*="username_"]')?.innerText || '').replace(/^@/, '').trim();
              const rawRepliedText = (repliedMsgEl.querySelector('[class*="repliedTextContent_"], [class*="repliedTextPreview_"]')?.innerText || '').trim();
              repliedText = rawRepliedText.replace(/\s*\(edited\)\s*$/i, '').trim();
            }

            const transPromises = [performTranslation(cleanText, 'auto', 'id', false)];
            if (repliedText && repliedText.length >= 2 && !repliedText.startsWith('http')) {
              transPromises.push(performTranslation(repliedText, 'auto', 'id', false));
            }

            const [res, repliedRes] = await Promise.all(transPromises);
            if (!isTracking() || !el.isConnected || !messagesList.contains(el)) continue;
            el.dataset.monoAutoTranslated = 'true';

            if (res.detectedSource === 'id' || !res.translatedText || res.translatedText.toLowerCase() === cleanText.toLowerCase()) {
              continue;
            }

            if (el.parentElement?.querySelector('.mono-translated-bubble')) continue;

            const finalReplyText = contextualizeReplyTranslation(res.translatedText, cleanText, repliedText);

            const bubble = document.createElement('div');
            bubble.className = 'mono-translated-bubble';
            const srcLangUpper = escapeHtml(String(res.detectedSource || 'FOREIGN').toUpperCase());

            let replyContextHtml = '';
            if (repliedText && repliedRes?.translatedText) {
              replyContextHtml = `<div style="font-size:10px; color:#A1A1AA; border-left:2px solid #6366F1; padding-left:6px; margin-bottom:4px; line-height:1.35; background:rgba(99,102,241,0.06); padding:3px 6px; border-radius:4px;"><span style="font-weight:600; color:#818CF8;">Membalas @${escapeHtml(repliedAuthor || 'User')}:</span> "${formatTranslatedMessageHtml(repliedRes.translatedText)}"</div>`;
            }

            bubble.innerHTML = `
              <div style="flex:1; min-width:0;">
                <div style="font-size:9.5px; font-weight:700; color:#5865F2; display:flex; align-items:center; gap:4px; margin-bottom:3px;"><span>${ICONS.translate}</span><span>TERJEMAHAN (${srcLangUpper} ➔ ID)</span></div>${replyContextHtml}<div class="mono-trans-body" style="line-height:1.5; color:#F4F4F5; font-size:12px; font-weight:400; white-space:pre-wrap; word-break:break-word;">${replyContextHtml ? '↳ ' : ''}${formatTranslatedMessageHtml(finalReplyText)}</div>
              </div>
              <div style="display:flex; align-items:center; gap:5px; flex-shrink:0; margin-left:8px;">
                <button class="mono-trans-copy-btn" tabindex="-1" style="background:#181922; border:1px solid #272836; border-radius:5px; color:#A1A1AA; cursor:pointer; font-size:10.5px; padding:3px 7px; display:inline-flex; align-items:center; gap:3px; transition:all 0.14s ease;" title="Salin Terjemahan">📋 <span>Salin</span></button>
                <button class="mono-trans-close-btn" tabindex="-1" style="background:transparent; border:none; color:#71717A; cursor:pointer; font-size:13px; padding:2px 5px; border-radius:4px; line-height:1;" title="Tutup">✕</button>
              </div>
            `;

            bubble.querySelector('.mono-trans-close-btn')?.addEventListener('click', (ev) => {
              ev.preventDefault();
              bubble.remove();
            });
            bubble.querySelector('.mono-trans-copy-btn')?.addEventListener('click', async (ev) => {
              ev.preventDefault();
              const btn = bubble.querySelector('.mono-trans-copy-btn');
              try {
                await navigator.clipboard.writeText(finalReplyText);
                if (btn) btn.textContent = '✓ Tersalin';
              } catch (err) {
                if (btn) btn.textContent = 'Gagal menyalin';
              }
              setTimeout(() => { if (btn) btn.innerHTML = '📋 <span>Salin</span>'; }, 1800);
            });

            el.insertAdjacentElement('afterend', bubble);
          } catch (err) {
            if (isTracking()) el.dataset.monoAutoTranslated = 'failed';
          }
        }
      } finally {
        isProcessingBatch = false;
        if (rerunBatch && isTracking()) {
          rerunBatch = false;
          clearTimeout(incomingProcessTimer);
          incomingProcessTimer = setTimeout(processNewMessages, 120);
        }
      }
    };

    const messageSelector = '[class*="messageContent_"], [id^="message-content-"]';
    const observer = new MutationObserver((mutations) => {
      const hasAddedNodes = mutations.some(m => {
        for (const n of m.addedNodes) {
          if (n.nodeType === 1 && !n.closest('.mono-translated-bubble') &&
              (n.matches(messageSelector) || n.querySelector(messageSelector))) return true;
        }
        return false;
      });
      if (!hasAddedNodes) return;

      clearTimeout(incomingProcessTimer);
      incomingProcessTimer = setTimeout(processNewMessages, 100);
    });

    incomingTranslateObserver = observer;
    observer.observe(messagesList, {
      childList: true,
      subtree: true
    });
    processNewMessages();
  }

  // ============================================================================
  // IN-CHAT CONTEXTUAL TOOLS: INSTANT TRANSLATOR & 1-CLICK MEDIA SAVER
  // ============================================================================
  function setupInChatContextualTools() {
    if (window.__MONO_INCHAT_HOOKED__) {
      ensureChatbarTranslateBadge();
      ensureChatbarTranslateActionIcon();
      setupIncomingTranslateObserver();
      return;
    }
    window.__MONO_INCHAT_HOOKED__ = true;
    ensureChatbarTranslateActionIcon();

    // Shortcut Alt + T to toggle Auto-Translate instantly from anywhere
    document.addEventListener('keydown', (e) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 't' || e.key === 'T')) {
        e.preventDefault();
        e.stopPropagation();
        translatorConfig.autoTranslateOutgoing = !translatorConfig.autoTranslateOutgoing;
        saveTranslatorConfig();
        ensureChatbarTranslateBadge();
        ensureChatbarTranslateActionIcon();
        const isEn = currentLang === 'en';
        const targetLangItem = TRANSLATE_LANGUAGES.find(l => l.code === translatorConfig.targetLanguage) || TRANSLATE_LANGUAGES[0];
        showVoiceAuditToast({
          badgeColor: translatorConfig.autoTranslateOutgoing ? '#10B981' : '#71717A',
          title: translatorConfig.autoTranslateOutgoing ? (isEn ? 'Auto-Translate Enabled' : 'Auto-Translate Aktif') : (isEn ? 'Auto-Translate Disabled' : 'Auto-Translate Nonaktif'),
          detail: translatorConfig.autoTranslateOutgoing
            ? (isEn ? `Active (Alt+T)! Outgoing messages will auto-translate to ${targetLangItem.name}.` : `Badge aktif (Alt+T)! Ketikan otomatis di-translate ke ${targetLangItem.name}.`)
            : (isEn ? 'Pill hidden (Alt+T). Normal chat mode active.' : 'Badge dinonaktifkan & disembunyikan (Alt+T). Mode chat normal.'),
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          channelName: 'Live Chat Translator'
        });
        if (activeTab === 'translator') renderActiveTabContent();
      }
    });

    // 1. Smart Enter & Alt+Enter Key Interception (Reliable Native Sending & Auto-Translate)
    document.addEventListener('keydown', async (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
        const editor = document.activeElement?.closest('[role="textbox"][contenteditable="true"]');
        if (!editor) return;

        // Only intercept main channel chatbox (never message edit or search modals)
        const channelTextArea = editor.closest('[class*="channelTextArea_"], form[class*="form_"]');
        if (!channelTextArea) return;

        // Skip if Discord autocomplete popup is active (mention, emoji, slash cmd)
        const hasAutocomplete = Boolean(document.querySelector('[class*="autocomplete_"], [class*="autocompleteAttached_"]'));
        if (hasAutocomplete) return;

        const isOutOn = Boolean(translatorConfig.autoTranslateOutgoing);
        const isAlt = Boolean(e.altKey);

        // CRITICAL FIX: If Auto-Translate is OFF and user did NOT press Alt (normal message):
        // NEVER intercept! Let Discord's native sender handle mentions/tags, replies, uploads, and emojis!
        if (!isOutOn && !isAlt) {
          return;
        }

        // If user has pending file/image uploads and did not explicitly press Alt+Enter, let Discord send attachments natively
        if (!isAlt && channelTextArea.querySelector('[class*="upload_"], [class*="channelAttachmentArea_"]')) {
          return;
        }

        const rawText = getEditorDiscordMarkdown(editor);
        // Skip empty or slash commands (/help, /ban, /play) so Discord can execute them
        if (!rawText || rawText.startsWith('/')) return;

        // When Auto-Translate is ON:
        //   Enter (isAlt=false) -> shouldTranslate = true
        //   Alt + Enter (isAlt=true) -> shouldTranslate = false (send original Indonesian text)
        // When Auto-Translate is OFF:
        //   Alt + Enter (isAlt=true) -> shouldTranslate = true (translate on demand)
        const shouldTranslate = isOutOn ? !isAlt : isAlt;

        // Intercept Enter cleanly
        e.preventDefault();
        e.stopPropagation();

        if (isSendingTranslated) return; // Prevent duplicate Enter spam while in flight
        handleSendMessage(rawText, shouldTranslate, editor);
      }
    }, true);

    // Debounce translation previews until the user pauses typing.
    document.addEventListener('input', (e) => {
      if (!translatorConfig.autoTranslateOutgoing || !translatorConfig.livePreviewInChatbar || e.isComposing) return;
      const editor = e.target?.closest?.('[role="textbox"][contenteditable="true"]');
      if (!editor) return;

      clearTimeout(sentNoticeTimer);
      clearTimeout(previewDebounceTimer);

      const rawText = getEditorDiscordMarkdown(editor);
      const previewEl = document.getElementById('MonoChatbarPreviewText');

      if (!rawText || rawText.startsWith('/') || rawText.length < 2) {
        if (previewEl) previewEl.style.display = 'none';
        lastPreTranslated = { raw: '', translated: '', targetLang: '' };
        return;
      }

      if (rawText.startsWith(', ') || rawText.startsWith('. ') || rawText.startsWith('!id ') || rawText.startsWith('//')) {
        if (translatorConfig.livePreviewInChatbar && previewEl) {
          previewEl.style.display = 'inline';
          previewEl.textContent = '💬 Kirim Asli (Bahasa Indonesia)';
        }
        lastPreTranslated = { raw: '', translated: '', targetLang: '' };
        return;
      }

      const targetLang = translatorConfig.targetLanguage;
      previewDebounceTimer = setTimeout(async () => {
        if (translatorConfig.livePreviewInChatbar && previewEl) {
          previewEl.style.display = 'inline';
          previewEl.textContent = '↳ Menerjemahkan...';
        }

        const tagMap = [];
        const masked = rawText.replace(/<(@[!&]?|#|a?:[a-zA-Z0-9_]+:)\d+>/g, (m) => {
          const ph = `⟦TAG${tagMap.length}⟧`;
          tagMap.push(m);
          return ph;
        });

        const res = await performTranslation(masked, 'auto', targetLang, true);
        let out = res.translatedText || masked;
        tagMap.forEach((tag, idx) => {
          out = out.replace(new RegExp(`⟦\\s*TAG${idx}\\s*⟧`, 'gi'), tag);
        });

        if (out && editor.isConnected && translatorConfig.autoTranslateOutgoing &&
            translatorConfig.livePreviewInChatbar && translatorConfig.targetLanguage === targetLang &&
            getEditorDiscordMarkdown(editor) === rawText) {
          lastPreTranslated = {
            raw: rawText,
            translated: out,
            targetLang
          };
          if (translatorConfig.livePreviewInChatbar && previewEl) {
            previewEl.textContent = '↳ "' + out + '"';
          }
        }
      }, 400);
    });

    // 3. Alt + Click pada teks pesan untuk translate instan manual
    document.addEventListener('click', (e) => {
      if (e.altKey) {
        const msgEl = e.target.closest('[class*="messageContent_"], [id^="message-content-"]');
        if (msgEl) {
          e.preventDefault();
          e.stopPropagation();
          translateMessageElement(msgEl);
        }
      }
    });

    // 4. Hover pada media untuk download instan
    document.addEventListener('mouseover', (e) => {
      const mediaWrapper = e.target.closest('[class*="imageWrapper_"], [class*="mediaAttachmentsContainer_"]');
      if (mediaWrapper && !mediaWrapper.querySelector('.mono-media-saver-btn')) {
        const img = mediaWrapper.querySelector('img');
        const video = mediaWrapper.querySelector('video');
        const mediaSrc = img?.src || video?.src;
        if (mediaSrc && !mediaSrc.startsWith('data:')) {
          const btn = document.createElement('button');
          btn.className = 'mono-media-saver-btn';
          btn.innerHTML = `${ICONS.download} <span>Simpan</span>`;
          btn.title = 'Unduh media ini langsung ke PC';
          btn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            ev.preventDefault();
            btn.innerHTML = `${ICONS.download} <span>Menyimpan...</span>`;
            downloadSoundboardFile({ name: 'discord_media', url: mediaSrc }).then((downloaded) => {
              btn.innerHTML = downloaded ? `${ICONS.download} <span>Tersimpan</span>` : `${ICONS.download} <span>Coba Lagi</span>`;
              setTimeout(() => {
                btn.innerHTML = `${ICONS.download} <span>Simpan</span>`;
              }, 2000);
            });
          });
          mediaWrapper.style.position = 'relative';
          mediaWrapper.appendChild(btn);
        }
      }
    });

    ensureChatbarTranslateBadge();
    setupIncomingTranslateObserver();
  }

  async function translateMessageElement(msgEl) {
    if (!msgEl) return;
    const existingBubble = msgEl.parentElement?.querySelector('.mono-translated-bubble');
    if (existingBubble) {
      existingBubble.remove();
      return;
    }

    const rawText = (msgEl.innerText || '').trim();
    const cleanText = rawText.replace(/\s*\(edited\)\s*$/i, '').trim();
    if (!cleanText || cleanText.length < 2) return;

    const loadingBubble = document.createElement('div');
    loadingBubble.className = 'mono-translated-bubble';
    loadingBubble.innerHTML = `<span style="color:#71717A; font-size:11px;">Menerjemahkan ke Bahasa Indonesia...</span>`;
    msgEl.insertAdjacentElement('afterend', loadingBubble);

    try {
      const res = await performTranslation(cleanText, 'auto', 'id', false);
      const translatedText = res.translatedText;
      const srcLangUpper = (res.detectedSource || 'FOREIGN').toUpperCase();

      loadingBubble.innerHTML = `
        <div style="flex:1; min-width:0;">
          <div style="font-size:9.5px; font-weight:700; color:#5865F2; display:flex; align-items:center; gap:4px; margin-bottom:3px;"><span>${ICONS.translate}</span><span>TERJEMAHAN (${srcLangUpper} ➔ ID)</span></div><div class="mono-trans-body" style="line-height:1.5; color:#F4F4F5; font-size:12px; font-weight:400; white-space:pre-wrap; word-break:break-word;">${formatTranslatedMessageHtml(translatedText)}</div>
        </div>
        <div style="display:flex; align-items:center; gap:5px; flex-shrink:0; margin-left:8px;">
          <button class="mono-trans-copy-btn" style="background:#181922; border:1px solid #272836; border-radius:5px; color:#A1A1AA; cursor:pointer; font-size:10.5px; padding:3px 7px; display:inline-flex; align-items:center; gap:3px; transition:all 0.14s ease;" title="Salin Terjemahan">📋 <span>Salin</span></button>
          <button class="mono-trans-close-btn" style="background:transparent; border:none; color:#71717A; cursor:pointer; font-size:13px; padding:2px 5px; border-radius:4px; line-height:1;" title="Tutup">✕</button>
        </div>
      `;

      loadingBubble.querySelector('.mono-trans-close-btn')?.addEventListener('click', () => {
        loadingBubble.remove();
      });

      loadingBubble.querySelector('.mono-trans-copy-btn')?.addEventListener('click', () => {
        navigator.clipboard.writeText(translatedText);
        const btn = loadingBubble.querySelector('.mono-trans-copy-btn');
        if (btn) btn.innerHTML = '✓ <span>Tersalin</span>';
        setTimeout(() => { if (btn) btn.innerHTML = '📋 <span>Salin</span>'; }, 1800);
      });
    } catch (e) {
      loadingBubble.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; width:100%;">
          <span style="color:#F87171; font-size:11px;">Gagal terhubung ke layanan terjemahan.</span>
          <button class="mono-trans-retry-btn" style="background:#27272A; border:1px solid #3F3F46; border-radius:4px; color:#F4F4F5; font-size:9.5px; padding:2px 6px; cursor:pointer;">Coba Lagi</button>
        </div>
      `;
      loadingBubble.querySelector('.mono-trans-retry-btn')?.addEventListener('click', () => {
        loadingBubble.remove();
        translateMessageElement(msgEl);
      });
    }
  }

  // ============================================================================
  // MESSAGE LISTENERS FROM TOOLKIT ENGINE
  // ============================================================================
  let activeRunId = 0;

  if (window.__MONO_UI_MSG_LISTENER__) {
    try { window.removeEventListener('message', window.__MONO_UI_MSG_LISTENER__); } catch (e) {}
  }

  let loggerRenderTimer = null;
  function scheduleLoggerRender() {
    if (loggerRenderTimer !== null || activeTab !== 'logger' || !isPanelExpanded || isUiHidden) return;
    loggerRenderTimer = setTimeout(() => {
      loggerRenderTimer = null;
      if (isCurrentUi() && activeTab === 'logger' && isPanelExpanded && !isUiHidden) renderActiveTabContent();
    }, 150);
  }

  const onWindowUiMessage = ({ source, data }) => {
    if (!isCurrentUi() || source !== window || !data) return;

    if (data.prefix === 'DISCORD_TOOLKIT_ENGINE') {
      const { type, payload } = data;
      if (type === 'TOOLKIT_READY') {
        if (shouldDisplayButton()) sendToToolkit('INIT_TOOLKIT');
      } else if (type === 'TOOLKIT_STATE') {
        if (payload.settings) toolkitSettings = { ...toolkitSettings, ...payload.settings };
        if (payload.activeChannel) activeChannelInfo = { ...activeChannelInfo, ...payload.activeChannel };
        if (Array.isArray(payload.logs)) loggerEvents = payload.logs;
        if (Array.isArray(payload.savedMedia)) savedMediaList = payload.savedMedia;
        if (Array.isArray(payload.voiceAuditLogs)) voiceAuditLogs = payload.voiceAuditLogs;
        if (isPanelExpanded && ['logger', 'stealth'].includes(activeTab)) renderActiveTabContent();
      } else if (type === 'CHANNEL_INFO') {
        activeChannelInfo = { ...activeChannelInfo, ...(payload || {}) };
        const chEl = document.getElementById('daq-cleaner-channel-label');
        if (chEl) chEl.textContent = activeChannelInfo.label;
        const badgeEl = document.getElementById('daq-cleaner-channel-badge');
        if (badgeEl) {
          const isDm = Boolean(activeChannelInfo.isDm);
          badgeEl.textContent = isDm ? 'DM' : 'SERVER';
          badgeEl.style.background = isDm ? 'rgba(167, 139, 250, 0.15)' : 'rgba(56, 189, 248, 0.15)';
          badgeEl.style.color = isDm ? '#C4B5FD' : '#7DD3FC';
        }
        const autoCloseWrap = document.getElementById('daq-cleaner-autoclose-wrap');
        if (autoCloseWrap) {
          autoCloseWrap.style.display = activeChannelInfo.isDm ? 'flex' : 'none';
        }
        const gEl = document.getElementById('daq-architect-guild-label');
        if (gEl) gEl.textContent = activeChannelInfo.guildName;
      } else if (type === 'DM_LIST') {
        dmListCache = Array.isArray(payload) ? payload : [];
        if (activeTab === 'cleaner' && activeCleanerSubTab === 'dm') {
          updateDmSelectOptions();
        }
      } else if (type === 'PURGE_STATUS') {
        purgeState = { ...purgeState, ...payload };
        if (activeTab === 'cleaner') {
          const statusEl = document.getElementById('daq-purge-status-text');
          const barEl = document.getElementById('daq-purge-bar');
          const startBtn = document.getElementById('daq-start-purge');
          const stopBtn = document.getElementById('daq-stop-purge');

          if (statusEl) statusEl.textContent = purgeState.text;
          if (barEl) {
            const pct = purgeState.target > 0 ? Math.min(100, Math.floor((purgeState.deleted / purgeState.target) * 100)) : 0;
            barEl.style.width = `${pct}%`;
          }

          if (startBtn && stopBtn) {
            if (purgeState.running) {
              startBtn.style.opacity = '0.5';
              startBtn.style.pointerEvents = 'none';
              stopBtn.style.display = 'inline-flex';
            } else {
              startBtn.style.opacity = '1';
              startBtn.style.pointerEvents = 'auto';
              stopBtn.style.display = 'none';
              if (activeCleanerSubTab === 'dm') {
                startBtn.textContent = selectedDmTarget === 'all' ? 'Mulai Mass Purge Semua DM' : 'Mulai Hapus Pesan DM';
              } else {
                startBtn.textContent = 'Mulai Hapus Pesan';
              }
            }
          }
        }
      } else if (type === 'CHAT_SEND_RESULT') {
        finishChatSend(payload);
      } else if (type === 'EMOJI_LIST') {
        emojiCacheList = Array.isArray(payload) ? payload : [];
        if (activeTab === 'nitro' && activeNitroSubTab === 'emoji') renderActiveTabContent();
      } else if (type === 'EMOJI_SENT') {
        nitroStatusText = payload?.success
          ? `Emoji :${payload.name}: berhasil dikirim ke chat.`
          : (payload?.error || 'Gagal mengirim emoji.');
        const st = document.getElementById('daq-nitro-status');
        if (st) st.textContent = nitroStatusText;
      } else if (type === 'SOUNDBOARD_LIST') {
        soundboardCacheList = Array.isArray(payload) ? payload : [];
        soundboardStatusText = soundboardCacheList.length > 0
          ? `${soundboardCacheList.length} suara soundboard siap diputar atau diunduh.`
          : 'Tidak ada soundboard kustom di server ini.';
        if (activeTab === 'nitro' && activeNitroSubTab === 'soundboard') renderActiveTabContent();
      } else if (type === 'SOUNDBOARD_SENT') {
        soundboardStatusText = payload?.success
          ? `Audio "${payload.name}" berhasil dikirim ke chat.`
          : (payload?.error || 'Gagal mengirim audio.');
        const st = document.getElementById('daq-soundboard-status');
        if (st) st.textContent = soundboardStatusText;
      } else if (type === 'WEBHOOK_CREATED') {
        if (payload?.success && payload.webhookUrl) {
          embedForm.webhookUrl = payload.webhookUrl;
          embedForm.statusText = `Webhook "${payload.name}" siap digunakan.`;
        } else {
          embedForm.statusText = payload?.error || 'Gagal membuat Webhook otomatis.';
        }
        if (activeTab === 'server' && activeServerSubTab === 'embed') renderActiveTabContent();
      } else if (type === 'EMBED_SENT') {
        if (payload?.success) {
          if (payload.webhookUrl) embedForm.webhookUrl = payload.webhookUrl;
          embedForm.statusText = 'Embed berhasil dikirim ke channel!';
        } else {
          embedForm.statusText = payload?.error || 'Gagal mengirim Embed.';
        }
        const st = document.getElementById('daq-emb-status');
        if (st) st.textContent = embedForm.statusText;
      } else if (type === 'ARCHITECT_STATUS') {
        const wasRunning = architectState.running;
        architectState = { ...architectState, ...payload };
        if (activeTab === 'server' && activeServerSubTab === 'architect') {
          const statusEl = document.getElementById('daq-architect-status-text');
          const barEl = document.getElementById('daq-architect-bar');
          if (statusEl && barEl && wasRunning === architectState.running) {
            statusEl.textContent = architectState.text;
            const pct = architectState.total > 0 ? Math.min(100, Math.floor((architectState.progress / architectState.total) * 100)) : 0;
            barEl.style.width = `${pct}%`;
          } else {
            renderActiveTabContent();
          }
        }
      } else if (type === 'SERVER_PERMISSIONS_LOCKED') {
        const ok = Boolean(payload?.ok);
        const isEn = currentLang === 'en';
        showVoiceAuditToast({
          badgeColor: ok ? '#10B981' : '#EF4444',
          title: ok ? (isEn ? 'Permissions Locked' : 'Permission Terkunci') : (isEn ? 'Lock Failed' : 'Gagal Mengunci'),
          detail: ok ? (isEn ? 'Base @everyone permissions locked successfully!' : (payload?.message || 'Base permission @everyone berhasil dikunci!')) : (payload?.error || (isEn ? 'Failed to lock permissions.' : 'Gagal mengunci permission.')),
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          channelName: 'Server Security Architect'
        });
        renderActiveTabContent();
      } else if (type === 'LOGGER_EVENT') {
        if (payload) {
          loggerEvents.unshift(payload);
          if (loggerEvents.length > 50) loggerEvents.pop();
          scheduleLoggerRender();
        }
      } else if (type === 'MEDIA_SAVED') {
        if (payload) {
          savedMediaList.unshift(payload);
          if (savedMediaList.length > 25) savedMediaList.pop();
          scheduleLoggerRender();
        }
      } else if (type === 'VOICE_AUDIT_EVENT') {
        if (payload) {
          voiceAuditLogs.unshift(payload);
          if (voiceAuditLogs.length > 30) voiceAuditLogs.pop();
          showVoiceAuditToast(payload);
          scheduleLoggerRender();
        }
      } else if (type === 'URL_INSPECTION_RESULT') {
        urlInspectionResult = payload;
        isInspectingUrl = false;
        if (activeTab === 'stealth') renderActiveTabContent();
      } else if (type === 'GHOST_PING_ALERT') {
        if (payload) {
          showGhostPingToast(payload);
        }
      } else if (type === 'LOGS_CLEARED') {
        loggerEvents = [];
        savedMediaList = [];
        voiceAuditLogs = [];
        if (activeTab === 'logger') renderActiveTabContent();
      } else if (type === 'SAFEGUARD_ALERT') {
        if (payload) {
          const isEn = currentLang === 'en';
          showVoiceAuditToast({
            title: payload.title || 'Safeguard Alert',
            detail: payload.detail || (isEn ? 'Operation halted to protect account security.' : 'Operasi dihentikan demi mengamankan akun.'),
            badgeColor: '#EF4444',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            channelName: 'MONO Safeguard Engine'
          });
        }
      } else if (type === 'RAM_CLEANED') {
        const isEn = currentLang === 'en';
        showVoiceAuditToast({
          title: isEn ? 'Caches Cleared' : 'Cache Dibersihkan',
          detail: payload.afterMB > 0 ? `JS heap: ${payload.afterMB} MB` : (isEn ? 'Local caches cleared.' : 'Cache lokal dikosongkan.'),
          badgeColor: '#10B981',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          channelName: 'Memory Guard'
        });
        const heapEl = document.getElementById('daq-heap-status');
        if (heapEl && typeof performance !== 'undefined' && performance.memory) {
          heapEl.textContent = `${Math.round(performance.memory.usedJSHeapSize / 1048576)} MB / ${Math.round(performance.memory.totalJSHeapSize / 1048576)} MB`;
        }
      } else if (type === 'FACTORY_RESET_COMPLETE') {
        isStreamerMaskActive = false;
        streamerMaskConfig.active = false;
        applyMaskClassesToBody();
        applyCustomDiscordTheme('default');
        translatorConfig.autoTranslateOutgoing = false;
        translatorConfig.autoTranslateIncoming = false;
        ensureChatbarTranslateBadge();
        setupIncomingTranslateObserver();
        const isEn = currentLang === 'en';
        showVoiceAuditToast({
          title: isEn ? 'Configuration Reset Complete' : 'Reset Konfigurasi Selesai',
          detail: isEn ? 'All MONO Toolkit settings and cache have been restored to factory defaults.' : 'Seluruh pengaturan & data MONO Toolkit telah dikembalikan ke bawaan awal.',
          badgeColor: '#10B981',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          channelName: isEn ? 'Maintenance Center' : 'Pusat Pemeliharaan'
        });
        renderActiveTabContent();
      } else if (type === 'DESKTOP_UNINSTALL_COMPLETE') {
        const isEn = currentLang === 'en';
        if (payload?.success) {
          removeElements();
          showVoiceAuditToast({
            title: isEn ? 'MONO Toolkit Cleanly Uninstalled' : 'MONO Toolkit Dicopot Bersih',
            detail: isEn ? 'Hooks removed from Discord Desktop. Please Quit Discord and relaunch.' : 'Hook telah dibersihkan dari Discord Desktop. Silakan Quit Discord lalu buka kembali.',
            badgeColor: '#F59E0B',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            channelName: 'Uninstaller'
          });
        } else {
          showVoiceAuditToast({
            title: isEn ? 'Uninstall Unavailable Here' : 'Copot Otomatis Tidak Tersedia',
            detail: isEn ? 'Run COPOT-MONO-TOOLKIT.bat or COPOT-DARI-DISCORD-APP.bat to uninstall cleanly.' : 'Jalankan COPOT-MONO-TOOLKIT.bat atau COPOT-DARI-DISCORD-APP.bat untuk mencopot secara bersih.',
            badgeColor: '#EF4444',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            channelName: 'Uninstaller'
          });
        }
      } else if (type === 'BACKUP_PROGRESS') {
        chatBackupState.running = true;
        chatBackupState.text = payload?.text || (currentLang === 'en' ? 'Processing backup...' : 'Memproses backup...');
        chatBackupState.scanned = payload?.scanned || 0;
        chatBackupState.total = payload?.total || 100;
        if (activePillar === 'tools' && activeTab === 'backup') {
          const statusText = document.getElementById('daq-backup-status-text');
          const progressBar = document.getElementById('daq-backup-progress-bar');
          if (statusText) statusText.textContent = chatBackupState.text;
          if (progressBar) {
            const pct = chatBackupState.total > 0 ? Math.min(100, Math.floor((chatBackupState.scanned / chatBackupState.total) * 100)) : 0;
            progressBar.style.width = `${pct}%`;
          }
        }
      } else if (type === 'BACKUP_COMPLETE') {
        chatBackupState.running = false;
        const isEn = currentLang === 'en';
        if (payload?.success && payload?.fileContent) {
          const mime = payload.format === 'txt' ? 'text/plain;charset=utf-8' : (payload.format === 'json' ? 'application/json' : 'text/html;charset=utf-8');
          downloadBackupFile(payload.fileName, payload.fileContent, mime);
          showVoiceAuditToast({
            title: isEn ? 'Chat Backup Complete' : 'Backup Obrolan Berhasil',
            detail: isEn ? `${payload.messageCount} messages saved in ${payload.fileName}` : `${payload.messageCount} pesan tersimpan di ${payload.fileName}`,
            badgeColor: '#10B981',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            channelName: 'Chat Exporter'
          });
        } else {
          showVoiceAuditToast({
            title: isEn ? 'Backup Failed' : 'Backup Gagal',
            detail: payload?.error || (isEn ? 'An error occurred while backing up chat.' : 'Terjadi kesalahan saat mencadangkan obrolan.'),
            badgeColor: '#EF4444',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            channelName: 'Chat Exporter'
          });
        }
        if (activePillar === 'tools' && activeTab === 'backup') {
          renderActiveTabContent();
        }
      } else if (type === 'OTA_CHECK_RESULT') {
        const isEn = currentLang === 'en';
        const badge = document.getElementById('daq-ota-status-badge');
        if (payload?.disabled || payload?.inProgress) {
          const status = payload.disabled
            ? (isEn ? 'OTA DISABLED' : 'OTA NONAKTIF')
            : (isEn ? 'CHECKING FOR UPDATES' : 'MEMERIKSA PEMBARUAN');
          if (badge) {
            badge.textContent = `v${getAppVersion()} • ${status}`;
            badge.style.color = '#F59E0B';
          }
          return;
        }
        if (badge) {
          if (payload?.hasUpdate) {
            badge.textContent = `v${payload.version || getAppVersion()} • ${isEn ? 'UPDATE INJECTED' : 'UPDATE TERSUNTIK'}`;
            badge.style.color = '#38BDF8';
          } else if (payload?.error) {
            badge.textContent = `v${getAppVersion()} • ${isEn ? 'UPDATE FAILED' : 'PEMBARUAN GAGAL'}`;
            badge.style.color = '#F59E0B';
          } else {
            badge.textContent = `v${getAppVersion()} • ${isEn ? 'UP TO DATE' : 'VERSI TERBARU'}`;
            badge.style.color = '#10B981';
          }
        }

        if (payload?.hasUpdate) {
          showOtaUpdateToast(payload);
        } else {
          showVoiceAuditToast({
            badgeColor: payload?.error ? '#F59E0B' : '#10B981',
            title: payload?.error
              ? (isEn ? 'Update Failed' : 'Pembaruan Gagal')
              : (isEn ? 'Up to Date' : 'Versi Terbaru'),
            detail: payload?.error
              ? (isEn ? 'Check the desktop log for details.' : 'Lihat log desktop untuk detail.')
              : (isEn ? `MONO Toolkit is up to date (Build ${payload?.localBuild || getAppBuild()}). No new patch.` : `MONO Toolkit sudah versi terbaru (Build ${payload?.localBuild || getAppBuild()}). Tidak ada patch baru.`),
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            channelName: 'MONO OTA Engine'
          });
        }
      }
    }

    // 3. MONO OTA Engine Direct Window Broadcast
    if (data.prefix === 'MONO_OTA_ENGINE') {
      if (data.type === 'OTA_UPDATE_READY' && data.payload) {
        showOtaUpdateToast(data.payload);
      }
    }
  };
  window.__MONO_UI_MSG_LISTENER__ = onWindowUiMessage;
  window.addEventListener('message', onWindowUiMessage);

  if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (!isCurrentUi()) return false;
      if (request.action === 'openMonoPanel' && shouldDisplayButton()) {
        if (isUiHidden) setUiHidden(false);
        if (!isPanelExpanded) togglePanel();
        sendResponse({ success: true });
        return true;
      }
    });
  }

  function removeElements() {
    const existingButton = document.getElementById('MonoToolkitButton');
    if (existingButton) existingButton.remove();
    const existingPanel = document.getElementById('MonoToolkitPanel');
    if (existingPanel) existingPanel.remove();
    const existingEdge = document.getElementById('MonoToolkitRestoreEdge');
    if (existingEdge) existingEdge.remove();
    expandButtonReference = null;
  }

  function togglePanel() {
    isPanelExpanded = !isPanelExpanded;
    if (expandButtonReference) {
      expandButtonReference.style.transform = isPanelExpanded ? 'rotate(180deg)' : 'rotate(0deg)';
    }
    let panel = document.getElementById('MonoToolkitPanel');
    if (isPanelExpanded) {
      if (!panel) {
        createExpandedPanel();
        panel = document.getElementById('MonoToolkitPanel');
      } else if (activeTab === 'logger' || activeTab === 'nitro') {
        renderActiveTabContent();
      }
      if (panel) {
        panel.style.display = 'flex';
        applyDynamicPositions();

      }
    } else {
      if (panel) {
        panel.style.display = 'none';
      }
    }
  }

  function init() {
    if (!document.body) {
      setTimeout(init, 100);
      return;
    }

    if (window.__MONO_UI_OBSERVER__) {
      try { window.__MONO_UI_OBSERVER__.disconnect(); } catch (e) {}
    }

    removeElements();
    const oldStyle = document.getElementById('MonoToolkitStyles');
    if (oldStyle) oldStyle.remove();

    createToolkitButton();
    setupInChatContextualTools();

    // Reuse route hooks after engine/UI remounts in the same document.
    let lastUrl = window.location.href;
    let routeTimer = null;
    let refreshChatToolsTimer = null;
    const checkRouteAndState = () => {
      if (!isCurrentUi()) return;
      const currentUrl = window.location.href;
      if (currentUrl !== lastUrl) {
        const guildChanged = new URL(currentUrl).pathname.split('/')[2] !== new URL(lastUrl).pathname.split('/')[2];
        lastUrl = currentUrl;
        if (guildChanged) {
          initialSoundboardLoadRequested = false;
          soundboardCacheList = [];
          soundboardStatusText = '';
          if (isPanelExpanded && activeTab === 'nitro' && activeNitroSubTab === 'soundboard') renderActiveTabContent();
        }
        if (isPanelExpanded && (activeTab === 'cleaner' || activeTab === 'server')) {
          sendToToolkit('GET_CHANNEL_INFO');
        }
        clearTimeout(refreshChatToolsTimer);
        refreshChatToolsTimer = setTimeout(() => {
          if (!isCurrentUi() || !shouldDisplayButton()) return;
          ensureChatbarTranslateBadge();
          ensureChatbarTranslateActionIcon();
          setupIncomingTranslateObserver();
        }, 300);
      }
      if (shouldDisplayButton()) {
        if (!document.getElementById('MonoToolkitButton')) {
          createToolkitButton();
          setupInChatContextualTools();
        }
        if (!isUiHidden && isPanelExpanded) {
          let p = document.getElementById('MonoToolkitPanel');
          if (!p) {
            createExpandedPanel();
          } else {
            p.style.display = 'flex';
          }
        }
      } else {
        removeElements();
        if (incomingTranslateObserver) setupIncomingTranslateObserver();
      }
    };

    const queueRouteRefresh = () => {
      clearTimeout(routeTimer);
      routeTimer = setTimeout(checkRouteAndState, 50);
    };
    const previousRouteRefresh = window.__MONO_UI_ROUTE_NOTIFY__;
    if (previousRouteRefresh) {
      window.removeEventListener('popstate', previousRouteRefresh);
      window.removeEventListener('hashchange', previousRouteRefresh);
    }
    window.__MONO_UI_ROUTE_NOTIFY__ = queueRouteRefresh;
    if (!window.__MONO_HISTORY_HOOKED__) {
      window.__MONO_HISTORY_HOOKED__ = true;
      const origPush = history.pushState;
      const origReplace = history.replaceState;
      history.pushState = function() {
        const result = origPush.apply(this, arguments);
        window.__MONO_UI_ROUTE_NOTIFY__?.();
        return result;
      };
      history.replaceState = function() {
        const result = origReplace.apply(this, arguments);
        window.__MONO_UI_ROUTE_NOTIFY__?.();
        return result;
      };
    }
    window.addEventListener('popstate', queueRouteRefresh);
    window.addEventListener('hashchange', queueRouteRefresh);

    // Direct Child Observer on document.body (subtree: false -> Ignores all chat typing, scrolling & reactions inside #app-mount)
    let observerPending = false;
    const observer = new MutationObserver(() => {
      if (observerPending) return;
      observerPending = true;
      setTimeout(() => {
        observerPending = false;
        checkRouteAndState();
      }, 500);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: false // CRITICAL: NEVER observe subtree of Discord app to eliminate typing/scrolling lag
    });
    window.__MONO_UI_OBSERVER__ = observer;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
