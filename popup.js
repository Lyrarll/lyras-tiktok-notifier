
// Eigene Tabs markieren, damit der Fallback im Hintergrund sie nicht für Klicks aus dem Einbett-Frame hält
function openTab(url) {
  chrome.storage.session.set({ ownOpen: Date.now() }).catch(() => {}).finally(() => chrome.tabs.create({ url }));
}

const u = document.getElementById('u');
const addBtn = document.getElementById('add');
const list = document.getElementById('list');
const iv = document.getElementById('iv');
const saveBtn = document.getElementById('save');
const checkBtn = document.getElementById('checkNow');
const testBtn = document.getElementById('testNotify');
const statusEl = document.getElementById('status');
const soundChoiceEl = document.getElementById('soundChoice');
const limitBar = document.getElementById('limitBar');
const nextCheck = document.getElementById('nextCheck');
const qEl = document.getElementById('q');
const markAllBtn = document.getElementById('markAll');

const tabsEl = document.getElementById('tabs');
const tabWatch = document.getElementById('tabWatch');
const tabScreen = document.getElementById('tabScreen');
const tabDesign = document.getElementById('tabDesign');
const tabFresh = document.getElementById('tabFresh');
const viewFresh = document.getElementById('viewFresh');
const freshCount = document.getElementById('freshCount');
const viewWatch = document.getElementById('viewWatch');
const viewScreen = document.getElementById('viewScreen');
const viewDesign = document.getElementById('viewDesign');
const pick = document.getElementById('pick');
const grid = document.getElementById('grid');
const screenStatus = document.getElementById('screenStatus');
const vq = document.getElementById('vq');
const vdate = document.getElementById('vdate');

// Läuft direkt im Popup; im Mini-Bildschirm spielt das Video weiter, auch wenn man woanders hinklickt
const player = LyraPlayer.create(document.getElementById('player'), {
  openTab,
  noFullscreen: true, // geht in einem Popup nicht
  // Das Popup schließt sich beim Klick daneben; der Mini-Bildschirm übernimmt Liste und Stelle
  popOut: async (state) => {
    try {
      const saving = chrome.storage.session.set({ handoff: { ...state, ts: Date.now() } });
      const win = await chrome.windows.getCurrent();
      await chrome.sidePanel.open({ windowId: win.id });
      await saving;
      window.close();
    } catch (e) { status('Seitenpanel nicht möglich: ' + e.message, 8000); }
  },
  onShow: (it) => {
    document.body.classList.add('playing');
    const card = grid.querySelector('.card[data-id="' + it.id + '"]');
    if (!card) return;
    card.classList.remove('new');
    const b = card.querySelector('.newbadge'); if (b) b.remove();
  },
  onClose: () => { document.body.classList.remove('playing'); render(); feed.render(); }
});

const feed = createFeed(viewFresh, player, (n) => { freshCount.hidden = !n; freshCount.textContent = n; });

let statusTimer;
function status(m, ms = 4000) {
  statusEl.textContent = m;
  statusEl.classList.add('show');
  clearTimeout(statusTimer);
  if (ms) statusTimer = setTimeout(() => statusEl.classList.remove('show'), ms);
}

function showTab(which) {
  tabsEl.dataset.on = which;
  tabWatch.classList.toggle('on', which === 'watch');
  tabFresh.classList.toggle('on', which === 'fresh');
  tabScreen.classList.toggle('on', which === 'screen');
  tabDesign.classList.toggle('on', which === 'design');
  viewWatch.classList.toggle('on', which === 'watch');
  viewFresh.classList.toggle('on', which === 'fresh');
  viewScreen.classList.toggle('on', which === 'screen');
  viewDesign.classList.toggle('on', which === 'design');
  if (which === 'screen') fillPicker();
  if (which === 'fresh') feed.render();
}
tabWatch.onclick = () => showTab('watch');
tabFresh.onclick = () => showTab('fresh');
tabScreen.onclick = () => showTab('screen');
tabDesign.onclick = () => showTab('design');

