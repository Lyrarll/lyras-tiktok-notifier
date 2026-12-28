importScripts('i18n.js');
const T = LyraI18n.t; // übersetzt, wenn Englisch eingestellt ist

const ALARM = 'tiktok-check';
const ICON = 'icons/icon128.png';
// Notfall-Icon, falls icons/icon128.png nicht gefunden wird
const FALLBACK_ICON = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

chrome.runtime.onInstalled.addListener(async () => {
  await schedule();
  checkAll();
});
chrome.runtime.onStartup.addListener(schedule);

// Der erste Alarm richtet sich nach der letzten Prüfung: War Chrome länger aus, wird nach 1 Minute geprüft
// statt erst nach einem vollen Intervall.
async function schedule() {
  const { intervalMinutes = 30 } = await chrome.storage.sync.get('intervalMinutes');
  const { lastCheck = 0 } = await chrome.storage.local.get('lastCheck');
  const period = Math.max(30, intervalMinutes);
  const elapsed = Math.max(0, (Date.now() - lastCheck) / 60000);
  await chrome.alarms.clear(ALARM);
  await chrome.alarms.create(ALARM, { delayInMinutes: Math.max(1, period - elapsed), periodInMinutes: period });
}

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM) checkAll();
});

// Klick auf eine Benachrichtigung (muss global registriert sein, nicht innerhalb einer Funktion,
// sonst ist der Listener weg, sobald der Service-Worker schlafen gegangen ist)
chrome.notifications.onClicked.addListener(async (id) => {
  const p = id.split('|');
  if (p[0] === 'tiktok' && p.length === 3) {
    const { status = {} } = await chrome.storage.local.get('status');
    const s = status[p[1]];
    const url = s && s.lastId === p[2] && s.url ? s.url : `https://www.tiktok.com/@${p[1]}/video/${p[2]}`;
    chrome.tabs.create({ url });
    markSeen(p[1], p[2]);
  }
  if (p[0] === 'summary') {
    const { summaryUrl } = await chrome.storage.local.get('summaryUrl');
    if (summaryUrl && /^https:\/\/www\.tiktok\.com\//.test(summaryUrl)) chrome.tabs.create({ url: summaryUrl });
  }
  chrome.notifications.clear(id);
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'check-now') {
    checkAll().then((sum) => sendResponse({ ok: true, ...sum }), (e) => { logError('', 'Prüfung abgebrochen: ' + String((e && e.message) || e)); sendResponse({ ok: false }); });
    return true;
  }
  if (msg.type === 'reschedule') schedule();
  if (msg.type === 'test-notify') {
    notify('tiktok-test', 'Lyras TikTok Notifier', 'Test: Benachrichtigungen funktionieren.').then(sendResponse);
    return true;
  }
  if (msg.type === 'preview-sound') {
    playSound(msg.tone);
    sendResponse({ ok: true });
    return true;
  }
  if (msg.type === 'test-remote') {
    sendRemote('Lyras TikTok Notifier', 'Test: Handy-Benachrichtigung funktioniert.', '').then(sendResponse);
    return true;
  }
  if (msg.type === 'download-video') {
    downloadVideo(msg.id, msg.url).then(sendResponse);
    return true;
  }
  if (msg.type === 'watch-video') {
    watchVideo(msg.id, msg.url).then(sendResponse);
    return true;
  }
  if (msg.type === 'get-videos') {
    getVideos(msg.username, msg.force, msg.cacheOnly)
      .then(sendResponse)
      .catch((e) => sendResponse({ items: [], note: 'Fehler: ' + String((e && e.message) || e) }));
    return true; // hält den Kanal offen für die asynchrone Antwort
  }
});

// ---------- Benachrichtigung ----------
async function createNotification(id, base, imageUrl) {
  if (imageUrl) {
    const r = await new Promise((resolve) => chrome.notifications.create(id, { ...base, type: 'image', imageUrl, iconUrl: ICON }, () => resolve(!chrome.runtime.lastError)));
    if (r) return { ok: true, image: true };
  }
  return new Promise((resolve) => {
    chrome.notifications.create(id, { ...base, iconUrl: ICON }, () => {
      const err = chrome.runtime.lastError;
      if (!err) return resolve({ ok: true });
      chrome.notifications.create(id, { ...base, iconUrl: FALLBACK_ICON }, () => {
        const err2 = chrome.runtime.lastError;
        resolve(err2 ? { ok: false, error: err2.message } : { ok: true, note: 'Icon fehlte: ' + err.message });
      });
    });
  });
}

// Vorschaubild für die Meldung: Windows zeigt es quer, deshalb der Ausschnitt aus dem oberen Teil (Gesichter) des Hochkant-Bilds
async function coverImage(url) {
  if (!url) return '';
  try {
    const bmp = await createImageBitmap(await (await fetch(url, { credentials: 'omit', signal: AbortSignal.timeout(8000) })).blob());
    const w = 480, h = 240, c = new OffscreenCanvas(w, h);
    const sh = Math.min(bmp.height, bmp.width * h / w), sw = sh * w / h;
    c.getContext('2d').drawImage(bmp, (bmp.width - sw) / 2, (bmp.height - sh) * 0.22, sw, sh, 0, 0, w, h);
    const bytes = new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: 0.85 })).arrayBuffer());
    let bin = '';
    for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return 'data:image/jpeg;base64,' + btoa(bin);
  } catch (e) { return ''; }
}

// Bleibt sichtbar, bis du sie anklickst oder schließt. Ist der eigene Ton an, wird der
// Windows-Ton der Meldung abgeschaltet (kein Doppelton) und stattdessen der Lyra-Klang gespielt.
// extra: { cover, tone } - Vorschaubild und eigener Klang der Person, beides freiwillig
async function notify(id, title, message, extra = {}) {
  await LyraI18n.load();
  const st = await chrome.storage.sync.get(['soundMode', 'soundTone', 'sound']);
  // soundMode: 'lyra' (eigener Klang) | 'system' (Windows-Ton) | 'off' (stumm); ältere Versionen kannten nur "sound"
  const mode = st.soundMode || (st.sound === false ? 'system' : 'lyra');
  const base = { type: 'basic', title: T(title), message: T(message), priority: 2, requireInteraction: true, silent: mode !== 'system' };
  const imageUrl = await coverImage(extra.cover);
  const res = await createNotification(id, base, imageUrl);
  if (mode === 'lyra') playSound(extra.tone || st.soundTone);
  return res;
}

// Ton über ein unsichtbares Offscreen-Dokument (Service-Worker können selbst nichts abspielen)
async function ensureOffscreen() {
  const ctx = await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] });
  if (ctx.length) return;
  await chrome.offscreen.createDocument({
    url: 'offscreen.html',
    reasons: ['AUDIO_PLAYBACK', 'BLOBS'],
    justification: 'Benachrichtigungston abspielen und heruntergeladene Videos zum Speichern bereitstellen'
  });
  await new Promise((r) => setTimeout(r, 200));
}

