// Moves between chapters, keeps the strips travelling, and saves pictures.
const $ = (id) => document.getElementById(id), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const art = $('art'), ctx = art.getContext('2d'), stage = $('stage');
let W = 0, H = 0, at = 0, q = {}, box, turn = 0, started = false, before = null, changed = 0, bgNow = C.ivory.slice(), bgTo = C.ivory, tasks = new Set(), clock0 = performance.now();

/** Where the artwork goes: on top on a phone, on the right on a wide screen. */
function place(ch, w = W, h_ = H) {
  const wide = w > h_ * 1.05, pad = clamp(w * 0.05, 16, 72), top = 64, foot = 84; let b;
  if (wide) b = { x: w * 0.5, y: top, w: w * 0.5 - pad, h: h_ - top - foot }; else b = { x: pad, y: top, w: w - pad * 2, h: (h_ - top - foot) * (ch.tiny ? 0.16 : h_ < 680 ? 0.4 : 0.5) };
  if (wide && ch.tiny) b = { x: w * 0.62, y: h_ * 0.24, w: w * 0.28, h: h_ * 0.5 };
  return { ...b, wide, k: 1, cx: b.x + b.w / 2, cy: b.y + b.h / 2, r: Math.min(b.w, b.h) / 2, W: w, H: h_ };
}
function size() {
  const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; art.width = W * d; art.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  box = place(CHAPTERS[at]); const s = stage.style; document.body.classList.toggle('wide', W > H * 1.05);
  s.setProperty('--ax', box.x + 'px'); s.setProperty('--ay', box.y + 'px'); s.setProperty('--aw', box.w + 'px'); s.setProperty('--ah', box.h + 'px'); s.setProperty('--ar', box.r + 'px');
}

const strip = (i, t) => {
  const to = CHAPTERS[at].art(i, box, t, q); if (!before) return to;
  const k = clamp((t * 1000 - changed - (i % 61) * 5.5 - noise(i) * 90) / 900); if (k >= 1) return to;
  const e = ease(k), a = before[i], r = [0, 1, 2, 3, 4, 5].map((j) => lerp(a[j], to[j], e)); r.push(mix(a[6], to[6], e), lerp(a[7], to[7], e)); return r;
};
const fg = () => (document.body.classList.contains('dark') ? rgb(C.ivory) : rgb(C.ink));
function frame(now) {
  const ms = now - clock0, t = (still ? 4000 : ms) / 1000;
  for (const j of tasks) { const k = still ? 1 : clamp((ms - j.t0) / j.len); j.fn(ease(k)); if (j.beeps && Math.floor(k * (j.beeps / 80)) !== j.b && k < 1) { j.b = Math.floor(k * (j.beeps / 80)); Sound.count(k); } if (k >= 1) { tasks.delete(j); j.done(true); } }
  bgNow = still ? bgTo : mix(bgNow, bgTo, 0.09); ctx.fillStyle = rgb(bgNow); ctx.fillRect(0, 0, W, H);
  const T = still ? 1e6 : ms / 1000; paint(ctx, (i) => (still ? CHAPTERS[at].art(i, box, t, q) : strip(i, T)));
  const o = CHAPTERS[at].over, a = still ? 1 : clamp((ms - changed - 650) / 400); if (o && a) { ctx.globalAlpha = a; o(ctx, box, q, fg()); ctx.globalAlpha = 1; }
  requestAnimationFrame(frame);
}

