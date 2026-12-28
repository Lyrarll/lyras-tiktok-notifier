// Design-Anpassung (Akzentfarbe + Hintergrund). Wird im Popup und im Seitenpanel geladen.
(function () {
  const DEFAULT = { accent: '#ff2d55', bgMode: 'default', bg1: '#14080f', bg2: '#3a1040', bgImage: '', dim: 0.55, mode: 'dark' };
  const HEX = /^#[0-9a-f]{6}$/i;

  const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgb2hex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  let current = Object.assign({}, DEFAULT);

  function apply(raw) {
    const t = Object.assign({}, DEFAULT, raw || {});
    if (!HEX.test(t.accent)) t.accent = DEFAULT.accent;
    if (!HEX.test(t.bg1)) t.bg1 = DEFAULT.bg1;
    if (!HEX.test(t.bg2)) t.bg2 = DEFAULT.bg2;
    t.dim = Math.max(0, Math.min(0.85, Number(t.dim)));
    if (isNaN(t.dim)) t.dim = DEFAULT.dim;
    if (['dark', 'light', 'auto'].indexOf(t.mode) < 0) t.mode = DEFAULT.mode;
    current = t;

    // Hell/Dunkel: Beim Standard-Hintergrund gilt die Auswahl. Bei eigener Farbe richtet sich die Schrift
    // nach der Helligkeit der Farbe, bei einem Bild bleibt sie hell (das Bild wird abgedunkelt).
    const lum = (h) => { const c = hex2rgb(h); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; };
    let eff;
    if (t.bgMode === 'color') eff = lum(t.bg1) > 0.6 ? 'light' : 'dark';
    else if (t.bgMode === 'gradient') eff = (lum(t.bg1) + lum(t.bg2)) / 2 > 0.6 ? 'light' : 'dark';
    else if (t.bgMode === 'image' && t.bgImage) eff = 'dark';
    else if (t.mode === 'auto') eff = (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) ? 'light' : 'dark';
    else eff = t.mode;
    document.documentElement.dataset.mode = eff;

    const a = hex2rgb(t.accent), W = [255, 255, 255], K = [0, 0, 0];
    const r = document.documentElement.style;
    r.setProperty('--pink', t.accent);
    r.setProperty('--pink2', rgb2hex(mix(a, W, 0.35)));
    r.setProperty('--pink-hi', rgb2hex(mix(a, W, 0.16)));
    r.setProperty('--pink-lo', rgb2hex(mix(a, K, 0.2)));
    r.setProperty('--pink-soft', rgb2hex(mix(a, W, 0.62)));
    r.setProperty('--acc-rgb', a.join(', '));

    const glow = 'radial-gradient(120% 70% at 50% -12%, rgba(var(--acc-rgb), .22), transparent 62%)';
    let bg = '';
    if (t.bgMode === 'color') bg = glow + ', ' + t.bg1;
    else if (t.bgMode === 'gradient') bg = glow + ', linear-gradient(160deg, ' + t.bg1 + ', ' + t.bg2 + ')';
    else if (t.bgMode === 'image' && t.bgImage) {
      const d = 'rgba(10, 11, 16, ' + t.dim + ')';
      bg = 'linear-gradient(' + d + ', ' + d + '), url("' + t.bgImage + '") center / cover no-repeat';
    }
    if (bg) r.setProperty('--page-bg', bg); else r.removeProperty('--page-bg');

    // Logo (SVG-Attribute lassen sich nicht per Variable steuern)
    document.querySelectorAll('svg circle').forEach((c) => {
      if (c.getAttribute('stroke') === '#ff2d55') c.setAttribute('data-acc', '1');
      if (c.getAttribute('data-acc')) c.setAttribute('stroke', t.accent);
    });
    document.querySelectorAll('svg stop').forEach((s) => {
      if (s.getAttribute('stop-color') === '#4a1426') s.setAttribute('data-tint', '1');
      if (s.getAttribute('data-tint')) s.setAttribute('stop-color', rgb2hex(mix(a, K, 0.71)));
    });
  }

  function cache(t) { try { localStorage.setItem('lyraTheme', JSON.stringify(t)); } catch (e) {} }

  let timer, lastSaved = '';
  function save(t) {
    cache(t);
    clearTimeout(timer);
    timer = setTimeout(() => {
      lastSaved = JSON.stringify(t);
      chrome.storage.local.set({ theme: t }).catch(() => {});
    }, 200);
  }

  async function load() {
    const { theme } = await chrome.storage.local.get('theme');
    return Object.assign({}, DEFAULT, theme || {});
  }

  // Bild verkleinern, damit es im Speicher der Erweiterung nicht zu groß wird
  function fileToDataUrl(file, max, q) {
    max = max || 1000; q = q || 0.72;
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onerror = () => rej(new Error('Datei nicht lesbar'));
      fr.onload = () => {
        const img = new Image();
        img.onerror = () => rej(new Error('Kein gültiges Bild'));
        img.onload = () => {
          const s = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.width * s));
          c.height = Math.max(1, Math.round(img.height * s));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          res(c.toDataURL('image/jpeg', q));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  window.LyraTheme = { DEFAULT, apply, save, load, fileToDataUrl };

  // 1) sofort aus dem lokalen Zwischenspeicher (kein Aufblitzen der Standardfarben)
  try { const c = localStorage.getItem('lyraTheme'); if (c) apply(JSON.parse(c)); } catch (e) {}
  // 2) Logo, sobald die Seite da ist
  document.addEventListener('DOMContentLoaded', () => apply(current));
  // 3) maßgebliche Werte aus dem Erweiterungsspeicher
  chrome.storage.local.get('theme').then(({ theme }) => { if (theme) { apply(theme); cache(theme); } }).catch(() => {});
  // 3b) "Automatisch" folgt der Windows-Einstellung
  try { window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => apply(current)); } catch (e) {}
  // 4) Änderungen aus einem anderen Fenster (Popup <-> Seitenpanel) übernehmen
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area !== 'local' || !ch.theme) return;
    const nv = ch.theme.newValue;
    if (JSON.stringify(nv) === lastSaved) return;
    apply(nv); cache(nv);
  });
})();
