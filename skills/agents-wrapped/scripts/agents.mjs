// Every other coding agent. Each reader finds its own history, reads it, and hands over prompts and replies.
// A reader that fails is skipped: one broken file should never cost someone their whole year.
// Safety: readers only read. Databases open in SQLite's immutable mode, links are skipped, and every prompt goes
// straight to days.mjs, which keeps counts and throws the words away. See SECURITY.md.
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname, basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { lines, parse, walk } from './sources.mjs';

const isDir = (p) => { try { return lstatSync(p).isDirectory(); } catch { return false; } };
const json = (f) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
const ls = (d) => { try { return readdirSync(d, { withFileTypes: true }).filter((e) => !e.isSymbolicLink()).map((e) => join(d, e.name)); } catch { return []; } };
const textOf = (c) => (typeof c === 'string' ? c : Array.isArray(c) ? c.filter((x) => ['text', 'input_text', 'output_text'].includes(x?.type) || (x?.text && !x.type)).map((x) => x.text).join('\n') : '');
const injected = (t) => /^\s*<(system|environment|user_instructions|permissions|INSTRUCTIONS|task|command)/i.test(t) || /^\s*# (AGENTS|CLAUDE)\.md/.test(t);
const call = (id, name, input) => ({ type: 'tool_use', id, name, input: typeof input === 'string' ? parse(input) || { command: input } : input });

// Where editors based on VS Code keep their data, on Mac, Windows and Linux.
const EDITORS = ['Code', 'Code - Insiders', 'VSCodium', 'Cursor', 'Windsurf', 'Antigravity', 'Trae', 'Kiro'];
const editorUser = (home) => [join(home, 'Library/Application Support'), join(home, '.config'), process.env.APPDATA || join(home, 'AppData/Roaming')].flatMap((r) => EDITORS.map((e) => join(r, e, 'User'))).filter(isDir);

/** Reads a SQLite file in immutable mode, which never creates or touches a lock or journal file. */
async function sql(file, query) {
  if (!existsSync(file) || lstatSync(file).isSymbolicLink()) return [];
  const uri = pathToFileURL(file).href + '?immutable=1';
  let out;
  try {
    out = execFileSync('sqlite3', ['-batch', '-init', process.platform === 'win32' ? 'NUL' : '/dev/null', uri, query], { encoding: 'utf8', maxBuffer: 1 << 29, stdio: ['ignore', 'pipe', 'ignore'] }).split('\n');
  } catch {
    const { DatabaseSync } = await import('node:sqlite'); // Node 22.5 and newer
    const db = new DatabaseSync(new URL(uri), { readOnly: true });
    out = db.prepare(query).all().map((r) => Object.values(r)[0]); db.close();
  }
  return out.map(parse).filter(Boolean);
}

async function codex({ home, days, found }) {
  const root = process.env.CODEX_HOME || join(home, '.codex'), seen = new Set();
  for (const f of [...walk(join(root, 'sessions')), ...walk(join(root, 'archived_sessions'))]) {
    let sid = basename(f), model, n = 0, skip = false;
    for await (const b of lines(f)) {
      if (b.length > 4e6) continue;
      const r = parse(b); if (!r) continue;
      const p = r.payload || {}, ts = r.timestamp;
      if (r.type === 'session_meta') { sid = p.id || sid; if (p.cwd) found.projects.add(p.cwd); skip = !!p.source?.subagent; }
      else if (r.type === 'turn_context') model = p.model || model;
      else if (r.type === 'event_msg' && p.type === 'user_message' && !skip && !injected(p.message || '')) { seen.add(sid); days.prompt({ ts, text: p.message || '', session: sid, project: sid, images: (p.images || []).length + (p.local_images || []).length }); }
      else if (r.type === 'response_item' && p.type === 'message' && p.role === 'assistant') days.reply({ ts, id: p.id || `${sid}${ts}${n++}`, model, blocks: [{ type: 'text', text: textOf(p.content) }] });
      else if (r.type === 'response_item' && /_call$/.test(p.type || '')) days.reply({ ts, id: `${sid}${p.turn_id || ts}`, model, blocks: [call(p.call_id || p.id || `${sid}${ts}${n++}`, p.name || p.type, p.arguments || p.input || (p.action && { command: String(p.action.command || '') }))] });
      else if (r.type === 'event_msg' && p.type === 'turn_aborted') days.stopped(ts, `${sid}${ts}`);
    }
  }
  const h = join(root, 'history.jsonl');
  if (existsSync(h)) for await (const b of lines(h)) { const r = parse(b); if (r?.ts && !seen.has(r.session_id)) days.prompt({ ts: r.ts * 1000, text: r.text || '', session: r.session_id }); }
}

