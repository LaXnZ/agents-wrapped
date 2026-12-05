// The same 366 strips that tell the story travel down this page. Each part says which picture it wants
// (data-art) and its colour (data-bg). Scrolling moves the strips from one picture to the next.
(() => {
'use strict';
const $ = (q) => document.querySelector(q), calm = matchMedia('(prefers-reduced-motion: reduce)'), cv = $('#paper'), ctx = cv.getContext('2d');
const parts = [...document.querySelectorAll('[data-bg]')].map((el) => {
  const id = el.dataset.art, ch = id === 'end' ? CHAPTERS.find((c) => c.id === 'year') : CHAPTERS.find((c) => c.id === id), base = ch?.q?.() || {}, st = { ...base, ...(id !== 'note' && 'p' in base && { p: 1 }) };
  if (id === 'travel') st.month = null;
  return { el, id, ch, st, name: (el.querySelector('h1,h2,.last')?.textContent || '').trim(), text: el.querySelector('.text, .wide'), pinned: !!el.querySelector('.pin'), bg: C[el.dataset.bg], dark: el.classList.contains('dark'), scrub: el.classList.contains('scrub'), left: el.classList.contains('left') };
});
const top_ = $('header'), band = (c) => { top_.style.backgroundColor = c; document.documentElement.style.setProperty('--now', c || 'transparent'); }; let last = 0; addEventListener('scroll', () => { const y = scrollY;  if (y < 30) band(''); else if (now) band(rgb(now.bg)); last = y; }, { passive: true });
// The progress line is the year in miniature: one tiny bar a day, inked as far as you have read.
const tr = $('#track'), tx = tr.getContext('2d'), tip = $('#tip'); let inked = '';
function mini(dark) {
  const f = clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)), w = tr.clientWidth, h = tr.clientHeight, key = `${f.toFixed(3)}${dark}${w}`; if (key === inked || !w) return; inked = key;
  const d = Math.min(devicePixelRatio || 1, 2); if (tr.width !== Math.round(w * d)) { tr.width = Math.round(w * d); tr.height = Math.round(h * d); } tx.setTransform(d, 0, 0, d, 0, 0); tx.clearRect(0, 0, w, h);
  const bw = Math.max(1, (w / DAYS) * 0.55); for (let i = 0; i < DAYS; i++) { const n = STORY.daily[i], k = n ? 0.25 + 0.75 * Math.sqrt(Math.min(1, n / BUSY)) : 0.1, x = ((i + 0.5) / DAYS) * w; tx.fillStyle = rgb(dark ? C.ivory : C.ink, (i + 0.5) / DAYS <= f ? 0.9 : 0.22); tx.fillRect(x - bw / 2, (h - h * k) / 2, bw, h * k); }
}
tr.onclick = (e) => glide(clamp(e.offsetX / tr.clientWidth) * (document.documentElement.scrollHeight - innerHeight));
let soft = null, W = 0, H = 0, now = 0, then = 0;
const m = { x: -999, y: -999, px: 0, py: 0, on: 0, book: -1, tx: -999, ty: -999, in: false };

