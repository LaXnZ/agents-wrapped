// Puts the story, the code and the fonts into one HTML file. The security policy only allows the scripts
// written here (by their hash) and blocks every network request, so the page can't send anything anywhere.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const asset = (f) => readFileSync(fileURLToPath(new URL(`../assets/${f}`, import.meta.url)));
const hash = (s) => `'sha256-${createHash('sha256').update(s).digest('base64')}'`;
const face = (name, file, weight) => `@font-face{font-family:"${name}";src:url(data:font/woff2;base64,${asset(`fonts/${file}`).toString('base64')}) format("woff2");font-weight:${weight};font-display:block}`;

export function page(story) {
  const data = JSON.stringify(story).replace(/</g, '\\u003c');
  const script = `"use strict";\nconst STORY=${data};\n${['strips.js', 'sound.js', 'water.js', 'chapters.js', 'app.js'].map((f) => asset(f)).join('\n')}`;
  const style = face('Wrapped Serif', 'serif.woff2', '300 700') + face('Wrapped Sans', 'sans.woff2', '400 700') + asset('style.css');
  const title = `${story.name ? story.name.replace(/[<>&"]/g, '') + '’s' : 'Your'} ${story.label}, wrapped`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${hash(script)}; style-src ${hash(style)}; font-src data:; img-src data: blob:; connect-src 'none'; form-action 'none'; base-uri 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="referrer" content="no-referrer">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#f0eee6">
<title>${title}</title>
<style>${style}</style>
</head>
<body>
<canvas id="art" aria-hidden="true"></canvas>
<canvas id="water" aria-hidden="true" hidden></canvas>
<div id="phone">
<header>
  <div id="track" aria-hidden="true"></div>
  <button id="menu" type="button">All chapters</button>
  <button id="sound" type="button" aria-pressed="false">Sound on</button>
</header>
<main id="stage" tabindex="-1"></main>
<footer>
  <button id="back" type="button">Back</button>
  <button id="keep" type="button">Save picture</button>
  <button id="next" type="button">Next</button>
</footer>
<p id="say" role="status"></p>
</div>
<dialog id="all" aria-label="All chapters"></dialog>
<script>${script}</script>
</body>
</html>
`;
}
