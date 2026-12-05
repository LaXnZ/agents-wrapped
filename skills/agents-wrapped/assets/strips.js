// One strip of cut paper for each day of the year. Every chapter arranges the same 366 strips its own way,
// and they travel from one arrangement to the next. A strip is
//   [x1, y1, x2, y2, width at the start, width at the end, colour, opacity].
const STRIPS = 366, TAU = Math.PI * 2, PI = Math.PI;
const C = { ivory: [240, 238, 230], ink: [20, 20, 19], clay: [217, 119, 87], fig: [196, 102, 134], sky: [106, 155, 204], olive: [120, 140, 93], kraft: [212, 162, 127], oat: [227, 218, 204], cactus: [188, 209, 202], heather: [203, 202, 219], coral: [235, 206, 206], white: [255, 253, 248], plum: [94, 52, 72], pine: [58, 74, 48], navy: [42, 66, 98], rust: [150, 70, 45] };
const SEASON = [C.sky, C.heather, C.cactus, C.olive, C.kraft, C.clay, C.fig, C.coral, C.clay, C.kraft, C.oat, C.sky];
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2), out = (k) => 1 - (1 - clamp(k)) ** 3;
const noise = (i) => { const x = Math.sin(i * 127.1 + 3.3) * 43758.5453; return x - Math.floor(x); };
const ray = (cx, cy, a, r0, r1, w0, w1, c, o = 1) => [cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, w0, w1, c, o];
const PAPERS = [C.sky, C.olive, C.fig, C.clay, C.kraft];
const gone = (x, y, c = C.ivory) => [x, y, x, y, 0, 0, c, 0];

// DAYS have happened so far. ROUND is once around the circle, which for a year is all of it.
const DAYS = STORY.days, ROUND = STORY.round, MOST = Math.max(1, ...STORY.daily), BUSY = [...STORY.daily].filter(Boolean).sort((a, b) => a - b).at(-Math.ceil(STORY.active * 0.06)) || 1, FROM = new Date(STORY.from + 'T12:00');
const dateOf = (i) => new Date(FROM.getFullYear(), FROM.getMonth(), FROM.getDate() + i, 12);

/** Lays strips out like words in a message: lines of different lengths. Kept on q, so it is worked out once per size. */
function layWords(q, b, count, per = 7) {
  if (q.lay && q.lay.w === b.w && q.lay.h === b.h && q.lay.n === count) return q.lay;
  const lines = Math.max(1, Math.ceil(count / per)), lh = Math.min((b.h * 0.92) / lines, 30 * b.k), W = b.w * 0.9, unit = W / (per * 1.22), at = [];
  for (let l = 0, y = b.cy - (lines * lh) / 2 + lh / 2; l < lines; l++, y += lh) {
    let x = b.x + b.w * 0.05;
    for (let j = 0; j < per && at.length < count; j++) { const w = unit * (0.45 + noise(at.length + 11) * 0.9); at.push([x, y, x + w]); x += w + unit * 0.24; }
  }
  return (q.lay = { w: b.w, h: b.h, n: count, lh, at });
}

/** The see-saw's geometry, shared with its labels: a beam on a foot, tipped by how much has landed. */
const saw = (b, q) => {
  const N = STRIPS - 60, mine = Math.max(5, Math.round(N / (1 + q.r))), theirs = N - mine, rows = Math.ceil(theirs / 8), cx = b.cx, y0 = b.y + b.h * 0.98, ph = b.h * 0.2, L = b.w * 0.4, T = b.h * 0.014, cw = (L * 0.5) / 8, lh = Math.min(b.h * 0.02, (b.h * 0.62) / rows);
  const a = 0.2 * clamp((q.p * theirs - mine) / theirs, -0.25, 1), py = y0 - ph, sin = Math.sin(a), cos = Math.cos(a);
  return { mine, theirs, rows, cx, y0, ph, pw: b.w * 0.16, L, T, cw, lh, at: (s, h) => [cx + s * cos + h * sin, py + s * sin - h * cos] };
};
/** The book's frame: a 2 by 3 cover with a narrow spine to its left, in the story's own colour. As it opens it moves right and shrinks a little, so the open spread fits. */
const tome = (b, q) => { const e = ease(clamp(q?.p || 0)), h0 = Math.min(b.h * 0.94, b.w * 1.2), w0 = h0 / 1.5, k = lerp(1, Math.min(1, (b.w * 0.94) / (2 * w0 * 1.07)), e), w = w0 * k, h = h0 * k; return { w, h, x: lerp(b.cx - w / 2 + w * 0.03, b.cx + w * 0.035, e), y: b.cy - h / 2, sp: w * 0.07, cloth: MINE.deep }; };
/** The receipt: till paper fed out of a slot at the top, as many rows long as its lines plus a barcode. The words are drawn over it. */
const till = (b, q) => { const rows = q.rows || 24, slot = b.h * 0.035, lh = Math.min((b.h * 0.96 - slot) / rows, b.w * 0.052), w = Math.min(b.w * 0.88, lh * 21);
  return { rows, lh, w, x: b.cx - w / 2, top: b.y + slot, slot, len: lh * Math.max(6, Math.round(clamp(q.p) * rows)) }; };
/** The loom for Your languages: where each language's bundle of threads sits, shared with the labels drawn over it. */
const WARP = 300;
const loom = (b, q) => { const gap = b.w * 0.035, x0 = b.x + b.w * 0.02, x1 = b.x + b.w * 0.98, room = x1 - x0 - gap * (q.parts.length - 1); let x = x0;
  const groups = q.parts.map((p) => { const w = (room * p.n) / WARP, g = { x, w, th: Math.min((w / p.n) * 0.62, 3.2 * b.k) }; x += w + gap; return g; }); return { x0, x1, top: b.y + b.h * 0.15, groups }; };
/** Where each juggled ball is now. Throws rise with the drag; before it, the balls wait in the two hands. Shared with the label over the biggest. */
const juggle = (b, q, t) => { const sh = (q.shares || []).length ? q.shares : [1], n = Math.min(12, Math.max(3, q.n || sh.length)), top = Math.max(...sh), k = ease(clamp(q.p)), R = Math.min(b.w, b.h);
  const hl = b.x + b.w * 0.2, hr = b.x + b.w * 0.8, base = b.y + b.h * 0.86, H = b.h * 0.72 * (0.12 + 0.88 * k);
  return { hl, hr, base, balls: Array.from({ length: n }, (_, i) => { const s = sh[i] ?? sh.at(-1) * 0.6, r = R * (0.025 + 0.05 * Math.sqrt(s / top)), u = (t * 0.35 + i / n) % 1, back = u >= 0.5, v = back ? (u - 0.5) * 2 : u * 2;
    const x = back ? lerp(hr, hl, v) : lerp(hl, hr, v), y = base - H * (back ? 0.82 : 1) * 4 * v * (1 - v) - (i % 2) * R * 0.01; return { x, y, r, s }; }) }; };
/** Where every word of the two messages sits, so the month labels can line up with them. */
const twoMessages = (b, q) => { const per = Math.max(1, Math.ceil((q.a + q.b) / 340)), na = Math.ceil(q.a / per), nb = Math.ceil(q.b / per), lh = Math.min(b.h * 0.05, b.w * 0.06), gap = lh * 0.35, at = [];
  const lay = (n, y0, top, off) => { let x = b.x, y = y0; for (let j = 0; j < n; j++) { const len = b.w * (0.05 + 0.08 * noise(j + off)); if (x + len > b.x + b.w) { x = b.x; y += lh; } at.push({ x, y, len, top, j }); x += len + gap; } return y; };
  let ya = b.y + lh, endA = lay(na, ya, true, 3), yb = endA + lh * 3; const endB = lay(nb, yb, false, 101), shift = Math.max(0, (b.y + b.h - endB - lh) / 2 - lh * 0.5);
  for (const w of at) w.y += shift; ya += shift; yb += shift; return { at, lh, ya, yb, nb }; };
