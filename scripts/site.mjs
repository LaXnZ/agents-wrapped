// Makes the website. Run `npm run site` after changing the artwork, or to refresh what GitHub shows.
// 1. docs/story.js: the same strips and pictures as the story, with the made up year.
// 2. The parts of docs/index.html between <!--gh:name--> and <!--/gh:name-->: stars, the roadmap with its votes,
//    what's new and who helped. They are read from GitHub here, at build time, so a visitor's browser never asks
//    GitHub for anything. Without the internet the page keeps what it had.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { demoDays } from '../skills/agents-wrapped/scripts/demo.mjs';
import { tell } from '../skills/agents-wrapped/scripts/story.mjs';
import { ROLE, TIME } from '../skills/agents-wrapped/scripts/person.mjs';

const REPO = 'LaXnZ/agents-wrapped', URL_ = `https://github.com/${REPO}`;
const at = (f) => new URL(`../skills/agents-wrapped/assets/${f}`, import.meta.url), read = (f) => readFileSync(at(f), 'utf8');
const doc = (f) => new URL(`../docs/${f}`, import.meta.url);
const story = tell(demoDays(2026), { from: new Date(2026, 0, 1), to: new Date(2026, 11, 31), name: 'Nilu', label: '2026', note: 'Sealed.' });
writeFileSync(doc('story.js'), `// Made by scripts/site.mjs. Change the files in skills/agents-wrapped/assets instead.\nconst STORY=${JSON.stringify(story)};\nconst PERSONAS=${JSON.stringify(TIME.flatMap(([t]) => Object.values(ROLE).map(([r, , line]) => [`The ${t} ${r}`, line])))};\nconst ICON=${read('icons.json')};\nconst LOGO=${read('logos.json')};\n${['strips.js', 'touch.js', 'chapters.js'].map(read).join('\n')}`);

