import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, statSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';
import { modelName, readPrompt, toolName } from '../skills/agents-wrapped/scripts/text.mjs';
import { Days, joinAgents, mergeDays, slotCount } from '../skills/agents-wrapped/scripts/days.mjs';
import { hasSqlite, makeHome, SECRETS } from './home.mjs';
import { demoDays } from '../skills/agents-wrapped/scripts/demo.mjs';
import { browsers } from '../skills/agents-wrapped/scripts/export.mjs';
import { tell } from '../skills/agents-wrapped/scripts/story.mjs';
import { makeCode, readCode } from '../skills/agents-wrapped/scripts/duet.mjs';
import { card } from '../skills/agents-wrapped/scripts/card.mjs';

const SKILL = fileURLToPath(new URL('../skills/agents-wrapped/', import.meta.url)), CLI = join(SKILL, 'scripts/wrapped.mjs');
const env = (home) => ({ PATH: process.env.PATH, HOME: home, USERPROFILE: home });
const run = (home, ...args) => spawnSync(process.execPath, [CLI, '--no-open', '--no-video', ...args], { env: env(home), encoding: 'utf8' });
const files = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : [join(d, e.name)]));
const snapshot = (d, skip) => files(d).filter((f) => !f.startsWith(skip)).sort().map((f) => { const s = statSync(f); return `${f} ${s.size} ${s.mtimeMs} ${createHash('sha256').update(readFileSync(f)).digest('hex')}`; }).join('\n');
const home = makeHome(), out = join(home, 'agents-wrapped'), all = ['--chat', '~/Downloads/claude.zip', '--chat', '~/Downloads/gpt', '--import', '~/Downloads/other.jsonl'];

test('finds every agent, counts each prompt once, and changes nothing', () => {
  const before = snapshot(home, out), r = run(home, '--look', '--year', '2025', ...all);
  assert.equal(r.status, 0, r.stderr);
  const want = { 'Claude Code': 11, Codex: 2, 'Gemini CLI': 2, 'Qwen Code': 1, 'Factory Droid': 1, Pi: 1, 'GitHub Copilot': 3, Cline: 2, 'Roo Code': 2, 'Kilo Code': 2, Continue: 1, Aider: 1, OpenCode: hasSqlite ? 2 : 1, 'Claude app': 1, ChatGPT: 1, 'Amp b': 1, ...(hasSqlite && { Cursor: 1, Goose: 1 }) };
  for (const [name, n] of Object.entries(want)) assert.match(r.stdout, new RegExp(`\\| ${name} \\| ${n} \\|`), `${name} should have ${n}\n${r.stdout}`);
  assert.equal(snapshot(home, out), before, 'a history file changed');
  assert.deepEqual(readdirSync(out), ['diary.json'], 'looking should only write the diary');
});

test('no prompt, name or path reaches any file it writes or anything it prints', () => {
  const look = run(home, '--look', '--year', '2025', ...all), r = run(home, '--again', '--year', '2025', '--name', 'Nilu');
  assert.equal(r.status, 0, r.stderr);
  for (const text of [look.stdout, look.stderr, r.stdout, r.stderr, ...files(out).map((f) => readFileSync(f, 'utf8'))]) assert.ok(!/zebra/i.test(text), 'something private got out');
  assert.equal(files(out).length, 5); // page, stats, diary, the duet code and the profile card
  if (process.platform !== 'win32') for (const f of files(out)) assert.equal(statSync(f).mode & 0o077, 0, 'only the owner should be able to read it');
});