// ---------- Hilfsfunktionen ----------
const SOUND_TONES = ['lyre', 'bell', 'pling', 'harp', 'soft'];
function fmtTime(ts) {
  return new Date(ts).toLocaleTimeString(LyraI18n.locale(), { hour: '2-digit', minute: '2-digit' });
}
function fmtDur(mins) {
  if (mins < 60) return mins + ' Min.';
  const h = Math.floor(mins / 60), r = mins % 60;
  return h + ' Std.' + (r ? ' ' + r + ' Min.' : '');
}
// Favoriten stehen oben
function orderNames(watched) {
  const names = Object.keys(watched);
  const fav = (n) => !!(watched[n] && watched[n].fav);
  return names.filter(fav).concat(names.filter((n) => !fav(n)));
}
async function patchWatched(name, patch) {
  const { watched = {} } = await chrome.storage.sync.get('watched');
  if (!watched[name]) return;
  Object.assign(watched[name], patch);
  if (patch.fav === false) delete watched[name].fav;
  if (patch.muted === false) delete watched[name].muted;
  await chrome.storage.sync.set({ watched });
  render();
}
function iconBtn(text, on, title) {
  const b = document.createElement('button');
  b.className = 'iconbtn' + (on ? ' on' : '');
  b.textContent = text;
  b.title = title;
  b.setAttribute('aria-label', title);
  return b;
}

// ---------- Optionen pro Person ----------
// Liegen nur auf diesem PC: prefs = { name: { save, tone, words } }
let openOpts = '';
async function patchPrefs(name, patch) {
  const { prefs = {} } = await chrome.storage.local.get('prefs');
  const p = { ...prefs[name], ...patch };
  Object.keys(p).forEach((k) => { if (!p[k]) delete p[k]; });
  if (Object.keys(p).length) prefs[name] = p; else delete prefs[name];
  await chrome.storage.local.set({ prefs });
}
function optionsBox(name, p) {
  const box = document.createElement('div'); box.className = 'opts';
  const row = document.createElement('label'); row.className = 'opt';
  const sw = document.createElement('span'); sw.className = 'switch';
  const chk = document.createElement('input'); chk.type = 'checkbox'; chk.checked = !!p.save; chk.className = 'optSave';
  const sl = document.createElement('span'); sl.className = 'slider';
  sw.append(chk, sl);
  const t = document.createElement('span'); t.textContent = 'Neue Posts automatisch speichern';
  row.append(t, sw);
  chk.onchange = async () => { await patchPrefs(name, { save: chk.checked }); status(chk.checked ? 'Neue Posts landen ab jetzt im Download-Ordner.' : 'Automatisches Speichern aus.'); };

  const tone = document.createElement('select'); tone.className = 'slim optTone';
  tone.setAttribute('aria-label', 'Eigener Klang');
  [['', 'Klang wie eingestellt'], ['lyre', 'Lyra-Klang'], ['bell', 'Glocke'], ['pling', 'Pling'], ['harp', 'Harfe'], ['soft', 'Sanft']].forEach(([v, text]) => {
    const o = document.createElement('option'); o.value = v; o.textContent = text; tone.appendChild(o);
  });
  tone.value = p.tone || '';
  tone.onchange = async () => { await patchPrefs(name, { tone: tone.value }); if (tone.value) chrome.runtime.sendMessage({ type: 'preview-sound', tone: tone.value }).catch(() => {}); status('Ton gespeichert.'); };

  const words = document.createElement('input'); words.type = 'text'; words.className = 'slim optWords'; words.maxLength = 200;
  words.placeholder = 'Nur melden bei: Teil 2, Giveaway …';
  words.value = p.words || '';
  words.onchange = async () => { await patchPrefs(name, { words: words.value.trim() }); status(words.value.trim() ? 'Gemeldet wird nur, wenn eins der Wörter im Text steht.' : 'Es wird wieder jeder Post gemeldet.', 6000); };
  box.append(row, tone, words);
  return box;
}

