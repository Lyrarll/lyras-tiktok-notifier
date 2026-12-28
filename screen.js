
// Eigene Tabs markieren, damit der Fallback im Hintergrund sie nicht für Klicks aus dem Einbett-Frame hält
function openTab(url) {
  chrome.storage.session.set({ ownOpen: Date.now() }).catch(() => {}).finally(() => chrome.tabs.create({ url }));
}

const who = document.getElementById('who');
const modeTabs = document.getElementById('modeTabs');
const btnVideos = document.getElementById('modeVideos');
const btnProfile = document.getElementById('modeProfile');
const btnFresh = document.getElementById('modeFresh');
const paneFresh = document.getElementById('paneFresh');
const freshCount = document.getElementById('freshCount');
const paneVideos = document.getElementById('paneVideos');
const paneProfile = document.getElementById('paneProfile');
const profileFrame = document.getElementById('profileFrame');
const vStatus = document.getElementById('vStatus');
const vGrid = document.getElementById('vGrid');
const params = new URLSearchParams(location.search);

let mode = 'videos';
const cache = {};

// ---------- Player ----------
const player = LyraPlayer.create(document.getElementById('player'), { openTab, onClose: () => { if (mode === 'fresh') feed.render(); } });
const feed = createFeed(paneFresh, player, (n) => { freshCount.hidden = !n; freshCount.textContent = n; });

// ---------- Videos ----------
function placeholder() {
  const ph = document.createElement('div');
  ph.className = 'ph';
  ph.textContent = '♪';
  return ph;
}

async function renderVideos(res) {
  const { rateLimitUntil = 0 } = await chrome.storage.local.get('rateLimitUntil');
  const limited = rateLimitUntil > Date.now();
  vGrid.innerHTML = '';
  const items = (res && res.items) || [];
  vStatus.textContent = items.length ? ((res && res.info) ? 'Hinweis: ' + res.info : '') : ((res && res.note) || 'Keine Videos gefunden.');
  if (!items.length) {
    const b = document.createElement('button');
    b.className = 'btn primary mini';
    b.style.marginLeft = '8px';
    b.textContent = limited ? 'Profil auf TikTok öffnen' : 'Profil-Einbettung öffnen';
    b.onclick = () => (limited ? openTab('https://www.tiktok.com/@' + encodeURIComponent(who.value)) : setMode('profile'));
    vStatus.appendChild(b);
  }
  items.forEach((it, i) => {
    const card = document.createElement('div');
    card.className = 'card';
    card.style.animationDelay = i * 45 + 'ms';

    const thumb = document.createElement('div');
    thumb.className = 'thumb';
    thumb.style.cursor = 'pointer';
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
    const act = () => player.play(items, i);
    thumb.onclick = act;

    const body = document.createElement('div');
    body.className = 'body';
    const p = document.createElement('p');
    p.textContent = it.desc || '(ohne Beschreibung)';
    const btn = document.createElement('button');
    btn.className = 'btn primary mini';
    btn.textContent = '▶ Abspielen';
    btn.onclick = act;
    body.append(p, btn);

    card.append(thumb, body);
    vGrid.appendChild(card);
  });
}

async function loadVideos(name, force) {
  if (!force && cache[name]) return renderVideos(cache[name]);
  vGrid.innerHTML = '';
  vStatus.textContent = '';
  const spin = document.createElement('span');
  spin.className = 'spin';
  vStatus.append(spin, 'Lade Videos von @' + name + ' … (bis zu 20 Sekunden)');
  let res;
  try {
    res = await chrome.runtime.sendMessage({ type: 'get-videos', username: name, force: !!force, cacheOnly: !force });
  } catch (e) {
    res = { items: [], note: 'Fehler: ' + e.message };
  }
  if (who.value !== name) return; // zwischenzeitlich andere Person gewählt
  if (res && res.items && res.items.length) cache[name] = res;
  renderVideos(res);
}

// ---------- Profil-Einbettung ----------
async function loadProfile(name) {
  // Profil-Einbettung nicht laden, solange TikTok begrenzt (jeder Aufruf kann die Sperre verlängern)
  const { rateLimitUntil = 0 } = await chrome.storage.local.get('rateLimitUntil');
  if (rateLimitUntil > Date.now()) { setMode('videos'); return; }
  profileFrame.src = 'https://www.tiktok.com/embed/@' + encodeURIComponent(name);
}

