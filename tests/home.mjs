// Builds a pretend home folder with every agent's history in it. Every private thing contains the word
// ZEBRA, so a test can search the output for it.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { deflateRawSync } from 'node:zlib';

export const hasSqlite = (() => { try { execFileSync('sqlite3', ['--version'], { stdio: 'ignore' }); return true; } catch { return false; } })();
const Y = 2025, at = (day, min = 0) => new Date(Y, 2, day, 10, min).toISOString(), ms = (day, min) => +new Date(at(day, min));
const L = (a) => a.map((x) => JSON.stringify(x)).join('\n') + '\n';
// Secrets people paste by accident. Each one has ZEBRA in it, and the shapes are checked on their own too.
export const SECRETS = ['sk-ant-api03-ZEBRAkey0123456789abcdef', 'ghp_ZEBRA0123456789abcdefABCDEFghij', 'AKIAZEBRA12345678901', 'password=ZEBRAhunter2', '-----BEGIN OPENSSH PRIVATE KEY----- ZEBRAb3BlbnNzaC1rZXk', 'DATABASE_URL=postgres://admin:ZEBRApass@db.internal:5432/app', 'zebra.person@example.com'];
const SAY = `please make sure the ZEBRA-login page is proeprly fixed /Users/ZEBRA/secret.ts https://ZEBRA.example here is my .env ${SECRETS.join(' ')}\n\`\`\`js\nconst ZEBRA_TOKEN = "${SECRETS[1]}";\n\`\`\``;

