// How long Claude Code keeps its session files, and, only when the person says yes, keeping them longer.
// Claude Code deletes session files older than cleanupPeriodDays (30 by default) from ~/.claude/projects.
// The only thing this ever writes is that one number in the person's own settings.json, after a backup.
import { copyFileSync, existsSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const LONG = 400; // a little over a year, so a December run still reaches last January

/** What Claude Code keeps now: the setting, and the date of the oldest session file still there. */
export function retention(root) {
  const file = join(root, 'settings.json'); let days = 30, set = false, broken = false;
  if (existsSync(file)) { try { const v = JSON.parse(readFileSync(file, 'utf8')).cleanupPeriodDays; if (Number.isFinite(v) && v >= 1) { days = v; set = true; } } catch { broken = true; } }
  let oldest = null; const dir = join(root, 'projects');
  if (existsSync(dir)) for (const p of readdirSync(dir)) { let fs; try { fs = readdirSync(join(dir, p)); } catch { continue; } for (const f of fs) if (f.endsWith('.jsonl')) { try { const t = statSync(join(dir, p, f)).mtime; if (!oldest || t < oldest) oldest = t; } catch {} } }
  return { file, days, set, broken, oldest };
}

/** Sets cleanupPeriodDays, keeping every other setting as it was, and saves the old file next to it first. */
export function keep(root, days = LONG) {
  const { file, broken } = retention(root);
  if (broken) throw new Error(`${file} isn't plain JSON, so I left it alone. Add "cleanupPeriodDays": ${days} to it yourself.`);
  const had = existsSync(file), now = had ? JSON.parse(readFileSync(file, 'utf8')) : {}, backup = had ? `${file}.before-agents-wrapped` : null;
  if (backup) copyFileSync(file, backup);
  const tmp = `${file}.tmp`; writeFileSync(tmp, JSON.stringify({ ...now, cleanupPeriodDays: days }, null, 2) + '\n'); renameSync(tmp, file);
  return { file, backup };
}
