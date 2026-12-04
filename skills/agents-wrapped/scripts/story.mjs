// Turns the list of days into everything the page shows: totals, records, a personality and what to try next.
import { dayKey, slotCount } from './days.mjs';

const DAY = 864e5;
const top = (o, n = 99) => Object.entries(o).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n);
const total = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const add = (to, from, f = (x) => x) => { for (const k in from || {}) to[k] = (to[k] || 0) + f(from[k]); };
const or = (a, b) => (BigInt('0x' + (a || 0)) | BigInt('0x' + (b || 0))).toString(16);

const TIME = [
  ['Midnight', (h) => h >= 22 || h < 5], ['Early', (h) => h >= 5 && h < 10],
  ['Daylight', (h) => h >= 10 && h < 17], ['Evening', (h) => h >= 17 && h < 22],
];
const ROLE = {
  design: ['Director', 'eye', 'You see it in your head first, then you keep going until the screen matches.'],
  fix: ['Detective', 'lens', 'Something is broken, and you would like to know why. So you find out.'],
  build: ['Builder', 'blocks', 'You arrive with an idea and leave with a thing that works.'],
  write: ['Storyteller', 'book', 'You use it to find the right words, then you make them yours.'],
  explore: ['Explorer', 'peaks', 'You ask the next question before the first answer has cooled down.'],
  ship: ['Captain', 'boat', 'You like things finished, live and out in the world.'],
  plan: ['Strategist', 'rook', 'You think three moves ahead, then you start.'],
};

function personality(s) {
  const hours = s.clock, all = total(hours) || 1;
  // Each part of the day is compared with how long it lasts, so the longest one doesn't always win.
  const span = [7, 5, 7, 5], share = TIME.map(([, f], i) => hours.reduce((n, v, h) => n + (f(h) ? v : 0), 0) / all / span[i]);
  const when = TIME[share.indexOf(Math.max(...share))][0];
  // "build" words are common in any request, so it needs a clear lead over the more telling kinds.
  const score = Object.fromEntries(Object.entries(s.kinds).map(([k, v]) => [k, v * (k === 'build' ? 0.6 : 1)]));
  const kind = top(score, 1)[0]?.[0] || 'build', [role, shape, line] = ROLE[kind];
  return { name: `The ${when} ${role}`, when, role, shape, line, kind };
}

function advice(s, known) {
  const t = [], P = (n, d) => (d ? n / d : 0), rep = s.phrases.find(([k]) => ['make sure', 'properly', 'better'].includes(k));
  if (rep && rep[1] >= 25) t.push(['Say it once', `You wrote “${rep[0]}” ${rep[1].toLocaleString('en')} times. Put what it means to you in a CLAUDE.md file and every session starts out knowing.`]);
  if (known && !s.work.plans && s.prompts > 100) t.push(['Plan before you build', 'I didn\u2019t see plan mode in your sessions. Press Shift and Tab before a big job and read the plan first. It is cheaper to change a plan than a build.']);
  if (known && s.work.skills < 5 && s.prompts > 100) t.push(['Teach it a skill', 'If you explain the same job twice, ask Claude to turn it into a skill. Next time it is one short command.']);
  if (known && s.work.helpers < 10 && s.prompts > 200) t.push(['Send more than one', 'For big research, ask Claude to use subagents. They look in several places at the same time and bring back one answer.']);
  if (P(s.images, s.prompts) < 0.05 && s.prompts > 50) t.push(['Show it', 'You rarely sent pictures. A screenshot of what is wrong often beats three paragraphs about it.']);
  if (s.agents.length === 1 && s.prompts > 50) t.push(['Get a second opinion', 'Ask a different model to review your next big change. Two sets of eyes miss less than one.']);
  if (P(s.questions, s.prompts) < 0.15 && s.prompts > 100) t.push(['Ask why', 'Most of your messages were instructions. Ask it to explain one choice a day and you will learn faster than you expect.']);
  if (s.words / (s.prompts || 1) < 12 && s.prompts > 100) t.push(['Give it one more line', 'Your messages are short. One extra sentence about the goal saves a round of corrections.']);
  if (s.persona.when === 'Midnight') t.push(['Leave it running', 'You do your best work late. Start a long job before bed and read the result with your coffee.']);
  t.push(['Come back next month', 'Run this again every few weeks. It keeps a diary of numbers, so next year’s story has every month in it.']);
  return t.slice(0, 3);
}

