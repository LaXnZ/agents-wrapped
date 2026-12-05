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
  for (const id of ['card', 'squares', 'you', 'weather', 'then', 'rest', 'helpers', 'stop', 'curious', 'plan', 'juggler', 'cowrote', 'workplay', 'yoy', 'langs', 'oops']) ff('-i', pic(by(id)), '-vf', 'scale=540:960', '-quality', '82', join(docs, `picture-${id}.webp`));
  ff('-i', pic(by('poster')), '-vf', 'scale=760:1075', '-quality', '82', join(docs, 'picture-poster.webp'));
  // The README's grid: twelve chapters in two rows on the page colour.
  const grid = ['count', 'year', 'words', 'squares', 'clock', 'weather', 'rest', 'helpers', 'then', 'models', 'crew', 'you'];
  const ins = grid.flatMap((id) => ['-i', pic(by(id))]), scaled = grid.map((_, i) => `[${i}]scale=300:533[s${i}]`).join(';');
  const rows = [0, 6].map((a, r) => `${grid.slice(a, a + 6).map((_, i) => `[s${a + i}]`).join('')}hstack=6[r${r}]`).join(';');
  ff(...ins, '-filter_complex', `${scaled};${rows};[r0][r1]vstack,pad=iw+32:ih+32:16:16:0xf0eee6`, '-frames:v', '1', join(docs, 'chapters.png'));
  console.log('shots: demo.html, demo.mp4, 17 pictures and chapters.png are fresh');
} finally { rmSync(out, { recursive: true, force: true }); }