// ---------- Beobachtete Personen ----------
async function render() {
  if (document.activeElement && document.activeElement.classList.contains('optWords')) return; // gerade wird getippt
  const { watched = {}, intervalMinutes = 30, sound, soundMode, soundTone } = await chrome.storage.sync.get(['watched', 'intervalMinutes', 'sound', 'soundMode', 'soundTone']);
  const mode = soundMode || (sound === false ? 'system' : 'lyra');
  soundChoiceEl.value = mode === 'lyra' ? (SOUND_TONES.includes(soundTone) ? soundTone : 'lyre') : mode;
  const { status: st = {}, unseenIds = {}, prefs = {} } = await chrome.storage.local.get(['status', 'unseenIds', 'prefs']);
  iv.value = intervalMinutes;
  const keep = list.scrollTop;
  list.innerHTML = '';

  const all = orderNames(watched);
  qEl.hidden = all.length < 5;
  const term = qEl.hidden ? '' : qEl.value.trim().toLowerCase().replace(/^@/, '');
  const names = term ? all.filter((n) => n.toLowerCase().includes(term)) : all;

  if (!all.length || !names.length) {
    const e = document.createElement('div');
    e.className = 'empty';
    e.textContent = all.length ? 'Kein Profil passt zum Filter.' : 'Noch niemand beobachtet. Trag oben einen Benutzernamen ein.';
    list.appendChild(e);
  }
  names.forEach((name, i) => {
    const entry = watched[name] || {};
    const nNew = (unseenIds[name] || []).length;
    const li = document.createElement('li');
    li.className = (nNew ? 'has-new ' : '') + (entry.muted ? 'is-muted' : '');
    li.style.animationDelay = i * 50 + 'ms';
    const s = st[name];

    const dot = document.createElement('span');
    dot.className = 'state' + (s ? (s.ok ? ' ok' : ' err') : '');

    const info = document.createElement('div'); info.className = 'info';
    const nm = document.createElement('div'); nm.className = 'name'; nm.textContent = '@' + name;
    if (nNew) {
      const tag = document.createElement('span');
      tag.className = 'newtag';
      tag.textContent = nNew + ' neu';
      nm.appendChild(tag);
    }
    info.appendChild(nm);
    if (s) {
      const d = document.createElement('div');
      d.className = 'st' + (s.ok ? '' : ' err');
      d.textContent = 'geprüft ' + fmtAgo(s.ts) + ' · ' + s.msg;
      info.appendChild(d);
    }

    const fav = iconBtn(entry.fav ? '★' : '☆', !!entry.fav, entry.fav ? 'Favorit entfernen' : 'Als Favorit oben anheften');
    fav.onclick = () => patchWatched(name, { fav: !entry.fav });
    const mute = iconBtn(entry.muted ? '🔕' : '🔔', !!entry.muted, entry.muted ? 'Meldungen wieder einschalten' : 'Meldungen für dieses Profil ausschalten');
    mute.onclick = () => patchWatched(name, { muted: !entry.muted });
    const rm = iconBtn('✕', false, 'Entfernen');
    rm.onclick = async () => {
      const cur = await chrome.storage.sync.get('watched');
      const w = cur.watched || {};
      delete w[name];
      await chrome.storage.sync.set({ watched: w });
      await chrome.storage.local.get('prefs').then(({ prefs: pr = {} }) => { delete pr[name]; return chrome.storage.local.set({ prefs: pr }); });
      const { unseenIds: un = {} } = await chrome.storage.local.get('unseenIds');
      if (un[name]) { delete un[name]; await chrome.storage.local.set({ unseenIds: un }); }
      render();
    };
    const opt = iconBtn('⚙', openOpts === name || !!prefs[name], 'Optionen: Speichern, Klang, Stichwörter');
    opt.setAttribute('aria-expanded', String(openOpts === name));
    opt.onclick = () => { openOpts = openOpts === name ? '' : name; render(); };
    const actions = document.createElement('div'); actions.className = 'actions';
    actions.append(fav, mute, opt, rm);
    li.append(dot, info, actions);
    if (openOpts === name) li.appendChild(optionsBox(name, prefs[name] || {}));
    list.appendChild(li);
  });
  list.classList.toggle('open', !!openOpts && names.includes(openOpts));
  list.scrollTop = keep;
  renderMeta();
}
qEl.oninput = () => render();

// Ratelimit-Pause und nächste automatische Prüfung
async function renderMeta() {
  const { rateLimitUntil = 0 } = await chrome.storage.local.get('rateLimitUntil');
  const now = Date.now();
  const paused = rateLimitUntil > now;
  if (paused) {
    limitBar.hidden = false;
    limitBar.textContent = 'TikTok hat die Anfragen begrenzt (Ratelimit). Pause bis ' + fmtTime(rateLimitUntil) + ', noch ' + fmtDur(Math.max(1, Math.ceil((rateLimitUntil - now) / 60000))) + '. Die Erweiterung wartet von selbst.';
  } else {
    limitBar.hidden = true;
  }
  let al = null;
  try { al = await chrome.alarms.get('tiktok-check'); } catch (e) {}
  nextCheck.textContent = al
    ? 'Nächste automatische Prüfung in ' + fmtDur(Math.max(1, Math.ceil((al.scheduledTime - now) / 60000))) + (paused ? ' (wird wegen der Pause übersprungen)' : '') + '.'
    : '';
}
setInterval(renderMeta, 30000);

markAllBtn.onclick = async () => {
  await chrome.storage.local.set({ unseenIds: {}, unseen: 0 });
  chrome.action.setBadgeText({ text: '' });
  grid.querySelectorAll('.card.new').forEach((c) => c.classList.remove('new'));
  grid.querySelectorAll('.newbadge').forEach((b) => b.remove());
  render();
  status('Alles als gesehen markiert.');
};

