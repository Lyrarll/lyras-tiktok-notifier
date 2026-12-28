// Leitet die Meldung aus dem Einbett-Frame an den Mini-Bildschirm weiter (nur wenn der Frame zu DIESER Erweiterung gehört).
(function () {
  const mine = 'chrome-extension://' + chrome.runtime.id;
  let ok = false;
  try {
    const a = location.ancestorOrigins;
    for (let i = 0; a && i < a.length; i++) if (a[i] === mine) ok = true;
  } catch (e) {}
  if (!ok) return;

  window.addEventListener('message', (e) => {
    if (e.source !== window || !e.data || !e.data.lyraPlay) return;
    const url = String(e.data.lyraPlay);
    const m = url.match(/\/(?:video|photo)\/(\d{15,22})/);
    if (m) chrome.runtime.sendMessage({ type: 'play-video', id: m[1], url: url.split('?')[0] });
  });
})();
