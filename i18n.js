// Englische Oberfläche. Der Code ist deutsch geschrieben; hier steht zu jedem Text die Übersetzung.
// Auf den Seiten übersetzt ein Beobachter alles, was angezeigt wird. Der Hintergrund ruft LyraI18n.t() selbst auf.
(function () {
  const EN = {
    // Kopf und Reiter
    'Neue Posts · sofort gemeldet': 'New posts · straight to you', 'Beobachten': 'Watching', 'Neu': 'New', 'Bildschirm': 'Screen', 'Einstellungen': 'Settings',
    'Lyras Mini-Bildschirm': 'Lyras mini screen', 'Merkliste': 'Saved', 'Profil': 'Profile', 'Hinweis': 'Note',
    // Beobachten
    'TikTok-Benutzername oder Profil-Link': 'TikTok username or profile link', 'z. B. khaby.lame': 'e.g. khaby.lame', 'Hinzufügen': 'Add',
    'Profile filtern …': 'Filter profiles …', 'Jetzt prüfen': 'Check now', 'Prüfe …': 'Checking …', 'Alles gesehen': 'Mark all seen', 'Alle neuen Posts als gesehen markieren': 'Mark all new posts as seen',
    'Kein Profil passt zum Filter.': 'No profile matches the filter.', 'Noch niemand beobachtet. Trag oben einen Benutzernamen ein.': 'Nobody on the list yet. Enter a username above.',
    'Favorit entfernen': 'Remove favorite', 'Als Favorit oben anheften': 'Pin to the top as favorite', 'Meldungen wieder einschalten': 'Turn notifications back on',
    'Meldungen für dieses Profil ausschalten': 'Turn off notifications for this profile', 'Entfernen': 'Remove', 'Optionen: Speichern, Klang, Stichwörter': 'Options: saving, sound, keywords',
    'Neue Posts automatisch speichern': 'Save new posts automatically', 'Eigener Klang': 'Own sound', 'Klang wie eingestellt': 'Default sound', 'Nur melden bei: Teil 2, Giveaway …': 'Only notify for: part 2, giveaway …',
    'Neue Posts landen ab jetzt im Download-Ordner.': 'New posts will now land in your downloads folder.', 'Automatisches Speichern aus.': 'Automatic saving is off.',
    'Gemeldet wird nur, wenn eins der Wörter im Text steht.': 'You only get notified if the text contains one of these words.', 'Es wird wieder jeder Post gemeldet.': 'You get notified about every post again.',
    'Alles als gesehen markiert.': 'Everything marked as seen.', 'Bitte einen Benutzernamen eingeben.': 'Please enter a username.', 'Das ist kein gültiger Benutzername oder Profil-Link.': 'That is not a valid username or profile link.',
    'Wird schon beobachtet.': 'Already on your list.', 'Prüfung läuft (bis zu ~30 s pro Profil) …': 'Checking (up to ~30 s per profile) …', 'Prüfung abgebrochen. Details stehen im Protokoll.': 'Check failed. See the log for details.',
    'TikTok begrenzt gerade die Anfragen. Die Prüfung wird später nachgeholt.': 'TikTok is limiting requests right now. The check will run later.', 'Fertig, keine neuen Posts.': 'Done, no new posts.',
    'gerade eben': 'just now', 'Neuer Post erkannt!': 'New post found!', 'Kein neuer Post': 'No new post', 'Startpunkt gesetzt – ab jetzt wird bei neuen Posts benachrichtigt': 'Starting point set – you get notified about new posts from now on',
    // Neu und Merkliste
    'Abspielen': 'Play', '▶ Abspielen': '▶ Play', '(ohne Beschreibung)': '(no description)', 'Nichts Neues. Sobald jemand postet, landet das Video hier.': 'Nothing new. When someone posts, the video shows up here.',
    'Noch nichts gemerkt. Drück im Player auf das Herz.': 'Nothing saved yet. Press the heart in the player.', 'Aus der Merkliste entfernen': 'Remove from saved',
    // Bildschirm
    'Neu laden': 'Reload', 'Mini-Bildschirm': 'Mini screen', 'Eigenes Fenster': 'Own window', 'Videos durchsuchen …': 'Search videos …', 'Zeitraum': 'Time range', 'Alle': 'All', '24 Std.': '24 hours', '7 Tage': '7 days', 'NEU': 'NEW',
    'Keine Videos passen zum Filter.': 'No videos match the filter.', 'Keine Videos gefunden.': 'No videos found.', 'Noch niemand wird beobachtet. Trag zuerst jemanden unter "Beobachten" ein.': 'Nobody on the list yet. Add someone under "Watching" first.',
    'Noch niemand beobachtet. Trag im Popup zuerst eine Person ein.': 'Nobody on the list yet. Add a person in the popup first.', 'Profil im normalen Tab öffnen': 'Open profile in a normal tab', 'Profil auf TikTok öffnen': 'Open profile on TikTok', 'Profil-Einbettung öffnen': 'Open embedded profile',
    'Tippe ein Video an, um es hier abzuspielen. Klappt etwas nicht: ↗ öffnet das Profil im normalen Tab.': 'Click a video to play it here. If something does not work: ↗ opens the profile in a normal tab.',
    // Einstellungen
    'Benachrichtigung': 'Notification', 'Prüfintervall (Minuten)': 'Check interval (minutes)', 'Speichern': 'Save', 'Ton bei neuen Posts': 'Sound for new posts', 'Lyra-Klang': 'Lyra sound', 'Glocke': 'Bell', 'Pling': 'Pling', 'Harfe': 'Harp', 'Sanft': 'Soft', 'Windows-Ton': 'Windows sound', 'Stumm': 'Silent',
    'Ruhezeit': 'Quiet hours', 'von': 'from', 'bis': 'to', 'In der Ruhezeit werden neue Posts gesammelt und danach als eine Meldung gesendet.': 'During quiet hours new posts are collected and sent as one notification afterwards.',
    'Meldung aufs Handy': 'Notify my phone', 'Discord-Webhook-URL': 'Discord webhook URL', 'Telegram-Bot-Token': 'Telegram bot token', 'Telegram-Chat-ID': 'Telegram chat ID', 'z. B. 123456789': 'e.g. 123456789', 'Speichern & testen': 'Save & test',
    'Die Zugangsdaten bleiben nur in diesem Browser und sind nicht im Export enthalten. Discord oder Telegram allein reicht.': 'These details stay in this browser only and are not part of the export. Discord or Telegram alone is enough.',
    'Design': 'Design', 'Darstellung': 'Appearance', 'Dunkel': 'Dark', 'Hell': 'Light', 'Automatisch (wie Windows)': 'Automatic (like Windows)', 'Akzentfarbe': 'Accent color', 'Eigene Farbe': 'Custom color', 'Hintergrund': 'Background', 'Standard': 'Default', 'Einfarbig': 'Solid color', 'Farbverlauf': 'Gradient', 'Eigenes Bild': 'Own image',
    'Farbe': 'Color', 'Erste Farbe': 'First color', 'Zweite Farbe': 'Second color', 'Bild wählen …': 'Choose image …', 'Abdunkelung': 'Dimming', 'Das Bild wird verkleinert gespeichert und liegt nur lokal in deinem Browser.': 'The image is stored in a smaller size and stays in your browser only.',
    'Hell/Dunkel gilt für den Standard-Hintergrund. Bei eigener Farbe oder eigenem Bild passt sich die Schrift automatisch an.': 'Light/dark applies to the default background. With your own color or image the text adapts automatically.', 'Zurücksetzen': 'Reset',
    'Rosa': 'Pink', 'Violett': 'Purple', 'Blau': 'Blue', 'Türkis': 'Teal', 'Grün': 'Green',
    'Sichern & Wiederherstellen': 'Backup & restore', 'Exportieren': 'Export', 'Importieren': 'Import', 'Enthält Profile (mit allen Optionen), Merkliste und Einstellungen. Handy-Zugangsdaten und Design sind nicht dabei.': 'Contains profiles (with all options), saved videos and settings. Phone details and design are not included.',
    'Protokoll': 'Log', 'Protokoll leeren': 'Clear log', 'Keine Fehler aufgezeichnet.': 'No errors recorded.', 'Protokoll geleert.': 'Log cleared.',
    'Test gesendet. Nichts zu sehen? Windows-Benachrichtigungen prüfen.': 'Test sent. Nothing to see? Check your Windows notifications.', 'Gespeichert.': 'Saved.', 'Es gilt der Windows-Ton.': 'Using the Windows sound.', 'Meldungen sind stumm.': 'Notifications are silent.', 'Ton gespeichert.': 'Sound saved.', 'Ruhezeiten aus.': 'Quiet hours are off.',
    'Trag Discord oder Telegram ein.': 'Enter Discord or Telegram.', 'Das ist keine gültige Discord-Webhook-URL.': 'That is not a valid Discord webhook URL.', 'Telegram: Token und Chat-ID müssen beide richtig ausgefüllt sein.': 'Telegram: token and chat ID must both be filled in correctly.',
    'Ohne Erlaubnis kann nichts ans Handy gesendet werden. Bitte nochmal speichern und erlauben.': 'Nothing can be sent to your phone without permission. Please save again and allow it.', 'Gespeichert, sende Test …': 'Saved, sending test …', 'Test gesendet. Schau auf dein Handy.': 'Test sent. Check your phone.', 'Handy-Meldungen entfernt.': 'Phone notifications removed.',
    'Sicherung exportiert (Ordner "Downloads").': 'Backup exported ("Downloads" folder).', 'Die Datei ist zu groß.': 'The file is too large.', 'Das ist keine Sicherung dieser Erweiterung.': 'That is not a backup of this extension.', 'Hintergrundbild gesetzt.': 'Background image set.', 'Standard-Design wiederhergestellt.': 'Default design restored.', 'unbekannt': 'unknown',
    'Weder Discord noch Telegram ist eingerichtet.': 'Neither Discord nor Telegram is set up.',
    // Player
    'Zurück': 'Back', 'Zurück zu den Videos': 'Back to the videos', 'TikToks Bedienung: Qualität, Tempo, Untertitel': 'TikTok controls: quality, speed, subtitles', 'In bester Qualität herunterladen': 'Download in best quality', 'Auf TikTok öffnen': 'Open on TikTok',
    'Nochmal versuchen': 'Try again', 'Position im Video': 'Position in the video', 'Ton aus': 'Mute', 'Ton an': 'Unmute', 'Vorheriges Video': 'Previous video', 'Nächstes Video': 'Next video', 'Vollbild': 'Full screen', 'Pause': 'Pause', 'TikTok-Video': 'TikTok video',
    'Merken': 'Save for later', 'Im Mini-Bildschirm weiterschauen': 'Keep watching in the mini screen', 'Schwebendes Fenster': 'Floating window', 'Wiederholen': 'Repeat', 'Tempo': 'Speed',
    'Video wird geladen …': 'Loading video …', 'Video wird geladen … (dafür geht kurz ein Tab auf)': 'Loading video … (a tab opens briefly)', 'Lade die Erweiterung in chrome://extensions neu und versuch es nochmal.': 'Reload the extension in chrome://extensions and try again.',
    'Der Ersteller hat das Laden gesperrt, und TikToks Player ist gerade blockiert. Oben rechts öffnest du das Video auf TikTok.': 'The creator does not allow loading this video, and the TikTok player is blocked right now. Open it on TikTok with the button at the top right.',
    'Bei diesem Video geht das nicht, der Ersteller hat das Laden gesperrt.': 'Not possible for this video, the creator does not allow loading it.', 'In der Merkliste gespeichert.': 'Saved for later.', 'Aus der Merkliste entfernt.': 'Removed from saved.',
    'Fotos können nicht schweben, nur Videos.': 'Photos cannot float, only videos.', 'Drück nochmal, sobald das Video läuft.': 'Press again once the video is playing.', 'Das war alles.': 'That was everything.',
    'Der Player antwortet nicht. Vielleicht begrenzt TikTok gerade die Anfragen. Versuch es später nochmal oder öffne das Video oben rechts auf TikTok.': 'The player is not responding. TikTok may be limiting requests. Try again later or open the video on TikTok at the top right.',
    'Dieses Video kann Chrome nicht abspielen. Oben rechts öffnest du es auf TikTok.': 'Chrome cannot play this video. Open it on TikTok at the top right.',
    'Dieses Video lässt sich hier nicht abspielen (gelöscht, privat oder Einbetten gesperrt). Oben rechts öffnest du es auf TikTok.': 'This video cannot be played here (deleted, private or embedding disabled). Open it on TikTok at the top right.',
    'Verbindung zum Video wird erneuert …': 'Reconnecting to the video …', 'TikTok liefert das Video gerade nicht aus. Versuch es nochmal oder öffne es oben rechts auf TikTok.': 'TikTok is not delivering the video right now. Try again or open it on TikTok at the top right.',
    'Vollbild geht hier nicht. Nimm dafür „Eigenes Fenster“.': 'Full screen does not work here. Use "Own window" instead.', 'Beste Qualität wird geladen … (dafür geht kurz ein Tab auf)': 'Loading best quality … (a tab opens briefly)',
    'Der Download hat nicht geklappt. Lade die Erweiterung in chrome://extensions neu und versuch es nochmal.': 'The download failed. Reload the extension in chrome://extensions and try again.', 'Jetzt neu laden': 'Reload now', 'Herunterladen': 'Download',
    // Hintergrund
    'Test: Benachrichtigungen funktionieren.': 'Test: notifications work.', 'Test: Handy-Benachrichtigung funktioniert.': 'Test: phone notification works.', 'Jetzt ansehen': 'Watch now', 'Download nicht möglich': 'Download not possible',
    'Ungültiger Video-Link.': 'Invalid video link.', 'Das Profil ist privat.': 'The profile is private.', 'Profil nicht gefunden – bitte den Benutzernamen prüfen.': 'Profile not found – please check the username.', 'Ratelimit': 'Rate limit',
    'TikTok verlangt eine Verifizierung (Captcha). Öffne tiktok.com einmal normal im Browser, löse sie und versuche es erneut.': 'TikTok asks for a verification (captcha). Open tiktok.com normally in your browser, solve it and try again.',
    'TikTok hat keine Daten zu diesem Beitrag geliefert. Öffne tiktok.com einmal normal (vielleicht wartet dort ein Captcha) und versuch es nochmal.': 'TikTok returned no data for this post. Open tiktok.com normally (there may be a captcha) and try again.',
    'Der Ersteller erlaubt für diesen Beitrag keine Downloads.': 'The creator does not allow downloads for this post.', 'Der Ersteller erlaubt für dieses Video keine Downloads.': 'The creator does not allow downloads for this video.', 'In diesem Beitrag wurden keine Bilder gefunden.': 'No images were found in this post.',
    'Zeitüberschreitung beim Laden': 'Timed out while loading', 'Zeitüberschreitung beim Laden (45 s)': 'Timed out while loading (45 s)', 'Seite hat nicht geantwortet': 'The page did not respond', 'Datei ist verloren gegangen': 'The file got lost', 'Speichern wurde abgebrochen': 'Saving was cancelled',
    'Keine Seitendaten gefunden': 'No page data found', 'Tab konnte nicht geöffnet werden': 'The tab could not be opened', 'Übergabe an die Erweiterung fehlgeschlagen': 'Handing the file over failed', 'TikToks Version mit Wasserzeichen (besser gab es nicht)': 'the TikTok version with watermark (nothing better available)'
  };
  // Texte mit wechselnden Teilen. $1 usw. bleibt, wie es ist; bei einer Funktion wird sie selbst übersetzt.
  const PATTERNS = [
    [/^(\d+) von (\d+) · ([\s\S]*)$/, '$1 of $2 · $3'],
    [/^(\d+) neu$/, '$1 new'], [/^Alle (\d+) abspielen$/, 'Play all $1'],
    [/^geprüft (.+?) · ([\s\S]+)$/, (m) => 'checked ' + t(m[1]) + ' · ' + t(m[2])],
    [/^vor (\d+) Min\.$/, '$1 min ago'], [/^vor (\d+) Std\.$/, '$1 h ago'], [/^vor (\d+) Tg\.$/, '$1 d ago'],
    [/^Hinweis: ([\s\S]+)$/, (m) => 'Note: ' + t(m[1])], [/^Fehler: ([\s\S]+)$/, (m) => 'Error: ' + t(m[1])],
    [/^Lade Videos von (@\S+) … \(bis zu 20 Sekunden\)$/, 'Loading videos of $1 … (up to 20 seconds)'],
    [/^Gespeicherte Ansicht von (.+?) – ↻ lädt neu\.$/, 'Saved view from $1 – ↻ reloads.'], [/^Gespeicherte Ansicht von (.+?)\. ([\s\S]*)$/, (m) => 'Saved view from ' + m[1] + '. ' + t(m[2])],
    [/^(\d+) von (\d+) ohne Vorschaubild([\s\S]*)$/, '$1 of $2 without preview image$3'],
    [/^Nächste automatische Prüfung in (.+?)( \(wird wegen der Pause übersprungen\))?\.$/, (m) => 'Next automatic check in ' + dur(m[1]) + (m[2] ? ' (skipped because of the pause)' : '') + '.'],
    [/^TikTok hat die Anfragen begrenzt \(Ratelimit\)\. Pause bis (\S+), noch (.+?)\. Die Erweiterung wartet von selbst\.$/, (m) => 'TikTok is limiting requests (rate limit). Paused until ' + m[1] + ', ' + dur(m[2]) + ' left. The extension waits on its own.'],
    [/^TikTok hat die Anfragen vorübergehend begrenzt \(„ratelimit“\)\. Pause bis (\S+) – bitte nicht ständig neu laden\.$/, 'TikTok is temporarily limiting requests ("ratelimit"). Paused until $1 – please do not keep reloading.'],
    [/^(\d+) von (\d+) Profilen nicht lesbar\. Der Grund steht beim Profil\.$/, '$1 of $2 profiles could not be read. The reason is shown at the profile.'],
    [/^Fertig: neue Posts bei (\d+) Profil\(en\)\.$/, 'Done: new posts from $1 profile(s).'], [/^Ruhezeit (\S+) bis (\S+) gespeichert\.$/, 'Quiet hours $1 to $2 saved.'],
    [/^Seitenpanel nicht möglich: ([\s\S]+?)( – nutze "Eigenes Fenster"\.)?$/, (m) => 'Side panel not possible: ' + m[1] + (m[2] ? ' – use "Own window".' : '')],
    [/^(\d+) neue\(s\) Profil\(e\) übernommen\. Drück "Jetzt prüfen", um den Startpunkt zu setzen\.$/, 'Added $1 new profile(s). Press "Check now" to set the starting point.'],
    [/^Import fehlgeschlagen: ([\s\S]+)$/, (m) => 'Import failed: ' + t(m[1])], [/^Bild konnte nicht geladen werden: ([\s\S]+)$/, 'The image could not be loaded: $1'],
    [/^Version (\S+) ist auf GitHub erschienen\.$/, 'Version $1 is out on GitHub.'],
    [/^Version (\S+) ist da, aber noch nicht aktiv\.$/, 'Version $1 is here but not active yet.'],
    [/^Gespeichert( in ([^:]+))?: ([\s\S]+)$/, (m) => 'Saved' + (m[2] ? ' in ' + t(m[2]) : '') + ': ' + t(m[3])], [/^(\d+) Bilder im Ordner ([\s\S]+)$/, '$1 images in folder $2'],
    [/^Merken hat nicht geklappt: ([\s\S]+)$/, 'Saving for later failed: $1'], [/^Das schwebende Fenster geht hier nicht: ([\s\S]+)$/, 'The floating window does not work here: $1'],
    [/^Neuer TikTok-Post von (@\S+)$/, 'New TikTok post from $1'], [/^(\d+) neue TikTok-Posts seit der Ruhezeit$/, '$1 new TikTok posts since quiet hours'], [/^(\d+) neue Posts$/, '$1 new posts'],
    [/^Prüfung abgebrochen: ([\s\S]+)$/, (m) => 'Check failed: ' + t(m[1])], [/^Download fehlgeschlagen: ([\s\S]+?)(\.?)( https?:\S+)?$/, (m) => 'Download failed: ' + t(m[1]) + m[2] + (m[3] || '')],
    [/^Automatisch speichern: ([\s\S]+)$/, (m) => 'Automatic saving: ' + t(m[1])],
    [/^Video konnte nicht geladen werden: ([\s\S]+?)\.?$/, (m) => 'The video could not be loaded: ' + t(m[1]) + '.'], [/^Handy-Meldung fehlgeschlagen – ([\s\S]+)$/, 'Phone notification failed – $1'],
    [/^TikTok hat Bild (\d+) nicht geliefert \((.*)\)\.$/, 'TikTok did not deliver image $1 ($2).'], [/^TikTok hat den Download abgelehnt \((.*)\)\.$/, 'TikTok refused the download ($1).'], [/^Chrome konnte die Datei nicht speichern([\s\S]*)$/, 'Chrome could not save the file$1'],
    [/^Keine Videos gefunden \(Seitentitel: „([\s\S]*?)“\)\.([\s\S]*)$/, (m) => 'No videos found (page title: "' + m[1] + '").' + m[2].replace('Diagnose:', 'Diagnosis:').replace(/Einbettung/g, 'Embed').replace(/Profilseite/g, 'Profile page').replace(/Bot-Schutz/g, 'bot protection').replace(/Fehler/g, 'error')],
    // Protokoll: Meldung mit angehängter Adresse
    [/^([\s\S]+?) (https:\/\/www\.tiktok\.com\/\S+)$/, (m) => t(m[1]) + ' ' + m[2]]
  ];
  const dur = (s) => s.replace('Min.', 'min').replace('Std.', 'h');

  let lang = 'de';
  function t(s) {
    if (lang !== 'en' || !s) return s;
    const [, a, core, z] = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
    if (Object.prototype.hasOwnProperty.call(EN, core)) return a + EN[core] + z;
    for (const [re, to] of PATTERNS) {
      const m = re.exec(core);
      if (m) return a + (typeof to === 'function' ? to(m) : core.replace(re, to)) + z;
    }
    return s;
  }
  const page = typeof document !== 'undefined';
  // Ohne eigene Wahl gilt die Sprache von Chrome: Deutsch oder sonst Englisch
  const pick = (l) => (l === 'de' || l === 'en' ? l : /^de\b/i.test(chrome.i18n.getUILanguage()) ? 'de' : 'en');
  const read = () => chrome.storage.sync.get('lang').then((r) => pick(r.lang));

  if (page) {
    // localStorage ist sofort da, so blitzt beim Öffnen kein deutscher Text auf
    lang = pick(localStorage.getItem('lang'));
    read().then((l) => { if (l !== lang) { localStorage.setItem('lang', l); location.reload(); } }).catch(() => {});
    if (lang === 'en') {
      document.documentElement.lang = 'en';
      const ATTR = ['title', 'placeholder', 'aria-label'];
      const text = (n) => { const v = t(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; };
      const attrs = (e) => ATTR.forEach((k) => { const o = e.getAttribute(k); if (o) { const v = t(o); if (v !== o) e.setAttribute(k, v); } });
      const walk = (n) => {
        if (n.nodeType === 3) return text(n);
        if (n.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(n.tagName)) return;
        attrs(n);
        n.childNodes.forEach(walk);
      };
      new MutationObserver((list) => list.forEach((m) => {
        if (m.type === 'childList') m.addedNodes.forEach(walk);
        else if (m.type === 'characterData') text(m.target);
        else attrs(m.target);
      })).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
    }
  }

  self.LyraI18n = {
    t,
    lang: () => lang,
    locale: () => (lang === 'en' ? 'en-GB' : 'de-DE'), // en-GB: Uhrzeiten wie 19:30
    // Für den Hintergrund: Sprache frisch lesen (er schläft oft ein und startet neu)
    load: async () => { try { lang = await read(); } catch (e) {} },
    set: async (l) => { localStorage.setItem('lang', l); await chrome.storage.sync.set({ lang: l }); }
  };
})();
