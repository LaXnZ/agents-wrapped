// The setup questions, answered at a real (pseudo) terminal in a made up home, the way a person would.
// Needs python3 for the terminal; it is skipped on Windows, which has no pseudo terminal.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { makeHome } from './home.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url)), python = spawnSync('python3', ['--version']).status === 0, skip = process.platform === 'win32' || !python;
const logs = mkdtempSync(join(tmpdir(), 'wrapped-terminal-'));
const drive = (home, keys) => { const log = join(logs, `${Math.random().toString(36).slice(2)}.log`); const r = execFileSync('python3', [join(HERE, 'drive.py'), keys, '--no-video', '--no-open'], { env: { ...process.env, DRIVE_ENV: `HOME=${home};CLAUDE_CONFIG_DIR=${home}/.claude`, DRIVE_LOG: log }, encoding: 'utf8' }); return { code: Number(r.trim().split(' ').pop()), screen: existsSync(log) ? readFileSync(log, 'utf8') : '' }; };
const fresh = () => { const h = makeHome(); mkdirSync(join(h, 'Desktop'), { recursive: true }); return h; };
const shelf = (h) => readdirSync(join(h, 'Desktop')).filter((f) => f.startsWith('Agents Wrapped'));
const stats = (h) => JSON.parse(readFileSync(join(h, 'agents-wrapped', readdirSync(join(h, 'agents-wrapped')).find((f) => f.startsWith('stats-'))), 'utf8'));
const cfg = (h) => { try { return JSON.parse(readFileSync(join(h, '.claude', 'settings.json'), 'utf8')); } catch { return {}; } };
const all = 'enter|enter|enter|enter|enter|enter|enter|enter'; // name, older history, music, dates, agents, sessions, folder, ready

test('setup: the defaults make everything in a Desktop folder and change no settings', { skip }, () => {
  const h = fresh(), r = drive(h, all);
  assert.equal(r.code, 0, r.screen.slice(-1500)); assert.equal(shelf(h).length, 1); assert.ok(readdirSync(join(h, 'Desktop', shelf(h)[0])).some((f) => f.endsWith('.html')));
  assert.equal(cfg(h).cleanupPeriodDays, undefined);
});
test('setup: typing over the name, dates and the folder', { skip }, () => {
  let h = fresh(); assert.equal(drive(h, 'clear+Mia+enter|enter|enter|enter|enter|enter|enter|enter').code, 0); assert.equal(stats(h).name, 'Mia');
  h = fresh(); assert.equal(drive(h, 'enter|enter|enter|up+up+enter|clear+2025-03+enter|enter|enter|enter|enter').code, 0); assert.equal(stats(h).label, 'March 2025');
  h = fresh(); assert.equal(drive(h, 'enter|enter|enter|up+enter|clear+2025-03-02+enter|clear+2025-03-12+enter|enter|enter|enter|enter').code, 0); assert.equal(stats(h).label, '11 days');
  h = fresh(); assert.equal(drive(h, 'enter|enter|enter|enter|enter|enter|clear+~/MyWraps+enter|enter').code, 0); assert.equal(readdirSync(join(h, 'MyWraps')).length, 1);
});
test('setup: music and leaving an agent out', { skip }, () => {
  let h = fresh(); assert.equal(drive(h, 'enter|enter|down+down+enter|enter|enter|enter|enter|enter').code, 0); assert.equal(stats(h).music, 'none');
  const a = fresh(); drive(a, all); h = fresh(); assert.equal(drive(h, 'enter|enter|enter|enter|down+space+enter|enter|enter|enter').code, 0);
  assert.equal(stats(h).agents.length, stats(a).agents.length - 1);
});
test('setup: keeping sessions longer changes one setting, keeps the rest, and saves a copy', { skip }, () => {
  const h = fresh(); writeFileSync(join(h, '.claude', 'settings.json'), JSON.stringify({ model: 'opus' }));
  assert.equal(drive(h, 'enter|enter|enter|enter|enter|down+enter|enter|enter').code, 0);
  assert.deepEqual(cfg(h), { model: 'opus', cleanupPeriodDays: 400 }); assert.ok(existsSync(join(h, '.claude', 'settings.json.before-agents-wrapped')));
});
test('setup: stop here and ctrl+c make nothing', { skip }, () => {
  let h = fresh(), r = drive(h, 'enter|enter|enter|enter|enter|enter|enter|down+enter'); assert.equal(r.code, 0); assert.equal(shelf(h).length, 0);
  h = fresh(); r = drive(h, 'ctrlc'); assert.equal(r.code, 130); assert.equal(shelf(h).length, 0); assert.match(r.screen, /Nothing was made/);
});
