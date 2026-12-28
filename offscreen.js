// Spielt die Benachrichtigungstöne ab. "lyre" ist die Datei sounds/lyre.wav,
// die anderen Töne werden direkt erzeugt (keine weiteren Dateien nötig).
let ctx;
function audio() {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function note(c, freq, t0, dur, opt) {
  const o = Object.assign({ type: 'sine', gain: 0.3, attack: 0.01 }, opt || {});
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = o.type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(o.gain, t0 + o.attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

const SYNTH = {
  // Glocke: Grundton mit zwei hohen Obertönen, klingt lange nach
  bell(c, t) {
    note(c, 880, t, 1.8, { gain: 0.32 });
    note(c, 2428, t, 1.1, { gain: 0.12 });
    note(c, 4752, t, 0.6, { gain: 0.05 });
  },
  // Pling: zwei kurze, helle Töne
  pling(c, t) {
    note(c, 988, t, 0.22, { gain: 0.3, attack: 0.005 });
    note(c, 1319, t + 0.11, 0.45, { gain: 0.3, attack: 0.005 });
  },
  // Harfe: aufsteigender Akkord
  harp(c, t) {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => note(c, f, t + i * 0.11, 1.1, { type: 'triangle', gain: 0.3 }));
  },
  // Sanft: weicher Zweiklang mit langsamem Einsatz
  soft(c, t) {
    note(c, 523.25, t, 1.6, { gain: 0.22, attack: 0.06 });
    note(c, 659.25, t + 0.08, 1.5, { gain: 0.18, attack: 0.06 });
  }
};

// Heruntergeladene Dateien: Stücke aus dem TikTok-Tab sammeln und Chrome als Datei bereitstellen
const files = new Map(); // key -> { parts, mime, url }
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.target !== 'offscreen') return;
  if (msg.type === 'file-part') {
    fetch(msg.data).then((r) => r.blob()).then((b) => {
      const f = files.get(msg.key) || { parts: [], mime: msg.mime };
      f.parts.push(b);
      files.set(msg.key, f);
      sendResponse({ ok: true });
    }).catch(() => sendResponse({ ok: false }));
    return true;
  }
  if (msg.type === 'file-url') {
    const f = files.get(msg.key);
    if (f && !f.url) f.url = URL.createObjectURL(new Blob(f.parts, { type: f.mime }));
    sendResponse({ url: f ? f.url : '' });
  }
  if (msg.type === 'file-drop') {
    for (const [key, f] of files) {
      if (!key.startsWith(msg.prefix)) continue;
      if (f.url) URL.revokeObjectURL(f.url);
      files.delete(key);
    }
    sendResponse({ ok: true });
  }
});

chrome.runtime.onMessage.addListener((msg) => {
  if (!msg || msg.target !== 'offscreen' || msg.type !== 'play') return;
  if (SYNTH[msg.tone]) {
    try {
      const c = audio();
      SYNTH[msg.tone](c, c.currentTime + 0.02);
    } catch (e) {
      console.warn('Ton konnte nicht erzeugt werden:', e);
    }
    return;
  }
  const a = new Audio('sounds/lyre.wav');
  a.volume = 0.9;
  a.play().catch((e) => console.warn('Ton konnte nicht abgespielt werden:', e));
});
