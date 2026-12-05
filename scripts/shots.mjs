// Refreshes every picture of the made up year that the website and the README show. Run `npm run shots`
// after changing a chapter, then `npm run site`. Needs ffmpeg, and a Chrome, Edge, Brave or Chromium for the video.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const out = mkdtempSync(join(tmpdir(), 'wrapped-shots-')), docs = new URL('../docs/', import.meta.url).pathname;
const pic = (n) => join(out, 'agents-wrapped-2026-demo-pictures', n), ff = (...a) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...a]);
try {
  execFileSync(process.execPath, [new URL('../skills/agents-wrapped/scripts/wrapped.mjs', import.meta.url).pathname, '--demo', '--name', 'Nilu', '--out', out, '--no-open'], { stdio: 'inherit' });
  copyFileSync(join(out, 'agents-wrapped-2026-demo.html'), join(docs, 'demo.html'));
  copyFileSync(join(out, 'agents-wrapped-2026-demo.mp4'), join(docs, 'demo.mp4'));
  copyFileSync(join(out, 'agents-wrapped-card-2026-demo.svg'), join(docs, 'profile-card.svg'));
  // The site's pictures: one per chapter it shows, 540 by 960.
  const files = readdirSync(join(out, 'agents-wrapped-2026-demo-pictures')), by = (id) => files.find((f) => f.endsWith(`-${id}.png`));
  for (const id of ['card', 'squares', 'you', 'workplay', 'yoy', 'oops', 'seasons', 'echo', 'longest', 'pictures']) ff('-i', pic(by(id)), '-vf', 'scale=540:960', '-quality', '82', join(docs, `picture-${id}.webp`));
  ff('-i', pic(by('poster')), '-vf', 'scale=760:1075', '-quality', '82', join(docs, 'picture-poster.webp'));
  // The README's grid: every chapter in story order, eight to a row. The card and poster sum the year up, so they are left out.
  // The gaps are see-through, so the grid sits on GitHub's light and dark pages alike.
  const grid = files.filter((f) => /^\d\d-[a-z0-9]+\.png$/.test(f) && !/poster|card/.test(f)).sort(), cols = 8, rows = Math.ceil(grid.length / cols);
  const ins = grid.flatMap((f) => ['-i', pic(f)]), scaled = grid.map((_, i) => `[${i}]scale=220:391,format=rgba[s${i}]`).join(';');
  const pad = Array.from({ length: rows * cols - grid.length }, (_, i) => `color=c=0x00000000:s=220x391:d=1,format=rgba[e${i}]`).join(';'), tiles = [...grid.map((_, i) => `[s${i}]`), ...Array.from({ length: rows * cols - grid.length }, (_, i) => `[e${i}]`)];
  const xs = Array.from({ length: cols }, (_, c) => `${c * 228}`), layout = tiles.map((_, i) => `${xs[i % cols]}_${((i / cols) | 0) * 399}`).join('|');
  ff(...ins, '-filter_complex', `${scaled}${pad ? ';' + pad : ''};${tiles.join('')}xstack=inputs=${tiles.length}:layout=${layout}:fill=0x00000000`, '-frames:v', '1', '-pix_fmt', 'yuva420p', '-quality', '80', join(docs, 'chapters.webp'));
  console.log('shots: demo.html, demo.mp4, every picture and chapters.webp are fresh');
} finally { rmSync(out, { recursive: true, force: true }); }
