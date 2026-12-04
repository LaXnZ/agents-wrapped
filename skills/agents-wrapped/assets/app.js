// Moves between chapters, keeps the strips travelling, and saves pictures.
const $ = (id) => document.getElementById(id), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const art = $('art'), ctx = art.getContext('2d'), stage = $('stage'), phone = $('phone');
let W = 0, H = 0, VW = 0, VH = 0, FX = 0, FY = 0, zoom = 1, framed = false, sharp = 2, at = 0, q = {}, box, turn = 0, started = false, before = null, changed = 0, bgNow = C.ivory.slice(), bgTo = C.ivory, floods = [], hand = null, tasks = new Set(), clock0 = performance.now();

/** The artwork sits on top and the words below it. */
function place(ch) {
  const x = clamp(W * 0.05, 16, 40), y = 64, w = W - x * 2, h_ = (H - 64 - 84) * (ch.tiny ? 0.16 : H < 680 ? 0.4 : 0.5);
  return { x, y, w, h: h_, k: 1, cx: x + w / 2, cy: y + h_ / 2, r: Math.min(w, h_) / 2, W, H };
}
/** The story is always a tall 9:16 picture. On a phone it fills the screen, and anywhere wider it sits in the middle. */
function size() {
  VW = innerWidth; VH = innerHeight; framed = VW / VH > 0.6; const gap = framed && VH > 700 ? 20 : 0, d = Math.min(sharp, devicePixelRatio || 1, Math.sqrt(5.2e6 / (VW * VH)));
  H = VH - gap * 2; W = framed ? Math.round((H * 9) / 16) : VW; zoom = framed && H < 568 ? H / 568 : 1; FX = (VW - W) / 2; FY = (VH - H) / 2; W /= zoom; H /= zoom;
  const px = phone.style; px.width = W + 'px'; px.height = H + 'px'; px.transform = `translate(${FX}px,${FY}px) scale(${zoom})`; document.body.classList.toggle('framed', framed);
  art.width = Math.round(VW * d); art.height = Math.round(VH * d); ctx.setTransform(d, 0, 0, d, 0, 0); Water.size(VW, VH, art.width, art.height, still);
  box = place(CHAPTERS[at]); const s = document.documentElement.style; s.setProperty('--fw', W * zoom + 'px'); s.setProperty('--fh', H * zoom + 'px');
  for (const [k, v] of [['ax', box.x], ['ay', box.y], ['aw', box.w], ['ah', box.h], ['ar', box.r]]) s.setProperty('--' + k, v + 'px');
}
/** Your year again, enormous, behind the frame. It gives a push each time a chapter turns. */
function behind(bg, dark, t, ms) {
  const far = dark ? C.ivory : C.ink, ground = mix(bg, far, dark ? 0.06 : 0.12), R = Math.hypot(VW, VH) / 2, tone = [mix(ground, far, dark ? 0.05 : 0.07), mix(ground, bg, 0.55)], spin = t * 0.012 + (turn - 1) * 0.16 + (still ? 0 : 0.16 * out((ms - changed) / 1600));
  ctx.fillStyle = rgb(ground); ctx.fillRect(0, 0, VW, VH);
  for (const j of [0, 1]) { ctx.fillStyle = rgb(tone[j]); ctx.beginPath(); for (let i = j; i < DAYS; i += 2) { const a = (i / DAYS) * TAU + spin, v = Math.min(1, Math.sqrt(STORY.daily[i] / BUSY)), r = R * (0.42 + 0.6 * v), g = (TAU / DAYS) * 0.82; ctx.moveTo(VW / 2, VH / 2); ctx.lineTo(VW / 2 + Math.cos(a - g) * r, VH / 2 + Math.sin(a - g) * r); ctx.lineTo(VW / 2 + Math.cos(a + g) * r, VH / 2 + Math.sin(a + g) * r); } ctx.fill(); }
}
const frameClip = () => { ctx.beginPath(); framed ? ctx.roundRect(FX, FY, W * zoom, H * zoom, 8) : ctx.rect(0, 0, VW, VH); };
/** The empty page in one colour: the sides, then the frame. */
function ground(bg, dark, t, ms) { if (framed) behind(bg, dark, t, ms); ctx.fillStyle = rgb(bg); frameClip(); ctx.fill(); }
/** A new colour spreads from where you pressed, with an edge like spilled water. */
function flooding(f, t, ms) {
  const k = clamp((ms - f.t0) / 1250), R = Math.hypot(Math.max(f.x, VW - f.x), Math.max(f.y, VH - f.y)) * 1.25 * (1 - (1 - k) ** 2.4); ctx.save(); ctx.beginPath();
  for (let i = 0; i <= 90; i++) { const a = (i / 90) * TAU, w = 1 + (Math.sin(a * 3 + f.seed + t * 2.1) * 0.07 + Math.sin(a * 5 - t * 2.7 + f.seed) * 0.045 + Math.sin(a * 9 + t * 3.3) * 0.018) * (1 - k * 0.5), x = f.x + Math.cos(a) * R * w, y = f.y + Math.sin(a) * R * w; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.clip(); ground(f.c, f.dark, t, ms); ctx.restore(); return k >= 1;
}

const strip = (i, t) => {
  const to = CHAPTERS[at].art(i, box, t, q); if (!before) return to;
  // Each strip leaves at its own moment and is carried by a current on the way.
  const a = before[i], k = clamp((t * 1000 - changed - noise(i) * 260 - Math.abs(a[0] - box.cx) * 0.35) / 1150); if (k >= 1) return to;
  const e = 1 - (1 - k) ** 3.2, sway = Math.sin(k * PI) * Math.min(W, 460) * 0.16, fa = Math.sin(a[0] * 0.011 + t * 1.3) * 1.9 + Math.cos(a[1] * 0.009 - t) * 1.7, ox = Math.cos(fa) * sway, oy = Math.sin(fa) * sway, r = [0, 1, 2, 3, 4, 5].map((j) => lerp(a[j], to[j], e) + (j > 3 ? 0 : j % 2 ? oy : ox)); r.push(mix(a[6], to[6], e), lerp(a[7], to[7], e)); return r;
};
const fg = () => (document.body.classList.contains('dark') ? rgb(C.ivory) : rgb(C.ink));
let then = 0, slow = 0;
function frame(now) {
  const ms = now - clock0, t = (still ? 4000 : ms) / 1000, dt = (ms - then) / 1000; then = ms;
  // If the computer can't keep up, draw fewer pixels before anything starts to stutter.
  slow = slow * 0.97 + Math.min(dt, 0.2) * 0.03; if (slow > 0.023 && ms > 2500) { const now_ = Math.min(sharp, devicePixelRatio || 1); if (now_ > 1) { sharp = Math.max(1, now_ * 0.75); size(); } else if (slow > 0.03) Water.stop(); slow = 0.016; }
  for (const j of tasks) { const k = still ? 1 : clamp((ms - j.t0) / j.len); j.fn(ease(k)); if (j.beeps && Math.floor(k * (j.beeps / 80)) !== j.b && k < 1) { j.b = Math.floor(k * (j.beeps / 80)); Sound.count(k); } if (k >= 1) { tasks.delete(j); j.done(true); } }
  const dark = document.body.classList.contains('dark'); if (!floods.length) bgNow = still ? bgTo : mix(bgNow, bgTo, 0.09);
  ground(bgNow, floods[0] ? floods[0].was : dark, t, ms); for (const f of [...floods]) if (flooding(f, t, ms)) { bgNow = f.c.slice(); floods.splice(0, floods.indexOf(f) + 1); if (floods[0]) floods[0].was = f.dark; }
  ctx.save(); frameClip(); ctx.clip(); ctx.translate(FX, FY); ctx.scale(zoom, zoom);
  paint(ctx, (i) => (still ? CHAPTERS[at].art(i, box, t, q) : strip(i, ms / 1000)));
  const o = CHAPTERS[at].over, a = still ? 1 : clamp((ms - changed - 900) / 400); if (o && a) { ctx.globalAlpha = a; o(ctx, box, q, fg()); } ctx.restore();
  if (Water.on) Water.draw(art, dt, t);
  if (melting) { const k = clamp((ms - changed - 120) / 1000); bendWords.setAttribute('scale', String(90 * (1 - k) ** 2.2)); if (k >= 1) { melting = false; stage.classList.remove('melt'); } }
  requestAnimationFrame(frame);
}
/** Words arrive as if seen through moving water. */
const NS = 'http://www.w3.org/2000/svg', svg = (n, a, ...k) => { const e = document.createElementNS(NS, n); for (const x in a) e.setAttribute(x, a[x]); e.append(...k); return e; };
const bendWords = svg('feDisplacementMap', { in: 'SourceGraphic', scale: '0', xChannelSelector: 'R', yChannelSelector: 'G' }); let melting = false;
document.body.append(svg('svg', { width: '0', height: '0', 'aria-hidden': 'true' }, svg('filter', { id: 'melt', x: '-10%', y: '-30%', width: '120%', height: '160%' }, svg('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.011 0.024', numOctaves: '2', seed: '4' }), bendWords)));
/** Page position of something on the page, for drops and floods. */
const middle = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

