// The story, one chapter at a time. A chapter without data is left out.
//   bg      the colour of the page        art   how the strips are arranged
//   q       what the chapter remembers    body  its words and controls
//   touch   how the picture answers the pointer (see touch.js)
//   begin   what happens once it opens    card  the words on its saved picture
const S = STORY, fmt = (n) => Math.round(n).toLocaleString('en'), s_ = (n, one, many = one + 's') => `${fmt(n)} ${n === 1 ? one : many}`;
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dayName = (i, year) => { const d = dateOf(i); return `${d.getDate()} ${MONTH[d.getMonth()]}${year ? ' ' + d.getFullYear() : ''}`; };
const hourName = (h) => `${h % 12 || 12} ${h % 24 < 12 ? 'am' : 'pm'}`, clockTime = (m) => `${((m / 60) | 0) % 12 || 12}:${String(m % 60).padStart(2, '0')} ${m < 720 ? 'am' : 'pm'}`;
const DOING = { design: 'designing', fix: 'fixing', build: 'building', write: 'writing', explore: 'finding out', ship: 'shipping', plan: 'planning' }, KIND_C = { build: C.clay, design: C.fig, fix: C.navy, explore: C.sky, write: C.kraft, ship: C.olive, plan: C.plum };
const pct = (x) => (x > 0 && x < 0.01 ? 'under 1%' : `${Math.round(x * 100)}%`), list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && typeof v !== 'string') e[k] = v; else if (v !== undefined) e.setAttribute(k, v);
  for (const x of kids.flat()) if (x != null && x !== false) e.append(x);
  return e;
}
/** A line icon, as a picture on the page or drawn into the artwork. */
const icon = (n) => { const ns = document.querySelector('.i').namespaceURI, s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path'); s.setAttribute('class', `i i-${n}`); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[n]); s.append(p); return s; };
const drawIcon = (ctx, n, x, y, size, colour) => { ctx.save(); ctx.translate(x, y - size / 2); ctx.scale(size / 24, size / 24); ctx.strokeStyle = colour; ctx.lineWidth = 1.9; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(new Path2D(ICON[n])); ctx.restore(); };
/** The logo of a model's maker or of an agent, where there is one. They belong to their owners. */
const MAKER = [[/opus|sonnet|haiku|fable|mythos|^claude app/i, 'claude'], [/^claude code/i, 'claudecode'], [/^codex$/i, 'codex'], [/^gpt|^o\d|chatgpt/i, 'openai'], [/^gemini cli/i, 'geminicli'], [/^gemini/i, 'gemini'], [/^grok/i, 'grok'], [/deepseek/i, 'deepseek'], [/qwen/i, 'qwen'], [/kimi/i, 'kimi'], [/^glm/i, 'zhipu'], [/minimax/i, 'minimax'], [/stral/i, 'mistral'], [/llama/i, 'meta'], [/cursor|composer/i, 'cursor'], [/copilot/i, 'githubcopilot'], [/opencode/i, 'opencode'], [/cline/i, 'cline'], [/^roo/i, 'roocode'], [/^kilo/i, 'kilocode'], [/goose/i, 'goose'], [/^pi$/i, 'pi']];
const logoOf = (name) => MAKER.find(([re]) => re.test(name))?.[1];
const logo = (name) => { const k = logoOf(name); if (!k) return null; const s = icon('spark'), p = s.firstChild; s.setAttribute('class', 'i logo'); s.replaceChildren(...LOGO[k].map((d) => { const e = p.cloneNode(); e.setAttribute('d', d); e.setAttribute('fill-rule', 'evenodd'); return e; })); return s; };
const drawLogo = (ctx, name, x, y, size, colour) => { const k = logoOf(name); if (!k) return; ctx.save(); ctx.translate(x - size / 2, y - size / 2); ctx.scale(size / 24, size / 24); ctx.fillStyle = colour; for (const d of LOGO[k]) ctx.fill(new Path2D(d), 'evenodd'); ctx.restore(); };
/** Changes what a button says, together with its icon. */
const say = (button, n, text) => button.replaceChildren(icon(n), text);
const DID = { 'Ran commands': 'terminal', 'Read files': 'file', 'Edited files': 'write', 'Searched the code': 'explore', 'Searched the web': 'globe', 'Called in helpers': 'people', 'Used skills': 'star', 'Kept the to-do list': 'list', 'Made plans': 'plan', 'Used a browser': 'globe', 'Used connected apps': 'plug', 'Published pages': 'ship', 'Asked you questions': 'chat' };
const b_ = (x) => h('b', null, String(x)), lead = (...x) => h('p', { class: 'lead' }, x), big = (...x) => h('h1', { class: 'big' }, x), 
  /** A headline that stays on one line. It gets the size at which the longest text it will ever hold still fits. */
  one = (can, ...x) => { const e = big(...x); e.classList.add('one'); e.can = [].concat(can); return e; },
  two = (e) => { e.lines = 2; return e; },
  tail = (...x) => h('p', { class: 'tail' }, x), small = (...x) => h('p', { class: 'small' }, x),
  /** Keeps room for the longest of these, so nothing moves when the words change. */
  room = (e, can) => { e.can = can; return e; }, EVERY = Array.from({ length: DAYS }, (_, i) => i);
/** A slider that looks the same everywhere and works with a finger, a mouse or the arrow keys. */
const slider = (label, max, value, oninput, text) => { const r = h('input', { type: 'range', min: '0', max: String(max), value: String(value), 'aria-label': label, oninput: () => { oninput(+r.value); r.setAttribute('aria-valuetext', text(+r.value)); } }); r.setAttribute('aria-valuetext', text(value)); return r; };
/** A row of choices. */
const choices = (label, items, on, pick, hold) => { const g = h('div', { class: 'choices', role: 'group', 'aria-label': label }, items.map((x, i) => h('button', { type: 'button', 'aria-pressed': String(i === on), onclick: (e) => { for (const o of g.children) o.setAttribute('aria-pressed', String(o === e.currentTarget)); pick(i); if (!hold) api.did(); } }, x))); return g; };
/** Presses the next choice in a row. */
const another = (g) => { const all = [...g.children], x = all[(all.findIndex((o) => o.getAttribute('aria-pressed') === 'true') + 1) % all.length]; g.scrollLeft = x.offsetLeft - 70; x.click(); };

const share = (arr, max) => { const t = arr.reduce((a, x) => a + x.v, 0) || 1; let left = max; return arr.map((x, i) => { const n = i === arr.length - 1 ? left : Math.max(6, Math.round((x.v / t) * max)); left -= n; return { ...x, n: Math.max(4, n) }; }); };
const label = (ctx, text, x, y, size, colour, align = 'center', weight = 600) => { ctx.font = `${weight} ${size}px "Wrapped Sans",system-ui,sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = colour; ctx.fillText(text, x, y); };

const YEAR = /^\d{4}$/.test(S.label), PERIOD = YEAR ? S.label : S.label.replace(/^(Last|Project)\b/, (m) => m.toLowerCase()), FILE = PERIOD.replace(/\s+/g, '-');
const COUNTED = S.coverage.workFrom === null ? '' : S.coverage.partial ? `Counted on the ${S.coverage.workDays} days whose sessions are still on this computer.` : '';
const perDay = Math.max(1, Math.round(S.prompts / Math.max(1, S.active)));

const BOOKS = [['Animal Farm', 30000], ['The Great Gatsby', 47000], ['Fahrenheit 451', 46000], ['Frankenstein', 75000], ['The Hobbit', 95000], ['Pride and Prejudice', 122000], ['Dracula', 160000], ['Moby Dick', 209000], ['Anna Karenina', 350000], ['War and Peace', 587000]];
function likeBooks(n) {
  let best = null; for (const [t, w] of BOOKS) { const c = Math.round(n / w); if (c < 1 || c > 8) continue; const off = Math.abs(n / w - c) / (n / w); if (!best || off < best.off - 0.03) best = { t, c, off }; }
  return best || (n < 30000 ? { t: 'a short story', c: 0 } : { t: 'War and Peace', c: Math.round(n / 587000) });
}
const COUNT = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const scramble = (w) => { const k = Math.max(1, Math.min(w.length - 3, (w.length / 2) | 0)); return w.slice(0, k) + w[k + 1] + w[k] + w.slice(k + 2); };

// Colours are chosen for the person, from sets where every choice stays readable.
const BOLD = [C.sky, C.olive, C.fig, C.clay, C.kraft], PALE = [C.cactus, C.coral, C.heather], DEEP = [C.plum, C.navy, C.pine], MINE = { bold: (i) => BOLD[(i + S.colours) % 5], pale: (i) => PALE[(i + S.colours) % 3], deep: DEEP[((S.colours / 3) | 0) % 3] };

const SKY = (x) => (x >= 21 || x < 5 ? [C.navy, 1] : x < 8 ? [C.coral] : x < 17 ? [C.sky] : [C.kraft]);
const TALK = [[0, 'You said hello', C.heather], [50, 'You kept talking', C.cactus], [400, 'You had a lot to say', C.kraft], [1500, 'You really got going', C.clay], [6000, 'You never put it down', C.coral]], talked = (n) => TALK.findLast((x) => n >= x[0]);
/** The colour a chapter ends on, and if that is a dark one. */
const tone = (ch, q) => (ch.id === 'clock' ? [...SKY(q.hour), false].slice(0, 2) : ch.id === 'count' ? [talked(S.prompts)[2], false] : [ch.bg, !!ch.dark]);
/** The artwork on a model's card. Every family has its own pattern: a sonnet has 14 lines, a haiku has 5, 7 and 5. */
const SKIN = [[C.clay, C.ivory], [C.navy, C.heather], [C.olive, C.ivory], [C.fig, C.coral], [C.plum, C.kraft]];
const PATTERN = {
  spark(x, n) { const m = 46 + n * 7; for (let i = 0; i < m; i++) { const a = (i / m) * TAU, l = 120 + 190 * noise(i * 3 + n * 11), w = 0.045 + noise(i + n) * 0.03; x.beginPath(); x.moveTo(240 + Math.cos(a) * 26, 210 + Math.sin(a) * 26); x.lineTo(240 + Math.cos(a - w) * l, 210 + Math.sin(a - w) * l); x.lineTo(240 + Math.cos(a + w) * l, 210 + Math.sin(a + w) * l); x.fill(); } },
  sonnet(x) { for (let i = 0; i < 14; i++) bar(x, i > 11 ? 78 : 34, 38 + i * 23 + ((i / 4) | 0) * 15, 300 + noise(i + 3) * 108 - (i > 11 ? 44 : 0), 11); },
  haiku(x) { [5, 7, 5].forEach((n, row) => { const w = 52; for (let i = 0; i < n; i++) bar(x, 240 - (n * (w + 8) - 8) / 2 + i * (w + 8), 62 + row * 104, w, 84, 12); }); },
  fable(x, n) { x.beginPath(); x.arc(350, 98, 46, 0, TAU); x.arc(328, 84, 42, 0, TAU, true); x.fill('evenodd'); for (let i = 0; i < 34; i++) { x.beginPath(); x.arc(noise(i) * 480, noise(i + 40) * 210, 1.5 + noise(i + 9) * 3, 0, TAU); x.fill(); } for (let k = 0; k < 4; k++) { x.globalAlpha = 0.28 + k * 0.24; x.beginPath(); x.moveTo(0, 420); for (let i = 0; i <= 48; i++) x.lineTo(i * 10, 236 + k * 44 + Math.sin(i * 0.17 + k * 2.1 + n) * 30); x.lineTo(480, 420); x.fill(); } x.globalAlpha = 1; },
  knot(x) { x.strokeStyle = x.fillStyle; x.lineWidth = 11; for (let i = 0; i < 12; i++) { x.save(); x.translate(240, 210); x.rotate((i / 12) * TAU); x.beginPath(); x.roundRect(14, -58, 172, 116, 58); x.stroke(); x.restore(); } },
  stars(x) { for (let i = 0; i < 24; i++) { const a = 28 + (i % 6) * 85 + (((i / 6) | 0) % 2) * 42, b = 52 + ((i / 6) | 0) * 104, z = 18 + noise(i + 2) * 40; x.beginPath(); x.moveTo(a, b - z); x.quadraticCurveTo(a, b, a + z, b); x.quadraticCurveTo(a, b, a, b + z); x.quadraticCurveTo(a, b, a - z, b); x.quadraticCurveTo(a, b, a, b - z); x.fill(); } },
  slash(x) { for (let i = -7; i < 15; i++) { const w = 8 + noise(i + 20) * 20, l = noise(i + 4) * 130; x.beginPath(); x.moveTo(i * 36 + 240, l - 20); x.lineTo(i * 36 + 240 + w, l - 20); x.lineTo(i * 36 + w, 400); x.lineTo(i * 36, 400); x.fill(); } },
  waves(x) { x.strokeStyle = x.fillStyle; for (let k = 0; k < 11; k++) { x.lineWidth = 4 + k * 1.3; x.beginPath(); for (let i = 0; i <= 60; i++) x.lineTo(i * 8, 34 + k * 36 + Math.sin(i * 0.21 + k * 0.8) * (9 + k * 0.9)); x.stroke(); } },
  tiles(x) { for (let r = 0; r < 7; r++) for (let c = -1; c < 9; c++) { const a = c * 62 + (r % 2) * 31, b = 12 + r * 58, up = noise(r * 9 + c) > 0.42; x.globalAlpha = 0.35 + noise(r + c * 7) * 0.65; x.beginPath(); x.moveTo(a + 31, b + (up ? 0 : 52)); x.lineTo(a + 60, b + (up ? 52 : 0)); x.lineTo(a + 2, b + (up ? 52 : 0)); x.fill(); } x.globalAlpha = 1; },
  moons(x) { for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { const a = 56 + c * 92, b = 60 + r * 98, k = (r * 5 + c) / 19; x.beginPath(); x.arc(a, b, 34, -PI / 2, PI / 2); x.ellipse(a, b, Math.abs(1 - 2 * k) * 34, 34, 0, PI / 2, -PI / 2, k < 0.5); x.fill(); } },
  bars(x) { for (let i = 0; i < 22; i++) { const l = 50 + 300 * Math.abs(Math.sin(i * 0.55)) * (0.5 + 0.5 * noise(i)); bar(x, 24 + i * 20, 212 - l / 2, 11, l); } },
  pixels(x) { for (let r = 0; r < 8; r++) for (let c = 0; c < 9; c++) if (noise(r * 13 + c * 5) > 0.36) { x.globalAlpha = 1 - r * 0.09; x.fillRect(12 + c * 51, 14 + r * 49, 47, 45); } x.globalAlpha = 1; },
  loops(x) { x.strokeStyle = x.fillStyle; x.lineWidth = 9; for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) { x.beginPath(); x.ellipse(30 + c * 70, 58 + r * 100, 48, 40, 0, 0, TAU); x.stroke(); } },
  cubes(x) { const s = 46; for (let r = -1; r < 7; r++) for (let c = -1; c < 7; c++) { const a = c * s * 1.74 + (r % 2 ? s * 0.87 : 0), b = r * s * 1.5 + 20; [[[0, 0], [0.87, 0.5], [0, 1], [-0.87, 0.5]], [[-0.87, 0.5], [0, 1], [0, 2], [-0.87, 1.5]]].forEach((f, i) => { x.globalAlpha = i ? 0.45 : 0.95; x.beginPath(); f.forEach(([u, v]) => x.lineTo(a + u * s * 0.97, b + v * s * 0.97)); x.fill(); }); } x.globalAlpha = 1; },
  dots(x) { for (let r = 0; r < 9; r++) for (let c = 0; c < 10; c++) { x.beginPath(); x.arc(30 + c * 47, 28 + r * 46, 4 + 15 * noise(r * 7 + c), 0, TAU); x.fill(); } },
};
const bar = (x, a, b, w, t, r = t / 2) => { x.beginPath(); x.roundRect(a, b, w, t, Math.min(r, w / 2)); x.fill(); };
const PATTERNS = [[/opus/i, 'spark'], [/sonnet/i, 'sonnet'], [/haiku/i, 'haiku'], [/fable|mythos/i, 'fable'], [/^gpt|^o\d/i, 'knot'], [/gemini/i, 'stars'], [/grok/i, 'slash'], [/deepseek/i, 'waves'], [/qwen/i, 'tiles'], [/kimi/i, 'moons'], [/glm|minimax/i, 'bars'], [/stral/i, 'pixels'], [/llama/i, 'loops'], [/composer|swe/i, 'cubes']];
const cover = (n, c, name = '') => { const cv = h('canvas', { width: 480, height: 420, 'aria-hidden': 'true' }), x = cv.getContext('2d'); x.fillStyle = rgb(c[1]); PATTERN[name ? PATTERNS.find(([re]) => re.test(name))?.[1] || 'dots' : 'spark'](x, n); return cv; };
/** The cards on a table, dealt one after another until the top model lies on top. */
function dealt(x, b, k) {
  const n = S.models.length, w = b.h * 0.66, t = b.h * 0.92;
  for (let i = n - 1; i >= 0; i--) {
    const e = out(clamp(k * (n + 0.4) - (n - 1 - i))); if (e <= 0) continue; const [bg, fg] = SKIN[i], m = S.models[i].name; x.save(); x.translate(b.cx + (1 - e) * 820, b.cy - (1 - e) * 160); x.rotate((i ? (noise(i + 4) - 0.5) * 0.34 : -0.02) + (1 - e) * 0.5); x.globalAlpha = 1;
    x.fillStyle = 'rgba(20,20,19,.16)'; x.beginPath(); x.roundRect(-w / 2 + 5, -t / 2 + 9, w, t, 18); x.fill(); x.fillStyle = rgb(bg); x.beginPath(); x.roundRect(-w / 2, -t / 2, w, t, 18); x.fill(); x.clip(); x.drawImage((S.models[i].cv ||= cover(i + 1, SKIN[i], S.models[i].name)), -w / 2, -t / 2, w, (w * 420) / 480);
    const ink = i === 0 || i === 2 || i === 3 ? C.ink : C.ivory; x.fillStyle = rgb(ink); x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.font = '500 26px "Wrapped Sans"'; x.fillText(`Number ${i + 1}`, -w / 2 + 36, t / 2 - 98); drawLogo(x, m, w / 2 - 62, t / 2 - 112, 54, rgb(ink)); let z = 62; do { x.font = `600 ${z}px "Wrapped Serif"`; z -= 2; } while (x.measureText(m).width > w - 72); x.fillText(m, -w / 2 + 36, t / 2 - 38); x.restore();
  }
}

/** The picture that goes with a tip. */
const TIP = { file: 'book', plan: 'stairs', star: 'bolt', people: 'blocks', camera: 'camera', eye: 'lens', chat: 'question', write: 'feather', clock: 'moon', calendar: 'calendar' };
/** How much was said on each weekday, Monday first. */
const WEEK = (() => { const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], all = names.map((name) => ({ name, n: 0 })); S.daily.forEach((n, i) => (all[(dateOf(i).getDay() + 6) % 7].n += n)); all.sort((a, b) => b.n - a.n); return { names, best: all[0], least: all[6] }; })();
/** Where a month sits in the year: its first day, how long it is, and the weekday it starts on (Monday first). */
const monthOf = (key) => { const [y, m] = key.split('-').map(Number), first = new Date(y, m - 1, 1, 12), from = Math.round((first - FROM) / 864e5), len = new Date(y, m, 0).getDate(), skip = (first.getDay() + 6) % 7; return { from, len, skip, rows: Math.ceil((skip + len) / 7) }; };
/** In a tall space the agents hang at a slant, so both corners are used. */
const SLANT = { 2: [[0.385, 0.36, 0.385], [0.79, 0.79, 0.19]], 3: [[0.37, 0.33, 0.36], [0.81, 0.69, 0.18], [0.3, 0.84, 0.14]] };
const crewAt = (q, b) => { const s = b.h > b.w * 0.92 && SLANT[q.crew.length]; if (!s) return q; return (q.tall ||= { ...q, crew: q.crew.map((g, i) => ({ ...g, x: s[i][0], y: s[i][1], r: s[i][2] })) }), (q.tall.on = q.on), q.tall; };

/** A chapter that only some people get, about what stands out most in their year. */
const quirkChapter = (n) => {
  const k = S.quirks[n]; if (!k) return null; const said = k.tail.replace('{day}', k.day >= 0 ? dayName(k.day) : '');
  return {
    id: `only${n + 1}`, fit: true, icon: 'star', title: n ? 'Also very you' : 'Very you', bg: MINE.bold(n + 4), touch: 'string', mood: { root: n ? 5 : 2, level: 2 }, q: () => ({ p: 0, lines: engraving(k.picture), ink: n ? C.ink : C.ivory }), art: A.engrave,
    body: () => [lead(k.lead), one(k.big, k.big), tail(said)],
    act: { icon: 'eye', label: 'Reveal it', axis: 'any', len: 1900, ask: [n ? 'And one more thing' : 'One thing stood out', 'Brush the paper', 'Drag across it to see the picture.'], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: k.lead.replace(/\bYou\b/, 'I').replace(/\byou\b/g, 'I').replace(/\byour\b/g, 'my').replace('I don\u2019t ask. You', 'I don\u2019t ask. I'), big: k.big, tail: 'in my year with agents', q: { p: 1 } }),
  };
};

// For the newer chapters: the first and last month worth comparing, and how many month rows the year has.
const TN = S.then && { f: S.then.from, t: S.then.to, F: MONTH[+S.then.from.key.slice(5) - 1], T: MONTH[+S.then.to.key.slice(5) - 1] };
const ROWS = (() => { const a = dateOf(0), z = dateOf(DAYS - 1); return (z.getFullYear() - a.getFullYear()) * 12 + z.getMonth() - a.getMonth() + 1; })();
const WX = [{ k: 'sunny', name: 'Sunny', says: '"perfect" or laughed', c: C.kraft }, { k: 'warm', name: 'Warm', says: 'please, thank you or sorry', c: C.clay }, { k: 'stormy', name: 'Stormy', says: '"not working", "try again" or "wait"', c: C.navy }, { k: 'foggy', name: 'Foggy', says: '"are you sure" or "actually"', c: C.ink }, { k: 'breezy', name: 'Breezy', says: '"why"', c: C.sky }];
/** The seven days in a row with the most messages. Streak and rest has the longest run, so the spark shows this. */
const week = () => { let n = 0, best = { from: 0, n: 0 }; for (let i = 0; i < DAYS; i++) { n += S.daily[i] || 0; if (i >= 7) n -= S.daily[i - 7] || 0; if (i >= 6 && n > best.n) best = { from: i - 6, n }; } return best; };
/** This year against the last, in a few words. The message count has its own chapter, so this leads with the change. */
const growth = () => { const L = (S.before || []).at(-1), x = S.prompts / L.prompts; return x >= 1.5 ? `${x >= 10 ? fmt(x) : x.toFixed(1).replace(/\.0$/, '')} times ${L.year}` : x <= 0.67 ? 'A quieter year' : 'About the same'; };
/** The book's title: what you did most, and when you did it. The same year always gets the same title. */
const top1 = (o) => Object.entries(o || {}).sort((a, b) => b[1] - a[1])[0]?.[0];
const ACT = { fix: 'Fixing Things', build: 'Building Things', explore: 'Finding Out', design: 'Drawing It Up', write: 'Words for Machines', ship: 'Shipping It', plan: 'Plans and Other Promises' }, WHEN = { Midnight: 'After Midnight', Early: 'Before Breakfast', Daylight: 'In Broad Daylight', Evening: 'After Dinner' };
const bookTitle = () => `${ACT[top1(S.kinds)] || 'Things We Made'} ${WHEN[S.persona.when] || ''}`.trim();
/** The contents: each quarter with messages in it, named for the work it was mostly about. */
const quarters = () => { const Q = ['January to March', 'April to June', 'July to September', 'October to December'], by = [{}, {}, {}, {}], said = [0, 0, 0, 0];
  for (const m of S.months || []) { const q = (+m.key.slice(5, 7) - 1) / 3 | 0; for (const [k, n] of Object.entries(m.kinds || {})) by[q][k] = (by[q][k] || 0) + n; said[q] += m.prompts || 0; }
  // Each part is named for the work that stood out that quarter against the whole year, so the parts differ when the year had a shape.
  const year = Object.values(S.kinds || {}).reduce((a, b) => a + b, 0) || 1, used = new Set(), lift = (o) => { const t = Object.values(o).reduce((a, b) => a + b, 0); if (!t) return null;
    const ranked = Object.entries(o).filter(([, n]) => n / t >= 0.08).sort((a, b) => b[1] / t / (S.kinds[b[0]] / year) - a[1] / t / (S.kinds[a[0]] / year)).map(([k]) => k), k = ranked.find((x) => !used.has(x)) || ranked[0]; used.add(k); return k; };
  return by.map((o, n) => ({ k: lift(o), when: Q[n], n: said[n] })).filter((c) => c.k).map((c) => ({ title: ACT[c.k], when: c.when, n: c.n })); };
/** Coding age, from habits that come with practice. Each is a share of your messages, capped, so no one habit decides it. */
const AGE = () => { const n = S.prompts || 1, w = S.work || {}, k = (x, at) => clamp(x / n / at);
  return [[k(w.plans, 0.05), 0.22, 'planning first'], [k(w.helpers, 0.1), 0.18, 'sending helpers'], [k(w.stopped, 0.05), 0.16, 'stopping a reply to steer it'], [k(w.skills, 0.05), 0.14, 'using skills'], [k(S.images, 0.1), 0.1, 'showing instead of telling'], [clamp(S.active / ROUND / 0.6), 0.2, 'turning up steadily']]; };
const ageScore = () => AGE().reduce((a, [v, wt]) => a + v * wt, 0), ageRings = () => Math.max(1, Math.min(10, Math.round(1 + ageScore() * 9))), ageStage = () => Math.min(4, (ageScore() * 5) | 0);
const STAGE = [['New', 'You are still getting to know each other.'], ['Learning', 'You have found a rhythm, and you are still finding out what they can do.'], ['Regular', 'You know how to get good work out of them.'], ['Old hand', 'You work like someone who has done this for years.'], ['Veteran', 'You run them like a team.']];
const habits = () => { const h = AGE().filter(([v]) => v >= 0.6).sort((a, b) => b[0] * b[1] - a[0] * a[1]).slice(0, 3).map((x) => x[2]); return h.length ? `It shows in ${list(h)}.` : 'Plan first and send a helper or two, and next year has more rings.'; };
/** Money and token counts, short enough for a receipt line. */
const usd = (n) => '$' + (n < 10 ? n.toFixed(2) : fmt(n)), tok = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(n >= 1e10 ? 0 : 2)} billion` : n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)} million` : fmt(n));
const short = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : fmt(n));
/** The receipt's lines: [left, right] or [centred text, '', true]. Every number is from the year; prices are list prices. */
const receipt = () => { const B = S.bill, rule = ['- - - - - - - - - - - - - - - - - -', '', true];
  return [['Agents Wrapped', '', true], [S.name ? `${S.name}’s ${S.label}` : `My ${S.label}`, '', true], rule, ...B.lines.map((l) => [l.name, usd(l.usd)]), rule,
    ['Input', short(B.in)], ['Output', short(B.out)], ['Cache reads', short(B.cr)], ['Cache writes', short(B.cw)], ...(B.other ? [['Other models', short(B.other)]] : []), rule,
    ['Total', usd(B.usd)], rule, ['At Anthropic list prices', '', true], ['Thanks for building', '', true]]; };
/** Checks a time capsule guess against this year's numbers. Returns null when the numbers can't answer it, so nothing is made up. */
const verdict = (g) => { const n = (x) => ({ one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 })[x.toLowerCase()] ?? +x.replace(/,/g, ''); let m;
  if ((m = /\b(more than|over|at least)\s+([\d,]+)\s+(messages|prompts)/i.exec(g))) return { ok: S.prompts >= n(m[2]), fact: `You sent ${fmt(S.prompts)}` };
  if ((m = /\b(fewer than|less than|under)\s+([\d,]+)\s+(messages|prompts)/i.exec(g))) return { ok: S.prompts < n(m[2]), fact: `You sent ${fmt(S.prompts)}` };
  if ((m = /\b(\d+|one|two|three|four|five|six|seven|eight)\s+agents?\b/i.exec(g))) return { ok: S.agents.length >= n(m[1]), fact: `You used ${S.agents.length}` };
  const used = S.agents.find((a) => new RegExp(`\\b${a.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(g)); if (used && /\b(try|use|switch)/i.test(g)) return { ok: true, fact: `${used.name} was in your year` };
  return null; };