/** Where the picture goes: beside the words on a wide screen, above them on a phone. */
function room(p) {
  const wide = W > 860, under = p.id === 'wave' ? Math.max(H * 0.5, (p.text?.offsetTop || 0) + (p.text?.offsetHeight || 0) + 28) : 0, b = p.id === 'wave' ? { x: wide ? W * 0.045 : 16, y: under, w: wide ? W * 0.91 : W - 32, h: Math.max(80, H - under - (wide ? 40 : 24)) } : p.id === 'end' ? { x: W * 0.08, y: H - Math.min(W * 0.42, H * 0.5), w: W * 0.84, h: Math.min(W * 0.84, H) } : p.id === 'first' ? { x: -W * 0.02, y: H * 0.45, w: W * 1.04, h: H * 0.56 } : wide ? { x: p.left ? W * 0.045 : W * 0.5, y: 104, w: W * 0.455, h: H - 168 } : { x: 22, y: 74, w: W - 44, h: Math.max(120, innerHeight - 74 - 46 - (p.text?.offsetHeight || H * 0.4)) };
  const all = { ...b, cx: b.x + b.w / 2, cy: b.y + b.h / 2, r: Math.min(b.w, b.h) / 2, k: clamp(Math.min(b.w, b.h) / 400, 0.95, 1.6), W, H }; return p.ch ? fill({ ...p.ch, fit: p.ch.fit || p.id === 'end' }, all, p.st) : all; // The waveform has no chapter, so it keeps its box as it is.
}
function size() {
  W = innerWidth; H = cv.clientHeight; const d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(5e6 / (W * H))); cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  for (const p of parts) p.box = room(p);
}
/** The edge between two colours. It is liquid while it moves across the screen. */
function edge(y, t) {
  const k = clamp(y / H), a = calm.matches ? 0 : Math.sin(k * PI) * Math.min(46, H * 0.05); ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W + 24; x += 24) ctx.lineTo(x, y + Math.sin(x * 0.0058 + t * 0.7 + k * 3) * a + Math.sin(x * 0.0131 - t * 0.5) * a * 0.45); ctx.lineTo(W + 24, H); ctx.fill();
  if (a) for (let i = 0; i < 5; i++) { const r = a * (0.16 + noise(i + 3) * 0.3), x = (noise(i + 11) * 1.1 - 0.05) * W, up = a * (1.5 + noise(i + 7) * 1.4) * Math.sin(clamp(1.15 - k * 1.1 + noise(i) * 0.15) * PI); ctx.beginPath(); ctx.arc(x, y - up, r, 0, TAU); ctx.fill(); }
}
/** The hero: every day of the made up year as one upright strip, tall on busy days, coloured by the season. They rise once, left to right, then breathe. */
const HUE = [C.navy, C.plum, C.pine, C.olive, C.kraft, C.clay, C.rust, C.fig, C.clay, C.kraft, C.pine, C.navy]; // cool winters, warm summers, all deep enough for the sky
function wave(i, b, t, st) {
  if (i >= DAYS) return gone(b.cx, b.y + b.h, C.ink);
  const n = STORY.daily[i], k = n ? 0.1 + 0.9 * Math.sqrt(Math.min(1, n / BUSY)) : 0.035, x = b.x + ((i + 0.5) * b.w) / DAYS, w = Math.max(1.2, (b.w / DAYS) * 0.6);
  const rise = calm.matches ? 1 : ease(clamp((t - (st.t0 ??= t)) * 0.9 - (i / DAYS) * 0.7)), breathe = calm.matches ? 1 : 1 + 0.035 * Math.sin(t * 1.6 + i * 0.21), h = b.h * k * rise * breathe;
  return [x, b.y + b.h / 2 - h / 2, x, b.y + b.h / 2 + h / 2, w, w, st.pick === i ? C.white : HUE[dateOf(i).getMonth()], 1];
}
const art = (p, i, t, box) => { if (p.id === 'wave') return wave(i, box, t, p.st); if (!p.ch) return gone(W * noise(i), H * 1.1, C.ink); const s = p.ch.art(i, box, t, p.st); if (p.id === 'travel') s[7] *= 0.38; return s; }; // quiet stars, because there are words on top

