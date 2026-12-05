// A made-up year, for screenshots, tests and anyone who wants to look before running it on their own history.
import { dayKey } from './days.mjs';
export function demoDays(year) {
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), days = {};
  const pick = (o, n) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * n * (0.6 + rnd() * 0.8))]).filter(([, v]) => v));
  const part = (hours) => { let n = 0n; hours.forEach((v, h) => { for (let i = 0; i < Math.min(12, v * 2); i++) n |= 1n << BigInt(h * 12 + i); }); return n.toString(16); };
  for (let d = new Date(year, 0, 1), i = 0; d.getFullYear() === year; d = new Date(year, 0, ++i + 1)) {
    const wave = 0.55 + 0.45 * Math.sin(i / 23) + i / 500, rest = [0, 6].includes(d.getDay()) ? 0.35 : 1;
    if (i < 5 || rnd() > 0.5 + 0.35 * wave * rest || (i > 190 && i < 204)) continue;
    const n = Math.max(1, Math.round(26 * wave * rest * (0.3 + rnd() * 1.6) + (i === 288 ? 148 : 0))), hours = Array(24).fill(0);
    for (let k = 0; k < n; k++) hours[(21 + Math.round((rnd() + rnd() + rnd() - 1.5) * 8) + 24) % 24]++;
    const m = d.getMonth(), other = m < 4 ? 0.45 : m < 8 ? 0.2 : 0.08, cx = Math.round(n * other), cu = m < 6 ? Math.round(n * 0.12) : 0, r = n * 7;
    const model = m < 3 ? { 'Sonnet 4.5': 0.8, 'Haiku 4.5': 0.2 } : m < 8 ? { 'Opus 5': 0.7, 'Sonnet 5': 0.2, 'GPT 5.3 Codex': 0.1 } : { 'Opus 5.5': 0.78, 'Sonnet 5.5': 0.14, 'GPT 5.3 Codex': 0.08 };
    days[dayKey(d)] = {
      agents: { 'Claude Code': n - cx - cu, Codex: cx, Cursor: cu },
      p: { n, words: Math.round(n * (42 - i * 0.075 + rnd() * 12)), hours, phrases: pick({ please: 0.22, 'thank you': 0.07, 'make sure': 0.12, why: 0.08, 'not working': 0.06, perfect: 0.09, wait: 0.04, 'one more thing': 0.11, 'are you sure': 0.02 }, n), kinds: pick({ explore: 0.31, fix: 0.24, build: 0.28, design: 0.1, write: 0.08, ship: 0.07, plan: 0.06 }, n), typos: pick({ everything: 0.02, function: 0.015, please: 0.01, change: 0.008, the: 0, should: 0.01 }, n), questions: Math.round(n * 0.3), images: Math.round(n * 0.08), longest: Math.round(60 + rnd() * 500), first: 8 * 60 + Math.round(rnd() * 400), projects: { a: Math.ceil(n * 0.6), [`p${m}`]: Math.floor(n * 0.4) }, sessions: 1 + Math.round(n / 14), slots: part(hours) },
      a: { replies: r, words: r * 34, tokens: r * 900, models: Object.fromEntries(Object.entries(model).map(([k, v]) => [k, [Math.round(r * v), Math.round(r * v * 900), Math.round(r * v * 320), Math.round(r * v * 38000), Math.round(r * v * 2400)]])), tools: pick({ 'Ran commands': 2.6, 'Read files': 2.1, 'Edited files': 1.7, 'Searched the code': 0.9, 'Searched the web': 0.2, 'Called in helpers': 0.05 }, n), langs: pick({ Python: 0.7, TypeScript: 0.5, Markdown: 0.2, SQL: 0.1 }, n), right: rnd() > 0.6 ? 1 : 0, helpers: Math.round(n * 0.05), plans: m > 5 ? Math.round(n * 0.03) : 0, skills: Math.round(n * 0.03), commits: Math.round(n * 0.12), stopped: Math.round(n * 0.05 * rnd() * 2), slots: part(hours) },
    };
  }
  return days;
}