/** The one headline for the weather, shared by the chapter and its picture. */
const sky = () => { const v = (k) => S.weather[k] || 0, sum = WX.reduce((n, w) => n + v(w.k), 0) || 1, sun = (v('sunny') + v('warm')) / sum, storm = v('stormy') / sum, top = [...WX].sort((a, b) => v(b.k) - v(a.k))[0];
  return storm > 0.4 && sun > 0.2 ? 'Stormy, with sunny spells' : sun > 0.6 ? 'Mostly sunny' : storm > 0.5 ? 'A stormy year' : `Mostly ${top.name.toLowerCase()}`; };
/** Two piles of paper, labelled above each one. */
const pileLabels = (ctx, b, q, fg) => { label(ctx, q.la, b.x + b.w * 0.27, b.y + b.h * 0.07, 13 * b.k, fg); label(ctx, q.lb, b.x + b.w * 0.73, b.y + b.h * 0.07, 13 * b.k, fg); };
/** A letter that opens: the note from Claude and the time capsule. The writing gets as big as the sheet allows. */
const LETTER = {
  laid(q) { const e = q.sheet; let z = Math.min(34, W * 0.062); do e.style.setProperty('--z', (z -= 0.5) + 'px'); while (z > 15 && e.scrollHeight > e.clientHeight); },
  act: { icon: 'letter', label: 'Open it', axis: 'y', len: 1300, step: (api, q, k) => (q.p = k), end: (api, q) => { q.sheet.classList.add('open'); q.sheet.parentNode.classList.add('read'); } },
};
const span = (from, n) => `${dayName(from)} to ${dayName(from + n - 1)}`;