// ---------- Bildschirm ----------
async function fillPicker() {
  const { watched = {} } = await chrome.storage.sync.get('watched');
  const names = orderNames(watched);
  const prev = pick.value;
  pick.innerHTML = '';
  names.forEach((name) => {
    const o = document.createElement('option');
    o.value = name; o.textContent = (watched[name] && watched[name].fav ? '★ ' : '') + '@' + name;
    pick.appendChild(o);
  });
  if (!names.length) {
    grid.innerHTML = '';
    screenStatus.textContent = 'Noch niemand wird beobachtet. Trag zuerst jemanden unter "Beobachten" ein.';
    return;
  }
  pick.value = names.includes(prev) ? prev : names[0];
  loadVideos(pick.value);
}

function applyVideoFilter() {
  const term = vq.value.trim().toLowerCase();
  const days = parseInt(vdate.value, 10) || 0;
  const minT = days ? Date.now() - days * 86400000 : 0;
  let total = 0, shown = 0;
  grid.querySelectorAll('.card').forEach((c) => {
    total++;
    const okText = !term || (c.dataset.desc || '').includes(term);
    const t = Number(c.dataset.t) || 0;
    const okDate = !days || (t && t >= minT);
    c.hidden = !(okText && okDate);
    if (!c.hidden) shown++;
  });
  let none = grid.querySelector('.nomatch');
  if (total && !shown) {
    if (!none) {
      none = document.createElement('div');
      none.className = 'empty nomatch';
      none.style.gridColumn = '1 / -1';
      none.textContent = 'Keine Videos passen zum Filter.';
      grid.appendChild(none);
    }
  } else if (none) {
    none.remove();
  }
}
vq.oninput = applyVideoFilter;
vdate.onchange = applyVideoFilter;

async function loadVideos(name, force) {
  chrome.storage.local.set({ screenName: name });
  grid.innerHTML = '';
  screenStatus.textContent = '';
  const spin = document.createElement('span'); spin.className = 'spin';
  screenStatus.append(spin, 'Lade Videos von @' + name + ' … (bis zu 20 Sekunden)');

  let res;
  try {
    res = await chrome.runtime.sendMessage({ type: 'get-videos', username: name, force: !!force, cacheOnly: !force });
  } catch (e) {
    res = { items: [], note: 'Fehler: ' + e.message };
  }
  if (pick.value !== name) return; // zwischenzeitlich andere Person gewählt
  const items = (res && res.items) || [];
  screenStatus.textContent = items.length ? ((res && res.info) ? 'Hinweis: ' + res.info : '') : ((res && res.note) || 'Keine Videos gefunden.');

  const { unseenIds = {} } = await chrome.storage.local.get('unseenIds');
  const fresh = new Set(unseenIds[name] || []);

  items.forEach((it, i) => {
    const card = document.createElement('div');
    card.className = 'card' + (fresh.has(it.id) ? ' new' : '');
    card.style.animationDelay = i * 45 + 'ms';
    card.dataset.desc = String(it.desc || '').toLowerCase();
    const when = idTime(it.id);
    card.dataset.t = String(when);
    card.dataset.id = it.id;

    const thumb = document.createElement('div'); thumb.className = 'thumb';
    const placeholder = () => { const ph = document.createElement('div'); ph.className = 'ph'; ph.textContent = '♪'; return ph; };
    if (it.cover) {
      const img = document.createElement('img');
      img.referrerPolicy = 'no-referrer';
      img.alt = '';
      img.onerror = () => img.replaceWith(placeholder());
      img.src = it.cover;
      thumb.appendChild(img);
    } else {
      thumb.appendChild(placeholder());
    }
    if (fresh.has(it.id)) {
      const badge = document.createElement('span'); badge.className = 'newbadge'; badge.textContent = 'NEU';
      thumb.appendChild(badge);
    }

    const body = document.createElement('div'); body.className = 'body';
    const p = document.createElement('p'); p.textContent = it.desc || '(ohne Beschreibung)';
    const btn = document.createElement('button'); btn.className = 'btn primary mini'; btn.textContent = '▶ Abspielen';
    // Vor/Zurück im Player folgt dem, was der Filter gerade zeigt
    const open = () => {
      const visible = items.filter((v) => !grid.querySelector('.card[data-id="' + v.id + '"]').hidden);
      player.play(visible, visible.indexOf(it));
    };
    btn.onclick = open;
    body.appendChild(p);
    if (when) { const d = document.createElement('div'); d.className = 'date'; d.textContent = fmtPostDate(when); body.appendChild(d); }
    body.appendChild(btn);

    thumb.style.cursor = 'pointer';
    thumb.onclick = open;
    card.append(thumb, body);
    grid.appendChild(card);
  });
  applyVideoFilter();
}
pick.onchange = () => loadVideos(pick.value);
const reloadBtn = document.getElementById('reloadVideos');
reloadBtn.onclick = async () => {
  if (!pick.value) return;
  reloadBtn.disabled = true;
  try { await loadVideos(pick.value, true); } finally { reloadBtn.disabled = false; }
};