const TONES = ['lyre', 'bell', 'pling', 'harp', 'soft'];
async function playSound(tone) {
  try {
    await ensureOffscreen();
    await chrome.runtime.sendMessage({ target: 'offscreen', type: 'play', tone: TONES.includes(tone) ? tone : 'lyre' });
  } catch (e) {
    console.warn('Ton fehlgeschlagen:', e);
  }
}

// Rotes Zähler-Abzeichen am Erweiterungssymbol, bis du das Popup öffnest
async function bumpBadge() {
  const { unseen = 0 } = await chrome.storage.local.get('unseen');
  const n = unseen + 1;
  await chrome.storage.local.set({ unseen: n });
  const { theme } = await chrome.storage.local.get('theme');
  chrome.action.setBadgeBackgroundColor({ color: (theme && /^#[0-9a-f]{6}$/i.test(theme.accent)) ? theme.accent : '#ff2d55' });
  try { chrome.action.setBadgeTextColor({ color: '#ffffff' }); } catch (e) {}
  chrome.action.setBadgeText({ text: String(n) });
}

// ---------- Fehlerprotokoll ----------
// Die letzten 40 Meldungen, damit du im Popup siehst, warum etwas nicht geklappt hat.
async function logError(name, msg) {
  try {
    const { errorLog = [] } = await chrome.storage.local.get('errorLog');
    const last = errorLog[0];
    if (last && last.name === (name || '') && last.msg === String(msg).slice(0, 300) && Date.now() - last.ts < 10 * 60000) return; // keine Dopplungen
    errorLog.unshift({ ts: Date.now(), name: name || '', msg: String(msg).slice(0, 300) });
    await chrome.storage.local.set({ errorLog: errorLog.slice(0, 40) });
  } catch (e) {}
}

// ---------- Ungelesen-Markierung ----------
async function addUnseen(name, ids) {
  const { unseenIds = {} } = await chrome.storage.local.get('unseenIds');
  const arr = unseenIds[name] || [];
  ids.forEach((id) => { if (!arr.includes(id)) arr.unshift(id); });
  unseenIds[name] = arr.slice(0, 30);
  await chrome.storage.local.set({ unseenIds });
}
async function markSeen(name, id) {
  try {
    const { unseenIds = {} } = await chrome.storage.local.get('unseenIds');
    if (!unseenIds[name]) return;
    unseenIds[name] = unseenIds[name].filter((x) => x !== id);
    if (!unseenIds[name].length) delete unseenIds[name];
    await chrome.storage.local.set({ unseenIds });
  } catch (e) {}
}

// ---------- Ruhezeiten ----------
function inQuiet(q, now) {
  if (!q || !q.on) return false;
  const toMin = (t) => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m ? (+m[1]) * 60 + (+m[2]) : null; };
  const a = toMin(q.from), b = toMin(q.to);
  if (a === null || b === null || a === b) return false;
  const d = now || new Date();
  const n = d.getHours() * 60 + d.getMinutes();
  return a < b ? (n >= a && n < b) : (n >= a || n < b); // auch über Mitternacht (z. B. 23:00 bis 07:00)
}

// Neue Posts während der Ruhezeit werden gesammelt und nach Ende der Ruhezeit als EINE Meldung gesendet
async function flushPending() {
  const { quiet } = await chrome.storage.sync.get('quiet');
  if (inQuiet(quiet)) return;
  const { pending = [] } = await chrome.storage.local.get('pending');
  if (!pending.length) return;
  await chrome.storage.local.set({ pending: [] });
  const newest = pending[pending.length - 1];
  const names = [...new Set(pending.map((p) => '@' + p.name))];
  const total = pending.reduce((sum, p) => sum + (p.n || 1), 0);
  let title, msg, id;
  if (pending.length === 1) {
    title = `Neuer TikTok-Post von ${names[0]}`;
    msg = newest.desc ? newest.desc.slice(0, 180) : 'Jetzt ansehen';
    id = `tiktok|${newest.name}|${newest.id}`;
  } else {
    title = `${total} neue TikTok-Posts seit der Ruhezeit`;
    msg = names.join(', ');
    id = 'summary|1';
    await chrome.storage.local.set({ summaryUrl: newest.url });
  }
  const { prefs = {} } = await chrome.storage.local.get('prefs');
  await notify(id, title, msg, { cover: newest.cover, tone: names.length === 1 ? (prefs[newest.name] || {}).tone : '' });
  await sendRemote(title, msg, newest.url);
}

// ---------- Meldung aufs Handy (Discord-Webhook / Telegram-Bot) ----------
// Zugangsdaten liegen nur lokal in diesem Browser (storage.local), nie im Sync und nie im Export.
async function sendRemote(title, message, url) {
  const { remote = {} } = await chrome.storage.local.get('remote');
  await LyraI18n.load();
  const text = (T(title) + '\n' + T(message) + (url ? '\n' + url : '')).slice(0, 1800);
  const jobs = [];
  if (remote.discord && /^https:\/\/(?:discord|discordapp)\.com\/api\/webhooks\/\d+\/[\w-]+/.test(remote.discord)) {
    jobs.push(['Discord', remote.discord, { content: text, allowed_mentions: { parse: [] } }]);
  }
  if (remote.tgToken && remote.tgChat && /^\d+:[\w-]+$/.test(remote.tgToken) && /^(?:-?\d+|@\w+)$/.test(remote.tgChat)) {
    jobs.push(['Telegram', 'https://api.telegram.org/bot' + remote.tgToken + '/sendMessage', { chat_id: remote.tgChat, text }]);
  }
  if (!jobs.length) return { ok: false, error: 'Weder Discord noch Telegram ist eingerichtet.' };
  const errors = [];
  for (const [label, endpoint, body] of jobs) {
    try {
      const resp = await fetch(endpoint, { method: 'POST', signal: AbortSignal.timeout(15000), credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!resp.ok) errors.push(label + ': HTTP ' + resp.status);
    } catch (e) {
      errors.push(label + ': ' + String((e && e.message) || e));
    }
  }
  errors.forEach((er) => logError('', 'Handy-Meldung fehlgeschlagen – ' + er));
  return errors.length ? { ok: false, error: errors.join(' · ') } : { ok: true };
}

// Stichwörter der Person (mit Komma getrennt). Ohne Beschreibung lässt sich nichts prüfen, dann lieber melden.
function matchingPost(post, fresh, words) {
  const want = String(words || '').toLowerCase().split(',').map((w) => w.trim()).filter(Boolean);
  if (!want.length || !post.desc) return post;
  return fresh.find((it) => want.some((w) => (it.desc || '').toLowerCase().includes(w))) || fresh.find((it) => !it.desc) || null;
}

// Zentrale Stelle für "neuer Post": merken, dann (je nach Stumm/Ruhezeit) melden
async function deliverPost(name, post, entry, fresh) {
  await addUnseen(name, fresh.slice(0, 10).map((it) => it.id));
  const { prefs = {} } = await chrome.storage.local.get('prefs');
  const pref = prefs[name] || {};
  if (pref.save) await queueSaves(fresh.slice(0, 10));
  if (entry && entry.muted) return; // stumm geschaltetes Profil: nur Markierung im Popup
  post = matchingPost(post, fresh, pref.words);
  if (!post) return;
  await LyraI18n.load();
  const extra = fresh.length > 1 ? T(fresh.length + ' neue Posts') + ' · ' : '';
  const msg = extra + (post.desc ? post.desc.slice(0, 180) : 'Jetzt ansehen');
  const { quiet } = await chrome.storage.sync.get('quiet');
  if (inQuiet(quiet)) {
    const { pending = [] } = await chrome.storage.local.get('pending');
    pending.push({ name, id: post.id, url: post.url, desc: post.desc || '', cover: post.cover || '', n: fresh.length, ts: Date.now() });
    await chrome.storage.local.set({ pending: pending.slice(-50) });
  } else {
    const title = `Neuer TikTok-Post von @${name}`;
    await notify(`tiktok|${name}|${post.id}`, title, msg, { cover: post.cover, tone: pref.tone });
    await sendRemote(title, msg, post.url);
  }
  await bumpBadge();
}

// ---------- Profil auslesen ----------
// Läuft IM TikTok-Tab (muss in sich geschlossen sein, nutzt nichts von außen).
// 1) Versucht die eingebetteten Seitendaten, 2) liest sonst die sichtbaren Video-Kacheln.
async function scrapeProfile(name) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const want = String(name).toLowerCase();
  const out = { items: [], source: '', private: false, notFound: false, blocked: false, title: document.title };

  try {
    const el = document.getElementById('__UNIVERSAL_DATA_FOR_REHYDRATION__');
    if (el) {
      const scope = (JSON.parse(el.textContent) || {}).__DEFAULT_SCOPE__ || {};
      const list = (scope['webapp.user-post'] || {}).itemList || (scope['webapp.user-detail'] || {}).itemList || [];
      list.forEach((it) => out.items.push({
        id: String(it.id),
        desc: it.desc || '',
        cover: (it.video && (it.video.cover || it.video.originCover)) || '',
        url: 'https://www.tiktok.com/@' + ((it.author && it.author.uniqueId) || name) + '/video/' + it.id
      }));
      if (out.items.length) out.source = 'json';
    }
  } catch (e) {}

  if (!out.items.length) {
    // TikTok lädt die Videoliste meist erst nach dem Seitenstart nach
    for (let i = 0; i < 30; i++) {
      if (document.querySelector('a[href*="/video/"], a[href*="/photo/"]')) break;
      await sleep(500);
    }
    await sleep(1500);
    const seen = {};
    document.querySelectorAll('a[href*="/video/"], a[href*="/photo/"]').forEach((a) => {
      const m = a.href.match(/\/@([^\/?#]+)\/(video|photo)\/(\d+)/);
      if (!m || seen[m[3]]) return;
      if (decodeURIComponent(m[1]).toLowerCase() !== want) return;
      seen[m[3]] = 1;
      const img = a.querySelector('img');
      const src = img ? (img.currentSrc || img.src || '') : '';
      out.items.push({
        id: m[3],
        desc: (img && img.alt) || a.getAttribute('aria-label') || '',
        cover: /^https?:/.test(src) ? src : '',
        url: 'https://www.tiktok.com/@' + m[1] + '/' + m[2] + '/' + m[3]
      });
    });
    if (out.items.length) out.source = 'dom';
  }

  if (!out.items.length) {
    const body = ((document.body && document.body.innerText) || '').toLowerCase();
    out.private = /konto ist privat|account is private/.test(body);
    out.notFound = /konto konnte nicht gefunden|konto nicht gefunden|couldn.t find this account/.test(body);
    out.blocked = /drag the slider|schiebe den regler|verify to continue|zum fortfahren|captcha/.test(body);
  }
  return out;
}

// Öffnet das Profil kurz unsichtbar in einem angehefteten Hintergrund-Tab, liest es aus
// und schließt den Tab wieder.
function getProfileData(name) {
  return new Promise((resolve, reject) => {
    const url = `https://www.tiktok.com/@${encodeURIComponent(name)}`;
    let tabId;
    let settled = false;
    let running = false;

    const timer = setTimeout(() => finish(null, new Error('Zeitüberschreitung beim Laden (45 s)')), 45000);

    function finish(result, err) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      chrome.tabs.onUpdated.removeListener(onUpdated);
      if (tabId !== undefined) chrome.tabs.remove(tabId).catch(() => {});
      err ? reject(err) : resolve(result);
    }

    function onUpdated(id, info) {
      if (id !== tabId || info.status !== 'complete' || running || settled) return;
      running = true;
      chrome.scripting
        .executeScript({ target: { tabId }, func: scrapeProfile, args: [name] })
        .then((res) => {
          const r = res && res[0] && res[0].result;
          if (!r) return finish(null, new Error('Keine Seitendaten gefunden'));
          finish(r);
        })
        .catch((e) => finish(null, e));
    }

    chrome.tabs.onUpdated.addListener(onUpdated);
    chrome.tabs.create({ url, active: false, pinned: true }, (tab) => {
      if (chrome.runtime.lastError || !tab) return finish(null, new Error('Tab konnte nicht geöffnet werden'));
      tabId = tab.id;
    });
  });
}

// Neueste zuerst. Die Video-ID enthält die Erstellzeit, angepinnte (alte) Videos
// stehen im Profil oben, sind aber nicht die neuesten.
function sortNewestFirst(items) {
  return items.sort((a, b) => {
    try { return BigInt(b.id) > BigInt(a.id) ? 1 : -1; } catch (e) { return 0; }
  });
}

// ---------- Schneller Weg: Seite direkt abrufen (ohne Tab) ----------
const JSON_SCRIPT_RE = /<script[^>]*type=["']application\/json["'][^>]*>([\s\S]*?)<\/script>/g;

function isImageUrl(s) {
  return typeof s === 'string' && /^https?:\/\//i.test(s) && !/\.(mp4|m3u8|mp3)(\?|$)/i.test(s) &&
    /(\.jpe?g|\.webp|\.png|\.heic|tplv-|tiktokcdn|\/obj\/)/i.test(s);
}

// Sucht in einem Objekt die wahrscheinlichste Vorschaubild-URL (Profilbilder etc. werden übersprungen)
function findCover(o, depth) {
  depth = depth || 0;
  if (!o || typeof o !== 'object' || depth > 5) return '';
  if (Array.isArray(o)) {
    for (const x of o) {
      const c = typeof x === 'string' ? (isImageUrl(x) ? x : '') : findCover(x, depth + 1);
      if (c) return c;
    }
    return '';
  }
  const keys = Object.keys(o);
  for (const k of keys) {
    if (/avatar|author|user|music/i.test(k) || !/cover|thumb/i.test(k)) continue;
    const v = o[k];
    if (isImageUrl(v)) return v;
    const c = findCover(v, depth + 1);
    if (c) return c;
  }
  for (const k of keys) {
    if (/avatar|author|user|music|profile/i.test(k)) continue;
    const v = o[k];
    if (isImageUrl(v)) return v;
    if (v && typeof v === 'object') { const c = findCover(v, depth + 1); if (c) return c; }
  }
  return '';
}

function findText(o, depth) {
  depth = depth || 0;
  if (!o || typeof o !== 'object' || depth > 3 || Array.isArray(o)) return '';
  for (const k of ['desc', 'text', 'title', 'caption', 'description']) {
    if (typeof o[k] === 'string' && o[k]) return o[k];
  }
  for (const k of Object.keys(o)) {
    if (/avatar|author|user|music|profile/i.test(k)) continue;
    const t = findText(o[k], depth + 1);
    if (t) return t;
  }
  return '';
}

// Alle Objekte mit einer Video-ID (egal wie die Struktur gerade aussieht)
function indexJsonObjects(html) {
  const map = new Map();
  const re = new RegExp(JSON_SCRIPT_RE.source, 'g');
  let m;
  while ((m = re.exec(html))) {
    let data;
    try { data = JSON.parse(m[1]); } catch (e) { continue; }
    (function walk(o, depth) {
      if (!o || typeof o !== 'object' || depth > 14) return;
      if (Array.isArray(o)) { o.forEach((x) => walk(x, depth + 1)); return; }
      for (const k of ['id', 'videoId', 'aweme_id', 'itemId']) {
        if (o[k] !== undefined && /^\d{17,20}$/.test(String(o[k]))) {
          const id = String(o[k]);
          const prev = map.get(id);
          if (!prev || Object.keys(o).length > Object.keys(prev).length) map.set(id, o);
        }
      }
      Object.keys(o).forEach((k) => walk(o[k], depth + 1));
    })(data, 0);
  }
  return map;
}

// Sammelt Video-Objekte aus beliebigem JSON (TikTok ändert die Struktur öfter).
function collectVideos(o, name, add, depth) {
  if (!o || typeof o !== 'object' || depth > 14) return;
  if (Array.isArray(o)) { o.forEach((x) => collectVideos(x, name, add, depth + 1)); return; }
  const rawId = o.id !== undefined ? o.id : (o.videoId !== undefined ? o.videoId : o.aweme_id);
  const id = rawId !== undefined && rawId !== null ? String(rawId) : '';
  if (/^\d{17,20}$/.test(id) && (o.desc !== undefined || o.cover || o.video || o.createTime || o.stats)) {
    const author = o.author && (o.author.uniqueId || o.author.unique_id);
    if (!author || String(author).toLowerCase() === name.toLowerCase()) {
      add({
        id,
        desc: o.desc || o.title || '',
        cover: findCover(o) || '',
        url: 'https://www.tiktok.com/@' + (author || name) + '/video/' + id
      });
    }
  }
  Object.keys(o).forEach((k) => collectVideos(o[k], name, add, depth + 1));
}

function parseVideosFromHtml(html, name) {
  const found = [];
  const seen = new Set();
  const add = (it) => { if (!seen.has(it.id)) { seen.add(it.id); found.push(it); } };

  const re = new RegExp(JSON_SCRIPT_RE.source, 'g');
  let m;
  while ((m = re.exec(html))) {
    let data;
    try { data = JSON.parse(m[1]); } catch (e) { continue; }
    collectVideos(data, name, add, 0);
  }

  // Video-Links direkt im Text (auch maskierte)
  const flat = html.replace(/\\u002F/g, '/').replace(/\\\//g, '/');
  const reLink = /@([A-Za-z0-9_.]+)\/(?:video|photo)\/(\d{15,22})/g;
  while ((m = reLink.exec(flat))) {
    if (m[1].toLowerCase() === name.toLowerCase()) {
      add({ id: m[2], desc: '', cover: '', url: 'https://www.tiktok.com/@' + m[1] + '/video/' + m[2] });
    }
  }

  // Fehlende Bilder/Texte aus den JSON-Daten ergänzen
  const idx = indexJsonObjects(html);
  found.forEach((it) => {
    const o = idx.get(it.id);
    if (!o) return;
    if (!it.cover) it.cover = findCover(o);
    if (!it.desc) it.desc = findText(o);
  });
  return found;
}

// ---------- Anfragen-Schutz (Ratelimit) ----------
// TikTok sperrt bei zu vielen Anfragen kurz ("ratelimit triggered"). Sobald das erkannt wird, pausiert die
// Erweiterung alle Anfragen an TikTok für 30 Minuten, damit die Sperre nicht länger dauert.
async function rateLimitedUntil() {
  const { rateLimitUntil = 0 } = await chrome.storage.local.get('rateLimitUntil');
  return rateLimitUntil > Date.now() ? rateLimitUntil : 0;
}
// Wird die Sperre erneut ausgelöst, werden die Pausen länger (30 Min, 1 Std, 2 Std … bis max. 12 Std),
// damit TikTok der Erweiterung Zeit zum "Abkühlen" lässt. Nach einem erfolgreichen Abruf geht es wieder bei 30 Min los.
async function markRateLimited() {
  const { rateLimitStrikes = 0 } = await chrome.storage.local.get('rateLimitStrikes');
  const minutes = Math.min(30 * Math.pow(2, rateLimitStrikes), 12 * 60);
  await chrome.storage.local.set({ rateLimitUntil: Date.now() + minutes * 60000, rateLimitStrikes: rateLimitStrikes + 1 });
}
async function resetRateLimitStrikes() {
  await chrome.storage.local.set({ rateLimitStrikes: 0 });
}
function rlMessage(until) {
  const t = new Date(until).toLocaleTimeString(LyraI18n.locale(), { hour: '2-digit', minute: '2-digit' });
  return 'TikTok hat die Anfragen vorübergehend begrenzt („ratelimit“). Pause bis ' + t + ' – bitte nicht ständig neu laden.';
}
async function tfetch(url) {
  if (await rateLimitedUntil()) throw new Error('RATELIMIT');
  const resp = await fetch(url, { credentials: 'omit', signal: AbortSignal.timeout(20000) });
  const text = await resp.text();
  if (resp.status === 429 || (text.length < 3000 && /rate.?limit|too many requests/i.test(text))) {
    await markRateLimited();
    throw new Error('RATELIMIT');
  }
  return { resp, text };
}

async function fetchProfileFast(name) {
  const tries = [
    ['Einbettung', 'https://www.tiktok.com/embed/@' + encodeURIComponent(name)],
    ['Profilseite', 'https://www.tiktok.com/@' + encodeURIComponent(name)]
  ];
  const debug = [];
  for (const [label, url] of tries) {
    try {
      const { resp, text: html } = await tfetch(url);
      const items = parseVideosFromHtml(html, name);
      const wall = /wafchallenge|Please wait|captcha/i.test(html) ? ', Bot-Schutz' : '';
      debug.push(label + ': HTTP ' + resp.status + ', ' + Math.round(html.length / 1024) + ' KB, ' + items.length + ' Videos' + wall);
      if (items.length) return { r: { items, source: 'fetch', private: false, notFound: false, blocked: false, title: '' }, debug };
    } catch (e) {
      if (String((e && e.message) || e) === 'RATELIMIT') return { r: null, debug, limited: true };
      debug.push(label + ': Fehler ' + String((e && e.message) || e));
    }
  }
  return { r: null, debug };
}

// force = true: immer frisch laden (Prüfung, ↻). Sonst bis zu 45 Minuten aus dem Zwischenspeicher.
async function loadProfile(name, force) {
  if (!force) {
    const { profileCache = {} } = await chrome.storage.local.get('profileCache');
    const c = profileCache[name];
    if (c && c.items && c.items.length && Date.now() - c.t < 45 * 60000) {
      return { items: c.items, source: 'cache', private: false, notFound: false, blocked: false, title: '' };
    }
  }
  const until = await rateLimitedUntil();
  if (until) return { items: [], limitedUntil: until, title: '' };

  const fast = await fetchProfileFast(name);
  let r = fast.r;
  if (!r) {
    const u2 = await rateLimitedUntil();
    if (fast.limited || u2) return { items: [], limitedUntil: u2 || Date.now() + 30 * 60000, title: '', debug: fast.debug.join(' · ') };
    // Zweiter Weg: Profil kurz in einem Tab öffnen und die sichtbaren Kacheln lesen
    r = await getProfileData(name);
    r.debug = fast.debug.join(' · ');
  }
  r.items = sortNewestFirst(r.items || []);
  if (r.items.length) {
    await resetRateLimitStrikes();
    const { profileCache = {} } = await chrome.storage.local.get('profileCache');
    profileCache[name] = { t: Date.now(), items: r.items.slice(0, 20) };
    await chrome.storage.local.set({ profileCache });
  }
  return r;
}

function describe(r) {
  if (r.items.length) return '';
  if (r.limitedUntil) return rlMessage(r.limitedUntil);
  if (r.private) return 'Das Profil ist privat.';
  if (r.notFound) return 'Profil nicht gefunden – bitte den Benutzernamen prüfen.';
  if (r.blocked) return 'TikTok verlangt eine Verifizierung (Captcha). Öffne tiktok.com einmal normal im Browser, löse sie und versuche es erneut.';
  return 'Keine Videos gefunden (Seitentitel: „' + (r.title || '?') + '“).' + (r.debug ? ' Diagnose: ' + r.debug : '');
}

// ---------- Vorschaubilder/Texte nachladen (sparsam, mit Zwischenspeicher) ----------
function decodeHtml(s) {
  return String(s).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

async function enrichOne(it, stats) {
  try {
    const { resp, text } = await tfetch('https://www.tiktok.com/oembed?url=' + encodeURIComponent(it.url));
    if (resp.ok) {
      const j = JSON.parse(text);
      if (!it.cover) it.cover = j.thumbnail_url || '';
      if (!it.desc) it.desc = j.title || '';
    } else {
      stats.last = 'oEmbed HTTP ' + resp.status;
    }
  } catch (e) {
    if (String((e && e.message) || e) === 'RATELIMIT') { stats.last = 'Ratelimit'; return false; }
    stats.last = 'oEmbed ' + String((e && e.message) || e);
  }
  if (it.cover && it.desc) return true;

  try {
    const { resp, text: html } = await tfetch('https://www.tiktok.com/embed/v2/' + it.id);
    const o = indexJsonObjects(html).get(it.id);
    if (o) {
      if (!it.cover) it.cover = findCover(o);
      if (!it.desc) it.desc = findText(o);
    }
    if (!it.cover) {
      const m = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
      if (m) it.cover = decodeHtml(m[1]);
    }
    if (!it.desc) {
      const m = html.match(/<meta[^>]+property=["']og:(?:title|description)["'][^>]+content=["']([^"']+)["']/i);
      if (m) it.desc = decodeHtml(m[1]);
    }
    if (!it.cover) stats.last = (stats.last ? stats.last + ' · ' : '') + 'Video-Einbettung HTTP ' + resp.status + ' ohne Bild';
  } catch (e) {
    if (String((e && e.message) || e) === 'RATELIMIT') { stats.last = 'Ratelimit'; return false; }
    stats.last = (stats.last ? stats.last + ' · ' : '') + 'Video-Einbettung ' + String((e && e.message) || e);
  }
  return !!(it.cover || it.desc);
}

async function enrich(items, noNetwork) {
  const stats = { last: '' };
  const { videoCache = {} } = await chrome.storage.local.get('videoCache');
  const fresh = Date.now() - 12 * 3600 * 1000;
  items.forEach((it) => {
    const c = videoCache[it.id];
    if (c && c.t > fresh) {
      if (!it.cover && c.cover) it.cover = c.cover;
      if (!it.desc && c.desc) it.desc = c.desc;
    }
  });

  // höchstens 3 Videos, nacheinander mit Pause; nach 2 Fehlschlägen wird abgebrochen (noNetwork: gar keine Anfragen)
  const need = noNetwork ? [] : items.filter((it) => !it.cover || !it.desc).slice(0, 3);
  let fails = 0;
  for (const it of need) {
    if (fails >= 2 || (await rateLimitedUntil())) break;
    if (!(await enrichOne(it, stats))) fails++;
    await new Promise((r) => setTimeout(r, 800));
  }

  items.forEach((it) => { if (it.cover || it.desc) videoCache[it.id] = { cover: it.cover, desc: it.desc, t: Date.now() }; });
  const ids = Object.keys(videoCache);
  if (ids.length > 150) {
    ids.sort((x, y) => videoCache[x].t - videoCache[y].t).slice(0, ids.length - 150).forEach((id) => delete videoCache[id]);
  }
  await chrome.storage.local.set({ videoCache });
  return stats;
}

async function getVideos(name, force, cacheOnly) {
  // Beim bloßen Öffnen der Ansicht: gespeicherte Liste zeigen, OHNE Anfragen an TikTok.
  // Nur wenn noch nichts gespeichert ist (oder ↻ gedrückt wurde), wird wirklich geladen.
  if (cacheOnly && !force) {
    const { profileCache = {} } = await chrome.storage.local.get('profileCache');
    const c = profileCache[name];
    if (c && c.items && c.items.length) {
      const items = c.items.slice(0, 12);
      await enrich(items, true);
      const t = new Date(c.t).toLocaleTimeString(LyraI18n.locale(), { hour: '2-digit', minute: '2-digit' });
      return { items, note: '', info: 'Gespeicherte Ansicht von ' + t + ' – ↻ lädt neu.' };
    }
  }
  const r = await loadProfile(name, force);
  let items = r.items.slice(0, 12);
  let staleInfo = '';
  if (!items.length) {
    // Nichts Frisches bekommen (Ratelimit, Sperre …): die zuletzt gespeicherte Liste zeigen, egal wie alt
    const { profileCache = {} } = await chrome.storage.local.get('profileCache');
    const c = profileCache[name];
    if (c && c.items && c.items.length) {
      items = c.items.slice(0, 12);
      const t = new Date(c.t).toLocaleString(LyraI18n.locale(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
      staleInfo = 'Gespeicherte Ansicht von ' + t + '. ';
    }
  }
  const stats = await enrich(items, !!staleInfo);
  const noCover = items.filter((i) => !i.cover).length;
  let info = noCover ? noCover + ' von ' + items.length + ' ohne Vorschaubild' + (stats.last ? ' (' + stats.last + ')' : '') : '';
  const until = r.limitedUntil || (await rateLimitedUntil());
  if (until) info = rlMessage(until);
  else if (staleInfo) info = describe(r) || '';
  return { items, note: staleInfo ? '' : describe(r), info: staleInfo + info };
}

// ---------- Video herunterladen ----------
// Ablauf: TikTok-Tab lädt die Datei -> Stücke gehen ans Offscreen-Dokument -> Chrome speichert von dort.
// So hängt das Speichern nicht am Tab, auch wenn erst noch ein "Speichern unter"-Fenster offen ist.

// Läuft IM TikTok-Tab (in sich geschlossen). Nimmt die höchste Auflösung, die TikTok für das Video ausliefert
// (TikToks eigene Speichern-Datei hat oft nur 576p), und nur, wenn der Ersteller Downloads erlaubt.
// watch: zum Ansehen im Player statt zum Speichern (H.264, das kann jeder Browser; bei Fotos auch die Musik)
async function loadFromPage(id, watch) {
  const base = (watch ? 'w-' : '') + id;
  const fail = (error) => ({ ok: false, error });
  const readItem = (doc) => {
    const el = doc.getElementById('__UNIVERSAL_DATA_FOR_REHYDRATION__');
    const scope = el ? JSON.parse(el.textContent).__DEFAULT_SCOPE__ || {} : {};
    const item = ((scope['webapp.video-detail'] || {}).itemInfo || {}).itemStruct;
    return item && String(item.id) === id ? item : null;
  };
  let last = '';
  const load = async (urls, kind) => {
    for (const src of urls || []) {
      // Videos brauchen TikToks Cookies, die Bild-Server lehnen Anfragen mit Cookies ab
      try {
        const resp = await fetch(src, { credentials: kind === 'video' ? 'include' : 'omit' });
        if (resp.ok && (resp.headers.get('content-type') || '').startsWith(kind + '/')) return await resp.blob();
        last = 'HTTP ' + resp.status;
      } catch (e) { last = String((e && e.message) || e); }
    }
    return null;
  };
  // Nachrichten zwischen Seite und Erweiterung sind begrenzt, deshalb in Stücken zu 4 MB
  const handOver = async (blob, key) => {
    const size = 4 * 1024 * 1024;
    for (let pos = 0; pos < blob.size; pos += size) {
      const data = await new Promise((res, rej) => {
        const fr = new FileReader();
        fr.onload = () => res(fr.result); fr.onerror = () => rej(new Error('Datei nicht lesbar'));
        fr.readAsDataURL(blob.slice(pos, pos + size));
      });
      const r = await chrome.runtime.sendMessage({ target: 'offscreen', type: 'file-part', key, data, mime: blob.type });
      if (!r || !r.ok) throw new Error('Übergabe an die Erweiterung fehlgeschlagen');
    }
  };
  try {
    let item = readItem(document);
    if (!item) item = readItem(new DOMParser().parseFromString(await (await fetch(location.href)).text(), 'text/html'));
    if (!item) return fail('TikTok hat keine Daten zu diesem Beitrag geliefert. Öffne tiktok.com einmal normal (vielleicht wartet dort ein Captcha) und versuch es nochmal.');
    const name = String((item.author && item.author.uniqueId) || 'tiktok').replace(/[^\w.-]/g, '_') + '_' + id;
    const locked = !!(item.author && item.author.downloadSetting);

    if (item.imagePost) {
      if (locked) return fail('Der Ersteller erlaubt für diesen Beitrag keine Downloads.');
      const images = item.imagePost.images || [];
      const files = [];
      for (let i = 0; i < images.length; i++) {
        const blob = await load((images[i].imageURL || {}).urlList, 'image');
        if (!blob) return fail('TikTok hat Bild ' + (i + 1) + ' nicht geliefert (' + last + ').');
        const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[blob.type] || 'jpg';
        const key = base + '-' + i;
        await handOver(blob, key);
        files.push({ key, name: images.length > 1 ? name + '/' + String(i + 1).padStart(2, '0') + '.' + ext : name + '.' + ext });
      }
      if (!files.length) return fail('In diesem Beitrag wurden keine Bilder gefunden.');
      if (watch) {
        // Die Musik lässt sich nicht laden, aber direkt abspielen
        const song = String((item.music && item.music.playUrl) || '');
        return { ok: true, photo: true, files, song: song.startsWith('https://') ? song : '' };
      }
      const w = images[0].imageWidth, h = images[0].imageHeight;
      return { ok: true, files, quality: w && h ? w + '×' + h : '' };
    }

    const saveAddr = item.video && item.video.downloadAddr;
    if (locked || !saveAddr) return fail('Der Ersteller erlaubt für dieses Video keine Downloads.');
    // Beste zuerst: Auflösung, dann Bitrate (H.265 braucht für gleiche Qualität etwa ein Drittel weniger).
    // Unbekannte Formate wie H.266 kann kaum ein Programm öffnen, die bleiben außen vor.
    const versions = (item.video.bitrateInfo || [])
      .filter((b) => b.PlayAddr && b.PlayAddr.UrlList && /h264|h265|avc|hvc|hev/i.test(b.CodecType || ''))
      .map((b) => {
        const h265 = /h265|hvc|hev/i.test(b.CodecType);
        return { urls: b.PlayAddr.UrlList, p: Math.min(b.PlayAddr.Width, b.PlayAddr.Height) || 0, rate: (b.Bitrate || 0) * (h265 ? 1.5 : 1), h265 };
      })
      .sort((x, y) => (watch ? x.h265 - y.h265 : 0) || y.p - x.p || y.rate - x.rate);
    versions.push({ urls: [saveAddr], p: 0, h265: false });
    for (const v of versions) {
      const blob = await load(v.urls, 'video');
      if (!blob) continue;
      await handOver(blob, base);
      return { ok: true, files: [{ key: base, name: name + '.mp4' }], quality: v.p ? v.p + 'p' + (v.h265 ? ', H.265' : '') : 'TikToks Version mit Wasserzeichen (besser gab es nicht)' };
    }
    return fail('TikTok hat den Download abgelehnt (' + last + ').');
  } catch (e) {
    return fail('Download fehlgeschlagen: ' + String((e && e.message) || e));
  }
}

// Öffnet den Beitrag kurz in einem Hintergrund-Tab und lässt ihn dort laden
async function loadInTab(id, url, watch) {
  // Eigenen Tab markieren, sonst hält ihn der Fallback des Mini-Bildschirms für einen Klick im Einbett-Frame
  await chrome.storage.session.set({ ownOpen: Date.now() });
  const tab = await chrome.tabs.create({ url, active: false, pinned: true });
  // Zum Ansehen reicht es, dass die Seite da ist: Die Videodaten stehen schon im HTML, und das Skript wartet
  // von selbst, bis das HTML gelesen ist. Bilder und Skripte der Seite müssen dafür nicht fertig sein.
  const ready = (status, at) => status === 'complete' || (watch && /^https:\/\/www\.tiktok\.com\//.test(at || ''));
  try {
    await new Promise((resolve, reject) => {
      const stop = (fn, v) => { clearTimeout(timer); chrome.tabs.onUpdated.removeListener(onUpdated); fn(v); };
      const onUpdated = (tid, info) => { if (tid === tab.id && ready(info.status, info.url)) stop(resolve); };
      const timer = setTimeout(() => stop(reject, new Error('Zeitüberschreitung beim Laden')), 45000);
      chrome.tabs.onUpdated.addListener(onUpdated);
      chrome.tabs.get(tab.id).then((t) => { if (t.url && t.url !== 'about:blank' && ready(t.status, t.url)) stop(resolve); }, (e) => stop(reject, e));
    });
    const run = async () => {
      const res = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: loadFromPage, args: [id, !!watch] });
      if (!res || !res[0] || !res[0].result) throw new Error('Seite hat nicht geantwortet');
      return res[0].result;
    };
    try { return await run(); } catch (e) {
      // TikTok leitet manchmal nach dem Laden noch um (z. B. /video/ -> /photo/): einmal wiederholen
      await toOffscreen({ type: 'file-drop', prefix: (watch ? 'w-' : '') + id });
      await new Promise((r) => setTimeout(r, 2500));
      return await run();
    }
  } finally {
    chrome.tabs.remove(tab.id).catch(() => {});
  }
}

function toOffscreen(msg) { return chrome.runtime.sendMessage({ target: 'offscreen', ...msg }); }

// Speichert eine Datei und wartet, bis Chrome wirklich fertig ist (oder der Nutzer abbricht)
async function saveFile(file) {
  const r = await toOffscreen({ type: 'file-url', key: file.key });
  if (!r || !r.url) throw new Error('Datei ist verloren gegangen');
  const dl = await chrome.downloads.download({ url: r.url, filename: file.name, conflictAction: 'uniquify' });
  for (;;) {
    const [d] = await chrome.downloads.search({ id: dl });
    if (!d || d.state === 'interrupted') {
      if (d && /USER_CANCELED/.test(d.error || '')) throw new Error('Speichern wurde abgebrochen');
      throw new Error('Chrome konnte die Datei nicht speichern' + (d && d.error ? ' (' + d.error + ')' : ''));
    }
    if (d.state === 'complete') return d.filename;
    await new Promise((res) => setTimeout(res, 400));
  }
}

function validPost(id, url) {
  return /^\d{15,22}$/.test(id) && /^https:\/\/www\.tiktok\.com\/@[^\/?#]+\/(?:video|photo)\/\d+$/.test(url);
}

// Sperrt TikTok den Einbett-Player, holt sich unser Player die Datei hier und spielt sie selbst ab.
// Er übernimmt die Dateien sofort und gibt sie danach mit 'file-drop' wieder frei.
async function watchVideo(id, url) {
  if (!validPost(id, url)) return { ok: false, error: 'Ungültiger Video-Link.' };
  const awake = setInterval(() => chrome.runtime.getPlatformInfo(() => {}), 15000);
  try {
    await ensureOffscreen();
    const r = await loadInTab(id, url, true);
    if (!r.ok) return r;
    for (const f of r.files) f.url = (await toOffscreen({ type: 'file-url', key: f.key })).url;
    return r;
  } catch (e) {
    return { ok: false, error: 'Video konnte nicht geladen werden: ' + String((e && e.message) || e) + '.' };
  } finally {
    clearInterval(awake);
  }
}

// ---------- Automatisch speichern ----------
// Die Warteschlange liegt im Speicher von Chrome: Wird der Browser mittendrin geschlossen, geht es bei der nächsten
// Prüfung weiter. Läuft neben den Prüfungen, damit ein offenes "Speichern unter"-Fenster sie nicht aufhält.
async function queueSaves(items) {
  const { saveQueue = [] } = await chrome.storage.local.get('saveQueue');
  items.slice().reverse().forEach((it) => { if (!saveQueue.some((q) => q.id === it.id)) saveQueue.push({ id: it.id, url: it.url, tries: 0 }); });
  await chrome.storage.local.set({ saveQueue: saveQueue.slice(-50) });
}
let saving = false;
async function runSaves() {
  if (saving) return;
  saving = true;
  try {
    const { saveQueue: todo = [] } = await chrome.storage.local.get('saveQueue');
    for (const job of todo) {
      const r = await downloadVideo(job.id, job.url, true);
      const again = !r.ok && !/keine Downloads|abgebrochen/.test(r.error) && job.tries < 2; // sonst bringt ein neuer Versuch nichts
      const { saveQueue = [] } = await chrome.storage.local.get('saveQueue');
      const rest = saveQueue.filter((q) => q.id !== job.id);
      if (again) rest.push({ ...job, tries: job.tries + 1 });
      await chrome.storage.local.set({ saveQueue: rest });
      await new Promise((res) => setTimeout(res, 2000));
    }
  } catch (e) {
    logError('', 'Automatisch speichern: ' + String((e && e.message) || e));
  } finally { saving = false; }
}

const activeDownloads = new Map();
// silent: kein Hinweisfenster bei Fehlern (automatisches Speichern), nur ein Eintrag im Protokoll
function downloadVideo(id, url, silent) {
  if (!validPost(id, url)) {
    return Promise.resolve({ ok: false, error: 'Ungültiger Video-Link.' });
  }
  if (!activeDownloads.has(id)) activeDownloads.set(id, runDownload(id, url, silent).finally(() => activeDownloads.delete(id)));
  return activeDownloads.get(id);
}
async function runDownload(id, url, silent) {
  let result;
  // Schließt sich das Popup, würde Chrome den Hintergrund sonst nach 30 Sekunden mitten im Download beenden
  const awake = setInterval(() => chrome.runtime.getPlatformInfo(() => {}), 15000);
  try {
    await ensureOffscreen();
    result = await loadInTab(id, url);
    if (result.ok) {
      let saved = '';
      for (const f of result.files) saved = await saveFile(f);
      const parts = saved.split(/[\\/]/);
      const file = result.files.length > 1 ? result.files.length + ' Bilder im Ordner ' + parts[parts.length - 2] : parts[parts.length - 1];
      result = { ok: true, file, quality: result.quality };
    }
  } catch (e) {
    result = { ok: false, error: 'Download fehlgeschlagen: ' + String((e && e.message) || e) + '.' };
  }
  toOffscreen({ type: 'file-drop', prefix: id }).catch(() => {});
  clearInterval(awake);
  if (!result.ok) {
    logError('', result.error + ' ' + url);
    // Kein Player mehr offen, der den Grund anzeigen könnte
    const open = await chrome.runtime.getContexts({ contextTypes: ['POPUP', 'SIDE_PANEL', 'TAB'] });
    await LyraI18n.load();
    if (!open.length && !silent) await createNotification('download|' + id, { type: 'basic', title: T('Download nicht möglich'), message: T(result.error), silent: true });
  }
  return result;
}

// ---------- Prüfen ----------
let running = null;
function checkAll() {
  if (!running) running = doCheck().finally(() => { running = null; runSaves(); });
  return running;
}

// Nach jedem Profil wird sofort gespeichert: Beendet Chrome den Hintergrund mitten in der Prüfung,
// kommen sonst dieselben Posts beim nächsten Mal doppelt.
async function saveStatus(name, s) {
  const { status = {} } = await chrome.storage.local.get('status');
  status[name] = { ...(status[name] || {}), ...s };
  await chrome.storage.local.set({ status });
}
async function saveLastId(name, id) {
  const { watched = {} } = await chrome.storage.sync.get('watched');
  if (!watched[name] || watched[name].lastId === id) return; // im Popup entfernt oder unverändert
  watched[name].lastId = id;
  await chrome.storage.sync.set({ watched });
}

async function doCheck() {
  const { watched = {} } = await chrome.storage.sync.get('watched');
  const names = Object.keys(watched);
  const sum = { total: names.length, found: 0, failed: 0, limited: false };
  await chrome.storage.local.set({ lastCheck: Date.now() });
  await flushPending();

  for (let i = 0; i < names.length; i++) {
    const name = names[i];
    const until = await rateLimitedUntil();
    if (until) {
      sum.limited = true;
      for (const n of names.slice(i)) await saveStatus(n, { ts: Date.now(), ok: false, msg: rlMessage(until) });
      break;
    }
    if (i) await new Promise((r) => setTimeout(r, 2000 + Math.random() * 2000)); // TikTok nicht mit Anfragen am Stück belasten
    try {
      const res = await checkUser(name, watched[name] || {});
      if (res === 'new') sum.found++;
      if (res === 'failed') sum.failed++;
    } catch (e) {
      const msg = String((e && e.message) || e);
      sum.failed++;
      await saveStatus(name, { ts: Date.now(), ok: false, msg });
      logError(name, msg);
      console.warn('Lyra TikTok check failed for', name, e);
    }
  }
  if (await rateLimitedUntil()) sum.limited = true;
  return sum;
}

// In TikTok-Video-IDs steckt die Erstellzeit (obere Bits = Sekunden seit 1970)
function idTime(id) {
  try { return Number(BigInt(id) >> 32n) * 1000; } catch (e) { return 0; }
}

async function checkUser(name, entry) {
  const r = await loadProfile(name, true);
  if (!r.items.length) {
    const why = describe(r);
    await saveStatus(name, { ts: Date.now(), ok: false, msg: why });
    logError(name, why);
    return 'failed';
  }
  const post = r.items[0];
  const prev = entry.lastId;
  let isNew = false;
  try { isNew = !!prev && BigInt(post.id) > BigInt(prev); } catch (e) { isNew = !!prev && prev !== post.id; }
  // Profil war beim Hinzufügen leer oder nicht lesbar: Was danach gepostet wurde, ist trotzdem neu
  const since = !prev && entry.addedAt ? entry.addedAt : 0;
  if (since && idTime(post.id) > since) isNew = true;

  if (isNew) {
    // Alle Posts, die neuer sind als der zuletzt bekannte (meist nur einer)
    const gt = (a, b) => { try { return BigInt(a) > BigInt(b); } catch (e) { return a !== b; } };
    const fresh = r.items.filter((it) => (prev ? gt(it.id, prev) : idTime(it.id) > since));
    await enrich([post]);
    await deliverPost(name, post, entry, fresh.length ? fresh : [post]);
  }
  // lastId nur nach vorne schieben
  if (!prev || isNew) await saveLastId(name, post.id);
  await saveStatus(name, {
    ts: Date.now(),
    ok: true,
    msg: isNew ? 'Neuer Post erkannt!' : (prev ? 'Kein neuer Post' : 'Startpunkt gesetzt – ab jetzt wird bei neuen Posts benachrichtigt'),
    lastId: post.id,
    url: post.url,
    count: r.items.length,
    source: r.source
  });
  return isNew ? 'new' : 'ok';
}


// ---------- Aufräumen ----------
// Version 1.6 hatte eine Regel, die TikToks Einbett-Sperre aufhob. Sie wird nicht mehr gebraucht
// (der Mini-Bildschirm nutzt jetzt TikToks offiziellen Einbett-Player) und wird hier entfernt.
async function removeOldFrameRule() {
  try { await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: [1] }); } catch (e) {}
}
removeOldFrameRule();


// ---------- Fallback für den Mini-Bildschirm ----------
// Öffnet der eingebettete TikTok-Frame ein Video in einem neuen Tab, wird der Tab geschlossen
// und das Video stattdessen im Mini-Bildschirm abgespielt (nur solange dieser offen ist).
chrome.tabs.onCreated.addListener(async (tab) => {
  try {
    const url = tab.pendingUrl || tab.url || '';
    const m = url.match(/^https?:\/\/(?:www\.)?tiktok\.com\/@[^\/?#]+\/(?:video|photo)\/(\d{15,22})/);
    if (!m) return;
    const { miniAlive = 0, miniTabId = null, ownOpen = 0 } = await chrome.storage.session.get(['miniAlive', 'miniTabId', 'ownOpen']);
    const now = Date.now();
    if (now - miniAlive > 9000 || now - ownOpen < 4000) return;
    if (tab.openerTabId != null && tab.openerTabId !== miniTabId) return; // normaler Tab, nicht unser Frame
    chrome.tabs.remove(tab.id).catch(() => {});
    chrome.runtime.sendMessage({ type: 'play-video', id: m[1], url: url.split('?')[0] }).catch(() => {});
  } catch (e) {}
});


// ---------- Tastenkürzel ----------
// Strg+Umschalt+L öffnet das Popup (in manifest.json), Alt+Umschalt+C startet eine Prüfung
chrome.commands.onCommand.addListener((cmd) => {
  if (cmd === 'check-now') checkAll();
});