const A = {
  /** Your languages: one thread per strip, coloured by file type. Loose and wavy until you pull them tight. */
  weave(i, b, t, q) {
    // 300 upright threads in one bundle per language, with a gap between bundles; the other 66 strips are the cross threads that weave in as you pull.
    const e = ease(clamp(q.p)), L = loom(b, q);
    if (i >= WARP) { const j = i - WARP, y = b.y + b.h * (0.5 + (j / (STRIPS - WARP)) * 0.44), on = clamp((e - (j / (STRIPS - WARP)) * 0.3) * 1.7); return [L.x0, y, L.x0 + (L.x1 - L.x0) * on, y, 1.1 * b.k, 1.1 * b.k, C.ink, on > 0.01 ? 0.13 : 0]; }
    let c = 0, at = 0; while (c < q.parts.length - 1 && i >= at + q.parts[c].n) at += q.parts[c++].n;
    const g = L.groups[c], x = g.x + ((i - at + 0.5) / q.parts[c].n) * g.w, loose = (1 - e) * b.w * 0.035, ph = i * 0.7 + t * 0.6, dim = q.on !== null && q.on !== c ? 0.18 : 1;
    return [x + Math.sin(ph) * loose, L.top, x + Math.sin(ph + 2) * loose, b.y + b.h * 0.96, g.th, g.th, q.parts[c].c, dim];
  },
  /** Team: everyone's clock of the day as a ring, you in the middle and each friend further out. */
  team(i, b, t, q) {
    const n = q.clocks.length, per = Math.floor(STRIPS / n), who = Math.min(n - 1, (i / per) | 0), j = i - who * per; if (who === n - 1 && j >= per) return gone(b.cx, b.cy);
    const clock = q.clocks[who], most = Math.max(1, ...clock), h = Math.min(23, ((j / per) * 24) | 0), R = Math.min(b.w, b.h) * 0.48, band = (R * 0.8) / n, r0 = R * 0.18 + who * band, k = ease(clamp(q.p * 1.3 - who * 0.08));
    return ray(b.cx, b.cy, -PI / 2 + ((j + 0.5) / per) * TAU + (1 - k) * (who % 2 ? 1 : -1), r0, r0 + band * (0.12 + 0.83 * (clock[h] / most) * k), 2 * b.k, 1.4 * b.k, q.colours[who % q.colours.length], 1);
  },
  /** Duet: two clocks of the day, yours and theirs, that slide together. */
  duet(i, b, t, q) {
    const half = STRIPS / 2, mine = i < half, j = mine ? i : i - half, clock = mine ? q.a : q.b, most = Math.max(1, ...clock), h = Math.min(23, ((j / half) * 24) | 0), R = Math.min(b.w * 0.24, b.h * 0.46);
    const k = ease(clamp(q.p)), cx = lerp(b.x + b.w * (mine ? 0.25 : 0.75), b.cx, k), a = -PI / 2 + ((j + 0.5) / half) * TAU, v = clock[h] / most;
    return ray(cx, b.cy, a, R * 0.26, R * (0.3 + 0.7 * v), 2.6 * b.k, 1.4 * b.k, mine ? C.clay : C.sky, mine ? 1 : 0.85);
  },
  /** Word for word: a see-saw. Your few words on one side; theirs land on the other as you drag, and tip it down. */
  seesaw(i, b, t, q) {
    const g = saw(b, q), beam = 30, foot = 30;
    if (i < beam) { const s0 = -g.L + (2 * g.L * i) / beam, s1 = s0 + (2 * g.L) / beam, [x0, y0] = g.at(s0, 0), [x1, y1] = g.at(s1, 0); return [x0, y0, x1, y1, g.T, g.T, C.ink, 1]; }
    if (i < beam + foot) { const k = i - beam, w = g.pw * (1 - k / foot), y = g.y0 - (k + 0.5) * (g.ph / foot); return [g.cx - w / 2, y, g.cx + w / 2, y, (g.ph / foot) * 1.15, (g.ph / foot) * 1.15, C.kraft, 1]; }
    const j = i - beam - foot, right = j >= g.mine, n = right ? j - g.mine : j, cols = right ? 8 : 5, row = (n / cols) | 0, col = n % cols;
    if (right && n >= g.theirs) return gone(g.cx, b.y);
    const shown = right ? clamp(q.p * g.rows - row) : 1, s0 = (right ? 0.58 : -0.66) * g.L + (col - (cols - 1) / 2) * g.cw, h = g.T / 2 + (row + 0.5) * g.lh;
    const [x0, y0] = g.at(s0 - g.cw * 0.42, h), [x1, y1] = g.at(s0 + g.cw * 0.42, h);
    return [x0, y0, x1, y1, g.lh * 0.7, g.lh * 0.7, right ? C.navy : C.clay, shown > 0.02 ? 1 : 0];
  },
  /** Your longest message: one long line of words wound into a coil that grows as you drag. */
  long(i, b, t, q) {
    const shown = Math.min(STRIPS, Math.max(60, Math.round(q.n / 2))); if (i >= shown) return gone(b.cx, b.cy);
    const R = Math.min(b.w, b.h) * 0.48, r0 = R * 0.12, th = 6 * TAU, u = (i + 0.5) / shown;
    if (u > Math.max(0.08, q.p)) return gone(b.cx, b.cy);
    // Each word runs along the curve, from just after the last word to just before the next, so the turns never cross.
    const at = (v) => { const a = Math.sqrt(clamp(v)) * th, r = r0 + ((R - r0) * a) / th; return [b.cx + Math.cos(a) * r, b.cy + Math.sin(a) * r]; }, [x0, y0] = at(u - 0.32 / shown), [x1, y1] = at(u + 0.32 / shown);
    return [x0, y0, x1, y1, R * 0.024, R * 0.024, i % 13 === 5 ? C.clay : C.ink, 0.9];
  },
  /** Coding age: the cross-section of a log. Each ring is one stage of working with agents, grown outwards as they are counted. */
  log(i, b, t, q) {
    const per = 36, j = (i / per) | 0, seg = i % per, R = Math.min(b.w, b.h) * 0.47; if (j >= q.max) return gone(b.cx, b.cy);
    const r = R * (0.12 + (0.88 * (j + 1)) / q.max) * (1 + 0.025 * Math.sin(seg * 0.7 + j)), a0 = (seg / per) * TAU, a1 = a0 + TAU / per, show = j < Math.max(1, q.p * q.n), bark = j === q.max - 1;
    return [b.cx + Math.cos(a0) * r, b.cy + Math.sin(a0) * r, b.cx + Math.cos(a1) * r, b.cy + Math.sin(a1) * r, bark ? R * 0.06 : R * 0.03, bark ? R * 0.06 : R * 0.03, bark ? C.plum : j < q.n ? (j % 2 ? C.rust : C.kraft) : C.white, bark || show ? 1 : j < q.n ? 0 : 0.5];
  },
  /** Your year as a book: a cloth cover of strips on a spine, over a page. Dragging folds the cover open over the spine. */
  book(i, b, t, q) {
    const g = tome(b, q), page = 110, cover = 130, spine = 14, k = Math.cos(clamp(q.p) * PI);
    if (i < page) { const x = g.x + (g.w * (i + 0.5)) / page; return [x, g.y + g.h * 0.012, x, g.y + g.h * 0.988, g.w / page + 0.6, g.w / page + 0.6, C.white, 1]; }
    if (i < page + cover) { const j = i - page, u = (j + 0.5) / cover, x = g.x + (g.w * u) * k, inside = k < 0, w = (g.w / cover) * Math.max(0.15, Math.abs(k)) + 0.6;
      return [x, g.y, x, g.y + g.h, w, w, inside ? mix(C.oat, C.white, 0.4) : mix(g.cloth, C.ink, 0.12 * noise(j)), 1]; }
    if (i < page + cover + spine) { const x = g.x - g.sp + (g.sp * (i - page - cover + 0.5)) / spine; return [x, g.y, x, g.y + g.h, g.sp / spine + 0.6, g.sp / spine + 0.6, mix(g.cloth, C.ink, 0.35), 1]; }
    return gone(b.cx, b.cy);
  },
  /** Your receipt: a strip of till paper that feeds out of the slot as you drag. The words are drawn over it. */
  receipt(i, b, t, q) {
    // Upright strips side by side, so the sides are straight and the bottom tears unevenly, like a real till roll.
    const g = till(b, q), n = 72; if (i >= n) return gone(b.cx, b.y);
    const x = g.x + ((i + 0.5) / n) * g.w, w = (g.w / n) * 1.3, end = g.top + g.len * (0.985 + 0.025 * noise(i + 7)) + (i % 2 ? g.lh * 0.12 : 0);
    return [x, g.top - g.lh * 0.4, x, end, w, w, C.white, 1];
  },
  /** Show, don't tell: every picture you sent, as a small photo dropped on the table. */
  photos(i, b, t, q) {
    const j = i >> 1, frame = !(i & 1); if (j >= q.n) return gone(b.cx, b.y - 40);
    const k = ease(clamp(q.p * 1.4 - noise(j + 3) * 0.4)), x = b.x + b.w * (0.06 + 0.8 * noise(j)), y = b.y + b.h * (0.06 + 0.84 * noise(j + 1)), s = Math.min(b.w, b.h) * 0.075, m = frame ? 0 : s * 0.12;
    const X = lerp(b.cx, x, k), Y = lerp(b.y - 40, y, k);
    return [X + m, Y + (frame ? 0 : -s * 0.08), X + s * 0.9 - m, Y, frame ? s : s * 0.66, frame ? s : s * 0.66, frame ? C.white : PAPERS[j % 5], k > 0.01 ? 1 : 0, 1];
  },
  /** Things went wrong: lines of words, and a red line struck through each one as you drag. */
  strike(i, b, t, q) {
    const L = layWords(q, b, 96, 6), lines = Math.ceil(96 / 6);
    if (i < 96) { const s = L.at[i], gone_ = ease(clamp(q.p * lines - ((i / 6) | 0))); return [s[0], s[1], s[2], s[1], L.lh * 0.36, L.lh * 0.36, C.ink, 0.85 - gone_ * 0.55]; }
    const l = i - 96; if (l >= lines) return gone(b.cx, b.cy);
    const row = L.at.slice(l * 6, l * 6 + 6), x0 = row[0][0] - 6 * b.k, x1 = row.at(-1)[2] + 6 * b.k, y = row[0][1], k = ease(clamp(q.p * lines - l));
    return [x0, y + (noise(l) - 0.5) * L.lh * 0.3, lerp(x0, x1, k), y + (noise(l + 9) - 0.5) * L.lh * 0.5, L.lh * 0.26, L.lh * 0.2, C.clay, k > 0.01 ? 1 : 0];
  },
  /** Two piles of paper side by side, dropped in plank by plank. Curious or commanding, plan first. */
  piles(i, b, t, q) {
    const nL = Math.max(1, Math.round(STRIPS * q.a / (q.a + q.b))), left = i < nL, j = left ? i : i - nL, n = left ? nL : STRIPS - nL, rh = Math.min((b.h * 0.8) / Math.max(nL, STRIPS - nL), 7 * b.k);
    const x = b.x + b.w * (left ? 0.27 : 0.73), w = b.w * 0.34 * (0.86 + 0.14 * noise(i)), y = b.y + b.h - (j + 0.5) * rh, k = ease(clamp(q.p * 1.5 - (j / n) * 0.5)), tilt = (noise(i + 2) - 0.5) * 4 * b.k;
    return [x - w / 2, lerp(b.y - 30, y + tilt, k), x + w / 2, lerp(b.y - 30, y - tilt, k), rh * 0.92, rh * 0.92, left ? q.ca : q.cb, k > 0.02 ? 1 : 0];
  },
  /** Juggler: one paper ball for each project, thrown up and around. */
  arch(i, b, t, q) {
    // A juggling cascade: each ball flies from one hand to the other and back on two arcs, sized by its project's share.
    if (!i) q.at = t; // the label over the biggest ball uses the same moment
    const J = juggle(b, q, t), n = J.balls.length, per = Math.floor(STRIPS / n), ball = Math.min(n - 1, (i / per) | 0), j = i - ball * per; if (ball === n - 1 && j >= per) return gone(b.cx, b.cy);
    const B = J.balls[ball]; return ray(B.x, B.y, (j / per) * TAU + t * 0.6, 0, B.r, B.r * 0.5, 0, PAPERS[ball % 5], 1);
  },
  /** What it co-wrote: one strip for each commit, climbing a branch drawing like a git graph. */
  branch(i, b, t, q) {
    const n = Math.min(STRIPS, q.n); if (i >= n) return gone(b.cx, b.y + b.h);
    const w = (x) => Math.max(-1, Math.min(1, Math.sin(x * 0.045) * 1.5 + Math.sin(x * 0.11) * 0.3)), X = (x) => b.cx + w(x) * b.w * 0.26, Y = (x) => b.y + b.h * 0.98 - (x / n) * b.h * 0.96;
    const dot = i % 12 === 0, lane = Math.round(w(i)) + 1, on = i < n * q.p;
    return dot ? [X(i) - 6 * b.k, Y(i), X(i) + 6 * b.k, Y(i), 12 * b.k, 12 * b.k, [C.sky, C.ink, C.clay][lane], on ? 1 : 0] : [X(Math.max(0, i - 1)), Y(Math.max(0, i - 1)), X(i), Y(i), 4 * b.k, 4 * b.k, [C.sky, C.ink, C.clay][lane], on ? 1 : 0];
  },
  /** Your weather: sun rays for the good moments, a warm glow, rain for the stuck ones, fog and a breeze. */
  weather(i, b, t, q) {
    let c = 0, at = 0; while (c < q.parts.length - 1 && i >= at + q.parts[c].n) at += q.parts[c++].n;
    const part = q.parts[c], j = i - at, k = ease(clamp(q.p * 1.3 - noise(i) * 0.3)), sx = b.x + b.w * 0.66, sy = b.y + b.h * 0.3, R = Math.min(b.w, b.h);
    let s;
    if (part.k === 'sunny') s = ray(sx, sy, (j / part.n) * TAU + t * 0.03, R * 0.13, R * (0.2 + 0.1 * noise(i + 2)), 3 * b.k, 1.5 * b.k, part.c, 1);
    else if (part.k === 'warm') s = ray(sx, sy, (j / part.n) * TAU - t * 0.02, R * 0.02, R * (0.07 + 0.05 * noise(i + 4)), 4 * b.k, 3 * b.k, part.c, 1);
    else if (part.k === 'stormy') { const x = b.x + b.w * (0.04 + 0.62 * noise(i + 1)), y = b.y + b.h * (0.3 + 0.62 * ((noise(i + 3) + t * 0.22) % 1)); s = [x, y, x - 5 * b.k, y + 17 * b.k, 2.6 * b.k, 2.6 * b.k, part.c, 1]; }
    else if (part.k === 'foggy') { const x = b.x + b.w * (noise(i + 5) * 0.8) + Math.sin(t * 0.3 + i) * 6 * b.k, y = b.y + b.h * (0.84 + 0.13 * noise(i + 6)); s = [x, y, x + (40 + 60 * noise(i + 7)) * b.k, y, 5 * b.k, 5 * b.k, part.c, 0.55]; }
    else { const x = b.x + b.w * ((noise(i + 8) + t * 0.04) % 1), y = b.y + b.h * (0.55 + 0.2 * noise(i + 9)) + Math.sin(x * 0.03 + t) * 8 * b.k; s = [x, y, x + 22 * b.k, y + Math.sin(x * 0.03 + t + 1) * 4 * b.k, 3 * b.k, 3 * b.k, part.c, 1]; }
    const dim = q.on && q.on !== part.k ? 0.22 : 1, fx = b.cx + (noise(i) - 0.5) * b.w, fy = b.y + b.h + 30;
    return [lerp(fx, s[0], k), lerp(fy, s[1], k), lerp(fx, s[2], k), lerp(fy, s[3], k), s[4], s[5], s[6], s[7] * dim * (k > 0.01 ? 1 : 0)];
  },
  /** Then and now: one message as lines of words. It shrinks or grows from the first month's length to the last. */
  words(i, b, t, q) {
    // Two messages, one above the other: the first month's (always there) and the last month's, which types itself in as you drag. One strip for each word.
    const T = twoMessages(b, q), w = T.at[i]; if (!w) return gone(b.cx, b.cy);
    const show = w.top ? 1 : clamp(ease(clamp(q.p)) * T.nb - w.j);
    return [w.x, w.y, w.x + w.len, w.y, T.lh * 0.42, T.lh * 0.42, w.top ? C.ink : C.clay, show > 0.02 ? (w.top ? 0.85 : 1) : 0];
  },
  /** Streak and rest: the year as rows of months. The longest streak lights up, or the longest break opens. */
  chain(i, b, t, q) {
    if (i >= DAYS) return gone(b.cx, b.y + b.h);
    const d = dateOf(i), row = (d.getFullYear() - FROM.getFullYear()) * 12 + d.getMonth() - FROM.getMonth(), cw = b.w / 31, rh = b.h / q.rows;
    const x = b.x + (d.getDate() - 0.5) * cw, y = b.y + (row + 0.5) * rh, n = STORY.daily[i], [from, len] = q.show === 'rest' ? q.r : q.s, lit = i >= from && i < from + len * q.k;
    const h = lit ? rh * 0.78 : n ? rh * (0.22 + 0.42 * Math.min(1, n / BUSY)) : rh * 0.1;
    return [x, y + h / 2, x, y - h / 2, cw * 0.56, cw * 0.56, lit ? (q.show === 'rest' ? C.sky : C.clay) : C.ink, lit ? 1 : n ? 0.6 : 0.2];
  },
  /** The interrupter: a reply types itself out, line by line, until you stop it. */
  typing(i, b, t, q) {
    const L = layWords(q, b, 120, 8), s = L.at[i];
    if (!s) return gone(b.cx, b.cy);
    const run = 24 + (t * 14) % 110; if (i === 0 && q.p > 0 && q.cut == null) q.cut = run;
    const shown = i < (q.cut ?? run), k = clamp(q.p), fall = k * (noise(i) - 0.35) * L.lh * 0.7;
    return [s[0], s[1] + fall, s[2], s[1] + fall * 0.6, L.lh * 0.34, L.lh * 0.34, mix(C.ink, C.clay, k), shown ? 1 : 0];
  },
  /** Helpers: one strip for each helper you sent, gathered around you and then sent out. */
  swarm(i, b, t, q) {
    if (i >= q.n) return gone(b.cx, b.cy);
    const k = ease(clamp(q.p * 1.2 - noise(i) * 0.2)), a = noise(i) * TAU + t * 0.04, r = b.r * (0.1 + 0.86 * Math.sqrt(noise(i + 7)) * k + 0.04), x = b.cx + Math.cos(a) * r, y = b.cy + Math.sin(a) * r * 0.9, l = (7 + 9 * noise(i + 3)) * b.k;
    return [x - Math.cos(a) * l / 2, y - Math.sin(a) * l / 2, x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2, 4 * b.k, 4 * b.k, PAPERS[i % 5], 1];
  },
  /** A parcel tied with ribbon. */
  parcel(i, b, t, q = {}) {
    const w = Math.min(b.w * 0.97, b.h * 1.2), h = Math.min(w * 0.92, b.h * 0.84), s = w * 0.9, x = b.cx - w / 2, y = b.cy - h / 2 + s * 0.03, sway = Math.sin(t * 1.4) * 0.03 + Math.max(0, Math.sin(t * 1.15) - 0.86) * Math.sin(t * 21) * 0.5; // a small wiggle now and then, asking to be pulled
    if (i < 280) { const k = i / 280, yy = y + k * h; return [x + noise(i) * 3, yy, x + w - noise(i + 9) * 3, yy, h / 130, h / 130, mix(C.kraft, C.oat, noise(i) * 0.4), 1]; }
    if (i < 304) { const k = (i - 280) / 24; return [b.cx - w * 0.055 + k * w * 0.11, y - 2, b.cx - w * 0.055 + k * w * 0.11, y + h + 2, 4, 4, mix(C.clay, C.rust, noise(i) * 0.25), 1]; }
    if (i < 324) { const k = (i - 304) / 20, yy = y + h * 0.36 + k * h * 0.12; return [x - 2, yy, x + w + 2, yy, 4, 4, mix(C.clay, C.rust, noise(i) * 0.25), 1]; }
    const k = (i - 324) / 42, side = k < 0.5 ? -1 : 1, kk = (k % 0.5) * 2, pull = q.pull || 0, a = -PI / 2 + side * (0.25 + kk * 1.15) * (1 - pull * 0.55) + sway * side + (q.lean || 0) * 0.16;
    return ray(b.cx, y + h * 0.42, a, s * 0.03, s * (0.2 + 0.17 * Math.sin(kk * PI)) * (1 + pull * 0.75), 3, s * 0.03 * (1 - pull * 0.45), mix(C.clay, C.rust, noise(i) * 0.3));
  },
  // One huge day shouldn't flatten the rest, so most of the length comes from a normal busy day.
  /** The year as a spark: each ray is a day, and its length is how much you said. */
  spark(i, b, t, o = {}) {
    if (i >= ROUND) return gone(b.cx, b.cy);
    const n = STORY.daily[i] || 0, R = b.r, a = -PI / 2 + (i / ROUND) * TAU + (o.still ? 0 : Math.sin(t * 0.12) * 0.04), lit = !o.range || (i >= o.range[0] && i < o.range[1]), mine = o.pick === i;
    const r0 = R * 0.17, len = n ? R * (0.08 + 0.56 * Math.min(1, Math.sqrt(n / BUSY)) + 0.18 * (n / MOST)) : R * 0.03, w = (TAU / ROUND) * R;
    const c = o.colour || SEASON[dateOf(i).getMonth()];
    return ray(b.cx, b.cy, a, r0, r0 + len * (mine ? 1.06 : 1), w * 0.16, n ? w * (mine ? 1.9 : 0.86) : w * 0.24, mine ? (o.hot || C.white) : c, i >= DAYS ? 0.4 : lit ? 1 : 0.14);
  },
  dawn(i, b, t, p) {
    const R = Math.min(b.w * 0.86, b.h * 0.96), land = b.y + b.h - 8, cy = land + R * 0.74 * (1 - p), a = PI + ((i + 0.5) / STRIPS) * PI, l = 0.78 + 0.22 * Math.sin(i * 0.9 + t * 0.7) * Math.sin(i * 0.23 - t * 0.4);
    const up = -Math.sin(a), r0 = Math.max(R * 0.42, (cy - land) / Math.max(up, 0.001)); const under = r0 - R * l; if (under > 0) { const z = Math.min(1, under / (R * 0.25)) * (1 + noise(i + 2) ** 3 * 5) * (0.75 + 0.25 * Math.sin(t * 2 + i)) * b.k, sx = b.x + noise(i + 90) * b.w, sy = b.y + noise(i + 91) * (b.h * 0.9 - R * 0.14); return [sx - 0.5, sy, sx + 0.5, sy, z, z, C.white, 0.95]; } // still below the ground, so it is a star
    return ray(b.cx, cy, a, r0, R * l, 1.5, R * 0.011, mix(C.white, C.kraft, noise(i) * 0.75));
  },
  /** Strips drop onto a heap as the count goes up. */
  pile(i, b, t, p) {
    const k = i / STRIPS, on = out((p * 1.08 - k) * 9), g = (noise(i) + noise(i + 77) + noise(i + 191)) / 3 - 0.5, x = b.cx + g * b.w * 1.08;
    const top = b.h * 0.86 * Math.exp(-((g * 4.1) ** 2)), y = b.y + b.h * 0.93 - top * (k ** 0.8), a = (noise(i + 31) - 0.5) * 2.4, L = Math.min(b.w, b.h) * (0.07 + noise(i + 5) * 0.07), cols = Math.max(6, Math.round(Math.sqrt((STRIPS * b.w) / b.h) * 0.62)), rows = Math.ceil(STRIPS / cols), X = b.x + (((i % cols) + 0.5) / cols) * b.w, Y = b.y + (rows - 0.5 - ((i / cols) | 0)) * (b.h / rows), L0 = (b.w / cols) * (0.2 + noise(i + 5) * 0.2); // lined up like a long chat, until someone shakes them
    const c = [C.ivory, C.ink, C.white, C.oat, C.fig, C.sky][(noise(i + 400) * 6) | 0];
    const a1 = a * on, L1 = lerp(L0, L, on), x1 = lerp(X, x, on), y1 = lerp(Y, y, on * on); return [x1 - Math.cos(a1) * L1, y1 - Math.sin(a1) * L1, x1 + Math.cos(a1) * L1, y1 + Math.sin(a1) * L1, 5, 7, c, 1];
  },
  dial(i, b, t, q) {
    if (i >= ROUND) return gone(b.cx, b.cy);
    const a = -PI / 2 + (i / ROUND) * TAU, w = (TAU / ROUND) * b.r, on = i < (q.shown ?? q.guess), near = !q.locked && Math.abs(i - q.guess) < 2;
    return ray(b.cx, b.cy, a, b.r * 0.66, b.r * (near ? 1 : on ? 0.93 : 0.74), w * 0.5, w * 0.8, on ? (q.locked && i >= q.guess ? C.clay : C.ink) : C.kraft, on ? 1 : 0.75);
  },
  books(i, b, t, q) {
    const n = q.spines.length, gap = 5, per = STRIPS / n, s = Math.min(n - 1, (i / per) | 0), k = (i - s * per) / per, all = q.spines.reduce((x, z) => x + z.w, 0), W = Math.min(b.w, b.h * 1.5), tilt = b.h * q.spines[n - 1].h * 0.11, u = (W - tilt - gap * (n - 1)) / all;
    const x0 = b.cx - W / 2 + q.spines.slice(0, s).reduce((x, z) => x + z.w * u + gap, 0), w = q.spines[s].w * u, h = b.h * q.spines[s].h, lean = s === n - 1 ? tilt : 0, x = x0 + (k + 0.5 / per) * w + lean, base = b.y + b.h - 6 - (s === q.out ? b.h * 0.085 * (q.lift ?? 1) : 0);
    const band = k > 0.14 && k < 0.2;
    return [x, base, x - lean, base - h, w / per + 0.9, w / per + 0.9, band ? C.ivory : mix(q.spines[s].c, C.ink, noise(i) * 0.07), 1];
  },
  /** A knot that straightens into lines of text. */
  knot(i, b, t, p) {
    const row = i % 12, col = (i / 12) | 0, cols = 31, w = b.w * 0.94, x = b.cx - w / 2 + (col / cols) * w, y = b.y + b.h * (0.1 + (row / 12) * 0.86), L = (w / cols) * (0.45 + noise(i) * 0.45), end = row % 4 === 3 && col > 12 + noise(row) * 12;
    const a = noise(i) * TAU + t * 0.1 * (noise(i + 3) - 0.5), r = Math.sqrt(noise(i + 50)), rx = b.w * 0.5, ry = Math.min(b.h * 0.47, b.w * 0.56), a2 = a + 2 + noise(i + 9) * 2.2, k = ease(clamp(p * 1.5 - noise(i + 70) * 0.5));
    const m = [b.cx + Math.cos(a) * r * rx, b.cy + Math.sin(a) * r * ry, b.cx + Math.cos(a2) * r * rx, b.cy + Math.sin(a2) * r * ry];
    return [lerp(m[0], x, k), lerp(m[1], y, k), lerp(m[2], x + L, k), lerp(m[3], y, k), lerp(4, 7, k), lerp(5, 7, k), noise(i + 8) > 0.5 ? C.ivory : mix(C.plum, C.fig, noise(i) * 0.3), end ? 1 - k : 1];
  },
  /** Counting by hand: four strokes and one across. */
  tally(i, b, t, q) {
    const n = Math.min(STRIPS, Math.max(1, Math.round(q.count / q.each))), groups = Math.ceil(n / 5), cols = Math.max(1, Math.ceil(Math.sqrt((groups * b.w) / b.h / 0.95))), rows = Math.ceil(groups / cols);
    const cell = Math.min(b.w / cols, b.h / rows, b.r * 0.62), g = (i / 5) | 0, m = i % 5, x = b.cx - (cols * cell) / 2 + (g % cols) * cell, y = b.cy - (rows * cell) / 2 + ((g / cols) | 0) * cell, w = cell * 0.085;
    if (i >= n) return gone(b.cx, b.y + b.h + 60, C.ink);
    if (m === 4) return [x + cell * 0.1, y + cell * 0.68, x + cell * 0.86, y + cell * 0.3, w, w * 1.2, C.clay, 1];
    const sx = x + cell * (0.2 + m * 0.18), tilt = (noise(i) - 0.5) * cell * 0.08;
    return [sx + tilt, y + cell * 0.16, sx - tilt, y + cell * 0.82, w, w * 1.15, C.ink, 1];
  },
  clock(i, b, t, q) {
    const h = (i / 15.25) | 0, k = (i % 15.25) / 15.25, n = STORY.clock[h] / Math.max(1, ...STORY.clock), on = h === q.hour, a = -PI / 2 + ((h + 0.06 + k * 0.88) / 24) * TAU;
    return ray(b.cx, b.cy, a, b.r * 0.24, b.r * (0.27 + 0.6 * Math.sqrt(n) + (on ? 0.1 : 0)), 1, b.r * 0.021, on ? C.clay : q.dark ? C.heather : C.ink, on ? 1 : q.dark ? 0.7 : 0.82);
  },
  /** Stacks of paper, one for each kind of work. */
  stacks(i, b, t, q) {
    const n = q.cols.length; let c = 0, s = 0; while (c < n - 1 && i >= s + q.cols[c].n) s += q.cols[c++].n;
    const j = i - s, cw = b.w / n, x = b.x + cw * (c + 0.5), w = cw * 0.72, hi = Math.max(...q.cols.map((x) => x.n)), dh = (b.h - 34 * b.k) / hi, y = b.y + b.h - 30 * b.k - j * dh, off = (noise(i) - 0.5) * cw * 0.09, on = c === q.on;
    if (j >= q.cols[c].n) return gone(x, b.y + b.h - 30 * b.k);
    return [x - w / 2 + off, y, x + w / 2 + off, y + (noise(i + 3) - 0.5) * 2, dh + 0.8, dh + 0.8, mix(q.cols[c].c, C.ink, noise(i + 2) * 0.12), on ? 1 : 0.62];
  },
  /** A small spark for each agent. */
  crew(i, b, t, q) {
    let c = 0, s = 0; while (c < q.crew.length - 1 && i >= s + q.crew[c].n) s += q.crew[c++].n;
    const g = q.crew[c], j = i - s, x = b.x + g.x * b.w, y = b.y + g.y * b.h, R = g.r * Math.min(b.w, b.h * 1.15), a = (j / g.n) * TAU + t * 0.1 * (c % 2 ? -1 : 1), on = c === q.on;
    return ray(x, y, a, R * 0.32, R * (0.7 + 0.3 * noise(i * 3 + c)), 1.2, Math.min((TAU / g.n) * R * 0.6, R * 0.2), on ? C.clay : g.c, 1);
  },
  burst(i, b, t, q = {}) {
    const R = Math.hypot(b.W, b.H) * 0.62, a = (i / STRIPS) * TAU + t * 0.03, wide = i % 6 < 3;
    return ray(b.cx, b.cy, a, R * 0.02, R, 0.5, wide ? R * 0.0185 : 0, q.c || C.coral, wide ? 1 : 0);
  },
  rows(i, b, t, q) {
    const n = q.rows.length, per = STRIPS / n, r = (i / per) | 0, k = (i % per) / per, rh = b.h / n, on = k <= q.rows[r].v * q.p, x = b.x + k * b.w, y = b.y + rh * (r + 0.62), h = rh * 0.2, tilt = (noise(i) - 0.5) * 3;
    return [x + tilt, y, x - tilt, y + h * 2, b.w / per * 0.62, b.w / per * 0.62, on ? C.ink : C.ivory, on ? 1 : 0.55];
  },
  /** The biggest day as a skyline, one building for each hour. */
  skyline(i, b, t, q) {
    const h = (i / 15.25) | 0, k = (i % 15.25) / 15.25, m = Math.max(1, ...q.hours), v = q.hours[h] / m, cw = b.w / 24, x = b.x + (h + 0.06 + k * 0.88) * cw, on = out(q.p * 2 - h / 24), H = (b.h - 26 * b.k) * (v ? 0.08 + 0.92 * v : 0.012), base = b.y + b.h - 22 * b.k, top = q.hours[h] === m;
    // Before it is built it is a stack of planks.
    const j = (i * 47) % STRIPS, th = (b.h * 0.74) / STRIPS, row = (j / 3) | 0, pw = b.w / 3, px = b.x + (j % 3) * pw + (noise(i + 4) - 0.5) * 8, py = base - row * th * 3 - th * 1.5, w = lerp(th * 2.5, cw / 13, on);
    return [lerp(px + 8, x, on), lerp(py, base, on), lerp(px + pw - 8, x, on), lerp(py, base - H, on), w, w, top ? C.ivory : mix(C.ink, C.rust, noise(h) * 0.35), 1];
  },
  warp(i, b, t, q) {
    const a = noise(i) * TAU, sp = 0.16 + noise(i + 5) * 0.3, z = (noise(i + 9) + t * sp * 0.5 + (q.jump || 0) * 0.4) % 1, R = Math.hypot(b.W, b.H) * 0.6, r = 0.13 + z * z * 0.95, l = 0.02 + z * 0.12;
    return ray(b.cx, b.cy, a, R * r, R * (r + l), z * 2, z * 8 + 0.5, [C.clay, C.heather, C.sky, C.kraft, C.fig][(noise(i + 21) * 5) | 0], clamp(z * 2.4) * (Math.sin(a) * R * (r + l) > b.h * 0.45 ? 0.12 : 0.9));
  },
  /** A picture engraved in upright lines. */
  engrave(i, b, t, q) {
    const g = q.lines[i]; if (!g) return gone(b.cx, b.cy, C.ivory);
    const s = b.r / 50, x = b.cx + (g[0] - 50) * s, k = out(q.p * 1.8 - g[0] / 130), [y0, y1] = (q.ends ||= [Math.min(...q.lines.map((z) => z[1])), Math.max(...q.lines.map((z) => z[2]))]), w = lerp(0.28, g[3], k) * s, // a sheet of lined paper, until someone brushes it
      sway = Math.sin(t * 0.9 + g[0] * 0.1) * 0.5 * s;
    return [x, b.cy + (lerp(y0, g[1], k) - 50) * s + sway, x, b.cy + (lerp(y1, g[2], k) - 50) * s + sway, w, w, q.ink || C.ivory, lerp(0.75, 1, k)];
  },
  /** Two rings that sit close together or far apart. */
  rings(i, b, t, q) {
    const side = i % 2, j = (i / 2) | 0, f = 1.9 * (1 - q.close) + 0.28, fits = (z) => Math.min(b.w / (2 + f * Math.cos(z)), b.h / (2 + f * Math.sin(z)));
    let tip = 0, r = 0; for (let z = 0; z < 1.1; z += 0.05) if (fits(z) > r) { r = fits(z); tip = z; } // the slope that leaves the most room for both
    const far = r * f * out(q.p * 1.3), x = b.cx + (side ? 1 : -1) * Math.cos(tip) * (far / 2), y = b.cy + (side ? 1 : -1) * Math.sin(tip) * (far / 2), a = (j / 183) * TAU + (side ? -1 : 1) * t * 0.05, wave = 0.86 + 0.14 * noise(j * 7 + side);
    return ray(x, y, a, r * 0.64, r * wave, 1.4, r * 0.026, side ? C.clay : C.ink, 0.94);
  },
  /** The year as squares: a column for each week, a row for each weekday, darker when you said more. */
  squares(i, b, t, q) {
    if (i >= ROUND) return gone(b.cx, b.cy); const g = sheet(b), [x, y] = g.at(i), on = out(q.p * DAYS * 0.16 - i * 0.16 + 0.001), lv = i < DAYS ? level(STORY.daily[i]) : 0, z = g.cell * 0.84 * (lv && on > 0 ? 0.6 + 0.4 * on : 1);
    return [x - z / 2, y, x + z / 2, y, z, z, on > 0 ? LEVELS[lv] : LEVELS[0], i < DAYS ? 1 : 0.4, 1];
  },
  /** The tunnel of the time machine, with the days of the month you are in at its end. */
  month(i, b, t, q) {
    const m = q.month, n = m ? m.len : 0; if (i >= n) return A.warp(i, b, t, q);
    const c = Math.min(b.w / 7.6, b.h / (m.rows + 1.4)), k = i + m.skip, v = STORY.daily[m.from + i] || 0, r = v ? c * (0.12 + 0.3 * Math.min(1, Math.sqrt(v / BUSY))) : c * 0.05, x = b.cx + ((k % 7) - 3) * c, y = b.cy + (((k / 7) | 0) - (m.rows - 1) / 2) * c;
    return [x - 0.5, y, x + 0.5, y, r * 2, r * 2, v ? C.ivory : C.kraft, v ? 1 : 0.7];
  },
  /** An envelope with a wax seal. The flap turns up as it opens. */
  envelope(i, b, t, q) {
    const { w, h, x, y, fh, way } = post(b, q.p), right = x + w;
    if (i < 230) { const yy = y + ((i + 0.5) / 230) * h, th = h / 230 + 0.9; return [x + noise(i) * 2, yy, right - noise(i + 9) * 2, yy, th, th, mix(C.white, C.oat, 0.12 + noise(i + 4) * 0.2), 1]; }
    if (i < 232) return [i === 230 ? x + 3 : right - 3, y + h - 3, b.cx, y + h * 0.47, w * 0.005, w * 0.005, mix(C.oat, C.kraft, 0.5), 0.59];
    if (i < 312) { const k = (i - 231.5) / 80, yy = y + way * fh * k, hw = (w / 2) * (1 - k), th = (fh * Math.abs(way)) / 80 + 1; return [b.cx - hw, yy, b.cx + hw, yy, th, th, mix(C.oat, C.kraft, 0.2 + noise(i) * 0.22), 1]; }
    const R = w * 0.088, cy = y + way * fh * 0.9, j = i - 312; if (j < 42) return ray(b.cx, cy, (j / 42) * TAU, 0, R * (0.93 + 0.1 * noise(j)), 1, (TAU / 42) * R * 1.25, mix(C.plum, C.fig, 0.12 + noise(j + 3) * 0.14));
    return ray(b.cx, cy, ((j - 42) / 12) * TAU, R * 0.16, R * (0.5 + 0.18 * noise(j + 2)), R * 0.06, R * 0.13, C.ivory);
  },
};

