// The whole recap is a list of days. Each day holds numbers only, in two halves:
//   p = what the person typed, a = what Claude did.
// The halves are kept apart because the prompt history lasts far longer than the session files.
// No text is ever stored here: prompts and replies arrive, become numbers in text.mjs, and are dropped.
import { createHash, randomBytes } from 'node:crypto';
import { resolve, sep } from 'node:path';
import { readPrompt, wordCount, modelName, toolName, langOf } from './text.mjs';

export const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Time together is kept as 288 five minute slots a day, packed into hex. Two agents working at the same
// moment fill the same slot, so joining them never counts the time twice.
const pack = (set) => { let n = 0n; for (const i of set) n |= 1n << BigInt(i); return n.toString(16); };
const both = (x, y) => (BigInt('0x' + (x || 0)) | BigInt('0x' + (y || 0))).toString(16);
export const slotCount = (hex) => { let n = BigInt('0x' + (hex || 0)), c = 0; while (n) { c += Number(n & 1n); n >>= 1n; } return c; };

const bump = (o, k, n = 1) => { if (k) o[k] = (o[k] || 0) + n; };
const newP = () => ({ n: 0, words: 0, hours: Array(24).fill(0), phrases: {}, kinds: {}, typos: {}, questions: 0, images: 0, longest: 0, first: 1440, projects: {}, sessions: 0, slots: '0' });
const newA = () => ({ replies: 0, words: 0, tokens: 0, models: {}, tools: {}, langs: {}, right: 0, helpers: 0, plans: 0, skills: 0, commits: 0, stopped: 0, slots: '0' });

/** One agent's days. */
export class Days {
  /** `only` keeps one project: messages and replies from inside that folder. Nothing without a folder is guessed in. */
  constructor(salt = randomBytes(8).toString('hex'), only = null) {
    // Folders are compared the same way on both sides; Windows ignores the case of letters in paths.
    const norm = (p) => (process.platform === 'win32' ? resolve(p).toLowerCase() : resolve(p));
    this.norm = norm; this.only = only ? norm(only) : null;
    this.salt = salt; this.days = {}; this.slots = new Map(); this.seen = new Set(); this.sessions = new Set();
  }
  half(ts, side) {
    const d = new Date(ts);
    if (Number.isNaN(+d) || d.getFullYear() < 2023) return null;
    const key = dayKey(d), day = (this.days[key] ||= {});
    // Time together is counted in 5 minute slots, so two windows at once aren't counted twice.
    let set = this.slots.get(key); if (!set) this.slots.set(key, (set = new Set()));
    set.add((d.getHours() * 60 + d.getMinutes()) / 5 | 0);
    return [(day[side] ||= side === 'p' ? newP() : newA()), d];
  }
  once(id) { if (this.seen.has(id)) return false; this.seen.add(id); return true; }

  inside(p) { if (!this.only) return true; if (!p || typeof p !== 'string') return false; const r = this.norm(p); return r === this.only || r.startsWith(this.only + sep); }

  prompt({ ts, text, session, project, images = 0 }) {
    if (!this.inside(project)) return;
    if (!this.once(`p${session}${ts}`)) return;
    const r = readPrompt(text);
    if (!r.words && !r.images && !images) return;
    const got = this.half(ts, 'p'); if (!got) return;
    const [p, d] = got;
    p.n++; p.words += r.words; p.images += r.images || images; p.hours[d.getHours()]++;
    p.longest = Math.max(p.longest, r.words); p.first = Math.min(p.first, d.getHours() * 60 + d.getMinutes());
    if (r.question) p.questions++;
    bump(p.kinds, r.kind);
    for (const [k, n] of Object.entries(r.phrases)) bump(p.phrases, k, n);
    for (const [k, n] of Object.entries(r.typos)) bump(p.typos, k, n);
    if (project) bump(p.projects, createHash('sha256').update(this.salt + project).digest('hex').slice(0, 8));
    if (session && !this.sessions.has(session)) { this.sessions.add(session); p.sessions++; }
  }