/** Days in, story out. `from` and `to` are local dates. */
export function tell(days, { from, to, name = '', label, note = '' }) {
  const D = Math.round((Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) - Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) / DAY) + 1;
  const s = { v: 1, label, name, note, from: dayKey(from), days: D, daily: Array(D).fill(0), dayKind: Array(D).fill(null), prompts: 0, words: 0, images: 0, questions: 0, longest: 0, chats: 0, clock: Array(24).fill(0), active: 0 };
  const kinds = {}, phrases = {}, typos = {}, projects = {}, tools = {}, langs = {}, models = {}, agents = {}, months = {};
  const work = { replies: 0, words: 0, right: 0, helpers: 0, plans: 0, skills: 0, commits: 0, stopped: 0 };
  let slots = 0, run = 0, streak = [0, 0], best = [-1, 0], workFrom = null, workDays = 0, bestHours = null, first = null;
  for (let i = 0; i < D; i++) {
    const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i), key = dayKey(date), d = days[key];
    const mk = key.slice(0, 7), mo = (months[mk] ||= { prompts: 0, days: 0, kinds: {}, models: {}, agents: {}, best: [0, 0] });
    if (!d?.p && !d?.a) { run = 0; continue; }
    slots += slotCount(or(d.p?.slots, d.a?.slots));
    if (d.p) {
      const p = d.p, n = p.n;
      s.daily[i] = n; s.prompts += n; s.active++; mo.prompts += n; mo.days++;
      for (const k of ['words', 'images', 'questions']) s[k] += p[k] || 0;
      s.chats += p.sessions || 0; s.longest = Math.max(s.longest, p.longest || 0);
      p.hours.forEach((v, h) => (s.clock[h] += v));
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
      add(tools, d.a.tools); add(langs, d.a.langs);
      if (!d.a.partial) { workFrom ??= i; workDays++; }
      for (const [m, [r, tok]] of Object.entries(d.a.models || {})) {
        const x = (models[m] ||= { replies: 0, tokens: 0, days: 0, first: i, by: {} });
        x.replies += r; x.tokens += tok; x.days++; x.by[mk] = (x.by[mk] || 0) + r; mo.models[m] = (mo.models[m] || 0) + r;
      }
    }
  }
  s.hours = Math.round(slots / 12); s.first = first;
  s.streak = { days: streak[0], from: streak[1] };
  s.best = { day: best[0], prompts: best[1], hours: bestHours };
  s.kinds = kinds; s.phrases = top(phrases, 8); s.typos = { total: total(typos), top: top(typos, 6) };
  s.projects = { count: Object.keys(projects).length, share: total(projects) ? (top(projects, 1)[0]?.[1] || 0) / total(projects) : 0 };
  s.agents = Object.entries(agents).filter(([, a]) => a.prompts).sort((a, b) => b[1].prompts - a[1].prompts).map(([n, a]) => ({ name: n, ...a }));
  const replies = Object.values(models).reduce((n, m) => n + m.replies, 0) || 1;
  s.models = Object.entries(models).filter(([, m]) => m.replies).sort((a, b) => b[1].replies - a[1].replies).slice(0, 5).map(([n, m]) => ({ name: n, replies: m.replies, share: m.replies / replies, days: m.days, first: m.first, month: top(m.by, 1)[0]?.[0] }));
  s.modelCount = Object.values(models).filter((m) => m.replies).length;
  s.tools = top(tools, 6); s.langs = top(langs, 4); s.work = work;
  s.months = Object.entries(months).map(([k, m]) => ({ key: k, prompts: m.prompts, days: m.days, kind: top(m.kinds, 1)[0]?.[0] || null, model: top(m.models, 1)[0]?.[0] || null, agent: top(m.agents, 1)[0]?.[0] || null, best: m.best }));
  s.coverage = { workFrom, workDays, partial: workFrom !== null && s.active > 20 && workDays < s.active * 0.6 };
  s.persona = personality(s);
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
