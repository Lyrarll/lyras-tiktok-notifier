// "Neu" und "Merkliste": gleiche Ansicht im Popup und im Mini-Bildschirm

// In TikTok-Video-IDs steckt die Erstellzeit (obere Bits = Sekunden seit 1970)
function idTime(id) {
  try {
    const t = Number(BigInt(id) >> 32n) * 1000;
    return t > 1.4e12 && t < Date.now() + 86400000 ? t : 0;
  } catch (e) { return 0; }
}
function fmtAgo(ts) {
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return 'gerade eben';
  if (m < 60) return 'vor ' + m + ' Min.';
  const h = Math.floor(m / 60);
  if (h < 24) return 'vor ' + h + ' Std.';
  return 'vor ' + Math.floor(h / 24) + ' Tg.';
}
function fmtPostDate(t) {
  if (Date.now() - t < 7 * 86400000) return fmtAgo(t);
  return new Date(t).toLocaleDateString(LyraI18n.locale(), { day: '2-digit', month: '2-digit', year: '2-digit' });
}

// ---------- Merkliste ----------
const LyraSaved = (() => {
  const MAX = 120;
  // TikToks Bild-Adressen laufen nach kurzer Zeit ab, deshalb wird ein kleines Bild mitgespeichert
  async function smallCover(url) {
    if (!url || url.startsWith('data:')) return url || '';
    try {
      const bmp = await createImageBitmap(await (await fetch(url, { credentials: 'omit' })).blob());
      const c = document.createElement('canvas');
      c.width = 180; c.height = 320;
      const k = Math.max(c.width / bmp.width, c.height / bmp.height);
      c.getContext('2d').drawImage(bmp, (c.width - bmp.width * k) / 2, (c.height - bmp.height * k) / 2, bmp.width * k, bmp.height * k);
      return c.toDataURL('image/jpeg', 0.75);
    } catch (e) { return ''; }
  }
  const all = async () => (await chrome.storage.local.get('saved')).saved || [];
  return {
    all,
    has: async (id) => (await all()).some((v) => v.id === id),
    // Liefert true, wenn das Video danach gemerkt ist
    async toggle(it) {
      let list = await all();
      if (list.some((v) => v.id === it.id)) {
        await chrome.storage.local.set({ saved: list.filter((v) => v.id !== it.id) });
        return false;
      }
      const name = it.name || (/\/@([^\/?#]+)/.exec(it.url || '') || [])[1] || '';
      let cover = it.cover;
      if (!cover) cover = (((await chrome.storage.local.get('videoCache')).videoCache || {})[it.id] || {}).cover;
      cover = await smallCover(cover);
      list = (await all()).filter((v) => v.id !== it.id); // in der Zwischenzeit kann sich die Liste geändert haben
      list.unshift({ id: it.id, name, url: it.url, text: (it.text != null ? it.text : it.desc) || '', cover, ts: Date.now() });
      await chrome.storage.local.set({ saved: list.slice(0, MAX) });
      return true;
    }
  };
})();

// ---------- Alles Neue von allen Personen ----------
// Ältestes zuerst, damit Mehrteiler in der richtigen Reihenfolge laufen. Was abgespielt wurde, hakt der Player ab.
async function loadFresh() {
  const { watched = {} } = await chrome.storage.sync.get('watched');
  const { unseenIds = {}, videoCache = {}, profileCache = {} } = await chrome.storage.local.get(['unseenIds', 'videoCache', 'profileCache']);
  const items = [];
  Object.keys(unseenIds).filter((n) => watched[n]).forEach((name) => {
    const known = (profileCache[name] && profileCache[name].items) || [];
    unseenIds[name].forEach((id) => {
      const it = known.find((v) => v.id === id) || {}, c = videoCache[id] || {};
      items.push({ id, name, url: it.url || 'https://www.tiktok.com/@' + name + '/video/' + id, cover: it.cover || c.cover || '', text: it.desc || c.desc || '' });
    });
  });
  return items.sort((a, b) => idTime(a.id) - idTime(b.id));
}

// onCount(n): Anzahl neuer Videos, für die Zahl am Reiter
function createFeed(root, player, onCount) {
  const seg = document.createElement('div');
  seg.className = 'tabs';
  seg.dataset.on = 'watch';
  const tab = (text, id) => { const b = document.createElement('button'); b.textContent = text; b.id = id; seg.appendChild(b); return b; };
  const tNew = tab('Neu', 'segFresh'), tSaved = tab('Merkliste', 'segSaved');
  const row = document.createElement('div');
  row.className = 'btn-row';
  const playAll = document.createElement('button');
  playAll.className = 'btn primary';
  playAll.id = 'playFresh';
  row.appendChild(playAll);
  const grid = document.createElement('div');
  grid.className = 'grid';
  grid.id = 'freshGrid';
  root.append(seg, row, grid);

  let saved = false, items = [], run = 0;
  // Spielt ab Video i der Reihe nach bis zum Ende durch
  function start(i) {
    const n = items.length;
    player.play(items.map((it, k) => ({ ...it, desc: (n > 1 ? (k + 1) + ' von ' + n + ' · ' : '') + '@' + it.name + (it.text ? ': ' + it.text : '') })), i, true);
  }
  playAll.onclick = () => { if (items.length) start(0); };

  function card(it, i) {
    const box = document.createElement('div'); box.className = 'card';
    const thumb = document.createElement('div'); thumb.className = 'thumb'; thumb.style.cursor = 'pointer';
    const ph = document.createElement('div'); ph.className = 'ph'; ph.textContent = '♪';
    if (it.cover) {
      const img = document.createElement('img');
      img.referrerPolicy = 'no-referrer';
      img.alt = '';
      img.onerror = () => img.replaceWith(ph);
      img.src = it.cover;
      thumb.appendChild(img);
    } else thumb.appendChild(ph);
    thumb.onclick = () => start(i);
    if (saved) {
      const x = document.createElement('button');
      x.className = 'iconbtn unsave';
      x.textContent = '✕';
      x.title = 'Aus der Merkliste entfernen';
      x.setAttribute('aria-label', x.title);
      x.onclick = (e) => { e.stopPropagation(); LyraSaved.toggle(it); };
      thumb.appendChild(x);
    }
    const body = document.createElement('div'); body.className = 'body';
    const who = document.createElement('p'); who.style.fontWeight = '700'; who.textContent = '@' + it.name;
    const p = document.createElement('p'); p.textContent = it.text || '(ohne Beschreibung)';
    const d = document.createElement('div'); d.className = 'date'; d.textContent = idTime(it.id) ? fmtPostDate(idTime(it.id)) : '';
    body.append(who, p, d);
    box.append(thumb, body);
    return box;
  }
  async function render() {
    const mine = ++run;
    const fresh = await loadFresh();
    const list = saved ? await LyraSaved.all() : fresh;
    if (mine !== run || player.isOpen()) return; // die laufende Folge bleibt, wie sie ist
    onCount(fresh.length);
    items = list;
    seg.dataset.on = saved ? 'screen' : 'watch';
    tNew.classList.toggle('on', !saved);
    tSaved.classList.toggle('on', saved);
    playAll.disabled = !items.length;
    playAll.textContent = items.length > 1 ? 'Alle ' + items.length + ' abspielen' : 'Abspielen';
    grid.innerHTML = '';
    if (!items.length) {
      const e = document.createElement('div');
      e.className = 'empty';
      e.style.gridColumn = '1 / -1';
      e.textContent = saved ? 'Noch nichts gemerkt. Drück im Player auf das Herz.' : 'Nichts Neues. Sobald jemand postet, landet das Video hier.';
      grid.appendChild(e);
    }
    items.forEach((it, i) => grid.appendChild(card(it, i)));
  }
  tNew.onclick = () => { saved = false; render(); };
  tSaved.onclick = () => { saved = true; render(); };
  chrome.storage.onChanged.addListener((ch) => { if (ch.unseenIds || ch.watched || ch.saved) render(); });
  render();
  return { render };
}
