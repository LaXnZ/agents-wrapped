// Moves between chapters, keeps the strips travelling, and saves pictures.
const $ = (id) => document.getElementById(id), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const art = $('art'), ctx = art.getContext('2d'), stage = $('stage'), phone = $('phone');
let W = 0, H = 0, VW = 0, VH = 0, FX = 0, FY = 0, zoom = 1, framed = false, sharp = 2, at = 0, q = {}, box, turn = 0, started = false, before = null, changed = 0, bgNow = C.ivory.slice(), bgTo = C.ivory, floods = [], hand = null, tasks = new Set(), clock0 = performance.now();

/** How wide some words are, and how big they can be. */
const ruler = h('span', { class: 'big one ruler', 'aria-hidden': 'true' }), wide = (t) => { ruler.textContent = t; return ruler.getBoundingClientRect().width / zoom / 100; };
/** The biggest size for a headline: on one line if that stays big, or else on two. */
function headSize(e, texts, max = Infinity) {
  const room_ = W - clamp(W * 0.05, 16, 40) * 2 - 2, top = Math.min(W * 0.29, H * 0.15), top2 = Math.min(W * 0.17, H * 0.092), many = texts.length > 40 ? [...texts].sort((x, y) => y.length - x.length).slice(0, 40) : texts; let z = Infinity;
  for (const t of many) {
    const one_ = room_ / wide(t); if (e.can || one_ >= W * 0.128 || !t.includes(' ')) { z = Math.min(z, one_, e.lines ? top * 0.74 : top, max); continue; }
    const w = t.split(' '); let best = 0; for (let i = 1; i < w.length; i++) { const two = [w.slice(0, i).join(' '), w.slice(i).join(' ')], k = room_ / Math.max(...two.map(wide)); if (k > best) { best = k; e.split = two.join('\n'); } } z = Math.min(z, best, top2, max / 2);
  }
  return z * 0.985;
}
/** Words take the space they need above the buttons, and the picture gets everything that is left. */
function place(ch) {
  const x = clamp(W * 0.05, 16, 40), w = W - x * 2, words = stage.querySelector('.words'); let y = 62, end = H * 0.5;
  if (words) {
    words.append(ruler); words.style.height = ''; const need = () => Math.max(0, ...[...words.children].filter((e) => !/fixed|absolute/.test(getComputedStyle(e).position)).map((e) => e.offsetTop + e.offsetHeight)) + 4; const head = words.querySelector('.big'), most = (H - 148) * (ch.tiny ? 0.86 : H < 620 ? 0.64 : 0.6);
    for (const e of words.querySelectorAll('.tail')) if (e.can) { e.style.minHeight = ''; const was = [...e.childNodes], l = [...e.can].sort((a, b) => b.length - a.length).slice(0, 4); let tall = e.offsetHeight; for (const t of l) { e.textContent = t; tall = Math.max(tall, e.offsetHeight); } e.replaceChildren(...was); e.style.minHeight = tall + 'px'; }
    if (head) { head.style.minHeight = ''; if (!head.can) { head.first ||= head.textContent; if (head.now) head.textContent = head.first; } let z = headSize(head, head.can || [head.first]); head.style.fontSize = z + 'px'; for (let i = 0; i < 8 && need() > most && z > 30; i++) head.style.fontSize = (z *= 0.93) + 'px'; head.slot = Math.ceil(head.getBoundingClientRect().height / zoom); head.style.minHeight = head.slot + 'px'; if (head.now) api.head(head, head.now); }
    const tall = Math.min(need(), most); words.style.height = tall + 'px'; end = 64 + words.offsetTop - clamp(H * 0.018, 8, 20); ruler.remove(); ch.laid?.(q);
  }
  const h_ = end - y; return fill(ch, { x, y, w, h: h_, k: 1, cx: x + w / 2, cy: y + h_ / 2, r: Math.min(w, h_) / 2, W, H }, { ...q, ...(ch.fit && ch.card(q)?.q) });
}
/** The story is always a tall 9:16 picture. On a phone it fills the screen, and anywhere wider it sits in the middle. */
function size() {
  VW = innerWidth; VH = innerHeight; framed = VW / VH > 0.6; const gap = framed && VH > 700 ? 20 : 0, d = Math.min(sharp, devicePixelRatio || 1, Math.sqrt(5.2e6 / (VW * VH)));
  H = VH - gap * 2; W = framed ? Math.round((H * 9) / 16) : VW; zoom = framed && H < 568 ? H / 568 : 1; FX = (VW - W) / 2; FY = (VH - H) / 2; W /= zoom; H /= zoom;
  const px = phone.style; px.width = W + 'px'; px.height = H + 'px'; px.transform = `translate(${FX}px,${FY}px) scale(${zoom})`; document.body.classList.toggle('framed', framed);
  art.width = Math.round(VW * d); art.height = Math.round(VH * d); ctx.setTransform(d, 0, 0, d, 0, 0);
  const s = document.documentElement.style; s.setProperty('--fw', W * zoom + 'px'); s.setProperty('--fh', H * zoom + 'px'); box = place(CHAPTERS[at]);
  for (const [k, v] of [['ax', box.x], ['ay', box.y], ['aw', box.w], ['ah', box.h], ['ar', box.r]]) s.setProperty('--' + k, v + 'px');
}
/** A few big sheets of paper under the story, almost the same colour as it. They never move. */
function behind(bg, dark) {
  const far = dark ? C.ivory : C.ink, w = W * zoom, h_ = H * zoom, edge = dark ? 0.075 : 0.11; ctx.fillStyle = rgb(mix(bg, far, edge)); ctx.fillRect(0, 0, VW, VH);
  for (const [i, [wide, turn_]] of [[3.1, -0.05], [2.25, 0.035], [1.5, -0.022]].entries()) { ctx.save(); ctx.translate(VW / 2, VH / 2); ctx.rotate(turn_); ctx.fillStyle = rgb(mix(bg, far, edge * (0.8 - i * 0.2))); ctx.beginPath(); ctx.roundRect((-w * wide) / 2, -h_ * 0.75, w * wide, h_ * 1.5, 8); ctx.fill(); ctx.restore(); }
}
const frameClip = () => { ctx.beginPath(); framed ? ctx.roundRect(FX, FY, W * zoom, H * zoom, 8) : ctx.rect(0, 0, VW, VH); };
/** The empty page in one colour: the sides, then the frame. */
function ground(bg, dark) { if (framed) behind(bg, dark); ctx.fillStyle = rgb(bg); frameClip(); ctx.fill(); }
/** A new colour pours in from where you pressed. */
function flooding(f, ms) {
  const k = clamp((ms - f.t0) / 1500); ctx.save(); ctx.clip(pour(f, k, VW, VH)); ground(f.c, f.dark); ctx.restore(); return k >= 1;
}

