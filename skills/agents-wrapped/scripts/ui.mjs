// How the command looks in a terminal: a small waveform banner, steps that tick off, bars that fill in place and a
// tidy list at the end. When the output goes to an agent or a file, it stays plain text, one line at a time.
import { emitKeypressEvents } from 'node:readline';

export const tty = !!process.stderr.isTTY && !process.env.NO_COLOR && process.env.TERM !== 'dumb';
const paint = (code) => (s) => (tty ? `\x1b[${code}m${s}\x1b[0m` : String(s));
export const bold = paint('1'), dim = paint('2'), clay = paint('38;2;217;119;87'), olive = paint('38;2;120;140;93');
const err = (s) => process.stderr.write(s);
const SEASON = [[106, 155, 204], [203, 202, 219], [188, 209, 202], [120, 140, 93], [212, 162, 127], [217, 119, 87], [196, 102, 134], [235, 206, 206], [217, 119, 87], [212, 162, 127], [227, 218, 204], [106, 155, 204]];

/** A strip of the four seasons' colours under the name. Even on purpose: the real year is drawn later, once it has been read. */
export function banner() {
  if (!tty) return;
  const n = 36, bars = Array.from({ length: n }, (_, i) => { const [r, g, b] = SEASON[Math.floor((i / n) * 12)]; return `\x1b[38;2;${r};${g};${b}m▄`; }).join('');
  err(`\n  ${bars}\x1b[0m\n  ${bold('Agents Wrapped')}  ${dim('your year with coding agents, made on this computer')}\n\n`);
}

/** One step. Returns a function that fills its bar (0 to 1), and .done() to tick it off with how long it took. */
export function step(label) {
  const t0 = Date.now(); let last = -1;
  const draw = (k) => { const w = 24, f = Math.round(Math.min(1, k) * w); err(`\r  ${clay('◆')} ${label}  ${clay('█'.repeat(f))}${dim('░'.repeat(w - f))} ${String(Math.round(k * 100)).padStart(3)}%`); };
  if (!tty) err(`${label}\n`); else draw(0);
  let shown = -1; const fill = (k) => { const pc = Math.round(Math.min(1, k) * 100); if (tty) { if (pc !== shown) { shown = pc; draw(k); } } else if (k - last >= 0.25) { last = k; err(`  ${Math.round(k * 100)}%\n`); } };
  fill.done = (note = '') => { const s = ((Date.now() - t0) / 1000).toFixed(1); if (tty) err(`\r\x1b[2K  ${olive('✓')} ${label}${note ? dim('  ' + note) : ''} ${dim(s + 's')}\n`); else if (note) err(`  ${note}\n`); };
  return fill;
}

export const ok = (s) => err(tty ? `  ${olive('✓')} ${s}\n` : `${s}\n`);
export const info = (s) => err(tty ? `  ${dim('│')} ${s}\n` : `${s}\n`);


/** The things that were made, one per line, with the place each one is. */
export function summary(rows) {
  if (!tty || !rows.length) return;
  const w = Math.max(...rows.map(([n]) => n.length));
  err(`\n  ${bold('Made for you')}\n`); for (const [n, p] of rows) err(`  ${olive('✓')} ${n.padEnd(w)}  ${dim(p)}\n`); err('\n');
}

// Questions, drawn on a thin guide line. The one being asked is a diamond; answered ones fold to a single line.
// Only when a person is at the terminal: otherwise every question takes its default, so agents and scripts never wait.
export const live = () => !!process.stdin.isTTY && tty;
const line = dim('│');
function prompt(title, render, key) {
  return new Promise((done) => {
    const i = process.stdin; let rows = 0;
    const draw = (body, end) => { if (rows) err(`\x1b[${rows}A\x1b[J`); const s = `${end ? olive('◇') : clay('◆')} ${title}\n${body}`; err(s); rows = (s.match(/\n/g) || []).length; };
    const off = () => { i.off('keypress', on); i.setRawMode(false); i.pause(); };
    const on = (str, k = {}) => {
      if (k.ctrl && k.name === 'c') { off(); err(`\n${dim('Stopped. Nothing was made.')}\n`); process.exit(130); }
      const r = key(str, k); if (r === undefined) return draw(render(false), false);
      off(); draw(render(true, r), true); done(r);
    };
    emitKeypressEvents(i); i.setRawMode(true); i.resume(); i.on('keypress', on); draw(render(false), false);
  });
}

