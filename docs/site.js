// The same 366 strips that tell the story travel down this page. Each part says which picture it wants
// (data-art) and its colour (data-bg). Scrolling moves the strips from one picture to the next.
(() => {
'use strict';
const $ = (q) => document.querySelector(q), calm = matchMedia('(prefers-reduced-motion: reduce)'), cv = $('#paper'), ctx = cv.getContext('2d');
const parts = [...document.querySelectorAll('[data-bg]')].map((el) => {
  const id = el.dataset.art, ch = id === 'end' ? CHAPTERS.find((c) => c.id === 'year') : CHAPTERS.find((c) => c.id === id), base = ch?.q?.() || {}, st = { ...base, ...(id !== 'note' && 'p' in base && { p: 1 }) };
  if (id === 'travel') st.month = null;
  return { el, id, ch, st, text: el.querySelector('.text, .wide'), pinned: !!el.querySelector('.pin'), bg: C[el.dataset.bg], dark: el.classList.contains('dark'), scrub: el.classList.contains('scrub'), left: el.classList.contains('left') };
});
const top_ = $('header'); let last = 0; addEventListener('scroll', () => { const y = scrollY; top_.classList.toggle('away', y > H * 0.4 && y > last + 2); if (y < 30) top_.style.backgroundColor = ''; else if (now) top_.style.backgroundColor = rgb(now.bg); last = y; }, { passive: true });
let W = 0, H = 0, now = 0, then = 0, pull = 0, from = null;
const m = { x: -999, y: -999, px: 0, py: 0, on: 0, book: -1, tx: -999, ty: -999, in: false };

/** Where the picture goes: beside the words on a wide screen, above them on a phone. */
function room(p) {
  const wide = W > 860, b = p.id === 'end' ? { x: W * 0.08, y: H - Math.min(W * 0.42, H * 0.5), w: W * 0.84, h: Math.min(W * 0.84, H) } : p.id === 'first' ? { x: -W * 0.02, y: H * 0.45, w: W * 1.04, h: H * 0.56 } : wide ? { x: p.left ? W * 0.045 : W * 0.5, y: 104, w: W * 0.455, h: H - 168 } : { x: 22, y: 74, w: W - 44, h: Math.max(120, innerHeight - 74 - 46 - (p.text?.offsetHeight || H * 0.4)) };
  const all = { ...b, cx: b.x + b.w / 2, cy: b.y + b.h / 2, r: Math.min(b.w, b.h) / 2, k: clamp(Math.min(b.w, b.h) / 400, 0.95, 1.6), W, H }; return p.ch ? fill({ ...p.ch, fit: p.ch.fit || p.id === 'end' }, all, p.st) : all;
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
const art = (p, i, t, box) => { if (!p.ch) return gone(W * noise(i), H * 1.1, C.ink); const s = p.ch.art(i, box, t, p.st); if (p.id === 'travel') s[7] *= 0.38; return s; }; // quiet stars, because there are words on top

function frame(ms) {
  requestAnimationFrame(frame); if (document.hidden) return; const dt = Math.min(0.04, (ms - then) / 1000); then = ms; const t = calm.matches ? 4 : ms / 1000;
  const tops = parts.map((p) => p.el.getBoundingClientRect()); let at = tops.findLastIndex((r) => r.top <= 0); if (at < 0) at = 0; const next = parts[at + 1], cur = parts[at], k = next ? clamp(1 - tops[at + 1].top / H) : 0;
  for (const [i, p] of [[at, cur], [at + 1, next]]) if (p?.scrub) { const r = tops[i]; p.st.p = calm.matches ? 1 : clamp((-r.top + H * 0.12) / Math.max(1, r.height - H * 0.95)); if (p.id === 'count') p.st.p **= 1.2; }
  if (cur.id === 'open' || from) { pull += ((from ? from.pull : 0) - pull) * (1 - Math.exp(-dt * (from ? 30 : 9))); cur.st.pull = pull; cur.st.lean = (cur.st.lean || 0) + ((m.in ? clamp((m.tx - cur.box.cx) / cur.box.r, -1, 1) : 0) - (cur.st.lean || 0)) * (1 - Math.exp(-dt * 7)); }
  ctx.fillStyle = rgb(cur.bg); ctx.fillRect(0, 0, W, H); if (k > 0) { ctx.fillStyle = rgb(next.bg); edge(tops[at + 1].top, t); }
  // The pointer, smoothed, so paper can answer it.
  const b = cur.box, inside = m.in && k < 0.08 && cur.ch?.touch && m.tx > b.x - 20 && m.tx < b.x + b.w + 20 && m.ty > b.y - 10 && m.ty < b.y + b.h + 10, s = 1 - Math.exp(-dt * 16); if (inside && m.on < 0.02) { m.x = m.tx; m.y = m.ty; } m.px = m.x; m.py = m.y; m.x += (m.tx - m.x) * s; m.y += (m.ty - m.y) * s; m.on += ((inside ? 1 : 0) - m.on) * (1 - Math.exp(-dt * 9));
  // Words step aside while the paper is on its way.
  parts.forEach((p, i) => { const o = calm.matches ? 1 : p === cur && p.pinned ? clamp(1.1 - k * 2.6) : p === next ? clamp((k - (p.pinned ? 0.5 : 0.3)) * 3) : 1, v = o > 0.99 ? '' : o.toFixed(2); if (p.seen !== v) { p.seen = v; p.text.style.opacity = v; } });
  const A0 = cur.box, A1 = next?.box;
  paint(ctx, (i) => {
    const a = art(cur, i, t, A0); if (k <= 0.001) return calm.matches ? a : Touch.move(cur.ch?.touch, i, a, m, A0, cur.st, dt);
    const z = art(next, i, t, A1), e = ease(clamp(k * (next.ch ? 1.5 : 2.6) - noise(i) * 0.45)); if (e <= 0) return a; if (e >= 1) return z;
    const sway = Math.sin(e * PI) * Math.min(W, 1200) * 0.045, f = a[0] * 0.01 + i * 0.02; const o = [0, 1, 2, 3, 4, 5].map((j) => lerp(a[j], z[j], e) + (j > 3 ? 0 : (j % 2 ? Math.sin(f) : Math.cos(f)) * sway)); o.push(mix(a[6], z[6], e), lerp(a[7], z[7], e)); return o;
  }, 1.3);
  for (const [p, o] of [[cur, 1 - k * 7], [next, k * 7 - 6]]) if (p?.ch?.over && o > 0 && p.id !== 'travel') { ctx.globalAlpha = clamp(o); p.ch.over(ctx, p.box, p.st, rgb(p.dark ? C.ivory : C.ink)); ctx.globalAlpha = 1; }
  const up = tops.findLastIndex((r) => r.top <= 38), P = parts[Math.max(0, up)]; if (P !== now) { now = P; document.body.classList.toggle('dark', P.dark); $('meta[name=theme-color]').content = rgb(P.bg); top_.style.backgroundColor = scrollY > 30 ? rgb(P.bg) : ''; }
}

addEventListener('pointermove', (e) => { m.tx = e.clientX; m.ty = e.clientY; m.in = e.pointerType === 'mouse' && !e.target.closest('a,button'); if (from) { from.pull = clamp(Math.hypot(e.clientX - from.x, e.clientY - from.y) / (parts[0].box.r * 0.7)); if (from.pull >= 1) { from = null; document.body.classList.remove('pulling'); play(); } } }, { passive: true });
document.addEventListener('pointerleave', () => (m.in = false));
// Pull the bow to play.
const overBow = (e) => { const b = parts[0].box; return scrollY < H * 0.2 && W > 860 && e.pointerType === 'mouse' && Math.abs(e.clientX - b.cx) < b.w / 2 && Math.abs(e.clientY - b.cy) < b.h / 2; };
addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('a,button,dialog,code,.text>*') || !overBow(e)) return; e.preventDefault(); from = { x: e.clientX, y: e.clientY, pull: 0 }; document.body.classList.add('pulling'); });
addEventListener('pointerup', () => { from = null; document.body.classList.remove('pulling'); });
addEventListener('pointermove', (e) => document.body.classList.toggle('bow', !e.target.closest('a,button,dialog,.text>*') && overBow(e)), { passive: true });

