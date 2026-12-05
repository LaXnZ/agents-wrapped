// Turns the list of days into everything the page shows: totals, records, a personality and what to try next.
import { dayKey, slotCount } from './days.mjs';
import { person } from './person.mjs';

const DAY = 864e5;
const MOOD = { sunny: ['perfect', 'haha'], warm: ['please', 'thank you', 'sorry'], stormy: ['not working', 'try again', 'wait'], foggy: ['are you sure', 'actually'], breezy: ['why'] };
const top = (o, n = 99) => Object.entries(o).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n);
const total = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const add = (to, from, f = (x) => x) => { for (const k in from || {}) to[k] = (to[k] || 0) + f(from[k]); };
const or = (a, b) => (BigInt('0x' + (a || 0)) | BigInt('0x' + (b || 0))).toString(16);

function advice(s, known) {
  const t = [], P = (n, d) => (d ? n / d : 0), rep = s.phrases.find(([k]) => ['make sure', 'properly', 'better'].includes(k));
  if (rep && rep[1] >= 25) t.push(['Say it once', `You wrote “${rep[0]}” ${rep[1].toLocaleString('en')} times. Put what it means to you in a CLAUDE.md file and every session starts out knowing.`, 'file']);
  if (known && !s.work.plans && s.prompts > 100) t.push(['Plan before you build', 'I didn\u2019t see plan mode in your sessions. Press Shift and Tab before a big job and read the plan first. It is cheaper to change a plan than a build.', 'plan']);
  if (known && s.work.skills < 5 && s.prompts > 100) t.push(['Teach it a skill', 'If you explain the same job twice, ask Claude to turn it into a skill. Next time it is one short command.', 'star']);
  if (known && s.work.helpers < 10 && s.prompts > 200) t.push(['Send more than one', 'For big research, ask Claude to use subagents. They look in several places at the same time and bring back one answer.', 'people']);
  if (P(s.images, s.prompts) < 0.05 && s.prompts > 50) t.push(['Show it', 'You rarely sent pictures. A screenshot of what is wrong often beats three paragraphs about it.', 'camera']);
  if (s.agents.length === 1 && s.prompts > 50) t.push(['Get a second opinion', 'Ask a different model to review your next big change. Two sets of eyes miss less than one.', 'eye']);
  if (P(s.questions, s.prompts) < 0.15 && s.prompts > 100) t.push(['Ask why', 'Most of your messages were instructions. Ask it to explain one choice a day and you will learn faster than you expect.', 'chat']);
  if (s.words / (s.prompts || 1) < 12 && s.prompts > 100) t.push(['Give it one more line', 'Your messages are short. One extra sentence about the goal saves a round of corrections.', 'write']);
  if (s.persona.when === 'Midnight') t.push(['Leave it running', 'You do your best work late. Start a long job before bed and read the result with your coffee.', 'clock']);
  t.push(['Come back next month', 'Run this again every few weeks. It keeps a diary of numbers, so next year’s story has every month in it.', 'calendar']);
  return t.slice(0, 3);
}