const api = {
  /** Runs fn(0 to 1) over some time. Stops when you leave the chapter. */
  run: (len, fn, beeps = 0) => new Promise((done) => tasks.add({ len, fn, beeps, b: 0, done, t0: performance.now() - clock0 + (tasks.size || performance.now() - clock0 - changed > 900 ? 0 : 450) })),
  /** Changes the colour. A chapter floods in, and `soft` is for things you drag, like the clock. */
  bg(c, dark = false, soft = false) {
    const was = document.body.classList.contains('dark'), ms = performance.now() - clock0; bgTo = c; document.body.classList.toggle('dark', dark); document.querySelector('meta[name=theme-color]').content = rgb(c); document.documentElement.style.backgroundColor = rgb(c);
    if (still || soft || !started) { if (soft) floods.length = 0; return; }
    const [x, y] = hand || [VW / 2, FY + (box.y + box.h) * zoom]; floods.push({ c, dark, was, x, y, t0: ms, seed: noise(turn) * 9 }); if (floods.length > 4) { bgNow = floods[0].c.slice(); floods.shift(); }
  },
  /** A drop in the middle of the picture. */
  splash(s = 1) { Water.drop(FX + box.cx * zoom, FY + box.cy * zoom, s); },
  start() { started = true; Sound.start(); document.body.classList.add('going'); go(1); },
  save(canvas, name) {
    canvas.toBlob(async (blob) => {
      const file = new File([blob], `${name}.png`, { type: 'image/png' });
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      const url = URL.createObjectURL(blob), a = h('a', { href: url, download: file.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000); tell('Saved to your downloads');
    }, 'image/png');
  },
  finalCard(cv, [, bg, ink]) {
    const x = cv.getContext('2d'), M = 84, dark = ink === C.ivory; x.fillStyle = rgb(bg); x.fillRect(0, 0, 1080, 1920);
    const b = { x: 0, y: 130, w: 1080, h: 900, cx: 540, cy: 612, r: 455, W: 1080, H: 1920 }; paint(x, (i) => A.spark(i, b, 0, { still: true, colour: bg === C.clay ? (i % 7 < 2 ? C.ivory : C.ink) : undefined }), 2);
    const write = (t, px, py, sz, f = 'Serif', w = 600, o = 1, al = 'left') => { x.globalAlpha = o; x.font = `${w} ${sz}px "Wrapped ${f}",Georgia,serif`; x.textAlign = al; x.textBaseline = 'alphabetic'; x.fillStyle = rgb(ink); x.fillText(t, px, py); x.globalAlpha = 1; return x.measureText(t).width; };
    write(S.name ? `${S.name}’s ${PERIOD}` : `My ${PERIOD}`, M, 118, 46); write('Agents Wrapped', 1080 - M, 118, 34, 'Sans', 500, 0.8, 'right');
    let z = 132; do { x.font = `600 ${z}px "Wrapped Serif"`; z -= 4; } while (x.measureText(S.persona.name).width > 1080 - M * 2 && z > 60); write(S.persona.name, M, 1210, z + 4);
    const facts = [[fmt(S.prompts), 'messages'], [fmt(S.active), 'days together'], [fmt(S.hours), 'hours, at least'], [fmt(S.words), 'words written'], S.models[0] ? [S.models[0].name, 'top model'] : [hourName(S.clock.indexOf(Math.max(...S.clock))), 'busiest hour'], S.agents.length > 1 ? [fmt(S.agents.length), 'agents'] : [fmt(S.streak.days), 'days in a row']];
    facts.forEach(([v, k], i) => { const px = M + (i % 2) * 470, py = 1372 + ((i / 2) | 0) * 160; let s = 78; do { x.font = `600 ${s}px "Wrapped Serif"`; s -= 2; } while (x.measureText(v).width > 430 && s > 30); write(v, px, py, s + 2); write(k, px, py + 44, 32, 'Sans', 500, dark ? 0.8 : 0.85); });
    write('github.com/LaXnZ/agents-wrapped', M, 1850, 28, 'Sans', 500, 0.75);
  },
};
/** Saves a picture of the chapter you are on. */
function saveChapter() {
  const ch = CHAPTERS[at], c = ch.card(q), cv = h('canvas', { width: 1080, height: 1920 }), x = cv.getContext('2d'), ink = rgb(document.body.classList.contains('dark') ? C.ivory : C.ink), M = 84, b = { x: M, y: 170, w: 912, h: 880, cx: 540, cy: 610, r: 440, k: 2.3, W: 1080, H: 1920 }, st = { ...q, ...(c.q || {}) };
  x.fillStyle = rgb(bgTo); x.fillRect(0, 0, 1080, 1920); paint(x, (i) => ch.art(i, b, 4, st), 2); ch.over?.(x, b, st, ink);
  x.fillStyle = ink; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  const wrap = (t, font, max) => { x.font = font; const out = ['']; for (const w of t.split(' ')) { const l = out.at(-1), n = l ? l + ' ' + w : w; if (l && x.measureText(n).width > max) out.push(w); else out[out.length - 1] = n; } return out; };
  let y = 1240; x.font = '500 46px "Wrapped Sans",sans-serif'; for (const l of wrap(c.lead, x.font, 912)) { x.fillText(l, M, y); y += 58; }
  let z = 176, ls; do { z -= 6; ls = wrap(c.big, `600 ${z}px "Wrapped Serif",Georgia,serif`, 912); } while (z > 84 && (ls.length > 2 || ls.some((l) => x.measureText(l).width > 912))); y += z * 0.72; for (const l of ls) { x.fillText(l, M, y); y += z * 0.98; }
  y -= z * 0.4; for (const l of wrap(c.tail, '500 44px "Wrapped Sans",sans-serif', 912)) { x.fillText(l, M, y); y += 58; }
  x.globalAlpha = 0.75; x.font = '500 28px "Wrapped Sans",sans-serif'; x.fillText(S.name ? `${S.name}’s ${PERIOD}` : `My ${PERIOD}`, M, 1850); x.textAlign = 'right'; x.fillText('Agents Wrapped', 1080 - M, 1850);
  api.save(cv, `agents-wrapped-${ch.id}`);
}

let telling; const tell = (t) => { $('say').textContent = t; $('say').classList.add('on'); clearTimeout(telling); telling = setTimeout(() => $('say').classList.remove('on'), 2400); };

function show(n, first = false) {
  const ms = performance.now() - clock0; if (!first) before = Array.from({ length: STRIPS }, (_, i) => (still ? CHAPTERS[at].art(i, box, 4, q) : strip(i, ms / 1000)));
  for (const j of tasks) j.done(false); tasks.clear(); at = n; changed = ms; const ch = CHAPTERS[at], id = ++turn; q = ch.q ? ch.q() : {}; box = place(ch); size(); api.bg(ch.bg, ch.dark); Sound.mood(ch.mood || {});
  const words = h('section', { class: `words is-${ch.id}${ch.tiny ? ' tiny' : ''}`, 'aria-label': ch.title }, ch.body(api, q)); [...words.children].forEach((e, i) => e.style.setProperty('--i', String(i))); stage.replaceChildren(words);
  $('back').disabled = at === 0; $('next').textContent = ch.last ? 'Play again' : 'Next'; setTimeout(() => words.classList.toggle('scrolls', words.scrollHeight > words.clientHeight + 3), still ? 0 : 1300); $('keep').hidden = !ch.card || !ch.card(q); [...$('track').children].forEach((e, i) => e.classList.toggle('on', i <= at));
  stage.classList.toggle('grab', !!ch.drag); if (!first) { Sound.turn(); stage.focus({ preventScroll: true }); const [x, y] = hand || middle(stage); Water.drop(x, y, 1.5); if (!still) { melting = true; bendWords.setAttribute('scale', '90'); stage.classList.add('melt'); } } hand = null;
  if (ch.begin) setTimeout(() => id === turn && ch.begin(api, q), still ? 0 : 60);
}
/** The ink changes slowly through the colours of the story, and is never the colour of the page. */
const INKS = [C.clay, C.heather, C.fig, C.kraft, C.sky, C.cactus, C.coral], inkNow = () => { const t = performance.now() / 2600, pool = INKS.filter((c) => Math.abs(c[0] - bgTo[0]) + Math.abs(c[1] - bgTo[1]) + Math.abs(c[2] - bgTo[2]) > 90); return mix(pool[Math.floor(t) % pool.length], pool[(Math.floor(t) + 1) % pool.length], t % 1); };
/** Remembers where you pressed, so the colour and the ripple start there. */
addEventListener('pointerdown', (e) => { hand = [e.clientX, e.clientY]; }, true);
addEventListener('click', (e) => { if (e.clientX || e.clientY) { hand = [e.clientX, e.clientY]; Water.drop(e.clientX, e.clientY, 0.7); } }, true);
// The water stays calm while someone drags to read a day or an hour.
let held = null, last = null; addEventListener('pointermove', (e) => { if (last) { const dx = e.clientX - last[0], dy = e.clientY - last[1], d = Math.hypot(dx, dy), calm = held?.art ? 0.12 : 1, f = Math.min(d, 46) / (d || 1) * 0.0125 * calm; if (d > 0.5) Water.push(e.clientX, e.clientY, dx * f, dy * f, calm === 1 && inkNow()); } last = [e.clientX, e.clientY]; }, { passive: true });
addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') last = null; });

const go = (d) => { if (!started && d > 0) return api.start(); const n = at + d; if (n < 0) return; show(n >= CHAPTERS.length ? 0 : n); };

$('next').onclick = () => go(1); $('back').onclick = () => go(-1); $('keep').onclick = saveChapter;
$('sound').onclick = (e) => { const on = Sound.toggle(); e.currentTarget.textContent = on ? 'Sound on' : 'Sound off'; e.currentTarget.setAttribute('aria-pressed', String(!on)); };
const all = $('all');
$('menu').onclick = () => { all.replaceChildren(h('h2', null, 'All chapters'), h('ol', null, CHAPTERS.map((c, i) => { const b = h('button', { type: 'button', 'aria-current': i === at ? 'true' : undefined, onclick: () => { all.close(); started = true; document.body.classList.add('going'); Sound.start(); show(i); } }, c.title); b.style.setProperty('--c', rgb(c.bg)); b.classList.toggle('dark', !!c.dark); return h('li', null, b); })), h('button', { type: 'button', class: 'shut', onclick: () => all.close() }, 'Close')); all.showModal(); };
all.addEventListener('click', (e) => e.target === all && all.close());

addEventListener('keydown', (e) => {
  if (all.open || e.metaKey || e.ctrlKey || e.altKey) return; const on = document.activeElement, inField = on?.matches?.('input'), inBtn = on?.matches?.('button');
  if ((!inField && ['ArrowRight', 'ArrowDown'].includes(e.key)) || e.key === 'PageDown' || (e.key === ' ' && !inBtn && !inField)) { e.preventDefault(); go(1); }
  else if ((!inField && ['ArrowLeft', 'ArrowUp'].includes(e.key)) || e.key === 'PageUp') { e.preventDefault(); go(-1); }
  else if (e.key === 'm') $('sound').click();
});
let wheel = 0; addEventListener('wheel', (e) => { const el = e.target.closest?.('.words'); if (all.open || (el && el.scrollHeight > el.clientHeight + 4)) return; if (Math.abs(e.deltaY) > 24 && performance.now() - wheel > 1100) { wheel = performance.now(); go(Math.sign(e.deltaY)); } }, { passive: true });

// Dragging on the artwork turns the dial, the spark or the clock. Anywhere else, a swipe changes the chapter.
const spot = (e) => { const r = phone.getBoundingClientRect(); return [(e.clientX - r.left) / zoom, (e.clientY - r.top) / zoom]; };
stage.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button,input,a')) return; const [x, y] = spot(e), d = Math.hypot(x - box.cx, y - box.cy), ch = CHAPTERS[at], inArt = ch.drag && (ch.id === 'kinds' ? x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h : d < box.r * 1.1);
  held = { x: e.clientX, y: e.clientY, art: inArt, id: e.pointerId, touch: e.pointerType !== 'mouse' }; if (inArt) { stage.setPointerCapture(e.pointerId); ch.drag(q, box, x, y); }
});
stage.addEventListener('pointermove', (e) => { if (held?.art && e.pointerId === held.id) CHAPTERS[at].drag(q, box, ...spot(e)); });
stage.addEventListener('pointerup', (e) => { if (held && !held.art && held.touch) { const dy = e.clientY - held.y, dx = e.clientX - held.x, el = e.target.closest?.('.words'), scrolls = el && el.scrollHeight > el.clientHeight + 4; if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1); else if (!scrolls && Math.abs(dy) > 56) go(dy < 0 ? 1 : -1); } held = null; });
stage.addEventListener('pointercancel', () => (held = null));

addEventListener('resize', size);
$('track').append(...CHAPTERS.map(() => h('i')));
document.fonts.ready.then(() => { size(); const n = CHAPTERS.findIndex((c) => '#' + c.id === location.hash); if (n > 0) { started = true; document.body.classList.add('going'); } show(Math.max(0, n), true); requestAnimationFrame((t) => { clock0 = t; changed = 0; frame(t); }); });
