// Duet: two people compare their years by swapping small codes. A code holds only counts, the 24 hours of
// the clock, a kind of work and a personality name. Never words, projects, paths or anything typed.
// A code from someone else is checked field by field, so a changed code can't put anything else on the page.

const KINDS = ['design', 'fix', 'build', 'write', 'explore', 'ship', 'plan'];
const PERSONA = /^The (Midnight|Early|Daylight|Evening) (Director|Detective|Builder|Storyteller|Explorer|Captain|Strategist)$/;
const NAME = /^[\p{L}][\p{L}' -]{0,23}$/u;
const n = (x) => (Number.isFinite(x) && x >= 0 && x < 1e9 ? Math.round(x) : null);

/** The code for this story: "AW1." and the counts, base64url encoded. */
export function makeCode(s) {
  const kind = Object.entries(s.kinds || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  const body = { n: NAME.test(s.name || '') ? s.name : '', l: s.label, p: s.prompts, d: s.active, h: s.hours, w: s.words, q: s.questions, x: s.work?.stopped || 0, t: s.streak?.days || 0, c: s.clock, k: KINDS.includes(kind) ? kind : null, y: s.persona?.name || '' };
  return 'AW1.' + Buffer.from(JSON.stringify(body)).toString('base64url');
}

/** Reads a friend's code. Returns only checked fields, or throws with a plain reason. */
export function readCode(text) {
  const t = String(text || '').trim();
  if (!/^AW1\.[A-Za-z0-9_-]{20,2000}$/.test(t)) throw new Error('That is not a duet code. It starts with AW1.');
  let b; try { b = JSON.parse(Buffer.from(t.slice(4), 'base64url').toString('utf8')); } catch { throw new Error('That duet code is broken. Ask for it again.'); }
  const out = { name: typeof b.n === 'string' && NAME.test(b.n) ? b.n : '', label: typeof b.l === 'string' && /^(\d{4}|Last \d{1,3} days|\d{1,3} days|[A-Z][a-z]{2,8} \d{4}|Project)$/.test(b.l) ? b.l : '' };
  for (const [k, f] of [['p', 'prompts'], ['d', 'active'], ['h', 'hours'], ['w', 'words'], ['q', 'questions'], ['x', 'stopped'], ['t', 'streak']]) { out[f] = n(b[k]); if (out[f] === null) throw new Error('That duet code has a number that does not make sense.'); }
  if (!Array.isArray(b.c) || b.c.length !== 24 || b.c.some((x) => n(x) === null)) throw new Error('That duet code has no clock in it.');
  out.clock = b.c.map(n); out.kind = KINDS.includes(b.k) ? b.k : null; out.persona = typeof b.y === 'string' && PERSONA.test(b.y) ? b.y : '';
  if (out.prompts < 5) throw new Error('That duet code has too few messages for a story.');
  return out;
}