test('pasted secrets never reach any file it writes or anything it prints', () => {
  const r = run(home, '--again', '--year', '2025');
  assert.equal(r.status, 0, r.stderr);
  const shapes = [/sk-ant-/, /ghp_[A-Za-z0-9]/, /AKIA[A-Z0-9]{8}/, /password=/i, /PRIVATE KEY/, /postgres:\/\//, /@example\.com/, /DATABASE_URL/, /ZEBRA_TOKEN/];
  for (const text of [r.stdout, r.stderr, ...files(out).map((f) => readFileSync(f, 'utf8'))]) {
    for (const re of shapes) assert.ok(!re.test(text), `a secret shaped like ${re} got out`);
    for (const x of SECRETS) assert.ok(!text.includes(x), 'a pasted secret got out');
  }
});

test('the plugin, the package and the website say the same version', () => {
  const v = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
  assert.equal(JSON.parse(readFileSync(new URL('../.claude-plugin/plugin.json', import.meta.url), 'utf8')).version, v, 'plugin.json');
  assert.match(readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8'), new RegExp(`"softwareVersion": "${v}"`), 'run npm run site');
});

test('any dates, and chapters left out before sharing', () => {
  const dir = mkdtempSync(join(tmpdir(), 'wrapped-range-')), r = run(home, '--demo', '--out', dir, '--from', '2026-03-01', '--to', '2026-05-31', '--hide', 'note,typos,open');
  assert.equal(r.status, 0, r.stderr);
  const html = readFileSync(join(dir, 'agents-wrapped-2026-03-01-to-2026-05-31.html'), 'utf8');
  assert.match(html, /"label":"92 days"/); assert.match(html, /"hide":\["note","typos"\]/, 'the opening can never be hidden');
  const m = run(home, '--demo', '--out', dir, '--no-video', '--month', '2026-11'); assert.equal(m.status, 0, m.stderr);
  assert.match(readFileSync(join(dir, 'agents-wrapped-2026-11.html'), 'utf8'), /"label":"November 2026"/); assert.equal(run(home, '--demo', '--out', dir, '--month', '2026-13').status, 1);
  for (const bad of [['--from', '2026-02-30'], ['--from', '2026-03-01', '--to', '2026-03-03'], ['--from', '2022-01-01', '--to', '2022-06-01']]) assert.equal(run(home, '--demo', '--out', dir, ...bad).status, 1, bad.join(' '));
  assert.equal(run(home, '--demo', '--out', dir, '--colours', '40').status, 1);
  assert.equal(run(home, '--demo', '--out', dir, '--music', 'loud').status, 1);
  const capHome = makeHome(), capOut = join(capHome, 'agents-wrapped'), sealed = run(capHome, '--year', '2025', '--no-video', '--capsule', 'More than 50 messages | <b>bold</b> | three | four');
  assert.equal(sealed.status, 0, sealed.stderr); assert.deepEqual(JSON.parse(readFileSync(join(capOut, 'capsule.json'), 'utf8'))['2025'], ['More than 50 messages', '<b>bold</b>', 'three']);
  assert.equal(run(home, '--demo', '--out', dir, '--no-video', '--music', 'calm').status, 0); assert.match(readFileSync(join(dir, 'agents-wrapped-2026-demo.html'), 'utf8'), /"capsule":\{"year":2025/); assert.match(readFileSync(join(dir, 'agents-wrapped-2026-demo.html'), 'utf8'), /"music":"calm"/);
  assert.equal(run(home, '--demo', '--out', dir, '--no-video', '--colours', '12').status, 0); assert.match(readFileSync(join(dir, 'agents-wrapped-2026-demo.html'), 'utf8'), /"colours":12/);
  rmSync(dir, { recursive: true, force: true });
});

test('a duet code holds only counts, and a changed one cannot put anything on the page', () => {
  const s = tell(demoDays(2026), { from: new Date(2026, 0, 1), to: new Date(2026, 11, 31), name: 'Nilu', label: '2026' }), code = makeCode(s), back = readCode(code);
  assert.equal(back.prompts, s.prompts); assert.deepEqual(back.clock, s.clock); assert.equal(back.name, 'Nilu');
  assert.deepEqual(Object.keys(JSON.parse(Buffer.from(code.slice(4), 'base64url'))).sort(), ['c', 'd', 'h', 'k', 'l', 'n', 'p', 'q', 't', 'w', 'x', 'y']);
  const bad = 'AW1.' + Buffer.from(JSON.stringify({ n: '<script>alert(1)</script>', l: '2026<img>', p: 50, d: 9, h: 3, w: 900, q: 4, x: 1, t: 2, c: Array(24).fill(2), k: '<b>', y: 'The Evil <i>Hacker</i>' })).toString('base64url'), r = readCode(bad);
  assert.equal(r.name, ''); assert.equal(r.label, ''); assert.equal(r.kind, null); assert.equal(r.persona, '');
  for (const junk of ['hello', 'AW1.not-json-at-all-really-not', 'AW1.' + Buffer.from(JSON.stringify({ p: -1, c: [] })).toString('base64url')]) assert.throws(() => readCode(junk));
  const dir = mkdtempSync(join(tmpdir(), 'wrapped-duet-')), out = run(home, '--demo', '--out', dir, '--name', 'Sam', '--duet', code);
  assert.equal(out.status, 0, out.stderr); assert.match(readFileSync(join(dir, 'agents-wrapped-2026-demo.html'), 'utf8'), /"duet":\{"name":"Nilu"/);
  assert.match(readFileSync(join(dir, 'duet-code-2026-demo.txt'), 'utf8'), /^AW1\./);
  const team = run(home, '--demo', '--out', dir, '--no-video', '--duet', code, '--duet', code);
  assert.equal(team.status, 0, team.stderr); assert.match(readFileSync(join(dir, 'agents-wrapped-2026-demo.html'), 'utf8'), /"team":\[\{"name":"Nilu"/);
  rmSync(dir, { recursive: true, force: true });
});

test('the profile card is plain SVG that loads nothing', () => {
  const s = tell(demoDays(2026), { from: new Date(2026, 0, 1), to: new Date(2026, 11, 31), name: '<script>x</script>', label: '2026' }), svg = card(s);
  assert.ok(!/<script|href=|url\(|@import|https?:\/\/(?!www\.w3\.org\/2000\/svg)/i.test(svg), 'the card must not load or run anything');
  assert.ok(!svg.includes('<script>x'), 'a name is escaped'); assert.match(svg, /6,500/); assert.equal((svg.match(/<path /g) || []).length, 365);
});

test('a project, a month from the diary, and a time capsule opened a year later', () => {
  const h = makeHome(), o = join(h, 'agents-wrapped'), page = (f) => readFileSync(join(o, f), 'utf8');
  // A guess sealed in 2024 opens in the 2025 story.
  mkdirSync(o, { recursive: true }); writeFileSync(join(o, 'capsule.json'), JSON.stringify({ about: 'x', 2024: ['More than 5 messages'] }));
  const y = run(h, '--year', '2025'); assert.equal(y.status, 0, y.stderr);
  assert.match(page('agents-wrapped-2025.html'), /"capsule":\{"year":2024,"guesses":\["More than 5 messages"\]/);
  // One month, built from the diary alone.
  const m = run(h, '--again', '--month', '2025-03'); assert.equal(m.status, 0, m.stderr); assert.match(page('agents-wrapped-2025-03.html'), /"label":"March 2025"/);
  // One project: labelled Project, its name nowhere, and the all-projects diary left alone.
  const before = readFileSync(join(o, 'diary.json'), 'utf8'), dir = mkdtempSync(join(tmpdir(), 'wrapped-project-'));
  const p = run(h, '--project', '/Users/ZEBRA/project', '--year', '2025', '--out', dir); assert.equal(p.status, 0, p.stderr);
  const f = readdirSync(dir).find((x) => /^agents-wrapped-project-[0-9a-f]{6}\.html$/.test(x)); assert.ok(f, readdirSync(dir).join());
  const html = readFileSync(join(dir, f), 'utf8'); assert.match(html, /"label":"Project"/); assert.ok(!/zebra/i.test(html + p.stdout + p.stderr), 'the project name got out');
  assert.ok(!existsSync(join(dir, 'diary.json')), 'a project story must not write the diary'); assert.equal(readFileSync(join(o, 'diary.json'), 'utf8'), before);
  rmSync(dir, { recursive: true, force: true }); rmSync(h, { recursive: true, force: true });
});

test('the story adds up', () => {
  const s = JSON.parse(readFileSync(join(out, 'stats-2025.json'), 'utf8'));
  assert.equal(s.prompts, s.daily.reduce((a, b) => a + b)); assert.equal(s.prompts, s.agents.reduce((a, b) => a + b.prompts, 0)); assert.equal(s.prompts, s.clock.reduce((a, b) => a + b));
  assert.equal(s.active, s.daily.filter(Boolean).length); assert.equal(s.days, 365); assert.equal(s.round, 365);
  assert.equal(s.typos.top[0][0], 'properly'); assert.equal(Object.fromEntries(s.phrases)['make sure'], s.prompts);
  assert.equal(s.work.right, 1, 'a reply split over lines counts once'); assert.equal(s.work.stopped, 1); assert.equal(s.work.commits, hasSqlite ? 2 : 1);
  assert.ok(s.models.every((m) => /^(Opus|Sonnet|GPT|Gemini|Grok|Another model)/.test(m.name)), JSON.stringify(s.models));
});

test('the page is closed to the network and only runs its own script', () => {
  const html = readFileSync(join(out, 'agents-wrapped-2025.html'), 'utf8'), csp = /Content-Security-Policy" content="([^"]+)/.exec(html)[1];
  assert.match(csp, /default-src 'none'/); assert.match(csp, /connect-src 'none'/); assert.ok(!csp.includes('unsafe'));
  const hash = (tag) => `'sha256-${createHash('sha256').update(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`).exec(html)[1]).digest('base64')}'`;
  assert.ok(csp.includes(hash('script'))); assert.ok(csp.includes(hash('style')));
  assert.ok(!/(src|href)="https?:/.test(html)); assert.match(html, /rel="icon" type="image\/png" sizes="64x64" href="data:image\/png;base64,iVBOR/); new Script(/<script>([\s\S]*)<\/script>/.exec(html)[1]); // throws if the code is broken
});

test('a name or note can not break out of the page', () => {
  const bad = '</script><img src=x onerror=alert(1)>', r = run(home, '--again', '--year', '2025', '--name', bad);
  assert.equal(r.status, 0, r.stderr); assert.ok(!readFileSync(join(out, 'agents-wrapped-2025.html'), 'utf8').includes('<img'));
});

test('the code has no way to reach the network and writes in one place', () => {
  const ok = new Set(['node:assert', 'node:child_process', 'node:crypto', 'node:fs', 'node:os', 'node:path', 'node:readline', 'node:sqlite', 'node:url', 'node:util', 'node:zlib']);
  for (const f of readdirSync(join(SKILL, 'scripts'))) {
    const t = readFileSync(join(SKILL, 'scripts', f), 'utf8');
    for (const [, m] of t.matchAll(/(?:from|import\()\s*'([^']+)'/g)) assert.ok(m.startsWith('./') || ok.has(m), `${f} uses ${m}`);
    assert.ok(!/\bfetch\(|XMLHttpRequest|WebSocket|\beval\(|new Function/.test(t), f);
    // keep.mjs may write, but only Claude Code's settings.json and the copy it makes first; it is checked on its own below.
    if (f !== 'wrapped.mjs' && f !== 'keep.mjs') assert.ok(!/writeFile|appendFile|createWriteStream|unlink|rmSync|rename|mkdir|utimes|chmod/.test(t), `${f} should not write`);
  }
  for (const f of ['app.js', 'chapters.js', 'strips.js', 'sound.js', 'touch.js', 'film.js']) assert.ok(!/\bfetch\(|XMLHttpRequest|WebSocket|innerHTML|sendBeacon|https?:\/\//.test(readFileSync(join(SKILL, 'assets', f), 'utf8')), f);
  // The scripts that read your history have no way to reach the internet either.
  for (const f of readdirSync(join(SKILL, 'scripts'))) assert.ok(!/\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|node:https?\b|node:net\b|node:dgram\b|node:tls\b|https?:\/\/(?!www\.w3\.org\/2000\/svg\b)/.test(readFileSync(join(SKILL, 'scripts', f), 'utf8')), `scripts/${f} must not reach the network`); // the SVG namespace is a name, not a request
});

test('it will not save inside an agent folder, even through a link', () => {
  for (const d of ['~/.claude/x', '~/.codex', '~/.claude/projects/y']) assert.match(run(home, '--look', '--out', d).stderr, /is inside/);
  symlinkSync(join(home, '.claude'), join(home, 'link')); assert.match(run(home, '--look', '--out', '~/link/z').stderr, /is inside/); assert.ok(!existsSync(join(home, '.claude/z')));
});

test('the diary remembers sessions that were deleted, and copies are not counted twice', () => {
  const h = makeHome(), o = join(h, 'agents-wrapped'), get = () => JSON.parse(readFileSync(join(o, 'stats-2025.json'), 'utf8'));
  assert.equal(run(h, '--year', '2025', '--only', 'Claude Code').status, 0); const first = get();
  assert.equal(run(h, '--year', '2025', '--only', 'Claude Code', '--also', '~/.claude').status, 0); assert.equal(get().prompts, first.prompts); assert.equal(get().work.replies, first.work.replies);
  rmSync(join(h, '.claude/projects'), { recursive: true }); rmSync(join(h, '.claude/history.jsonl'));
  const r = run(h, '--year', '2025', '--only', 'Claude Code'); assert.equal(r.status, 0, r.stderr); assert.equal(get().prompts, first.prompts); assert.equal(get().work.replies, first.work.replies);
  rmSync(h, { recursive: true });
});

test('leaving an agent out leaves it out', () => {
  const r = run(home, '--again', '--year', '2025', '--skip', 'codex, Claude Code'); assert.equal(r.status, 0, r.stderr);
  assert.ok(!JSON.parse(readFileSync(join(out, 'stats-2025.json'), 'utf8')).agents.some((a) => ['Codex', 'Claude Code'].includes(a.name)));
  assert.match(run(home, '--again', '--skip', 'Nonsense').stderr, /don't know an agent/);
});

test('clear messages when there is nothing to show', () => {
  const h = mkdtempSync(join(tmpdir(), 'empty-')); mkdirSync(join(h, '.claude'));
  assert.match(run(h, '--look').stderr, /found no history/); assert.match(run(h, '--again').stderr, /--look first/); assert.match(run(h, '--year', '1999').stderr, /between/); assert.match(run(h, '--nope').stderr, /--look/);
  const d = run(h, '--demo'); assert.equal(d.status, 0, d.stderr); assert.ok(!existsSync(join(h, 'agents-wrapped/diary.json')), 'a demo must not write a diary');
  rmSync(h, { recursive: true });
});

test('model names are rebuilt from known words', () => {
  for (const [id, name] of Object.entries({ 'claude-opus-5-5': 'Opus 5.5', 'claude-sonnet-4-5-20250929': 'Sonnet 4.5', 'claude-3-5-sonnet-20241022': 'Sonnet 3.5', 'claude-4.5-opus-high-thinking': 'Opus 4.5', 'claude-fable-5-2[1m]': 'Fable 5.2', 'us.anthropic.claude-opus-4-20250514-v1:0': 'Opus 4', 'gpt-5.3-codex': 'GPT 5.3 Codex', 'copilot/gpt-4o': 'GPT 4o', 'gemini-2.5-pro': 'Gemini 2.5 Pro', 'acme-secret-7b': 'Another model', 'gpt-5-acme-secret': 'GPT 5' })) assert.equal(modelName(id), name, id);
  assert.equal(modelName('default'), null); assert.equal(modelName(undefined), null);
  assert.equal(toolName('mcp__secret__thing'), 'Used connected apps'); assert.equal(toolName('run_terminal_cmd'), 'Ran commands'); assert.equal(toolName('acme'), null);
});

test('reading a prompt', () => {
  const p = readPrompt('Please fix everyhting [Image #2] [Pasted text #1 +20 lines] https://x.com/please ```please please``` <system-reminder>please</system-reminder>');
  assert.equal(p.words, 3); assert.equal(p.images, 1); assert.deepEqual(p.phrases, { please: 1 }); assert.deepEqual(p.typos, { everything: 1 }); assert.equal(p.kind, 'fix');
  assert.deepEqual(readPrompt('from form there three').typos, {});
});

test('different people get different stories, and the same person always gets the same one', () => {
  let seed = 3; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), from = new Date(2026, 0, 1), to = new Date(2026, 11, 31);
  const someone = () => {
    const shift = Math.floor(r() * 24), words = 0.2 + r() * 4, pics = r() ** 3 * 8, ask = r() * 3, kind = ['design', 'fix', 'build', 'write', 'explore', 'ship', 'plan'][Math.floor(r() * 7)], weekend = r() * 1.8, gap = r() < 0.4 ? [100 + Math.floor(r() * 80), 15 + Math.floor(r() * 80)] : [0, 0], busy = 0.2 + r() ** 2 * 3.5, polite = r() * 2.2, crowd = r() < 0.2 ? 4 : 1, rise = r() * 2, days = {};
    Object.entries(demoDays(2026)).forEach(([k, d], i) => { const day = new Date(k + 'T12:00').getDay(), f = Math.max(0, busy * ([0, 6].includes(day) ? weekend : 1) * (1 + (rise * i) / 130)), n = Math.round(d.p.n * f); if (!n || (i >= gap[0] && i < gap[0] + gap[1])) return; const many = (o, m) => Object.fromEntries(Object.entries(o).map(([a, b]) => [a, Math.round(b * f * m)])); days[k] = { ...d, agents: Object.fromEntries(['Claude Code', 'Codex', 'Cursor', 'Cline'].slice(0, crowd).map((a) => [a, n / crowd])), p: { ...d.p, n, words: Math.round(d.p.words * f * words), images: Math.round(d.p.images * f * pics), questions: Math.min(n, Math.round(d.p.questions * f * ask)), hours: d.p.hours.map((_, h) => d.p.hours[(h + shift) % 24]), phrases: many(d.p.phrases, polite), kinds: { ...many(d.p.kinds, 1), [kind]: n } } }; });
    return days;
  };
  const people = Array.from({ length: 300 }, someone), stories = people.map((d) => tell(d, { from, to, label: '2026' })), count = (f) => { const m = {}; for (const s of stories) m[f(s)] = (m[f(s)] || 0) + 1; return m; };
  const who = count((s) => s.persona.name), pair = count((s) => s.bond.name), only = count((s) => s.quirks.map((q) => q.id)), whole = count((s) => [s.persona.name, s.persona.second, s.bond.name, s.quirks.map((q) => q.id), s.colours].join());
  assert.ok(Object.keys(who).length >= 20, JSON.stringify(who)); assert.ok(Object.keys(pair).length >= 6, JSON.stringify(pair)); assert.ok(Math.max(...Object.values(pair)) < 150, JSON.stringify(pair)); assert.ok(Object.keys(only).length >= 25, JSON.stringify(only)); assert.ok(Object.keys(whole).length > 240, `${Object.keys(whole).length} different stories`);
  assert.deepEqual(tell(people[0], { from, to, label: '2026' }), stories[0]);
  for (const s of stories) for (const q of s.quirks) assert.ok(!/NaN|undefined|Infinity|\b0 /.test(q.big + q.tail + q.lead), JSON.stringify(q));
  if (process.env.SHOW) console.log(who, pair, only, Object.keys(whole).length);
});

// GitHub's Windows machines have no graphics card, so drawing the video there takes longer than the run allows.
// Every other test runs on Windows; the video is checked on macOS and Linux.
test('it makes a video with music, a track and a picture of every chapter', { skip: (!browsers().length && 'no browser here') || (process.platform === 'win32' && process.env.CI && 'video is checked on macOS and Linux in CI') }, () => {
  const h = mkdtempSync(join(tmpdir(), 'film-')), r = spawnSync(process.execPath, [CLI, '--no-open', '--demo', '--year', '2025', '--name', 'Nilu', '--shapes'], { env: { ...process.env, ...env(h), CHROME_PATH: browsers()[0] }, encoding: 'utf8', timeout: 8 * 60000 }); assert.equal(r.status, 0, r.stderr);
  const o = join(h, 'agents-wrapped'), v = readFileSync(join(o, 'agents-wrapped-2025-demo.mp4')), pics = readdirSync(join(o, 'agents-wrapped-2025-demo-pictures'));
  assert.equal(v.toString('latin1', 4, 8), 'ftyp'); for (const t of ['avcC', 'stss', 'mdat']) assert.ok(v.includes(t), t); assert.ok(v.length > 2e6);
  const w = readFileSync(join(o, 'agents-wrapped-2025-demo-track.wav')); assert.equal(w.toString('latin1', 0, 4) + w.toString('latin1', 8, 12), 'RIFFWAVE'); assert.ok(w.length > 1e6, 'the track has a year of notes');
  assert.ok(pics.length > 10, pics.join()); for (const p of pics) { const b = readFileSync(join(o, 'agents-wrapped-2025-demo-pictures', p)); assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], /poster/.test(p) ? [2480, 3508] : /-square\.png$/.test(p) ? [1080, 1080] : /-wide\.png$/.test(p) ? [1920, 1080] : [1080, 1920], p); }
  assert.ok(pics.some((p) => p.endsWith('-square.png')) && pics.some((p) => p.endsWith('-wide.png')), 'square and wide pictures');
  if (process.platform !== 'win32') for (const f of files(o)) assert.equal(statSync(f).mode & 0o077, 0, f);
  rmSync(h, { recursive: true });
});

test('one project keeps only what happened inside its folder', () => {
  const d = new Days('salt', '/work/app'), at = '2026-03-02T10:00:00Z';
  d.prompt({ ts: at, text: 'inside', session: 'a', project: '/work/app/web' }); d.prompt({ ts: at, text: 'sibling', session: 'b', project: '/work/apples' }); d.prompt({ ts: at, text: 'no folder', session: 'c' });
  d.reply({ ts: at, id: 'r1', cwd: '/work/app' }); d.reply({ ts: at, id: 'r2', cwd: '/elsewhere' }); d.reply({ ts: at, id: 'r3' });
  const day = Object.values(d.finish())[0]; assert.equal(day.p.n, 1); assert.equal(day.a.replies, 1);
});

test('joining days', () => {
  const day = (n, slots) => ({ d: { p: { n, slots, words: n, hours: Array(24).fill(1), longest: n, first: n } } });
  const j = joinAgents({ A: day(3, 'f'), B: day(2, '1e') }).d; assert.equal(j.p.n, 5); assert.equal(slotCount(j.p.slots), 5); assert.equal(j.p.longest, 3); assert.equal(j.p.first, 2); assert.deepEqual(j.agents, { A: 3, B: 2 });
  assert.equal(mergeDays(day(3, 'f'), day(2, '1')).d.p.n, 3);
});

test('the receipt prices Claude models at list prices and never prices other models', async () => {
  const { bill } = await import('../skills/agents-wrapped/scripts/story.mjs');
  // Opus 5.5: 1M input ($4), 1M output ($20), 10M cache reads ($0.20 each), 1M cache writes ($5). Total $31.
  const b = bill({ 'Opus 5.5': { tokens: 2e6, out: 1e6, cr: 1e7, cw: 1e6 }, 'GPT 5.3 Codex': { tokens: 5e6, out: 1e6, cr: 0, cw: 0 }, 'Another model': { tokens: 1e3, out: 0, cr: 0, cw: 0 } });
  assert.equal(Math.round(b.usd * 100) / 100, 31);
  assert.equal(b.other, 5e6 + 1e3);
  assert.equal(b.tokens, 2e6 + 1e7 + 1e6 + 5e6 + 1e3);
  assert.deepEqual(b.lines.map((l) => l.name), ['Opus 5.5']);
  assert.equal(bill({}), null);
});

test('keeping sessions longer changes one setting, keeps the rest, and only when asked', async () => {
  const { keep, retention } = await import('../skills/agents-wrapped/scripts/keep.mjs');
  const t = readFileSync(join(SKILL, 'scripts', 'keep.mjs'), 'utf8');
  for (const [, target] of t.matchAll(/(?:writeFileSync|copyFileSync|renameSync)\(([^,]+),/g)) assert.match(target, /^(tmp|file)$/, `keep.mjs writes to ${target}`);
  const root = mkdtempSync(join(tmpdir(), 'keep-')); mkdirSync(join(root, 'projects', 'p'), { recursive: true }); writeFileSync(join(root, 'projects', 'p', 's.jsonl'), '{}');
  writeFileSync(join(root, 'settings.json'), JSON.stringify({ model: 'opus', permissions: { allow: ['Bash(ls)'] } }));
  assert.equal(retention(root).days, 30); assert.ok(retention(root).oldest);
  const k = keep(root);
  const now = JSON.parse(readFileSync(join(root, 'settings.json'), 'utf8'));
  assert.equal(now.cleanupPeriodDays, 400); assert.equal(now.model, 'opus'); assert.deepEqual(now.permissions, { allow: ['Bash(ls)'] });
  assert.equal(JSON.parse(readFileSync(k.backup, 'utf8')).cleanupPeriodDays, undefined);
  writeFileSync(join(root, 'settings.json'), '{ broken'); assert.throws(() => keep(root), /left it alone/); assert.equal(readFileSync(join(root, 'settings.json'), 'utf8'), '{ broken');
  rmSync(root, { recursive: true });
});

test('the plugin hook keeps the diary only when switched on, and can be switched off', () => {
  const h = makeHome(), out = join(h, 'agents-wrapped');
  assert.equal(run(h, '--diary-only', '--if-enabled').status, 0); assert.ok(!existsSync(join(out, 'diary.json')), 'nothing is written unless switched on');
  mkdirSync(out, { recursive: true }); writeFileSync(join(out, 'choices.json'), JSON.stringify({ diary: 'auto' }));
  const r = run(h, '--diary-only', '--if-enabled'); assert.equal(r.status, 0, r.stderr); assert.ok(existsSync(join(out, 'diary.json')));
  assert.ok(!readdirSync(out).some((f) => f.endsWith('.html')), 'the hook makes no page');
  assert.equal(run(h, '--no-auto-diary').status, 0); assert.equal(JSON.parse(readFileSync(join(out, 'choices.json'), 'utf8')).diary, undefined);
});