/** Free text. The hint always says what Enter does: keep what is filled in, or skip when it is empty and optional.
 *  example is shown greyed out while empty; note(v) is a live line under the answer, such as the folder that will be made. */
export function text(title, given = '', { allowEmpty = true, example = '', note = null } = {}) {
  if (!live()) return Promise.resolve(given);
  let v = given;
  const hint = () => (v ? `Enter keeps ${v}, or type over it` : allowEmpty ? 'Type it, or press Enter to skip' : 'Type it, then press Enter') + ' (Ctrl+U clears)';
  return prompt(title, (end) => end
    ? `${line} ${v ? v : dim('skipped')}\n${line}\n`
    : `${line} ${v}${clay('▌')}${!v && example ? dim(` e.g. ${example}`) : ''}\n${note && v ? `${line} ${dim(note(v))}\n` : ''}${dim(`└ ${hint()}`)}\n`, (str, k) => {
    if ((k.name === 'return' || k.name === 'enter')) return allowEmpty || v.trim() ? v.trim() : undefined;
    if (k.name === 'backspace') v = v.slice(0, -1); else if (k.name === 'escape' || (k.ctrl && k.name === 'u')) v = ''; else if (str && !k.ctrl && !k.meta && str >= ' ') v += str;
  });
}

/** One of a few choices, with the arrow keys. */
export function select(title, options, start = 0) {
  if (!live()) return Promise.resolve(start);
  let at = start;
  return prompt(title, (end, r) => (end ? `${line} ${dim(options[r].label)}\n${line}\n` : options.map((o, n) => `${line} ${n === at ? clay('●') : dim('○')} ${n === at ? bold(o.label) : o.label}${o.hint ? dim(`  ${o.hint}`) : ''}`).join('\n') + `\n${dim('└ ↑ ↓ to move, Enter to choose')}\n`), (str, k) => {
    if (k.name === 'up') at = (at + options.length - 1) % options.length; else if (k.name === 'down') at = (at + 1) % options.length; else if ((k.name === 'return' || k.name === 'enter')) return at;
  });
}

/** Several of a list, ticked with the space bar. At least one stays ticked, unless none is allowed. */
export function pick(title, options, { none = false } = {}) {
  const on = options.map((o) => o.on !== false);
  if (!live()) return Promise.resolve(on);
  let at = 0;
  return prompt(title, (end) => (end ? `${line} ${dim(options.filter((_, n) => on[n]).map((o) => o.label).join(', ') || 'none, skipped')}\n${line}\n` : options.map((o, n) => `${line} ${n === at ? clay('›') : ' '} ${on[n] ? olive('■') : dim('□')} ${on[n] ? o.label : dim(o.label)}${o.hint ? dim(`  ${o.hint}`) : ''}`).join('\n') + `\n${dim(`└ space to tick, a for all, Enter ${none ? 'to go on (none is fine)' : 'when done'}`)}\n`), (str, k) => {
    if (k.name === 'up') at = (at + options.length - 1) % options.length; else if (k.name === 'down') at = (at + 1) % options.length;
    else if (k.name === 'space') { on[at] = !on[at]; if (!none && !on.some(Boolean)) on[at] = true; } else if (str === 'a') on.fill(true); else if ((k.name === 'return' || k.name === 'enter')) return [...on];
  });
}

/** The year, as it really was: one bar for each few days, in the colours of the seasons. */
export function year(daily, line1) {
  if (!tty || !daily.length) return;
  const n = Math.min(60, daily.length), size = daily.length / n, sums = Array.from({ length: n }, (_, i) => daily.slice(Math.floor(i * size), Math.floor((i + 1) * size)).reduce((a, b) => a + b, 0)), most = Math.max(1, ...sums), rows = 4, cell = ' ▁▂▃▄▅▆▇█';
  const col = (i) => { const [r, g, b] = SEASON[Math.min(11, Math.floor((i / n) * 12))]; return `\x1b[38;2;${r};${g};${b}m`; };
  let out = '\n';
  for (let r = rows - 1; r >= 0; r--) out += `  ${sums.map((v, i) => { const h = Math.sqrt(v / most) * rows * 8 - r * 8; return col(i) + (h >= 8 ? '█' : h > 0 ? cell[Math.max(1, Math.round(h))] : ' '); }).join('')}\x1b[0m\n`;
  err(`${out}  ${dim('Jan'.padEnd(Math.floor(n / 2)) + 'Jul'.padEnd(Math.ceil(n / 2) - 3) + 'Dec')}\n  ${line1}\n\n`);
}