function frame(ms) {
  requestAnimationFrame(frame); if (document.hidden) return; const dt = Math.min(0.04, (ms - then) / 1000); then = ms; const t = calm.matches ? 4 : ms / 1000;
  const tops = parts.map((p) => p.el.getBoundingClientRect()); let at = tops.findLastIndex((r) => r.top <= 0); if (at < 0) at = 0; const next = parts[at + 1], cur = parts[at], k = next ? clamp(1 - tops[at + 1].top / H) : 0;
  parts.forEach((p, i) => { const r = tops[i]; if (p.scrub) { const to = calm.matches ? 1 : clamp((-r.top + H * 0.12) / Math.max(1, r.height - H * 0.95)) ** (p.id === 'count' ? 1.2 : 1); p.st.p += (to - p.st.p) * (calm.matches ? 1 : 1 - Math.exp(-dt * 11)); } });
  // The paper follows the scroll a moment later, so a mouse wheel doesn't make it jump.
  const g = at + k; if (soft === null || calm.matches) soft = g; soft += (g - soft) * (1 - Math.exp(-dt * (9 + Math.abs(g - soft) * 22))); if (Math.abs(g - soft) < 0.0006) soft = g;
  const sa = Math.min(parts.length - 1, Math.floor(soft)), sk = soft - sa, was = parts[sa], to = parts[sa + 1];
  ctx.fillStyle = rgb(cur.bg); ctx.fillRect(0, 0, W, H); if (k > 0) { ctx.fillStyle = rgb(next.bg); edge(tops[at + 1].top, t); }
  // The pointer, smoothed, so paper can answer it.
  const b = cur.box, inside = m.in && k < 0.08 && cur.ch?.touch && m.tx > b.x - 20 && m.tx < b.x + b.w + 20 && m.ty > b.y - 10 && m.ty < b.y + b.h + 10, s = 1 - Math.exp(-dt * 16); if (inside && m.on < 0.02) { m.x = m.tx; m.y = m.ty; } m.px = m.x; m.py = m.y; m.x += (m.tx - m.x) * s; m.y += (m.ty - m.y) * s; m.on += ((inside ? 1 : 0) - m.on) * (1 - Math.exp(-dt * 9));
  // Words step aside while the paper is on its way.
  parts.forEach((p, i) => { const o = calm.matches ? 1 : p === cur && p.pinned ? clamp(1.1 - k * 2.6) : p === next ? clamp((k - (p.pinned ? 0.5 : 0.3)) * 3) : 1, v = o > 0.99 ? '' : o.toFixed(2); if (p.seen !== v) { p.seen = v; p.text.style.opacity = v; } });
  const A0 = was.box, A1 = to?.box;
  paint(ctx, (i) => {
    const a = art(was, i, t, A0); if (sk <= 0.001 || !to) return calm.matches ? a : Touch.move(was.ch?.touch, i, a, m, A0, was.st, dt);
    const z = art(to, i, t, A1), e = ease(clamp(sk * (to.ch ? 1.5 : 2.6) - noise(i) * 0.45)); if (e <= 0) return a; if (e >= 1) return z;
    const sway = Math.sin(e * PI) * Math.min(W, 1200) * 0.045, f = a[0] * 0.01 + i * 0.02; const o = [0, 1, 2, 3, 4, 5].map((j) => lerp(a[j], z[j], e) + (j > 3 ? 0 : (j % 2 ? Math.sin(f) : Math.cos(f)) * sway)); o.push(mix(a[6], z[6], e), lerp(a[7], z[7], e)); return o;
  }, 1.3);
  for (const [p, o] of [[was, 1 - sk * 7], [to, sk * 7 - 6]]) if (p?.ch?.over && o > 0 && p.id !== 'travel') { ctx.globalAlpha = clamp(o); p.ch.over(ctx, p.box, p.st, rgb(p.dark ? C.ivory : C.ink)); ctx.globalAlpha = 1; }
  mini(now?.dark);
  // Point at a day in the waveform to read it.
  if (cur.id === 'wave') { const v = cur.box, on = m.in && sk < 0.05 && m.tx > v.x && m.tx < v.x + v.w && m.ty > v.y - 12 && m.ty < v.y + v.h + 12, i = on ? Math.min(DAYS - 1, Math.max(0, ((m.tx - v.x) / v.w) * DAYS | 0)) : -1;
    if (i !== cur.st.pick) { cur.st.pick = i; tip.hidden = i < 0; if (i >= 0) tip.textContent = `${dayName(i)}: ${STORY.daily[i] ? s_(STORY.daily[i], 'message') : 'a day off'}`; }
    if (i >= 0) { const x = clamp(v.x + ((i + 0.5) * v.w) / DAYS - tip.offsetWidth / 2, 8, W - tip.offsetWidth - 8); tip.style.transform = `translate(${x}px,${v.y - tip.offsetHeight - 10}px)`; }
  } else if (!tip.hidden) { tip.hidden = true; parts[0].st.pick = -1; }
  // Point at a strip or a square to read its day.
  if ((cur.id === 'year' || cur.id === 'squares') && m.in && sk < 0.05) {
    const v = cur.box, d = Math.hypot(m.tx - v.cx, m.ty - v.cy), on = cur.id === 'year' ? d > v.r * 0.1 && d < v.r * 1.05 : m.tx > v.x && m.tx < v.x + v.w && m.ty > v.y && m.ty < v.y + v.h, i = !on ? -1 : cur.id === 'year' ? Math.min(DAYS - 1, (((Math.atan2(m.ty - v.cy, m.tx - v.cx) + PI / 2 + TAU) % TAU) / TAU * ROUND) | 0) : sheet(v).find(m.tx, m.ty);
    if (i !== cur.st.pick) { cur.st.pick = i; const p = $(`[data-day=${cur.id}]`); p.first ||= p.textContent; p.textContent = i < 0 ? p.first : `${dayName(i)}: ${STORY.daily[i] ? s_(STORY.daily[i], 'message') : 'a day off'}`; }
  } else if (cur.st.pick >= 0 && !m.in) cur.st.pick = -1;
  const up = tops.findLastIndex((r) => r.top <= 38), P = parts[Math.max(0, up)]; if (P !== now) { now = P; document.body.classList.toggle('dark', P.dark); $('meta[name=theme-color]').content = rgb(P.bg); band(scrollY > 30 ? rgb(P.bg) : ''); }
}