// Simple pictures on a 100 by 100 sheet, cut with upright lines. The first seven are the personalities.
const PICTURES = {
  eye: (p) => { p.moveTo(4, 50); p.quadraticCurveTo(50, 4, 96, 50); p.quadraticCurveTo(50, 96, 4, 50); p.moveTo(71, 50); p.arc(50, 50, 21, 0, TAU); p.moveTo(60, 50); p.arc(50, 50, 10, 0, TAU); },
  lens: (p) => { p.arc(42, 42, 34, 0, TAU); p.moveTo(66, 42); p.arc(42, 42, 24, 0, TAU); p.moveTo(64, 72); p.lineTo(72, 64); p.lineTo(96, 88); p.lineTo(88, 96); p.closePath(); },
  blocks: (p) => { p.rect(6, 62, 27, 32); p.rect(36.5, 62, 27, 32); p.rect(67, 62, 27, 32); p.rect(21, 33, 27, 26); p.rect(52, 33, 27, 26); p.moveTo(36, 30); p.lineTo(50, 5); p.lineTo(64, 30); p.closePath(); },
  book: (p) => { p.moveTo(48, 24); p.quadraticCurveTo(26, 10, 4, 20); p.lineTo(4, 80); p.quadraticCurveTo(26, 70, 48, 84); p.closePath(); p.moveTo(52, 24); p.quadraticCurveTo(74, 10, 96, 20); p.lineTo(96, 80); p.quadraticCurveTo(74, 70, 52, 84); p.closePath(); },
  peaks: (p) => { p.moveTo(2, 90); p.lineTo(36, 22); p.lineTo(52, 54); p.lineTo(62, 38); p.lineTo(98, 90); p.closePath(); },
  boat: (p) => { p.moveTo(8, 70); p.lineTo(92, 70); p.lineTo(78, 92); p.lineTo(22, 92); p.closePath(); p.moveTo(46, 6); p.lineTo(46, 64); p.lineTo(10, 64); p.closePath(); p.moveTo(52, 18); p.lineTo(88, 64); p.lineTo(52, 64); p.closePath(); },
  rook: (p) => { p.moveTo(22, 8); p.lineTo(36, 8); p.lineTo(36, 18); p.lineTo(43, 18); p.lineTo(43, 8); p.lineTo(57, 8); p.lineTo(57, 18); p.lineTo(64, 18); p.lineTo(64, 8); p.lineTo(78, 8); p.lineTo(78, 32); p.lineTo(68, 40); p.lineTo(72, 74); p.lineTo(82, 82); p.lineTo(82, 94); p.lineTo(18, 94); p.lineTo(18, 82); p.lineTo(28, 74); p.lineTo(32, 40); p.lineTo(22, 32); p.closePath(); },
  moon: (p) => { p.arc(46, 50, 42, 0.349, -1.525); p.arc(64, 38, 34, -2.063, 0.887, true); p.closePath(); },
  sun: (p) => { p.arc(50, 50, 26, 0, TAU); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, r = (x, o) => [50 + Math.cos(a) * x - Math.sin(a) * o, 50 + Math.sin(a) * x + Math.cos(a) * o]; p.moveTo(...r(32, -3.4)); p.lineTo(...r(48, -2.6)); p.lineTo(...r(48, 2.6)); p.lineTo(...r(32, 3.4)); p.closePath(); } },
  sunrise: (p) => { p.arc(50, 70, 28, PI, TAU); p.closePath(); p.rect(4, 76, 92, 6); p.rect(18, 87, 64, 6); for (let i = 1; i < 8; i++) { const a = PI + (i / 8) * PI, r = (x, o) => [50 + Math.cos(a) * x - Math.sin(a) * o, 70 + Math.sin(a) * x + Math.cos(a) * o]; p.moveTo(...r(34, -3)); p.lineTo(...r(50, -2.4)); p.lineTo(...r(50, 2.4)); p.lineTo(...r(34, 3)); p.closePath(); } },
  sunset: (p) => { p.arc(50, 64, 38, PI * 1.02, -PI * 0.02); p.closePath(); p.rect(6, 69, 88, 5); p.rect(18, 79, 64, 5); p.rect(32, 89, 36, 5); },
  camera: (p) => { p.moveTo(6, 30); p.lineTo(28, 30); p.lineTo(36, 18); p.lineTo(64, 18); p.lineTo(72, 30); p.lineTo(94, 30); p.lineTo(94, 84); p.lineTo(6, 84); p.closePath(); p.moveTo(72, 56); p.arc(50, 56, 22, 0, TAU); p.moveTo(63, 56); p.arc(50, 56, 13, 0, TAU); },
  question: (p) => { p.moveTo(20, 32); p.bezierCurveTo(20, -2, 82, -4, 82, 32); p.bezierCurveTo(82, 54, 58, 52, 58, 70); p.lineTo(42, 70); p.bezierCurveTo(42, 44, 64, 46, 64, 32); p.bezierCurveTo(64, 14, 38, 14, 38, 32); p.closePath(); p.moveTo(60, 86); p.arc(50, 86, 10, 0, TAU); },
  bolt: (p) => { p.moveTo(60, 2); p.lineTo(18, 58); p.lineTo(46, 58); p.lineTo(36, 98); p.lineTo(82, 38); p.lineTo(53, 38); p.closePath(); },
  feather: (p) => { p.moveTo(92, 6); p.bezierCurveTo(40, 6, 14, 40, 24, 74); p.lineTo(8, 94); p.lineTo(14, 98); p.lineTo(31, 80); p.bezierCurveTo(70, 84, 96, 50, 92, 6); p.closePath(); p.moveTo(74, 28); p.lineTo(34, 68); p.lineTo(38, 70); p.lineTo(77, 31); p.closePath(); },
  heart: (p) => { p.moveTo(50, 92); p.bezierCurveTo(-10, 52, 4, 10, 30, 10); p.bezierCurveTo(42, 10, 48, 18, 50, 26); p.bezierCurveTo(52, 18, 58, 10, 70, 10); p.bezierCurveTo(96, 10, 110, 52, 50, 92); p.closePath(); },
  calendar: (p) => { p.rect(8, 16, 84, 18); p.rect(22, 6, 8, 8); p.rect(70, 6, 8, 8); for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) p.rect(8 + x * 17.2, 40 + y * 18, 14, 14); },
  bridge: (p) => { p.rect(2, 60, 96, 8); p.rect(20, 14, 7, 82); p.rect(73, 14, 7, 82); p.moveTo(27, 18); p.quadraticCurveTo(50, 78, 73, 18); p.lineTo(73, 26); p.quadraticCurveTo(50, 84, 27, 26); p.closePath(); p.moveTo(20, 18); p.lineTo(2, 56); p.lineTo(2, 60); p.lineTo(8, 60); p.lineTo(20, 28); p.closePath(); p.moveTo(80, 18); p.lineTo(98, 56); p.lineTo(98, 60); p.lineTo(92, 60); p.lineTo(80, 28); p.closePath(); },
  stairs: (p) => { for (let i = 0; i < 6; i++) p.rect(4 + i * 15.6, 80 - i * 14.5, 14, 16 + i * 14.5); },
  hammer: (p) => { p.rect(10, 12, 62, 24); p.moveTo(72, 12); p.quadraticCurveTo(92, 14, 94, 36); p.lineTo(72, 30); p.closePath(); p.rect(34, 39, 14, 57); },
};
/** Cuts a picture into upright lines. A second, small one can hang in the sky above it. */
function engraving(name, sky) {
  const ctx = document.createElement('canvas').getContext('2d'), p = new Path2D(), segs = [], put = (n, s, x, y) => { const one = new Path2D(); PICTURES[n](one); p.addPath(one, new DOMMatrix([s, 0, 0, s, x, y])); };
  sky ? (put(name, 0.8, 0, 20), put(sky, 0.26, 73, 0)) : put(name, 1, 0, 0);
  for (let x = 1.5; x < 99; x += 1.25) { let a = null; for (let y = 0; y <= 100; y += 0.5) { const on = ctx.isPointInPath(p, x, y, 'evenodd'); if (on && a === null) a = y; if (!on && a !== null) { if (y - a > 1) segs.push([x, a, y, 0.82]); a = null; } } }
  return segs.slice(0, STRIPS);
}