/** A strip on its way, `u` seconds after it set off. Each leaves at its own moment and is carried by a current. */
function carry(a, to, i, u, t, cx, wide) {
  const k = clamp((u * 1000 - noise(i) * 260 - Math.abs(a[0] - cx) * 0.35) / 1150); if (k >= 1) return to;
  const e = 1 - (1 - k) ** 3.2, sway = Math.sin(k * PI) * Math.min(wide, 900) * (wide > 500 ? 0.07 : 0.09), fa = Math.sin(a[0] * 0.011 + t * 1.3) * 1.9 + Math.cos(a[1] * 0.009 - t) * 1.7, ox = Math.cos(fa) * sway, oy = Math.sin(fa) * sway, r = [0, 1, 2, 3, 4, 5].map((j) => lerp(a[j], to[j], e) + (j > 3 ? 0 : j % 2 ? oy : ox)); r.push(mix(a[6], to[6], e), lerp(a[7], to[7], e)); return r;
}
const strip = (i, t) => {
  const to = CHAPTERS[at].art(i, box, t, q); if (!before) return to;
  return carry(before[i], to, i, t - changed / 1000, t, box.cx, Math.min(W, 460));
};
const fg = () => (document.body.classList.contains('dark') ? rgb(C.ivory) : rgb(C.ink));
let then = 0, slow = 0;
function frame(now) {
  const ms = now - clock0, t = (still ? 4000 : ms) / 1000, dt = (ms - then) / 1000; then = ms;
  // If the computer can't keep up, draw fewer pixels before anything starts to stutter.
  slow = slow * 0.97 + Math.min(dt, 0.2) * 0.03; if (slow > 0.023 && ms > 2500 && Math.min(sharp, devicePixelRatio || 1) > 1) { sharp = Math.max(1, Math.min(sharp, devicePixelRatio || 1) * 0.75); slow = 0.016; size(); }
  for (const j of tasks) { const k = still ? 1 : clamp((ms - j.t0) / j.len); j.fn(ease(k)); if (j.beeps && Math.floor(k * (j.beeps / 80)) !== j.b && k < 1) { j.b = Math.floor(k * (j.beeps / 80)); Sound.count(k); } if (k >= 1) { tasks.delete(j); j.done(true); } }
  const dark = document.body.classList.contains('dark'); if (!floods.length) bgNow = still ? bgTo : mix(bgNow, bgTo, 0.09);
  ground(bgNow, floods[0] ? floods[0].was : dark); for (const f of [...floods]) if (flooding(f, ms)) { bgNow = f.c.slice(); floods.splice(0, floods.indexOf(f) + 1); if (floods[0]) floods[0].was = f.dark; }
  ctx.save(); frameClip(); ctx.clip(); ctx.translate(FX, FY); ctx.scale(zoom, zoom);
  const ch = CHAPTERS[at], m = pointer(dt, ch);
  paint(ctx, (i) => (still ? ch.art(i, box, t, q) : Touch.move(ch.touch, i, strip(i, ms / 1000), m, box, q, Math.min(dt, 1 / 40))));
  const o = ch.over, a = still ? 1 : clamp((ms - changed - 900) / 400); if (o && a) { ctx.globalAlpha = a; o(ctx, box, q, fg()); } ctx.restore();
  requestAnimationFrame(frame);
}