// Nimmt "name", "@name" und Links wie https://www.tiktok.com/@name/video/123 an; sonst ''
function parseUser(raw) {
  const s = raw.trim();
  const m = s.match(/tiktok\.com\/@([A-Za-z0-9_.]+)/i);
  const name = (m ? m[1] : s.replace(/^@/, '')).toLowerCase();
  return /^[a-z0-9_.]{1,40}$/.test(name) ? name : '';
}

async function addUser() {
  if (!u.value.trim()) return status('Bitte einen Benutzernamen eingeben.');
  const name = parseUser(u.value);
  if (!name) return status('Das ist kein gültiger Benutzername oder Profil-Link.', 6000);
  const { watched = {} } = await chrome.storage.sync.get('watched');
  if (Object.keys(watched).some((n) => n.toLowerCase() === name)) return status('Wird schon beobachtet.');
  watched[name] = { lastId: null, addedAt: Date.now() };
  await chrome.storage.sync.set({ watched });
  u.value = '';
  render();
  runCheck();
}
addBtn.onclick = addUser;
u.addEventListener('keydown', (e) => { if (e.key === 'Enter') addUser(); });

async function runCheck() {
  checkBtn.disabled = true;
  checkBtn.textContent = 'Prüfe …';
  status('Prüfung läuft (bis zu ~30 s pro Profil) …', 0);
  let r = null;
  try { r = await chrome.runtime.sendMessage({ type: 'check-now' }); } catch (e) {}
  checkBtn.disabled = false;
  checkBtn.textContent = 'Jetzt prüfen';
  if (!r || !r.ok) status('Prüfung abgebrochen. Details stehen im Protokoll.', 7000);
  else if (r.limited) status('TikTok begrenzt gerade die Anfragen. Die Prüfung wird später nachgeholt.', 7000);
  else if (r.failed) status(r.failed + ' von ' + r.total + ' Profilen nicht lesbar. Der Grund steht beim Profil.', 7000);
  else status(r.found ? 'Fertig: neue Posts bei ' + r.found + ' Profil(en).' : 'Fertig, keine neuen Posts.');
  render();
  if (dLog.open) renderLog();
}
checkBtn.onclick = runCheck;

testBtn.onclick = async () => {
  const r = await chrome.runtime.sendMessage({ type: 'test-notify' });
  if (r && r.ok) status('Test gesendet. Nichts zu sehen? Windows-Benachrichtigungen prüfen.', 7000);
  else status('Fehler: ' + ((r && r.error) || 'unbekannt'), 8000);
};

saveBtn.onclick = async () => {
  const minutes = Math.max(30, parseInt(iv.value, 10) || 30);
  await chrome.storage.sync.set({ intervalMinutes: minutes });
  chrome.runtime.sendMessage({ type: 'reschedule' });
  status('Gespeichert.');
  setTimeout(renderMeta, 400);
};

soundChoiceEl.onchange = async () => {
  const v = soundChoiceEl.value;
  if (v === 'system') {
    await chrome.storage.sync.set({ soundMode: 'system', sound: false });
    status('Es gilt der Windows-Ton.');
  } else if (v === 'off') {
    await chrome.storage.sync.set({ soundMode: 'off', sound: false });
    status('Meldungen sind stumm.');
  } else {
    await chrome.storage.sync.set({ soundMode: 'lyra', soundTone: v, sound: true });
    try { chrome.runtime.sendMessage({ type: 'preview-sound', tone: v }); } catch (e) {}
    status('Ton gespeichert.');
  }
};

// In den Einstellungen ist immer nur ein Bereich offen, damit die Seite kurz bleibt
const settingsBlocks = Array.from(document.querySelectorAll('#viewDesign details.more'));
settingsBlocks.forEach((d) => d.addEventListener('toggle', () => {
  if (d.open) settingsBlocks.forEach((o) => { if (o !== d) o.open = false; });
}));

