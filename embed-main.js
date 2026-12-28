// Läuft im Einbett-Frame von TikTok (Seiten-Kontext). Aktiv NUR, wenn der Frame in einer Erweiterungsseite steckt
// (also in unserem Mini-Bildschirm) - Einbettungen auf normalen Webseiten bleiben unberührt.
(function () {
  try {
    const anc = location.ancestorOrigins;
    let inExt = false;
    for (let i = 0; anc && i < anc.length; i++) if (anc[i].indexOf('chrome-extension://') === 0) inExt = true;
    if (!inExt) return;
  } catch (e) { return; }

  const VID = /\/(?:video|photo)\/(\d{15,22})/;
  const send = (url) => window.postMessage({ lyraPlay: String(url) }, '*');

  // Öffnet TikTok ein neues Fenster für ein Video, spielen wir es stattdessen im Mini-Bildschirm ab
  const origOpen = window.open;
  window.open = function (url) {
    if (url && VID.test(String(url))) { send(url); return null; }
    return origOpen.apply(this, arguments);
  };

  // Klick auf einen Video-Link
  const onClick = (e) => {
    const a = e.target && e.target.closest && e.target.closest('a[href]');
    if (a && VID.test(a.href)) {
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      send(a.href);
    }
  };
  document.addEventListener('click', onClick, true);
  document.addEventListener('auxclick', onClick, true);
})();