addEventListener('pointermove', (e) => { m.tx = e.clientX; m.ty = e.clientY; m.in = e.pointerType === 'mouse' && !e.target.closest('a,button'); }, { passive: true });
document.addEventListener('pointerleave', () => (m.in = false));

const box_ = $('#play'), show_ = $('#play iframe');
function play() { if (W <= 860 || !box_.showModal) { location.href = 'demo.html#first'; return; } show_.src = 'demo.html#first'; box_.showModal(); show_.focus(); history.pushState({ play: 1 }, '', '#play'); }
for (const a of document.querySelectorAll('[data-play]')) a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); play(); });
box_.addEventListener('close', () => { show_.removeAttribute('src'); if (history.state?.play) history.back(); }); addEventListener('popstate', () => box_.open && box_.close()); box_.addEventListener('click', (e) => e.target === box_ && box_.close()); $('.shut').onclick = () => box_.close();

const film = $('video'), hear = $('#hear'); new IntersectionObserver(([e]) => (e.isIntersecting && !calm.matches ? film.play().catch(() => {}) : film.pause()), { threshold: 0.3 }).observe(film);
hear.onclick = () => { film.muted = !film.muted; film.play(); hear.replaceChildren(icon(film.muted ? 'loud' : 'quiet'), h('span', null, film.muted ? 'Turn the sound on' : 'Turn the sound off')); };
for (const b of document.querySelectorAll('.cmd .copy')) b.addEventListener('click', async () => {
  const say_ = b.querySelector('span'), code = b.closest('.cmd').querySelector('code');
  try { await navigator.clipboard.writeText(code.textContent.trim()); say_.textContent = 'Copied'; } catch { getSelection().selectAllChildren(code); say_.textContent = 'Selected'; }
  setTimeout(() => (say_.textContent = 'Copy'), 1800);
});
// Links inside the page glide. Going back to the top rewinds the whole year. Any touch of the wheel takes over.
let ride = 0; const stop = () => { if (ride) cancelAnimationFrame(ride); ride = 0; document.body.classList.remove('riding'); }; for (const n of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(n, stop, { passive: true });
function glide(to) { stop(); const y0 = scrollY, d = to - y0, len = calm.matches ? 0 : Math.min(3600, 700 + Math.abs(d) / H * 210), t0 = performance.now(); if (!len || !d) return scrollTo(0, to); document.body.classList.toggle('riding', Math.abs(d) > H); const go = (ms) => { const k = clamp((ms - t0) / len), e = k < 0.5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2; scrollTo(0, y0 + d * lerp(e, k * k * (3 - 2 * k), 0.6)); if (k > 0.94) document.body.classList.remove('riding'); ride = k < 1 ? requestAnimationFrame(go) : 0; }; ride = requestAnimationFrame(go); }
for (const a of document.querySelectorAll('a[href^="#"]:not(.skip)')) a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; const el = $(a.getAttribute('href')); e.preventDefault(); history.replaceState(null, '', a.hash === '#top' ? location.pathname : a.hash); glide(Math.min(el.getBoundingClientRect().top + scrollY, document.documentElement.scrollHeight - innerHeight)); if (e.detail === 0) { el.tabIndex = -1; el.focus({ preventScroll: true }); } });
// No two are the same: shuffle through the 28 personalities.
const who = $('.who'), shuffle = $('#shuffle'); let pi = PERSONAS.findIndex(([n]) => n === 'The Evening Explorer');
shuffle.onclick = () => { pi = (pi + 1 + Math.floor(Math.random() * (PERSONAS.length - 1))) % PERSONAS.length; const [n, line] = PERSONAS[pi]; who.querySelector('b').textContent = n; who.querySelector('span').textContent = line; };
// The star button: a ring around the count fills toward the next milestone, and the count ticks up once. A paper card explains it.
const gh = $('.gh'), cnt = gh.querySelector('.count'), stars = Number(cnt.textContent.replace(/,/g, '')) || 0, STEPS = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000];
const goal = STEPS.find((x) => x > stars) || stars + 1, from = [0, ...STEPS].filter((x) => x <= stars).pop() || 0, part = (stars - from) / (goal - from);
gh.append(h('span', { class: 'vh' }, ` stars. Star Agents Wrapped on GitHub. ${goal - stars} more to reach ${goal.toLocaleString('en')}.`),
  h('span', { class: 'gh-tip', 'aria-hidden': 'true' }, h('span', { class: 'top' }, gh.querySelector('svg').cloneNode(true), h('b', null, stars.toLocaleString('en')), h('span', null, `${stars === 1 ? 'star' : 'stars'} on GitHub`)),
    h('span', { class: 'meter' }, h('span', { class: 'bar' }, h('i', { style: `--w:${Math.max(4, Math.round(part * 100))}%` })), `${stars.toLocaleString('en')} of ${goal.toLocaleString('en')}`), h('span', { class: 'note' }, 'Each star helps someone find it. Thank you!')));
