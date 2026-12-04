// Draws the tab icon: a small spark made from the person's own year, as a PNG that every browser shows.
import { deflateSync } from 'node:zlib';

const SEASON = ['6a9bcc', 'cbcadb', 'bcd1ca', '788c5d', 'd4a27f', 'd97757', 'c46686', 'ebcece', 'd97757', 'd4a27f', 'e3dacc', '6a9bcc'].map((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)));
const INK = [20, 20, 19], RAYS = 24, TAU = Math.PI * 2;

function png(size, rgba) {
  const crc = (b) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return ~c >>> 0; };
  const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8); out.writeUInt32BE(data.length); body.copy(out, 4); out.writeUInt32BE(crc(body), body.length + 4); return out; };
  const head = Buffer.alloc(13); head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head.set([8, 6], 8);
  const rows = Buffer.alloc(size * (size * 4 + 1)); for (let y = 0; y < size; y++) rgba.copy(rows, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

export function icon(daily, size, corner = 0.18) {
  const per = daily.length / RAYS, sums = Array.from({ length: RAYS }, (_, i) => daily.slice(Math.floor(i * per), Math.floor((i + 1) * per)).reduce((a, b) => a + b, 0)), most = Math.max(...sums, 1);
  const length = sums.map((n) => 0.24 + 0.2 * Math.sqrt(n / most)), out = Buffer.alloc(size * size * 4), N = 4;
  const dot = (x, y) => { // x and y from -0.5 to 0.5, gives a colour or nothing outside the rounded square
    const qx = Math.abs(x) - 0.5 + corner, qy = Math.abs(y) - 0.5 + corner; if (Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) > corner) return null;
    const r = Math.hypot(x, y), a = ((Math.atan2(y, x) + TAU / 4 + TAU + TAU / RAYS / 2) % TAU) / TAU * RAYS, i = Math.floor(a) % RAYS, off = Math.abs((a % 1) - 0.5) * (TAU / RAYS) * r;
    return r > 0.1 && r < length[i] && off < 0.006 + r * 0.078 ? SEASON[Math.floor(i / RAYS * 12)] : INK;
  };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let c = [0, 0, 0], n = 0; for (let j = 0; j < N * N; j++) { const p = dot((x + (j % N + 0.5) / N) / size - 0.5, (y + (Math.floor(j / N) + 0.5) / N) / size - 0.5); if (p) { n++; c = c.map((v, k) => v + p[k]); } }
    if (n) out.set([...c.map((v) => Math.round(v / n)), Math.round((n / (N * N)) * 255)], (y * size + x) * 4);
  }
  return 'data:image/png;base64,' + png(size, out).toString('base64');
}
