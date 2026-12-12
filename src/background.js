function isSupportedDiscordUrl(tabUrl) {
  try {
    const url = new URL(tabUrl);
    return url.protocol === 'https:' &&
      ['discord.com', 'canary.discord.com', 'ptb.discord.com'].includes(url.hostname);
  } catch (e) {
    return false;
  }
}

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab?.id) return;
  if (!isSupportedDiscordUrl(tab.url)) {
    await chrome.tabs.create({ url: 'https://discord.com/channels/@me' });
    return;
  }
  try {
    await chrome.tabs.sendMessage(tab.id, { action: 'openMonoPanel' });
  } catch (err) {
    console.info('Reload the Discord tab to open MONO Toolkit.');
  }
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (!request || !isSupportedDiscordUrl(sender.tab?.url)) return false;
  if (request.action === 'getVersion') {
    const manifest = chrome.runtime.getManifest();
    sendResponse({ version: manifest.version });
    return false;
  } else if (request.action === 'translateText') {
    (async () => {
      try {
        const text = typeof request.text === 'string' ? request.text.slice(0, 5000) : '';
        const language = value => typeof value === 'string' && /^[a-z]{2,3}(?:-[a-z]{2,4})?$/i.test(value);
        const query = new URLSearchParams({ client: 'gtx', dt: 't', q: text,
          sl: language(request.sourceLang) ? request.sourceLang : 'auto',
          tl: language(request.targetLang) ? request.targetLang : 'id' });
        const res = await fetch('https://translate.googleapis.com/translate_a/single?' + query,
          { signal: AbortSignal.timeout(1200) });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        const translated = data?.[0]?.map(x => x[0]).join('') || '';
        sendResponse({ success: true, translated });
      } catch (err) {
        sendResponse({ success: false, error: err.message });
      }
    })();
    return true;
  } else if (request.action === 'executeWebhook') {
    (async () => {
      try {
        const res = await fetch(request.url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(request.body || {})
        });
        let data = {};
        if (res.status !== 204) {
          data = await res.json().catch(() => ({}));
        }
        sendResponse({ ok: res.ok, status: res.status, body: data });
      } catch (err) {
        sendResponse({ ok: false, status: 0, body: { message: err?.message || 'Webhook network error' } });
      }
    })();
    return true;
  }
});