/** GitHub's public API, through the gh command when it is there (more requests allowed), or plain fetch. */
async function gh(path) {
  try { return JSON.parse(execFileSync('gh', ['api', path], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); } catch {}
  try { const r = await fetch(`https://api.github.com/${path}`, { headers: { accept: 'application/vnd.github+json' } }); return r.ok ? r.json() : null; } catch { return null; }
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const day = (iso) => { const d = new Date(iso); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const plural = (n, w) => `${n.toLocaleString('en')} ${w}${n === 1 ? '' : 's'}`;

/** The roadmap: one issue per idea, voted on with a thumbs up. Built ones move to the bottom. */
function roadmap(issues) {
  const items = issues.filter((i) => !i.pull_request && i.state_reason !== 'not_planned').map((i) => ({
    n: i.number, title: i.title, url: i.html_url, votes: i.reactions?.['+1'] || 0, done: i.state === 'closed',
    kind: i.labels.some((l) => l.name === 'screen') ? 'screen' : i.labels.some((l) => l.name === 'make it yours') ? 'yours' : 'thing', line: (i.body || '').split('\n')[0].trim(),
  }));
  const open = items.filter((i) => !i.done).sort((a, b) => b.votes - a.votes || a.n - b.n), max = Math.max(1, ...open.map((i) => i.votes));
  const li = (i) => `<li data-kind="${i.kind}"><a class="idea" href="${esc(i.url)}" style="--v:${(0.035 + 0.965 * i.votes / max).toFixed(3)}">${i.votes ? `<span class="votes"><b>${i.votes}</b> ${i.votes === 1 ? 'vote' : 'votes'}</span>` : '<span class="votes first"><b>+1</b>Be first</span>'}<span class="what"><strong>${esc(i.title)}</strong><span>${esc(i.line)}</span></span><span class="tag">${{ screen: 'Screen', yours: 'Make it yours', thing: 'New thing' }[i.kind]}</span></a></li>`;
  const done = items.filter((i) => i.done).sort((a, b) => b.n - a.n), tick = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  // The whole section follows the issues: a vote board while ideas are open, and a ledger of what got built.
  const KIND = { screen: ['new screen', 'new screens'], yours: ['way to make it yours', 'ways to make it yours'], thing: ['new thing', 'new things'] }, ideas = 'https://github.com/LaXnZ/agents-wrapped/discussions/new?category=ideas';
  const ledger = `<div class="ledger">${Object.keys(KIND).map((k) => { const l = done.filter((i) => i.kind === k); return l.length ? `<div class="sheet"><p class="n"><b>${l.length}</b>${KIND[k][l.length === 1 ? 0 : 1]}</p><ul>${l.map((i) => `<li><a href="${esc(i.url)}">${tick}<span>${esc(i.title)}</span></a></li>`).join('')}</ul></div>` : ''; }).join('')}</div>`;
  const bulb = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z"/></svg>';
  if (!open.length) return `<div class="head"><h2>Everything you asked for, built</h2><p class="lead">Every idea here started as a GitHub issue you could vote on. All ${done.length} are in the story now. What should come next?</p></div>${ledger}<div class="row"><a class="btn light" href="${ideas}">${bulb}Suggest the next idea</a><a class="btn line" href="https://github.com/LaXnZ/agents-wrapped/issues?q=is%3Aissue+label%3Aroadmap">See them all on GitHub</a></div>`;
  const filter = `<div class="filter" role="group" aria-label="Show ideas"><button type="button" aria-pressed="true" data-show="all">All</button><button type="button" aria-pressed="false" data-show="screen">New screens</button><button type="button" aria-pressed="false" data-show="yours">Make it yours</button><button type="button" aria-pressed="false" data-show="thing">New things</button></div>`;
  return `<div class="head"><h2>You pick what comes next</h2><p class="lead">Every idea here is a GitHub issue. Give the ones you want a thumbs up, and the most wanted get built first. The strip fills as the votes come in.</p></div>${filter}<ul class="board" id="board">${open.map(li).join('')}</ul><button type="button" class="btn line more" id="more">Show all ideas</button><h3 class="so-far">Built so far</h3>${ledger}<div class="row"><a class="btn light" href="https://github.com/LaXnZ/agents-wrapped/issues?q=is%3Aissue+is%3Aopen+label%3Aroadmap+sort%3Areactions-%2B1-desc">${tick}Vote on GitHub</a><a class="btn line" href="${ideas}">Suggest your own</a></div>`;
}

/** What's new: the last three releases, each with its first line of news. */
function releases(list) {
  return `<ol class="news">${list.slice(0, 3).map((r) => {
    const first = (r.body || '').split('\n').find((l) => /^\s*-\s/.test(l))?.replace(/^\s*-\s*/, '').replace(/\*\*|`/g, '').trim() || '';
    return `<li><a href="${esc(r.html_url)}"><span class="v">${esc(r.tag_name.replace(/^v/, '').replace(/\.0$/, ''))}</span><span class="when">${day(r.published_at)}</span><span class="what">${esc(first)}</span></a></li>`;
  }).join('')}</ol>`;
}

const fill = (html, name, part) => html.replace(new RegExp(`(<!--gh:${name}-->)[\\s\\S]*?(<!--/gh:${name}-->)`), (_, a, b) => a + part + b);
const [repo, issues, rel, people] = await Promise.all([gh(`repos/${REPO}`), gh(`repos/${REPO}/issues?labels=roadmap&state=all&per_page=100`), gh(`repos/${REPO}/releases?per_page=5`), gh(`repos/${REPO}/contributors?per_page=40`)]);
let html = readFileSync(doc('index.html'), 'utf8');
if (repo) html = fill(html, 'stars', repo.stargazers_count.toLocaleString('en'));
if (repo) html = fill(html, 'stars-line', plural(repo.stargazers_count, 'star'));
if (issues) html = fill(html, 'roadmap', roadmap(issues));
if (rel) html = fill(html, 'news', releases(rel));
if (people) {
  // Pictures are saved next to the page, so showing them asks nothing of GitHub.
  mkdirSync(doc('people'), { recursive: true });
  const humans = people.filter((p) => p.type === 'User');
  for (const p of humans) {
    const f = doc(`people/${p.login.toLowerCase()}.png`);
    if (!existsSync(f)) try { const r = await fetch(`${p.avatar_url}&s=96`); if (r.ok) writeFileSync(f, Buffer.from(await r.arrayBuffer())); } catch {}
  }
  html = fill(html, 'people', humans.map((p) => `<li><a href="${esc(p.html_url)}"><img src="people/${esc(p.login.toLowerCase())}.png" width="48" height="48" alt="" loading="lazy"><span>${esc(p.login)}</span></a></li>`).join(''));
}
// Each file the page loads carries a fingerprint of its content, so a browser or GitHub Pages never pairs
// a new page with an old stylesheet.
for (const f of ['site.css', 'site.js', 'story.js']) html = html.replace(new RegExp(`(["'])${f.replace('.', '\\.')}(\\?v=\\w+)?\\1`, 'g'), `$1${f}?v=${createHash('sha256').update(readFileSync(doc(f))).digest('hex').slice(0, 10)}$1`);
// The version comes from package.json, so the page and the plugin never drift apart.
html = html.replace(/"softwareVersion": "[^"]*"/, `"softwareVersion": "${JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version}"`);
writeFileSync(doc('index.html'), html);
// The published demo story gets what a shared link and a crawler need. Only this copy: people's own pages stay as they are.
const demo = readFileSync(doc('demo.html'), 'utf8');
if (!demo.includes('rel="canonical"')) {
  const D = 'https://laxnz.github.io/agents-wrapped/', head = `<link rel="canonical" href="${D}demo.html">\n<meta property="og:title" content="A made up year in Agents Wrapped">\n<meta property="og:description" content="Play a year with coding agents, told as a story of paper strips. Nothing here is real.">\n<meta property="og:image" content="${D}social.png">\n<meta property="og:url" content="${D}demo.html">\n<meta name="twitter:card" content="summary_large_image">`;
  writeFileSync(doc('demo.html'), demo.replace('<meta name="robots" content="noindex">', `<meta name="robots" content="noindex">\n${head}`).replace('<body>', `<body>\n<noscript><h1>A made up year in Agents Wrapped</h1><p>This is a story you play, so it needs JavaScript. <a href="./">Go back to the website</a>.</p></noscript>`));
}
writeFileSync(doc('sitemap.xml'), readFileSync(doc('sitemap.xml'), 'utf8').replace(/<lastmod>[^<]*<\/lastmod>/, `<lastmod>${new Date().toISOString().slice(0, 10)}</lastmod>`));
console.log(`site: ${repo ? plural(repo.stargazers_count, 'star') : 'stars kept'}, ${issues ? plural(issues.length, 'idea') : 'roadmap kept'}, ${rel ? plural(rel.length, 'release') : 'news kept'}, ${people ? plural(people.length, 'person') : 'people kept'}`);