const box_ = $('#play'), show_ = $('#play iframe');
function play() { if (W <= 860 || !box_.showModal) { location.href = 'demo.html#first'; return; } show_.src = 'demo.html#first'; box_.showModal(); show_.focus(); }
for (const a of document.querySelectorAll('[data-play]')) a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); play(); });
box_.addEventListener('close', () => show_.removeAttribute('src')); box_.addEventListener('click', (e) => e.target === box_ && box_.close()); $('.shut').onclick = () => box_.close();

const film = $('video'), hear = $('#hear'); new IntersectionObserver(([e]) => (e.isIntersecting && !calm.matches ? film.play().catch(() => {}) : film.pause()), { threshold: 0.3 }).observe(film);
hear.onclick = () => { film.muted = !film.muted; film.play(); hear.replaceChildren(icon(film.muted ? 'loud' : 'quiet'), h('span', null, film.muted ? 'Turn the sound on' : 'Turn the sound off')); };
for (const b of document.querySelectorAll('.cmd .copy')) b.addEventListener('click', async () => {
  const say_ = b.querySelector('span'), code = b.parentNode.querySelector('code');
  try { await navigator.clipboard.writeText(code.textContent.trim()); say_.textContent = 'Copied'; } catch { getSelection().selectAllChildren(code); say_.textContent = 'Selected'; }
  setTimeout(() => (say_.textContent = 'Copy'), 1800);
});
addEventListener('resize', size); size(); document.fonts.ready.then(size); requestAnimationFrame(frame);
})();
