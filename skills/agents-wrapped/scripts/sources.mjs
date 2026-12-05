// Reads the history. Every file is opened for reading only, symlinks are skipped, and nothing here writes.
import { createReadStream, existsSync, lstatSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { inflateRawSync } from 'node:zlib';
import { join } from 'node:path';
import { modelName } from './text.mjs';

const NL = 10, TYPE_FIRST = Buffer.from('{"type":"');

export async function* lines(file) {
  let rest = null;
  for await (const chunk of createReadStream(file, { flags: 'r', highWaterMark: 1 << 22 })) {
    let buf = rest ? Buffer.concat([rest, chunk]) : chunk, at = 0, nl;
    while ((nl = buf.indexOf(NL, at)) !== -1) { if (nl > at) yield buf.subarray(at, nl); at = nl + 1; }
    rest = at < buf.length ? buf.subarray(at) : null;
  }
  if (rest) yield rest;
}
export const parse = (b) => { try { return JSON.parse(b); } catch { return null; } };

export function walk(dir, ext = '.jsonl') {
  let items = []; try { items = readdirSync(dir, { withFileTypes: true }); } catch { return []; }
  return items.flatMap((e) => (e.isSymbolicLink() ? [] : e.isDirectory() ? walk(join(dir, e.name), ext) : e.name.endsWith(ext) ? [join(dir, e.name)] : []));
}

/** Prompt history: what you typed, with dates. It normally reaches back much further than the sessions. */
export async function readHistory(root, days, found) {
  const file = join(root, 'history.jsonl');
  if (!existsSync(file) || lstatSync(file).isSymbolicLink()) return;
  for await (const b of lines(file)) {
    const r = parse(b);
    if (!r?.timestamp || typeof r.display !== 'string') continue;
    if (r.sessionId) found.sessions.add(r.sessionId);
    if (r.project) found.projects.add(r.project);
    if (/^\/[a-z][\w:-]*\s*$/i.test(r.display)) continue; // a bare command, not a message
    days.prompt({ ts: r.timestamp, text: r.display.replace(/^\/[a-z][\w:-]*\s/i, ' '), session: r.sessionId || 'h' + new Date(r.timestamp).toDateString(), project: r.project });
  }
}

/** Session files: models, tools and replies. Claude Code deletes them after 30 days unless told otherwise. */
export async function readSessions(root, days, found, progress = () => {}) {
  const files = walk(join(root, 'projects'));
  let done = 0; const total = files.reduce((n, f) => n + statSync(f).size, 0);
  for (const file of files) {
    for await (const b of lines(file)) {
      // Bookkeeping lines start with their type and can be huge. Skip them without parsing.
      if (b.subarray(0, 9).equals(TYPE_FIRST) && !/^(user|assistant)"/.test(b.toString('latin1', 9, 20))) continue;
      const isReply = b.includes('"type":"assistant"');
      if (!isReply && (!b.includes('"type":"user"') || b.includes('"tool_use_id"'))) continue;
      const r = parse(b); if (!r?.timestamp) continue;
      if (r.type === 'assistant' && r.message) {
        if (r.message.model === '<synthetic>') continue;
        days.reply({ ts: r.timestamp, id: r.message.id || r.uuid, model: r.message.model, blocks: Array.isArray(r.message.content) ? r.message.content : [], usage: r.message.usage, cwd: r.cwd });
      } else if (r.type === 'user' && !r.isMeta && !r.isSidechain) {
        const c = r.message?.content, parts = Array.isArray(c) ? c : [{ type: 'text', text: String(c ?? '') }];
        const text = parts.filter((x) => x.type === 'text').map((x) => x.text).join('\n');
        if (text.startsWith('[Request interrupted')) { days.stopped(r.timestamp, r.uuid, r.cwd); continue; }
        if (found.sessions.has(r.sessionId) || r.isCompactSummary || (r.origin?.kind && r.origin.kind !== 'human') || /^\s*<(command|local-command|task-|bash-|system)/.test(text)) continue;
        if (r.cwd) found.projects.add(r.cwd);
        days.prompt({ ts: r.timestamp, text, session: r.sessionId, project: r.cwd, images: parts.filter((x) => x.type === 'image').length });
      }
    }
    done += statSync(file).size; progress(total ? done / total : 1);
  }
  return files.length;
}

/** Claude Code's own daily totals. Fills in replies and models for days whose sessions are gone. */
export function readStatsCache(root) {
  const file = join(root, 'stats-cache.json'), out = {};
  if (!existsSync(file) || lstatSync(file).isSymbolicLink()) return out;
  const s = parse(readFileSync(file)) || {}, blank = () => ({ replies: 0, words: 0, tokens: 0, models: {}, tools: {}, langs: {}, right: 0, helpers: 0, plans: 0, skills: 0, commits: 0, stopped: 0, slots: '0', partial: 1 });
  const ok = (d) => /^\d{4}-\d\d-\d\d$/.test(d?.date || '');
  for (const d of s.dailyActivity || []) if (ok(d)) (out[d.date] ||= { a: blank() }).a.replies = Math.round((+d.messageCount || 0) / 2);
  for (const d of s.dailyModelTokens || []) if (ok(d)) {
    const a = (out[d.date] ||= { a: blank() }).a;
    for (const [id, n] of Object.entries(d.tokensByModel || {})) { const m = modelName(id); if (m) { (a.models[m] ||= [0, 0])[1] += +n || 0; a.tokens += +n || 0; } }
    for (const m of Object.values(a.models)) m[0] = a.tokens ? Math.round((a.replies * m[1]) / a.tokens) : 0;
  }
  return out;
}

/** Commits that credit Claude, in the folders you used Claude in. Only run with --git. Returns numbers per day. */
export function readGit(projects) {
  const days = {}, seen = new Set(); let repos = 0;
  for (const dir of projects) {
    if (!existsSync(join(dir, '.git'))) continue;
    let log = '';
    try { log = execFileSync('git', ['-c', 'core.fsmonitor=false', '-c', 'log.showSignature=false', '-C', dir, 'log', '--all', '--no-merges', '-i', '--grep=Co-Authored-By: Claude', '--format=%H %ad', '--date=format-local:%Y-%m-%d'], { encoding: 'utf8', maxBuffer: 1 << 28, timeout: 30000, stdio: ['ignore', 'pipe', 'ignore'], env: { ...process.env, GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0', GIT_NO_LAZY_FETCH: '1' } }); } catch { continue; }
    repos++;
    for (const l of log.split('\n')) { const [hash, date] = l.split(' '); if (date && !seen.has(hash)) { seen.add(hash); days[date] = (days[date] || 0) + 1; } }
  }
  return { days, repos, total: seen.size };
}

function unzip(file, want) {
  const z = readFileSync(file), eocd = z.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  if (eocd < 0) throw new Error('That file is not a zip.');
  const out = [];
  for (let i = 0, at = z.readUInt32LE(eocd + 16), n = z.readUInt16LE(eocd + 10); i < n && at + 46 <= z.length; i++) {
    const len = z.readUInt16LE(at + 28), name = z.toString('utf8', at + 46, at + 46 + len);
    if (want.test(name)) {
      const size = z.readUInt32LE(at + 20), off = z.readUInt32LE(at + 42);
      if (size === 0xffffffff || off === 0xffffffff) throw new Error('This export is very large. Unzip it and pass the folder instead.');
      const start = off + 30 + z.readUInt16LE(off + 26) + z.readUInt16LE(off + 28), raw = z.subarray(start, start + size);
      out.push(z.readUInt16LE(at + 10) === 8 ? inflateRawSync(raw) : raw);
    }
    at += 46 + len + z.readUInt16LE(at + 30) + z.readUInt16LE(at + 32);
  }
  return out;
}

/** A data export from claude.ai or ChatGPT: the zip, the unzipped folder, or conversations.json. */
export function readChatExport(path, make) {
  const want = /(^|\/)conversations[^/]*\.json$/;
  const bufs = statSync(path).isDirectory() ? readdirSync(path).filter((f) => want.test(f)).map((f) => readFileSync(join(path, f))) : /\.zip$/i.test(path) ? unzip(path, want) : [readFileSync(path)];
  if (!bufs.length) throw new Error('No conversations.json in that export.');
  let chats = 0;
  for (const b of bufs) {
    const list = parse(b); if (!Array.isArray(list)) throw new Error("conversations.json isn't in a format I know.");
    for (const c of list) {
      chats++;
      if (c.mapping) { // ChatGPT keeps messages in a tree, with times in seconds
        const days = make('ChatGPT');
        for (const { message: m } of Object.values(c.mapping)) {
          if (!m?.create_time || !m.content) continue;
          const ts = m.create_time * 1000, parts = m.content.parts || [], text = parts.filter((x) => typeof x === 'string').join('\n');
          if (m.author?.role === 'user') days.prompt({ ts, text, session: c.id || c.conversation_id || c.create_time, images: parts.filter((x) => x?.content_type === 'image_asset_pointer').length });
          else if (m.author?.role === 'assistant' && text) days.reply({ ts, id: m.id, model: m.metadata?.model_slug, blocks: [{ type: 'text', text }] });
        }
        continue;
      }
      const days = make('Claude app');
      for (const m of c.chat_messages || c.messages || []) {
        const ts = m.created_at || c.created_at, parts = Array.isArray(m.content) ? m.content : [], text = parts.filter((x) => x?.type === 'text').map((x) => x.text).join('\n') || m.text || '';
        if (['human', 'user'].includes(m.sender || m.role)) days.prompt({ ts, text, session: c.uuid || c.id, images: (m.files || m.files_v2 || []).length });
        else days.reply({ ts, id: m.uuid || `${c.uuid}${ts}`, blocks: [{ type: 'text', text }] });
      }
    }
  }
  return chats;
}