/** Days in, story out. `from` and `to` are local dates. */
export function tell(days, { from, to, name = '', label, note = '' }) {
  const D = Math.round((Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) - Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) / DAY) + 1;
  const s = { v: 1, label, name, note, from: dayKey(from), days: D, round: /^\d{4}$/.test(label) ? (new Date(+label, 1, 29).getMonth() === 1 ? 366 : 365) : D, daily: Array(D).fill(0), dayKind: Array(D).fill(null), prompts: 0, words: 0, images: 0, questions: 0, longest: 0, chats: 0, clock: Array(24).fill(0), active: 0 };
  const kinds = {}, phrases = {}, typos = {}, projects = {}, tools = {}, langs = {}, models = {}, agents = {}, months = {};
  const work = { replies: 0, words: 0, right: 0, helpers: 0, plans: 0, skills: 0, commits: 0, stopped: 0 };
  let slots = 0, both = [0, 0], work9 = 0, play = 0, last = -1, rest = [0, 0], stops = [-1, 0], helpers = [-1, 0], run = 0, streak = [0, 0], best = [-1, 0], workFrom = null, workDays = 0, bestHours = null, first = null;
  for (let i = 0; i < D; i++) {
    const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i), key = dayKey(date), d = days[key];
    const mk = key.slice(0, 7), mo = (months[mk] ||= { prompts: 0, words: 0, hours: Array(24).fill(0), days: 0, kinds: {}, models: {}, agents: {}, best: [0, 0] });
    if (!d?.p && !d?.a) { run = 0; continue; }
    slots += slotCount(or(d.p?.slots, d.a?.slots));
    if (d.p) {
      const p = d.p, n = p.n;
      s.daily[i] = n; s.prompts += n; s.active++; mo.prompts += n; mo.days++; mo.words += p.words || 0;
      if (last >= 0 && i - last - 1 > rest[0]) rest = [i - last - 1, last + 1]; last = i;
      for (const k of ['words', 'images', 'questions']) s[k] += p[k] || 0;
      s.chats += p.sessions || 0; s.longest = Math.max(s.longest, p.longest || 0);
      p.hours.forEach((v, h) => { s.clock[h] += v; mo.hours[h] += v; if (date.getDay() % 6 && h >= 9 && h < 18) work9 += v; else play += v; });
      add(kinds, p.kinds); add(mo.kinds, p.kinds); add(phrases, p.phrases); add(typos, p.typos); add(projects, p.projects); add(mo.agents, d.agents);
      s.dayKind[i] = top(p.kinds, 1)[0]?.[0] || null;
      if (!first) first = { day: i, minute: p.first };
      if (n > best[1]) { best = [i, n]; bestHours = p.hours; }
      if (n > mo.best[1]) mo.best = [i, n];
      if (++run > streak[0]) streak = [run, i - run + 1];
      for (const [a, c] of Object.entries(d.agents || {})) { const x = (agents[a] ||= { prompts: 0, days: 0, first: i, last: i }); x.prompts += c; if (c) x.days++; x.last = i; }
    } else run = 0;
    if (d.a) {
      for (const k in work) work[k] += d.a[k] || 0;
      if ((d.a.stopped || 0) > stops[1]) stops = [i, d.a.stopped]; if ((d.a.helpers || 0) > helpers[1]) helpers = [i, d.a.helpers];
      add(tools, d.a.tools); add(langs, d.a.langs);
      if (!d.a.partial) { workFrom ??= i; workDays++; if (d.p) { both[0] += d.p.words || 0; both[1] += d.a.words || 0; } }
      for (const [m, [r, tok, o = 0, cr = 0, cw = 0]] of Object.entries(d.a.models || {})) {
        const x = (models[m] ||= { replies: 0, tokens: 0, out: 0, cr: 0, cw: 0, days: 0, first: i, by: {} });
        x.replies += r; x.tokens += tok; x.out += o; x.cr += cr; x.cw += cw; x.days++; x.by[mk] = (x.by[mk] || 0) + r; mo.models[m] = (mo.models[m] || 0) + r;
      }
    }
  }
  s.hours = Math.round(slots / 12); s.first = first;
  s.streak = { days: streak[0], from: streak[1] }; s.workplay = { work: work9, play }; s.wordsBoth = { you: both[0], them: both[1] }; s.rest = { days: rest[0], from: rest[1] };
  s.stopBest = { day: stops[0], n: stops[1] }; s.helperBest = { day: helpers[0], n: helpers[1] };
  s.best = { day: best[0], prompts: best[1], hours: bestHours };
  s.kinds = kinds; s.phrases = top(phrases, 8);
  // Your weather: moods read only from phrases on the fixed list in text.mjs, never from your own words.
  // Things went wrong: only phrases from the fixed list, and how often agents said you were right.
  s.oops = { broke: phrases['not working'] || 0, again: phrases['try again'] || 0, sorry: phrases.sorry || 0 };
  s.weather = Object.fromEntries(Object.entries(MOOD).map(([k, ws]) => [k, ws.reduce((n, w) => n + (phrases[w] || 0), 0)])); s.typos = { total: total(typos), top: top(typos, 6) };
  // Shares of the biggest projects, for the juggler's ball sizes. Only numbers: projects are never named or kept.
  s.projects = { count: Object.keys(projects).length, share: total(projects) ? (top(projects, 1)[0]?.[1] || 0) / total(projects) : 0, shares: total(projects) ? top(projects, 12).map(([, n]) => Math.round((n / total(projects)) * 1000) / 1000) : [] };
  s.agents = Object.entries(agents).filter(([, a]) => a.prompts).sort((a, b) => b[1].prompts - a[1].prompts).map(([n, a]) => ({ name: n, ...a }));
  const replies = Object.values(models).reduce((n, m) => n + m.replies, 0) || 1;
  s.models = Object.entries(models).filter(([, m]) => m.replies).sort((a, b) => b[1].replies - a[1].replies).slice(0, 5).map(([n, m]) => ({ name: n, replies: m.replies, share: m.replies / replies, days: m.days, first: m.first, month: top(m.by, 1)[0]?.[0] }));
  s.modelCount = Object.values(models).filter((m) => m.replies).length;
  s.bill = bill(models);
  s.tools = top(tools, 6); s.langs = top(langs, 4); s.work = work;
  s.months = Object.entries(months).map(([k, m]) => ({ key: k, prompts: m.prompts, days: m.days, kind: top(m.kinds, 1)[0]?.[0] || null, kinds: m.kinds, model: top(m.models, 1)[0]?.[0] || null, agent: top(m.agents, 1)[0]?.[0] || null, best: m.best, words: m.prompts ? Math.round(m.words / m.prompts) : 0, hour: m.prompts ? m.hours.indexOf(Math.max(...m.hours)) : null }));
  // Then and now: the first and the last month with enough messages to say something.
  const full = s.months.filter((m) => m.prompts >= 15); s.then = full.length > 1 ? { from: full[0], to: full.at(-1) } : null;
  s.coverage = { workFrom, workDays, partial: workFrom !== null && s.active > 20 && workDays < s.active * 0.6 };
  Object.assign(s, person(s, from));
  s.next = advice(s, workDays > 5);
  return s;
}