/** The measures of the envelope, `p` of the way open. */
function post(b, p = 0) { const w = Math.min(b.w * 0.99, b.h * 1.25), h = Math.min(w * 0.74, b.h * 0.8), fh = h * 0.56, way = lerp(1, -1, ease(clamp(p))); return { w, h, fh, way, x: b.cx - w / 2, y: b.cy - h / 2 + Math.max(0, -way) * Math.min(fh * 0.5, (b.h - h) / 2) }; }
/** Five steps from nothing to a lot, a quarter of the days you showed up in each. */
const LEVELS = [[222, 214, 199], [186, 206, 172], [142, 170, 112], [94, 124, 70], [47, 68, 40]], STEPS = ((a) => [0.25, 0.5, 0.75].map((k) => a[Math.floor(a.length * k)] || 1))(STORY.daily.filter(Boolean).sort((a, b) => a - b)), level = (n) => (n ? 1 + STEPS.filter((s) => n >= s).length : 0);
/** Where each square goes. The weeks are folded into as many rows as it takes to make the squares big. */
function sheet(b) {
  if (sheet.last?.b === b) return sheet.last; const skip = (FROM.getDay() + 6) % 7, weeks = Math.ceil((skip + ROUND) / 7), left = 24 * b.k, top = 22 * b.k, foot = 30 * b.k; let best = { cell: 0 };
  for (let n = 1; n < 5; n++) { const per = Math.ceil(weeks / n), cell = Math.min((b.w - left) / per, (b.h - foot - n * top - (n - 1) * 6 * b.k) / (7 * n)); if (cell > best.cell) best = { n, per, cell }; }
  const { n, per, cell } = best, w = left + per * cell, band = 7 * cell + top + 6 * b.k, x0 = b.cx - w / 2 + left, y0 = b.cy - (n * band - 6 * b.k + foot) / 2 + top;
  return (sheet.last = { b, n, per, cell, band, x0, y0, left, skip, foot: y0 + n * band - top + 8 * b.k, right: x0 + per * cell, at: (i) => { const k = i + skip, wk = (k / 7) | 0; return [x0 + ((wk % per) + 0.5) * cell, y0 + ((wk / per) | 0) * band + ((k % 7) + 0.5) * cell]; }, find: (x, y) => { const r = clamp(Math.floor((y - y0 + top / 2) / band), 0, n - 1), c = clamp(Math.floor((x - x0) / cell), 0, per - 1), d = clamp(Math.floor((y - y0 - r * band) / cell), 0, 6); return clamp((r * per + c) * 7 + d - skip, 0, DAYS - 1); } });
}