// ---------- Steuerung ----------
function refresh(force) {
  const name = who.value;
  player.close();
  if (mode === 'fresh') { feed.render(); return; }
  if (!name) {
    vGrid.innerHTML = '';
    vStatus.textContent = 'Noch niemand beobachtet. Trag im Popup zuerst eine Person ein.';
    return;
  }
  chrome.storage.local.set({ screenName: name });
  if (mode === 'videos') loadVideos(name, force);
  else loadProfile(name);
}

function setMode(m) {
  mode = m;
  modeTabs.dataset.on = { videos: 'watch', fresh: 'screen', profile: 'design' }[m];
  btnVideos.classList.toggle('on', m === 'videos');
  btnFresh.classList.toggle('on', m === 'fresh');
  btnProfile.classList.toggle('on', m === 'profile');
  paneVideos.hidden = m !== 'videos';
  paneFresh.hidden = m !== 'fresh';
  paneProfile.hidden = m !== 'profile';
  chrome.storage.local.set({ screenMode: m });
  refresh();
}
btnVideos.onclick = () => setMode('videos');
btnFresh.onclick = () => setMode('fresh');
btnProfile.onclick = () => setMode('profile');

async function fillList(keep) {
  const { watched = {} } = await chrome.storage.sync.get('watched');
  const { screenName } = await chrome.storage.local.get('screenName');
  const names = Object.keys(watched);
  who.innerHTML = '';
  names.forEach((n) => {
    const o = document.createElement('option');
    o.value = n;
    o.textContent = '@' + n;
    who.appendChild(o);
  });
  const want = keep || params.get('name') || screenName;
  who.value = names.includes(want) ? want : (names[0] || '');
}

who.onchange = () => (mode === 'fresh' ? setMode('videos') : refresh(false)); // "Neu" gilt für alle, eine Person wählen heißt ihre Videos sehen
document.getElementById('reload').onclick = () => refresh(true);
document.getElementById('openTab').onclick = () => {
  if (who.value) openTab('https://www.tiktok.com/@' + encodeURIComponent(who.value));
};

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync' && changes.watched) {
    const cur = who.value;
    fillList(cur).then(() => { if (who.value !== cur) refresh(false); });
  }
});

// Das Popup reicht sein laufendes Video hierher weiter
async function takeHandoff() {
  // Nur einer greift zu, auch wenn Seitenpanel und eigenes Fenster gleichzeitig offen sind
  const h = await navigator.locks.request('handoff', async () => {
    const { handoff } = await chrome.storage.session.get('handoff');
    if (handoff) await chrome.storage.session.remove('handoff');
    return handoff;
  });
  if (!h || Date.now() - h.ts > 15000) return;
  player.play(h.list, h.index, h.auto, h.at);
}
chrome.storage.session.onChanged.addListener((ch) => { if (ch.handoff && ch.handoff.newValue) takeHandoff(); });

(async function init() {
  const { screenMode } = await chrome.storage.local.get('screenMode');
  await fillList();
  setMode(['profile', 'fresh'].includes(screenMode) ? screenMode : 'videos');
  takeHandoff();
})();


// Video-Klick aus dem eingebetteten Profil (Inhaltsskript) -> im Mini-Bildschirm abspielen
chrome.runtime.onMessage.addListener((msg) => {
  if (msg && msg.type === 'play-video' && msg.id) {
    player.play([{ id: msg.id, url: msg.url || ('https://www.tiktok.com/@' + who.value + '/video/' + msg.id) }], 0);
  }
});

// Lebenszeichen: Solange die Profil-Einbettung zu sehen ist, fängt der Hintergrund neue Video-Tabs ab (Fallback).
// Läuft der Player, bleiben seine Links zu TikTok normale Tabs.
async function beat() {
  if (mode !== 'profile' || player.isOpen()) {
    chrome.storage.session.set({ miniAlive: 0 }).catch(() => {});
    return;
  }
  let tabId = null;
  try { const t = await chrome.tabs.getCurrent(); tabId = t ? t.id : null; } catch (e) {}
  chrome.storage.session.set({ miniAlive: Date.now(), miniTabId: tabId }).catch(() => {});
}
beat();
setInterval(beat, 1500);
