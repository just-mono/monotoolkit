/**
 * MONO Toolkit Engine (MAIN World) - v0.45
 * Lightweight, Low-RAM/CPU Productivity Engine for:
 * 1. One-Click Message Cleaner / Purger (Dual-Engine API + 4-Layer Session Resolver)
 * 2. Custom Emoji & Sticker Preview + Audio Soundboard Downloader
 * 3. Message Audit & Mention History (Pre-Dispatch Anti-Delete & Edit History)
 * 4. Auto Setup Server (Server Architect) + Webhook Embed Studio
 * 5. Stealth & Privacy Mode (Silent Typing, Anti-Science, Keep Deleted in DOM, Presence Cloak)
 */

(function() {
  'use strict';

  const ENGINE_VERSION = '2.2.0';
  const INSTANCE_ID = `${Date.now()}_${Math.random().toString(36).slice(2)}`;
  window.__MONO_TOOLKIT_VERSION__ = ENGINE_VERSION;
  window.__MONO_TOOLKIT_INSTANCE__ = INSTANCE_ID;
  window.__DAQ_TOOLKIT_INITIALIZED__ = true;

  const isCurrentInstance = () => window.__MONO_TOOLKIT_INSTANCE__ === INSTANCE_ID;
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const rnd = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

  const defaultSettings = {
    customEmojiRender: true,
    loggerEnabled: true,
    ghostPingAlert: true,
    keepDeletedInDom: true,
    silentTyping: true,
    blockScience: true,
    cloakActivity: false,
    safeLinkShield: true,
    antiPhishingShield: true
  };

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

  let settings = { ...defaultSettings };
  try {
    const saved = monoStorage.getItem('mono_toolkit_settings_v2');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.customEmojiRender === undefined) {
        parsed.customEmojiRender = true;
      }
      if (parsed.safeLinkShield === undefined) {
        parsed.safeLinkShield = true;
      }
      settings = { ...defaultSettings, ...parsed };
    }
  } catch (e) {}

  function saveSettings() {
    try {
      monoStorage.setItem('mono_toolkit_settings_v2', JSON.stringify(settings));
    } catch (e) {}
  }

  function emitToUI(type, payload) {
    if (!isCurrentInstance()) return;
    try {
      window.postMessage({
        prefix: 'DISCORD_TOOLKIT_ENGINE',
        type,
        payload
      }, '*');
    } catch (e) {}
  }

  function invokeDesktopIpc(channel, arg = undefined) {
    if (typeof window !== 'undefined' && window.require) {
      try {
        const electron = window.require('electron');
        if (electron && electron.ipcRenderer) {
          return electron.ipcRenderer.invoke(channel, arg);
        }
      } catch (e) {}
    }

    if (typeof window !== 'undefined' && window.__MONO_DESKTOP_ENV__) {
      return new Promise((resolve, reject) => {
        const id = 'mono_ipc_' + Date.now() + '_' + Math.random().toString(36).slice(2);
        const timer = setTimeout(() => {
          window.removeEventListener('message', onReply);
          reject(new Error('IPC Electron timeout'));
        }, 15000);
        function onReply({ source, data }) {
          if (source !== window || !data || data.prefix !== 'MONO_IPC_REPLY' || data.id !== id) return;
          clearTimeout(timer);
          window.removeEventListener('message', onReply);
          resolve(data.result);
        }
        window.addEventListener('message', onReply);
        console.debug('__MONO_IPC__:' + JSON.stringify({ id, channel, arg }));
      });
    }

    return Promise.reject(new Error('IPC Electron tidak tersedia di sesi ini.'));
  }

  // ============================================================================
  // SAFE MODULE ENUMERATION & WEBPACK DISCOVERY
  // ============================================================================
  let cachedStores = null;
  let webpackReq = null;
  let capturedAuthToken = null;
  let capturedSuperProperties = null;

  function isValidDiscordUserToken(t) {
    if (!t || typeof t !== 'string') return false;
    const clean = t.replace(/^"|"$/g, '').trim();
    if (clean.length < 25 || clean.startsWith('Bot ') || clean.startsWith('Bearer ')) return false;
    const parts = clean.split('.');
    return (parts.length === 3 && parts[0].length >= 10 && parts[2].length >= 10) || clean.startsWith('mfa.');
  }

  function decodeUserIdFromToken(token) {
    if (!token || typeof token !== 'string') return null;
    try {
      const clean = token.replace(/^"|"$/g, '').trim();
      const firstPart = clean.split('.')[0];
      if (!firstPart) return null;
      const decoded = atob(firstPart);
      if (/^\d{16,22}$/.test(decoded)) {
        return decoded;
      }
    } catch (e) {}
    return null;
  }

  function getModuleCandidates(exp) {
    if (!exp) return [];
    if (typeof exp !== 'object' && typeof exp !== 'function') return [];
    const list = [exp];
    try {
      const keys = Object.keys(exp);
      for (let i = 0; i < keys.length; i++) {
        try {
          const val = exp[keys[i]];
          if (val && (typeof val === 'object' || typeof val === 'function')) {
            list.push(val);
          }
        } catch (e) {}
      }
    } catch (e) {}
    const commonKeys = ['default', 'Z', 'ZP', 'Ay', 'b', 'Bo', 'tn', 'HTTP'];
    for (const k of commonKeys) {
      try {
        const val = exp[k];
        if (val && (typeof val === 'object' || typeof val === 'function') && !list.includes(val)) {
          list.push(val);
        }
      } catch (e) {}
    }
    return list;
  }

  function getWebpackRequire() {
    if (webpackReq && Object.keys(webpackReq.c || {}).length > 50) return webpackReq;
    if (typeof window.webpackChunkdiscord_app === 'undefined') return null;
    try {
      let req = null;
      window.webpackChunkdiscord_app.push([
        [Symbol()],
        {},
        (r) => {
          const cur = Object.keys(req?.c || {}).length;
          const inc = Object.keys(r?.c || {}).length;
          if (inc > cur) req = r;
        }
      ]);
      try { window.webpackChunkdiscord_app.pop(); } catch (e) {}
      if (req && req.c && Object.keys(req.c).length > 50) {
        webpackReq = req;
        return req;
      }
    } catch (e) {}
    return null;
  }

  function findStore(modules, storeNames, signatureFn) {
    const names = Array.isArray(storeNames) ? storeNames : [storeNames];

    for (const m of modules) {
      const exp = m?.exports;
      if (!exp) continue;
      const candidates = getModuleCandidates(exp);
      for (const prop of candidates) {
        try {
          const disp = prop.__proto__?.constructor?.displayName || prop.constructor?.displayName;
          const name = typeof prop.getName === 'function' ? prop.getName() : null;
          if (names.includes(disp) || names.includes(name)) {
            if (!signatureFn || signatureFn(prop)) return prop;
          }
        } catch (e) {}
      }
    }

    if (signatureFn) {
      for (const m of modules) {
        const exp = m?.exports;
        if (!exp) continue;
        const candidates = getModuleCandidates(exp);
        for (const prop of candidates) {
          try {
            if (signatureFn(prop)) return prop;
          } catch (e) {}
        }
      }
    }
    return null;
  }

  function findDiscordApi(modules) {
    const isRestApiObject = (obj) => Boolean(
      obj &&
      typeof obj === 'object' &&
      typeof obj !== 'function' &&
      !Array.isArray(obj) &&
      typeof obj.get === 'function' &&
      typeof obj.post === 'function' &&
      typeof obj.patch === 'function' &&
      (typeof obj.del === 'function' || typeof obj.delete === 'function') &&
      !obj._dispatcher &&
      !obj.Request &&
      !obj.agent
    );

    for (const m of modules) {
      const exp = m?.exports;
      if (!exp || typeof exp !== 'object') continue;
      for (const key of ['Bo', 'tn', 'HTTP', 'Z', 'ZP', 'Ay', 'default']) {
        try {
          if (isRestApiObject(exp[key])) return exp[key];
        } catch (e) {}
      }
    }

    for (const m of modules) {
      const exp = m?.exports;
      if (!exp) continue;
      const candidates = getModuleCandidates(exp);
      for (const prop of candidates) {
        try {
          if (isRestApiObject(prop)) return prop;
        } catch (e) {}
      }
    }
    return null;
  }

  function findDispatcher(modules) {
    for (const m of modules) {
      const exp = m?.exports;
      if (!exp) continue;
      const candidates = getModuleCandidates(exp);
      for (const prop of candidates) {
        try {
          if (
            typeof prop.subscribe === 'function' &&
            typeof prop.dispatch === 'function' &&
            (prop._subscriptions || prop._actionHandlers || typeof prop.__proto__?.flushWaitQueue === 'function')
          ) {
            return prop;
          }
        } catch (e) {}
      }
    }
    return null;
  }

  function getDiscordToken() {
    if (isValidDiscordUserToken(capturedAuthToken)) {
      return capturedAuthToken;
    }

    const req = getWebpackRequire();
    if (req?.c) {
      const modules = Object.values(req.c);

      const authStore = findStore(modules, ['AuthenticationStore', 'TokenStore'], null);
      if (authStore && typeof authStore.getToken === 'function') {
        try {
          const t = authStore.getToken();
          if (isValidDiscordUserToken(t)) {
            capturedAuthToken = t.replace(/^"|"$/g, '').trim();
            return capturedAuthToken;
          }
        } catch (e) {}
      }

      for (const m of modules) {
        const exp = m?.exports;
        if (!exp) continue;
        const candidates = getModuleCandidates(exp);
        for (const cand of candidates) {
          try {
            if (typeof cand.getToken === 'function') {
              const disp = cand.__proto__?.constructor?.displayName || cand.constructor?.displayName || '';
              if (disp.includes('Analytics')) continue;
              const t = cand.getToken();
              if (isValidDiscordUserToken(t)) {
                capturedAuthToken = t.replace(/^"|"$/g, '').trim();
                return capturedAuthToken;
              }
            }
          } catch (e) {}
        }
      }
    }

    try {
      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      (document.head || document.documentElement).appendChild(iframe);
      const raw = iframe.contentWindow?.localStorage?.getItem('token');
      iframe.remove();
      if (isValidDiscordUserToken(raw)) {
        capturedAuthToken = raw.replace(/^"|"$/g, '').trim();
        return capturedAuthToken;
      }
    } catch (e) {}

    return null;
  }

  let lastStoreLookupTime = 0;
  function getStores() {
    if (window.__MONO_STORES_CACHE__) return window.__MONO_STORES_CACHE__;
    if (cachedStores && cachedStores.FluxDispatcher && cachedStores.UserStore) {
      return cachedStores;
    }

    const now = Date.now();
    // Anti-Spam: Batasi pencarian modul maksimal 1x per 1200ms saat Discord boot
    if (now - lastStoreLookupTime < 1200) {
      return cachedStores || null;
    }
    lastStoreLookupTime = now;

    const req = getWebpackRequire();
    if (!req) return cachedStores || null;
    const modules = Object.values(req.c || {});

    const stores = {
      FluxDispatcher: findDispatcher(modules),
      UserStore: findStore(
        modules,
        'UserStore',
        p => typeof p.getCurrentUser === 'function' && Boolean(p.getCurrentUser()?.id)
      ) || findStore(
        modules,
        'UserStore',
        p => typeof p.getCurrentUser === 'function' && typeof p.getUser === 'function'
      ),
      ChannelStore: findStore(
        modules,
        'ChannelStore',
        p => typeof p.getChannel === 'function' && (typeof p.getSortedPrivateChannels === 'function' || typeof p.getMutableGuildChannelsForGuild === 'function')
      ),
      SelectedChannelStore: findStore(
        modules,
        'SelectedChannelStore',
        p => typeof p.getChannelId === 'function' && typeof p.getVoiceChannelId === 'function'
      ),
      SelectedGuildStore: findStore(
        modules,
        'SelectedGuildStore',
        p => typeof p.getGuildId === 'function' && typeof p.getLastSelectedGuildId === 'function'
      ),
      GuildStore: findStore(
        modules,
        'GuildStore',
        p => typeof p.getGuild === 'function' && (typeof p.getGuilds === 'function' || typeof p.getGuildCount === 'function')
      ),
      EmojiStore: findStore(
        modules,
        ['EmojiStore', 'GuildEmojiStore'],
        p => typeof p.getGuilds === 'function' || typeof p.getGuildEmoji === 'function' || typeof p.getCustomEmojiById === 'function'
      ),
      SoundboardStore: findStore(
        modules,
        ['SoundboardStore'],
        p => typeof p.getSounds === 'function' || typeof p.getSoundsForGuild === 'function' || typeof p.getSoundById === 'function'
      ),
      MessageStore: findStore(
        modules,
        'MessageStore',
        p => typeof p.getMessages === 'function' && typeof p.getMessage === 'function'
      ),
      PendingReplyStore: findStore(
        modules,
        'PendingReplyStore',
        p => typeof p.getPendingReply === 'function'
      ),
      api: findDiscordApi(modules)
    };

    if (stores.FluxDispatcher || stores.UserStore) {
      cachedStores = stores;
      window.__MONO_STORES_CACHE__ = stores;
    }
    return stores;
  }

  function getCurrentUserId() {
    try {
      if (window.__MONO_USER_ID__ && /^\d{15,22}$/.test(String(window.__MONO_USER_ID__))) {
        return String(window.__MONO_USER_ID__);
      }
      if (window.__DISCORD_USER_ID__ && /^\d{15,22}$/.test(String(window.__DISCORD_USER_ID__))) {
        window.__MONO_USER_ID__ = String(window.__DISCORD_USER_ID__);
        return window.__MONO_USER_ID__;
      }
    } catch (e) {}

    try {
      const stores = getStores();
      const fromStore = stores?.UserStore?.getCurrentUser?.()?.id;
      if (fromStore && /^\d{15,22}$/.test(String(fromStore))) {
        window.__MONO_USER_ID__ = String(fromStore);
        return window.__MONO_USER_ID__;
      }
    } catch (e) {}

    try {
      const raw = window.localStorage?.getItem('user_id_cache');
      if (raw) {
        const clean = raw.replace(/^"|"$/g, '').trim();
        if (/^\d{15,22}$/.test(clean)) {
          window.__MONO_USER_ID__ = clean;
          return clean;
        }
      }
    } catch (e) {}

    try {
      const token = getDiscordToken();
      const fromToken = decodeUserIdFromToken(token);
      if (fromToken) {
        window.__MONO_USER_ID__ = fromToken;
        return fromToken;
      }
    } catch (e) {}

    try {
      const req = getWebpackRequire();
      if (req?.c) {
        for (const m of Object.values(req.c)) {
          const candidates = getModuleCandidates(m?.exports);
          for (const c of candidates) {
            try {
              if (typeof c.getCurrentUser === 'function') {
                const u = c.getCurrentUser();
                if (u && u.id && /^\d{15,22}$/.test(String(u.id))) {
                  window.__MONO_USER_ID__ = String(u.id);
                  return window.__MONO_USER_ID__;
                }
              }
            } catch (e) {}
          }
        }
      }
    } catch (e) {}

    try {
      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      (document.head || document.documentElement).appendChild(iframe);
      const rawId = iframe.contentWindow?.localStorage?.getItem('user_id_cache');
      iframe.remove();
      if (rawId) {
        const cleanId = rawId.replace(/^"|"$/g, '').trim();
        if (/^\d{15,22}$/.test(cleanId)) {
          window.__MONO_USER_ID__ = cleanId;
          return cleanId;
        }
      }
    } catch (e) {}

    return null;
  }

  async function discordApiRequest(method, endpoint, body = undefined) {
    const stores = getStores();
    const api = stores?.api;
    const upperMethod = String(method || 'GET').toUpperCase();

    if (api && !endpoint.startsWith('http')) {
      try {
        let fn = null;
        if (upperMethod === 'GET') fn = api.get;
        else if (upperMethod === 'POST') fn = api.post;
        else if (upperMethod === 'DELETE') fn = api.del || api.delete;
        else if (upperMethod === 'PATCH') fn = api.patch;
        else if (upperMethod === 'PUT') fn = api.put;

        if (typeof fn === 'function') {
          const reqOpts = { url: endpoint };
          if (body !== undefined) reqOpts.body = body;
          const res = await fn.call(api, reqOpts);
          if (res?.status) recordRateLimitResult(res.status, res.body?.retry_after);
          return {
            ok: true,
            status: res?.status || 200,
            body: res?.body,
            headers: res?.headers || {}
          };
        }
      } catch (err) {
        const status = err?.status || err?.statusCode || err?.httpStatus || err?.response?.status || 0;
        const errBody = err?.body || err?.response?.body || {};
        if (status > 0) {
          recordRateLimitResult(status, errBody?.retry_after);
          return {
            ok: false,
            status,
            body: errBody,
            headers: err?.headers || {}
          };
        }
      }
    }

    const token = getDiscordToken();
    const isWebhookUrl = endpoint.includes('/api/webhooks/') || endpoint.includes('/webhooks/');
    if (token || isWebhookUrl) {
      try {
        const nativeFetch = window.__MONO_NATIVE_FETCH__ || window.fetch;
        const fullUrl = endpoint.startsWith('http') ? endpoint : `https://discord.com/api/v9${endpoint}`;
        const headers = {};
        if (token && !isWebhookUrl) {
          headers['Authorization'] = token;
          if (capturedSuperProperties) {
            headers['X-Super-Properties'] = capturedSuperProperties;
          }
        }
        if (body !== undefined) {
          headers['Content-Type'] = 'application/json';
        }

        const res = await nativeFetch.call(window, fullUrl, {
          method: upperMethod,
          headers,
          credentials: isWebhookUrl ? 'omit' : 'include',
          body: body !== undefined ? JSON.stringify(body) : undefined
        });

        let parsedBody = null;
        if (res.status !== 204) {
          parsedBody = await res.json().catch(() => ({}));
        }

        return {
          ok: res.ok,
          status: res.status,
          body: parsedBody,
          headers: res.headers
        };
      } catch (e) {
        return { ok: false, status: 0, body: { message: e?.message || 'Network error' } };
      }
    }

    return { ok: false, status: 0, body: { message: 'Sesi Discord belum siap' } };
  }

  function getChannelIdFromUrl() {
    const parts = (window.location?.pathname || '').split('/').filter(Boolean);
    if (parts[0] === 'channels' && parts.length >= 3) {
      const lastPart = parts[parts.length - 1];
      if (/^\d{15,22}$/.test(lastPart)) return lastPart;
      if (/^\d{15,22}$/.test(parts[2])) return parts[2];
    }
    return null;
  }

  function getGuildIdFromUrl() {
    const parts = (window.location?.pathname || '').split('/').filter(Boolean);
    if (parts[0] === 'channels' && parts.length >= 2 && /^\d{15,22}$/.test(parts[1])) {
      return parts[1];
    }
    return null;
  }

  function getChannelIdFromDom() {
    try {
      const chatList = document.querySelector('[data-list-item-id^="chat-messages___"]');
      if (chatList) {
        const id = chatList.getAttribute('data-list-item-id')?.split('___')?.[1];
        if (id && /^\d{15,22}$/.test(id)) return id;
      }
      const textArea = document.querySelector('[class*="channelTextArea_"], [class*="chatContent_"]');
      if (textArea) {
        const fiberKey = Object.keys(textArea).find(k => k.startsWith('__reactFiber$') || k.startsWith('__reactProps$'));
        let fiber = fiberKey ? textArea[fiberKey] : null;
        for (let i = 0; fiber && i < 20; i++) {
          const chId = fiber.memoizedProps?.channel?.id || fiber.memoizedProps?.channelId || fiber.memoizedProps?.channel?.channelId;
          if (chId && /^\d{15,22}$/.test(String(chId))) return String(chId);
          fiber = fiber.return;
        }
      }
    } catch (e) {}
    return null;
  }

  function getActiveChannelId() {
    const stores = getStores();
    return stores?.SelectedChannelStore?.getChannelId?.() || getChannelIdFromUrl() || getChannelIdFromDom() || null;
  }

  function getActiveGuildId() {
    const stores = getStores();
    const fromSelected = stores?.SelectedGuildStore?.getGuildId?.();
    if (fromSelected && /^\d{15,22}$/.test(String(fromSelected))) return String(fromSelected);
    const chId = getActiveChannelId();
    if (chId) {
      const ch = stores?.ChannelStore?.getChannel?.(chId);
      if (ch?.guild_id) return String(ch.guild_id);
    }
    return getGuildIdFromUrl();
  }

  function resolveChannelLabel(channelId) {
    if (!channelId) return 'Buka ruang chat / DM terlebih dahulu';
    try {
      const stores = getStores();
      const ch = stores?.ChannelStore?.getChannel?.(channelId);
      if (ch) {
        if (ch.name) {
          const guildName = ch.guild_id ? stores?.GuildStore?.getGuild?.(ch.guild_id)?.name : null;
          return guildName ? `${guildName} · #${ch.name}` : `#${ch.name}`;
        }
        if (Array.isArray(ch.rawRecipients) && ch.rawRecipients.length > 0) {
          return `DM @${ch.rawRecipients.map(r => r.username || r.global_name).join(', ')}`;
        }
        if (ch.recipients && ch.recipients.length > 0 && stores?.UserStore?.getUser) {
          const names = ch.recipients.map(id => stores.UserStore.getUser(id)?.username).filter(Boolean);
          if (names.length > 0) return `DM @${names.join(', ')}`;
        }
      }
      const headerEl = document.querySelector('h1[class*="title"], [data-text-variant="heading-md/semibold"]');
      if (headerEl && headerEl.textContent.trim()) {
        return headerEl.textContent.trim();
      }
      return `Channel #${String(channelId).slice(-6)}`;
    } catch (e) {
      return `Channel #${String(channelId).slice(-6)}`;
    }
  }

  function isChannelDm(channelId) {
    if (!channelId) return false;
    try {
      const stores = getStores();
      const ch = stores?.ChannelStore?.getChannel?.(channelId);
      if (ch) {
        return ch.type === 1 || ch.type === 3 || (!ch.guild_id && !ch.guildId);
      }
    } catch (e) {}
    try {
      const parts = window.location.pathname.split('/').filter(Boolean);
      if (parts[0] === 'channels' && parts[1] === '@me') {
        return true;
      }
    } catch (e) {}
    return false;
  }

  function getActiveChannelInfo() {
    const channelId = getActiveChannelId();
    const guildId = getActiveGuildId();
    const stores = getStores();
    const guildName = guildId ? (stores?.GuildStore?.getGuild?.(guildId)?.name || `Server #${String(guildId).slice(-5)}`) : null;
    const isDm = isChannelDm(channelId);
    return {
      id: channelId,
      label: channelId ? resolveChannelLabel(channelId) : 'Buka chat DM / Server dulu',
      guildId: guildId || null,
      guildName: guildName || 'Buka Server Discord terlebih dahulu',
      isDm
    };
  }

  // ============================================================================
  // 1. CUSTOM EMOJI PREVIEW & SOUNDBOARD LIBRARY
  // ============================================================================
  const emojiLookupCache = new Map();
  const emojiNameMap = new Map();

  function refreshEmojiCache() {
    emojiLookupCache.clear();
    emojiNameMap.clear();
    const stores = getStores();
    const req = getWebpackRequire();
    const list = [];
    const seenIds = new Set();

    const addEmojiObj = (e, guildId = '', guildName = '') => {
      if (!e || typeof e !== 'object') return;
      const rawId = e.id || e.emojiId;
      const rawName = e.name || (typeof e.allNamesString === 'string' ? e.allNamesString.replace(/:/g, '') : '');
      if (!rawId || !rawName || !/^\d{15,22}$/.test(String(rawId))) return;

      const idStr = String(rawId);
      if (seenIds.has(idStr)) return;
      seenIds.add(idStr);

      const gId = String(guildId || e.guildId || e.guild_id || '');
      const resolvedGuildName = guildName || (gId ? stores?.GuildStore?.getGuild?.(gId)?.name : '') || 'Server';
      const animated = Boolean(e.animated);
      const ext = animated ? 'gif' : 'webp';
      const url = `https://cdn.discordapp.com/emojis/${idStr}.${ext}?size=48&quality=lossless`;

      const item = {
        id: idStr,
        name: String(rawName),
        animated,
        guildId: gId,
        guildName: resolvedGuildName,
        url
      };
      emojiLookupCache.set(item.id, item);
      if (!emojiNameMap.has(item.name.toLowerCase())) {
        emojiNameMap.set(item.name.toLowerCase(), item);
      }
      list.push(item);
    };

    const extractFromCollection = (col, gId = '', gName = '') => {
      if (!col) return;
      if (Array.isArray(col)) {
        for (const e of col) addEmojiObj(e, gId, gName);
      } else if (col instanceof Map) {
        for (const e of col.values()) addEmojiObj(e, gId, gName);
      } else if (typeof col === 'object') {
        if (Array.isArray(col.emojis)) {
          for (const e of col.emojis) addEmojiObj(e, gId, gName);
        } else if (Array.isArray(col._emojis)) {
          for (const e of col._emojis) addEmojiObj(e, gId, gName);
        } else if (Array.isArray(col.usableEmojis)) {
          for (const e of col.usableEmojis) addEmojiObj(e, gId, gName);
        } else {
          for (const val of Object.values(col)) {
            if (val && typeof val === 'object' && val.id && val.name) {
              addEmojiObj(val, gId, gName);
            }
          }
        }
      }
    };

    try {
      // 1. Direct GuildStore extraction (all joined guilds directly have .emojis array in Discord client)
      if (stores?.GuildStore) {
        const allGuilds = typeof stores.GuildStore.getGuilds === 'function' ? stores.GuildStore.getGuilds() : stores.GuildStore.guilds;
        if (allGuilds && typeof allGuilds === 'object') {
          for (const [gId, gData] of Object.entries(allGuilds)) {
            const gName = gData?.name || 'Server';
            if (Array.isArray(gData?.emojis)) {
              extractFromCollection(gData.emojis, gId, gName);
            }
          }
        }
      }

      // 2. EmojiStore.getGuilds()
      const guildsObj = stores?.EmojiStore?.getGuilds?.();
      if (guildsObj && typeof guildsObj === 'object') {
        for (const [gId, gData] of Object.entries(guildsObj)) {
          const gName = stores?.GuildStore?.getGuild?.(gId)?.name || 'Server';
          extractFromCollection(gData, gId, gName);
        }
      }

      // 3. EmojiStore.getGuildEmoji()
      if (stores?.EmojiStore?.getGuildEmoji && stores?.GuildStore) {
        const guildIds = new Set([
          ...(typeof stores.GuildStore.getGuildIds === 'function' ? stores.GuildStore.getGuildIds() : []),
          ...Object.keys(stores.GuildStore.getGuilds?.() || {})
        ]);
        for (const gId of guildIds) {
          try {
            const gName = stores.GuildStore.getGuild?.(gId)?.name || 'Server';
            const gEmojis = stores.EmojiStore.getGuildEmoji(gId);
            extractFromCollection(gEmojis, gId, gName);
          } catch (e) {}
        }
      }

      // 4. EmojiStore custom / top emojis
      if (stores?.EmojiStore) {
        try {
          if (typeof stores.EmojiStore.getCustomEmoji === 'function') {
            extractFromCollection(stores.EmojiStore.getCustomEmoji());
          }
          if (typeof stores.EmojiStore.getTopEmojis === 'function') {
            extractFromCollection(stores.EmojiStore.getTopEmojis());
          }
          if (stores.EmojiStore.emojis) {
            extractFromCollection(stores.EmojiStore.emojis);
          }
        } catch (e) {}
      }

      if (req?.c && list.length === 0) {
        for (const m of Object.values(req.c)) {
          const candidates = getModuleCandidates(m?.exports);
          for (const val of candidates) {
            try {
              if (typeof val.getGuilds === 'function') {
                const gMap = val.getGuilds();
                if (gMap && typeof gMap === 'object') {
                  for (const [gId, gData] of Object.entries(gMap)) {
                    extractFromCollection(gData, gId);
                  }
                }
              }
            } catch (e) {}
          }
        }
      }

      if (list.length < 10) {
        const imgs = document.querySelectorAll('img[src*="cdn.discordapp.com/emojis/"]');
        for (const img of imgs) {
          const src = img.getAttribute('src') || '';
          const m = src.match(/\/emojis\/(\d{15,22})\.(gif|webp|png)/);
          if (m) {
            const rawAlt = (img.getAttribute('alt') || img.getAttribute('aria-label') || 'emoji').replace(/:/g, '').trim();
            addEmojiObj({
              id: m[1],
              name: rawAlt || `emoji_${m[1].slice(-4)}`,
              animated: m[2] === 'gif'
            }, '', 'Chat');
          }
        }
      }
    } catch (e) {}

    return list;
  }

  // Custom Soundboard Discovery (Store + Webpack + Active Guild API)
  async function fetchSoundboardList() {
    const stores = getStores();
    const req = getWebpackRequire();
    const sounds = [];
    const seenIds = new Set();

    const addSound = (s, fallbackGuildId = '') => {
      if (!s || typeof s !== 'object') return;
      const rawId = s.soundId || s.sound_id || s.id;
      const rawName = s.name;
      if (!rawId || !rawName || !/^\d{15,22}$/.test(String(rawId))) return;

      const idStr = String(rawId);
      if (seenIds.has(idStr)) return;
      seenIds.add(idStr);

      const gId = String(s.guildId || s.guild_id || fallbackGuildId || '');
      const guildName = gId ? (stores?.GuildStore?.getGuild?.(gId)?.name || 'Server') : 'Soundboard';
      const emojiName = s.emojiName || s.emoji_name || '';

      sounds.push({
        id: idStr,
        name: String(rawName),
        emojiName: String(emojiName),
        guildId: gId,
        guildName,
        url: `https://cdn.discordapp.com/soundboard-sounds/${idStr}`
      });
    };

    const scanCollection = (col, gId = '') => {
      if (!col) return;
      if (Array.isArray(col)) {
        for (const item of col) addSound(item, gId);
      } else if (col instanceof Map) {
        for (const [k, val] of col.entries()) {
          if (Array.isArray(val)) {
            for (const item of val) addSound(item, String(k));
          } else {
            addSound(val, gId);
          }
        }
      } else if (typeof col === 'object') {
        if (Array.isArray(col.items)) {
          for (const item of col.items) addSound(item, gId);
        } else {
          for (const [k, val] of Object.entries(col)) {
            if (Array.isArray(val)) {
              for (const item of val) addSound(item, k);
            } else {
              addSound(val, gId);
            }
          }
        }
      }
    };

    try {
      // 1. SoundboardStore
      if (stores?.SoundboardStore) {
        if (typeof stores.SoundboardStore.getSounds === 'function') {
          scanCollection(stores.SoundboardStore.getSounds());
        }
        const activeGuild = getActiveGuildId();
        if (activeGuild && typeof stores.SoundboardStore.getSoundsForGuild === 'function') {
          scanCollection(stores.SoundboardStore.getSoundsForGuild(activeGuild), activeGuild);
        }
      }

      // 2. Webpack modules with getSounds()
      if (req?.c && sounds.length === 0) {
        for (const m of Object.values(req.c)) {
          const candidates = getModuleCandidates(m?.exports);
          for (const c of candidates) {
            try {
              if (typeof c.getSounds === 'function') {
                scanCollection(c.getSounds());
              }
            } catch (e) {}
          }
        }
      }

      // 3. Direct API fetch for Active Server soundboard if not yet loaded
      const activeGuildId = getActiveGuildId();
      if (activeGuildId) {
        const res = await discordApiRequest('GET', `/guilds/${activeGuildId}/soundboard-sounds`);
        if (res.ok && res.body) {
          scanCollection(res.body.items || res.body, activeGuildId);
        }
      }

      // 4. If active server has no custom sounds, scan up to 6 other joined servers
      if (sounds.length === 0 && stores?.GuildStore) {
        const allGuildIds = typeof stores.GuildStore.getGuildIds === 'function'
          ? stores.GuildStore.getGuildIds()
          : Object.keys(stores.GuildStore.getGuilds?.() || {});
        let checked = 0;
        for (const gId of allGuildIds) {
          if (gId === activeGuildId) continue;
          if (checked >= 6 || sounds.length >= 40) break;
          checked++;
          const res = await discordApiRequest('GET', `/guilds/${gId}/soundboard-sounds`);
          if (res.ok && res.body) {
            scanCollection(res.body.items || res.body, gId);
          }
        }
      }
    } catch (e) {}

    return sounds;
  }

  function transformCustomEmojiContent(content) {
    if (!settings.customEmojiRender || !content || typeof content !== 'string') return content;
    let out = content;

    out = out.replace(/<(a?):([a-zA-Z0-9_~]+):(\d{15,22})>/g, (full, animFlag, name, id) => {
      const isAnim = animFlag === 'a' || Boolean(emojiLookupCache.get(id)?.animated);
      const ext = isAnim ? 'gif' : 'webp';
      return `https://cdn.discordapp.com/emojis/${id}.${ext}?size=48&quality=lossless `;
    });

    if (out.includes('::')) {
      if (emojiNameMap.size === 0) refreshEmojiCache();
      out = out.replace(/::([a-zA-Z0-9_~]{2,32})::/g, (full, name) => {
        const found = emojiNameMap.get(name.toLowerCase());
        return found ? `${found.url} ` : full;
      });
    }

    return out;
  }

  // Save native XHR/Fetch methods once so re-injections never double-wrap
  if (!window.__MONO_NATIVE_XHR_OPEN__) {
    window.__MONO_NATIVE_XHR_OPEN__ = XMLHttpRequest.prototype.open;
    window.__MONO_NATIVE_XHR_SEND__ = XMLHttpRequest.prototype.send;
    window.__MONO_NATIVE_XHR_SET_HEADER__ = XMLHttpRequest.prototype.setRequestHeader;
  }
  if (!window.__MONO_NATIVE_FETCH__ && typeof window.fetch === 'function') {
    window.__MONO_NATIVE_FETCH__ = window.fetch;
  }

  XMLHttpRequest.prototype.open = function(method, url, ...rest) {
    this.__daqMethod = String(method || 'GET').toUpperCase();
    this.__daqUrl = String(url || '');
    return window.__MONO_NATIVE_XHR_OPEN__.call(this, method, url, ...rest);
  };

  XMLHttpRequest.prototype.setRequestHeader = function(name, value) {
    try {
      const lower = String(name || '').toLowerCase();
      if (lower === 'authorization' && isValidDiscordUserToken(value)) {
        capturedAuthToken = String(value).trim();
      } else if (lower === 'x-super-properties' && value) {
        capturedSuperProperties = String(value).trim();
      }
    } catch (e) {}
    return window.__MONO_NATIVE_XHR_SET_HEADER__.apply(this, arguments);
  };

  XMLHttpRequest.prototype.send = function(body) {
    try {
      const url = this.__daqUrl || '';
      const method = this.__daqMethod || '';

      if (settings.silentTyping && method === 'POST' && url.includes('/typing')) {
        try {
          Object.defineProperty(this, 'status', { value: 204, writable: true, configurable: true });
          Object.defineProperty(this, 'readyState', { value: 4, writable: true, configurable: true });
          setTimeout(() => {
            try {
              this.dispatchEvent(new ProgressEvent('readystatechange'));
              this.dispatchEvent(new ProgressEvent('load'));
              this.dispatchEvent(new ProgressEvent('loadend'));
            } catch (err) {}
          }, 1);
        } catch (e) {}
        return;
      }
      if (settings.blockScience && method === 'POST' && (url.includes('/science') || url.includes('/track') || url.includes('/metrics'))) {
        try {
          Object.defineProperty(this, 'status', { value: 200, writable: true, configurable: true });
          Object.defineProperty(this, 'readyState', { value: 4, writable: true, configurable: true });
          Object.defineProperty(this, 'responseText', { value: '{}', writable: true, configurable: true });
          setTimeout(() => {
            try {
              this.dispatchEvent(new ProgressEvent('readystatechange'));
              this.dispatchEvent(new ProgressEvent('load'));
              this.dispatchEvent(new ProgressEvent('loadend'));
            } catch (err) {}
          }, 1);
        } catch (e) {}
        return;
      }
      if (settings.customEmojiRender && (method === 'POST' || method === 'PATCH') && /\/channels\/\d+\/messages/.test(url) && typeof body === 'string') {
        try {
          const parsed = JSON.parse(body);
          if (parsed && typeof parsed.content === 'string') {
            parsed.content = transformCustomEmojiContent(parsed.content);
            body = JSON.stringify(parsed);
          }
        } catch (e) {}
      }

      if (method === 'GET' && /\/channels\/\d+\/messages/.test(url)) {
        this.addEventListener('load', function() {
          try {
            if (this.status === 200 && this.responseText) {
              const msgs = JSON.parse(this.responseText);
              if (Array.isArray(msgs)) {
                for (const m of msgs) cacheMessageObj(m);
              }
            }
          } catch (e) {}
        }, { once: true });
      }
    } catch (e) {}
    return window.__MONO_NATIVE_XHR_SEND__.call(this, body);
  };

  if (typeof window.__MONO_NATIVE_FETCH__ === 'function') {
    window.fetch = function(input, init) {
      try {
        const url = typeof input === 'string' ? input : (input && input.url ? input.url : '');
        const method = (init && init.method ? init.method : (input && input.method ? input.method : 'GET')).toUpperCase();

        if (settings.silentTyping && method === 'POST' && url.includes('/typing')) {
          return Promise.resolve(new Response(null, { status: 204 }));
        }
        if (settings.blockScience && method === 'POST' && (url.includes('/science') || url.includes('/track') || url.includes('/metrics'))) {
          return Promise.resolve(new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } }));
        }
        if (settings.customEmojiRender && (method === 'POST' || method === 'PATCH') && init && typeof init.body === 'string' && url.includes('/messages')) {
          try {
            const parsed = JSON.parse(init.body);
            if (parsed && typeof parsed.content === 'string') {
              parsed.content = transformCustomEmojiContent(parsed.content);
              init.body = JSON.stringify(parsed);
            }
          } catch (e) {}
        }
      } catch (e) {}
      return window.__MONO_NATIVE_FETCH__.call(this, input, init);
    };
  }

  // Client Protocol Guard: Prototype Stealth Masking (Make hooked methods return native code)
  try {
    const nativeFetchStr = 'function fetch() { [native code] }';
    if (window.fetch) window.fetch.toString = function() { return nativeFetchStr; };
  } catch (e) {}

  try {
    const nativeXhrOpenStr = 'function open() { [native code] }';
    XMLHttpRequest.prototype.open.toString = function() { return nativeXhrOpenStr; };
    const nativeXhrSendStr = 'function send() { [native code] }';
    XMLHttpRequest.prototype.send.toString = function() { return nativeXhrSendStr; };
  } catch (e) {}

  // ============================================================================
  // CLIENT RATE-LIMIT GUARD: Rate-Limit Emergency Brake & Humanized Jitter Timing
  // ============================================================================
  let consecutive429Count = 0;
  let last429Timestamp = 0;
  let consecutivePurgeActions = 0;

  function recordRateLimitResult(status, retryAfterSec = 3) {
    const now = Date.now();
    if (status === 429) {
      if (now - last429Timestamp < 50000) {
        consecutive429Count++;
      } else {
        consecutive429Count = 1;
      }
      last429Timestamp = now;

      if (consecutive429Count >= 2) {
        if (purgerRunning) purgerRunning = false;
        if (architectRunning) architectRunning = false;
        emitToUI('SAFEGUARD_ALERT', {
          type: 'EMERGENCY_BRAKE',
          title: 'Emergency Rate-Limit Brake Aktif!',
          detail: 'Discord mendeteksi frekuensi permintaan berlebih (HTTP 429 beruntun). Seluruh operasi otomatis dihentikan demi menjaga akun Anda tetap aman.',
          retryAfter: retryAfterSec
        });
        return true;
      }
    } else if (status === 200 || status === 204) {
      if (now - last429Timestamp > 60000) {
        consecutive429Count = 0;
      }
    }
    return false;
  }

  function getHumanizedJitter(baseDelay = 1100) {
    consecutivePurgeActions++;
    // Variasi acak Gaussian-like ±25%
    const variance = (Math.random() - 0.5) * (baseDelay * 0.5);
    let delay = Math.round(baseDelay + variance);

    // Jeda alami manusia (micro-pause 2.2s - 3.8s) setiap 7 sampai 11 aksi
    if (consecutivePurgeActions % rnd(7, 11) === 0) {
      delay += rnd(2200, 3800);
    }
    return Math.max(850, delay);
  }

  let nitroEmojiChecksPatched = false;
  function patchClientNitroEmojiChecks() {
    if (nitroEmojiChecksPatched) return;
    const req = getWebpackRequire();
    if (!req?.c) return;
    try {
      let patchedCount = 0;
      for (const m of Object.values(req.c)) {
        const candidates = getModuleCandidates(m?.exports);
        for (const sub of candidates) {
          try {
            if (typeof sub.canUseEmojisEverywhere === 'function') {
              sub.canUseEmojisEverywhere = () => true;
              patchedCount++;
            }
            if (typeof sub.canUseAnimatedEmojis === 'function') {
              sub.canUseAnimatedEmojis = () => true;
              patchedCount++;
            }
            if (typeof sub.canUseCustomStickersEverywhere === 'function') {
              sub.canUseCustomStickersEverywhere = () => true;
              patchedCount++;
            }
            if (typeof sub.canUseSoundboardEverywhere === 'function') {
              sub.canUseSoundboardEverywhere = () => true;
              patchedCount++;
            }
          } catch (e) {}
        }
      }
      if (patchedCount >= 3) {
        nitroEmojiChecksPatched = true;
      }
    } catch (e) {}
  }

  // ============================================================================
  // 2. MESSAGE LOGGER + GHOST PING + MEDIA SAVER + VOICE AUDIT + SHIELD
  // ============================================================================
  // Strict LRU Caches capped to save RAM (< 25MB total heap)
  const messageCache = new Map();
  const loggedEvents = [];
  const recentlyPurgedIds = new Set();
  const loggedEventKeys = new Set();
  const savedDeletedMedia = [];
  const voiceAuditLogs = [];
  let lastMyVoiceState = null;

  // Known threat tracking links and phishing domains
  const KNOWN_THREAT_DOMAINS = [
    'grabify.link', 'iplogger.org', 'iplogger.com', 'iplogger.ru', '2no.co',
    'yip.su', 'blasze.com', 'whichisyour.pet', 'mymassive.vip', 'partridgegetslucky.com',
    'gyazo.in', 'starve.io', 'ezstat.ru', 'curiouscat.club', 'catsnthings.fun',
    'iplis.ru', '02ip.ru', 'dateing.club', 'fortnitefree.fun', 'freegiftcards.cc',
    'stopify.co', 'spying.me', 'ps3cfw.com', 'shoppy.gg.malicious'
  ];

  const KNOWN_PHISHING_REGEX = /(?:discorcl|dlscord|discrod|discord-nitro|discord-app|discord-gift|discord-drop|discorde|free-nitro|nitro-gift|claim-nitro|boost-nitro|steam-nitro|discord-steam|airdrop-discord)\.[a-z]{2,}/i;

  const KNOWN_SHORTENERS = [
    'bit.ly', 'tinyurl.com', 't.co', 'cutt.ly', 'is.gd', 'rb.gy', 'shorturl.at', 's.id', 'soo.gd', 'ow.ly', 'buff.ly', 'v.gd', 'clck.ru'
  ];

  function inspectUrlSafety(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') {
      return { status: 'INVALID', risk: 'UNKNOWN', label: 'URL tidak valid', color: '#71717A', detail: 'URL kosong atau tidak valid.' };
    }
    const cleanUrl = rawUrl.trim();
    let hostname = '';
    try {
      const parsed = new URL(cleanUrl.startsWith('http://') || cleanUrl.startsWith('https://') ? cleanUrl : `https://${cleanUrl}`);
      hostname = parsed.hostname.toLowerCase();
    } catch (e) {
      hostname = cleanUrl.toLowerCase().split('/')[0].split('?')[0];
    }

    // 1. Check Threat Trackers
    for (const gd of KNOWN_THREAT_DOMAINS) {
      if (hostname === gd || hostname.endsWith(`.${gd}`)) {
        return {
          status: 'DANGER_MALICIOUS',
          risk: 'HIGH',
          label: 'Dangerous Tracking / Phishing Link',
          color: '#EF4444',
          detail: `Domain "${hostname}" terdaftar dalam database tautan berbahaya! Jangan pernah mengklik tautan ini.`
        };
      }
    }

    // 2. Check Fake Domain Phishing
    if (KNOWN_PHISHING_REGEX.test(cleanUrl) || KNOWN_PHISHING_REGEX.test(hostname)) {
      return {
        status: 'DANGER_PHISHING',
        risk: 'HIGH',
        label: 'Tautan Phishing Palsu',
        color: '#EF4444',
        detail: `Domain "${hostname}" meniru halaman resmi untuk mengelabui kredensial akun Anda!`
      };
    }

    // 3. Check Known Shorteners
    for (const sh of KNOWN_SHORTENERS) {
      if (hostname === sh || hostname.endsWith(`.${sh}`)) {
        return {
          status: 'SHORTENER',
          risk: 'MEDIUM',
          isShortener: true,
          label: 'URL Shortener (Penyingkat Tautan)',
          color: '#F59E0B',
          detail: `Domain "${hostname}" adalah URL shortener yang menyembunyikan alamat asli tujuan.`
        };
      }
    }

    return {
      status: 'SAFE',
      risk: 'LOW',
      label: 'Domain Bersih / Aman',
      color: '#10B981',
      detail: `Domain "${hostname}" tidak ditemukan dalam daftar ancaman IP logger atau phishing Discord.`
    };
  }

  async function resolveAndUnshortenUrl(inputUrl) {
    let target = (inputUrl || '').trim();
    if (!target) {
      return { originalUrl: '', resolvedUrl: '', redirected: false, analysis: inspectUrlSafety('') };
    }
    if (!target.startsWith('http://') && !target.startsWith('https://')) {
      target = 'https://' + target;
    }

    const initialAnalysis = inspectUrlSafety(target);
    if (!initialAnalysis.isShortener) {
      return {
        originalUrl: target,
        resolvedUrl: target,
        redirected: false,
        analysis: initialAnalysis
      };
    }

    try {
      const resp = await fetch(target, { method: 'HEAD', redirect: 'follow' });
      const finalUrl = resp.url || target;
      const finalAnalysis = inspectUrlSafety(finalUrl);
      return {
        originalUrl: target,
        resolvedUrl: finalUrl,
        redirected: finalUrl !== target,
        analysis: finalAnalysis
      };
    } catch (e) {
      try {
        const resp2 = await fetch(target, { method: 'GET', redirect: 'follow' });
        const finalUrl = resp2.url || target;
        const finalAnalysis = inspectUrlSafety(finalUrl);
        return {
          originalUrl: target,
          resolvedUrl: finalUrl,
          redirected: finalUrl !== target,
          analysis: finalAnalysis
        };
      } catch (err2) {
        return {
          originalUrl: target,
          resolvedUrl: target,
          redirected: false,
          error: 'Tidak dapat mengikuti redirect (CORS/Network)',
          analysis: initialAnalysis
        };
      }
    }
  }

  function inspectTextForThreats(text) {
    if (!text || typeof text !== 'string' || !text.includes('http')) return null;
    const urlMatches = text.match(/https?:\/\/[^\s<>'"]+/gi) || [];
    for (const url of urlMatches) {
      const check = inspectUrlSafety(url);
      if (check.risk === 'HIGH') {
        return { url, check };
      }
    }
    return null;
  }

  function markSuspiciousLinkInDom(messageId, threatInfo) {
    try {
      const contentEl = document.getElementById(`message-content-${messageId}`);
      if (!contentEl || contentEl.querySelector('.daq-shield-badge')) return;
      const badge = document.createElement('div');
      badge.className = 'daq-shield-badge';
      badge.style.cssText = 'display:inline-flex; align-items:center; gap:4px; font-size:10.5px; font-weight:700; color:#EF4444; background:rgba(239,68,68,0.15); border:1px solid rgba(239,68,68,0.3); border-radius:4px; padding:2px 7px; margin-top:5px;';
      badge.textContent = `⚠️ MONO SHIELD: ${threatInfo.check.label} terdeteksi! Jangan klik tautan ini.`;
      contentEl.appendChild(badge);
    } catch (e) {}
  }

  function checkMessageMentionsUser(msg, myId) {
    if (!msg) return false;
    const content = String(msg.content || '');
    if (content.includes('@everyone') || content.includes('@here')) return true;
    if (!myId) return false;
    if (content.includes(`<@${myId}>`) || content.includes(`<@!${myId}>`)) return true;
    if (Array.isArray(msg.mentions)) {
      for (const u of msg.mentions) {
        if (String(u?.id || u) === String(myId)) return true;
      }
    }
    return false;
  }

  function cacheMessageObj(msg) {
    if (!msg || !msg.id) return;
    const msgId = String(msg.id);
    const existing = messageCache.get(msgId);
    const authorName =
      msg.author?.globalName ||
      msg.author?.global_name ||
      msg.author?.username ||
      existing?.author ||
      'User';

    const myId = getCurrentUserId();
    const mentionedMe = checkMessageMentionsUser(msg, myId) || Boolean(existing?.mentionedMe);

    let parsedAttachments = existing?.attachments || [];
    if (Array.isArray(msg.attachments) && msg.attachments.length > 0) {
      parsedAttachments = msg.attachments.map(a => {
        if (typeof a === 'string') {
          const fn = a.split('/').pop().split('?')[0] || 'media.png';
          return {
            id: Math.random().toString(36).slice(2),
            filename: fn,
            url: a,
            proxyUrl: a,
            contentType: 'image/png',
            size: 0,
            isImage: /\.(png|jpe?g|webp|gif|svg)$/i.test(fn)
          };
        }
        const url = a.url || a.proxy_url || '';
        const proxyUrl = a.proxy_url || a.url || '';
        const filename = a.filename || a.name || (url ? url.split('/').pop().split('?')[0] : 'file');
        const contentType = a.content_type || '';
        const isImage = contentType.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg)$/i.test(filename);
        return {
          id: String(a.id || Math.random().toString(36).slice(2)),
          filename,
          url,
          proxyUrl,
          contentType,
          size: a.size || 0,
          width: a.width || 0,
          height: a.height || 0,
          isImage
        };
      }).filter(a => Boolean(a.url || a.proxyUrl));
    }

    const content = typeof msg.content === 'string' && msg.content.length > 0 ? msg.content : (existing?.content || '');

    messageCache.set(msgId, {
      id: msgId,
      channelId: String(msg.channel_id || msg.channelId || existing?.channelId || ''),
      authorId: String(msg.author?.id || existing?.authorId || ''),
      author: authorName,
      content,
      mentionedMe,
      attachments: parsedAttachments,
      timestamp: msg.timestamp || existing?.timestamp || new Date().toISOString()
    });

    // Phishing & Malicious Link Real-Time Scan
    if ((settings.safeLinkShield || settings.antiPhishingShield) && content) {
      const threat = inspectTextForThreats(content);
      if (threat) {
        markSuspiciousLinkInDom(msgId, threat);
        pushLoggerEvent({
          id: `shield-${Date.now()}-${msgId}`,
          messageId: msgId,
          type: 'SHIELD_ALERT',
          isShieldAlert: true,
          author: authorName,
          channelName: resolveChannelLabel(msg.channel_id || msg.channelId || ''),
          content: `[PERINGATAN SHIELD] Terdeteksi ${threat.check.label}: ${threat.url}`,
          attachments: [],
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        });
      }
    }

    // Strict RAM Cap: Simpan maksimal 300 riwayat pesan terbaru (< 1MB RAM)
    if (messageCache.size > 300) {
      const firstKey = messageCache.keys().next().value;
      messageCache.delete(firstKey);
    }
  }

  function extractMessageFromDom(channelId, messageId) {
    try {
      const contentEl = document.getElementById(`message-content-${messageId}`);
      const el = contentEl
        ? (contentEl.closest('li, [class*="message_"], [role="article"]') || contentEl.parentElement)
        : (document.querySelector(`[id*="${messageId}"]`) || document.querySelector(`[data-list-item-id*="${messageId}"]`));
      if (!el && !contentEl) return null;

      const cEl = contentEl || el?.querySelector(`[id="message-content-${messageId}"]`) || el?.querySelector('[class*="messageContent"]');
      const authorEl = el?.querySelector('[class*="username"], [id^="message-username-"]') || el?.querySelector('h3 span');
      const content = cEl ? cEl.textContent.trim() : '';
      const author = authorEl ? authorEl.textContent.trim() : 'User';

      // Extract DOM images / attachments if any
      const domAttachments = [];
      if (el) {
        const imgs = el.querySelectorAll('img[src*="discordapp"], img[src*="discord.com"]');
        for (const img of imgs) {
          if (img.classList.contains('emoji') || img.classList.contains('avatar')) continue;
          if (img.src) {
            domAttachments.push({
              id: Math.random().toString(36).slice(2),
              filename: 'saved_media.png',
              url: img.src,
              proxyUrl: img.src,
              contentType: 'image/png',
              size: 0,
              isImage: true
            });
          }
        }
      }

      if (!content && domAttachments.length === 0) return null;

      const isMentionedInDom = (el && el.className?.includes('mentioned')) || (content && content.includes('@'));
      return {
        id: String(messageId),
        channelId: String(channelId || getActiveChannelId() || ''),
        authorId: '',
        author,
        content: content || (domAttachments.length > 0 ? '[Lampiran Gambar/Media]' : ''),
        mentionedMe: isMentionedInDom,
        attachments: domAttachments
      };
    } catch (e) {
      return null;
    }
  }

  function markDeletedMessageInDom(channelId, messageId, isGhostPing = false) {
    if (!settings.keepDeletedInDom) return;
    const applyStyle = () => {
      try {
        const contentEl = document.getElementById(`message-content-${messageId}`);
        const el = contentEl
          ? (contentEl.closest('li, [class*="message_"], [role="article"]') || contentEl.parentElement)
          : (document.querySelector(`[id*="${messageId}"]`) || document.querySelector(`[data-list-item-id*="${messageId}"]`));
        if (el) {
          el.style.background = isGhostPing ? 'rgba(245, 158, 11, 0.14)' : 'rgba(239, 68, 68, 0.10)';
          el.style.borderLeft = isGhostPing ? '3px solid #F59E0B' : '3px solid #EF4444';
          el.style.paddingLeft = '8px';
          el.style.borderRadius = '4px';
          if (!el.querySelector('.daq-deleted-badge')) {
            const isEn = (() => { try { return monoStorage.getItem('mono_toolkit_lang') !== 'id'; } catch (_) { return true; } })();
            const badge = document.createElement('div');
            badge.className = 'daq-deleted-badge';
            badge.style.cssText = `font-size:11px; color:${isGhostPing ? '#FBBF24' : '#F87171'}; font-weight:600; margin-top:3px;`;
            badge.textContent = isGhostPing
              ? (isEn ? 'GHOST PING — Deleted message (Preserved by MONO)' : 'GHOST PING — Pesan dihapus (Ditahan oleh MONO)')
              : (isEn ? 'Deleted message (Preserved by MONO)' : 'Pesan dihapus (Ditahan oleh MONO)');
            const contentContainer = contentEl || el.querySelector(`[id="message-content-${messageId}"]`) || el;
            contentContainer.appendChild(badge);
          }
        }
      } catch (e) {}
    };
    applyStyle();
    setTimeout(applyStyle, 60);
    setTimeout(applyStyle, 250);
  }

  function pushLoggerEvent(evt) {
    const dedupeKey = `${evt.type}:${evt.messageId}:${evt.content}`;
    if (loggedEventKeys.has(dedupeKey)) return;
    loggedEventKeys.add(dedupeKey);
    if (loggedEventKeys.size > 150) {
      const first = loggedEventKeys.values().next().value;
      loggedEventKeys.delete(first);
    }

    loggedEvents.unshift(evt);
    if (loggedEvents.length > 50) loggedEvents.pop();
    emitToUI('LOGGER_EVENT', evt);

    if (evt.isGhostPing && settings.ghostPingAlert) {
      emitToUI('GHOST_PING_ALERT', evt);
    }
  }

  // Throttled & Idle-Scheduled DOM Processor (Zero Typing & Scroll Delay)
  let domSyncPending = false;
  let pendingDomNodes = [];

  function scheduleIdleDomProcess(nodes) {
    if (nodes && nodes.length) {
      for (let i = 0; i < nodes.length; i++) {
        if (nodes[i] && nodes[i].nodeType === 1) pendingDomNodes.push(nodes[i]);
      }
      if (pendingDomNodes.length > 80) pendingDomNodes.length = 80;
    }
    if (domSyncPending) return;
    domSyncPending = true;
    setTimeout(() => {
      domSyncPending = false;
      const execute = () => {
        if (!pendingDomNodes.length) return;
        const batch = pendingDomNodes.splice(0, 30);
        processNodesToCache(batch);
      };
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(execute, { timeout: 1500 });
      } else {
        execute();
      }
    }, 2000);
  }

  function processNodesToCache(nodes) {
    if (!nodes || !nodes.length) return;
    try {
      const chId = getActiveChannelId();
      for (const root of nodes) {
        if (!root || !root.querySelectorAll) continue;
        const contentEls = root.id && root.id.startsWith('message-content-')
          ? [root]
          : root.querySelectorAll('[id^="message-content-"]');
        for (const el of contentEls) {
          const msgId = el.id.replace('message-content-', '');
          if (!msgId || messageCache.has(msgId)) continue;
          const row = el.closest('li, [class*="message_"], [role="article"]') || el.parentElement;
          const authorEl = row?.querySelector('[class*="username"], [id^="message-username-"]') || row?.querySelector('h3 span');
          const author = authorEl ? authorEl.textContent.trim() : 'User';
          const content = el.textContent ? el.textContent.trim() : '';

          const domImgs = [];
          if (row) {
            const imgs = row.querySelectorAll('img[src*="discordapp"], img[src*="discord.com"]');
            for (const img of imgs) {
              if (img.classList.contains('emoji') || img.classList.contains('avatar')) continue;
              if (img.src) {
                domImgs.push({
                  id: Math.random().toString(36).slice(2),
                  filename: 'saved_media.png',
                  url: img.src,
                  proxyUrl: img.src,
                  contentType: 'image/png',
                  size: 0,
                  isImage: true
                });
              }
            }
          }

          if (content || domImgs.length > 0) {
            cacheMessageObj({
              id: msgId,
              channel_id: chId,
              content,
              author: { username: author, globalName: author },
              attachments: domImgs
            });
          }
        }
      }
    } catch (e) {}
  }

  function syncActiveChannelMessagesToCache() {
    try {
      const stores = getStores();
      const chId = getActiveChannelId();
      if (chId && stores?.MessageStore?.getMessages) {
        const msgCol = stores.MessageStore.getMessages(chId);
        if (msgCol) {
          if (typeof msgCol.forEach === 'function') {
            msgCol.forEach(m => cacheMessageObj(m));
          } else if (Array.isArray(msgCol)) {
            for (const m of msgCol) cacheMessageObj(m);
          } else if (typeof msgCol.toArray === 'function') {
            for (const m of msgCol.toArray()) cacheMessageObj(m);
          } else if (Array.isArray(msgCol._array)) {
            for (const m of msgCol._array) cacheMessageObj(m);
          } else if (Array.isArray(msgCol._orderedValues)) {
            for (const m of msgCol._orderedValues) cacheMessageObj(m);
          } else if (msgCol._map) {
            const vals = msgCol._map instanceof Map ? msgCol._map.values() : Object.values(msgCol._map);
            for (const m of vals) cacheMessageObj(m);
          }
        }
      }
    } catch (e) {}
  }

  let chatObserverAttached = false;
  function setupChatDomObserver() {
    if (chatObserverAttached || typeof MutationObserver === 'undefined') return;
    try {
      const target = document.querySelector('[class*="chatContent"], [class*="messagesWrapper"], [role="main"]');
      if (!target) return;
      const obs = new MutationObserver((mutations) => {
        const added = [];
        for (const m of mutations) {
          if (m.addedNodes && m.addedNodes.length > 0) {
            for (let i = 0; i < m.addedNodes.length; i++) {
              if (m.addedNodes[i].nodeType === 1) added.push(m.addedNodes[i]);
            }
          }
        }
        if (added.length > 0) {
          scheduleIdleDomProcess(added);
        }
      });
      obs.observe(target, { childList: true, subtree: true });
      chatObserverAttached = true;
    } catch (e) {}
  }

  function handleIncomingFluxAction(event) {
    if (!event || typeof event !== 'object') return false;

    if (event.type === 'MESSAGE_CREATE' && event.message) {
      cacheMessageObj(event.message);
      return false;
    }

    if (event.type === 'LOAD_MESSAGES_SUCCESS' && Array.isArray(event.messages)) {
      for (const m of event.messages) cacheMessageObj(m);
      return false;
    }

    if (event.type === 'CHANNEL_SELECT') {
      setTimeout(syncActiveChannelMessagesToCache, 180);
      return false;
    }

    const stores = getStores();

    if (event.type === 'MESSAGE_UPDATE' && event.message?.id) {
      const msg = event.message;
      const msgId = String(msg.id);
      const chId = String(msg.channel_id || msg.channelId || getActiveChannelId() || '');

      if (!messageCache.has(msgId) && chId && stores?.MessageStore?.getMessage) {
        try {
          const preStoreMsg = stores.MessageStore.getMessage(chId, msgId);
          if (preStoreMsg) cacheMessageObj(preStoreMsg);
        } catch (e) {}
      }
      if (!messageCache.has(msgId)) {
        const domMsg = extractMessageFromDom(chId, msgId);
        if (domMsg) cacheMessageObj(domMsg);
      }

      const old = messageCache.get(msgId);
      if (
        settings.loggerEnabled &&
        old &&
        typeof msg.content === 'string' &&
        msg.content.trim() !== '' &&
        old.content.trim() !== '' &&
        msg.content !== old.content
      ) {
        const myId = getCurrentUserId();
        const isSelf = myId && String(old.authorId) === String(myId);
        const wasMentioningMe = Boolean(old.mentionedMe || checkMessageMentionsUser(old, myId));
        const nowMentionsMe = checkMessageMentionsUser(msg, myId);
        const isGhostPing = Boolean(wasMentioningMe && !nowMentionsMe);

        pushLoggerEvent({
          id: `${msgId}-edit-${Date.now()}`,
          messageId: msgId,
          type: isGhostPing ? 'GHOST_PING' : 'EDITED',
          isGhostPing,
          author: isSelf ? `${old.author} (Anda)` : old.author,
          channelName: resolveChannelLabel(chId || old.channelId),
          oldContent: old.content,
          content: msg.content,
          attachments: old.attachments || [],
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        });
      }

      cacheMessageObj(msg);
      return false;
    }

    if (event.type === 'MESSAGE_DELETE' && event.id) {
      const msgId = String(event.id);
      const chId = String(event.channelId || event.channel_id || getActiveChannelId() || '');

      if (purgerRunning || recentlyPurgedIds.has(msgId)) {
        return false;
      }

      let cached = messageCache.get(msgId);
      if (!cached && chId && stores?.MessageStore?.getMessage) {
        try {
          const fromStore = stores.MessageStore.getMessage(chId, msgId);
          if (fromStore) {
            cacheMessageObj(fromStore);
            cached = messageCache.get(msgId);
          }
        } catch (e) {}
      }
      if (!cached) {
        cached = extractMessageFromDom(chId, msgId);
        if (cached) cacheMessageObj(cached);
      }

      const myId = getCurrentUserId();
      const isSelf = myId && cached?.authorId && String(cached.authorId) === String(myId);
      const isGhostPing = Boolean(cached?.mentionedMe || checkMessageMentionsUser(cached, myId));

      // Anti-Delete Media Saver: Preserve deleted attachments
      const savedAttachments = (cached?.attachments && cached.attachments.length > 0) ? cached.attachments : [];
      if (savedAttachments.length > 0) {
        for (const att of savedAttachments) {
          const mediaItem = {
            id: `media-${msgId}-${att.id || Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            messageId: msgId,
            author: cached?.author || 'Pengguna',
            channelName: resolveChannelLabel(chId || cached?.channelId),
            filename: att.filename || 'media.png',
            url: att.url,
            proxyUrl: att.proxyUrl || att.url,
            contentType: att.contentType || 'image/png',
            isImage: att.isImage !== false,
            size: att.size || 0,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            timestamp: Date.now()
          };
          savedDeletedMedia.unshift(mediaItem);
          if (savedDeletedMedia.length > 50) savedDeletedMedia.pop();
          emitToUI('MEDIA_SAVED', mediaItem);
        }
      }

      if (settings.loggerEnabled) {
        const authorDisplay = isSelf ? `${cached?.author || 'Pengguna'} (Anda)` : (cached?.author || 'Pengguna');
        const contentDisplay = cached?.content || (savedAttachments.length > 0 ? `[Lampiran: ${savedAttachments.map(a => a.filename || 'media').join(', ')}]` : '[Pesan dihapus]');

        pushLoggerEvent({
          id: `${msgId}-del-${Date.now()}`,
          messageId: msgId,
          type: isGhostPing ? 'GHOST_PING' : 'DELETED',
          isGhostPing,
          author: authorDisplay,
          channelName: resolveChannelLabel(chId || cached?.channelId),
          content: contentDisplay,
          attachments: savedAttachments,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        });
      }

      if (settings.keepDeletedInDom) {
        markDeletedMessageInDom(chId || cached?.channelId || '', msgId, isGhostPing);
        return true;
      }
      return false;
    }

    if (event.type === 'MESSAGE_DELETE_BULK' && Array.isArray(event.ids)) {
      const targetChId = event.channelId || event.channel_id || getActiveChannelId() || '';
      for (const singleId of event.ids) {
        handleIncomingFluxAction({
          type: 'MESSAGE_DELETE',
          id: singleId,
          channelId: targetChId
        }, stores);
      }
      return false;
    }

    // Voice Audit Log Tracker
    if (event.type === 'VOICE_STATE_UPDATE') {
      try {
        const myId = getCurrentUserId();
        const vs = Array.isArray(event.voiceStates)
          ? event.voiceStates.find(s => String(s.userId || s.user_id) === String(myId))
          : (String(event.userId || event.user_id) === String(myId) ? event : null);

        if (vs && myId) {
          const newChId = vs.channelId || vs.channel_id || null;
          const newMute = Boolean(vs.mute);
          const newDeaf = Boolean(vs.deaf);
          const newSelfMute = Boolean(vs.selfMute || vs.self_mute);
          const newSelfDeaf = Boolean(vs.selfDeaf || vs.self_deaf);

          if (!lastMyVoiceState) {
            lastMyVoiceState = {
              channelId: newChId,
              mute: newMute,
              deaf: newDeaf,
              selfMute: newSelfMute,
              selfDeaf: newSelfDeaf
            };
          } else {
            const oldChId = lastMyVoiceState.channelId;
            const oldMute = lastMyVoiceState.mute;
            const oldDeaf = lastMyVoiceState.deaf;

            let auditEvent = null;

            if (oldChId && !newChId) {
              auditEvent = {
                id: `va-${Date.now()}`,
                type: 'DISCONNECT',
                title: 'Terputus dari Voice Channel',
                detail: 'Anda terputus atau dikeluarkan (kick/dc) dari voice channel.',
                channelName: resolveChannelLabel(oldChId),
                badgeColor: '#EF4444',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                timestamp: Date.now()
              };
            } else if (oldChId && newChId && oldChId !== newChId) {
              auditEvent = {
                id: `va-${Date.now()}`,
                type: 'CHANNEL_MOVE',
                title: 'Dipindahkan ke Voice Channel Lain',
                detail: `Channel berpindah ke ${resolveChannelLabel(newChId)} (AFK move / Mod move).`,
                channelName: `${resolveChannelLabel(oldChId)} → ${resolveChannelLabel(newChId)}`,
                badgeColor: '#F59E0B',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                timestamp: Date.now()
              };
            } else if (!oldMute && newMute && !newSelfMute) {
              auditEvent = {
                id: `va-${Date.now()}`,
                type: 'SERVER_MUTE',
                title: 'Server Mute Diterapkan (Admin/Mod)',
                detail: 'Mikrofon Anda di-mute paksa oleh Moderator / Admin server.',
                channelName: resolveChannelLabel(newChId || oldChId),
                badgeColor: '#EC4899',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                timestamp: Date.now()
              };
            } else if (oldMute && !newMute) {
              auditEvent = {
                id: `va-${Date.now()}`,
                type: 'SERVER_UNMUTE',
                title: 'Server Mute Dicabut',
                detail: 'Status Server Mute telah diangkat/dicabut.',
                channelName: resolveChannelLabel(newChId || oldChId),
                badgeColor: '#10B981',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                timestamp: Date.now()
              };
            } else if (!oldDeaf && newDeaf && !newSelfDeaf) {
              auditEvent = {
                id: `va-${Date.now()}`,
                type: 'SERVER_DEAFEN',
                title: 'Server Deafen Diterapkan (Admin/Mod)',
                detail: 'Audio Anda di-deafen paksa oleh Moderator / Admin server.',
                channelName: resolveChannelLabel(newChId || oldChId),
                badgeColor: '#8B5CF6',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                timestamp: Date.now()
              };
            } else if (oldDeaf && !newDeaf) {
              auditEvent = {
                id: `va-${Date.now()}`,
                type: 'SERVER_UNDEAFEN',
                title: 'Server Deafen Dicabut',
                detail: 'Status Server Deafen telah diangkat/dicabut.',
                channelName: resolveChannelLabel(newChId || oldChId),
                badgeColor: '#10B981',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                timestamp: Date.now()
              };
            }

            lastMyVoiceState = {
              channelId: newChId,
              mute: newMute,
              deaf: newDeaf,
              selfMute: newSelfMute,
              selfDeaf: newSelfDeaf
            };

            if (auditEvent) {
              voiceAuditLogs.unshift(auditEvent);
              if (voiceAuditLogs.length > 50) voiceAuditLogs.pop();
              emitToUI('VOICE_AUDIT_EVENT', auditEvent);
            }
          }
        }
      } catch (e) {}
    }

    return false;
  }

  // Fast-Path O(1) Whitelist for Dispatcher: 99% of Discord events exit in ~2 nanoseconds
  const MONO_RELEVANT_ACTIONS = new Set([
    'MESSAGE_CREATE',
    'MESSAGE_UPDATE',
    'MESSAGE_DELETE',
    'MESSAGE_DELETE_BULK',
    'LOAD_MESSAGES_SUCCESS',
    'CHANNEL_SELECT',
    'VOICE_STATE_UPDATE'
  ]);

  function setupFluxLogger() {
    const stores = getStores();
    const dispatcher = stores?.FluxDispatcher;
    if (!dispatcher) return false;

    syncActiveChannelMessagesToCache();

    window.__MONO_ACTIVE_DISPATCH_HANDLER__ = (event) => {
      const type = event?.type;
      if (!type || !MONO_RELEVANT_ACTIONS.has(type)) return false;
      return handleIncomingFluxAction(event);
    };

    // 1. Hook dispatcher.dispatch (Single-layer hook, 0 double execution)
    if (typeof dispatcher.dispatch === 'function' && !dispatcher.__monoDispatchHooked) {
      const origDispatch = dispatcher.dispatch;
      dispatcher.dispatch = function(event) {
        try {
          if (typeof window.__MONO_ACTIVE_DISPATCH_HANDLER__ === 'function') {
            const shouldSuppress = window.__MONO_ACTIVE_DISPATCH_HANDLER__(event);
            if (shouldSuppress) return;
          }
        } catch (e) {}
        return origDispatch.apply(this, arguments);
      };
      dispatcher.__monoDispatchHooked = true;
    }

    // 2. Attach chat DOM MutationObserver to capture rendered messages automatically
    setupChatDomObserver();

    return true;
  }

  // ============================================================================
  // 3. ONE-CLICK MESSAGE CLEANER / PURGER (DM & Server Channel)
  // ============================================================================
  let purgerRunning = false;

  async function fetchUserDmList() {
    const list = [];
    const seenIds = new Set();
    const stores = getStores();

    // 1. Try ChannelStore first
    try {
      let channels = [];
      if (typeof stores?.ChannelStore?.getSortedPrivateChannels === 'function') {
        channels = stores.ChannelStore.getSortedPrivateChannels();
      } else if (typeof stores?.ChannelStore?.getPrivateChannels === 'function') {
        const priv = stores.ChannelStore.getPrivateChannels();
        channels = Array.isArray(priv) ? priv : Object.values(priv || {});
      } else if (typeof stores?.ChannelStore?.getDMChannelIds === 'function') {
        const ids = stores.ChannelStore.getDMChannelIds();
        channels = (Array.isArray(ids) ? ids : []).map(id => stores.ChannelStore.getChannel(id)).filter(Boolean);
      }

      if (Array.isArray(channels)) {
        for (const ch of channels) {
          if (!ch || !ch.id || seenIds.has(String(ch.id))) continue;
          const type = Number(ch.type !== undefined ? ch.type : 1);
          if (type !== 1 && type !== 3) continue;

          let name = '';
          let username = '';
          let globalName = '';
          let recipientId = '';
          let avatarUrl = '';

          if (type === 1) {
            let recObj = (Array.isArray(ch.rawRecipients) && ch.rawRecipients[0]) || null;
            const recId = recObj?.id || (Array.isArray(ch.recipients) ? ch.recipients[0] : (typeof ch.getRecipientId === 'function' ? ch.getRecipientId() : null));
            if (!recObj && recId && stores?.UserStore?.getUser) {
              recObj = stores.UserStore.getUser(recId);
            }
            if (recObj) {
              username = recObj.username || '';
              globalName = recObj.global_name || recObj.globalName || recObj.username || '';
              recipientId = recObj.id || recId || '';
              if (recObj.avatar) {
                avatarUrl = `https://cdn.discordapp.com/avatars/${recipientId}/${recObj.avatar}.webp?size=32`;
              }
            }
            name = globalName || username || `DM #${String(ch.id).slice(-4)}`;
          } else {
            name = ch.name || 'Grup DM';
            if (Array.isArray(ch.rawRecipients)) {
              const memberNames = ch.rawRecipients.map(r => r.global_name || r.username).filter(Boolean);
              if (memberNames.length > 0) name = memberNames.join(', ');
            }
          }

          seenIds.add(String(ch.id));
          list.push({
            id: String(ch.id),
            type,
            name: name || `DM #${String(ch.id).slice(-4)}`,
            username: username || name,
            globalName,
            recipientId,
            avatarUrl,
            lastMessageId: String(ch.lastMessageId || ch.last_message_id || '')
          });
        }
      }
    } catch (e) {}

    // 2. Fall back to /users/@me/channels REST API
    if (list.length === 0) {
      try {
        const res = await discordApiRequest('GET', '/users/@me/channels');
        if (res.ok && Array.isArray(res.body)) {
          for (const ch of res.body) {
            if (!ch || !ch.id || seenIds.has(String(ch.id))) continue;
            const type = Number(ch.type !== undefined ? ch.type : 1);
            if (type !== 1 && type !== 3) continue;

            let name = '';
            let username = '';
            let globalName = '';
            let recipientId = '';
            let avatarUrl = '';

            const firstRec = Array.isArray(ch.recipients) && ch.recipients[0] ? ch.recipients[0] : null;
            if (type === 1 && firstRec) {
              username = firstRec.username || '';
              globalName = firstRec.global_name || firstRec.username || '';
              recipientId = firstRec.id || '';
              if (firstRec.avatar) {
                avatarUrl = `https://cdn.discordapp.com/avatars/${recipientId}/${firstRec.avatar}.webp?size=32`;
              }
              name = globalName || username || `DM #${String(ch.id).slice(-4)}`;
            } else if (type === 3) {
              name = ch.name || 'Grup DM';
              if (Array.isArray(ch.recipients)) {
                const memberNames = ch.recipients.map(r => r.global_name || r.username).filter(Boolean);
                if (memberNames.length > 0) name = memberNames.join(', ');
              }
            }

            seenIds.add(String(ch.id));
            list.push({
              id: String(ch.id),
              type,
              name: name || `DM #${String(ch.id).slice(-4)}`,
              username: username || name,
              globalName,
              recipientId,
              avatarUrl,
              lastMessageId: String(ch.last_message_id || '')
            });
          }
        }
      } catch (e) {}
    }

    list.sort((a, b) => {
      if (a.lastMessageId && b.lastMessageId) {
        return b.lastMessageId.localeCompare(a.lastMessageId, undefined, { numeric: true });
      }
      return (b.lastMessageId ? 1 : 0) - (a.lastMessageId ? 1 : 0);
    });

    return list;
  }

  async function closeDmChannel(channelId) {
    if (!channelId) return { success: false, error: 'Channel ID tidak valid' };
    try {
      const res = await discordApiRequest('DELETE', `/channels/${channelId}`);
      if (res.ok || res.status === 200 || res.status === 204) {
        return { success: true };
      }
      return { success: false, error: res.body?.message || `HTTP ${res.status}` };
    } catch (e) {
      return { success: false, error: e?.message || 'Gagal menutup DM' };
    }
  }

  async function purgeChannelMessages(channelId, options = {}, onProgress = null) {
    if (!channelId) return { deleted: 0, scanned: 0, error: 'Channel ID tidak valid' };

    let currentUserId = getCurrentUserId();
    if (!currentUserId) {
      await sleep(500);
      currentUserId = getCurrentUserId();
    }
    if (!currentUserId) {
      return { deleted: 0, scanned: 0, error: 'Sesi Discord belum terbaca' };
    }

    const maxDelete = Number(options.limit) || 50;
    const keyword = String(options.keyword || '').trim().toLowerCase();
    const channelLabel = options.channelLabel || resolveChannelLabel(channelId);

    let deletedCount = 0;
    let scannedCount = 0;
    let beforeId = null;

    try {
      while (purgerRunning && deletedCount < maxDelete && scannedCount < 4000) {
        const query = beforeId ? `?limit=100&before=${beforeId}` : `?limit=100`;
        const res = await discordApiRequest('GET', `/channels/${channelId}/messages${query}`);

        if (res.status === 429) {
          const waitSec = Number(res.body?.retry_after || 4);
          if (typeof onProgress === 'function') {
            onProgress({
              running: true,
              deleted: deletedCount,
              target: maxDelete,
              channelLabel,
              text: `Anti-Limit: Menunggu ${Math.ceil(waitSec)}s...`
            });
          }
          await sleep(Math.ceil(waitSec * 1000) + 400);
          continue;
        }

        if (!res.ok) {
          return {
            deleted: deletedCount,
            scanned: scannedCount,
            error: `HTTP ${res.status || 'Error'}: ${res.body?.message || 'Akses ditolak'}`
          };
        }

        const messages = Array.isArray(res.body) ? res.body : [];
        if (messages.length === 0) break;

        scannedCount += messages.length;
        beforeId = messages[messages.length - 1]?.id;

        const ownMessages = messages.filter(m => {
          if (!m || String(m.author?.id) !== String(currentUserId)) return false;
          if (keyword && !String(m.content || '').toLowerCase().includes(keyword)) return false;
          return true;
        });

        if (ownMessages.length === 0 && purgerRunning && typeof onProgress === 'function') {
          onProgress({
            running: true,
            deleted: deletedCount,
            target: maxDelete,
            channelLabel,
            text: `Memindai ${channelLabel} (${scannedCount} pesan diperiksa, ${deletedCount} dihapus)...`
          });
        }

        for (const msg of ownMessages) {
          if (!purgerRunning || deletedCount >= maxDelete) break;

          recentlyPurgedIds.add(String(msg.id));
          let delSuccess = false;

          for (let retry = 0; retry < 3 && purgerRunning; retry++) {
            const delRes = await discordApiRequest('DELETE', `/channels/${channelId}/messages/${msg.id}`);
            if (delRes.ok || delRes.status === 204 || delRes.status === 200 || delRes.status === 404) {
              delSuccess = true;
              break;
            }
            if (delRes.status === 429) {
              const retryAfter = Number(delRes.body?.retry_after || 3.2);
              const brakeTripped = recordRateLimitResult(429, retryAfter);
              if (brakeTripped) break;
              if (typeof onProgress === 'function') {
                onProgress({
                  running: true,
                  deleted: deletedCount,
                  target: maxDelete,
                  channelLabel,
                  text: `Safeguard Anti-Limit: Cooldown ${Math.ceil(retryAfter)}s...`
                });
              }
              await sleep(Math.ceil(retryAfter * 1000) + rnd(400, 800));
            } else {
              break;
            }
          }

          if (delSuccess) {
            deletedCount++;
            if (typeof onProgress === 'function') {
              onProgress({
                running: true,
                deleted: deletedCount,
                target: maxDelete,
                channelLabel,
                text: `Menghapus pesan di ${channelLabel} (${deletedCount}/${maxDelete})...`
              });
            }
            await sleep(getHumanizedJitter(1100));
          }
        }

        if (messages.length < 100) break;
        await sleep(350);
      }
    } catch (e) {
      return { deleted: deletedCount, scanned: scannedCount, error: e?.message || 'Error scanning messages' };
    }

    return { deleted: deletedCount, scanned: scannedCount, error: null };
  }

  async function runMessagePurger(options = {}) {
    if (purgerRunning) return;
    let channelId = options.channelId || getActiveChannelId();
    if (!channelId) {
      await sleep(250);
      channelId = options.channelId || getActiveChannelId();
    }

    if (!channelId) {
      emitToUI('PURGE_STATUS', {
        running: false,
        text: 'Buka chat DM atau channel server terlebih dahulu, atau gunakan tab "Hapus DM".'
      });
      return;
    }

    let currentUserId = getCurrentUserId();
    if (!currentUserId) {
      emitToUI('PURGE_STATUS', { running: true, deleted: 0, target: 50, text: 'Menghubungkan sesi Discord...' });
      await sleep(600);
      currentUserId = getCurrentUserId();
    }

    if (!currentUserId) {
      emitToUI('PURGE_STATUS', {
        running: false,
        text: 'Sesi akun belum terbaca. Ketik/klik di ruang chat Discord lalu coba lagi.'
      });
      return;
    }

    const channelLabel = resolveChannelLabel(channelId);
    const maxDelete = Number(options.limit) || 50;
    purgerRunning = true;

    emitToUI('PURGE_STATUS', {
      running: true,
      deleted: 0,
      target: maxDelete,
      channelLabel,
      text: `Memindai pesan milikmu di ${channelLabel}...`
    });

    const result = await purgeChannelMessages(channelId, {
      limit: maxDelete,
      keyword: options.keyword,
      channelLabel
    }, (prog) => {
      emitToUI('PURGE_STATUS', prog);
    });

    if (options.closeDm && purgerRunning && isChannelDm(channelId)) {
      emitToUI('PURGE_STATUS', {
        running: true,
        deleted: result.deleted,
        target: maxDelete,
        channelLabel,
        text: `Menutup channel DM ${channelLabel}...`
      });
      await closeDmChannel(channelId);
      await sleep(350);
    }

    const wasStopped = !purgerRunning;
    purgerRunning = false;

    if (result.error) {
      emitToUI('PURGE_STATUS', {
        running: false,
        deleted: result.deleted,
        target: maxDelete,
        channelLabel,
        text: `Gagal memuat pesan: ${result.error}`
      });
      return;
    }

    emitToUI('PURGE_STATUS', {
      running: false,
      deleted: result.deleted,
      target: maxDelete,
      channelLabel,
      text: wasStopped
        ? `Dihentikan (${result.deleted} pesan dihapus).`
        : (result.deleted === 0
            ? `Tidak ditemukan pesan milikmu yang cocok di ${channelLabel} (${result.scanned} pesan diperiksa).`
            : `Selesai! ${result.deleted} pesan berhasil dihapus dari ${channelLabel}.${options.closeDm ? ' (DM telah ditutup)' : ''}`)
    });
  }

  async function runDmPurger(options = {}) {
    if (purgerRunning) return;

    let currentUserId = getCurrentUserId();
    if (!currentUserId) {
      emitToUI('PURGE_STATUS', { running: true, deleted: 0, target: 50, text: 'Menghubungkan sesi Discord...' });
      await sleep(600);
      currentUserId = getCurrentUserId();
    }

    if (!currentUserId) {
      emitToUI('PURGE_STATUS', {
        running: false,
        text: 'Sesi belum terbaca. Ketik/klik di ruang chat lalu coba lagi.'
      });
      return;
    }

    purgerRunning = true;
    const targetMode = options.target || 'all';
    const maxPerDm = Number(options.limit) || 50;
    const shouldClose = Boolean(options.closeDm);

    emitToUI('PURGE_STATUS', {
      running: true,
      deleted: 0,
      target: maxPerDm,
      text: 'Mengambil daftar percakapan DM aktif...'
    });

    let dmList = [];
    if (targetMode === 'all') {
      dmList = await fetchUserDmList();
      if (!purgerRunning) return;
      if (dmList.length === 0) {
        const actId = getActiveChannelId();
        if (actId && isChannelDm(actId)) {
          const actLabel = resolveChannelLabel(actId);
          dmList = [{ id: actId, name: actLabel, username: actLabel }];
        }
      }
      if (dmList.length === 0) {
        purgerRunning = false;
        emitToUI('PURGE_STATUS', {
          running: false,
          deleted: 0,
          target: maxPerDm,
          text: 'Tidak ada daftar DM yang ditemukan. Buka salah satu DM teman di Discord lalu coba lagi.'
        });
        return;
      }
    } else {
      const singleId = String(targetMode);
      const chLabel = resolveChannelLabel(singleId);
      dmList = [{ id: singleId, name: chLabel, username: chLabel }];
    }

    let totalDeleted = 0;
    let processedDms = 0;
    const totalDms = dmList.length;

    for (let i = 0; i < totalDms; i++) {
      if (!purgerRunning) break;
      const dm = dmList[i];
      const dmLabel = dm.name || dm.username || `DM #${dm.id.slice(-4)}`;

      emitToUI('PURGE_STATUS', {
        running: true,
        deleted: totalDeleted,
        target: maxPerDm * totalDms,
        channelLabel: dmLabel,
        text: `[DM ${i + 1}/${totalDms}] Memeriksa DM ${dmLabel} (Total terhapus: ${totalDeleted})...`
      });

      const res = await purgeChannelMessages(dm.id, {
        limit: maxPerDm,
        keyword: options.keyword,
        channelLabel: dmLabel
      }, (prog) => {
        emitToUI('PURGE_STATUS', {
          ...prog,
          deleted: totalDeleted + prog.deleted,
          target: maxPerDm * totalDms,
          text: `[DM ${i + 1}/${totalDms}] ${dmLabel}: ${prog.deleted}/${maxPerDm} pesan (Total: ${totalDeleted + prog.deleted})`
        });
      });

      totalDeleted += res.deleted;
      processedDms++;

      if (shouldClose && purgerRunning) {
        emitToUI('PURGE_STATUS', {
          running: true,
          deleted: totalDeleted,
          target: maxPerDm * totalDms,
          channelLabel: dmLabel,
          text: `[DM ${i + 1}/${totalDms}] Menutup DM ${dmLabel}...`
        });
        await closeDmChannel(dm.id);
        await sleep(350);
      }

      if (i < totalDms - 1 && purgerRunning) {
        await sleep(rnd(750, 1200));
      }
    }

    const wasStopped = !purgerRunning;
    purgerRunning = false;

    emitToUI('PURGE_STATUS', {
      running: false,
      deleted: totalDeleted,
      target: maxPerDm * totalDms,
      text: wasStopped
        ? `Dihentikan. ${totalDeleted} pesan berhasil dihapus dari ${processedDms}/${totalDms} DM.`
        : (totalDeleted === 0
            ? `Selesai! Tidak ada pesan milikmu yang ditemukan di ${totalDms} DM.`
            : `Selesai! Berhasil menghapus ${totalDeleted} pesan dari ${processedDms} DM.${shouldClose ? ' (DM telah ditutup)' : ''}`)
    });
  }

  // ============================================================================
  // 4. SEND CUSTOM EMOJI / SOUNDBOARD DIRECTLY TO ACTIVE CHANNEL
  // ============================================================================
  async function sendMediaUrlToActiveChannel(mediaUrl) {
    const channelId = getActiveChannelId();
    if (!channelId) {
      return { success: false, error: 'Buka ruang chat / DM terlebih dahulu' };
    }
    try {
      const nonce = String((BigInt(Date.now() - 1420070400000) << 22n) + BigInt(rnd(1000, 999999)));
      const res = await discordApiRequest('POST', `/channels/${channelId}/messages`, {
        content: mediaUrl,
        tts: false,
        flags: 0,
        nonce
      });
      if (res.ok) {
        return { success: true };
      }
      return {
        success: false,
        error: res.body?.message || `Gagal mengirim (HTTP ${res.status || 'Error'})`
      };
    } catch (e) {
      return { success: false, error: e?.message || 'Gagal mengirim ke channel ini' };
    }
  }

  // ============================================================================
  // 5. WEBHOOK EMBED STUDIO (1-Click Auto-Webhook & Rich Embed Sender)
  // ============================================================================
  async function getOrCreateChannelWebhook() {
    const channelId = getActiveChannelId();
    if (!channelId) {
      return { success: false, error: 'Buka channel server terlebih dahulu' };
    }

    const listRes = await discordApiRequest('GET', `/channels/${channelId}/webhooks`);
    if (listRes.ok && Array.isArray(listRes.body)) {
      const existing = listRes.body.find(w => w && w.id && w.token);
      if (existing) {
        return {
          success: true,
          webhookUrl: `https://discord.com/api/v9/webhooks/${existing.id}/${existing.token}`,
          name: existing.name || 'Webhook'
        };
      }
    }

    const createRes = await discordApiRequest('POST', `/channels/${channelId}/webhooks`, {
      name: 'MONO Studio'
    });
    if (createRes.ok && createRes.body?.id && createRes.body?.token) {
      return {
        success: true,
        webhookUrl: `https://discord.com/api/v9/webhooks/${createRes.body.id}/${createRes.body.token}`,
        name: createRes.body.name || 'MONO Studio'
      };
    }

    return {
      success: false,
      error: createRes.body?.message || 'Tidak memiliki izin Manage Webhooks di channel ini'
    };
  }

  // Zero-Origin Sandboxed Iframe Executor (Sends Origin: null to satisfy Discord origin requirements)
  function postWebhookZeroOrigin(url, body) {
    return new Promise((resolve) => {
      let settled = false;
      const reqId = `wh_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      let iframe = null;

      const finish = (result) => {
        if (settled) return;
        settled = true;
        window.removeEventListener('message', onMsg);
        if (iframe && iframe.parentNode) {
          try { iframe.remove(); } catch (e) {}
        }
        resolve(result);
      };

      const timer = setTimeout(() => {
        finish({ ok: false, status: 0, body: { message: 'Timeout mengirim webhook' } });
      }, 8000);

      function onMsg(e) {
        if (!e.data || e.data.type !== 'MONO_WH_RES' || e.data.id !== reqId) return;
        clearTimeout(timer);
        let parsed = {};
        try {
          parsed = e.data.text ? JSON.parse(e.data.text) : {};
        } catch (err) {}
        finish({
          ok: Boolean(e.data.ok),
          status: e.data.status || 0,
          body: parsed
        });
      }

      window.addEventListener('message', onMsg);

      try {
        const scriptWithNonce = document.querySelector('script[nonce]');
        const nonce = scriptWithNonce ? (scriptWithNonce.nonce || scriptWithNonce.getAttribute('nonce') || '') : '';
        const nonceAttr = nonce ? ` nonce="${nonce}"` : '';

        iframe = document.createElement('iframe');
        iframe.style.display = 'none';
        iframe.setAttribute('sandbox', 'allow-scripts'); // Opaque origin -> Origin: null!
        iframe.srcdoc = `<!DOCTYPE html><html><head><script${nonceAttr}>
          window.addEventListener('message', async function(ev) {
            var d = ev.data;
            if (!d || d.type !== 'MONO_WH_REQ') return;
            try {
              var r = await fetch(d.url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(d.body)
              });
              var t = await r.text();
              parent.postMessage({ type: 'MONO_WH_RES', id: d.id, ok: r.ok, status: r.status, text: t }, '*');
            } catch (err) {
              parent.postMessage({ type: 'MONO_WH_RES', id: d.id, ok: false, status: 0, text: JSON.stringify({ message: err.message }) }, '*');
            }
          });
        <\/script></head><body></body></html>`;

        iframe.onload = () => {
          try {
            iframe.contentWindow.postMessage({
              type: 'MONO_WH_REQ',
              id: reqId,
              url,
              body
            }, '*');
          } catch (err) {
            clearTimeout(timer);
            finish({ ok: false, status: 0, body: { message: err.message } });
          }
        };

        (document.body || document.documentElement).appendChild(iframe);
      } catch (e) {
        clearTimeout(timer);
        finish({ ok: false, status: 0, body: { message: e?.message || 'Iframe error' } });
      }
    });
  }

  async function sendStudioEmbed(payload = {}) {
    let targetWebhookUrl = String(payload.webhookUrl || '').trim();

    if (!targetWebhookUrl) {
      const autoWh = await getOrCreateChannelWebhook();
      if (!autoWh.success) {
        return { success: false, error: autoWh.error };
      }
      targetWebhookUrl = autoWh.webhookUrl;
    }

    const colorHex = String(payload.color || '#5865F2').replace('#', '').trim();
    const colorInt = parseInt(colorHex, 16);

    const embed = {
      color: Number.isNaN(colorInt) ? 0x5865F2 : colorInt
    };
    if (payload.title && String(payload.title).trim()) {
      embed.title = String(payload.title).trim();
    }
    if (payload.description && String(payload.description).trim()) {
      embed.description = String(payload.description).trim();
    }
    if (payload.imageUrl && String(payload.imageUrl).trim().startsWith('http')) {
      embed.image = { url: String(payload.imageUrl).trim() };
    }
    if (payload.footer && String(payload.footer).trim()) {
      embed.footer = { text: String(payload.footer).trim() };
      embed.timestamp = new Date().toISOString();
    }

    if (!embed.title && !embed.description && !embed.image) {
      return { success: false, error: 'Isi minimal Judul atau Deskripsi Embed' };
    }

    const body = {
      embeds: [embed]
    };
    if (payload.botName && String(payload.botName).trim()) {
      body.username = String(payload.botName).trim();
    }
    if (payload.avatarUrl && String(payload.avatarUrl).trim().startsWith('http')) {
      body.avatar_url = String(payload.avatarUrl).trim();
    }

    const urlWithWait = targetWebhookUrl.includes('?') ? `${targetWebhookUrl}&wait=true` : `${targetWebhookUrl}?wait=true`;

    // Engine 1: Try direct request (works when rules.json or Electron webRequest stripped Origin)
    let res = await discordApiRequest('POST', urlWithWait, body);

    // Engine 2: If Discord returned 400 "Invalid request origin" (code 50067), use Zero-Origin Sandboxed Iframe (Origin: null)
    if (!res.ok && (res.status === 400 || res.body?.code === 50067 || String(res.body?.message || '').toLowerCase().includes('origin'))) {
      res = await postWebhookZeroOrigin(urlWithWait, body);
    }

    if (res.ok) {
      return { success: true, webhookUrl: targetWebhookUrl };
    }
    return {
      success: false,
      error: res.body?.message || `Gagal mengirim Embed (HTTP ${res.status || 'Error'})`
    };
  }

  // ============================================================================
  // 6. AUTO SETUP SERVER (SERVER ARCHITECT - 1-CLICK TEMPLATES & PERMISSIONS)
  // ============================================================================
  let architectRunning = false;

  function formatChannelName(icon, slug, style, isVoice = false) {
    const cleanName = isVoice ? slug : slug.toLowerCase().replace(/\s+/g, '-');
    if (style === 'bracket') {
      return `『${icon}』${cleanName}`;
    }
    if (style === 'box') {
      return `│「${icon}」${cleanName}`;
    }
    // Default 'minimal'
    return `${icon}・${cleanName}`;
  }

  // Discord Permissions Bitfield Constants (BigInt)
  const PERMS = {
    CREATE_INSTANT_INVITE: 1n << 0n,
    KICK_MEMBERS: 1n << 1n,
    BAN_MEMBERS: 1n << 2n,
    ADMINISTRATOR: 1n << 3n,
    MANAGE_CHANNELS: 1n << 4n,
    MANAGE_GUILD: 1n << 5n,
    ADD_REACTIONS: 1n << 6n,
    VIEW_AUDIT_LOG: 1n << 7n,
    PRIORITY_SPEAKER: 1n << 8n,
    STREAM: 1n << 9n,
    VIEW_CHANNEL: 1n << 10n,
    SEND_MESSAGES: 1n << 11n,
    SEND_TTS_MESSAGES: 1n << 12n,
    MANAGE_MESSAGES: 1n << 13n,
    EMBED_LINKS: 1n << 14n,
    ATTACH_FILES: 1n << 15n,
    READ_MESSAGE_HISTORY: 1n << 16n,
    MENTION_EVERYONE: 1n << 17n,
    USE_EXTERNAL_EMOJIS: 1n << 18n,
    VIEW_GUILD_INSIGHTS: 1n << 19n,
    CONNECT: 1n << 20n,
    SPEAK: 1n << 21n,
    MUTE_MEMBERS: 1n << 22n,
    DEAFEN_MEMBERS: 1n << 23n,
    MOVE_MEMBERS: 1n << 24n,
    USE_VAD: 1n << 25n,
    CHANGE_NICKNAME: 1n << 26n,
    MANAGE_NICKNAMES: 1n << 27n,
    MANAGE_ROLES: 1n << 28n,
    MANAGE_WEBHOOKS: 1n << 29n,
    MANAGE_GUILD_EXPRESSIONS: 1n << 30n,
    USE_APPLICATION_COMMANDS: 1n << 31n,
    REQUEST_TO_SPEAK: 1n << 32n,
    MANAGE_EVENTS: 1n << 33n,
    MANAGE_THREADS: 1n << 34n,
    CREATE_PUBLIC_THREADS: 1n << 35n,
    CREATE_PRIVATE_THREADS: 1n << 36n,
    USE_EXTERNAL_STICKERS: 1n << 37n,
    SEND_MESSAGES_IN_THREADS: 1n << 38n,
    USE_EMBEDDED_ACTIVITIES: 1n << 39n,
    MODERATE_MEMBERS: 1n << 40n,
    VIEW_CREATOR_MONETIZATION_ANALYTICS: 1n << 41n,
    USE_SOUNDBOARD: 1n << 42n,
    CREATE_GUILD_EXPRESSIONS: 1n << 43n,
    CREATE_EVENTS: 1n << 44n,
    USE_EXTERNAL_SOUNDS: 1n << 45n,
    SEND_VOICE_MESSAGES: 1n << 46n
  };

  // Explicit Role Bitfields
  const ROLE_PERMS_ADMIN = String(PERMS.ADMINISTRATOR);

  const ROLE_PERMS_STAFF = String(
    PERMS.VIEW_CHANNEL |
    PERMS.SEND_MESSAGES |
    PERMS.EMBED_LINKS |
    PERMS.ATTACH_FILES |
    PERMS.READ_MESSAGE_HISTORY |
    PERMS.ADD_REACTIONS |
    PERMS.USE_EXTERNAL_EMOJIS |
    PERMS.USE_EXTERNAL_STICKERS |
    PERMS.CONNECT |
    PERMS.SPEAK |
    PERMS.STREAM |
    PERMS.USE_VAD |
    PERMS.PRIORITY_SPEAKER |
    PERMS.CHANGE_NICKNAME |
    PERMS.MANAGE_NICKNAMES |
    PERMS.KICK_MEMBERS |
    PERMS.BAN_MEMBERS |
    PERMS.MANAGE_CHANNELS |
    PERMS.MANAGE_GUILD |
    PERMS.MANAGE_MESSAGES |
    PERMS.MUTE_MEMBERS |
    PERMS.DEAFEN_MEMBERS |
    PERMS.MOVE_MEMBERS |
    PERMS.MANAGE_ROLES |
    PERMS.MANAGE_WEBHOOKS |
    PERMS.MANAGE_GUILD_EXPRESSIONS |
    PERMS.MANAGE_EVENTS |
    PERMS.CREATE_EVENTS |
    PERMS.MANAGE_THREADS |
    PERMS.CREATE_PUBLIC_THREADS |
    PERMS.CREATE_PRIVATE_THREADS |
    PERMS.SEND_MESSAGES_IN_THREADS |
    PERMS.MODERATE_MEMBERS |
    PERMS.VIEW_AUDIT_LOG |
    PERMS.MENTION_EVERYONE |
    PERMS.USE_APPLICATION_COMMANDS
  );

  const ROLE_PERMS_MOD = String(
    PERMS.VIEW_CHANNEL |
    PERMS.SEND_MESSAGES |
    PERMS.EMBED_LINKS |
    PERMS.ATTACH_FILES |
    PERMS.READ_MESSAGE_HISTORY |
    PERMS.ADD_REACTIONS |
    PERMS.USE_EXTERNAL_EMOJIS |
    PERMS.USE_EXTERNAL_STICKERS |
    PERMS.CONNECT |
    PERMS.SPEAK |
    PERMS.STREAM |
    PERMS.USE_VAD |
    PERMS.MUTE_MEMBERS |
    PERMS.DEAFEN_MEMBERS |
    PERMS.MOVE_MEMBERS |
    PERMS.CHANGE_NICKNAME |
    PERMS.MANAGE_NICKNAMES |
    PERMS.KICK_MEMBERS |
    PERMS.MANAGE_MESSAGES |
    PERMS.MANAGE_EVENTS |
    PERMS.CREATE_EVENTS |
    PERMS.MANAGE_THREADS |
    PERMS.CREATE_PUBLIC_THREADS |
    PERMS.SEND_MESSAGES_IN_THREADS |
    PERMS.MODERATE_MEMBERS |
    PERMS.VIEW_AUDIT_LOG |
    PERMS.USE_APPLICATION_COMMANDS
  );

  const ROLE_PERMS_VIP = String(
    PERMS.VIEW_CHANNEL |
    PERMS.SEND_MESSAGES |
    PERMS.EMBED_LINKS |
    PERMS.ATTACH_FILES |
    PERMS.READ_MESSAGE_HISTORY |
    PERMS.ADD_REACTIONS |
    PERMS.USE_EXTERNAL_EMOJIS |
    PERMS.USE_EXTERNAL_STICKERS |
    PERMS.CONNECT |
    PERMS.SPEAK |
    PERMS.STREAM |
    PERMS.USE_VAD |
    PERMS.CHANGE_NICKNAME |
    PERMS.USE_APPLICATION_COMMANDS |
    PERMS.CREATE_PUBLIC_THREADS |
    PERMS.SEND_MESSAGES_IN_THREADS |
    PERMS.USE_SOUNDBOARD |
    PERMS.USE_EMBEDDED_ACTIVITIES
  );

  // Strictly NO CREATE_EVENTS, NO MANAGE_EVENTS, NO MENTION_EVERYONE, NO MANAGE_CHANNELS
  const ROLE_PERMS_MEMBER = String(
    PERMS.VIEW_CHANNEL |
    PERMS.SEND_MESSAGES |
    PERMS.EMBED_LINKS |
    PERMS.ATTACH_FILES |
    PERMS.READ_MESSAGE_HISTORY |
    PERMS.ADD_REACTIONS |
    PERMS.USE_EXTERNAL_EMOJIS |
    PERMS.USE_EXTERNAL_STICKERS |
    PERMS.CONNECT |
    PERMS.SPEAK |
    PERMS.STREAM |
    PERMS.USE_VAD |
    PERMS.CHANGE_NICKNAME |
    PERMS.USE_APPLICATION_COMMANDS |
    PERMS.USE_SOUNDBOARD |
    PERMS.SEND_VOICE_MESSAGES
  );

  const SAFE_EVERYONE_PERMS = ROLE_PERMS_MEMBER;

  const SERVER_TEMPLATES = {
    store: {
      name: 'Store / Marketplace Server',
      roles: [
        { name: '👑 Store Owner', color: 0xF59E0B, hoist: true, staff: true, permissions: ROLE_PERMS_ADMIN },
        { name: '💼 Official Seller', color: 0x38BDF8, hoist: true, staff: true, permissions: ROLE_PERMS_STAFF },
        { name: '💎 Verified Buyer', color: 0x10B981, hoist: true, staff: false, permissions: ROLE_PERMS_VIP },
        { name: '👤 Customer', color: 0x71717A, hoist: false, staff: false, permissions: ROLE_PERMS_MEMBER }
      ],
      categories: [
        {
          name: '📢 ━━━ STORE INFO ━━━',
          access: 'readonly',
          channels: [
            { icon: '📜', name: 'terms-of-service', type: 0, starterMsg: `## 📜 TERMS OF SERVICE & GARANSI\n1. Harap membaca deskripsi produk sebelum melakukan pembayaran.\n2. Garansi berlaku sesuai ketentuan masing-masing produk dengan wajib menyertakan bukti transaksi.\n3. Transaksi resmi hanya dilakukan melalui tiket di server ini.` },
            { icon: '💳', name: 'payment-methods', type: 0, starterMsg: `## 💳 METODE PEMBAYARAN RESMI\n• **QRIS All Payment** : *(Tersedia di dalam Tiket Order)*\n• **Transfer Bank (BCA / Mandiri)** : *(Tersedia di dalam Tiket Order)*\n• **E-Wallet (Dana / GoPay / OVO)** : *(Tersedia di dalam Tiket Order)*\n\n*Harap konfirmasi bukti transfer hanya di dalam ruang tiket pesanan.*` },
            { icon: '🛡️', name: 'anti-scam-notice', type: 0, starterMsg: `## 🛡️ PERINGATAN ANTI-SCAM\n• Admin / Seller resmi **TIDAK PERNAH** menghubungi atau meminta pembayaran duluan lewat DM pribadi.\n• Selalu pastikan role penjual adalah **👑 Store Owner** atau **💼 Official Seller**.\n• Gunakan channel tiket untuk seluruh transaksi agar aman.` },
            { icon: '⭐', name: 'how-to-order', type: 0, starterMsg: `## ⭐ CARA ORDER / PEMESANAN\n1. Cek produk dan daftar harga di kategori **CATALOG & PRICING**.\n2. Buka tiket pesanan di channel **create-ticket** atau hubungi Seller.\n3. Kirim format pemesanan:\n\`\`\`\nNama Produk : \nJumlah      : \nPembayaran  : QRIS / Dana / Bank\n\`\`\`` }
          ]
        },
        {
          name: '📦 ━━━ CATALOG & PRICING ━━━',
          access: 'readonly',
          channels: [
            { icon: '💎', name: 'product-catalog', type: 0 },
            { icon: '🏷️', name: 'price-list', type: 0 },
            { icon: '🔥', name: 'promo-flash-sale', type: 0 },
            { icon: '📦', name: 'stock-updates', type: 0 }
          ]
        },
        {
          name: '🎫 ━━━ ORDER & SUPPORT ━━━',
          access: 'public',
          channels: [
            { icon: '📩', name: 'create-ticket', type: 0, access: 'readonly', starterMsg: `## 📩 BUKA TIKET PESANAN\nSilakan hubungi **Official Seller** atau klik tombol tiket di bawah untuk melakukan pembelian & konsultasi.` },
            { icon: '❓', name: 'ask-seller', type: 0 },
            { icon: '💬', name: 'customer-lounge', type: 0 }
          ]
        },
        {
          name: '🌟 ━━━ REPUTATION & VOUCH ━━━',
          access: 'public',
          channels: [
            { icon: '📸', name: 'transaction-proof', type: 0, access: 'readonly' },
            { icon: '⭐', name: 'customer-vouch', type: 0, starterMsg: `## ⭐ TESTIMONI & ULASAN PELANGGAN\nTerima kasih telah berbelanja! Silakan tulis ulasan & pengalaman transaksi kamu di channel ini.` }
          ]
        },
        {
          name: '🔒 ━━━ STORE MANAGEMENT ━━━',
          access: 'staff',
          channels: [
            { icon: '💼', name: 'staff-orders', type: 0 },
            { icon: '📊', name: 'sales-logs', type: 0 },
            { icon: '🔊', name: 'Staff Office', type: 2 }
          ]
        }
      ]
    },
    gaming: {
      name: 'Gaming & Esport Community',
      roles: [
        { name: '👑 Server Owner', color: 0xF59E0B, hoist: true, staff: true, permissions: ROLE_PERMS_ADMIN },
        { name: '🛡️ Admin', color: 0xEF4444, hoist: true, staff: true, permissions: ROLE_PERMS_STAFF },
        { name: '⚔️ Moderator', color: 0x38BDF8, hoist: true, staff: true, permissions: ROLE_PERMS_MOD },
        { name: '💎 VIP / Booster', color: 0xA855F7, hoist: true, staff: false, permissions: ROLE_PERMS_VIP },
        { name: '🎮 Member', color: 0x10B981, hoist: false, staff: false, permissions: ROLE_PERMS_MEMBER }
      ],
      categories: [
        {
          name: '📌 ━━━ INFORMATION ━━━',
          access: 'readonly',
          channels: [
            { icon: '📢', name: 'announcements', type: 0, starterMsg: `## 📢 SELAMAT DATANG DI KOMUNITAS\nServer telah dikonfigurasi secara rapi. Pantau channel ini untuk info turnamen, event, dan pengumuman terbaru!` },
            { icon: '📜', name: 'rules-and-info', type: 0, starterMsg: `## 📜 PERATURAN SERVER\n1. Hormati sesama member, dilarang toxic berlebihan atau SARA.\n2. Dilarang mengirim link phishing, scam, atau promosi tanpa izin.\n3. Gunakan channel sesuai fungsinya masing-masing.` },
            { icon: '🎁', name: 'giveaway-events', type: 0 }
          ]
        },
        {
          name: '💬 ━━━ MAIN LOUNGE ━━━',
          access: 'public',
          channels: [
            { icon: '💬', name: 'general-chat', type: 0 },
            { icon: '🎮', name: 'cari-mabar-lfg', type: 0 },
            { icon: '📷', name: 'clips-and-media', type: 0 },
            { icon: '🤖', name: 'bot-commands', type: 0 }
          ]
        },
        {
          name: '🔊 ━━━ VOICE CHANNELS ━━━',
          access: 'public',
          channels: [
            { icon: '🔊', name: 'General Lounge', type: 2 },
            { icon: '🎮', name: 'Duo Room', type: 2, userLimit: 2 },
            { icon: '🎮', name: 'Squad Room #1', type: 2, userLimit: 4 },
            { icon: '🎮', name: 'Squad Room #2', type: 2, userLimit: 5 },
            { icon: '💤', name: 'AFK Room', type: 2 }
          ]
        },
        {
          name: '🔒 ━━━ STAFF AREA ━━━',
          access: 'staff',
          channels: [
            { icon: '🛡️', name: 'staff-discussion', type: 0 },
            { icon: '📋', name: 'mod-logs', type: 0 },
            { icon: '🔊', name: 'Staff Voice', type: 2 }
          ]
        }
      ]
    },
    creator: {
      name: 'Content Creator & Streamer Hub',
      roles: [
        { name: '👑 Creator', color: 0xF59E0B, hoist: true, staff: true, permissions: ROLE_PERMS_ADMIN },
        { name: '🛡️ Head Mod', color: 0x38BDF8, hoist: true, staff: true, permissions: ROLE_PERMS_STAFF },
        { name: '💖 Supporter', color: 0xEC4899, hoist: true, staff: false, permissions: ROLE_PERMS_VIP },
        { name: '👥 Community', color: 0xA1A1AA, hoist: false, staff: false, permissions: ROLE_PERMS_MEMBER }
      ],
      categories: [
        {
          name: '📌 ━━━ BULLETIN ━━━',
          access: 'readonly',
          channels: [
            { icon: '📢', name: 'announcements', type: 0 },
            { icon: '🔴', name: 'live-and-uploads', type: 0 },
            { icon: '📜', name: 'server-rules', type: 0, starterMsg: `## 📜 PERATURAN KOMUNITAS\n1. Jaga kenyamanan bersama dan saling menghormati.\n2. Dilarang spam atau self-promo tanpa izin moderator.\n3. Bagikan karya, meme, atau klip di channel yang telah disediakan.` }
          ]
        },
        {
          name: '💬 ━━━ COMMUNITY ━━━',
          access: 'public',
          channels: [
            { icon: '💬', name: 'general-chat', type: 0 },
            { icon: '🎨', name: 'fan-art-showcase', type: 0 },
            { icon: '😂', name: 'memes-and-clips', type: 0 },
            { icon: '💡', name: 'content-suggestions', type: 0 }
          ]
        },
        {
          name: '🔊 ━━━ VOICE HANGOUT ━━━',
          access: 'public',
          channels: [
            { icon: '🔊', name: 'Community Lounge', type: 2 },
            { icon: '🎙️', name: 'On-Stream Voice', type: 2, userLimit: 5 },
            { icon: '🎮', name: 'Viewer Games', type: 2 }
          ]
        },
        {
          name: '🔒 ━━━ MODERATION ━━━',
          access: 'staff',
          channels: [
            { icon: '🛡️', name: 'mod-chat', type: 0 },
            { icon: '📋', name: 'server-logs', type: 0 }
          ]
        }
      ]
    },
    tech: {
      name: 'Tech, Coding & Study Hub',
      roles: [
        { name: '👑 Founder', color: 0x5865F2, hoist: true, staff: true, permissions: ROLE_PERMS_ADMIN },
        { name: '🛡️ Maintainer', color: 0x38BDF8, hoist: true, staff: true, permissions: ROLE_PERMS_STAFF },
        { name: '💻 Senior Dev', color: 0x10B981, hoist: true, staff: false, permissions: ROLE_PERMS_VIP },
        { name: '📘 Member', color: 0x71717A, hoist: false, staff: false, permissions: ROLE_PERMS_MEMBER }
      ],
      categories: [
        {
          name: '📌 ━━━ START HERE ━━━',
          access: 'readonly',
          channels: [
            { icon: '📢', name: 'announcements', type: 0 },
            { icon: '📜', name: 'code-of-conduct', type: 0 },
            { icon: '📚', name: 'learning-resources', type: 0 }
          ]
        },
        {
          name: '💻 ━━━ DEV & STUDY ━━━',
          access: 'public',
          channels: [
            { icon: '💬', name: 'general-discussion', type: 0 },
            { icon: '🆘', name: 'coding-help', type: 0 },
            { icon: '🚀', name: 'project-showcase', type: 0 },
            { icon: '🤖', name: 'bot-sandbox', type: 0 }
          ]
        },
        {
          name: '🔊 ━━━ COWORKING & VOICE ━━━',
          access: 'public',
          channels: [
            { icon: '🔊', name: 'Focus Study Silent', type: 2 },
            { icon: '💻', name: 'Pair Programming', type: 2, userLimit: 2 },
            { icon: '🎙️', name: 'Tech Discussion', type: 2 }
          ]
        },
        {
          name: '🔒 ━━━ CORE TEAM ━━━',
          access: 'staff',
          channels: [
            { icon: '🛡️', name: 'core-team', type: 0 },
            { icon: '📋', name: 'system-logs', type: 0 }
          ]
        }
      ]
    }
  };

  function buildOverwrites(accessType, guildId, staffRoleIds = []) {
    const VIEW_CHANNEL = PERMS.VIEW_CHANNEL;
    const SEND_MESSAGES = PERMS.SEND_MESSAGES;
    const SEND_MESSAGES_IN_THREADS = PERMS.SEND_MESSAGES_IN_THREADS;
    const CREATE_PUBLIC_THREADS = PERMS.CREATE_PUBLIC_THREADS;
    const CREATE_PRIVATE_THREADS = PERMS.CREATE_PRIVATE_THREADS;
    const ADD_REACTIONS = PERMS.ADD_REACTIONS;
    const MENTION_EVERYONE = PERMS.MENTION_EVERYONE;
    const ATTACH_FILES = PERMS.ATTACH_FILES;
    const EMBED_LINKS = PERMS.EMBED_LINKS;
    const MANAGE_MESSAGES = PERMS.MANAGE_MESSAGES;
    const MANAGE_THREADS = PERMS.MANAGE_THREADS;
    const CREATE_EVENTS = PERMS.CREATE_EVENTS;
    const MANAGE_EVENTS = PERMS.MANAGE_EVENTS;
    const USE_APPLICATION_COMMANDS = PERMS.USE_APPLICATION_COMMANDS;

    if (accessType === 'readonly') {
      const overwrites = [
        {
          id: String(guildId),
          type: 0,
          allow: String(VIEW_CHANNEL | ADD_REACTIONS),
          deny: String(
            SEND_MESSAGES |
            SEND_MESSAGES_IN_THREADS |
            CREATE_PUBLIC_THREADS |
            CREATE_PRIVATE_THREADS |
            MENTION_EVERYONE |
            ATTACH_FILES |
            EMBED_LINKS |
            CREATE_EVENTS |
            MANAGE_EVENTS |
            USE_APPLICATION_COMMANDS
          )
        }
      ];
      for (const rId of staffRoleIds) {
        overwrites.push({
          id: String(rId),
          type: 0,
          allow: String(
            VIEW_CHANNEL |
            SEND_MESSAGES |
            SEND_MESSAGES_IN_THREADS |
            ATTACH_FILES |
            EMBED_LINKS |
            MANAGE_MESSAGES |
            MENTION_EVERYONE |
            CREATE_EVENTS |
            MANAGE_EVENTS
          ),
          deny: '0'
        });
      }
      return overwrites;
    }

    if (accessType === 'staff') {
      const overwrites = [
        {
          id: String(guildId),
          type: 0,
          allow: '0',
          deny: String(VIEW_CHANNEL)
        }
      ];
      for (const rId of staffRoleIds) {
        overwrites.push({
          id: String(rId),
          type: 0,
          allow: String(
            VIEW_CHANNEL |
            SEND_MESSAGES |
            SEND_MESSAGES_IN_THREADS |
            ATTACH_FILES |
            EMBED_LINKS |
            MANAGE_MESSAGES |
            CREATE_EVENTS |
            MANAGE_EVENTS
          ),
          deny: '0'
        });
      }
      return overwrites;
    }

    // Public channels (Chat, Media, Voice, etc.):
    // Lock down @everyone so regular members CANNOT create events, manage events, or ping @everyone
    const overwrites = [
      {
        id: String(guildId),
        type: 0,
        allow: '0',
        deny: String(
          MENTION_EVERYONE |
          CREATE_EVENTS |
          MANAGE_EVENTS |
          CREATE_PRIVATE_THREADS
        )
      }
    ];

    for (const rId of staffRoleIds) {
      overwrites.push({
        id: String(rId),
        type: 0,
        allow: String(
          MENTION_EVERYONE |
          MANAGE_MESSAGES |
          MANAGE_THREADS |
          CREATE_EVENTS |
          MANAGE_EVENTS
        ),
        deny: '0'
      });
    }

    return overwrites;
  }

  async function safeGuildRequest(method, endpoint, body = undefined) {
    for (let attempt = 0; attempt < 4 && (method === 'PATCH' || architectRunning); attempt++) {
      const res = await discordApiRequest(method, endpoint, body);
      if (res.status === 429) {
        const waitSec = Number(res.body?.retry_after || 3.5);
        await sleep(Math.ceil(waitSec * 1000) + 400);
        continue;
      }
      return res;
    }
    return { ok: false, status: 0, body: {} };
  }

  async function safeGuildPost(endpoint, body) {
    return safeGuildRequest('POST', endpoint, body);
  }

  async function lockServerBasePermissions(guildId = null) {
    const targetGuildId = guildId || getActiveGuildId();
    if (!targetGuildId) {
      return { ok: false, error: 'Buka salah satu Server Discord terlebih dahulu.' };
    }
    try {
      const res = await safeGuildRequest('PATCH', `/guilds/${targetGuildId}/roles/${targetGuildId}`, {
        permissions: SAFE_EVERYONE_PERMS
      });
      if (res.ok) {
        return {
          ok: true,
          message: 'Base permission @everyone berhasil dikunci! Izin "Buat Event Server" & "Mention @everyone" telah dinonaktifkan untuk member biasa.'
        };
      }
      if (res.status === 403) {
        return { ok: false, error: 'Gagal: Kamu tidak memiliki izin Manage Roles / Administrator di server ini.' };
      }
      return { ok: false, error: `Gagal mengunci permission: Status ${res.status}` };
    } catch (e) {
      return { ok: false, error: e.message || 'Terjadi kesalahan sistem saat mengunci permission.' };
    }
  }

  async function runServerArchitect(options = {}) {
    if (architectRunning) return;
    const guildId = options.guildId || getActiveGuildId();

    if (!guildId) {
      emitToUI('ARCHITECT_STATUS', {
        running: false,
        progress: 0,
        total: 1,
        text: 'Buka salah satu Server Discord milikmu terlebih dahulu (bukan di halaman DM).'
      });
      return;
    }

    const templateKey = options.template || 'store';
    const namingStyle = options.style || 'minimal';
    const createRoles = options.createRoles !== false;
    const sendStarterMessages = options.sendStarterMessages !== false;

    const template = SERVER_TEMPLATES[templateKey] || SERVER_TEMPLATES.store;
    const stores = getStores();
    const guildName = stores?.GuildStore?.getGuild?.(guildId)?.name || 'Server';

    const totalChannelCount = template.categories.reduce((acc, cat) => acc + 1 + cat.channels.length, 0);
    const totalSteps = (createRoles ? template.roles.length + 1 : 0) + totalChannelCount;
    let currentStep = 0;

    architectRunning = true;
    const createdStaffRoleIds = [];

    const updateProgress = (text) => {
      emitToUI('ARCHITECT_STATUS', {
        running: architectRunning,
        progress: currentStep,
        total: totalSteps,
        text
      });
    };

    updateProgress(`Memulai Auto Setup "${template.name}" di ${guildName}...`);

    try {
      // Step 0: Lock Down @everyone Base Permissions at Guild Level
      // Explicitly strips CREATE_EVENTS (1n << 44n), MANAGE_EVENTS, and MENTION_EVERYONE from @everyone
      if (createRoles) {
        updateProgress('Mengunci Base Permission @everyone (Blokir Create Event & Mention Spam)...');
        try {
          await safeGuildRequest('PATCH', `/guilds/${guildId}/roles/${guildId}`, {
            permissions: SAFE_EVERYONE_PERMS
          });
        } catch (err) {}
        currentStep++;
        await sleep(400);

        // Step 1: Create Roles Hierarchy with Explicit Permissions
        for (const r of template.roles) {
          if (!architectRunning) break;
          updateProgress(`Membuat Role: ${r.name}...`);
          const roleRes = await safeGuildRequest('POST', `/guilds/${guildId}/roles`, {
            name: r.name,
            color: r.color,
            hoist: Boolean(r.hoist),
            permissions: r.permissions || '0',
            mentionable: Boolean(r.mentionable)
          });

          if (!roleRes.ok && (roleRes.status === 403 || roleRes.status === 401)) {
            architectRunning = false;
            emitToUI('ARCHITECT_STATUS', {
              running: false,
              progress: 0,
              total: totalSteps,
              text: 'Gagal: Kamu membutuhkan izin Administrator / Manage Server di server ini.'
            });
            return;
          }

          if (roleRes.ok && roleRes.body?.id && r.staff) {
            createdStaffRoleIds.push(roleRes.body.id);
          }
          currentStep++;
          await sleep(550);
        }
      }

      // If roles were not freshly created or staff list empty, find existing staff roles from Guild store so they are whitelisted
      if (!createdStaffRoleIds.length) {
        try {
          const guild = stores?.GuildStore?.getGuild?.(guildId);
          if (guild && guild.roles) {
            for (const [rId, rData] of Object.entries(guild.roles)) {
              if (rId === String(guildId)) continue;
              const bit = BigInt(rData.permissions || 0);
              if ((bit & PERMS.ADMINISTRATOR) || (bit & PERMS.MANAGE_GUILD) || (bit & PERMS.MANAGE_CHANNELS) || (bit & PERMS.MODERATE_MEMBERS)) {
                createdStaffRoleIds.push(rId);
              }
            }
          }
        } catch (e) {}
      }

      // Step 2: Create Categories & Channels with Permission Overwrites
      for (const cat of template.categories) {
        if (!architectRunning) break;
        updateProgress(`Membuat Kategori: ${cat.name}...`);

        const catOverwrites = buildOverwrites(cat.access || 'public', guildId, createdStaffRoleIds);
        const catRes = await safeGuildRequest('POST', `/guilds/${guildId}/channels`, {
          name: cat.name,
          type: 4, // GUILD_CATEGORY
          permission_overwrites: catOverwrites
        });

        if (!catRes.ok && (catRes.status === 403 || catRes.status === 401)) {
          architectRunning = false;
          emitToUI('ARCHITECT_STATUS', {
            running: false,
            progress: currentStep,
            total: totalSteps,
            text: 'Gagal: Kamu tidak memiliki izin Manage Channels di server ini.'
          });
          return;
        }

        const parentId = catRes.body?.id || null;
        currentStep++;
        await sleep(550);

        for (const ch of cat.channels) {
          if (!architectRunning) break;
          const isVoice = ch.type === 2;
          const formattedName = formatChannelName(ch.icon, ch.name, namingStyle, isVoice);
          updateProgress(`Membuat Channel: ${formattedName}...`);

          const channelPayload = {
            name: formattedName,
            type: ch.type,
            parent_id: parentId
          };
          if (isVoice && ch.userLimit) {
            channelPayload.user_limit = ch.userLimit;
          }
          if (ch.access) {
            channelPayload.permission_overwrites = buildOverwrites(ch.access, guildId, createdStaffRoleIds);
          }

          const chRes = await safeGuildRequest('POST', `/guilds/${guildId}/channels`, channelPayload);
          currentStep++;
          await sleep(600);

          // Step 3: Post Starter Guide Message if configured
          if (sendStarterMessages && ch.starterMsg && chRes.ok && chRes.body?.id && architectRunning) {
            const nonce = String((BigInt(Date.now() - 1420070400000) << 22n) + BigInt(rnd(1000, 999999)));
            await safeGuildRequest('POST', `/channels/${chRes.body.id}/messages`, {
              content: ch.starterMsg,
              tts: false,
              nonce
            });
            await sleep(450);
          }
        }
      }
    } catch (e) {}

    const wasStopped = !architectRunning;
    architectRunning = false;
    emitToUI('ARCHITECT_STATUS', {
      running: false,
      progress: currentStep,
      total: totalSteps,
      text: wasStopped
        ? `Proses Auto Setup dihentikan (${currentStep}/${totalSteps} selesai).`
        : `Selesai! Server "${guildName}" berhasil disetup rapi dengan template ${template.name}. Role & permission terkunci ketat.`
    });
  }

  function applyPresenceCloak() {
    try {
      const stores = getStores();
      if (settings.cloakActivity && stores?.FluxDispatcher) {
        stores.FluxDispatcher.dispatch({
          type: 'LOCAL_ACTIVITY_UPDATE',
          activity: null,
          socketId: 'mono-cloak'
        });
      }
    } catch (e) {}
  }

  // ============================================================================
  // MESSAGE BRIDGE WITH UI (toolkit-ui.js) - Clean Single Listener
  // ============================================================================
  if (window.__MONO_ENGINE_MSG_LISTENER__) {
    try { window.removeEventListener('message', window.__MONO_ENGINE_MSG_LISTENER__); } catch (e) {}
  }

  // ============================================================================
  // CHAT BACKUP & EXPORTER ENGINE (100% Client-Side Offline Archive)
  // ============================================================================
  function generateHtmlChatBackup(channelLabel, messages) {
    const escapeHtml = (str) => {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    };

    const renderedMessages = messages.map(m => {
      const author = escapeHtml(m.author?.global_name || m.author?.username || 'User');
      const username = escapeHtml(m.author?.username || 'user');
      const avatarUrl = m.author?.avatar && m.author?.id
        ? `https://cdn.discordapp.com/avatars/${m.author.id}/${m.author.avatar}.png?size=64`
        : 'https://cdn.discordapp.com/embed/avatars/0.png';
      const timeStr = new Date(m.timestamp).toLocaleString('id-ID');
      let content = escapeHtml(m.content || '')
        .replace(/\n/g, '<br>')
        .replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');

      let attachmentsHtml = '';
      if (Array.isArray(m.attachments) && m.attachments.length > 0) {
        attachmentsHtml = '<div class="msg-attachments">' + m.attachments.map(att => {
          const isImg = (att.content_type || '').startsWith('image/') || /\.(png|jpe?g|gif|webp)$/i.test(att.url);
          if (isImg) {
            return `<div class="attachment-item"><a href="${att.url}" target="_blank" rel="noopener noreferrer"><img src="${att.url}" alt="${escapeHtml(att.filename)}" loading="lazy" /></a></div>`;
          }
          return `<div class="attachment-file"><a href="${att.url}" target="_blank" rel="noopener noreferrer">📁 ${escapeHtml(att.filename)} (${Math.round((att.size || 0)/1024)} KB)</a></div>`;
        }).join('') + '</div>';
      }

      return `
        <div class="message-row">
          <img class="avatar" src="${avatarUrl}" alt="${author}" />
          <div class="message-body">
            <div class="message-header">
              <span class="author-name">${author}</span>
              <span class="author-tag">@${username}</span>
              <span class="timestamp">${timeStr}</span>
            </div>
            <div class="message-content">${content}</div>
            ${attachmentsHtml}
          </div>
        </div>
      `;
    }).join('\n');

    return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Cadangan Obrolan Discord — ${escapeHtml(channelLabel)}</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background: #18191c;
      color: #dcddde;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 15px;
      line-height: 1.4;
    }
    .header {
      background: #121316;
      border-bottom: 1px solid #202225;
      padding: 16px 24px;
      position: sticky;
      top: 0;
      z-index: 100;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .header-title {
      font-size: 18px;
      font-weight: 700;
      color: #f2f3f5;
    }
    .header-sub {
      font-size: 13px;
      color: #949ba4;
      margin-top: 2px;
    }
    .chat-container {
      max-width: 960px;
      margin: 0 auto;
      padding: 20px;
    }
    .message-row {
      display: flex;
      gap: 16px;
      padding: 10px 12px;
      border-radius: 8px;
      margin-bottom: 4px;
      transition: background 0.1s ease;
    }
    .message-row:hover {
      background: #1e1f23;
    }
    .avatar {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: #2b2d31;
      flex-shrink: 0;
      object-fit: cover;
    }
    .message-body {
      flex: 1;
      min-width: 0;
    }
    .message-header {
      display: flex;
      align-items: baseline;
      gap: 8px;
      margin-bottom: 4px;
    }
    .author-name {
      font-weight: 600;
      color: #f2f3f5;
    }
    .author-tag {
      font-size: 12px;
      color: #949ba4;
    }
    .timestamp {
      font-size: 11px;
      color: #949ba4;
    }
    .message-content {
      color: #dbdee1;
      word-break: break-word;
    }
    .message-content a {
      color: #00a8fc;
      text-decoration: none;
    }
    .message-content a:hover {
      text-decoration: underline;
    }
    .msg-attachments {
      margin-top: 8px;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .attachment-item img {
      max-width: 420px;
      max-height: 320px;
      border-radius: 6px;
      object-fit: contain;
      border: 1px solid #2b2d31;
    }
    .attachment-file a {
      color: #00a8fc;
      background: #2b2d31;
      padding: 6px 12px;
      border-radius: 6px;
      text-decoration: none;
      font-size: 13px;
      display: inline-block;
    }
    .footer {
      text-align: center;
      padding: 30px;
      color: #80848e;
      font-size: 13px;
      border-top: 1px solid #202225;
      margin-top: 40px;
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="header-title">💬 ${escapeHtml(channelLabel)}</div>
      <div class="header-sub">${(() => {
        try {
          if (monoStorage.getItem('mono_toolkit_lang') !== 'id') {
            return `Archived by MONO Toolkit • ${messages.length} Messages`;
          }
        } catch (_) {}
        return `Dicadangkan oleh MONO Toolkit • ${messages.length} Pesan`;
      })()}</div>
    </div>
    <div style="font-size: 12px; color: #949ba4;">${(() => {
      try {
        if (monoStorage.getItem('mono_toolkit_lang') !== 'id') {
          return `Export Time: ${new Date().toLocaleString('en-US')}`;
        }
      } catch (_) {}
      return `Waktu Ekspor: ${new Date().toLocaleString('id-ID')}`;
    })()}</div>
  </div>
  <div class="chat-container">
    ${renderedMessages || (() => {
      try {
        if (monoStorage.getItem('mono_toolkit_lang') !== 'id') {
          return '<div style="text-align:center; padding:40px; color:#949ba4;">No messages archived.</div>';
        }
      } catch (_) {}
      return '<div style="text-align:center; padding:40px; color:#949ba4;">Tidak ada pesan yang dicadangkan.</div>';
    })()}
  </div>
  <div class="footer">
    ${(() => {
      try {
        if (monoStorage.getItem('mono_toolkit_lang') !== 'id') {
          return 'Archived securely from Discord Desktop via <b>MONO Toolkit v0.45</b>. This file is 100% offline, private, and self-contained.';
        }
      } catch (_) {}
      return 'Dicadangkan secara aman dari client Discord menggunakan <b>MONO Toolkit v0.45</b>. File ini 100% offline, privat, dan aman.';
    })()}
  </div>
</body>
</html>`;
  }

  async function runChatBackup(payload = {}) {
    const channelInfo = getActiveChannelInfo();
    const channelId = payload.channelId || channelInfo.id;
    const channelLabel = payload.channelLabel || channelInfo.label || 'chat-backup';
    const limit = Math.min(1000, Math.max(10, Number(payload.limit) || 100));
    const format = payload.format || 'html'; // 'html' | 'txt' | 'json'

    if (!channelId) {
      emitToUI('BACKUP_COMPLETE', {
        success: false,
        error: 'Tidak ada channel atau obrolan DM yang sedang aktif.'
      });
      return;
    }

    emitToUI('BACKUP_PROGRESS', {
      running: true,
      text: `Menghubungkan ke ${channelLabel}...`,
      scanned: 0,
      total: limit
    });

    let collectedMessages = [];
    let beforeId = null;

    try {
      while (collectedMessages.length < limit) {
        const fetchLimit = Math.min(100, limit - collectedMessages.length);
        const query = beforeId ? `?limit=${fetchLimit}&before=${beforeId}` : `?limit=${fetchLimit}`;
        const res = await discordApiRequest('GET', `/channels/${channelId}/messages${query}`);

        if (res.status === 429) {
          const waitSec = Number(res.body?.retry_after || 3);
          emitToUI('BACKUP_PROGRESS', {
            running: true,
            text: `Anti-Limit: Menunggu ${Math.ceil(waitSec)}s...`,
            scanned: collectedMessages.length,
            total: limit
          });
          await sleep(Math.ceil(waitSec * 1000) + 300);
          continue;
        }

        if (!res.ok) {
          emitToUI('BACKUP_COMPLETE', {
            success: false,
            error: `Gagal mengambil pesan: HTTP ${res.status} (${res.body?.message || 'Akses ditolak'})`
          });
          return;
        }

        const batch = Array.isArray(res.body) ? res.body : [];
        if (batch.length === 0) break;

        collectedMessages = collectedMessages.concat(batch);
        beforeId = batch[batch.length - 1]?.id;

        emitToUI('BACKUP_PROGRESS', {
          running: true,
          text: `Mengambil ${collectedMessages.length}/${limit} pesan...`,
          scanned: collectedMessages.length,
          total: limit
        });

        if (batch.length < fetchLimit) break;
        await sleep(350);
      }

      // Chronological order (oldest -> newest)
      collectedMessages.reverse();

      const safeChannelName = channelLabel.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 32);
      const dateStr = new Date().toISOString().slice(0, 10);
      const fileName = `backup-${safeChannelName}-${dateStr}.${format}`;

      let fileContent = '';
      if (format === 'json') {
        fileContent = JSON.stringify(collectedMessages, null, 2);
      } else if (format === 'txt') {
        fileContent = collectedMessages.map(m => {
          const author = m.author?.global_name || m.author?.username || 'User';
          const time = new Date(m.timestamp).toLocaleString('id-ID');
          let line = `[${time}] ${author}: ${m.content || ''}`;
          if (m.attachments && m.attachments.length > 0) {
            line += `\n  [Lampiran: ${m.attachments.map(a => a.url).join(', ')}]`;
          }
          return line;
        }).join('\n\n');
      } else {
        fileContent = generateHtmlChatBackup(channelLabel, collectedMessages);
      }

      emitToUI('BACKUP_COMPLETE', {
        success: true,
        fileName,
        fileContent,
        format,
        messageCount: collectedMessages.length,
        channelLabel
      });
    } catch (err) {
      emitToUI('BACKUP_COMPLETE', {
        success: false,
        error: err.message
      });
    }
  }

  const onEngineMessage = async ({ source, data }) => {
    if (!isCurrentInstance()) return;
    if (source !== window || !data || data.prefix !== 'DISCORD_TOOLKIT_UI') return;

    const { action, payload } = data;

    if (action === 'INIT_TOOLKIT') {
      setupFluxLogger();
      patchClientNitroEmojiChecks();
      emitToUI('TOOLKIT_STATE', {
        settings,
        activeChannel: getActiveChannelInfo(),
        logs: loggedEvents,
        savedMedia: savedDeletedMedia,
        voiceAuditLogs: voiceAuditLogs
      });
    } else if (action === 'UPDATE_SETTING') {
      if (payload && typeof payload === 'object') {
        settings = { ...settings, ...payload };
        saveSettings();
        if (payload.cloakActivity) applyPresenceCloak();
        emitToUI('TOOLKIT_STATE', {
          settings,
          activeChannel: getActiveChannelInfo()
        });
      }
    } else if (action === 'GET_CHANNEL_INFO') {
      syncActiveChannelMessagesToCache();
      emitToUI('CHANNEL_INFO', getActiveChannelInfo());
    } else if (action === 'START_PURGE') {
      runMessagePurger(payload || {});
    } else if (action === 'START_DM_PURGE') {
      runDmPurger(payload || {});
    } else if (action === 'STOP_PURGE' || action === 'STOP_DM_PURGE') {
      purgerRunning = false;
    } else if (action === 'GET_DM_LIST') {
      const dms = await fetchUserDmList();
      emitToUI('DM_LIST', dms);
    } else if (action === 'CLOSE_DM') {
      if (payload?.channelId) {
        const res = await closeDmChannel(payload.channelId);
        emitToUI('DM_CLOSED', { ...res, channelId: payload.channelId });
      }
    } else if (action === 'GET_EMOJIS') {
      patchClientNitroEmojiChecks();
      let emojis = refreshEmojiCache();
      if (emojis.length > 0) {
        emitToUI('EMOJI_LIST', emojis.slice(0, 400));
      } else {
        const activeGuild = getActiveGuildId();
        if (activeGuild) {
          try {
            const stores = getStores();
            const res = await discordApiRequest('GET', `/guilds/${activeGuild}/emojis`);
            if (res.ok && Array.isArray(res.body)) {
              const gName = stores?.GuildStore?.getGuild?.(activeGuild)?.name || 'Server';
              for (const e of res.body) {
                if (e && e.id && e.name) {
                  const idStr = String(e.id);
                  const isAnim = Boolean(e.animated);
                  const ext = isAnim ? 'gif' : 'webp';
                  const item = {
                    id: idStr,
                    name: String(e.name),
                    animated: isAnim,
                    guildId: String(activeGuild),
                    guildName: gName,
                    url: `https://cdn.discordapp.com/emojis/${idStr}.${ext}?size=48&quality=lossless`
                  };
                  emojiLookupCache.set(item.id, item);
                  emojiNameMap.set(item.name.toLowerCase(), item);
                }
              }
              emojis = refreshEmojiCache();
            }
          } catch (e) {}
        }
        emitToUI('EMOJI_LIST', emojis.slice(0, 400));
      }
    } else if (action === 'SEND_EMOJI') {
      if (payload?.url) {
        const res = await sendMediaUrlToActiveChannel(payload.url);
        emitToUI('EMOJI_SENT', { ...res, name: payload.name });
      }
    } else if (action === 'GET_SOUNDBOARD') {
      const sounds = await fetchSoundboardList();
      emitToUI('SOUNDBOARD_LIST', sounds.slice(0, 250));
    } else if (action === 'SEND_SOUNDBOARD') {
      if (payload?.url) {
        const res = await sendMediaUrlToActiveChannel(payload.url);
        emitToUI('SOUNDBOARD_SENT', { ...res, name: payload.name });
      }
    } else if (action === 'AUTO_WEBHOOK') {
      const res = await getOrCreateChannelWebhook();
      emitToUI('WEBHOOK_CREATED', res);
    } else if (action === 'SEND_EMBED') {
      const res = await sendStudioEmbed(payload || {});
      emitToUI('EMBED_SENT', res);
    } else if (action === 'CLEAR_CHAT_DRAFT') {
      const channelId = getChannelIdFromUrl();
      if (String(channelId) !== String(payload?.channelId)) return;
      if (channelId) {
        try {
          const stores = getStores();
          if (stores?.FluxDispatcher) {
            stores.FluxDispatcher.dispatch({
              type: 'DRAFT_CHANGE',
              channelId: channelId,
              draft: '',
              draftType: 0
            });
            stores.FluxDispatcher.dispatch({
              type: 'DRAFT_CLEAR',
              channelId: channelId,
              draftType: 0
            });
          }
        } catch (e) {}
      }
    } else if (action === 'SEND_CHAT_MESSAGE') {
      const channelId = getChannelIdFromUrl();
      if (!channelId || String(channelId) !== String(payload?.channelId) || !payload?.content) {
        emitToUI('CHAT_SEND_RESULT', { requestId: payload?.requestId, ok: false });
      } else {
        const stores = getStores();
        // Check if there is an active pending reply (from payload or directly from PendingReplyStore)
        const pendingReply = payload?.reply || stores?.PendingReplyStore?.getPendingReply?.(channelId);
        const replyMsg = pendingReply?.message || pendingReply;
        const replyId = replyMsg?.id || replyMsg?.message_id;
        try {
          const nonce = String((BigInt(Date.now() - 1420070400000) << 22n) + BigInt(rnd(1000, 999999)));
          const msgPayload = {
            content: payload.content,
            tts: false,
            flags: 0,
            nonce
          };

          // Attach native Discord reply reference if user was replying
          if (replyId && String(replyMsg.channel_id || replyMsg.channelId || channelId) === String(channelId)) {
            msgPayload.message_reference = {
              channel_id: replyMsg.channel_id || channelId,
              message_id: String(replyId)
            };
            const guildId = replyMsg.guild_id || getActiveGuildId();
            if (guildId) {
              msgPayload.message_reference.guild_id = String(guildId);
            }
          }

          // CRITICAL: Always include parse: ['users', 'roles', 'everyone']
          // Without this, Discord REST API silences/blocks all user mentions in the message!
          msgPayload.allowed_mentions = {
            parse: ['users', 'roles', 'everyone'],
            replied_user: Boolean(pendingReply?.shouldMention !== false)
          };

          const result = await discordApiRequest('POST', `/channels/${channelId}/messages`, msgPayload);
          emitToUI('CHAT_SEND_RESULT', { requestId: payload.requestId, ok: result.ok });
          if (result.ok && replyId && getChannelIdFromUrl() === channelId) {
            try { stores?.FluxDispatcher?.dispatch({ type: 'DELETE_PENDING_REPLY', channelId }); } catch (err) {}
          }
        } catch (e) {
          emitToUI('CHAT_SEND_RESULT', { requestId: payload.requestId, ok: false });
        }
      }
    } else if (action === 'START_ARCHITECT') {
      runServerArchitect(payload || {});
    } else if (action === 'STOP_ARCHITECT') {
      architectRunning = false;
    } else if (action === 'LOCK_SERVER_PERMISSIONS') {
      const res = await lockServerBasePermissions(payload?.guildId);
      emitToUI('SERVER_PERMISSIONS_LOCKED', res);
    } else if (action === 'CLEAR_LOGS') {
      loggedEvents.length = 0;
      loggedEventKeys.clear();
      savedDeletedMedia.length = 0;
      voiceAuditLogs.length = 0;
      emitToUI('LOGS_CLEARED', {});
    } else if (action === 'INSPECT_URL') {
      const res = await resolveAndUnshortenUrl(payload?.url || '');
      emitToUI('URL_INSPECTION_RESULT', res);
    } else if (action === 'FACTORY_RESET') {
      try {
        monoStorage.removeItem('mono_toolkit_settings_v2');
        monoStorage.removeItem('daq_ui_layout_v2');
        monoStorage.removeItem('user_id_cache');
        monoStorage.removeItem('mono_translator_config_v2');
        monoStorage.removeItem('mono_streamer_mask_config_v2');
        monoStorage.removeItem('mono_streamer_mask_v1');
        monoStorage.removeItem('mono_theme_preset_v1');
      } catch (e) {}

      messageCache.clear();
      loggedEvents.length = 0;
      loggedEventKeys.clear();
      savedDeletedMedia.length = 0;
      voiceAuditLogs.length = 0;
      settings = { ...defaultSettings };

      emitToUI('TOOLKIT_STATE', {
        settings,
        activeChannel: getActiveChannelInfo(),
        logs: loggedEvents,
        savedMedia: savedDeletedMedia,
        voiceAuditLogs: voiceAuditLogs
      });
      emitToUI('FACTORY_RESET_COMPLETE', { success: true });
    } else if (action === 'CLEAN_RAM') {
      let beforeMB = 0;
      let afterMB = 0;
      if (typeof performance !== 'undefined' && performance.memory) {
        beforeMB = Math.round(performance.memory.usedJSHeapSize / 1048576);
      }
      messageCache.clear();
      emojiLookupCache.clear();
      emojiNameMap.clear();
      if (typeof window.gc === 'function') {
        try { window.gc(); } catch (e) {}
      }
      if (typeof performance !== 'undefined' && performance.memory) {
        afterMB = Math.round(performance.memory.usedJSHeapSize / 1048576);
      }
      emitToUI('RAM_CLEANED', { beforeMB, afterMB, freedMB: Math.max(0, beforeMB - afterMB) });
    } else if (action === 'UNINSTALL_DESKTOP_TOOLKIT') {
      let uninstalled = false;
      try {
        const res = await invokeDesktopIpc('MONO_DESKTOP_UNINSTALL');
        uninstalled = Boolean(res && res.success);
      } catch (e) {}

      if (uninstalled) {
        try {
          monoStorage.removeItem('mono_toolkit_settings_v2');
          monoStorage.removeItem('daq_ui_layout_v2');
          monoStorage.removeItem('user_id_cache');
        } catch (e) {}
      }

      emitToUI('DESKTOP_UNINSTALL_COMPLETE', { success: uninstalled });
    } else if (action === 'CHECK_OTA_UPDATE') {
      try {
        const res = await invokeDesktopIpc('MONO_CHECK_OTA_UPDATE', Boolean(payload?.force));
        emitToUI('OTA_CHECK_RESULT', res);
      } catch (e) {
        emitToUI('OTA_CHECK_RESULT', { success: false, error: e?.message || 'IPC Electron tidak tersedia di sesi ini.' });
      }
    } else if (action === 'BACKUP_CHAT') {
      runChatBackup(payload || {});
    }
  };
  window.__MONO_ENGINE_MSG_LISTENER__ = onEngineMessage;
  window.addEventListener('message', onEngineMessage);
  emitToUI('TOOLKIT_READY');

  // Initial & lightweight boot hook (auto-terminates once hooked to save CPU)
  setupFluxLogger();
  patchClientNitroEmojiChecks();

  let bootChecks = 0;
  const bootTimer = setInterval(() => {
    if (!isCurrentInstance()) {
      clearInterval(bootTimer);
      return;
    }
    bootChecks++;
    const hooked = setupFluxLogger();
    if (!nitroEmojiChecksPatched) patchClientNitroEmojiChecks();
    if (settings.cloakActivity) applyPresenceCloak();
    if ((hooked && nitroEmojiChecksPatched) || bootChecks >= 6) {
      clearInterval(bootTimer);
    }
  }, 1200);
})();
