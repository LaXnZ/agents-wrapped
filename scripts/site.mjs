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
  // Built ideas stay on the board as full strips, so it shows what got made, not only what is left.
  const done = items.filter((i) => i.done).sort((a, b) => b.n - a.n), tick = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const built = (i) => `<li data-kind="${i.kind}" class="done"><a class="idea" href="${esc(i.url)}" style="--v:1"><span class="votes">${tick}Built</span><span class="what"><strong>${esc(i.title)}</strong><span>${esc(i.line)}</span></span><span class="tag">${{ screen: 'Screen', yours: 'Make it yours', thing: 'New thing' }[i.kind]}</span></a></li>`;
  return `<ul class="board" id="board">${open.map(li).join('')}${done.map(built).join('')}</ul><p class="built">${open.length} ${open.length === 1 ? 'idea is' : 'ideas are'} open for votes, and ${done.length} are built.</p>`;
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
