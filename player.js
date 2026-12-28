// Eingebauter Video-Player (Popup und Mini-Bildschirm). Das Bild kommt aus TikToks offiziellem Einbett-Player
// player/v1 (kein Login nötig), die Bedienelemente sind eigene und steuern ihn per postMessage.
// Doku: https://developers.tiktok.com/doc/embed-player
(function () {
  const ORIGIN = 'https://www.tiktok.com';
  const READY_TIMEOUT = 15000;
  const PLAYING = 1, BUFFERING = 3, ENDED = 0;

  const ICONS = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    prev: '<path class="f" d="M18 6v12l-9-6z"/><path d="M6 6v12"/>',
    next: '<path class="f" d="M6 6v12l9-6z"/><path d="M18 6v12"/>',
    play: '<path class="f" d="M8 5v14l11-7z"/>',
    pause: '<path d="M9 6v12M15 6v12" stroke-width="3.4"/>',
    sound: '<path class="f" d="M4 10v4h4l5 4V6l-5 4z"/><path d="M16.5 9a4.5 4.5 0 010 6M19 6.5a8 8 0 010 11"/>',
    muted: '<path class="f" d="M4 10v4h4l5 4V6l-5 4z"/><path d="M17 10l4 4M21 10l-4 4"/>',
    save: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    ext: '<path d="M14 5h5v5M19 5l-8 8M10 6H6a1 1 0 00-1 1v11a1 1 0 001 1h11a1 1 0 001-1v-4"/>',
    heart: '<path d="M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0112 7.300 4.300 4.300 0 0119.500 10c0 5.400-7.500 10-7.500 10z"/>',
    hearted: '<path class="f" d="M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0112 7.300 4.300 4.300 0 0119.500 10c0 5.400-7.500 10-7.500 10z"/>',
    pip: '<path d="M20 11V6a1 1 0 00-1-1H5a1 1 0 00-1 1v11a1 1 0 001 1h5"/><path class="f" d="M13 14h8v6h-8z"/>',
    loop: '<path d="M17 3l3 3-3 3M4 11V9a3 3 0 013-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 01-3 3H4"/>',
    full: '<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>',
    more: '<path d="M4 8h9M19 8h1M4 16h1M11 16h9"/><circle cx="16" cy="8" r="2.5"/><circle cx="8" cy="16" r="2.5"/>'
  };

  // ---------- Eigene Wiedergabe, falls TikTok den Einbett-Player sperrt ----------
  // Beide melden dasselbe wie TikToks Player (emit) und verstehen dieselben Befehle (cmd).
  // Das <video> bleibt immer dasselbe, sonst ginge das schwebende Fenster beim nächsten Video zu.
  function videoMedia(v, url, emit) {
    v.hidden = false;
    v.src = url;
    v.onloadedmetadata = () => { emit('onPlayerReady'); v.play().catch(() => {}); };
    v.onplaying = () => emit('onStateChange', PLAYING);
    v.onwaiting = () => emit('onStateChange', BUFFERING);
    v.onpause = () => { if (!v.ended) emit('onStateChange', 2); };
    v.onended = () => emit('onStateChange', ENDED);
    v.ontimeupdate = () => emit('onCurrentTime', { currentTime: v.currentTime, duration: v.duration || 0 });
    v.onvolumechange = () => emit('onMute', v.muted);
    v.onerror = () => emit('onPlayerError', { errorType: 'DECODE' });
    return {
      cmd(type, value) {
        if (type === 'play') v.play().catch(() => {});
        else if (type === 'pause') v.pause();
        else if (type === 'seekTo') v.currentTime = value;
        else if (type === 'mute' || type === 'unMute') v.muted = type === 'mute';
        else if (type === 'rate') v.defaultPlaybackRate = v.playbackRate = value;
      },
      destroy() {
        ['loadedmetadata', 'playing', 'waiting', 'pause', 'ended', 'timeupdate', 'volumechange', 'error'].forEach((n) => { v['on' + n] = null; });
        v.pause();
        v.hidden = true;
      }
    };
  }
  const SLIDE = 3.5; // Sekunden pro Foto
  function photoMedia(urls, song, emit) {
    const img = document.createElement('img');
    img.alt = '';
    const audio = song ? new Audio(song) : null;
    if (audio) audio.loop = true;
    const total = urls.length * SLIDE;
    let at = 0, last = 0, timer = null, shown = -1, rate = 1;
    const draw = () => {
      const i = Math.min(urls.length - 1, Math.floor(at / SLIDE));
      if (i !== shown) { shown = i; img.src = urls[i]; }
      emit('onCurrentTime', { currentTime: at, duration: total });
    };
    const stop = () => { clearInterval(timer); timer = null; if (audio) audio.pause(); };
    const play = () => {
      if (timer) return;
      last = performance.now();
      if (audio) audio.play().catch(() => {});
      timer = setInterval(() => {
        const now = performance.now();
        at = Math.min(total, at + (now - last) / 1000 * rate);
        last = now;
        draw();
        if (at >= total) { stop(); emit('onStateChange', ENDED); }
      }, 200);
      emit('onStateChange', PLAYING);
    };
    setTimeout(() => { if (shown === -2) return; emit('onPlayerReady'); draw(); play(); }, 0);
    return {
      el: img,
      cmd(type, value) {
        if (type === 'play') play();
        else if (type === 'pause') { stop(); emit('onStateChange', 2); }
        else if (type === 'rate') rate = value;
        else if (type === 'seekTo') { at = Math.max(0, Math.min(total, value)); draw(); }
        else if (type === 'mute' || type === 'unMute') { if (audio) audio.muted = type === 'mute'; emit('onMute', type === 'mute'); }
      },
      destroy() { shown = -2; stop(); img.remove(); }
    };
  }

  // Post in der Ungelesen-Liste abhaken, egal zu welchem Profil er gehört
  async function markSeenById(id) {
    const { unseenIds = {} } = await chrome.storage.local.get('unseenIds');
    let changed = false;
    Object.keys(unseenIds).forEach((n) => {
      const rest = unseenIds[n].filter((x) => x !== id);
      if (rest.length === unseenIds[n].length) return;
      changed = true;
      if (rest.length) unseenIds[n] = rest; else delete unseenIds[n];
    });
    if (changed) await chrome.storage.local.set({ unseenIds });
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function setIcon(b, icon, title) {
    if (b.dataset.icon === icon) return;
    b.dataset.icon = icon;
    b.title = title;
    b.setAttribute('aria-label', title);
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[icon] + '</svg>';
  }
  function button(cls, icon, title, text) {
    const b = el('button', 'pbtn ' + cls);
    setIcon(b, icon, title);
    if (text) b.append(text);
    return b;
  }
  function fmt(s) {
    s = Math.max(0, Math.floor(s || 0));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  const RATES = [1, 1.5, 2, 0.5];

  // opts: openTab(url), onShow(video), onClose(), noFullscreen,
  //       popOut({ list, index, auto, at }): im Mini-Bildschirm weiterspielen statt schwebendem Fenster
  function create(root, opts) {
    const back = button('wide', 'back', 'Zurück zu den Videos', 'Zurück');
    const more = button('', 'more', 'TikToks Bedienung: Qualität, Tempo, Untertitel');
    const save = button('', 'save', 'In bester Qualität herunterladen');
    const ext = button('', 'ext', 'Auf TikTok öffnen');
    const bar = el('div', 'player-bar');
    const nav = el('div', 'player-nav');
    const heart = button('', 'heart', 'Merken');
    const pip = button('', 'pip', opts.popOut ? 'Im Mini-Bildschirm weiterschauen' : 'Schwebendes Fenster');
    nav.append(heart, pip, more, save, ext);
    bar.append(back, nav);

    const stage = el('div', 'player-stage');
    const vid = document.createElement('video');
    vid.playsInline = true;
    vid.hidden = true;
    stage.append(vid);
    const msg = el('div', 'player-msg');
    const msgText = el('p', '');
    const retry = el('button', 'btn primary mini', 'Nochmal versuchen');
    msg.append(msgText, retry);

    const note = el('p', 'player-note');
    note.setAttribute('role', 'status');
    const desc = el('p', 'player-desc');

    const seekRow = el('div', 'player-seek');
    const tNow = el('span', '', '0:00');
    const tEnd = el('span', '', '0:00');
    const seek = document.createElement('input');
    seek.type = 'range'; seek.min = 0; seek.max = 1; seek.step = 0.1; seek.value = 0;
    seek.setAttribute('aria-label', 'Position im Video');
    seekRow.append(tNow, seek, tEnd);

    const ctl = el('div', 'player-ctl');
    const left = el('div', ''), mid = el('div', ''), right = el('div', '');
    const mute = button('mute', 'sound', 'Ton aus');
    const prev = button('', 'prev', 'Vorheriges Video');
    const toggle = button('main', 'play', 'Abspielen');
    const next = button('', 'next', 'Nächstes Video');
    const full = button('', 'full', 'Vollbild');
    const loopBtn = button('', 'loop', 'Wiederholen');
    const speed = el('button', 'pbtn speed', '1×');
    speed.title = 'Tempo';
    speed.setAttribute('aria-label', 'Tempo');
    left.append(mute, loopBtn);
    right.append(speed);
    mid.append(prev, toggle, next);
    if (!opts.noFullscreen) right.append(full);
    ctl.append(left, mid, right);
    root.append(bar, stage, note, desc, seekRow, ctl);

    let list = [];
    let index = 0;
    let frame = null;
    let timer = null;
    let state = -1;
    let muted = false;     // was gerade wirklich gilt (meldet der Player)
    let wantMuted = false; // was gewünscht ist; bleibt beim Wechsel zum nächsten Video erhalten
    let soundSet = false;
    let retries = 0;
    let native = false;    // TikToks eigene Bedienung statt unserer
    let dragging = false;
    let resumeAt = 0;
    let media = null;      // eigene Wiedergabe statt TikToks Einbett-Player
    let turn = 0;          // zählt jedes Laden; verspätete Antworten zu alten Videos werden verworfen
    let blockedUntil = 0;  // so lange wird der gesperrte Einbett-Player gar nicht erst gefragt
    const loaded = new Map(); // Video-ID -> { photo, urls, song }; die letzten paar, für Zurück und Nochmal
    chrome.storage.local.get('embedBlockedUntil').then((r) => { blockedUntil = r.embedBlockedUntil || 0; }).catch(() => {});
    let auto = false;      // nach dem Ende von selbst zum nächsten Video (Reiter "Neu")
    let loop = false;
    let rate = 1;
    let forced = false;    // selbst laden, obwohl TikToks Player ginge (Tempo und schwebendes Fenster kann nur unserer)
    const loading = new Map(); // Video-ID -> laufendes Laden, damit nichts doppelt geholt wird
    const floating = () => document.pictureInPictureElement === vid;

    function send(type, value) {
      if (media) return media.cmd(type, value);
      if (frame) frame.contentWindow.postMessage({ type, value, 'x-tiktok-player': true }, ORIGIN);
    }
    function clear() {
      clearTimeout(timer);
      if (frame) frame.remove();
      frame = null;
      if (media) media.destroy();
      media = null;
      turn++;
    }
    function fetchDirect(it) {
      if (loaded.has(it.id)) {
        const m = loaded.get(it.id);
        loaded.delete(it.id); // ans Ende rücken: zuletzt gebraucht
        loaded.set(it.id, m);
        return Promise.resolve(m);
      }
      if (!loading.has(it.id)) loading.set(it.id, fetchFiles(it).finally(() => loading.delete(it.id)));
      return loading.get(it.id);
    }
    async function fetchFiles(it) {
      let r;
      try { r = await chrome.runtime.sendMessage({ type: 'watch-video', id: it.id, url: it.url }); } catch (e) { r = null; }
      if (!r) throw new Error('Lade die Erweiterung in chrome://extensions neu und versuch es nochmal.');
      if (!r.ok) throw new Error(r.error);
      const m = { photo: !!r.photo, urls: [], song: r.song || '' };
      try {
        for (const f of r.files) m.urls.push(URL.createObjectURL(await (await fetch(f.url)).blob()));
      } finally {
        chrome.runtime.sendMessage({ target: 'offscreen', type: 'file-drop', prefix: 'w-' + it.id }).catch(() => {});
      }
      loaded.set(it.id, m);
      if (loaded.size > 6) {
        const [id, old] = loaded.entries().next().value;
        old.urls.forEach((u) => URL.revokeObjectURL(u));
        loaded.delete(id);
      }
      return m;
    }
    async function showDirect() {
      const mine = turn, at = resumeAt;
      more.disabled = true; // TikToks eigene Bedienung gibt es hier nicht
      root.classList.remove('native');
      showMsg('Video wird geladen … (dafür geht kurz ein Tab auf)', false);
      try {
        const m = await fetchDirect(list[index]);
        if (mine !== turn) return;
        const emit = (type, value) => { if (mine === turn) handle(type, value); };
        if (m.photo && floating()) document.exitPictureInPicture().catch(() => {});
        media = m.photo ? photoMedia(m.urls, m.song, emit) : videoMedia(vid, m.urls[0], emit);
        if (media.el) stage.prepend(media.el);
      } catch (e) {
        if (mine !== turn) return;
        if (forced && Date.now() >= blockedUntil) { // TikToks Player geht ja: damit weiter
          forced = false;
          show(at);
          note.textContent = 'Bei diesem Video geht das nicht, der Ersteller hat das Laden gesperrt.';
        } else showMsg(/keine Downloads/.test(e.message) ? 'Der Ersteller hat das Laden gesperrt, und TikToks Player ist gerade blockiert. Oben rechts öffnest du das Video auf TikTok.' : e.message, true);
      }
    }
    function showMsg(text, canRetry) {
      msgText.textContent = text;
      retry.hidden = !canRetry;
      msg.hidden = false;
    }
    function setState(s) {
      state = s;
      const running = s === PLAYING || s === BUFFERING;
      setIcon(toggle, running ? 'pause' : 'play', running ? 'Pause' : 'Abspielen');
    }
    function setMuted(m) {
      muted = m;
      setIcon(mute, m ? 'muted' : 'sound', m ? 'Ton an' : 'Ton aus');
    }
    function setTime(now, total) {
      if (total) seek.max = total;
      seek.value = now;
      seek.style.setProperty('--pos', (seek.max > 0 ? Math.min(100, (now / seek.max) * 100) : 0) + '%');
      seek.setAttribute('aria-valuetext', fmt(now));
      tNow.textContent = fmt(now);
      if (total) tEnd.textContent = fmt(total);
    }
    function show(startAt) {
      const it = list[index];
      clear();
      stage.appendChild(msg);
      showMsg('Video wird geladen …', false);
      resumeAt = startAt || 0;
      dragging = false;
      soundSet = false;
      setState(-1);
      setTime(0, 1);
      tEnd.textContent = '0:00';
      seek.disabled = toggle.disabled = mute.disabled = true;
      root.classList.toggle('native', native);
      more.classList.toggle('on', native);
      more.setAttribute('aria-pressed', String(native));
      more.disabled = false;
      desc.textContent = it.desc || '';
      prev.disabled = index <= 0;
      next.disabled = index >= list.length - 1;
      LyraSaved.has(it.id).then((h) => { if (list[index] === it) showHeart(h); }).catch(() => {});
      if (forced || Date.now() < blockedUntil) { showDirect(); return; }
      frame = document.createElement('iframe');
      frame.title = 'TikTok-Video';
      frame.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture';
      frame.src = ORIGIN + '/player/v1/' + encodeURIComponent(it.id) + '?autoplay=1&rel=0&description=0&music_info=0&controls=' + (native ? 1 : 0);
      stage.prepend(frame);
      timer = setTimeout(() => showMsg('Der Player antwortet nicht. Vielleicht begrenzt TikTok gerade die Anfragen. Versuch es später nochmal oder öffne das Video oben rechts auf TikTok.', true), READY_TIMEOUT);
    }
    function showHeart(on) {
      setIcon(heart, on ? 'hearted' : 'heart', on ? 'Aus der Merkliste entfernen' : 'Merken');
      heart.classList.toggle('on', on);
    }
    function open(startAt) {
      note.textContent = '';
      retries = 0;
      show(startAt);
      markSeenById(list[index].id).catch(() => {});
      if (opts.onShow) opts.onShow(list[index]);
    }
    function step(d) {
      if (root.hidden || !list[index + d]) return;
      index += d;
      open();
    }
    function play(items, i, autoNext, startAt) {
      auto = !!autoNext;
      list = items;
      index = i || 0;
      root.hidden = false;
      open(startAt);
    }
    function close() {
      if (root.hidden) return;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      if (floating()) document.exitPictureInPicture().catch(() => {});
      clear();
      root.hidden = true;
      if (opts.onClose) opts.onClose();
    }
    function togglePlay() {
      if (toggle.disabled) return;
      if (state === PLAYING || state === BUFFERING) return send('pause');
      if (state === ENDED) send('seekTo', 0);
      send('play');
    }
    function toggleMute() {
      if (mute.disabled) return;
      wantMuted = !muted;
      setMuted(wantMuted);
      send(wantMuted ? 'mute' : 'unMute');
    }

    window.addEventListener('message', (e) => {
      if (!frame || e.origin !== ORIGIN || e.source !== frame.contentWindow || !e.data) return;
      handle(e.data.type, e.data.value);
    });
    function handle(type, value) {
      if (type === 'onPlayerReady') {
        clearTimeout(timer);
        msg.hidden = true;
        seek.disabled = toggle.disabled = mute.disabled = false;
        if (resumeAt) send('seekTo', resumeAt);
        if (media) send('rate', rate);
      } else if (type === 'onStateChange') {
        setState(value);
        if (value === PLAYING) {
          msg.hidden = true;
          // TikTok startet automatisch abgespielte Videos immer stumm: Wunsch nach dem Start setzen
          if (!soundSet) { soundSet = true; send(wantMuted ? 'mute' : 'unMute'); }
          // Das nächste Video schon holen, dann geht es ohne Wartezeit weiter
          if (media && auto && list[index + 1]) fetchDirect(list[index + 1]).catch(() => {});
        } else if (value === ENDED && loop && soundSet && !dragging) {
          send('seekTo', 0);
          send('play');
        } else if (value === ENDED && auto && soundSet && !dragging) {
          if (list[index + 1]) step(1); else note.textContent = 'Das war alles.';
        }
      } else if (type === 'onMute') {
        setMuted(!!value);
      } else if (type === 'onCurrentTime' && value) {
        if (!dragging) setTime(value.currentTime, value.duration);
      } else if (type === 'onPlayerError' && value && value.errorType === 'TOO_MANY_REQUESTS') {
        // TikTok zeigt statt des Videos nur "Schau dir dieses Video bei TikTok an": selbst laden
        blockedUntil = Date.now() + 6 * 3600 * 1000;
        chrome.storage.local.set({ embedBlockedUntil: blockedUntil }).catch(() => {});
        clear();
        showDirect();
      } else if (type === 'onPlayerError' && value && value.errorType === 'DECODE') {
        showMsg('Dieses Video kann Chrome nicht abspielen. Oben rechts öffnest du es auf TikTok.', true);
      } else if (type === 'onPlayerError' && value && value.errorType === 'INVALID_VIDEO') {
        clearTimeout(timer);
        showMsg('Dieses Video lässt sich hier nicht abspielen (gelöscht, privat oder Einbetten gesperrt). Oben rechts öffnest du es auf TikTok.', true);
        // In der Abspielfolge nicht hängen bleiben: kurz zeigen, dann weiter
        const broken = frame;
        if (auto && list[index + 1]) timer = setTimeout(() => { if (frame === broken) step(1); }, 3000);
      } else if (type === 'onPlayerError' && value && (value.errorType === 'PLAYBACK_ERROR' || value.errorType === 'SERVER_ERROR')) {
        // Kommt vor, wenn nebenbei ein Download läuft (TikTok erneuert dabei den Zugang zur Videodatei).
        // Bis zu zweimal von selbst an derselben Stelle weiterspielen, dann erst melden.
        const at = Number(seek.value) || resumeAt;
        const failed = frame;
        clearTimeout(timer);
        if (retries < 2) {
          retries++;
          showMsg('Verbindung zum Video wird erneuert …', false);
          timer = setTimeout(() => { if (frame === failed) show(at); }, 1000);
        } else {
          showMsg('TikTok liefert das Video gerade nicht aus. Versuch es nochmal oder öffne es oben rechts auf TikTok.', true);
        }
      }
      // Autoplay blockiert (AUTOPLAY_ERROR): nichts abdecken, ein Klick auf Abspielen reicht
    }

    back.onclick = close;
    prev.onclick = () => step(-1);
    next.onclick = () => step(1);
    toggle.onclick = togglePlay;
    mute.onclick = toggleMute;
    retry.onclick = () => { retries = 0; show(); };
    more.onclick = () => { native = !native; show(Number(seek.value)); };
    full.onclick = () => (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen()).catch(() => { note.textContent = 'Vollbild geht hier nicht. Nimm dafür „Eigenes Fenster“.'; });
    seek.oninput = () => { dragging = true; setTime(Number(seek.value)); };
    seek.onchange = () => { dragging = false; send('seekTo', Number(seek.value)); };
    // Das Laden selbst macht background.js in einem kurzen Hintergrund-Tab
    save.onclick = async () => {
      const it = list[index];
      save.disabled = true;
      note.textContent = 'Beste Qualität wird geladen … (dafür geht kurz ein Tab auf)';
      let r;
      try { r = await chrome.runtime.sendMessage({ type: 'download-video', id: it.id, url: it.url }); } catch (e) { r = null; }
      save.disabled = false;
      if (list[index] !== it) return;
      note.textContent = r && r.ok ? 'Gespeichert' + (r.quality ? ' in ' + r.quality : '') + ': ' + r.file : ((r && r.error) || 'Der Download hat nicht geklappt. Lade die Erweiterung in chrome://extensions neu und versuch es nochmal.');
    };
    heart.onclick = async () => {
      const it = list[index];
      heart.disabled = true;
      try {
        const on = await LyraSaved.toggle(it);
        if (list[index] === it) { showHeart(on); note.textContent = on ? 'In der Merkliste gespeichert.' : 'Aus der Merkliste entfernt.'; }
      } catch (e) { note.textContent = 'Merken hat nicht geklappt: ' + e.message; }
      heart.disabled = false;
    };
    loopBtn.onclick = () => { loop = !loop; loopBtn.classList.toggle('on', loop); loopBtn.setAttribute('aria-pressed', String(loop)); };
    // Lädt das laufende Video selbst und macht an derselben Stelle weiter
    function takeOver() { native = false; forced = true; show(Number(seek.value)); }
    speed.onclick = () => {
      rate = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
      speed.textContent = String(rate).replace('.', ',') + '×';
      speed.classList.toggle('on', rate !== 1);
      if (media) send('rate', rate); else if (rate !== 1 && frame) takeOver();
    };
    pip.onclick = () => {
      if (opts.popOut) return opts.popOut({ list, index, auto, at: Number(seek.value) });
      if (floating()) return document.exitPictureInPicture().catch(() => {});
      if (media && media.el) { note.textContent = 'Fotos können nicht schweben, nur Videos.'; return; }
      if (media) return vid.requestPictureInPicture().catch((e) => { note.textContent = 'Das schwebende Fenster geht hier nicht: ' + e.message; });
      if (frame) { takeOver(); note.textContent = 'Drück nochmal, sobald das Video läuft.'; }
    };
    // Vor und Zurück im schwebenden Fenster
    if (navigator.mediaSession) {
      navigator.mediaSession.setActionHandler('nexttrack', () => step(1));
      navigator.mediaSession.setActionHandler('previoustrack', () => step(-1));
    }
    ext.onclick = () => opts.openTab(list[index].url);
    document.addEventListener('keydown', (e) => {
      if (root.hidden || e.ctrlKey || e.altKey || e.metaKey) return;
      const onSeek = e.target === seek;
      if (e.key === 'ArrowLeft' && !onSeek) step(-1);
      else if (e.key === 'ArrowRight' && !onSeek) step(1);
      else if (e.key === ' ' && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); togglePlay(); }
      else if (e.key === 'm' || e.key === 'M') toggleMute();
      else if (e.key === 'Escape' && !document.fullscreenElement) { e.preventDefault(); close(); }
    });
    return { play, close, isOpen: () => !root.hidden };
  }

  // Nach einem Update zeigt Chrome Popup und Player sofort neu, der Hintergrund (Prüfen, Download) läuft aber alt
  // weiter, bis die Erweiterung neu geladen wird. Das hier merkt es und bietet das Neuladen an.
  async function checkUpdate() {
    const disk = await (await fetch(chrome.runtime.getURL('manifest.json'), { cache: 'no-store' })).json();
    if (disk.version !== chrome.runtime.getManifest().version) {
      return updateBar('Version ' + disk.version + ' ist da, aber noch nicht aktiv.', 'Jetzt neu laden', () => chrome.runtime.reload());
    }
    const online = await onlineVersion();
    if (newer(online, disk.version)) updateBar('Version ' + online + ' ist auf GitHub erschienen.', 'Herunterladen', () => chrome.tabs.create({ url: RELEASES }));
  }
  function updateBar(text, label, act) {
    const box = el('div', 'update-bar');
    const b = el('button', 'btn primary mini', label);
    b.onclick = act;
    box.append(el('span', '', text), b);
    document.body.prepend(box);
  }
  // Höchstens alle 12 Stunden bei GitHub nachsehen. Es werden dabei keine Daten von hier mitgeschickt.
  const RELEASES = 'https://github.com/Lyrarll/lyras-tiktok-notifier/releases/latest';
  const VERSION_FILE = 'https://raw.githubusercontent.com/Lyrarll/lyras-tiktok-notifier/main/manifest.json';
  async function onlineVersion() {
    const { updateCheck = {} } = await chrome.storage.local.get('updateCheck');
    if (Date.now() - (updateCheck.ts || 0) < 12 * 3600 * 1000) return updateCheck.version || '';
    let version = updateCheck.version || '';
    try {
      const r = await fetch(VERSION_FILE, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(10000) });
      const v = r.ok ? (await r.json()).version : '';
      if (/^\d+(\.\d+){1,3}$/.test(v)) version = v;
    } catch (e) {}
    await chrome.storage.local.set({ updateCheck: { ts: Date.now(), version } });
    return version;
  }
  function newer(a, b) {
    const x = String(a || '').split('.').map(Number), y = String(b).split('.').map(Number);
    for (let i = 0; i < 4; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
    return false;
  }
  checkUpdate().catch(() => {});

  window.LyraPlayer = { create };
})();