const CHAPTERS = [
  {
    id: 'open', icon: 'gift', touch: 'riffle', title: 'The beginning', bg: C.ivory, mood: { root: 0, level: 0 }, art: A.parcel, q: () => ({ pull: 0, lean: 0, from: null }),
    // Pull the bow and the parcel opens. Let go too early and it springs back.
    drag(q, b, x, y, api) { q.from ||= [x, y]; q.pull = clamp(Math.hypot(x - q.from[0], y - q.from[1]) / (b.r * 0.85)); if (q.pull >= 1) { q.from = null; api.start(); } },
    drop: (q) => (q.from = null),
    tick(q, b, m, dt) { if (!q.from) q.pull *= Math.exp(-dt * 10); q.lean += (m.on * clamp((m.x - b.cx) / b.r, -1, 1) - q.lean) * (1 - Math.exp(-dt * 7)); },
    body: (api) => [
      lead('Agents Wrapped'),
      h('h1', { class: 'big' }, S.name ? `${S.name}, this was your ${PERIOD}` : YEAR || /^([A-Z][a-z]+ \d{4}|Project)$/.test(S.label) ? `This was your ${PERIOD}` : `These were your ${PERIOD}`),
      tail(S.agents.length > 1 ? `You and ${s_(S.agents.length, 'agent')}. Every day together is one strip of paper. Pull the bow to open it.` : 'Every day you and Claude worked together is one strip of paper.'),
      h('div', { class: 'act' }, h('button', { class: 'main', type: 'button', onclick: api.start }, icon('gift'), 'Unwrap it'), h('p', { class: 'small safe' }, icon('lock'), 'With music. It all stays on this computer.')),
    ],
  },
  {
    id: 'first', icon: 'sunrise', touch: 'light', title: 'The first message', bg: MINE.bold(0), mood: { root: 0, level: 0 }, when: () => S.first, art: (i, b, t, q) => A.dawn(i, b, t, q.p), q: () => ({ p: 0 }),
    body(api, q) { q.out = h('span', null, dayName(0)); q.time = h('span', null, '12:00 am'); return [lead('Let’s start where you started'), two(one([...EVERY.slice(0, S.first.day + 1).map(dayName), '12:00 am'], h('span', { class: 'line' }, q.out), h('span', { class: 'line' }, q.time))), q.tail = tail(`${dateOf(S.first.day).toLocaleDateString('en', { weekday: 'long' })}. Your first message of ${YEAR ? S.label : 'these days'}. ${S.first.day < 1 ? 'Not even a day off.' : S.first.minute < 300 ? 'Yes, at that hour.' : S.first.minute < 540 ? 'Bright and early.' : S.first.minute >= 1260 ? 'The day was almost over.' : S.first.day > 30 ? 'Better late than never.' : 'And off you went.'}`)]; },
    act: { icon: 'sunrise', label: 'Raise the sun', axis: 'y', len: 2600, bg: [C.navy, true], ask: [null, null, 'It is still dark. Drag the sun up to the moment you first wrote.'], step(api, q, k) { api.bg(mix(C.navy, MINE.bold(0), ease(clamp(k * 1.25))), k < 0.4, true); const m = Math.round((S.first.day * 1440 + S.first.minute) * k); q.p = k; q.out.textContent = dayName((m / 1440) | 0); q.time.textContent = clockTime(m % 1440); } },
    card: () => ({ lead: 'My first message', big: dayName(S.first.day), tail: `at ${clockTime(S.first.minute)}` }),
  },
  {
    id: 'count', icon: 'chat', touch: 'push', title: 'Messages sent', bg: C.heather, mood: { root: 0, level: 1 }, art: (i, b, t, q) => A.pile(i, b, t, q.p), q: () => ({ p: 0 }),
    body(api, q) { q.word = lead('You said hello'); q.n = one(fmt(S.prompts), '0'); return [q.word, q.n, tail(`messages on ${s_(S.active, 'day')}. That is about ${fmt(perDay)} on a day you showed up${S.images > 20 ? `, with ${fmt(S.images)} pictures along the way` : ''}.`)]; },
    act: { icon: 'chat', label: 'Shake them out', axis: 'any', len: 3400, ask: [null, null, 'All your messages, neatly lined up. Drag around to shake them loose.'], step(api, q, k) { const n = S.prompts * k * k, s = talked(n); q.p = k; q.n.textContent = fmt(n); if (q.word.textContent !== s[1]) { q.word.textContent = s[1]; api.bg(s[2], false, true); } } },
    card: () => ({ lead: 'This year I sent', big: fmt(S.prompts), tail: `messages on ${s_(S.active, 'day')}` }),
  },
  {
    id: 'guess', icon: 'calendar', title: 'Guess your days', bg: C.oat, mood: { root: 2, level: 1 }, when: () => DAYS >= 28, art: A.dial,
    poster: (x, b, k) => { x.font = `600 ${b.r * 0.46}px "Wrapped Serif",Georgia,serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = rgb(C.ink); x.fillText(pct((S.active / ROUND) * ease(clamp(k * 1.6))), b.cx, b.cy + b.r * 0.02); }, q: () => ({ guess: Math.round(DAYS / 2), shown: undefined, locked: false }),
    body(api, q) {
      q.mid = h('p', { class: 'mid', 'aria-hidden': 'true' }, fmt(q.guess)); q.say = big('How many days did you show up?'); q.tail = tail(`Out of ${ROUND}${ROUND > DAYS ? `, with ${ROUND - DAYS} still to come` : ''}. Turn the dial, then lock it in.`); room(q.tail, [`You said ${ROUND}. You were there more than you think.`]);
      q.r = slider('Your guess in days', ROUND, q.guess, (v) => { q.guess = v; q.mid.textContent = fmt(v); }, (v) => s_(v, 'day'));
      q.lock = () => {
        if (q.locked) return; q.locked = true; q.r.disabled = true; const from = q.guess, off = Math.abs(S.active - from); q.shown = 0;
        api.run(2000, (k) => { q.shown = S.active * k; q.mid.textContent = fmt(S.active * k); }, 2000).then((done) => { if (!done) return; api.head(q.say, s_(S.active, 'day')); q.tail.textContent = off === 0 ? 'Exactly right. That is a little suspicious.' : off <= 7 ? `You were only ${s_(off, 'day')} off. You know yourself.` : `You said ${from}. You were there ${S.active > from ? 'more' : 'less'} than you think.`; api.did(); });
      };
      return [q.mid, q.say, q.tail, h('div', { class: 'act row' }, q.r)];
    },
    act: { icon: 'lock', label: 'Lock it in', run: (api, q) => q.lock() },
    drag(q, b, x, y) { if (q.locked) return; const a = (Math.atan2(y - b.cy, x - b.cx) + PI / 2 + TAU) % TAU; q.guess = Math.round((a / TAU) * ROUND); q.r.value = q.guess; q.mid.textContent = fmt(q.guess); },
    card: () => ({ lead: 'I showed up on', big: s_(S.active, 'day'), tail: `out of ${ROUND}`, q: { guess: S.active, shown: S.active, locked: true } }),
  },
  {
    id: 'year', fit: true, icon: 'spark', title: 'Every single day', bg: C.ink, dark: true, mood: { root: 2, level: 2 }, q: () => ({ pick: -1, range: null }),
    art: (i, b, t, q) => A.spark(i, b, t, q),
    body(api, q) {
      const st = week(), show = (i) => { q.pick = i; q.range = null; q.say.textContent = dayName(i); q.tail.textContent = about(i); };
      q.show = (i) => { show(i); q.r.value = i; }; q.streak = () => { q.pick = -1; q.range = [st.from, st.from + 7]; q.say.textContent = `${fmt(st.n)} in a week`; q.tail.textContent = run; };
      const about = (i) => { const n = S.daily[i]; return n ? `${s_(n, 'message')}${S.dayKind[i] ? `, mostly ${DOING[S.dayKind[i]]}` : ''}.` : 'Nothing. You had a day off.'; }, run = `Your busiest week, ${dayName(st.from)} to ${dayName(st.from + 6)}: ${s_(st.n, 'message')}.`;
      q.say = one([YEAR ? 'Every day of it' : 'Every day', `${fmt(st.n)} in a week`, ...EVERY.map(dayName)], YEAR ? 'Every day of it' : 'Every day'); q.tail = room(tail('Long strips are busy days. Drag around the spark to read them.'), [run, ...EVERY.map(about)]);
      q.r = slider('Pick a day', DAYS - 1, 0, show, (i) => `${dayName(i)}, ${s_(S.daily[i], 'message')}`);
      return [q.say, q.tail, h('div', { class: 'act row' }, q.r)];
    },
    act: { icon: 'flame', label: 'My busiest week', run(api, q) { q.streak(); api.did(); } },
    drag(q, b, x, y) { const a = (Math.atan2(y - b.cy, x - b.cx) + PI / 2 + TAU) % TAU; q.show(Math.min(DAYS - 1, ((a / TAU) * ROUND) | 0)); },
    card: () => ({ lead: 'My busiest week', big: s_(week().n, 'message'), tail: `from ${dayName(week().from)}`, q: { pick: -1, range: [week().from, week().from + 7] } }),
  },
  {
    id: 'words', icon: 'book', touch: 'pick', title: 'Words you wrote', bg: MINE.bold(1), mood: { root: -3, level: 1 }, when: () => S.words > 500,
    q() { const n = 13, cs = [C.ivory, C.ink, C.clay, C.oat, C.pine, C.kraft, C.fig, C.cactus].map((c) => (c === MINE.bold(1) ? C.navy : c)); return { spines: Array.from({ length: n }, (_, i) => ({ w: 0.6 + noise(i * 7 + 2) * 1.2, h: 0.62 + noise(i * 5 + 1) * 0.36, c: cs[(i * 3) % 8] })) }; },
    act: { icon: 'book', label: 'Pull one out', ask: ['You wrote', 'a whole shelf', 'Pull out a book to see how much.'], run: (api, q) => q.pull(api, (Math.random() * 11 + 1) | 0) },
    drag(q, b, x, y, api) { if (!q.held) { q.held = true; q.pull(api, this.book(q, b, x)); } }, drop: (q) => (q.held = false),
    art: A.books, book(q, b, x) { const n = q.spines.length, all = q.spines.reduce((t, z) => t + z.w, 0), w = Math.min(b.w, b.h * 1.5), u = (w - b.h * q.spines[n - 1].h * 0.11 - 5 * (n - 1)) / all; let p = b.cx - w / 2; for (let i = 0; i < n; i++) { p += q.spines[i].w * u + 5; if (x < p) return x > b.cx - w / 2 - 6 ? i : -1; } return -1; },
    body(api, q) { q.pull = (api, i) => { if (i < 0 || i === q.out) return; q.out = i; Sound.count(i / 13); api.run(420, (k) => (q.lift = k)).then(api.did); }; const k = likeBooks(S.words); return [lead('You wrote'), one(`${fmt(S.words)} words`, `${fmt(S.words)} words`), tail(k.c ? `That is as long as ${k.c === 1 ? '' : `${COUNT[k.c] || fmt(k.c)} copies of `}${k.t}. Your longest message alone had ${fmt(S.longest)}.` : `Your longest message had ${fmt(S.longest)} of them.`), S.work.words > S.words && small(`The answers came to ${fmt(S.work.words)} words. ${COUNTED}`)]; },
    card: () => { const k = likeBooks(S.words); return { lead: 'I wrote', big: `${fmt(S.words)} words`, tail: k.c ? `as long as ${k.c === 1 ? '' : `${COUNT[k.c] || fmt(k.c)} copies of `}${k.t}` : 'to my agents' }; },
  },
  quirkChapter(0),
  {
    id: 'typos', icon: 'shuffle', touch: 'push', title: 'Words you scrambled', bg: MINE.bold(2), mood: { root: -3, level: 2 }, when: () => S.typos.total >= 15, q: () => ({ p: 0, on: 0 }), art: (i, b, t, q) => A.knot(i, b, t, q.p),
    body(api, q) {
      const words = S.typos.top.map((x) => x[0]).filter((w) => w.length > 3).slice(0, 5);
      q.word = one([...words, ...words.map(scramble)]); q.word.classList.add('word'); q.tail = room(tail('You type fast. Sometimes the letters arrive in the wrong order.'), [`You scrambled ${s_(S.typos.total, 'common word')}. It knew what you meant every time you kept going.`]);
      const write = (w, good) => { const bad = scramble(w); q.word.setAttribute('aria-label', good ? w : bad); if (q.word.dataset.w !== w) { q.word.dataset.w = w; q.word.replaceChildren(...[...bad].map((c) => h('span', { 'aria-hidden': 'true' }, c))); } const ls = [...q.word.children], k = [...w].findIndex((c, i) => c !== bad[i]); ls.forEach((l) => (l.style.transform = '')); if (good && k >= 0) { const d = ls[k + 1].offsetLeft - ls[k].offsetLeft; ls[k].style.transform = `translateX(${ls[k + 1].offsetWidth}px)`; ls[k + 1].style.transform = `translateX(${-d}px)`; } };
      const fix = (i) => { const p0 = q.p; q.on = i; write(words[i], true); q.tail.textContent = `You scrambled ${s_(S.typos.total, 'common word')}. It knew what you meant every time you kept going.`; api.run(900, (k) => (q.p = lerp(p0, Math.max(p0, 0.55), k))); api.did(); };
      q.fix = () => fix(q.on); write(words[0], false);
      // A new word arrives scrambled, and a moment later your agent reads it.
      return [lead('You wrote'), q.word, q.tail, h('div', { class: 'act' }, choices('Words you scrambled', words.map(scramble), 0, (i) => { write(words[i], false); q.on = i; api.run(still ? 1 : 260, () => {}).then((d) => d && fix(i)); }))];
    },
    act: { icon: 'eye', label: 'Unscramble it', run: (api, q) => q.fix() },
    card: () => ({ lead: 'I scrambled', big: `${fmt(S.typos.total)} words`, tail: `like “${scramble(S.typos.top[0][0])}”, and was understood anyway`, q: { p: 0.55 } }),
  },
  {
    id: 'talk', icon: 'quote', title: 'Things you said a lot', bg: C.kraft, mood: { root: 5, level: 2 }, when: () => S.phrases.length > 1, q: () => ({ on: 0, count: S.phrases[0][1], each: Math.max(1, Math.ceil(S.phrases[0][1] / 330)) }), art: A.tally,
    body(api, q) {
      const nice = { please: 'Very polite.', 'thank you': 'It can’t drink tea, but it noticed.', sorry: 'It never held it against you.', 'make sure': 'It made sure. Mostly.', properly: 'You have standards.', better: 'Good was never enough.', 'not working': 'And then, eventually, it was.', 'try again': 'And it did.', why: 'A fair question, every time.', wait: 'It was already halfway through.', 'are you sure': 'It was. Then it checked.', okay: 'The quiet sign of a good day.', perfect: 'The best word in the whole list.', quickly: 'As fast as it could.', actually: 'You changed your mind. That is allowed.', 'one more thing': 'There was always one more thing.', haha: 'At least one of you was having fun.', hello: 'Manners first.' };
      q.say = one(S.phrases.map((x) => `“${x[0]}”`), ''); q.tail = room(tail(''), S.phrases.map(([w, n]) => `${s_(n, 'time')}. ${nice[w] || ''} Each mark is 10.`));
      const set = (i) => { const [w, n] = S.phrases[i]; q.on = i; q.count = n; q.each = Math.max(1, Math.ceil(n / 330)); q.say.textContent = `“${w}”`; q.tail.replaceChildren(b_(s_(n, 'time')), `. ${nice[w] || ''}${q.each > 1 ? ` Each mark is ${q.each}.` : ''}`); };
      set(0); return [lead('You said'), q.say, q.tail, h('div', { class: 'act' }, q.pick = choices('Pick something you said', S.phrases.map((x) => x[0]), 0, set))];
    },
    act: { icon: 'quote', label: 'Say another', run: (api, q) => another(q.pick) },
    card: (q) => ({ lead: `I said “${S.phrases[q?.on || 0][0]}”`, big: s_(S.phrases[q?.on || 0][1], 'time'), tail: 'and meant it' }),
  },
  {
    id: 'curious', icon: 'chat', title: 'Curious or commanding', bg: MINE.pale(0), mood: { root: 5, level: 1 }, when: () => S.prompts >= 100 && S.questions > 0,
    q: () => ({ p: 0, a: S.questions, b: S.prompts - S.questions, ca: C.sky, cb: C.clay, la: 'questions', lb: 'instructions' }), art: A.piles, over: pileLabels,
    body: () => { const k = S.questions / S.prompts; return [lead(k >= 0.35 ? 'You are curious' : k >= 0.2 ? 'Half curious, half in charge' : 'You are in command'), one(pct(k) + ' questions', pct(k) + ' questions'), tail(`${s_(S.questions, 'question')} and ${s_(S.prompts - S.questions, 'instruction')}. ${k >= 0.35 ? 'You ask why before you ask for things.' : 'You know what you want, and you say it.'}`)]; },
    act: { icon: 'chat', label: 'Drop them in', axis: 'y', len: 1800, ask: ['Curious or commanding?', 'Fill the piles', 'Drag up to drop in your questions and your instructions.'], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: 'My messages were', big: pct(S.questions / S.prompts) + ' questions', tail: 'and the rest instructions', q: { p: 1 } }),
  },
  {
    id: 'echo', icon: 'chat', title: 'Word for word', bg: C.ivory, mood: { root: 0, level: 2 }, when: () => S.wordsBoth && S.wordsBoth.you >= 200 && S.wordsBoth.them > S.wordsBoth.you, q: () => ({ p: 0, r: Math.min(25, S.wordsBoth.them / S.wordsBoth.you) }), art: A.seesaw,
    over: (ctx, b, q, fg) => { const g = saw(b, q), [x0, y0] = g.at(-0.66 * g.L, -g.T * 2.2), [x1, y1] = g.at(0.58 * g.L, -g.T * 2.2); label(ctx, 'you', x0, y0 + 14 * b.k, 13 * b.k, fg); label(ctx, 'your agents', x1, y1 + 14 * b.k, 13 * b.k, fg); },
    body: () => { const r = S.wordsBoth.them / S.wordsBoth.you; return [lead('For every word you wrote'), one(`they wrote ${fmt(r)}`, `they wrote ${fmt(r)}`), tail(`${s_(S.wordsBoth.you, 'word')} from you, ${s_(S.wordsBoth.them, 'word')} back. Short questions, long answers. ${COUNTED}`)]; },
    act: { icon: 'chat', label: 'Let them answer', axis: 'y', len: 2000, ask: ['A few words in', 'Let them answer', 'Drag down and watch their words tip the scale.'], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: 'For every word I wrote', big: `they wrote ${fmt(S.wordsBoth.them / S.wordsBoth.you)}`, tail: 'short questions, long answers', q: { p: 1 } }),
  },
  {
    id: 'longest', icon: 'write', title: 'Your longest message', bg: MINE.pale(1), mood: { root: 5, level: 1 }, when: () => S.longest >= 60, q: () => ({ p: 0, n: S.longest }), art: A.long,
    body: () => { const pages = S.longest / 250; return [lead('Your longest message was'), one(s_(S.longest, 'word'), s_(S.longest, 'word')), tail(pages >= 1 ? `About ${pages >= 1.5 ? fmt(pages) + ' pages' : 'a page'} of a book, in one go. Someone had a lot to explain.` : 'A proper paragraph, in one go. Someone had something to explain.')]; },
    act: { icon: 'write', label: 'Wind it up', axis: 'y', len: 2000, ask: ['One message', 'How long was it?', 'Drag down to wind out your longest message, word by word.'], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: 'My longest message', big: s_(S.longest, 'word'), tail: 'in one go', q: { p: 1 } }),
  },
  {
    id: 'pictures', icon: 'camera', title: 'Show, don’t tell', bg: C.oat, mood: { root: 2, level: 2 }, when: () => S.images >= 20, q: () => ({ p: 0, n: Math.min(STRIPS >> 1, S.images) }), art: A.photos,
    body: () => [lead('Instead of explaining, you showed'), one(s_(S.images, 'picture'), s_(S.images, 'picture')), tail(`Screenshots and pictures you sent your agents. A picture of what is wrong often beats three paragraphs about it.`)],
    act: { icon: 'camera', label: 'Drop them in', axis: 'y', len: 1800, ask: ['Show, don’t tell', 'Your pictures', 'Drag down to drop them on the table.'], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: 'I showed my agents', big: s_(S.images, 'picture'), tail: 'instead of explaining', q: { p: 1 } }),
  },
  {
    id: 'oops', icon: 'fix', title: 'Things went wrong', bg: C.ivory, mood: { root: -3, level: 1 }, when: () => S.oops && S.oops.broke + S.oops.again + S.work.right >= 10, q: () => ({ p: 0 }), art: A.strike,
    body: () => {
      const o = S.oops, n = o.broke + o.again, said = [[o.broke, '“not working”'], [o.again, '“try again”']].filter((x) => x[0]).map(([k, w]) => `${w} ${s_(k, 'time')}`), bits = [said.length && `You said ${list(said)}.`, S.work.right > 2 && `Your agents said “you’re absolutely right” ${s_(S.work.right, 'time')}.`, o.sorry > 2 && `You said sorry ${s_(o.sorry, 'time')}, which is kind.`].filter(Boolean);
      return [lead('Things went wrong'), one(n ? s_(n, 'time') : s_(S.work.right, 'time'), n ? s_(n, 'time') : s_(S.work.right, 'time')), tail(`${bits.join(' ')} Nobody gets it right the first time.`)];
    },
    act: { icon: 'fix', label: 'Cross them out', axis: 'x', len: 1800, ask: ['Nobody gets it right first time', 'Cross it out', 'Drag across to strike out the mistakes.'], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: 'Things went wrong', big: s_(S.oops.broke + S.oops.again || S.work.right, 'time'), tail: S.work.right > 2 ? `and my agents said “you’re absolutely right” ${s_(S.work.right, 'time')}` : 'and we fixed them', q: { p: 1 } }),
  },
  {
    id: 'weather', icon: 'sunrise', title: 'Your weather', bg: C.ivory, mood: { root: 2, level: 1 }, when: () => Object.values(S.weather || {}).reduce((a, b) => a + b, 0) >= 30,
    q: () => ({ p: 0, on: null, parts: share(WX.map((w) => ({ k: w.k, v: S.weather[w.k], c: w.c })).filter((x) => x.v), STRIPS) }), art: A.weather,
    body(api, q) {
      const all = WX.filter((w) => S.weather[w.k]), head = sky();
      // Please and "not working" have their own chapters, so the first line here is about sun and fog.
      const about = (w) => `${w.name}: ${s_(S.weather[w.k], 'time')} you said ${w.says}.`, first = S.weather.sunny ? `${s_(S.weather.sunny, 'time')} you said “perfect” or laughed${S.weather.foggy ? `, and ${s_(S.weather.foggy, 'time')} you weren't so sure` : ''}. Tap a weather to read it.` : about(all[0]);
      q.say = one(head, head); q.tail = room(tail(first), [first, ...all.map(about)]);
      const pick = (i) => { const w = all[i]; q.on = w.k; q.tail.textContent = about(w); Sound.count(S.weather[w.k] / Math.max(...all.map((x) => S.weather[x.k]))); };
      return [lead('Your weather this year'), q.say, q.tail, h('div', { class: 'act' }, choices('Weather', all.map((w) => w.name), -1, pick))];
    },
    act: { icon: 'sunrise', label: 'Let it in', axis: 'y', len: 2000, ask: ['How did it feel?', 'Your weather', 'Drag up to let the sky in. It comes from a few phrases only, never your words.'], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: 'My weather this year', big: sky(), tail: S.weather.sunny ? `${s_(S.weather.sunny, 'time')} “perfect” or a laugh` : 'from a few phrases only', q: { p: 1 } }),
  },
  {
    id: 'clock', fit: true, icon: 'clock', title: 'Your hour', bg: C.heather, mood: { root: 5, level: 1 }, q: () => ({ hour: S.clock.indexOf(Math.max(...S.clock)), dark: false }), art: A.clock,
    over: (ctx, b, q, fg) => b.r > 100 && [0, 6, 12, 18].forEach((x) => { const a = -PI / 2 + (x / 24) * TAU + TAU / 48; label(ctx, hourName(x), b.cx + Math.cos(a) * b.r * 0.145, b.cy + Math.sin(a) * b.r * 0.145, Math.max(9, b.r * 0.055), fg); }),
    body(api, q) {
      const best = S.clock.indexOf(Math.max(...S.clock)); if (todo('clock')) q.hour = 0;
      q.lead = lead('Find your busiest hour'); q.say = one(S.clock.map((_, x) => hourName(x)), hourName(best)); const about = (x) => (S.clock[x] ? `${s_(S.clock[x], 'message')} between ${hourName(x)} and ${hourName(x + 1)}.${x === best ? ' More than any other hour.' : ''}` : 'Not one message. You were probably asleep.'); q.tail = room(tail(''), S.clock.map((_, x) => about(x)));
      const set = (x) => { q.hour = x; const [c, d] = SKY(x); q.dark = !!d; api.bg(c, !!d, true); q.lead.textContent = x === best ? 'Your hour is' : todo('clock') ? 'Find your busiest hour' : 'At'; q.say.textContent = hourName(x); q.tail.textContent = about(x); if (x === best && q.ready) api.did(); };
      q.best = best; q.set = (x) => { if (x !== q.last) { q.last = x; set(x); q.r.value = x; if (q.ready) Sound.count(S.clock[x] / S.clock[best]); } }; q.r = slider('Pick an hour', 23, best, set, (x) => `${hourName(x)}, ${s_(S.clock[x], 'message')}`);
      return [q.lead, q.say, q.tail, h('div', { class: 'act' }, q.r, small('Drag through the day, or around the clock.'))];
    },
    begin: (api, q) => { q.set(q.hour); q.ready = true; },
    act: { icon: 'clock', label: 'Play my day', run: (api, q) => api.run(3000, (k) => q.set(Math.min(q.best - 1, (k * q.best) | 0) < 0 ? 0 : Math.min(q.best, (k * (q.best + 0.999)) | 0))).then((d) => { if (d) { q.set(q.best); api.did(); } }) },
    drag(q, b, x, y) { q.set((((Math.atan2(y - b.cy, x - b.cx) + PI / 2 + TAU) % TAU) / TAU * 24) | 0); },
    card: () => ({ lead: 'My hour is', big: hourName(S.clock.indexOf(Math.max(...S.clock))), tail: 'when I talk to my agents the most' }),
  },
  {
    id: 'squares', icon: 'grid', title: 'Your year in squares', bg: C.ivory, mood: { root: 2, level: 2 }, when: () => DAYS >= 56 && S.active > 10, q: () => ({ p: 0, pick: -1 }), art: A.squares,
    over(ctx, b, q, fg) {
      const g = sheet(b), z = Math.max(10, 11.5 * b.k), s = g.cell * 0.72; let was = -1;
      for (let i = 0; i < ROUND; i++) { const m = dateOf(i).getMonth(); if (m === was) continue; was = m; const wk = ((i + g.skip) / 7) | 0, r = (wk / g.per) | 0, c = wk % g.per; if (c < g.per - 1) label(ctx, MONTH[m].slice(0, 3), g.x0 + c * g.cell + g.cell * 0.08, g.y0 + r * g.band - z * 0.95, z, fg, 'left'); }
      for (let r = 0; r < g.n; r++) ['M', '', 'W', '', 'F', '', 'S'].forEach((d, i) => d && label(ctx, d, g.x0 - g.left * 0.55, g.y0 + r * g.band + (i + 0.5) * g.cell, z, fg));
      label(ctx, 'More', g.right, g.foot + s / 2, z, fg, 'right'); const end = g.right - ctx.measureText('More').width - 8 * b.k - s * 1.2 * 5; LEVELS.forEach((c, i) => { ctx.fillStyle = rgb(c); ctx.beginPath(); ctx.roundRect(end + i * s * 1.2, g.foot, s, s, s * 0.16); ctx.fill(); }); label(ctx, 'Less', end - 7 * b.k, g.foot + s / 2, z, fg, 'right');
      if (q.pick >= 0) { const [x, y] = g.at(q.pick), w = g.cell * 0.98; ctx.strokeStyle = rgb(C.clay); ctx.lineWidth = Math.max(2.5, g.cell * 0.13); ctx.beginPath(); ctx.roundRect(x - w / 2, y - w / 2, w, w, w * 0.2); ctx.stroke(); }
    },
    body(api, q) {
      const about = (i) => (S.daily[i] ? `${s_(S.daily[i], 'message')}${S.dayKind[i] ? `, mostly ${DOING[S.dayKind[i]]}` : ''}.` : 'An empty square. You had a day off.'), w = WEEK.best, l = WEEK.least, end = `${fmt(w.n)} messages, ${pct(w.n / S.prompts)} of the year. ${l.name}s got ${fmt(l.n)}. The darkest square is ${dayName(S.best.day)}.`;
      q.lead = lead('Your strongest day is'); q.say = one([`${w.name}`, ...EVERY.map(dayName)], w.name); q.tail = room(tail(end), [end, ...EVERY.map(about)]);
      q.show = (i) => { if (act()) return; q.pick = i; q.r.value = i; q.lead.textContent = `${WEEK.names[(dateOf(i).getDay() + 6) % 7]}`; q.say.textContent = dayName(i); q.tail.textContent = about(i); };
      q.r = slider('Pick a day', DAYS - 1, 0, (i) => q.show(i), (i) => `${dayName(i)}, ${s_(S.daily[i], 'message')}`); return [q.lead, q.say, q.tail, h('div', { class: 'act' }, q.r)];
    },
    act: { icon: 'write', label: 'Colour it in', axis: 'any', len: 2600, ask: ['Every day, on one sheet', 'Colour it in', 'Drag across the squares to fill in your year.'], step: (api, q, k) => (q.p = k) },
    drag(q, b, x, y) { q.show(sheet(b).find(x, y)); },
    card: () => ({ lead: 'My year in squares', big: `${WEEK.best.name}s`, tail: `are when I talk to my agents the most`, q: { p: 1 } }),
  },
  {
    id: 'rest', icon: 'calendar', title: 'Streak and rest', bg: C.oat, mood: { root: 0, level: 1 }, when: () => DAYS >= 56 && S.streak.days >= 3 && S.rest.days >= 7,
    q: () => ({ k: 0, show: 'streak', s: [S.streak.from, S.streak.days], r: [S.rest.from, S.rest.days], rows: ROWS }), art: A.chain,
    body(api, q) {
      const says = [['Your longest streak', s_(S.streak.days, 'day'), `${span(S.streak.from, S.streak.days)}, every single day.`], ['Your longest break', s_(S.rest.days, 'day'), `${span(S.rest.from, S.rest.days)}. Rest counts too, and you came back.`]];
      q.lead = lead(says[0][0]); q.say = one(says.map((x) => x[1]), says[0][1]); q.tail = room(tail(says[0][2]), says.map((x) => x[2]));
      const pick = (i) => { q.show = i ? 'rest' : 'streak'; q.k = 1; [q.lead.textContent, q.say.textContent, q.tail.textContent] = says[i]; Sound.turn(); };
      return [q.lead, q.say, q.tail, h('div', { class: 'act' }, choices('Show', ['Streak', 'Break'], 0, pick))];
    },
    act: { icon: 'calendar', label: 'Light it up', axis: 'x', len: 2000, ask: ['Your longest streak', 'Pull the chain', 'Drag along the year to light it up, day by day.'], step: (api, q, k) => (q.k = k) },
    card: () => ({ lead: 'My longest streak', big: s_(S.streak.days, 'day'), tail: `and a ${S.rest.days} day break. Rest counts too.`, q: { k: 1 } }),
  },
  {
    id: 'kinds', icon: 'build', title: 'What you worked on', bg: MINE.pale(0), mood: { root: 0, level: 2 }, when: () => Object.keys(S.kinds).length > 1,
    q() { const a = Object.entries(S.kinds).sort((x, y) => y[1] - x[1]).map(([k, v]) => ({ k, v, c: KIND_C[k] })); return { cols: share(a, STRIPS), on: 0 }; }, art: A.stacks,
    over: (ctx, b, q, fg) => q.cols.forEach((c, i) => { const w = b.w / q.cols.length; label(ctx, c.k === 'explore' ? 'find' : c.k, b.x + w * (i + 0.5), b.y + b.h - 10 * b.k, Math.min(15 * b.k, w * 0.27), fg); }),
    body(api, q) {
      const t = q.cols.reduce((a, c) => a + c.v, 0); q.say = one(q.cols.map((c) => DOING[c.k]), '');
      const line = { design: 'Colours, spacing, and one more try.', fix: 'Somebody has to.', build: 'Things exist now that didn’t before.', write: 'Finding the words.', explore: 'Questions first.', ship: 'Out of the door.', plan: 'Thinking before doing.' }, about = (c) => `${pct(c.v / t)} of the time. ${line[c.k]}`; q.tail = room(tail(''), q.cols.map(about));
      const set = (i) => { const c = q.cols[i]; q.on = i; if (q.lead) q.lead.textContent = i ? 'Some of the time, you were' : 'Mostly, you were'; q.say.textContent = DOING[c.k]; q.tail.textContent = about(c); }; q.set = set; set(0);
      return [q.lead = lead('Mostly, you were'), q.say, q.tail, h('div', { class: 'act' }, q.pick = choices('Kinds of work', q.cols.map((c) => [icon(c.k), DOING[c.k]]), 0, set))];
    },
    act: { icon: 'build', label: 'Show another', run: (api, q) => another(q.pick) },
    drag(q, b, x) { const i = clamp(((x - b.x) / b.w) * q.cols.length, 0, q.cols.length - 1) | 0; if (i !== q.on) q.pick.children[i].click(); },
    card: () => { const [k, v] = Object.entries(S.kinds).sort((x, y) => y[1] - x[1])[0], t = Object.values(S.kinds).reduce((a, x) => a + x); return { lead: 'Mostly, I was', big: DOING[k], tail: `${pct(v / t)} of the time` }; },
  },
  quirkChapter(1),
  {
    id: 'crew', icon: 'people', title: 'Your crew', bg: C.oat, mood: { root: -5, level: 2 }, when: () => S.agents.length > 1,
    q() {
      const a = S.agents.slice(0, 7), place = { 2: [[0.34, 0.5, 0.33], [0.79, 0.6, 0.2]], 3: [[0.34, 0.42, 0.32], [0.78, 0.36, 0.2], [0.68, 0.8, 0.16]] }[a.length] || [[0.36, 0.44, 0.28], [0.77, 0.27, 0.17], [0.78, 0.7, 0.15], [0.13, 0.86, 0.11], [0.45, 0.88, 0.1], [0.1, 0.12, 0.1], [0.58, 0.08, 0.08]];
      return { on: 0, crew: share(a.map((x, i) => ({ name: x.name, v: Math.sqrt(x.prompts), x: place[i][0], y: place[i][1], r: place[i][2], c: [C.ink, C.fig, C.sky, C.olive, C.plum, C.navy, C.kraft][i] })), STRIPS) };
    },
    art: (i, b, t, q) => A.crew(i, b, t, crewAt(q, b)),
    over: (ctx, b, q, fg) => crewAt(q, b).crew.forEach((g) => drawLogo(ctx, g.name, b.x + g.x * b.w, b.y + g.y * b.h, g.r * Math.min(b.w, b.h * 1.15) * 0.36, fg) || label(ctx, g.name, b.x + g.x * b.w, b.y + g.y * b.h + g.r * Math.min(b.w, b.h * 1.15) + 11 * b.k, Math.max(11, b.r * 0.065), fg)),
    body(api, q) {
      const about = (a) => `${s_(a.prompts, 'message')}, ${pct(a.prompts / S.prompts)} of them all, on ${s_(a.days, 'day')} between ${dayName(a.first)} and ${dayName(a.last)}.`; q.say = one(S.agents.map((a) => a.name), ''); q.tail = room(tail(''), S.agents.map(about));
      const set = (i) => { const a = S.agents[i]; q.on = i; q.say.textContent = a.name; q.tail.textContent = about(a); }; set(0);
      return [lead(`You worked with ${COUNT[S.agents.length] || S.agents.length} agents`), q.say, q.tail, h('div', { class: 'act' }, q.pick = choices('Your agents', q.crew.map((x) => [logo(x.name), x.name]), 0, set))];
    },
    act: { icon: 'people', label: 'Meet another', run: (api, q) => another(q.pick) },
    card: () => ({ lead: 'My crew this year', big: S.agents[0].name, tail: `with ${list(S.agents.slice(1, 5).map((a) => a.name))}` }),
  },
  {
    id: 'models', icon: 'cards', title: 'Your top models', bg: C.ivory, mood: { root: -5, level: 3 }, when: () => S.models.length > 0, q: () => ({ c: C.coral }), art: A.burst, poster: dealt, solo: true,
    body(api, q) {
      const n = S.models.length, word = n === 1 ? 'Your model' : `Your top ${COUNT[n] || n}`; let at = n - 1;
      q.say = big(S.modelCount === 1 ? 'One model answered you' : `${S.modelCount > 8 ? S.modelCount : COUNT[S.modelCount][0].toUpperCase() + COUNT[S.modelCount].slice(1)} models answered you`); q.tail = room(tail(n === 1 ? 'Open the pack to meet it.' : `${word} ${n === 1 ? 'is' : 'are'} sealed inside.`), ['Your number 5. Tap the card to turn it over.', 'Your top model. It gave 100% of all the replies.']);
      const cards = S.models.map((m, i) => { const c = h('button', { type: 'button', class: 'card' }, h('span', { class: 'face' }, cover(i + 1, SKIN[i], m.name), h('span', { class: 'rank' }, `Number ${i + 1}`, logo(m.name)), h('strong', null, m.name)), h('span', { class: 'face rear' }, h('strong', null, m.name), ...[['Replies', fmt(m.replies)], ['Share of all replies', pct(m.share)], ['Days together', fmt(m.days)], ['First seen', dayName(m.first)], ['Busiest month', m.month ? MONTH[+m.month.slice(5) - 1] : '']].map(([k, v]) => h('span', { class: 'fact' }, h('span', null, k), h('b', null, v))))); c.style.setProperty('--c', rgb(SKIN[i][0])); c.style.setProperty('--n', String(m.name.length)); c.addEventListener('click', () => { c.classList.toggle('over'); Sound.count(0.4); }); return c; });
      const deck = h('div', { class: 'deck' }, cards); const pack = h('button', { type: 'button', class: 'pack', 'aria-label': 'Tear the pack open' }, h('span', { class: 'strip', 'aria-hidden': 'true' }), h('span', { class: 'sheet' }, cover(9, [C.clay, C.rust]), h('strong', null, word), h('span', null, S.label)));
      const place = () => cards.forEach((c, i) => { const d = at - i; c.classList.remove('over'); c.classList.toggle('done', d < 0); c.inert = d !== 0; c.style.zIndex = String(i + 1); c.style.setProperty('--d', String(Math.max(0, d))); });
      const name = () => { api.head(q.say, S.models[at].name); q.tail.textContent = at ? `Your number ${at + 1}. Tap the card to turn it over.` : `Your top model. It gave ${pct(S.models[0].share)} of all the replies.`; };
      const open = () => { if (deck.classList.contains('out')) return; Sound.tear(); pack.classList.add('torn'); deck.classList.add('out'); pack.inert = true; place(); name(); if (n === 1) api.did(); else api.next({ icon: 'cards', label: 'Next card' }); };
      q.deal = () => { if (!deck.classList.contains('out')) return open(); at--; place(); name(); if (at) Sound.count(0.7); else api.did(); }; q.top = () => { open(); at = 0; place(); name(); };
      pack.addEventListener('click', open); cards.forEach((c) => (c.inert = true)); place(); cards.forEach((c) => (c.inert = true));
      return [h('div', { class: 'table' }, deck, pack), q.say, q.tail, COUNTED && small(COUNTED)];
    },
    act: { icon: 'scissors', label: 'Tear it open', run: (api, q) => q.deal(), again: (api, q) => q.top() },
    card: () => ({ lead: 'My top model', big: S.models[0].name, tail: S.models.length > 1 ? `then ${list(S.models.slice(1, 4).map((m) => m.name))}` : 'all the way', q: { c: C.coral } }),
  },
  {
    id: 'hands', icon: 'terminal', title: 'What they did for you', bg: MINE.pale(1), mood: { root: 0, level: 2 }, when: () => S.tools.length > 1, q: () => ({ p: 0, rows: S.tools.slice(0, 5).map(([k, v]) => ({ k, n: v, v: v / S.tools[0][1] })) }), art: A.rows,
    over: (ctx, b, q, fg) => q.rows.forEach((r, i) => { const rh = b.h / q.rows.length, y = b.y + rh * (i + 0.38), z = Math.min(19 * b.k, rh * 0.28), n = DID[r.k]; if (n) drawIcon(ctx, n, b.x, y - z * 0.06, z * 1.25, fg); label(ctx, r.k, b.x + (n ? z * 1.62 : 0), y, z, fg, 'left'); label(ctx, fmt(r.n * q.p), b.x + b.w, y, z, fg, 'right'); }),
    body: () => { const w = S.work, x = [w.commits > 4 && `saved ${s_(w.commits, 'commit')}`, w.helpers > 4 && `called in ${s_(w.helpers, 'helper')}`, w.right > 2 && `told you that you were right ${s_(w.right, 'time')}`].filter(Boolean); return [lead('While you waited, they'), one(S.tools[0][0].toLowerCase(), S.tools[0][0].toLowerCase()), tail(`${s_(S.tools[0][1], 'time')}. ${S.langs.length ? `Mostly in ${list(S.langs.slice(0, 3).map((l) => l[0]))}.` : ''}${x.length ? ` They also ${list(x)}.` : ''}`), COUNTED && small(COUNTED), h('ul', { class: 'hidden' }, S.tools.map(([k, v]) => h('li', null, `${k}: ${fmt(v)}`)))]; },
    act: { icon: 'terminal', label: 'Start the work', axis: 'x', len: 1700, ask: ['While you waited, they', 'got to work', 'Drag across to see what they did.'], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: 'While I waited, they', big: S.tools[0][0].toLowerCase(), tail: s_(S.tools[0][1], 'time'), q: { p: 1 } }),
  },
  {
    id: 'book', icon: 'book', title: 'Your year as a book', bg: MINE.pale(0), mood: { root: 3, level: 1 }, when: () => !!S.persona?.when && !!top1(S.kinds) && quarters().length >= 2, q: () => ({ p: 0 }), art: A.book,
    over(ctx, b, q, fg) {
      const g = tome(b, q), k = Math.cos(clamp(q.p) * PI), [title, by] = [bookTitle(), `by ${S.name || 'me'} and my agents`];
      ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (k > 0.35) { // The jacket, readable until the cover is half open.
        ctx.globalAlpha = (k - 0.35) / 0.65; ctx.fillStyle = rgb(C.white); const cx = g.x + (g.w * k) / 2, words = title.split(' '), lines = [], max = g.w * k * 0.8; let size = g.w * 0.13;
        do { lines.length = 0; ctx.font = `600 ${size}px "Wrapped Serif",Georgia,serif`; let line = ''; for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > max && line) { lines.push(line); line = w; } else line = t; } lines.push(line); size *= 0.92; } while (lines.length > 4 && size > 10);
        lines.forEach((l, n) => ctx.fillText(l, cx, g.y + g.h * 0.3 + n * size * 1.18));
        ctx.font = `500 ${g.w * 0.05}px "Wrapped Sans",system-ui,sans-serif`; ctx.fillText(by, cx, g.y + g.h * 0.86);
      } else if (k < -0.2) { // Once the cover has turned: the inside cover on the left, the contents on the right.
        ctx.globalAlpha = Math.min(1, (-k - 0.2) / 0.5); ctx.fillStyle = rgb(C.ink); const L = g.x - g.w * 0.5, ser = (z) => `600 ${z}px "Wrapped Serif",Georgia,serif`, sans = (z) => `500 ${z}px "Wrapped Sans",system-ui,sans-serif`;
        ctx.font = sans(g.w * 0.04); ctx.globalAlpha *= 0.7; ctx.fillText('This book belongs to', L, g.y + g.h * 0.42); ctx.globalAlpha /= 0.7;
        ctx.font = ser(g.w * 0.085); ctx.fillText(S.name || 'me', L, g.y + g.h * 0.5); ctx.font = sans(g.w * 0.038); ctx.fillText(S.label, L, g.y + g.h * 0.57);
        ctx.font = ser(g.w * 0.08); ctx.fillText('Contents', g.x + g.w / 2, g.y + g.h * 0.14);
        const x0 = g.x + g.w * 0.1, x1 = g.x + g.w * 0.9;
        quarters().forEach((c, n) => { const y = g.y + g.h * (0.3 + n * 0.15), num = c.n.toLocaleString('en'); ctx.textAlign = 'left'; ctx.font = ser(g.w * 0.06); const label = `${['I', 'II', 'III', 'IV'][n]}. ${c.title}`, lw = ctx.measureText(label).width; ctx.fillText(label, x0, y);
          ctx.textAlign = 'right'; ctx.font = sans(g.w * 0.045); const nw = ctx.measureText(num).width; ctx.fillText(num, x1, y);
          ctx.globalAlpha *= 0.45; ctx.textAlign = 'left'; ctx.font = sans(g.w * 0.04); for (let x = x0 + lw + g.w * 0.03; x < x1 - nw - g.w * 0.03; x += g.w * 0.028) ctx.fillText('.', x, y); ctx.globalAlpha /= 0.45;
          ctx.font = sans(g.w * 0.04); ctx.fillText(c.when, x0, y + g.w * 0.07); });
        ctx.textAlign = 'right'; ctx.font = sans(g.w * 0.032); ctx.globalAlpha *= 0.6; ctx.fillText('messages', x1, g.y + g.h * 0.23); ctx.globalAlpha /= 0.6; ctx.textAlign = 'center';
      }
      ctx.restore();
    },
    body: () => [lead('If your year were a book, it would be called'), one(bookTitle(), bookTitle()), tail(`${quarters().length} parts, one for each season you worked, each named for what stood out in it, and as long as the messages you sent. Open it to read them.`)],
    act: { icon: 'book', label: 'Open it', axis: 'x', len: 1600, ask: ['A book of your year', 'Judge it by its cover', 'Drag across to open the cover.'], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: 'My year as a book', big: bookTitle(), tail: `by ${S.name || 'me'} and my agents`, q: { p: 0 } }),
  },
  {
    id: 'receipt', icon: 'file', title: 'Your receipt', bg: C.kraft, mood: { root: 4, level: 1 }, when: () => S.bill && S.bill.usd >= 1, q: () => ({ p: 0, rows: receipt().length + 5 }), art: A.receipt,
    over(ctx, b, q, fg) {
      const g = till(b, q), L = receipt(), sz = g.lh * 0.62, pad = g.w * 0.08, x0 = g.x + pad, x1 = g.x + g.w - pad, shown = g.len / g.lh, mono = (wt, z) => `${wt} ${z}px ui-monospace,"SF Mono",Menlo,monospace`;
      ctx.save(); ctx.textBaseline = 'middle'; ctx.fillStyle = rgb(C.ink);
      L.forEach(([a, z, c], r) => { if (r + 1 > shown) return; const y = g.top + (r + 0.75) * g.lh, total = a === 'Total'; ctx.font = mono(total ? 700 : 500, total ? sz * 1.3 : sz);
        if (c) { ctx.textAlign = 'center'; ctx.fillText(a, b.cx, y); } else { ctx.textAlign = 'left'; ctx.fillText(a, x0, y); ctx.textAlign = 'right'; ctx.fillText(z, x1, y); } });
      // The barcode at the foot: one thin line for every day of the year, darker on busier days.
      const br = L.length + 0.5; if (shown >= br + 3) { const y = g.top + br * g.lh, hgt = g.lh * 2.2, bw = Math.max(0.8, ((x1 - x0) / DAYS) * 0.7);
        for (let d = 0; d < DAYS; d++) { const n = S.daily[d] || 0; ctx.globalAlpha = n ? 0.3 + 0.7 * Math.sqrt(Math.min(1, n / BUSY)) : 0.07; ctx.fillRect(x0 + (d / DAYS) * (x1 - x0), y, bw, hgt); }
        ctx.globalAlpha = 0.7; ctx.font = mono(500, sz * 0.8); ctx.textAlign = 'center'; ctx.fillText(`every day of ${S.label}`, b.cx, y + hgt + g.lh * 0.7); ctx.globalAlpha = 1; }
      // The slot the paper comes out of.
      ctx.fillStyle = rgb(C.ink); ctx.beginPath(); ctx.roundRect(g.x - g.w * 0.06, b.y, g.w * 1.12, g.slot, g.slot / 2); ctx.fill();
      ctx.restore();
    },
    body: () => [lead('At list prices, your year would have cost'), one(usd(S.bill.usd), usd(S.bill.usd)), tail(`${tok(S.bill.tokens)} tokens, ${Math.round((S.bill.cr / S.bill.tokens) * 100)}% of them context read back from the cache. Claude models only, at Anthropic’s published prices.${S.bill.other ? ' Other models are counted, not priced.' : ''} What you really paid depends on your plan.`)],
    act: { icon: 'file', label: 'Print it', axis: 'y', len: 1800, ask: ['Itemised', 'Your receipt', 'Drag down to print your year, line by line.'], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: 'My year at list prices', big: usd(S.bill.usd), tail: `${tok(S.bill.tokens)} tokens with my agents`, q: { p: 1 } }),
  },
  {
    id: 'langs', icon: 'write', title: 'Your languages', bg: C.oat, mood: { root: 2, level: 2 }, when: () => S.langs.length >= 2 && S.langs.reduce((n, l) => n + l[1], 0) >= 20,
    q: () => ({ p: 0, on: null, parts: (() => { let left = WARP; const t = S.langs.reduce((n, l) => n + l[1], 0); return S.langs.map(([name, v], i) => { const n = i === S.langs.length - 1 ? left : Math.max(14, Math.round((v / t) * WARP)); left -= n; return { name, n, c: [C.navy, C.clay, C.olive, C.fig][i] }; }); })() }), art: A.weave,
    over(ctx, b, q, fg) { const L = loom(b, q), t = S.langs.reduce((n, l) => n + l[1], 0);
      L.groups.forEach((g, n) => { const cx = g.x + g.w / 2, name = S.langs[n][0], z = Math.min(14 * b.k, (g.w * 1.6) / Math.max(4, name.length)); ctx.globalAlpha = q.on !== null && q.on !== n ? 0.35 : 1; label(ctx, name, cx, b.y + b.h * 0.05, z, fg); label(ctx, pct(S.langs[n][1] / t), cx, b.y + b.h * 0.05 + z * 1.35, z * 0.9, fg, 'center', 500); }); ctx.globalAlpha = 1; },
    body(api, q) {
      const t = S.langs.reduce((n, l) => n + l[1], 0), about = (i) => `${S.langs[i][0]}: ${pct(S.langs[i][1] / t)} of the files your agents edited.`, first = `Then ${list(S.langs.slice(1).map((l) => l[0]))}. Only the kind of file is counted, never its name. ${COUNTED}`;
      q.tail = room(tail(first), [first, ...S.langs.map((_, i) => about(i))]);
      const pick = (i) => { q.on = i; q.tail.textContent = about(i); Sound.count(S.langs[i][1] / S.langs[0][1]); };
      return [lead('Mostly, you wrote'), one(S.langs[0][0], S.langs[0][0]), q.tail, h('div', { class: 'act' }, choices('Languages', S.langs.map((l) => l[0]), -1, pick))];
    },
    act: { icon: 'write', label: 'Pull them tight', axis: 'x', len: 1800, ask: ['What did you write in?', 'Your languages', 'Drag across to pull the threads tight.'], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: 'Mostly, I wrote', big: S.langs[0][0], tail: `then ${list(S.langs.slice(1).map((l) => l[0]))}`, q: { p: 1 } }),
  },
  {
    id: 'helpers', icon: 'people', title: 'Your helpers', bg: MINE.pale(1), mood: { root: 2, level: 2 }, when: () => S.work.helpers >= 15, q: () => ({ p: 0, n: Math.min(STRIPS, S.work.helpers) }), art: A.swarm,
    over: (ctx, b, q, fg) => { ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(b.cx, b.cy, 7 * b.k, 0, TAU); ctx.fill(); label(ctx, 'you', b.cx, b.cy + 20 * b.k, 12 * b.k, fg); },
    body: () => [lead('You sent out'), one(s_(S.work.helpers, 'helper'), s_(S.work.helpers, 'helper')), tail(`Sub agents that went off to read, search and check, then came back with one answer.${S.helperBest.n > 1 ? ` The most in one day was ${fmt(S.helperBest.n)}, on ${dayName(S.helperBest.day)}.` : ''} ${COUNTED}`)],
    act: { icon: 'people', label: 'Send them out', axis: 'y', len: 1800, ask: ['Your helpers are waiting', 'Send them out', 'Drag up to send them off.'], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: 'I sent out', big: s_(S.work.helpers, 'helper'), tail: 'to look things up for me', q: { p: 1 } }),
  },
  {
    id: 'stop', icon: 'shut', title: 'The interrupter', bg: C.ivory, mood: { root: -3, level: 2 }, when: () => S.work.stopped >= 10 && S.work.replies > 0, q: () => ({ p: 0, cut: null }), art: A.typing,
    body: () => [lead('You stopped your agent'), one(s_(S.work.stopped, 'time'), s_(S.work.stopped, 'time')), tail(`About once every ${fmt(S.work.replies / S.work.stopped)} replies.${S.stopBest.n > 2 ? ` Your record was ${dayName(S.stopBest.day)}: ${S.stopBest.n} times in one day.` : ''} Stopping early is a skill. ${COUNTED}`)],
    act: { icon: 'shut', label: 'Stop it', len: 900, ask: ['It keeps on typing', 'Stop it', 'Press and drag anywhere, the way you hit Esc.'], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: 'I stopped my agent', big: s_(S.work.stopped, 'time'), tail: 'mid reply', q: { p: 1, cut: 90 } }),
  },
  {
    id: 'plan', icon: 'plan', title: 'Plan first', bg: C.oat, mood: { root: 2, level: 1 }, when: () => S.coverage.workDays > 5 && S.work.plans >= 3,
    q: () => ({ p: 0, a: S.work.plans * 20, b: S.prompts, ca: C.olive, cb: C.kraft, la: 'plans, ×20', lb: 'messages' }), art: A.piles, over: pileLabels,
    body: () => { const per = S.prompts / S.work.plans; return [lead(per < 60 ? 'You plan first' : 'You dive straight in'), one(s_(S.work.plans, 'plan'), s_(S.work.plans, 'plan')), tail(`About one plan for every ${fmt(per)} messages. ${per < 60 ? 'You read the plan before anything gets built.' : 'Plans are there when the job is big.'} ${COUNTED}`)]; },
    act: { icon: 'plan', label: 'Weigh it', axis: 'y', len: 1800, ask: ['Planner or diver?', 'Weigh it up', 'Drag up to stack your plans against your messages.'], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: 'I made', big: s_(S.work.plans, 'plan'), tail: 'before building', q: { p: 1 } }),
  },
  {
    id: 'juggler', icon: 'shuffle', title: 'Juggler', bg: MINE.pale(2), mood: { root: 7, level: 2 }, when: () => S.projects.count >= 3, q: () => ({ p: 0, n: Math.min(12, S.projects.count), shares: S.projects.shares || [] }), art: A.arch,
    over(ctx, b, q, fg) { const J = juggle(b, q, q.at ?? 4), big = J.balls[0]; ctx.lineWidth = 3 * b.k; ctx.strokeStyle = fg; ctx.lineCap = 'round'; for (const x of [J.hl, J.hr]) { ctx.beginPath(); ctx.arc(x, J.base + b.h * 0.03, b.w * 0.07, 0.15 * PI, 0.85 * PI); ctx.stroke(); }
      if (q.p > 0.3) label(ctx, pct(S.projects.share), big.x, big.y - big.r - 12 * b.k, 13 * b.k, fg); },
    body: () => [lead('You kept juggling'), one(s_(S.projects.count, 'project'), s_(S.projects.count, 'project')), tail(`Your biggest had ${pct(S.projects.share)} of your messages. Only the number is kept, never a name or a folder.`)],
    act: { icon: 'shuffle', label: 'Throw them up', axis: 'y', len: 1600, ask: ['How many at once?', 'Throw them up', 'Drag up to keep every project in the air.'], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: 'I juggled', big: s_(S.projects.count, 'project'), tail: 'this year', q: { p: 1 } }),
  },
  {
    id: 'cowrote', icon: 'file', title: 'What it co-wrote', bg: C.ivory, mood: { root: 0, level: 2 }, when: () => S.work.commits >= 10, q: () => ({ p: 0, n: S.work.commits }), art: A.branch,
    body: () => [lead('Your agents committed'), one(s_(S.work.commits, 'time'), s_(S.work.commits, 'time')), tail(`Every strip is a commit an agent made for you, on branches that split and came back. ${COUNTED}`)],
    act: { icon: 'file', label: 'Grow it', axis: 'y', len: 2000, ask: ['What did it write?', 'Grow the branch', 'Drag up to grow it, one commit at a time.'], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: 'My agents committed', big: s_(S.work.commits, 'time'), tail: 'this year', q: { p: 1 } }),
  },
  {
    id: 'peak', icon: 'trophy', title: 'Your biggest day', bg: MINE.bold(3), mood: { root: 2, level: 3 }, when: () => S.best.day >= 0, q: () => ({ p: 0, hours: S.best.hours }), art: A.skyline,
    over: (ctx, b, q, fg) => [0, 6, 12, 18].forEach((x) => label(ctx, hourName(x), b.x + (b.w / 24) * x, b.y + b.h - 9 * b.k, 12 * b.k, fg, 'left')),
    body: () => { const h2 = S.best.hours.indexOf(Math.max(...S.best.hours)), on = S.best.hours.filter(Boolean).length; return [lead('Your biggest day was'), one(dayName(S.best.day), dayName(S.best.day)), tail(`${s_(S.best.prompts, 'message')} across ${s_(on, 'different hour')}${S.best.prompts >= perDay * 2 ? `, ${fmt(S.best.prompts / perDay)} times a normal day` : ''}. The tallest tower is ${hourName(h2)}.`)]; },
    act: { icon: 'trophy', label: 'Build it up', axis: 'y', len: 2200, ask: ['Your biggest day was', 'a big one', 'Drag up to build it, hour by hour.'], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: 'My biggest day', big: dayName(S.best.day), tail: s_(S.best.prompts, 'message'), q: { p: 1 } }),
  },
  {
    id: 'travel', icon: 'again', title: 'Time machine', bg: C.ink, dark: true, mood: { root: -3, level: 3 }, when: () => S.months.filter((m) => m.prompts).length > 2, q: () => ({ jump: 0, month: null }), art: A.month,
    over: (ctx, b, q, fg) => { if (q.month) return; const z = Math.min(b.w * 0.26, b.h * 0.3); ctx.font = `600 ${z}px "Wrapped Serif",Georgia,serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = fg; ctx.fillText(q.year || '', b.cx, b.cy); },
    body(api, q) {
      const stops = [...(S.before || []).map((y) => ({ t: String(y.year), n: y.prompts, d: y.days, kind: y.kind, who: y.agent })), ...S.months.filter((m) => m.prompts).map((m) => ({ t: MONTH[+m.key.slice(5) - 1], n: m.prompts, d: m.days, kind: m.kind, who: m.model || m.agent, best: m.best, month: monthOf(m.key) }))], about = (m) => `${s_(m.n, 'message')} on ${s_(m.d, 'day')}${m.kind ? `, mostly ${DOING[m.kind]}` : ''}${m.who ? ` with ${m.who}` : ''}.${m.best ? ` The busiest was ${dayName(m.best[0])}.` : ''}`;
      q.say = one(stops.map((m) => m.t), ''); q.tail = room(tail(''), stops.map(about));
      const set = (i) => { const m = stops[i], j = q.jump; Sound.turn(); api.run(700, (k) => (q.jump = j + k)); q.month = m.month; q.year = fmt(m.n); q.say.textContent = m.t; q.tail.textContent = about(m); };
      const start = (S.before || []).length; q.go = () => set(start);
      const m = stops[start]; q.say.textContent = m.t; return [lead('Step into the time machine'), q.say, q.tail, h('div', { class: 'act' }, q.pick = choices('Where to', stops.map((x) => x.t), start, set))];
    },
    act: { icon: 'again', label: 'Travel', run: (api, q) => another(q.pick) },
    begin: (api, q) => q.go(),
    card: () => { const m = [...S.months].sort((a, b) => b.prompts - a.prompts)[0]; return { lead: 'My busiest month', big: MONTH[+m.key.slice(5) - 1], tail: `${s_(m.prompts, 'message')} on ${s_(m.days, 'day')}`, q: { month: monthOf(m.key) } }; },
  },
  {
    id: 'seasons', icon: 'calendar', title: 'Seasons', bg: C.oat, mood: { root: 2, level: 2 }, when: () => YEAR && S.months.filter((m) => m.prompts).length >= 6,
    q() { const Q = [0, 1, 2, 3].map((i) => ({ k: i, v: S.months.filter((m) => ((+m.key.slice(5) - 1) / 3 | 0) === i).reduce((a, m) => a + m.prompts, 0), c: [C.sky, C.olive, C.kraft, C.fig][i] })); return { cols: share(Q, STRIPS), on: 0 }; }, art: A.stacks,
    over: (ctx, b, q, fg) => q.cols.forEach((c, i) => { const w = b.w / 4; label(ctx, ['Jan to Mar', 'Apr to Jun', 'Jul to Sep', 'Oct to Dec'][i], b.x + w * (i + 0.5), b.y + b.h - 10 * b.k, Math.min(14 * b.k, w * 0.2), fg); }),
    body(api, q) {
      const NAME = ['January to March', 'April to June', 'July to September', 'October to December'], t = q.cols.reduce((a, c) => a + c.v, 0) || 1, loud = q.cols.reduce((a, c) => (c.v > a.v ? c : a)), quiet = q.cols.reduce((a, c) => (c.v < a.v ? c : a));
      const about = (c) => `${s_(c.v, 'message')}, ${pct(c.v / t)} of your year.${c === loud ? ' Your loudest season.' : c === quiet ? ' Your quietest, and that is fine.' : ''}`;
      q.say = one(NAME, NAME[loud.k]); q.tail = room(tail(about(loud)), q.cols.map(about));
      const set = (i) => { const c = q.cols[i]; q.on = i; q.lead.textContent = c === loud ? 'Your loudest season was' : 'Then came'; q.say.textContent = NAME[i]; q.tail.textContent = about(c); }; q.set = set;
      setTimeout(() => set(loud.k)); return [q.lead = lead('Your loudest season was'), q.say, q.tail, h('div', { class: 'act' }, q.pick = choices('Seasons', ['Jan to Mar', 'Apr to Jun', 'Jul to Sep', 'Oct to Dec'], loud.k, set))];
    },
    act: { icon: 'calendar', label: 'Next season', run: (api, q) => another(q.pick) },
    drag(q, b, x) { const i = clamp(((x - b.x) / b.w) * 4, 0, 3) | 0; if (i !== q.on) q.pick.children[i].click(); },
    card: () => { const Q = [0, 1, 2, 3].map((i) => S.months.filter((m) => ((+m.key.slice(5) - 1) / 3 | 0) === i).reduce((a, m) => a + m.prompts, 0)), i = Q.indexOf(Math.max(...Q)); return { lead: 'My loudest season', big: ['January to March', 'April to June', 'July to September', 'October to December'][i], tail: `${fmt(Q[i])} messages` }; },
  },
  {
    id: 'workplay', icon: 'clock', title: 'Work and play', bg: MINE.pale(1), mood: { root: 2, level: 1 }, when: () => S.workplay && S.workplay.work + S.workplay.play >= 100,
    q: () => ({ p: 0, a: S.workplay.work, b: S.workplay.play, ca: C.navy, cb: C.fig, la: 'working hours', lb: 'evenings and weekends' }), art: A.piles, over: pileLabels,
    body: () => { const k = S.workplay.play / (S.workplay.work + S.workplay.play); return [lead(k > 0.5 ? 'Mostly after hours' : 'Mostly in working hours'), one(pct(k) + ' after hours', pct(k) + ' after hours'), tail(`${s_(S.workplay.work, 'message')} on weekdays from 9 to 6, and ${s_(S.workplay.play, 'message')} in the evenings and at weekends. ${k > 0.5 ? 'This is something you choose to do.' : 'It is part of your working day.'}`)]; },
    act: { icon: 'clock', label: 'Sort them', axis: 'y', len: 1800, ask: ['Work or play?', 'Sort your messages', 'Drag up to sort working hours from evenings and weekends.'], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: 'My messages were', big: pct(S.workplay.play / (S.workplay.work + S.workplay.play)) + ' after hours', tail: 'evenings and weekends', q: { p: 1 } }),
  },
  {
    id: 'yoy', icon: 'again', title: 'Year over year', bg: C.oat, mood: { root: 5, level: 2 }, when: () => YEAR && !!(S.before || []).at(-1) && (S.before || []).at(-1).prompts >= 20,
    q: () => ({ p: 0, a: S.prompts, b: (S.before || []).at(-1).prompts, ca: C.clay, cb: C.kraft, la: S.label, lb: String((S.before || []).at(-1).year) }), art: A.piles, over: pileLabels,
    body: () => { const L = (S.before || []).at(-1), head = growth(); return [lead(`${S.label} against ${L.year}`), one(head, head), tail(`${s_(S.prompts, 'message')} on ${s_(S.active, 'day')} this year, and ${s_(L.prompts, 'message')} on ${s_(L.days, 'day')} in ${L.year}.${L.agent ? ` Back then it was mostly ${L.agent}.` : ''}`)]; },
    act: { icon: 'again', label: 'Stack them', axis: 'y', len: 1800, ask: ['This year and last', 'Stack them up', 'Drag up to stack this year against last.'], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: `My ${S.label} against ${(S.before || []).at(-1).year}`, big: growth(), tail: `${fmt(S.prompts)} messages, ${fmt((S.before || []).at(-1).prompts)} the year before`, q: { p: 1 } }),
  },
  {
    id: 'then', icon: 'again', title: 'Then and now', bg: MINE.pale(2), mood: { root: 2, level: 2 }, when: () => !!TN && Math.abs(TN.f.words - TN.t.words) >= 3, q: () => ({ p: 0, a: TN.f.words, b: TN.t.words }), art: A.words,
    over(ctx, b, q, fg) { const T = twoMessages(b, q); label(ctx, `${TN.F}, ${s_(TN.f.words, 'word')}`, b.x, T.ya - T.lh * 0.9, 13 * b.k, fg, 'left'); if (q.p > 0.02) label(ctx, `${TN.T}, ${s_(TN.t.words, 'word')}`, b.x, T.yb - T.lh * 0.9, 13 * b.k, fg, 'left'); },
    body: () => {
      const less = TN.t.words < TN.f.words, moved = TN.f.hour !== null && TN.t.hour !== null && Math.abs(TN.f.hour - TN.t.hour) >= 3 ? ` You also moved from ${hourName(TN.f.hour)} to ${hourName(TN.t.hour)}.` : '', who = TN.f.agent && TN.t.agent && TN.f.agent !== TN.t.agent ? ` And from ${TN.f.agent} to ${TN.t.agent}.` : '';
      return [lead(`From ${TN.F} to ${TN.T}, your messages went from`), one(`${fmt(TN.f.words)} to ${fmt(TN.t.words)} words`, `${fmt(TN.f.words)} to ${fmt(TN.t.words)} words`), tail(`${less ? 'You learned to say more with less.' : 'You learned to give it more to go on.'}${moved}${who}`)];
    },
    act: { icon: 'again', label: 'Bring it to now', axis: 'x', len: 2200, ask: TN && [`In ${TN.F}, your messages were`, `${fmt(TN.f.words)} words`, `Drag across to bring it to ${TN.T}.`], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: 'My messages went from', big: `${fmt(TN.f.words)} to ${fmt(TN.t.words)} words`, tail: `${TN.F} to ${TN.T}`, q: { p: 1 } }),
  },
  {
    id: 'age', icon: 'person', title: 'Your coding age', bg: C.oat, mood: { root: 5, level: 1 }, when: () => S.prompts >= 100 && !!S.work, q: () => ({ p: 0, n: ageRings(), max: 10, guess: -1, done: false }), art: A.log,
    body(api, q) {
      q.say = big('How long have you been doing this?'); q.tail = tail('Count the rings: how you work with agents, from habits that come with time. Pick a guess first.');
      q.reveal = () => { if (q.done) return; q.done = true; const st = STAGE[ageStage()];
        api.run(2200, (k) => (q.p = k), 2200).then((done) => { if (!done) return; api.head(q.say, st[0]); q.pick.remove(); q.tail.textContent = `${q.guess === ageStage() ? 'You guessed it. ' : q.guess >= 0 ? `You said ${STAGE[q.guess][0].toLowerCase()}. ` : ''}${st[1]} ${habits()}`; api.did(); }); };
      q.pick = h('div', { class: 'act' }, choices('Your guess', STAGE.map((x) => x[0]), -1, (i) => (q.guess = i), true)); return [q.say, q.tail, q.pick];
    },
    act: { icon: 'person', label: 'Count the rings', run: (api, q) => q.reveal() },
    card: () => ({ lead: 'My coding age', big: STAGE[ageStage()][0], tail: `${s_(ageRings(), 'ring')} out of 10`, q: { p: 1, n: ageRings(), max: 10 } }),
  },
  {
    id: 'bond', icon: 'heart', title: 'You and your agents', bg: C.oat, mood: { root: 2, level: 2 }, q: () => ({ p: 0, close: S.bond.close }), art: A.rings,
    body: () => [lead('So what are you two, really?'), big(S.bond.name), tail(S.bond.line)],
    act: { icon: 'heart', label: 'Pull them apart', axis: 'any', len: 2400, ask: [null, 'Let’s find out', 'Pull the two rings apart until they stop.'], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: 'My agents and I are', big: S.bond.name.toLowerCase(), tail: 'according to the numbers', q: { p: 1 } }),
  },
  {
    id: 'you', fit: true, icon: 'person', touch: 'string', title: 'Who you are', bg: MINE.deep, dark: true, mood: { root: 5, level: 3 }, q: () => ({ p: 0, lines: engraving(S.persona.picture, S.persona.sky) }), art: A.engrave,
    body: () => { const best = S.clock.indexOf(Math.max(...S.clock)), t = Object.values(S.kinds).reduce((a, x) => a + x, 0) || 1; return [lead('All of that makes you'), big(S.persona.name), tail(`${S.persona.line}${S.persona.second ? ` You also have ${S.persona.second}.` : ''}`), small(`Because your hour is ${hourName(best)}, and ${pct((S.kinds[S.persona.kind] || 0) / t)} of your work was ${DOING[S.persona.kind]}.${S.questions / S.prompts > 0.2 ? ` You asked ${s_(S.questions, 'question')}.` : ''}`)]; },
    act: { icon: 'person', label: 'Show me', axis: 'any', len: 2600, ask: [null, 'who, exactly?', 'Brush across the paper to find out.'], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: 'I am', big: S.persona.name, tail: S.persona.line, q: { p: 1 } }),
  },
  {
    id: 'team', icon: 'people', title: 'Your team', bg: C.ink, dark: true, mood: { root: 5, level: 3 }, when: () => (S.team || []).length > 1,
    q: () => ({ p: 0, clocks: [S.clock, ...S.team.map((m) => m.clock)], colours: [C.clay, C.sky, C.olive, C.fig, C.kraft, C.heather, C.cactus, C.coral, C.ivory] }), art: A.team,
    body: () => {
      const all = [{ name: S.name || 'You', clock: S.clock, prompts: S.prompts }, ...S.team.map((m, i) => ({ name: m.name || `Friend ${i + 1}`, clock: m.clock, prompts: m.prompts }))], peak = (c) => c.indexOf(Math.max(...c));
      const sum = Array.from({ length: 24 }, (_, h) => all.reduce((n, m) => n + m.clock[h], 0)), early = [...all].sort((a, b) => ((peak(a.clock) + 19) % 24) - ((peak(b.clock) + 19) % 24)), total = all.reduce((n, m) => n + m.prompts, 0);
      return [lead(`A team of ${all.length}`), one(`Busiest at ${hourName(peak(sum))}`, `Busiest at ${hourName(peak(sum))}`), tail(`${early[0].name} starts the day and ${early.at(-1).name} closes it. Together you sent ${fmt(total)} messages. Each ring is one person's day, you in the middle.`)];
    },
    act: { icon: 'people', label: 'Bring everyone in', axis: 'y', len: 2000, ask: ['Everyone at once', 'Your team', 'Drag up to bring everyone in.'], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: `A team of ${S.team.length + 1}`, big: `${fmt(S.prompts + S.team.reduce((n, m) => n + m.prompts, 0))} messages`, tail: 'together this year', q: { p: 1 } }),
  },
  {
    id: 'duet', icon: 'heart', title: 'Duet', bg: C.ink, dark: true, mood: { root: 5, level: 2 }, when: () => !!S.duet, q: () => ({ p: 0, a: S.clock, b: S.duet.clock }), art: A.duet,
    over: (ctx, b, q, fg) => q.p < 0.5 && [[0.26, S.name || 'you'], [0.74, S.duet.name || 'them']].forEach(([x, n]) => label(ctx, n, b.x + b.w * x, b.y + b.h - 10 * b.k, 13 * b.k, fg)),
    body: () => {
      const D = S.duet, me = S.name || 'You', them = D.name || 'your friend', peak = (c) => c.indexOf(Math.max(...c)), tag = (x) => (x >= 22 || x < 5 ? 'night owl' : x < 10 ? 'early riser' : x < 17 ? 'daytime person' : 'evening person'), a = tag(peak(S.clock)), b = tag(peak(D.clock));
      const head = a === b ? `Two ${a}s` : `${a[0].toUpperCase() + a.slice(1)} and ${b}`, stops = S.work.stopped === D.stopped ? 'You both stop your agents just as often.' : S.work.stopped > D.stopped ? `You interrupt more: ${fmt(S.work.stopped)} stops to ${fmt(D.stopped)}.` : `${them} interrupts more: ${fmt(D.stopped)} stops to your ${fmt(S.work.stopped)}.`;
      return [lead(`${me} and ${them}`), one(head, head), tail(`Together you sent ${fmt(S.prompts + D.prompts)} messages over ${fmt(S.active + D.active)} days. ${stops}${D.persona ? ` ${S.persona.name} meets ${D.persona}.` : ''}`)];
    },
    act: { icon: 'heart', label: 'Bring them together', axis: 'x', len: 1800, ask: ['Two clocks of the day', 'Yours and theirs', 'Drag to bring them together.'], step: (api, q, k) => (q.p = k) },
    card: () => ({ lead: `${S.name || 'Me'} and ${S.duet.name || 'my friend'}`, big: `${fmt(S.prompts + S.duet.prompts)} messages`, tail: 'together this year', q: { p: 1 } }),
  },
  {
    id: 'capsule', icon: 'letter', title: 'Time capsule', bg: MINE.pale(0), mood: { root: 2, level: 0 }, when: () => !!S.capsule, q: () => ({ p: 0 }), art: A.envelope,
    over(ctx, b, q) { const e = post(b, q.p); ctx.globalAlpha *= 1 - clamp(q.p * 2); ctx.font = `600 ${e.w * 0.07}px "Wrapped Serif",Georgia,serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = rgb(C.ink); ctx.fillText(`Sealed in ${S.capsule.year}`, b.cx, e.y + e.h * 0.83); ctx.globalAlpha = 1; },
    body(api, q) {
      // Each guess gets a tick or a cross only when this year's numbers can answer it. Anything else is left unmarked.
      const late = (S.clock || []).slice(0, 5).reduce((n, x) => n + x, 0), mark = (g) => { const v = verdict(g); return v ? [h('span', { class: v.ok ? 'yes' : 'no', 'aria-label': v.ok ? 'Right' : 'Not quite' }, v.ok ? '✓ ' : '✗ '), `\u201c${g}\u201d`, h('span', { class: 'v' }, v.fact)] : [`\u201c${g}\u201d`]; };
      q.sheet = h('div', { class: 'mail' }, h('div', { class: 'from' }, h('p', null, `Your guesses from ${S.capsule.year}`)), h('div', { class: 'note' }, S.capsule.guesses.map((g) => h('p', null, ...mark(g)))),
        h('div', { class: 'truth' }, h('p', { class: 'from' }, `What really happened in ${S.label}`), h('ul', null, h('li', null, s_(S.prompts, 'message')), h('li', null, `${s_(S.active, 'day')} together`), h('li', null, `${s_(S.agents.length, 'agent')}, mostly ${S.agents[0]?.name || 'one'}`), h('li', null, `${s_(late, 'message')} between midnight and 5 am`))),
        h('p', { class: 'sign' }, `You, in ${S.capsule.year}`));
      return [lead('A year ago you wrote'), one('Your time capsule', 'Your time capsule'), tail(`This year: ${s_(S.prompts, 'message')} on ${s_(S.active, 'day')}, mostly with ${S.agents[0]?.name || 'your agents'}. Were you right? Drag up to open it.`), q.sheet];
    },
    ...LETTER,
    card: () => null,
  },
  {
    id: 'note', icon: 'letter', title: 'A note from Claude', bg: MINE.bold(0), mood: { root: 0, level: 0 }, when: () => S.note, q: () => ({ p: 0 }), art: A.envelope,
    over(ctx, b, q, fg) { const e = post(b, q.p); ctx.globalAlpha *= 1 - clamp(q.p * 2); ctx.font = `600 ${e.w * 0.07}px "Wrapped Serif",Georgia,serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = rgb(C.ink); ctx.fillText(S.name ? `For ${S.name}` : 'For you', b.cx, e.y + e.h * 0.83); ctx.globalAlpha = 1; },
    body(api, q) {
      const stamp = h('canvas', { class: 'stamp', width: 300, height: 240, 'aria-hidden': 'true' }), x = stamp.getContext('2d'); x.fillStyle = rgb(MINE.deep); x.fillRect(126, 10, 164, 200); x.fillStyle = rgb(C.white); for (let i = 0; i <= 10; i++) for (const e of [10, 210]) { x.beginPath(); x.arc(126 + i * 16.4, e, 5.6, 0, TAU); x.fill(); } for (let i = 0; i <= 12; i++) for (const e of [126, 290]) { x.beginPath(); x.arc(e, 10 + i * 16.67, 5.6, 0, TAU); x.fill(); }
      const sb = fill({ fit: true, art: (i, u) => A.spark(i, u, 0, { still: true }) }, { x: 142, y: 26, w: 132, h: 130, W: 300, H: 240 }, {}); paint(x, (i) => A.spark(i, sb, 0, { still: true }), 0); x.fillStyle = rgb(C.ivory); x.font = '600 26px "Wrapped Serif",Georgia,serif'; x.textAlign = 'center'; x.fillText(YEAR ? S.label : `${DAYS} days`, 208, 190);
      x.strokeStyle = x.fillStyle = 'rgba(20,20,19,.6)'; x.lineWidth = 3; for (const r of [56, 42]) { x.beginPath(); x.arc(92, 130, r, 0, TAU); x.stroke(); } for (let k = 0; k < 4; k++) { x.beginPath(); for (let i = 0; i <= 20; i++) x.lineTo(146 + i * 6, 106 + k * 15 + Math.sin(i * 0.75) * 4); x.stroke(); } drawLogo(x, 'Claude app', 92, 130, 44, 'rgba(20,20,19,.7)');
      q.sheet = h('div', { class: 'mail' }, h('div', { class: 'from' }, h('p', null, 'A note from Claude'), stamp), h('div', { class: 'note' }, S.note.replace(/"([^"\n]+)"/g, '“$1”').split(/\n\s*\n/).map((p) => h('p', null, p))), h('p', { class: 'sign' }, logo('Claude app'), 'Claude'));
      return [lead('One more thing'), one('You have mail', 'You have mail'), tail('Claude looked at your numbers and wrote to you. Drag up to open the envelope.'), q.sheet];
    },
    ...LETTER,
    card: () => null,
  },
  {
    id: 'next', icon: 'bulb', fit: true, touch: 'string', title: 'What to try next', bg: MINE.pale(2), mood: { root: 0, level: 1 }, q: () => ({ p: 1, on: 0, ink: C.ink, lines: engraving(TIP[S.next[0][2]] || 'sun'), seen: new Set([0]) }), art: A.engrave,
    body(api, q) {
      const n = S.next.length, titles = S.next.map((x) => x[0]); q.lead = lead(`Try this next, 1 of ${n}`); q.say = big([...titles].sort((x, y) => y.length - x.length)[0]); q.tail = room(tail(S.next[0][1]), S.next.map((x) => x[1]));
      q.set = (i) => { q.seen.add(i); const [t, d, pic] = S.next[i]; api.morph(() => { q.on = i; q.lines = engraving(TIP[pic] || 'sun'); q.ends = null; }); api.bg(MINE.pale(2 + i), false, true); q.lead.textContent = `Try this next, ${i + 1} of ${n}`; api.head(q.say, t); q.tail.textContent = d; Sound.turn(); if (q.seen.size === n) api.did(); };
      return [q.lead, q.say, q.tail, n > 1 && h('div', { class: 'act' }, q.pick = choices('Things to try', S.next.map(([t, , i]) => [icon(i || 'bulb'), t]), 0, q.set, true))];
    },
    begin: (api, q) => api.head(q.say, S.next[q.on][0]),
    act: { icon: 'bulb', label: S.next.length > 1 ? 'Next tip' : 'I’ll try it', run: (api, q) => (q.pick ? another(q.pick) : api.did()) },
    card: () => null,
  },
  {
    id: 'card', icon: 'share', title: 'Your card', bg: C.oat, mood: { root: 0, level: 2 }, art: (i, b) => gone(b.cx, b.cy + b.r), solo: true, last: true,
    body(api, q) {
      const looks = [['Ink', C.ink, C.ivory], ['Deep', MINE.deep, C.ivory], ['Bright', MINE.bold(3), C.ink], ['Ivory', C.ivory, C.ink]]; let on = 0;
      const cv = h('canvas', { width: 1080, height: 1920, role: 'img', 'aria-label': `Your share card: ${S.persona.name}, ${s_(S.prompts, 'message')}, ${s_(S.active, 'day')}` });
      const draw = () => { api.finalCard(cv, looks[on]); return cv; }; q.draw = draw;
      return [h('div', { class: 'table' }, h('div', { class: 'frame' }, cv)), h('h1', { class: 'mediumbig' }, 'Keep it, or share it'), tail('It has numbers only. No prompts, no project names, no file names.'), h('div', { class: 'act' }, choices('Colour', looks.map((l) => l[0]), 0, (i) => { on = i; draw(); }), h('div', { class: 'pair' }, h('button', { class: 'main', type: 'button', onclick: () => api.save(draw(), `agents-wrapped-${FILE}`) }, icon('save'), 'Save card'), h('button', { type: 'button', onclick: (e) => saveFilm(e.currentTarget) }, icon('film'), 'Save video')))];
    },
    begin: (api, q) => q.draw(),
  },
].filter((c) => c && (!c.when || c.when()) && !(S.hide || []).includes(c.id));