/** Gemini CLI, and Qwen Code which is built from it. */
const gemini = (folder) => async ({ home, days }) => {
  for (const dir of [...ls(join(home, folder, 'tmp')), ...ls(join(home, folder, 'projects'))]) {
    const had = new Set();
    for (const f of [...walk(join(dir, 'chats'), '.json'), ...walk(join(dir, 'chats'))]) {
      let list = [], sid = basename(f);
      if (f.endsWith('.json')) { const s = json(f); sid = s?.sessionId || sid; list = s?.messages || []; } else for await (const b of lines(f)) { const r = parse(b); if (r) { sid = r.sessionId || sid; list.push(r); } }
      for (const m of list) {
        const ts = m.timestamp, text = textOf(m.content ?? m.message?.parts);
        if (m.type === 'user' && !m.toolCallResult) { if (text && !injected(text)) { had.add(sid); days.prompt({ ts, text, session: sid, project: dir }); } }
        else if (['gemini', 'qwen', 'assistant'].includes(m.type)) {
          const t = m.tokens || m.usageMetadata || {};
          days.reply({ ts, id: m.id || m.uuid, model: m.model, usage: { input_tokens: Math.max(0, (t.input ?? t.promptTokenCount ?? 0) - (t.cached ?? t.cachedContentTokenCount ?? 0)), output_tokens: t.output ?? t.candidatesTokenCount ?? 0 }, blocks: [{ type: 'text', text }, ...(m.toolCalls || []).map((c) => call(c.id, c.name, c.args))] });
        }
      }
    }
    for (const m of json(join(dir, 'logs.json')) || []) if (m.type === 'user' && !had.has(m.sessionId) && !/^\//.test(m.message || '')) days.prompt({ ts: m.timestamp, text: m.message || '', session: m.sessionId, project: dir });
  }
};

/** Factory Droid, Pi and its relatives all write one {type: "message"} line per message. */
const messageLog = (...folders) => async ({ home, days, found }) => {
  for (const f of folders.flatMap((d) => walk(join(home, d)))) {
    const sid = basename(f, '.jsonl'), side = json(f.replace(/\.jsonl$/, '.settings.json')); let model = side?.model, cwd = dirname(f);
    for await (const b of lines(f)) {
      const r = parse(b); if (!r) continue;
      if (r.cwd) { cwd = r.cwd; found.projects.add(cwd); }
      if (r.type === 'model_change') model = r.modelId || model;
      const m = r.message; if (r.type !== 'message' || !m) continue;
      const parts = Array.isArray(m.content) ? m.content : [{ type: 'text', text: m.content }], ts = r.timestamp || m.timestamp;
      if (m.role === 'user' && !parts.some((x) => x?.type === 'tool_result')) {
        const own = parts.filter((x) => x?.type === 'text' && !injected(x.text || ''));
        if (own.length) days.prompt({ ts, text: own.map((x) => x.text).join('\n'), session: sid, project: cwd, images: parts.filter((x) => x?.type === 'image').length });
      } else if (m.role === 'assistant') days.reply({ ts, id: r.id || `${sid}${ts}`, model: m.model || model, usage: m.usage && { input_tokens: m.usage.input ?? m.usage.input_tokens, output_tokens: m.usage.output ?? m.usage.output_tokens }, blocks: parts.map((x) => (x?.type === 'toolCall' ? call(x.id, x.name, x.arguments) : x)) });
    }
  }
};

async function cursor({ home, days }) {
  for (const user of editorUser(home).filter((u) => u.includes('Cursor'))) {
    const db = join(user, 'globalStorage/state.vscdb');
    const rows = await sql(db, `select json_object('k',key,'t',json_extract(value,'$.type'),'at',json_extract(value,'$.createdAt'),'text',substr(json_extract(value,'$.text'),1,20000),'tool',json_extract(value,'$.toolFormerData.name'),'args',case when json_extract(value,'$.toolFormerData.name') in ('run_terminal_cmd','run_terminal_command_v2','search_replace','write','edit_file','edit_file_v2') then substr(json_extract(value,'$.toolFormerData.rawArgs'),1,3000) end,'model',json_extract(value,'$.modelInfo.modelName'),'in',json_extract(value,'$.tokenCount.inputTokens'),'out',json_extract(value,'$.tokenCount.outputTokens')) from cursorDiskKV where key like 'bubbleId:%' and json_valid(value) and json_extract(value,'$.createdAt') is not null order by json_extract(value,'$.createdAt')`);
    const model = {};
    for (const r of rows) {
      const [, chat, id] = r.k.split(':'); if (r.model) model[chat] = r.model;
      if (r.t === 1) days.prompt({ ts: r.at, text: r.text || '', session: chat });
      else if (r.text || r.tool) {
        const file = /"(?:file_path|target_file|path|relativeWorkspacePath)"\s*:\s*"([^"]+)/.exec(r.args || '')?.[1];
        days.reply({ ts: r.at, id, model: model[chat], usage: { input_tokens: r.in || 0, output_tokens: r.out || 0 }, blocks: [r.text && { type: 'text', text: r.text }, r.tool && call(id, r.tool, file ? { file_path: file } : { command: r.args || '' })].filter(Boolean) });
      }
    }
  }
}