/** One line for each earlier year, for the time machine. */
export function yearsBefore(days, year) {
  const y = {};
  for (const [k, d] of Object.entries(days)) {
    const yr = +k.slice(0, 4); if (yr >= year || !d.p) continue;
    const x = (y[yr] ||= { year: yr, prompts: 0, days: 0, agents: {}, kinds: {} });
    x.prompts += d.p.n; x.days++; add(x.agents, d.agents); add(x.kinds, d.p.kinds);
  }
  return Object.values(y).filter((x) => x.prompts > 20).map((x) => ({ year: x.year, prompts: x.prompts, days: x.days, agent: top(x.agents, 1)[0]?.[0], kind: top(x.kinds, 1)[0]?.[0] }));
}

// Anthropic's published API list prices in dollars per million tokens: input, output, cache reads, 5 minute cache writes.
// From platform.claude.com/docs/en/about-claude/pricing (December 2026). Other companies' models are counted, never priced.
const PRICE = { 'Fable 5.2': [8, 40, 0.2, 10], 'Fable 5.1': [10, 50, 0.25, 12.5], 'Fable 5': [10, 50, 1, 12.5], 'Mythos 5.2': [8, 40, 0.2, 10], 'Mythos 5.1': [10, 50, 0.25, 12.5], 'Mythos 5': [10, 50, 1, 12.5],
  'Opus 5.5': [4, 20, 0.2, 5], 'Opus 5': [5, 25, 0.5, 6.25], 'Opus 4.8': [5, 25, 0.5, 6.25], 'Opus 4.7': [5, 25, 0.5, 6.25], 'Opus 4.6': [5, 25, 0.5, 6.25], 'Opus 4.5': [5, 25, 0.5, 6.25], 'Opus 4.1': [15, 75, 1.5, 18.75], 'Opus 4': [15, 75, 1.5, 18.75],
  'Sonnet 5.5': [2, 10, 0.1, 2.5], 'Sonnet 5': [2, 10, 0.2, 2.5], 'Sonnet 4.6': [3, 15, 0.3, 3.75], 'Sonnet 4.5': [3, 15, 0.3, 3.75], 'Sonnet 4': [3, 15, 0.3, 3.75], 'Haiku 5.5': [0.1, 0.5, 0.01, 0.125], 'Haiku 4.5': [1, 5, 0.1, 1.25] };

/** The receipt: every token, and what the Claude ones would cost at list prices. Days that only have Claude Code's own
 *  totals don't split input from output, so those are priced as input and the bill reads "at least". */
export function bill(models) {
  const lines = [], all = { in: 0, out: 0, cr: 0, cw: 0 }; let usd = 0, other = 0;
  for (const [name, m] of Object.entries(models)) {
    const t = { in: Math.max(0, m.tokens - m.out), out: m.out, cr: m.cr, cw: m.cw }, n = t.in + t.out + t.cr + t.cw; if (!n) continue;
    for (const k in all) all[k] += t[k];
    const p = PRICE[name]; if (!p) { other += n; continue; }
    const cost = (t.in * p[0] + t.out * p[1] + t.cr * p[2] + t.cw * p[3]) / 1e6; usd += cost; lines.push({ name, tokens: n, usd: cost });
  }
  const tokens = all.in + all.out + all.cr + all.cw;
  return tokens ? { usd, tokens, ...all, other, lines: lines.sort((a, b) => b.usd - a.usd).slice(0, 5) } : null;
}
