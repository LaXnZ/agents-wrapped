// The year as a video: 1080 by 1920, 30 pictures a second, with the music. Every frame is drawn and encoded by the
// browser, so the result is the same on a slow computer, and the file is put together here. Nothing is uploaded.
const Film = (() => {
  const FW = 1080, FH = 1920, FPS = 30, BEAT = 60 / 92, RATE = 48000;
  // Which chapters, and for how many beats. Words stay clear of the buttons that TikTok and Instagram put on top.
  const CUT = [['open', 4], ['count', 5], ['guess', 5], ['year', 5], ['words', 5], ['only1', 5], ['clock', 4], ['squares', 6], ['crew', 5], ['models', 6], ['only2', 5], ['bond', 5], ['you', 7], ['card', 7]];
  const COUNTS = new Set(['count', 'guess', 'year', 'words']);

  function board(x) {
    let start = 0;
    return CUT.map(([id, beats]) => {
      const ch = CHAPTERS.find((c) => c.id === id); if (!ch) return null;
      const q = ch.q ? ch.q() : {}, c = id === 'open' ? { lead: 'Agents Wrapped', big: S.name ? `${S.name}’s ${PERIOD}` : `My ${PERIOD}`, tail: `with ${S.agents.length > 1 ? s_(S.agents.length, 'agent') : S.agents[0]?.name || 'Claude'}` } : id === 'card' ? null : ch.card(q), [bg, dark] = tone(ch, q);
      const s = { id, ch, c, bg, ink: dark ? C.ivory : C.ink, start, len: beats * BEAT, base: { ...q, ...c?.q } }; if (c) { s.set = setWords(x, c, 100, 1560, 860); s.pic = fill(ch, above(s.set, 100, 225), { ...q, ...c.q }); } start += s.len; return s;
    }).filter(Boolean);
  }
  /** How a chapter stands `u` seconds after it began. */
  function at_(s, u) {
    const k = ease(clamp((u - 0.35) / 1.9)), st = { ...s.base };
    if ('p' in st) st.p = (s.c?.q?.p ?? 1) * k;
    if (s.id === 'guess') st.shown = S.active * k;
    if (s.id === 'year' && u > 1.5) st.range = [S.streak.from, S.streak.from + S.streak.days];
    if (s.id === 'open') st.pull = ease(clamp((u - s.len + 0.75) / 0.7));
    return { st, k };
  }
  const strips = (s, u) => { const { st } = at_(s, u); return (i) => s.ch.art(i, s.pic, s.start + u, st); };

  function draw(x, scenes, t, last) {
    const n = scenes.findLastIndex((s) => t >= s.start), s = scenes[n], u = t - s.start, was = scenes[n - 1], k = was ? clamp(u / 1.15) : 1;
    x.globalAlpha = 1; x.fillStyle = rgb(k < 1 ? was.bg : s.bg); x.fillRect(0, 0, FW, FH);
    if (k < 1) { if (u < 0.2) words(x, was, was.len, 1 - u / 0.2); x.fillStyle = rgb(s.bg); const p = pour({ x: 540, y: n % 2 ? 1180 : 760, seed: n * 2.7 }, k, FW, FH); if (s.c) x.fill(p); else { paint(x, strips(was, was.len), 2); x.save(); x.clip(p); x.drawImage(last, 0, 0); x.restore(); return; } }
    if (!s.c) { x.drawImage(last, 0, 0); return; }
    const to = strips(s, u), from = k < 1 || u < 1.8 ? was && strips(was, was.len) : null;
    paint(x, (i) => (from ? carry(from(i), to(i), i, u, t, 540, 900) : to(i)), 2);
    const { st } = at_(s, u), a = clamp((u - 0.8) / 0.35); if (a) { x.globalAlpha = a; s.ch.over?.(x, s.pic, st, rgb(s.ink)); s.ch.poster?.(x, s.pic, clamp((u - 0.7) / (s.len - 2.2))); x.globalAlpha = 1; }
    words(x, s, u, 1);
  }
  function words(x, s, u, o) {
    if (!s.c) return; const { k } = at_(s, u); x.fillStyle = rgb(s.ink); x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    s.set.forEach((l, i) => { const e = s.id === 'open' ? 1 : out((u - 0.45 - i * 0.1) / 0.55); if (e <= 0) return; x.globalAlpha = e * o; x.font = l.font; x.fillText(l.big && COUNTS.has(s.id) ? l.text.replace(/[\d,]+/, (n) => fmt(+n.replace(/,/g, '') * k)) : l.text, l.x, l.y + (1 - e) * 46); });
    x.globalAlpha = 0.75 * o; x.font = '500 30px "Wrapped Sans",sans-serif'; x.fillText(S.name ? `${S.name}’s ${PERIOD}` : `My ${PERIOD}`, 100, 170); x.textAlign = 'right'; x.fillText('Agents Wrapped', 980, 170); x.textAlign = 'left'; x.globalAlpha = 1;
  }

  // An MP4 file is boxes inside boxes. These few are all a player needs.
  const u16 = (n) => [(n >> 8) & 255, n & 255], u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255], zero = (n) => Array(n).fill(0), many = (a) => { const v = new DataView(new ArrayBuffer(a.length * 4)); a.forEach((n, i) => v.setUint32(i * 4, n)); return new Uint8Array(v.buffer); };
  const join = (...parts) => { const b = parts.map((p) => (typeof p === 'string' ? new TextEncoder().encode(p) : Uint8Array.from(p))), o = new Uint8Array(b.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of b) { o.set(p, at); at += p.length; } return o; };
  const atom = (type, ...parts) => { const b = join(...parts); return join(u32(b.length + 8), type, b); }, MATRIX = [1, 0, 0, 0, 1, 0, 0, 0, 0x4000].flatMap((n, i) => u32(i === 8 ? 0x40000000 : n * 65536));
  const tag = (t, ...parts) => { const b = join(...parts); return join([t, b.length], b); };
  function mp4(tracks, seconds) {
    const ms = Math.round(seconds * 1000), chunks = []; // half a second of picture, half a second of sound, and so on
    for (let s = 0; s < seconds + 1; s += 0.5) tracks.forEach((t, n) => { const l = t.samples.filter((x) => x.at >= s * 1e6 && x.at < (s + 0.5) * 1e6); if (l.length) chunks.push({ n, l, size: l.reduce((a, x) => a + x.data.length, 0) }); });
    const head = (base) => {
      let pos = base; const where = chunks.map((c) => { const p = pos; pos += c.size; return p; });
      return atom('moov', atom('mvhd', zero(12), u32(1000), u32(ms), u32(65536), u16(256), zero(10), MATRIX, zero(24), u32(tracks.length + 1)), ...tracks.map((t, n) => {
        const mine = chunks.map((c, i) => [c, where[i]]).filter(([c]) => c.n === n), keys = t.samples.flatMap((x, i) => (x.key ? [i + 1] : []));
        return atom('trak', atom('tkhd', u32(3), zero(8), u32(n + 1), zero(4), u32(ms), zero(12), u16(t.video ? 0 : 256), zero(2), MATRIX, u32(t.video ? FW * 65536 : 0), u32(t.video ? FH * 65536 : 0)),
          atom('mdia', atom('mdhd', zero(12), u32(t.scale), u32(t.samples.length * t.each), u16(0x55c4), zero(2)), atom('hdlr', zero(8), t.video ? 'vide' : 'soun', zero(12), t.video ? 'Picture\0' : 'Music\0'),
            atom('minf', t.video ? atom('vmhd', u32(1), zero(8)) : atom('smhd', zero(8)), atom('dinf', atom('dref', zero(4), u32(1), atom('url ', u32(1)))),
              atom('stbl', atom('stsd', zero(4), u32(1), t.entry), atom('stts', zero(4), u32(1), u32(t.samples.length), u32(t.each)), ...(t.video ? [atom('stss', zero(4), u32(keys.length), many(keys))] : []),
                atom('stsc', zero(4), u32(mine.length), many(mine.flatMap(([c], i) => [i + 1, c.l.length, 1]))), atom('stsz', zero(8), u32(t.samples.length), many(t.samples.map((x) => x.data.length))), atom('stco', zero(4), u32(mine.length), many(mine.map((x) => x[1]))))))); 
      }));
    };
    const ftyp = atom('ftyp', 'isom', u32(512), 'isomiso2avc1mp41'), base = ftyp.length + head(0).length + 8, total = chunks.reduce((n, c) => n + c.size, 8);
    return new Blob([ftyp, head(base), join(u32(total), 'mdat'), ...chunks.flatMap((c) => c.l.map((x) => x.data))], { type: 'video/mp4' });
  }
  const sample = (c, key) => { const data = new Uint8Array(c.byteLength); c.copyTo(data); return { data, at: c.timestamp, key }; };
  const rest = () => new Promise((go) => { const m = new MessageChannel(); m.port1.onmessage = () => { m.port1.close(); go(); }; m.port2.postMessage(0); });

  async function sound(scenes, seconds) {
    const how = { codec: 'mp4a.40.2', sampleRate: RATE, numberOfChannels: 2, bitrate: 160000 };
    if (S.music === 'none') return null;
    if (!window.AudioEncoder || !(await AudioEncoder.isConfigSupported(how).catch(() => ({}))).supported) return null;
    const b = await Sound.film(scenes, seconds, RATE), samples = [], loud = 1.9 / Math.max(0.1, ...[0, 1].map((c) => b.getChannelData(c).reduce((m, v) => Math.max(m, Math.abs(v)), 0))); // loud enough next to other videos, and rounded off so it never crackles
    let bad; const e = new AudioEncoder({ output: (c) => samples.push(sample(c)), error: (x) => (bad = x) }); e.configure(how);
    for (let i = 0; i < b.length; i += 4800) { const n = Math.min(4800, b.length - i), d = new Float32Array(n * 2); for (const c of [0, 1]) d.set(b.getChannelData(c).subarray(i, i + n).map((v) => Math.tanh(v * loud) * 0.86), c * n); const a = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((i / RATE) * 1e6), data: d }); e.encode(a); a.close(); }
    await e.flush(); e.close(); if (bad || !samples.length) return null; const a = [0x11, 0x90]; // AAC, 48 kHz, stereo. Browsers describe it in different ways, so this is written out
    return { samples, scale: RATE, each: 1024, entry: atom('mp4a', zero(6), u16(1), zero(8), u16(2), u16(16), zero(4), u32(RATE * 65536), atom('esds', zero(4), tag(3, u16(1), [0], tag(4, [0x40, 0x15, 0, 0, 0], u32(192000), u32(160000), tag(5, a)), tag(6, [2])))) };
  }

  return {
    board, draw,
    /** Your year as a track, as a WAV file: 16 bit stereo, one note for every day. */
    async track() {
      const b = await Sound.track(STORY.daily.slice(0, DAYS), RATE), n = b.length, out = new DataView(new ArrayBuffer(44 + n * 4)), str = (o, t) => [...t].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
      const loud = 0.9 / Math.max(0.05, ...[0, 1].map((c) => b.getChannelData(c).reduce((m, v) => Math.max(m, Math.abs(v)), 0)));
      str(0, 'RIFF'); out.setUint32(4, 36 + n * 4, true); str(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 2, true); out.setUint32(24, RATE, true); out.setUint32(28, RATE * 4, true); out.setUint16(32, 4, true); out.setUint16(34, 16, true); str(36, 'data'); out.setUint32(40, n * 4, true);
      const L = b.getChannelData(0), R = b.getChannelData(1); for (let i = 0; i < n; i++) { out.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i] * loud)) * 32767, true); out.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i] * loud)) * 32767, true); }
      return new Blob([out.buffer], { type: 'audio/wav' });
    },
    async able() { try { return !!window.VideoEncoder && (await VideoEncoder.isConfigSupported(this.how)).supported; } catch { return false; } },
    how: { codec: 'avc1.640028', width: FW, height: FH, bitrate: 6e6, framerate: FPS, avc: { format: 'avc' } },
    ready: () => Promise.all(['600 90px "Wrapped Serif"', '500 40px "Wrapped Sans"', '600 40px "Wrapped Sans"'].map((f) => document.fonts.load(f))),
    /** Makes the whole video. `on` hears how far it is, from 0 to 1. Returns the file and whether it has music. */
    async make(on = () => {}) {
      await this.ready();
      const x0 = h('canvas').getContext('2d'), scenes = board(x0), seconds = scenes.at(-1).start + scenes.at(-1).len, frames = Math.round(seconds * FPS), cv = h('canvas', { width: FW, height: FH }), x = cv.getContext('2d', { alpha: false }), last = h('canvas', { width: FW, height: FH }); api.finalCard(last, [0, C.ink, C.ivory]);
      const music = await sound(scenes, seconds), samples = []; let config, bad; const e = new VideoEncoder({ output: (c, m) => { config ||= m?.decoderConfig; samples.push(sample(c, c.type === 'key')); }, error: (b) => (bad = b) }); e.configure(this.how);
      for (let i = 0; i < frames && !bad; i++) { draw(x, scenes, i / FPS, last); const f = new VideoFrame(cv, { timestamp: Math.round((i / FPS) * 1e6), duration: Math.round(1e6 / FPS) }); e.encode(f, { keyFrame: i % (FPS * 2) === 0 }); f.close(); on(i / frames); do await rest(); while (e.encodeQueueSize > 6 && !bad); }
      if (!bad) await e.flush(); if (bad) throw bad; e.close();
      const d = config.description, avcC = new Uint8Array(d.buffer || d, d.byteOffset || 0, d.byteLength), cs = config.colorSpace || {}, P = { bt709: 1, bt470bg: 5, smpte170m: 6, 'iec61966-2-1': 13 };
      const entry = atom('avc1', zero(6), u16(1), zero(16), u16(FW), u16(FH), u32(0x480000), u32(0x480000), zero(4), u16(1), zero(32), u16(24), u16(0xffff), atom('avcC', avcC), atom('colr', 'nclx', u16(P[cs.primaries] || 1), u16(P[cs.transfer] || 1), u16(P[cs.matrix] || 1), [cs.fullRange ? 128 : 0]));
      on(1); return { file: mp4([{ video: true, samples, scale: FPS * 1000, each: 1000, entry }, ...(music ? [music] : [])], seconds), music: !!music, seconds };
    },
    /** Every chapter as a picture, and the card. */
    pictures() { const card = h('canvas', { width: FW, height: FH }); api.finalCard(card, [0, C.ink, C.ivory]); const poster = h('canvas', { width: 2480, height: 3508 }); api.poster(poster); return [['card', card], ['poster', poster], ...CHAPTERS.filter((c) => c.card && !c.last).flatMap((c) => { const q = c.q ? c.q() : {}; return c.card(q) ? [[c.id, picture(c, q, ...tone(c, q))], ...(S.shapes ? ['square', 'wide'].map((k) => [`${c.id}-${k}`, picture(c, q, ...tone(c, q), k)]) : [])] : []; })]; },
  };
})();