// ---------- Ruhezeiten ----------
const quietOn = document.getElementById('quietOn');
const qFrom = document.getElementById('qFrom');
const qTo = document.getElementById('qTo');
const quietTimes = document.getElementById('quietTimes');
async function initQuiet() {
  const { quiet = {} } = await chrome.storage.sync.get('quiet');
  quietOn.checked = !!quiet.on;
  qFrom.value = quiet.from || '23:00';
  qTo.value = quiet.to || '07:00';
  quietTimes.classList.toggle('off', !quietOn.checked);
}
async function saveQuiet() {
  quietTimes.classList.toggle('off', !quietOn.checked);
  const q = { on: quietOn.checked, from: qFrom.value || '23:00', to: qTo.value || '07:00' };
  await chrome.storage.sync.set({ quiet: q });
  status(q.on ? 'Ruhezeit ' + q.from + ' bis ' + q.to + ' gespeichert.' : 'Ruhezeiten aus.');
}
quietOn.onchange = saveQuiet;
qFrom.onchange = saveQuiet;
qTo.onchange = saveQuiet;

// ---------- Meldung aufs Handy ----------
const rDiscord = document.getElementById('rDiscord');
const rTgToken = document.getElementById('rTgToken');
const rTgChat = document.getElementById('rTgChat');
const DISCORD_RE = /^https:\/\/(?:discord|discordapp)\.com\/api\/webhooks\/\d+\/[\w-]+/;
async function initRemote() {
  const { remote = {} } = await chrome.storage.local.get('remote');
  rDiscord.value = remote.discord || '';
  rTgToken.value = remote.tgToken || '';
  rTgChat.value = remote.tgChat || '';
}
document.getElementById('remoteSave').onclick = async () => {
  const discord = rDiscord.value.trim(), tgToken = rTgToken.value.trim(), tgChat = rTgChat.value.trim();
  if (!discord && !tgToken && !tgChat) return status('Trag Discord oder Telegram ein.');
  if (discord && !DISCORD_RE.test(discord)) return status('Das ist keine gültige Discord-Webhook-URL.', 6000);
  if ((tgToken || tgChat) && !(/^\d+:[\w-]+$/.test(tgToken) && /^(?:-?\d+|@\w+)$/.test(tgChat))) {
    return status('Telegram: Token und Chat-ID müssen beide richtig ausgefüllt sein.', 7000);
  }
  const origins = [];
  if (discord) origins.push(/discordapp\.com/.test(discord) ? 'https://discordapp.com/*' : 'https://discord.com/*');
  if (tgToken) origins.push('https://api.telegram.org/*');
  let granted = false;
  try {
    granted = await chrome.permissions.contains({ origins });
    if (!granted) granted = await chrome.permissions.request({ origins });
  } catch (e) {}
  if (!granted) return status('Ohne Erlaubnis kann nichts ans Handy gesendet werden. Bitte nochmal speichern und erlauben.', 8000);
  await chrome.storage.local.set({ remote: { discord, tgToken, tgChat } });
  status('Gespeichert, sende Test …', 0);
  let r;
  try { r = await chrome.runtime.sendMessage({ type: 'test-remote' }); } catch (e) { r = { ok: false, error: e.message }; }
  status(r && r.ok ? 'Test gesendet. Schau auf dein Handy.' : 'Fehler: ' + ((r && r.error) || 'unbekannt'), 9000);
};
document.getElementById('remoteClear').onclick = async () => {
  await chrome.storage.local.set({ remote: {} });
  rDiscord.value = rTgToken.value = rTgChat.value = '';
  status('Handy-Meldungen entfernt.');
};

