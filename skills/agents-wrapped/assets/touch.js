// How the pictures answer when someone touches them. Everything is made of paper, so it behaves like paper:
// it riffles, gets pushed aside, or vibrates like a string, and always springs back to where it was.
const Touch = (() => {
  const N = STRIPS, at = new Float32Array(N * 4), speed = new Float32Array(N * 4); // across, down, turn, stretch
  const near = (d, size) => Math.exp(-((d / size) ** 2));
  // Each one says where a strip would like to be. `m` is the pointer: x, y, its speed, and how present it is.
  const KINDS = {
    /** Edges of a stack of paper, fanned by a thumb. */
    riffle: (i, s, m) => (i < 280 ? [near(m.y - s[1], 30) * 13 * m.on * Math.sin(i * 1.7), 0, 0, 0] : [0, 0, 0, 0]),
    /** Light reaches towards you. */
    light: (i, s, m, b) => { const a = Math.atan2(s[3] - s[1], s[2] - s[0]), to = Math.atan2(m.y - (b.y + b.h), m.x - b.cx), d = Math.abs(((a - to + PI * 3) % TAU) - PI); return [0, 0, 0, near(d, 0.3) * 0.34 * m.on]; },
    /** Loose strips, pushed aside like leaves. */
    push: (i, s, m, b) => { const x = (s[0] + s[2]) / 2 - m.x, y = (s[1] + s[3]) / 2 - m.y, d = Math.hypot(x, y) || 1, w = near(d, b.r * 0.42) * b.r * 0.3 * m.on; return [(x / d) * w, (y / d) * w, near(d, b.r * 0.42) * m.on * (noise(i + 12) - 0.5) * 1.5, 0]; },
    /** The book under the pointer slides up, ready to be taken. */
    pick: (i, s, m, b, q) => { const per = N / q.spines.length, mine = Math.min(q.spines.length - 1, (i / per) | 0); return [0, mine === m.book ? -b.h * 0.07 * m.on : 0, 0, 0]; },
    /** Strings. They are plucked as the pointer passes, further down. */
    string: () => [0, 0, 0, 0],
  };
  const STIFF = { riffle: [260, 15], light: [150, 15], push: [120, 13], pick: [240, 21], string: [1500, 6.5] };
  return {
    move(kind, i, s, m, b, q, dt) {
      const j = i * 4; if (!KINDS[kind]) { at[j] = at[j + 1] = at[j + 2] = at[j + 3] = 0; speed[j] = speed[j + 1] = speed[j + 2] = speed[j + 3] = 0; return s; }
      const want = KINDS[kind](i, s, m, b, q), [k, c] = STIFF[kind];
      if (kind === 'string' && m.on > 0.1 && (m.x - s[0]) * (m.px - s[0]) <= 0 && m.x !== m.px && m.y > Math.min(s[1], s[3]) - 12 && m.y < Math.max(s[1], s[3]) + 12) speed[j] += clamp(m.x - m.px, -14, 14) * 22;
      for (let n = 0; n < 2; n++) for (let e = 0; e < 4; e++) { speed[j + e] += ((want[e] - at[j + e]) * k - speed[j + e] * c) * (dt / 2); at[j + e] += speed[j + e] * (dt / 2); }
      const [dx, dy, turn, grow] = at.subarray(j, j + 4); if (Math.abs(dx) + Math.abs(dy) + Math.abs(turn) + Math.abs(grow) < 0.002) return s;
      let [x1, y1, x2, y2] = s; x2 += (x2 - x1) * grow; y2 += (y2 - y1) * grow;
      if (turn) { const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, c_ = Math.cos(turn), n = Math.sin(turn), r = (x, y) => [cx + (x - cx) * c_ - (y - cy) * n, cy + (x - cx) * n + (y - cy) * c_]; [x1, y1] = r(x1, y1); [x2, y2] = r(x2, y2); }
      return [x1 + dx, y1 + dy, x2 + dx, y2 + dy, s[4], s[5], s[6], s[7]];
    },
  };
})();

/**
 * Colour is the one thing here that is liquid. A chapter pours in as drops that run ahead and flow into each
 * other. Their shared outline is found on a coarse grid and drawn as one smooth shape.
 */
function pour(f, k, w, h) {
  // One pool that keeps growing, and drops that break away from its edge, run ahead and are caught up again.
  const far = Math.hypot(Math.max(f.x, w - f.x), Math.max(f.y, h - f.y)), pool = far * 1.1 * (k < 0.5 ? 2 * k * k * (1.5 - k) + k * 0.5 : 1 - (1 - k) ** 1.9 * 1.26), drops = [[f.x, f.y, pool]];
  for (let i = 0; i < 16; i++) { const a = f.seed + i * 2.399 + Math.sin(k * 3 + i) * 0.1, late = noise(i + f.seed) * 0.5, q = clamp((k - late) / 0.5); if (q <= 0 || q >= 1) continue; const lead = far * (0.05 + noise(i * 3 + f.seed) * 0.17) * Math.sin(q * PI), r = far * (0.022 + noise(i * 7 + f.seed) * 0.05) * Math.sqrt(Math.sin(q * PI)); drops.push([f.x + Math.cos(a) * (pool + lead), f.y + Math.sin(a) * (pool + lead), r]); }
  const S = Math.max(10, Math.max(w, h) / 92), nx = Math.ceil(w / S) + 1, ny = Math.ceil(h / S) + 1, v = new Float32Array(nx * ny), path = new Path2D();
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { let t = -1; for (const [cx, cy, r] of drops) { const a = x * S - cx, b = y * S - cy; t += (r * r) / (a * a + b * b + 1); } v[y * nx + x] = t; }
  for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const c = [v[y * nx + x], v[y * nx + x + 1], v[(y + 1) * nx + x + 1], v[(y + 1) * nx + x]], full = (n) => v[y * nx + n] > 0 && v[y * nx + n + 1] > 0 && v[(y + 1) * nx + n + 1] > 0 && v[(y + 1) * nx + n] > 0;
    if (c.every((n) => n > 0)) { const from = x; while (x + 1 < nx - 1 && full(x + 1)) x++; path.rect(from * S - 0.4, y * S - 0.4, (x - from + 1) * S + 0.8, S + 0.8); continue; }
    if (c.every((n) => n <= 0)) continue;
    const p = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], out_ = [];
    for (let n = 0; n < 4; n++) { const m = (n + 1) % 4; if (c[n] > 0) out_.push(p[n]); if (c[n] > 0 !== c[m] > 0) { const t = c[n] / (c[n] - c[m]); out_.push([p[n][0] + (p[m][0] - p[n][0]) * t, p[n][1] + (p[m][1] - p[n][1]) * t]); } }
    out_.forEach(([a, b], n) => (n ? path.lineTo(a * S, b * S) : path.moveTo(a * S, b * S))); path.closePath();
  }
  return path;
}