  /** One content block of a reply. Claude Code writes a line per block and repeats the usage on each. */
  reply({ ts, id, model, blocks = [], usage, cwd }) {
    if (!this.inside(cwd)) return;
    const got = this.half(ts, 'a'); if (!got) return;
    const [a] = got, name = modelName(model);
    if (this.once(`m${id}`)) {
      a.replies++;
      const tokens = (usage?.input_tokens || 0) + (usage?.output_tokens || 0);
      a.tokens += tokens;
      // Per model: [replies, input + output, output, cache reads, cache writes]. The last three price the receipt.
      if (name) { const m = (a.models[name] ||= [0, 0, 0, 0, 0]); m[0]++; m[1] += tokens; m[2] = (m[2] || 0) + (usage?.output_tokens || 0); m[3] = (m[3] || 0) + (usage?.cache_read_input_tokens || 0); m[4] = (m[4] || 0) + (usage?.cache_creation_input_tokens || 0); }
    }
    for (const b of blocks) {
      if (b?.type === 'text' && b.text && this.once(`t${id}${b.text.length}${b.text.slice(0, 40)}`)) {
        a.words += wordCount(b.text);
        a.right += (b.text.match(/\byou(?:'|’)re (?:absolutely |completely |totally )?right\b/gi) || []).length;
      } else if (b?.type === 'tool_use' && this.once(`u${b.id}`)) {
        const tool = toolName(b.name);
        bump(a.tools, tool);
        if (tool === 'Called in helpers') a.helpers++;
        if (tool === 'Used skills') a.skills++;
        if (tool === 'Made plans') a.plans++;
        if (tool === 'Edited files') bump(a.langs, langOf(b.input?.file_path || b.input?.notebook_path || b.input?.path || b.input?.target_file || ''));
        if (tool === 'Ran commands' && /\bgit\b[^|;&]*\bcommit\b/.test(String(b.input?.command || ''))) a.commits++;
      }
    }
  }
  stopped(ts, id, cwd) { if (this.inside(cwd) && this.once(`s${id}`)) { const got = this.half(ts, 'a'); if (got) got[0].stopped++; } }

  finish() {
    for (const [key, set] of this.slots) {
      const day = this.days[key];
      if (day.p) day.p.slots = pack(set);
      if (day.a) day.a.slots = pack(set);
    }
    return this.days;
  }
}

/** Keeps the fuller version of each half, so a deleted session never shrinks a day we already counted. */
export function mergeDays(a, b) {
  const out = { ...a };
  for (const [k, day] of Object.entries(b)) {
    const old = out[k] || {}, pick = (x, y, f) => (!x ? y : !y ? x : y[f] > x[f] ? y : x);
    out[k] = { ...old, ...day };
    const p = pick(old.p, day.p, 'n'), w = pick(old.a, day.a, 'replies');
    if (p) out[k].p = p;
    if (w) out[k].a = w;
  }
  return out;
}

/** Puts different agents together, one day at a time. */
export function joinAgents(byAgent) {
  const sum = (x, y, k) => {
    if (x === undefined) return y; if (y === undefined) return x;
    if (k === 'slots') return both(x, y);
    if (k === 'longest') return Math.max(x, y);
    if (k === 'first') return Math.min(x, y);
    if (typeof x === 'number') return x + y;
    if (Array.isArray(x)) return Array.from({ length: Math.max(x.length, y.length) }, (_, i) => (x[i] || 0) + (y[i] || 0));
    const o = { ...x }; for (const j in y) o[j] = sum(x[j], y[j], j); return o;
  };
  const out = {};
  for (const [agent, days] of Object.entries(byAgent)) for (const [k, d] of Object.entries(days)) {
    const day = { ...d, agents: { [agent]: d.p?.n || 0 } };
    out[k] = out[k] ? sum(out[k], day) : day;
  }
  return out;
}