/** Moves and grows a round picture until its real outline, and not its circle, fills the space. */
function fill(ch, b, st) {
  if (!ch.fit) return b; let x0 = 9, x1 = -9, y0 = 9, y1 = -9; const unit = { ...b, cx: 0, cy: 0, r: 1 };
  for (let i = 0; i < STRIPS; i++) { const s = ch.art(i, unit, 0, { ...st, ...('p' in st && { p: 1 }) }); if (s[7] > 0) { x0 = Math.min(x0, s[0], s[2]); x1 = Math.max(x1, s[0], s[2]); y0 = Math.min(y0, s[1], s[3]); y1 = Math.max(y1, s[1], s[3]); } }
  const r = Math.min(b.w / (x1 - x0), b.h / (y1 - y0), (b.w / 2) * 1.35) * 0.97; return { ...b, r, cx: b.x + b.w / 2 - (r * (x0 + x1)) / 2, cy: b.y + b.h / 2 - (r * (y0 + y1)) / 2 };
}

/** Draws strips with a soft shadow and rounded ends. */
function paint(ctx, get, scale = 1) {
  const all = []; for (let i = 0; i < STRIPS; i++) { const s = get(i); if (s[7] > 0.01 && s[4] + s[5] > 0.05) all.push(s); }
  const quad = (s, dx, dy) => { const x = s[2] - s[0], y = s[3] - s[1], l = Math.hypot(x, y) || 1, nx = -y / l / 2, ny = x / l / 2; ctx.moveTo(s[0] + nx * s[4] + dx, s[1] + ny * s[4] + dy); ctx.lineTo(s[2] + nx * s[5] + dx, s[3] + ny * s[5] + dy); ctx.lineTo(s[2] - nx * s[5] + dx, s[3] - ny * s[5] + dy); ctx.lineTo(s[0] - nx * s[4] + dx, s[1] - ny * s[4] + dy); ctx.closePath(); };
  ctx.fillStyle = 'rgba(20,20,19,.13)'; ctx.beginPath(); for (const s of all) if (s[7] > 0.6 && !s[8]) quad(s, 1.2 * scale, 2 * scale); ctx.fill();
  for (const s of all) { ctx.fillStyle = rgb(s[6], s[7]); ctx.beginPath(); if (s[8]) { ctx.roundRect(s[0], s[1] - s[4] / 2, s[2] - s[0], s[4], s[4] * 0.16); ctx.fill(); continue; } quad(s, 0, 0); ctx.fill(); if (s[5] > 3.5) { ctx.beginPath(); ctx.arc(s[2], s[3], s[5] / 2, 0, TAU); ctx.fill(); if (s[4] > 3.5) { ctx.beginPath(); ctx.arc(s[0], s[1], s[4] / 2, 0, TAU); ctx.fill(); } } }
}