/** Copilot in VS Code. Newer files are a log of changes: 0 is the start, 1 sets a value, 2 adds to a list. */
function vscodeChat(f) {
  if (f.endsWith('.json')) return json(f);
  let root = {};
  for (const l of readFileSync(f, 'utf8').split('\n')) {
    const r = parse(l); if (!r) continue;
    if (r.kind === 0) { root = r.v || {}; continue; }
    const path = r.k || []; if (!path.length || path.some((k) => ['__proto__', 'constructor', 'prototype'].includes(k))) continue;
    let o = root; for (const k of path.slice(0, -1)) o = o?.[k] ?? null;
    if (!o) continue;
    const last = path.at(-1);
    if (r.kind === 1) o[last] = r.v;
    if (r.kind === 2 && Array.isArray(r.v)) o[last] = [...(o[last] || []).slice(0, r.i ?? undefined), ...r.v];
  }
  return root;
}
async function copilot({ home, days, found }) {
  for (const user of editorUser(home).filter((u) => !/Cursor|Windsurf|Antigravity|Trae|Kiro/.test(u))) {
    const dirs = [...ls(join(user, 'workspaceStorage')).map((d) => join(d, 'chatSessions')), join(user, 'globalStorage/emptyWindowChatSessions')];
    for (const f of dirs.flatMap((d) => ls(d)).filter((x) => /\.jsonl?$/.test(x))) {
      const s = vscodeChat(f); if (!s?.requests?.length) continue;
      for (const r of s.requests) {
        if (!r?.timestamp) continue;
        const meta = r.result?.metadata || {}, text = (r.response || []).filter((x) => typeof x?.value === 'string' && !x.kind).map((x) => x.value).join(' ');
        days.prompt({ ts: r.timestamp, text: r.message?.text || '', session: s.sessionId || f, project: dirname(f) });
        days.reply({ ts: r.timestamp, id: r.requestId, model: String(meta.resolvedModel || r.modelId || '').replace(/^copilot\//, ''), usage: { input_tokens: r.promptTokens || meta.promptTokens || 0, output_tokens: r.completionTokens || meta.outputTokens || 0 }, blocks: [{ type: 'text', text }, ...(meta.toolCallRounds || []).flatMap((x) => x.toolCalls || []).map((c) => call(c.id, c.name, c.arguments))] });
      }
    }
  }
  for (const f of walk(join(home, '.copilot/session-state'))) { // Copilot CLI
    const sid = basename(dirname(f)); let model;
    for await (const b of lines(f)) {
      const r = parse(b), d = r?.data || {}; if (!r) continue;
      if (d.context?.cwd) found.projects.add(d.context.cwd);
      model = d.newModel || d.selectedModel || d.model || model;
      if (r.type === 'user.message') days.prompt({ ts: r.timestamp, text: d.content || '', session: sid, project: sid });
      if (r.type === 'assistant.message') days.reply({ ts: r.timestamp, id: d.messageId || r.id, model, usage: { output_tokens: d.outputTokens || 0 }, blocks: [{ type: 'text', text: d.content || '' }, ...(d.toolRequests || []).map((c) => call(c.toolCallId, c.name, c.arguments))] });
    }
  }
}

/** Cline, and Roo Code and Kilo Code which grew out of it. */
const cline = (ext) => async ({ home, days }) => {
  for (const t of editorUser(home).flatMap((u) => ls(join(u, 'globalStorage', ext, 'tasks')))) {
    const model = json(join(t, 'task_metadata.json'))?.model_usage?.at(-1)?.model_id; let n = 0;
    for (const m of json(join(t, 'ui_messages.json')) || []) {
      const kind = m.say || m.ask, id = `${basename(t)}${m.ts}${n++}`; if (!m.ts || m.partial) continue;
      if (['task', 'user_feedback'].includes(m.say) || (m.say === 'text' && n === 1)) days.prompt({ ts: m.ts, text: m.text || '', session: t, images: (m.images || []).length });
      else if (['text', 'completion_result'].includes(m.say)) days.reply({ ts: m.ts, id, model, blocks: [{ type: 'text', text: m.text || '' }] });
      else if (['tool', 'command', 'browser_action'].includes(kind)) { const a = parse(m.text || '') || {}; days.reply({ ts: m.ts, id, model, blocks: [call(id, kind === 'tool' ? a.tool || 'tool' : kind, kind === 'tool' ? { file_path: a.path } : { command: m.text })] }); }
      else if (m.say === 'api_req_started') { const a = parse(m.text || '') || {}; if (a.tokensOut) days.reply({ ts: m.ts, id, model, usage: { input_tokens: a.tokensIn || 0, output_tokens: a.tokensOut }, blocks: [] }); }
    }
  }
};

async function opencode({ home, days, found }) {
  const root = join(process.env.XDG_DATA_HOME || join(home, '.local/share'), 'opencode'), msgs = new Map();
  const msg = (id, sid, d, at) => msgs.set(id, { sid, role: d.role, at: d.time?.created || at, model: d.modelID || d.model?.modelID, usage: { input_tokens: d.tokens?.input || 0, output_tokens: d.tokens?.output || 0 }, cwd: d.path?.root || d.path?.cwd, parts: [] });
  const part = (mid, d) => msgs.get(mid)?.parts.push(d);
  for (const dir of ls(join(root, 'storage/message'))) for (const f of ls(dir)) { const d = json(f); if (d?.id) msg(d.id, d.sessionID, d); }
  for (const dir of ls(join(root, 'storage/part'))) for (const f of ls(dir)) { const d = json(f); if (d) part(d.messageID || basename(dir), d); }
  const db = join(root, 'opencode.db');
  if (existsSync(db)) {
    for (const r of await sql(db, "select json_object('id',id,'s',session_id,'at',time_created,'d',json(data)) from message")) msg(r.id, r.s, r.d, r.at);
    for (const r of await sql(db, "select json_object('m',message_id,'d',json_object('id',id,'type',json_extract(data,'$.type'),'text',substr(json_extract(data,'$.text'),1,20000),'synthetic',json_extract(data,'$.synthetic'),'tool',json_extract(data,'$.tool'),'input',json_object('command',json_extract(data,'$.state.input.command'),'file_path',json_extract(data,'$.state.input.filePath')))) from part where json_extract(data,'$.type') in ('text','tool')")) part(r.m, r.d);
  }
  for (const [id, m] of msgs) {
    if (m.cwd) found.projects.add(m.cwd);
    const text = m.parts.filter((p) => p.type === 'text' && !p.synthetic).map((p) => p.text).join('\n');
    if (m.role === 'user') days.prompt({ ts: m.at, text, session: m.sid, project: m.cwd });
    else days.reply({ ts: m.at, id, model: m.model, usage: m.usage, blocks: [{ type: 'text', text }, ...m.parts.filter((p) => p.type === 'tool').map((p, i) => call(p.id || id + i, p.tool, p.input || { command: p.state?.input?.command, file_path: p.state?.input?.filePath }))] });
  }
}

async function goose({ home, days }) {
  const db = join(process.env.XDG_DATA_HOME || join(home, '.local/share'), 'goose/sessions/sessions.db');
  for (const r of await sql(db, "select json_object('id',id,'s',session_id,'role',role,'at',created_timestamp,'c',json(content_json)) from messages")) {
    const c = Array.isArray(r.c) ? r.c : [], text = textOf(c), ts = r.at * (r.at < 1e11 ? 1000 : 1);
    if (r.role === 'user') { if (text) days.prompt({ ts, text, session: r.s }); }
    else days.reply({ ts, id: r.id, blocks: [{ type: 'text', text }, ...c.filter((x) => x.type === 'toolRequest').map((x) => call(x.id, String(x.toolCall?.value?.name || '').split('__').pop(), x.toolCall?.value?.arguments))] });
  }
}

/** Aider keeps a Markdown log in each project, with a date per session and no time per message. */
async function aider({ home, days, found }) {
  for (const dir of new Set([home, ...found.projects])) {
    const f = join(dir, '.aider.chat.history.md'); if (!existsSync(f) || lstatSync(f).isSymbolicLink()) continue;
    let ts = 0;
    for await (const b of lines(f)) {
      const l = b.toString('utf8'), at = /^# aider chat started at (\d{4}-\d\d-\d\d \d\d:\d\d:\d\d)/.exec(l);
      if (at) ts = +new Date(at[1].replace(' ', 'T'));
      else if (ts && l.startsWith('#### ') && !l.startsWith('#### /')) days.prompt({ ts: (ts += 1000), text: l.slice(5), session: dir + ts, project: dir });
    }
  }
}

async function continueDev({ home, days }) {
  for (const f of ls(join(home, '.continue/sessions')).filter((x) => x.endsWith('.json') && !x.endsWith('sessions.json'))) {
    const s = json(f), at = +new Date(s?.dateCreated) || lstatSync(f).mtimeMs; let i = 0;
    for (const h of s?.history || []) { const m = h.message || h, text = textOf(m.content), ts = at + i++ * 1000; if (m.role === 'user') days.prompt({ ts, text, session: f }); else if (m.role === 'assistant') days.reply({ ts, id: f + i, blocks: [{ type: 'text', text }] }); }
  }
}

/** Anything else: one JSON object per line. See references/import-format.md. */
export async function readImport(file, make) {
  let n = 0;
  for await (const b of lines(file)) {
    const r = parse(b); if (!r?.time || !r.role) continue;
    const agent = String(r.agent || 'Another agent').replace(/[^\p{L}\p{N} .+-]/gu, '').trim().slice(0, 24) || 'Another agent', days = make(agent), ts = typeof r.time === 'number' ? r.time * (r.time < 1e11 ? 1000 : 1) : r.time;
    if (r.role === 'user') days.prompt({ ts, text: String(r.text || ''), session: `${agent}${r.session || ''}`, project: r.project, images: +r.images || 0 });
    else days.reply({ ts, id: r.id || `${file}${n}`, model: r.model, usage: { input_tokens: +r.input_tokens || 0, output_tokens: +r.output_tokens || 0 }, blocks: [{ type: 'text', text: String(r.text || '') }, ...(Array.isArray(r.tools) ? r.tools : []).map((t, i) => call(`${file}${n}${i}`, String(t), {}))] });
    n++;
  }
  return n;
}

export const AGENTS = {
  Codex: codex,
  Cursor: cursor,
  'Gemini CLI': gemini('.gemini'),
  'GitHub Copilot': copilot,
  OpenCode: opencode,
  Cline: cline('saoudrizwan.claude-dev'),
  'Roo Code': cline('rooveterinaryinc.roo-cline'),
  'Kilo Code': cline('kilocode.kilo-code'),
  'Qwen Code': gemini('.qwen'),
  'Factory Droid': messageLog('.factory/sessions'),
  Pi: messageLog('.pi/agent/sessions', '.omp/agent/sessions'),
  Goose: goose,
  Continue: continueDev,
  Aider: aider,
};
