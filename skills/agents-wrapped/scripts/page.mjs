// Puts the story, the code and the fonts into one HTML file. The security policy only allows the scripts
// written here (by their hash) and blocks every network request, so the page can't send anything anywhere.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { icon } from './icon.mjs';

const asset = (f) => readFileSync(fileURLToPath(new URL(`../assets/${f}`, import.meta.url)));
const hash = (s) => `'sha256-${createHash('sha256').update(s).digest('base64')}'`;
const face = (name, file, weight) => `@font-face{font-family:"${name}";src:url(data:font/woff2;base64,${asset(`fonts/${file}`).toString('base64')}) format("woff2");font-weight:${weight};font-display:block}`;

// One set of line icons on a 24 by 24 grid. The page uses the same paths for its buttons and its artwork.
const LOGOS = asset('logos.json').toString().trim(), ICONS = asset('icons.json').toString().trim(), ICON = JSON.parse(ICONS);
const ico = (n) => `<svg class="i i-${n}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;

export function page(story) {
  const data = JSON.stringify(story).replace(/</g, '\\u003c');
  const script = `"use strict";\nconst STORY=${data};\nconst ICON=${ICONS};\nconst LOGO=${LOGOS};\n${['strips.js', 'sound.js', 'touch.js', 'chapters.js', 'film.js', 'app.js'].map((f) => asset(f)).join('\n')}`;
  const style = face('Wrapped Serif', 'serif.woff2', '300 700') + face('Wrapped Sans', 'sans.woff2', '400 700') + asset('style.css');
  const who = story.name ? story.name.replace(/[<>&"]/g, '') + '\u2019s ' : 'My ', title = `${who}${/^\d/.test(story.label) ? story.label : story.label.toLowerCase()} | Agents Wrapped`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${hash(script)}; style-src ${hash(style)}; font-src data:; img-src data: blob:; connect-src 'none'; form-action 'none'; base-uri 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="referrer" content="no-referrer">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#f0eee6">
<meta name="description" content="A year with coding agents, told with one strip of paper for every day.">
<meta name="application-name" content="Agents Wrapped">
<meta name="apple-mobile-web-app-title" content="Agents Wrapped">
<link rel="icon" type="image/png" sizes="64x64" href="${icon(story.daily, 64)}">
<link rel="apple-touch-icon" href="${icon(story.daily, 180, 0)}">
<title>${title}</title>
<style>${style}</style>
</head>
<body>
<canvas id="art" aria-hidden="true"></canvas>
<div id="phone">
<header>
  <div id="track" aria-hidden="true"></div>
  <button id="menu" type="button" aria-label="All chapters" title="All chapters">${ico('grid')}</button>
  <button id="sound" type="button" aria-label="Turn the sound off" title="Turn the sound off">${ico('loud')}${ico('quiet')}</button>
</header>
<main id="stage" tabindex="-1"></main>
<footer>
  <button id="back" type="button" aria-label="Back" title="Back">${ico('back')}</button>
  <button id="keep" type="button" aria-label="Save this picture" title="Save this picture">${ico('save')}</button>
  <button id="next" type="button"><span>Next</span>${ico('next')}</button>
</footer>
<p id="say" role="status"></p>
</div>
<dialog id="all" aria-label="All chapters"></dialog>
<script>${script}</script>
</body>
</html>
`;
}
