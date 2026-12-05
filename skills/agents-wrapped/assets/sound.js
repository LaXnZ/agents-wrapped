// The music is made in the browser while you watch. There are no audio files.
const Sound = (() => {
  let ac, bus, echo, timer, next = 0, step = 0, on = true, mood = { root: 0, level: 1 };
  const CHORDS = [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 5]], hz = (n) => 220 * 2 ** (n / 12); let BEAT = 60 / 92, calm = false;
  const voice = (f, at, len, { type = 'sine', gain = 0.1, attack = 0.01, cut = 2400, wet = 0.25 } = {}) => {
    const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter(); o.type = type; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = cut;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(lp).connect(g).connect(bus); if (wet) { const w = ac.createGain(); w.gain.value = wet; g.connect(w).connect(echo); } o.start(at); o.stop(at + len + 0.05);
  };
  const hush = (at, len, gain, from, to) => {
    const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; n.buffer = b;
    const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + len); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(gain, at + len * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, at + len); n.connect(f).connect(g).connect(bus); n.start(at);
  };
  const tick = (at) => {
    const bar = Math.floor(step / 16) % 4, s = step % 16, ch = CHORDS[bar], r = mood.root, L = calm ? Math.min(1, mood.level) : mood.level;
    if (s === 0) { for (const n of ch) voice(hz(n + r), at, BEAT * 4.4, { type: 'triangle', gain: 0.034, attack: 0.5, cut: 900 + L * 260 }); voice(hz(ch[0] + r - 24), at, BEAT * 1.9, { gain: 0.15, cut: 400, wet: 0 }); }
    if (L > 1 && s === 8) voice(hz(ch[0] + r - 24), at, BEAT * 1.6, { gain: 0.12, cut: 400, wet: 0 });
    if ([0, 3, 6, 10, 12, 14].includes(s) && (L > 0 || s % 6 === 0)) voice(hz(ch[(step * 5 + bar) % 4] + r + 12 + (s === 10 ? 12 : 0)), at, 0.55, { gain: 0.045, cut: 3200, wet: 0.5 });
    if (L > 1 && s % 4 === 0) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(130, at); o.frequency.exponentialRampToValueAtTime(42, at + 0.11); g.gain.setValueAtTime(0.2, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.2); o.connect(g).connect(bus); o.start(at); o.stop(at + 0.22); }
    if (L > 2 && s % 4 === 2) hush(at, 0.05, 0.05, 7000, 8000);
    step++;
  };
  const wire = (end) => { const lim = ac.createDynamicsCompressor(), fb = ac.createGain(); bus = ac.createGain(); echo = ac.createDelay(1); echo.delayTime.value = BEAT * 0.75; fb.gain.value = 0.33; echo.connect(fb).connect(echo); echo.connect(bus); bus.connect(lim).connect(end); };
  const land = (at) => [0, 4, 7, 12].forEach((n, i) => voice(hz(n + 12 + mood.root), at + i * 0.06, 0.9, { gain: 0.06, wet: 0.6 }));
  return {
    /** Your year as a track: every day is one note. Busy days are higher, louder and brighter, days off are rests.
     *  A short rising chord opens it, and the day of your first message rings out longer than any other. */
    track(daily, rate) {
      const live = [ac, bus, echo], per = 0.16, intro = 1.3, seconds = intro + daily.length * per + 3, off = new window.OfflineAudioContext(2, Math.ceil(seconds * rate), rate); ac = off;
      const end = ac.createGain(); end.connect(ac.destination); wire(end); bus.gain.value = 0.8; const most = Math.max(1, ...daily), SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
      const root = CHORDS[0][0], first = daily.findIndex(Boolean);
      [0, 4, 7, 12].forEach((x, n) => voice(hz(root + x), 0.2 + n * 0.22, 1.4 - n * 0.2, { type: 'triangle', gain: 0.06, wet: 0.5, cut: 2400 }));
      daily.forEach((n, i) => { const at = intro + 0.4 + i * per; if (i === first) { voice(hz(root + 12), at, 1.8, { type: 'triangle', gain: 0.13, wet: 0.6, cut: 3600 }); voice(hz(root + 19), at + 0.05, 1.5, { type: 'triangle', gain: 0.06, wet: 0.6, cut: 3600 }); return; } if (i % 7 === 0) voice(hz(CHORDS[((i / 28) | 0) % 4][0] - 12), at, per * 6.5, { gain: 0.07, cut: 500, wet: 0 }); if (!n) return; const k = Math.sqrt(n / most); voice(hz(SCALE[Math.round(k * 10)] + CHORDS[((i / 28) | 0) % 4][0]), at, 0.4 + k * 0.7, { type: 'triangle', gain: 0.03 + 0.09 * k, wet: 0.35, cut: 1200 + 2600 * k }); });
      [ac, bus, echo] = live; return off.startRendering();
    },
    /** The same music for the video, made all at once instead of while you watch. */
    film(scenes, seconds, rate) {
      const live = [ac, bus, echo, step, mood], O = window.OfflineAudioContext, off = new O(2, Math.ceil(seconds * rate), rate); ac = off; step = 0; mood = { root: 0, level: 1 }; const end = ac.createGain(); end.connect(ac.destination); wire(end); bus.gain.value = 0.8; end.gain.setValueAtTime(1, seconds - 1.8); end.gain.linearRampToValueAtTime(0, seconds - 0.05);
      for (const [i, s] of scenes.entries()) {
        mood = { ...mood, ...s.ch.mood }; const stop = s.start + s.len - 0.01; while (step * (BEAT / 4) < stop) tick(step * (BEAT / 4));
        if (i) hush(s.start, 0.5, 0.09, 500, 3600); if (s.id === 'models') hush(s.start + 0.55, 0.45, 0.25, 2500, 6500);
        if (['count', 'guess', 'words'].includes(s.id)) for (let n = 0; n < 22; n++) voice(hz(12 + n), s.start + 0.45 + n * 0.08, 0.08, { gain: 0.03, wet: 0.1 }); if (['guess', 'bond', 'you', 'card'].includes(s.id)) land(s.start + (s.id === 'card' ? 0.9 : 2.2));
      }
      [ac, bus, echo, step, mood] = live; return off.startRendering();
    },
    start() {
      const AC = window.AudioContext || window.webkitAudioContext; if (ac || !AC) return;
      ac = new AC(); wire(ac.destination); bus.gain.value = on ? 0.8 : 0; next = ac.currentTime + 0.08;
      timer = setInterval(() => { if (document.hidden) { next = ac.currentTime + 0.1; return; } while (next < ac.currentTime + 0.25) { tick(next); next += BEAT / 4; } }, 60);
    },
    /** Your music: calm is slower and softer, none starts quiet. Bright is the default. */
    style(name) { if (name === 'calm') { BEAT = 60 / 74; calm = true; } if (name === 'none') on = false; },
    toggle() { on = !on; if (ac) bus.gain.setTargetAtTime(on ? 0.8 : 0, ac.currentTime, 0.05); return on; },
    mood(m) { mood = { ...mood, ...m }; },
    turn() { if (ac && on) hush(ac.currentTime, 0.5, 0.09, 500, 3600); },
    count(k) { if (ac && on) voice(hz(12 + Math.round(k * 24)), ac.currentTime, 0.08, { gain: 0.03, wet: 0.1 }); },
    land() { if (ac && on) land(ac.currentTime); },
    tear() { if (ac && on) hush(ac.currentTime, 0.45, 0.3, 2500, 6500); },
  };
})();