const api = {
  /** Runs fn(0 to 1) over some time. Stops when you leave the chapter. */
  run: (len, fn, beeps = 0) => new Promise((done) => tasks.add({ len, fn, beeps, b: 0, done, t0: performance.now() - clock0 + (tasks.size || performance.now() - clock0 - changed > 900 ? 0 : 450) })),
  bg(c, dark = false) { bgTo = c; document.body.classList.toggle('dark', dark); document.querySelector('meta[name=theme-color]').content = rgb(c); document.documentElement.style.backgroundColor = rgb(c); },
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
    write(S.name ? `${S.name}’s ${PERIOD}` : `My ${PERIOD}`, M, 118, 46); write('Claude Wrapped', 1080 - M, 118, 34, 'Sans', 500, 0.8, 'right');
    let z = 132; do { x.font = `600 ${z}px "Wrapped Serif"`; z -= 4; } while (x.measureText(S.persona.name).width > 1080 - M * 2 && z > 60); write(S.persona.name, M, 1210, z + 4);
    const facts = [[fmt(S.prompts), 'messages'], [fmt(S.active), 'days together'], [fmt(S.hours), 'hours, at least'], [fmt(S.words), 'words written'], S.models[0] ? [S.models[0].name, 'top model'] : [hourName(S.clock.indexOf(Math.max(...S.clock))), 'busiest hour'], S.agents.length > 1 ? [fmt(S.agents.length), 'agents'] : [fmt(S.streak.days), 'days in a row']];
    facts.forEach(([v, k], i) => { const px = M + (i % 2) * 470, py = 1372 + ((i / 2) | 0) * 160; let s = 78; do { x.font = `600 ${s}px "Wrapped Serif"`; s -= 2; } while (x.measureText(v).width > 430 && s > 30); write(v, px, py, s + 2); write(k, px, py + 44, 32, 'Sans', 500, dark ? 0.8 : 0.85); });
    write('github.com/LaXnZ/claude-wrapped', M, 1850, 28, 'Sans', 500, 0.75);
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
  x.globalAlpha = 0.75; x.font = '500 28px "Wrapped Sans",sans-serif'; x.fillText(S.name ? `${S.name}’s ${PERIOD}` : `My ${PERIOD}`, M, 1850); x.textAlign = 'right'; x.fillText('Claude Wrapped', 1080 - M, 1850);
  api.save(cv, `claude-wrapped-${ch.id}`);
}

let telling; const tell = (t) => { $('say').textContent = t; $('say').classList.add('on'); clearTimeout(telling); telling = setTimeout(() => $('say').classList.remove('on'), 2400); };

function show(n, first = false) {
  const ms = performance.now() - clock0; if (!first) before = Array.from({ length: STRIPS }, (_, i) => (still ? CHAPTERS[at].art(i, box, 4, q) : strip(i, ms / 1000)));
  for (const j of tasks) j.done(false); tasks.clear(); at = n; changed = ms; const ch = CHAPTERS[at], id = ++turn; q = ch.q ? ch.q() : {}; box = place(ch); size(); api.bg(ch.bg, ch.dark); Sound.mood(ch.mood || {});
  const words = h('section', { class: `words is-${ch.id}${ch.tiny ? ' tiny' : ''}`, 'aria-label': ch.title }, ch.body(api, q)); [...words.children].forEach((e, i) => e.style.setProperty('--i', String(i))); stage.replaceChildren(words);
  $('back').disabled = at === 0; $('next').textContent = ch.last ? 'Play again' : 'Next'; words.classList.toggle('scrolls', words.scrollHeight > words.clientHeight + 3); $('keep').hidden = !ch.card || !ch.card(q); [...$('track').children].forEach((e, i) => e.classList.toggle('on', i <= at));
  stage.classList.toggle('grab', !!ch.drag); if (!first) { Sound.turn(); stage.focus({ preventScroll: true }); }
  if (ch.begin) setTimeout(() => id === turn && ch.begin(api, q), still ? 0 : 60);
}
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
let held = null;
stage.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button,input,a')) return; const d = Math.hypot(e.clientX - box.cx, e.clientY - box.cy), ch = CHAPTERS[at], inArt = ch.drag && (ch.id === 'kinds' ? e.clientX > box.x && e.clientX < box.x + box.w && e.clientY > box.y && e.clientY < box.y + box.h : d < box.r * 1.1);
  held = { x: e.clientX, y: e.clientY, art: inArt, id: e.pointerId, touch: e.pointerType !== 'mouse' }; if (inArt) { stage.setPointerCapture(e.pointerId); ch.drag(q, box, e.clientX, e.clientY); }
});
stage.addEventListener('pointermove', (e) => { if (held?.art && e.pointerId === held.id) CHAPTERS[at].drag(q, box, e.clientX, e.clientY); });
stage.addEventListener('pointerup', (e) => { if (held && !held.art && held.touch) { const dy = e.clientY - held.y, dx = e.clientX - held.x, el = e.target.closest?.('.words'), scrolls = el && el.scrollHeight > el.clientHeight + 4; if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1); else if (!scrolls && Math.abs(dy) > 56) go(dy < 0 ? 1 : -1); } held = null; });
stage.addEventListener('pointercancel', () => (held = null));

addEventListener('resize', size);
$('track').append(...CHAPTERS.map(() => h('i')));
document.fonts.ready.then(() => { size(); const n = CHAPTERS.findIndex((c) => '#' + c.id === location.hash); if (n > 0) { started = true; document.body.classList.add('going'); } show(Math.max(0, n), true); requestAnimationFrame((t) => { clock0 = t; changed = 0; frame(t); }); });