export function makeHome() {
  const home = mkdtempSync(join(tmpdir(), 'wrapped-home-')), put = (p, t) => { const f = join(home, p); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, t); };
  const sql = (p, q) => { if (!hasSqlite) return; mkdirSync(dirname(join(home, p)), { recursive: true }); execFileSync('sqlite3', [join(home, p)], { input: q }); };

  // Claude Code: 10 prompts in the history. Sessions exist for one day only, with a reply split over two lines.
  put('.claude/history.jsonl', L([...Array.from({ length: 10 }, (_, i) => ({ display: SAY + (i ? '' : ' [Image #1]'), pastedContents: {}, timestamp: ms(1 + i), project: '/Users/ZEBRA/project', sessionId: 's' + i })), { display: '/clear ', timestamp: ms(3), sessionId: 's2' }]));
  const reply = (id, block, u) => ({ parentUuid: null, isSidechain: false, message: { id, model: 'claude-opus-5-5', role: 'assistant', content: [block], usage: { input_tokens: 10, output_tokens: 20 } }, type: 'assistant', uuid: u, timestamp: at(10, 1), sessionId: 's9', cwd: '/Users/ZEBRA/project' });
  put('.claude/projects/-Users-ZEBRA-project/s9.jsonl', L([
    { type: 'ai-title', aiTitle: 'ZEBRA', sessionId: 's9' },
    { parentUuid: null, type: 'user', message: { role: 'user', content: SAY }, uuid: 'u1', timestamp: at(10), sessionId: 's9' },
    reply('m1', { type: 'text', text: 'You’re absolutely right about ZEBRA.' }, 'a1'), reply('m1', { type: 'tool_use', id: 't1', name: 'Edit', input: { file_path: '/ZEBRA/a.ts' } }, 'a2'),
    reply('m2', { type: 'tool_use', id: 't2', name: 'mcp__ZEBRA__thing', input: {} }, 'a3'), reply('m3', { type: 'tool_use', id: 't3', name: 'Bash', input: { command: 'git commit -m ZEBRA' } }, 'a4'),
    { parentUuid: 'x', type: 'user', message: { role: 'user', content: [{ type: 'text', text: '[Request interrupted by user]' }] }, uuid: 'u2', timestamp: at(10, 2), sessionId: 's9' },
    // A session that isn't in the history, as other apps built on Claude Code write them.
    { parentUuid: null, type: 'user', message: { role: 'user', content: SAY }, uuid: 'u3', timestamp: at(11), sessionId: 'other', cwd: '/Users/ZEBRA/two' },
    { parentUuid: null, type: 'user', isMeta: true, message: { role: 'user', content: 'not typed' }, uuid: 'u4', timestamp: at(11), sessionId: 'other' },
  ]) + '{broken json\n');
  put('.claude/stats-cache.json', JSON.stringify({ dailyActivity: [{ date: `${Y}-03-02`, messageCount: 40, toolCallCount: 5 }], dailyModelTokens: [{ date: `${Y}-03-02`, tokensByModel: { 'claude-sonnet-4-5-20250929': 900 } }] }));

  put('.codex/sessions/2025/03/04/rollout-ZEBRA.jsonl', L([
    { timestamp: at(4), type: 'session_meta', payload: { id: 'c1', cwd: '/Users/ZEBRA/codex' } }, { timestamp: at(4), type: 'turn_context', payload: { model: 'gpt-5.3-codex' } },
    { timestamp: at(4, 1), type: 'event_msg', payload: { type: 'user_message', message: SAY } }, { timestamp: at(4, 1), type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'a copy' }] } },
    { timestamp: at(4, 2), type: 'response_item', payload: { type: 'function_call', name: 'shell', call_id: 'k1', arguments: '{"command":"ls ZEBRA"}' } }, { timestamp: at(4, 3), type: 'response_item', payload: { type: 'message', role: 'assistant', id: 'r1', content: [{ type: 'output_text', text: 'done ZEBRA' }] } },
  ]));
  put('.codex/history.jsonl', L([{ session_id: 'c1', ts: ms(4, 1) / 1000, text: SAY }, { session_id: 'old', ts: ms(5) / 1000, text: SAY }]));
  put('.gemini/tmp/abc/chats/session-1.json', JSON.stringify({ sessionId: 'g1', messages: [{ id: '1', timestamp: at(5), type: 'user', content: SAY }, { id: '2', timestamp: at(5, 1), type: 'gemini', content: 'ok ZEBRA', model: 'gemini-2.5-pro', tokens: { input: 5, output: 6 }, toolCalls: [{ id: 'q', name: 'read_file', args: {} }] }] }));
  put('.gemini/tmp/abc/logs.json', JSON.stringify([{ sessionId: 'g1', messageId: 0, type: 'user', message: SAY, timestamp: at(5) }, { sessionId: 'g0', messageId: 0, type: 'user', message: SAY, timestamp: at(6) }]));
  put('.qwen/tmp/abc/logs.json', JSON.stringify([{ sessionId: 'q1', messageId: 0, type: 'user', message: SAY, timestamp: at(6) }]));
  put('.factory/sessions/f1.jsonl', L([{ type: 'session_start', id: 'f1', title: 'ZEBRA' }, { type: 'message', id: '1', timestamp: at(7), message: { role: 'user', content: [{ type: 'text', text: '<system-reminder>not typed</system-reminder>' }, { type: 'text', text: SAY }] } }, { type: 'message', id: '2', timestamp: at(7, 1), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'z', content: 'ZEBRA' }] } }, { type: 'message', id: '3', timestamp: at(7, 1), message: { role: 'assistant', content: [{ type: 'tool_use', id: 'z', name: 'Execute', input: { command: 'ls' } }] } }]));
  put('.pi/agent/sessions/x/p1.jsonl', L([{ type: 'session', id: 'p1', cwd: '/Users/ZEBRA/pi' }, { type: 'message', id: '1', timestamp: at(8), message: { role: 'user', content: SAY } }, { type: 'message', id: '2', timestamp: at(8, 1), message: { role: 'assistant', model: 'zebra-private-70b', content: [{ type: 'toolCall', id: 'w', name: 'write', arguments: { path: 'ZEBRA.py' } }] } }]));
  put('.copilot/session-state/h1/events.jsonl', L([{ type: 'session.start', timestamp: at(9), data: { context: { cwd: '/Users/ZEBRA/cp' } } }, { type: 'user.message', timestamp: at(9), data: { content: SAY } }, { type: 'assistant.message', timestamp: at(9, 1), data: { messageId: 'a', content: 'ZEBRA', toolRequests: [{ toolCallId: 'b', name: 'grep', arguments: {} }] } }]));
  const code = '.config/Code/User/';
  put(code + 'workspaceStorage/w1/chatSessions/one.json', JSON.stringify({ sessionId: 'v1', requests: [{ requestId: 'r1', timestamp: ms(12), modelId: 'copilot/gpt-4o', message: { text: SAY }, response: [{ value: 'ZEBRA answer' }], result: { metadata: {} } }] }));
  put(code + 'workspaceStorage/w1/chatSessions/two.jsonl', L([{ kind: 0, v: { sessionId: 'v2', requests: [] } }, { kind: 2, k: ['requests'], v: [{ requestId: 'r2', timestamp: ms(13), message: { text: SAY }, response: [] }] }, { kind: 1, k: ['requests', 0, 'modelId'], v: 'copilot/claude-sonnet-4' }, { kind: 1, k: ['__proto__', 'zebra'], v: 'ZEBRA' }]));
  for (const [ext] of [['saoudrizwan.claude-dev'], ['rooveterinaryinc.roo-cline'], ['kilocode.kilo-code']]) put(`${code}globalStorage/${ext}/tasks/1/ui_messages.json`, JSON.stringify([{ ts: ms(14), type: 'say', say: 'task', text: SAY }, { ts: ms(14, 1), type: 'say', say: 'text', text: 'ok ZEBRA' }, { ts: ms(14, 2), type: 'ask', ask: 'tool', text: '{"tool":"editedExistingFile","path":"ZEBRA.ts"}' }, { ts: ms(14, 3), type: 'say', say: 'user_feedback', text: SAY }]));
  put('.local/share/opencode/storage/message/o1/m1.json', JSON.stringify({ id: 'm1', sessionID: 'o1', role: 'user', time: { created: ms(15) } }));
  put('.local/share/opencode/storage/part/m1/p1.json', JSON.stringify({ id: 'p1', messageID: 'm1', type: 'text', text: SAY }));
  put('.continue/sessions/n1.json', JSON.stringify({ sessionId: 'n1', dateCreated: at(16), history: [{ message: { role: 'user', content: SAY } }, { message: { role: 'assistant', content: 'ZEBRA' } }] }));
  put('.aider.chat.history.md', `\n# aider chat started at ${Y}-03-17 10:00:00\n\n#### ${SAY}\nZEBRA\n#### /exit\n`);
  sql('.config/Cursor/User/globalStorage/state.vscdb', `create table cursorDiskKV(key text,value blob);insert into cursorDiskKV values('bubbleId:c:1','${JSON.stringify({ type: 1, createdAt: at(18), text: SAY, modelInfo: { modelName: 'claude-4.5-sonnet-thinking' } })}'),('bubbleId:c:2','${JSON.stringify({ type: 2, createdAt: at(18, 1), text: 'ZEBRA', tokenCount: { inputTokens: 1, outputTokens: 2 } })}'),('bubbleId:c:3','${JSON.stringify({ type: 2, createdAt: at(18, 2), text: '', toolFormerData: { name: 'search_replace', rawArgs: '{"file_path":"/ZEBRA/x.css"}' } })}');`);
  sql('.local/share/opencode/opencode.db', `create table message(id text,session_id text,time_created integer,data text);create table part(id text,message_id text,session_id text,data text);insert into message values('d1','o2',${ms(19)},'{"role":"user","time":{"created":${ms(19)}}}'),('d2','o2',${ms(19, 1)},'{"role":"assistant","modelID":"claude-opus-5","time":{"created":${ms(19, 1)}},"tokens":{"input":1,"output":2}}');insert into part values('e1','d1','o2','{"type":"text","text":${JSON.stringify(SAY)}}'),('e2','d2','o2','{"type":"tool","tool":"bash","state":{"input":{"command":"git commit -m ZEBRA"}}}');`);
  sql('.local/share/goose/sessions/sessions.db', `create table messages(id integer,session_id text,role text,content_json text,created_timestamp integer);insert into messages values(1,'x','user','[{"type":"text","text":${JSON.stringify(SAY)}}]',${ms(20) / 1000});`);

  // Exports.
  const claude = JSON.stringify([{ uuid: 'k', name: 'ZEBRA', chat_messages: [{ uuid: '1', sender: 'human', created_at: at(21), text: SAY, files: [{}] }, { uuid: '2', sender: 'assistant', created_at: at(21, 1), content: [{ type: 'text', text: 'ZEBRA' }] }] }]);
  const name = Buffer.from('conversations.json'), raw = Buffer.from(claude), z = deflateRawSync(raw), loc = Buffer.alloc(30), cen = Buffer.alloc(46), end = Buffer.alloc(22);
  loc.writeUInt32LE(0x04034b50); loc.writeUInt16LE(8, 8); loc.writeUInt32LE(z.length, 18); loc.writeUInt32LE(raw.length, 22); loc.writeUInt16LE(name.length, 26);
  cen.writeUInt32LE(0x02014b50); cen.writeUInt16LE(8, 10); cen.writeUInt32LE(z.length, 20); cen.writeUInt32LE(raw.length, 24); cen.writeUInt16LE(name.length, 28);
  end.writeUInt32LE(0x06054b50); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10); end.writeUInt32LE(46 + name.length, 12); end.writeUInt32LE(30 + name.length + z.length, 16);
  put('Downloads/claude.zip', Buffer.concat([loc, name, z, cen, name, end]));
  put('Downloads/gpt/conversations.json', JSON.stringify([{ id: 'w', title: 'ZEBRA', mapping: { a: { message: { id: '1', author: { role: 'user' }, create_time: ms(22) / 1000, content: { parts: [SAY] } } }, b: { message: { id: '2', author: { role: 'assistant' }, create_time: ms(22, 1) / 1000, metadata: { model_slug: 'gpt-4o' }, content: { parts: ['ZEBRA'] } } } } }]));
  put('Downloads/other.jsonl', L([{ time: at(23), role: 'user', agent: 'Amp <b>', text: SAY }, { time: at(23, 1), role: 'assistant', agent: 'Amp <b>', model: 'grok-code-fast-1', tools: ['bash'], text: 'ZEBRA' }]));
  return home;
}
