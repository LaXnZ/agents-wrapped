// Makes the video and the pictures. It opens the finished page in a hidden window of a browser that is already on
// the computer, asks the page to draw them, and hands back the files. The window is cut off from the internet.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const ls = (d) => { try { return readdirSync(d); } catch { return []; } };
/** Browsers that can do it, best first. Playwright's own copy counts too. */
export function browsers(env = process.env, system = process.platform) {
  const home = homedir(), list = [env.CHROME_PATH];
  if (system === 'darwin') for (const n of ['Google Chrome', 'Microsoft Edge', 'Brave Browser', 'Chromium', 'Google Chrome Beta', 'Google Chrome Canary', 'Vivaldi']) for (const d of ['/Applications', join(home, 'Applications')]) list.push(join(d, `${n}.app/Contents/MacOS/${n}`));
  else if (system === 'win32') for (const n of ['Google/Chrome', 'Microsoft/Edge', 'BraveSoftware/Brave-Browser', 'Chromium']) for (const d of [env.ProgramFiles, env['ProgramFiles(x86)'], env.LOCALAPPDATA]) list.push(d && join(d, n, 'Application', `${{ 'Microsoft/Edge': 'msedge', 'BraveSoftware/Brave-Browser': 'brave' }[n] || 'chrome'}.exe`));
  else for (const n of ['google-chrome-stable', 'google-chrome', 'microsoft-edge', 'brave-browser', 'chromium', 'chromium-browser']) for (const d of (env.PATH || '').split(':')) list.push(d && join(d, n));
  const own = { darwin: join(home, 'Library/Caches/ms-playwright'), win32: join(env.LOCALAPPDATA || home, 'ms-playwright') }[system] || join(home, '.cache/ms-playwright');
  for (const v of ls(own).filter((x) => /^chromium-\d+$/.test(x)).sort().reverse()) for (const d of ls(join(own, v)).filter((x) => x.startsWith('chrome-'))) {
    const at = join(own, v, d); list.push(join(at, 'chrome'), join(at, 'chrome.exe')); for (const a of ls(at).filter((x) => x.endsWith('.app'))) for (const x of ls(join(at, a, 'Contents/MacOS'))) list.push(join(at, a, 'Contents/MacOS', x));
  }
  return [...new Set(list.filter((p) => p && existsSync(p)))];
}

/** Opens the page with one browser and returns { video, music, seconds, track, pictures: [[name, file]] }. `scratch` is an empty folder it may fill. */
export function film(browser, file, scratch, on = () => {}) {
  const b = spawn(browser, ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${scratch}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync', '--disable-background-networking', '--disable-component-update', '--disable-default-apps', '--password-store=basic', '--use-mock-keychain', '--mute-audio', '--host-resolver-rules=MAP * ~NOTFOUND', '--window-size=540,960', 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const waiting = new Map(); let id = 0, session, parts = [], fail; const over = new Promise((_, no) => (fail = no)); over.catch(() => {});
  const stop = (why) => { const e = new Error(why); for (const w of waiting.values()) w.no(e); waiting.clear(); fail(e); };
  const closed = new Promise((go) => { b.on('close', () => { stop('the browser closed'); go(); }); b.on('error', () => { stop('the browser did not start'); go(); }); }); b.stdio[3].on('error', () => {});
  // Messages are JSON with a zero byte between them.
  b.stdio[4].on('data', (d) => { let n; while ((n = d.indexOf(0)) >= 0) { parts.push(d.subarray(0, n)); d = d.subarray(n + 1); const m = JSON.parse(Buffer.concat(parts).toString()); parts = []; const w = waiting.get(m.id); if (w) { waiting.delete(m.id); m.error ? w.no(new Error(m.error.message)) : w.yes(m.result); } } if (d.length) parts.push(d); });
  const ask = (method, params = {}) => new Promise((yes, no) => { waiting.set(++id, { yes, no }); b.stdio[3].write(`${JSON.stringify({ id, method, params, ...(session && { sessionId: session }) })}\0`); });
  const run = async (expression) => { const r = await ask('Runtime.evaluate', { expression: `(async()=>{${expression}})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description?.split('\n')[0] || 'the page had a problem'); return r.result.value; };
  // Big files come over in pieces.
  const take = async () => { const out = [], size = await run('return made.size'); for (let i = 0; i < size; i += 3e6) out.push(Buffer.from(await run(`const r=new FileReader();return new Promise((y)=>{r.onload=()=>y(r.result.slice(r.result.indexOf(',')+1));r.readAsDataURL(made.slice(${i},${i + 3e6}))})`), 'base64')); return Buffer.concat(out); };
  const work = async () => {
    const { targetId } = await ask('Target.createTarget', { url: pathToFileURL(file).href }); session = (await ask('Target.attachToTarget', { targetId, flatten: true })).sessionId;
    for (let i = 0; !(await run("return document.readyState==='complete'&&typeof Film==='object'")); i++) { if (i > 100) throw new Error('the page did not open'); await new Promise((r) => setTimeout(r, 100)); }
    const names = await run('await Film.ready();globalThis.shots=Film.pictures();return shots.map((s)=>s[0])'), pictures = [];
    for (const [i, n] of names.entries()) { await run(`globalThis.made=await new Promise((y)=>shots[${i}][1].toBlob(y,'image/png'))`); pictures.push([n, await take()]); }
    let track = null; try { await run('globalThis.made=await Film.track()'); track = await take(); } catch {}
    if (!(await run('return Film.able()'))) return { pictures, track };
    const tick = setInterval(() => run('return globalThis.far||0').then(on, () => {}), 1000);
    try { const v = await run('const f=await Film.make((k)=>{globalThis.far=k});globalThis.made=f.file;return{music:f.music,seconds:f.seconds}'); return { pictures, track, ...v, video: await take() }; } finally { clearInterval(tick); }
  };
  const late = setTimeout(() => stop('it took too long'), 6 * 60000);
  return Promise.race([work(), over]).finally(async () => { clearTimeout(late); if (b.exitCode === null) b.kill(); await Promise.race([closed, new Promise((r) => setTimeout(r, 4000))]); });
}