// ---------- Sichern & Wiederherstellen ----------
const importFile = document.getElementById('importFile');
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
document.getElementById('exportBtn').onclick = async () => {
  const s = await chrome.storage.sync.get(['watched', 'intervalMinutes', 'soundMode', 'soundTone', 'sound', 'quiet']);
  const { prefs = {} } = await chrome.storage.local.get('prefs');
  const saved = (await LyraSaved.all()).map(({ id, name, url, text }) => ({ id, name, url, text })); // ohne Bilder, die machen die Datei groß
  const watched = {};
  Object.keys(s.watched || {}).forEach((n) => {
    const e = s.watched[n] || {};
    watched[n] = { ...prefs[n] };
    if (e.fav) watched[n].fav = true;
    if (e.muted) watched[n].muted = true;
  });
  const data = {
    app: 'lyras-tiktok-notifier', format: 1, exportedAt: new Date().toISOString(), watched, saved,
    settings: {
      intervalMinutes: s.intervalMinutes || 30,
      soundMode: s.soundMode || (s.sound === false ? 'system' : 'lyra'),
      soundTone: SOUND_TONES.includes(s.soundTone) ? s.soundTone : 'lyre',
      quiet: s.quiet || { on: false, from: '23:00', to: '07:00' }
    }
  };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = 'lyras-tiktok-notifier.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  status('Sicherung exportiert (Ordner "Downloads").', 6000);
};
document.getElementById('importBtn').onclick = () => importFile.click();
importFile.onchange = async () => {
  const f = importFile.files && importFile.files[0];
  if (!f) return;
  try {
    if (f.size > 512 * 1024) throw new Error('Die Datei ist zu groß.');
    const data = JSON.parse(await f.text());
    if (!data || data.app !== 'lyras-tiktok-notifier' || !data.watched || typeof data.watched !== 'object') {
      throw new Error('Das ist keine Sicherung dieser Erweiterung.');
    }
    const { watched = {} } = await chrome.storage.sync.get('watched');
    let added = 0;
    const { prefs = {} } = await chrome.storage.local.get('prefs');
    Object.keys(data.watched).slice(0, 100).forEach((raw) => {
      const name = String(raw).replace(/^@/, '');
      if (!/^[A-Za-z0-9_.]{1,40}$/.test(name)) return;
      const e = data.watched[raw] || {};
      if (!watched[name]) { watched[name] = { lastId: null, addedAt: Date.now() }; added++; }
      if (e.fav) watched[name].fav = true;
      if (e.muted) watched[name].muted = true;
      const p = {};
      if (e.save === true) p.save = true;
      if (SOUND_TONES.includes(e.tone)) p.tone = e.tone;
      if (typeof e.words === 'string' && e.words.trim()) p.words = e.words.trim().slice(0, 200);
      if (Object.keys(p).length) prefs[name] = p;
    });
    await chrome.storage.local.set({ prefs });
    const have = await LyraSaved.all();
    const more = (Array.isArray(data.saved) ? data.saved : []).filter((v) => v && /^\d{15,22}$/.test(v.id) && /^https:\/\/www\.tiktok\.com\/@[^\/?#]+\/(?:video|photo)\/\d+$/.test(v.url) && !have.some((h) => h.id === v.id))
      .map((v) => ({ id: v.id, name: String(v.name || '').slice(0, 40), url: v.url, text: String(v.text || '').slice(0, 500), cover: '', ts: Date.now() }));
    if (more.length) await chrome.storage.local.set({ saved: have.concat(more).slice(0, 120) });
    const set = { watched };
    const st = data.settings || {};
    if (Number.isFinite(st.intervalMinutes)) set.intervalMinutes = Math.max(30, Math.min(1440, Math.round(st.intervalMinutes)));
    if (['lyra', 'system', 'off'].includes(st.soundMode)) { set.soundMode = st.soundMode; set.sound = st.soundMode === 'lyra'; }
    if (SOUND_TONES.includes(st.soundTone)) set.soundTone = st.soundTone;
    if (st.quiet && typeof st.quiet === 'object') {
      set.quiet = { on: !!st.quiet.on, from: TIME_RE.test(st.quiet.from) ? st.quiet.from : '23:00', to: TIME_RE.test(st.quiet.to) ? st.quiet.to : '07:00' };
    }
    await chrome.storage.sync.set(set);
    if (set.intervalMinutes) chrome.runtime.sendMessage({ type: 'reschedule' });
    await initQuiet();
    render();
    status(added + ' neue(s) Profil(e) übernommen. Drück "Jetzt prüfen", um den Startpunkt zu setzen.', 9000);
  } catch (e) {
    status('Import fehlgeschlagen: ' + e.message, 8000);
  }
  importFile.value = '';
};

// ---------- Protokoll ----------
const dLog = document.getElementById('dLog');
const logBox = document.getElementById('logBox');
async function renderLog() {
  const { errorLog = [] } = await chrome.storage.local.get('errorLog');
  logBox.innerHTML = '';
  if (!errorLog.length) {
    const d = document.createElement('div');
    d.textContent = 'Keine Fehler aufgezeichnet.';
    logBox.appendChild(d);
    return;
  }
  errorLog.forEach((e) => {
    const d = document.createElement('div');
    const b = document.createElement('b');
    b.textContent = new Date(e.ts).toLocaleString(LyraI18n.locale(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + (e.name ? ' · @' + e.name : '');
    d.append(b, document.createElement('br'), e.msg);
    logBox.appendChild(d);
  });
}
dLog.addEventListener('toggle', () => { if (dLog.open) renderLog(); });
document.getElementById('logClear').onclick = async () => {
  await chrome.storage.local.set({ errorLog: [] });
  renderLog();
  status('Protokoll geleert.');
};

// ---------- Sprache ----------
const langSel = document.getElementById('langSel');
langSel.value = LyraI18n.lang();
langSel.onchange = () => LyraI18n.set(langSel.value).then(() => location.reload());

initQuiet();
initRemote();

// Zähler-Abzeichen löschen, sobald das Popup geöffnet wird
chrome.action.setBadgeText({ text: '' });
chrome.storage.local.set({ unseen: 0 });

document.getElementById('openPanel').onclick = async () => {
  try {
    const win = await chrome.windows.getCurrent();
    await chrome.sidePanel.open({ windowId: win.id });
    window.close();
  } catch (e) {
    status('Seitenpanel nicht möglich: ' + e.message + ' – nutze "Eigenes Fenster".', 8000);
  }
};
document.getElementById('openWindow').onclick = () => {
  chrome.windows.create({
    url: chrome.runtime.getURL('screen.html?name=' + encodeURIComponent(pick.value || '')),
    type: 'popup', width: 440, height: 820
  });
  window.close();
};

render();


// ---------- Design (Akzentfarbe, Hintergrund) ----------
(async function initDesign() {
  const T = window.LyraTheme;
  if (!T) return;
  const PRESETS = [['Pink', '#ff2d55'], ['Violett', '#a855f7'], ['Blau', '#3b82f6'], ['Türkis', '#14b8a6'], ['Grün', '#22c55e'], ['Orange', '#f97316']];
  const swatches = document.getElementById('swatches');
  const accentPick = document.getElementById('accentPick');
  const bgMode = document.getElementById('bgMode');
  const bg1 = document.getElementById('bg1');
  const bg2 = document.getElementById('bg2');
  const bgRow1 = document.getElementById('bgRow1');
  const bgRow2 = document.getElementById('bgRow2');
  const bgLabel1 = document.getElementById('bgLabel1');
  const bgImageRow = document.getElementById('bgImageRow');
  const bgFile = document.getElementById('bgFile');
  const dim = document.getElementById('dim');
  const modeSel = document.getElementById('modeSel');
  let theme = await T.load();

  PRESETS.forEach(([name, hex]) => {
    const b = document.createElement('button');
    b.className = 'swatch'; b.title = name; b.dataset.hex = hex; b.style.background = hex;
    b.onclick = () => update({ accent: hex });
    swatches.appendChild(b);
  });

  function sync() {
    swatches.querySelectorAll('.swatch').forEach((b) => b.classList.toggle('on', b.dataset.hex === theme.accent.toLowerCase()));
    if (accentPick.value !== theme.accent) accentPick.value = theme.accent;
    if (bgMode.value !== theme.bgMode) bgMode.value = theme.bgMode;
    if (modeSel.value !== theme.mode) modeSel.value = theme.mode;
    if (bg1.value !== theme.bg1) bg1.value = theme.bg1;
    if (bg2.value !== theme.bg2) bg2.value = theme.bg2;
    bgRow1.hidden = !(theme.bgMode === 'color' || theme.bgMode === 'gradient');
    bgRow2.hidden = theme.bgMode !== 'gradient';
    bgLabel1.textContent = theme.bgMode === 'gradient' ? 'Erste Farbe' : 'Farbe';
    bgImageRow.hidden = theme.bgMode !== 'image';
    dim.value = Math.round(theme.dim * 100);
  }
  function update(patch) {
    theme = Object.assign({}, theme, patch);
    T.apply(theme);
    T.save(theme);
    sync();
  }

  accentPick.oninput = () => update({ accent: accentPick.value });
  bgMode.onchange = () => update({ bgMode: bgMode.value });
  modeSel.onchange = () => update({ mode: modeSel.value });
  bg1.oninput = () => update({ bg1: bg1.value });
  bg2.oninput = () => update({ bg2: bg2.value });
  dim.oninput = () => update({ dim: dim.value / 100 });
  document.getElementById('bgFileBtn').onclick = () => bgFile.click();
  bgFile.onchange = async () => {
    const f = bgFile.files && bgFile.files[0];
    if (!f) return;
    try {
      const url = await T.fileToDataUrl(f);
      update({ bgImage: url, bgMode: 'image' });
      status('Hintergrundbild gesetzt.');
    } catch (e) {
      status('Bild konnte nicht geladen werden: ' + e.message, 6000);
    }
    bgFile.value = '';
  };
  document.getElementById('themeReset').onclick = () => { update(Object.assign({}, T.DEFAULT)); status('Standard-Design wiederhergestellt.'); };
  sync();
})();