const api = {
  /** Runs fn(0 to 1) over some time. Stops when you leave the chapter. */
  run: (len, fn, beeps = 0) => new Promise((done) => tasks.add({ len, fn, beeps, b: 0, done, t0: performance.now() - clock0 + (tasks.size || performance.now() - clock0 - changed > 900 ? 0 : 450) })),
  /** Changes the colour. A chapter floods in, and `soft` is for things you drag, like the clock. */
  bg(c, dark = false, soft = false) {
    const was = document.body.classList.contains('dark'), ms = performance.now() - clock0; bgTo = c; document.body.classList.toggle('dark', dark); document.querySelector('meta[name=theme-color]').content = rgb(c); document.documentElement.style.backgroundColor = rgb(c);
    if (still || soft || !started) { if (soft) floods.length = 0; return; }
    const [x, y] = hand || [VW / 2, FY + (box.y + box.h) * zoom]; floods.push({ c, dark, was, x, y, t0: ms, seed: noise(turn) * 9 }); if (floods.length > 4) { bgNow = floods[0].c.slice(); floods.shift(); }
  },
  /** Puts a new headline in the same place, as big as that place allows. */
  head(e, text) { const loose = !ruler.isConnected; if (loose) stage.firstElementChild.append(ruler); e.now = text; e.split = text; e.style.fontSize = headSize(e, [text], e.slot * (e.can ? 0.88 : 0.96)) + 'px'; e.textContent = e.split; if (loose) ruler.remove(); },
  /** The chapter got what it asked for. */
  did() { const ch = CHAPTERS[at]; if (!todo(ch.id)) return; did.add(ch.id); Sound.land(); q.tell?.(); ch.act.end?.(api, q); button(); },
  /** Changes the picture, and the strips travel to the new one. */
  morph(fn) { const ms = performance.now() - clock0; before = Array.from({ length: STRIPS }, (_, i) => (still ? CHAPTERS[at].art(i, box, 4, q) : strip(i, ms / 1000))); fn(); box = place(CHAPTERS[at]); changed = ms; },
  /** Changes what the main button asks for next. */
  next: (a) => todo(CHAPTERS[at].id) && button(a),
  start() { started = true; Sound.start(); document.body.classList.add('going'); go(1); },
  save: (canvas, name) => canvas.toBlob((blob) => hand_(blob, `${name}.png`), 'image/png'),
  /** The poster: your spark big on cream paper, to print. Drawn at 1240 by 1754 and scaled to the canvas. */
  poster(cv) {
    const x = cv.getContext('2d'), k = cv.width / 1240, M = 96; x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = rgb(C.ivory); x.fillRect(0, 0, 1240, 1754);
    const b = fill({ fit: true, art: (i, u) => A.spark(i, u, 0, { still: true }) }, { x: M, y: 170, w: 1240 - M * 2, h: 1080, W: 1240, H: 1754 }, {}); paint(x, (i) => A.spark(i, b, 0, { still: true }), 2);
    const write = (t, px, py, sz, f = 'Serif', w = 600, o = 1, al = 'left') => { x.globalAlpha = o; x.font = `${w} ${sz}px "Wrapped ${f}",Georgia,serif`; x.textAlign = al; x.fillStyle = rgb(C.ink); x.fillText(t, px, py); x.globalAlpha = 1; };
    write(S.name ? `${S.name}’s ${PERIOD}` : `My ${PERIOD}`, M, 118, 44); write('Agents Wrapped', 1240 - M, 118, 30, 'Sans', 500, 0.7, 'right');
    let z = 108; do { x.font = `600 ${z}px "Wrapped Serif"`; z -= 4; } while (x.measureText(S.persona.name).width > 1240 - M * 2 && z > 50); write(S.persona.name, M, 1380, z + 4);
    let y = 30; do { x.font = `500 ${y}px "Wrapped Sans"`; y -= 1; } while (x.measureText(S.persona.line).width > 1240 - M * 2 && y > 18); write(S.persona.line, M, 1440, y + 1, 'Sans', 500, 0.8);
    [[fmt(S.prompts), 'messages'], [fmt(S.active), 'days together'], [fmt(S.hours), 'hours, at least'], [fmt(S.words), 'words written']].forEach(([v, l], i) => { const px = M + i * 262; write(v, px, 1580, 58); write(l, px, 1618, 24, 'Sans', 500, 0.75); });
    write('One strip of paper for every day. github.com/LaXnZ/agents-wrapped', M, 1700, 22, 'Sans', 500, 0.6);
    x.setTransform(1, 0, 0, 1, 0, 0);
  },
  finalCard(cv, [, bg, ink]) {
    const x = cv.getContext('2d'), M = 84, dark = ink === C.ivory; x.fillStyle = rgb(bg); x.fillRect(0, 0, 1080, 1920);
    const b = fill({ fit: true, art: (i, u) => A.spark(i, u, 0, { still: true }) }, { x: M, y: 170, w: 1080 - M * 2, h: 900, W: 1080, H: 1920 }, {}); paint(x, (i) => A.spark(i, b, 0, { still: true, colour: BOLD.includes(bg) ? (i % 7 < 2 ? C.ivory : C.ink) : undefined }), 2);
    const write = (t, px, py, sz, f = 'Serif', w = 600, o = 1, al = 'left') => { x.globalAlpha = o; x.font = `${w} ${sz}px "Wrapped ${f}",Georgia,serif`; x.textAlign = al; x.textBaseline = 'alphabetic'; x.fillStyle = rgb(ink); x.fillText(t, px, py); x.globalAlpha = 1; return x.measureText(t).width; };
    write(S.name ? `${S.name}’s ${PERIOD}` : `My ${PERIOD}`, M, 118, 46); write('Agents Wrapped', 1080 - M, 118, 34, 'Sans', 500, 0.8, 'right');
    let z = 132; do { x.font = `600 ${z}px "Wrapped Serif"`; z -= 4; } while (x.measureText(S.persona.name).width > 1080 - M * 2 && z > 60); write(S.persona.name, M, 1210, z + 4);
    const facts = [[fmt(S.prompts), 'messages'], [fmt(S.active), 'days together'], [fmt(S.hours), 'hours, at least'], [fmt(S.words), 'words written'], S.models[0] ? [S.models[0].name, 'top model'] : [hourName(S.clock.indexOf(Math.max(...S.clock))), 'busiest hour'], S.agents.length > 1 ? [fmt(S.agents.length), 'agents'] : [fmt(S.streak.days), 'days in a row']];
    facts.forEach(([v, k], i) => { const px = M + (i % 2) * 470, py = 1372 + ((i / 2) | 0) * 160; let s = 78; do { x.font = `600 ${s}px "Wrapped Serif"`; s -= 2; } while (x.measureText(v).width > 430 && s > 30); write(v, px, py, s + 2); write(k, px, py + 44, 32, 'Sans', 500, dark ? 0.8 : 0.85); });
    write('github.com/LaXnZ/agents-wrapped', M, 1850, 28, 'Sans', 500, 0.75);
  },
};
/** Gives a file to the person: the share sheet on a phone, the downloads folder anywhere else. */
async function hand_(blob, name) {
  const file = new File([blob], name, { type: blob.type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const url = URL.createObjectURL(blob), a = h('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); tell('Saved to your downloads');
}
/** Lays out a few words, a headline and a few more words for a picture. Returns each line with its place. */
function setWords(x, c, M, end, wide) {
  const wrap = (t, font) => { x.font = font; const o = ['']; for (const w of t.split(' ')) { const l = o.at(-1), n = l ? l + ' ' + w : w; if (l && x.measureText(n).width > wide) o.push(w); else o[o.length - 1] = n; } return o; }, sans = (z) => `500 ${z}px "Wrapped Sans",sans-serif`, lines = [];
  let y = 0, z = 250, ls; for (const text of wrap(c.lead, sans(46))) { lines.push({ text, x: M, y, font: sans(46) }); y += 58; }
  const serif = () => `600 ${z}px "Wrapped Serif",Georgia,serif`, over = (n) => ls.length > n || ls.some((l) => x.measureText(l).width > wide);
  do { z -= 3; ls = wrap(c.big, serif()); } while (z > 118 && over(1)); if (over(1)) { z = 172; do { z -= 3; ls = wrap(c.big, serif()); } while (z > 84 && over(2)); } // one line is nicer, if it stays big
  y += z * 0.72; for (const text of ls) { lines.push({ text, x: M, y, font: serif(), big: true }); y += z * 0.98; } y -= z * 0.98 - 46 - z * 0.24;
  for (const text of wrap(c.tail, sans(44))) { y += 22; lines.push({ text, x: M, y, font: sans(44) }); y += 36; }
  const down = end - lines.at(-1).y; for (const l of lines) l.y += down; return lines;
}
/** The space above those words, for the artwork. */
const above = (lines, M, top) => { const h_ = lines[0].y - 100 - top, w = 1080 - M * 2; return { x: M, y: top, w, h: h_, cx: 540, cy: top + h_ / 2, r: Math.min(w, h_) / 2, k: 2.3, W: 1080, H: 1920 }; };
/** One chapter as a picture to share. */
/** A chapter as a picture: tall for stories (1080 by 1920), square for feeds, or wide for slides and X. */
function picture(ch, q, bg, dark, shape = 'tall') {
  const [CW, CH] = { tall: [1080, 1920], square: [1080, 1080], wide: [1920, 1080] }[shape], c = ch.card(q), cv = h('canvas', { width: CW, height: CH }), x = cv.getContext('2d'), ink = rgb(dark ? C.ivory : C.ink), M = 84, st = { ...q, ...('p' in q && { p: 1 }), ...c.q };
  let lines, b;
  if (shape === 'wide') { lines = setWords(x, c, 1000, 840, 836); const w = 830, hh = 900; b = fill(ch, { x: M, y: 90, w, h: hh, cx: M + w / 2, cy: 90 + hh / 2, r: Math.min(w, hh) / 2, k: 2.1, W: CW, H: CH }, st); }
  else { lines = setWords(x, c, M, CH - 185, 912); const top = shape === 'square' ? 70 : 110, hh = Math.max(200, lines[0].y - 100 - top), w = 1080 - M * 2; b = fill(ch, { x: M, y: top, w, h: hh, cx: 540, cy: top + hh / 2, r: Math.min(w, hh) / 2, k: shape === 'square' ? 1.7 : 2.3, W: CW, H: CH }, st); }
  x.fillStyle = rgb(bg); x.fillRect(0, 0, CW, CH); paint(x, (i) => ch.art(i, b, 4, st), 2); ch.over?.(x, b, st, ink); ch.poster?.(x, b, 1);
  x.fillStyle = ink; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; for (const l of lines) { x.font = l.font; x.fillText(l.text, l.x, l.y); }
  x.globalAlpha = 0.75; x.font = '500 28px "Wrapped Sans",sans-serif'; x.fillText(S.name ? `${S.name}\u2019s ${PERIOD}` : `My ${PERIOD}`, shape === 'wide' ? 1000 : M, CH - 70); x.textAlign = 'right'; x.fillText('Agents Wrapped', CW - M, CH - 70); return cv;
}
const saveChapter = () => { const ch = CHAPTERS[at]; api.save(picture(ch, q, bgTo, document.body.classList.contains('dark')), `agents-wrapped-${FILE}-${ch.id}`); };
let filming = false;
async function saveFilm(button) {
  if (filming) return; if (!(await Film.able())) return tell('This browser can’t make videos. Try Chrome or Edge.');
  filming = true; button.setAttribute('aria-busy', 'true'); const back_ = (n, t) => button.isConnected && say(button, n, t); back_('film', 'Making 0%'); await new Promise((r) => setTimeout(r, 50));
  try { const f = await Film.make((k) => { const t = `Making ${Math.floor(k * 100)}%`; if (button.lastChild.data !== t) back_('film', t); }); await hand_(f.file, `agents-wrapped-${FILE}.mp4`); if (!f.music) tell('Saved, without music. Chrome can add it.'); } catch { tell('That didn’t work. Try Chrome or Edge.'); }
  filming = false; button.removeAttribute('aria-busy'); back_('film', 'Save video');
}

// Every chapter asks for something first. The main button does it, and so does a hand on the artwork.
// When it is done the button turns into Next. Chapters you have done stay open until you play again.
const did = new Set(), todo = (id) => !did.has(id) && !!CHAPTERS.find((c) => c.id === id)?.act, act = () => (todo(CHAPTERS[at].id) ? CHAPTERS[at].act : null);
function button(a = act()) {
  const b = $('next'), ch = CHAPTERS[at]; b.replaceChildren(...(a ? [icon(a.icon), h('span', null, a.label)] : [h('span', null, ch.last ? 'Play again' : 'Next'), icon(ch.last ? 'again' : 'next')])); document.body.classList.toggle('todo', !!act()); $('keep').hidden = !ch.card || !ch.card(q);
}
/** Before it is done, the words ask instead of tell. They use the same room, so nothing moves later. */
function ask(words, a) {
  const [l, b, t] = a.ask, e = (c) => words.querySelector(c), head = e('.big'), answer = head?.textContent.replace('\n', ' '), was = [[e('.lead'), l], [e('.tail'), t]].filter((x) => x[1] && x[0]).map(([el, text]) => { const nodes = [...el.childNodes]; el.textContent = text; return () => el.replaceChildren(...nodes); });
  words.classList.add('wait'); if (b) api.head(head, b); q.tell = () => { for (const f of was) f(); if (b) api.head(head, answer); words.classList.remove('wait'); };
}
/** Does what the chapter asks for. */
function perform() {
  const a = act(); if (!a || q.busy) return; if (a.run) return a.run(api, q);
  q.busy = true; const k0 = q.k || 0; api.run(Math.max(350, a.len * (1 - k0)), (k) => a.step(api, q, (q.k = k0 + (1 - k0) * k)), 30).then((d) => { if (d) { q.busy = false; api.did(); } });
}
/** The same thing by hand: every bit you drag brings it a bit closer. */
function scrub(x, y) {
  const a = act(), l = held.last || [x, y]; held.last = [x, y]; if (!a?.step || q.busy) return; const dx = x - l[0], dy = y - l[1], d = a.axis === 'y' ? -dy / (box.h * 0.75) : a.axis === 'x' ? dx / (box.w * 0.85) : Math.hypot(dx, dy) / (box.w * 1.9), k = clamp((q.k || 0) + d);
  if (((k * 26) | 0) !== (((q.k || 0) * 26) | 0)) Sound.count(k); q.k = k; a.step(api, q, k); if (k >= 1) api.did();
}
/** Trying to go on too early makes the button light up. */
const remind = () => { const b = $('next'); b.classList.remove('look'); void b.offsetWidth; b.classList.add('look'); };

let telling; const tell = (t) => { $('say').replaceChildren(icon('check'), t); $('say').classList.add('on'); clearTimeout(telling); telling = setTimeout(() => $('say').classList.remove('on'), 2400); };

function show(n, first = false) {
  const ms = performance.now() - clock0; if (!first) before = Array.from({ length: STRIPS }, (_, i) => (still ? CHAPTERS[at].art(i, box, 4, q) : strip(i, ms / 1000)));
  for (const j of tasks) j.done(false); tasks.clear(); at = n; changed = ms; const ch = CHAPTERS[at], id = ++turn; q = ch.q ? ch.q() : {}; Sound.mood(ch.mood || {});
  const words = h('section', { class: `words is-${ch.id}${ch.tiny ? ' tiny' : ''}`, 'aria-label': ch.title }, ch.body(api, q)); [...words.children].forEach((e, i) => e.style.setProperty('--i', String(i))); stage.replaceChildren(words); size(); api.bg(...(act()?.bg || [ch.bg, ch.dark]));
  button(); if (act()?.ask) ask(words, act()); $('back').disabled = at === 0; setTimeout(() => words.classList.toggle('scrolls', words.scrollHeight > words.clientHeight + 3), still ? 0 : 1300); [...$('track').children].forEach((e, i) => e.classList.toggle('on', i <= at));
  stage.classList.toggle('grab', !!ch.drag || !!act()?.step); if (!first) { Sound.turn(); stage.focus({ preventScroll: true }); } hand = null;
  setTimeout(() => { if (id !== turn) return; ch.begin?.(api, q); if (act() || !ch.act) return; if (ch.act.step) api.run(Math.min(1500, ch.act.len), (k) => ch.act.step(api, q, k)).then((d) => d && ch.act.end?.(api, q)); else ch.act.again?.(api, q); }, still ? 0 : 60);
}
/** Remembers where you pressed, so the colour starts there. */
addEventListener('pointerdown', (e) => { hand = [e.clientX, e.clientY]; }, true);
addEventListener('click', (e) => { if (e.clientX || e.clientY) hand = [e.clientX, e.clientY]; }, true);
// Where the pointer is, in the picture's own measure. A finger counts only while it is down.
const seen = { x: 0, y: 0, on: false }, m_ = { x: 0, y: 0, px: 0, py: 0, on: 0, book: -1 }; let held = null;
addEventListener('pointermove', (e) => { [seen.x, seen.y] = spot(e); seen.on = !e.target.closest?.('button,input,dialog'); }, { passive: true });
addEventListener('pointerdown', (e) => { [seen.x, seen.y] = spot(e); if (!m_.on) { m_.x = m_.px = seen.x; m_.y = m_.py = seen.y; } seen.on = true; });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (e.pointerType !== 'mouse') seen.on = false; }); document.addEventListener('pointerleave', () => (seen.on = false));
function pointer(dt, ch) {
  const inside = seen.on && ch.touch && seen.x > box.x - 24 && seen.x < box.x + box.w + 24 && seen.y > box.y - 10 && seen.y < box.y + box.h + 12, k = 1 - Math.exp(-dt * 16);
  if (inside && m_.on < 0.02) { m_.x = seen.x; m_.y = seen.y; } m_.px = m_.x; m_.py = m_.y; m_.x += (seen.x - m_.x) * k; m_.y += (seen.y - m_.y) * k; m_.on += ((inside ? 1 : 0) - m_.on) * (1 - Math.exp(-dt * 9));
  m_.book = ch.book ? ch.book(q, box, m_.x) : -1; ch.tick?.(q, box, m_, dt); return m_;
}

const go = (d) => { if (!started && d > 0) return api.start(); const n = at + d; if (n < 0) return; if (d > 0 && act()) return remind(); if (n >= CHAPTERS.length) did.clear(); show(n >= CHAPTERS.length ? 0 : n); };

$('next').onclick = () => (act() ? perform() : go(1)); $('back').onclick = () => go(-1); $('keep').onclick = saveChapter;
Sound.style(S.music); if (S.music === 'none') { const b = $('sound'); b.classList.add('off'); b.title = 'Turn the sound on'; b.setAttribute('aria-label', b.title); }
$('sound').onclick = () => { const on = Sound.toggle(), b = $('sound'); b.classList.toggle('off', !on); b.title = `Turn the sound ${on ? 'off' : 'on'}`; b.setAttribute('aria-label', b.title); };
const all = $('all');
$('menu').onclick = () => { all.replaceChildren(h('div', { class: 'top' }, h('h2', null, 'All chapters'), h('button', { type: 'button', class: 'shut', 'aria-label': 'Close', title: 'Close', onclick: () => all.close() }, icon('shut'))), h('ol', null, CHAPTERS.map((c, i) => { const b = h('button', { type: 'button', 'aria-current': i === at ? 'true' : undefined, onclick: () => { all.close(); started = true; document.body.classList.add('going'); Sound.start(); show(i); } }, icon(c.icon), h('span', null, c.title)); b.style.setProperty('--c', rgb(c.bg)); b.classList.toggle('dark', !!c.dark); return h('li', null, b); }))); all.showModal(); };
all.addEventListener('click', (e) => e.target === all && all.close());

addEventListener('keydown', (e) => {
  if (all.open || e.metaKey || e.ctrlKey || e.altKey) return; const on = document.activeElement, inField = on?.matches?.('input'), inBtn = on?.matches?.('button');
  if ((!inField && ['ArrowRight', 'ArrowDown'].includes(e.key)) || e.key === 'PageDown' || (e.key === ' ' && !inBtn && !inField)) { e.preventDefault(); started && act() ? perform() : go(1); }
  else if ((!inField && ['ArrowLeft', 'ArrowUp'].includes(e.key)) || e.key === 'PageUp') { e.preventDefault(); go(-1); }
  else if (e.key === 'm') $('sound').click();
});
let wheel = 0; addEventListener('wheel', (e) => { const el = e.target.closest?.('.words'); if (all.open || (el && el.scrollHeight > el.clientHeight + 4)) return; if (Math.abs(e.deltaY) > 24 && performance.now() - wheel > 1100) { wheel = performance.now(); go(Math.sign(e.deltaY)); } }, { passive: true });

// Dragging on the artwork turns the dial, the spark or the clock. Anywhere else, a swipe changes the chapter.
const spot = (e) => { const r = phone.getBoundingClientRect(); return [(e.clientX - r.left) / zoom, (e.clientY - r.top) / zoom]; };
stage.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button,input,a')) return; const [x, y] = spot(e), d = Math.hypot(x - box.cx, y - box.cy), ch = CHAPTERS[at], inArt = act()?.step ? y < box.y + box.h + 12 : ch.drag && (['kinds', 'words', 'squares'].includes(ch.id) ? x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h : d < box.r * 1.1);
  held = { x: e.clientX, y: e.clientY, art: inArt, asked: !!act()?.step, id: e.pointerId, touch: e.pointerType !== 'mouse' }; if (inArt) { stage.setPointerCapture(e.pointerId); if (act()?.step) scrub(x, y); else ch.drag?.(q, box, x, y, api); }
});
stage.addEventListener('pointermove', (e) => { if (held?.art && e.pointerId === held.id) { if (held.asked) scrub(...spot(e)); else CHAPTERS[at].drag?.(q, box, ...spot(e), api); } });
stage.addEventListener('pointerup', (e) => { if (held?.art) CHAPTERS[at].drop?.(q); if (held && !held.art && held.touch) { const dy = e.clientY - held.y, dx = e.clientX - held.x, el = e.target.closest?.('.words'), scrolls = el && el.scrollHeight > el.clientHeight + 4; if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1); else if (!scrolls && Math.abs(dy) > 56) go(dy < 0 ? 1 : -1); } held = null; });
stage.addEventListener('pointercancel', () => { if (held?.art) CHAPTERS[at].drop?.(q); held = null; });

addEventListener('click', () => started && Sound.start()); // for a page that was opened in the middle
document.fonts?.ready.then(size); addEventListener('resize', size);
$('track').append(...CHAPTERS.map(() => h('i')));
document.fonts.ready.then(() => { size(); const n = CHAPTERS.findIndex((c) => '#' + c.id === location.hash); if (n > 0) { started = true; document.body.classList.add('going'); } show(Math.max(0, n), true); requestAnimationFrame((t) => { clock0 = t; changed = 0; frame(t); }); });