requestAnimationFrame(() => requestAnimationFrame(() => cnt.style.setProperty('--p', String(Math.max(4, Math.round(part * 100))))));
if (!calm.matches && stars > 1) { const t0 = performance.now(), tick = (ms) => { const k = Math.min(1, (ms - t0) / 900); cnt.textContent = Math.round(stars * (1 - (1 - k) ** 3)).toLocaleString('en'); if (k < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
// On phones the links fold into a menu.
const menu = $('.menu-btn'), links = $('#links');
menu.onclick = () => { const open = menu.getAttribute('aria-expanded') !== 'true'; menu.setAttribute('aria-expanded', open); links.toggleAttribute('data-open', open); document.body.classList.toggle('menu-open', open); menu.textContent = open ? 'Close' : 'Menu'; if (open) links.querySelector('a').focus({ preventScroll: true }); };
links.addEventListener('click', (e) => e.target.closest('a') && menu.getAttribute('aria-expanded') === 'true' && menu.click());
addEventListener('keydown', (e) => e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true' && (menu.click(), menu.focus()));
// What's next: filter the ideas, and let the votes fill in once the board is in view.
const board = $('#board');
if (board) {
  // On a long board, the top eight show first. A filter always shows every idea of its kind.
  const more = $('#more'), n = board.children.length; let open = n <= 8;
  const sync = (show) => { board.classList.toggle('all', open || show !== 'all'); more.hidden = open || show !== 'all'; };
  more.textContent = `Show all ${n} ideas`; more.onclick = () => { open = true; sync('all'); board.children[8]?.querySelector('a').focus(); };
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { board.classList.add('seen'); o.disconnect(); } }, { threshold: 0.15 }).observe(board);
  for (const b of document.querySelectorAll('.filter button')) b.addEventListener('click', () => {
    for (const o of document.querySelectorAll('.filter button')) o.setAttribute('aria-pressed', o === b);
    for (const li of board.children) li.hidden = b.dataset.show !== 'all' && li.dataset.kind !== b.dataset.show;
    sync(b.dataset.show);
  });
  sync('all');
}
// Share: the phone's own sheet when there is one, or a link to each place. Only the page address is shared.
const HOME = 'https://laxnz.github.io/agents-wrapped/', LINE = 'Your year with Claude Code, Codex and Cursor, as a story you play. Free, and nothing leaves your computer.';
const TO = { x: `https://x.com/intent/post?text=${encodeURIComponent(LINE)}&url=${encodeURIComponent(HOME)}`, linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(HOME)}`, bluesky: `https://bsky.app/intent/compose?text=${encodeURIComponent(`${LINE} ${HOME}`)}`, whatsapp: `https://wa.me/?text=${encodeURIComponent(`${LINE} ${HOME}`)}` };
for (const a of document.querySelectorAll('[data-to]')) { a.href = TO[a.dataset.to]; a.target = '_blank'; a.rel = 'noopener'; }
for (const b of document.querySelectorAll('[data-native]')) if (navigator.share) { b.hidden = false; b.onclick = () => navigator.share({ title: 'Agents Wrapped', text: LINE, url: HOME }).catch(() => {}); }
for (const b of document.querySelectorAll('[data-copy]')) b.onclick = async () => { try { await navigator.clipboard.writeText(HOME); b.textContent = 'Copied'; } catch { b.textContent = HOME; } setTimeout(() => (b.textContent = 'Copy link'), 1800); };
// After the made up year: a small thank you with the two things that help most.
let opened = 0; const thanks = $('#thanks');
box_.addEventListener('close', () => { if (thanks && performance.now() - opened > 15000) { thanks.hidden = false; setTimeout(() => (thanks.hidden = true), 14000); } });
new MutationObserver(() => box_.open && (opened = performance.now())).observe(box_, { attributes: true, attributeFilter: ['open'] });
thanks?.querySelector('.shut2')?.addEventListener('click', () => (thanks.hidden = true));
addEventListener('resize', size); size(); document.fonts.ready.then(size); requestAnimationFrame(frame);
})();
