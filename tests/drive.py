import os, pty, sys, time, select
# Drives the setup at a real (pseudo) terminal, the way a person would: it waits for each question, then presses keys.
# Usage: python3 drive.py 'enter|down+enter|...' <arguments for wrapped.mjs>. Keys for one question are joined with +.
# DRIVE_ENV holds extra environment as KEY=value;KEY=value, DRIVE_LOG where to save what was on screen.
keys = [k.encode().decode('unicode_escape') for k in sys.argv[1].split('|')]
env = dict(os.environ, **dict(kv.split('=', 1) for kv in os.environ.get('DRIVE_ENV', '').split(';') if kv))
pid, fd = pty.fork()
if pid == 0:
    os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
    os.execvpe('node', ['node', 'skills/agents-wrapped/scripts/wrapped.mjs', *sys.argv[2:]], env)
out = b''; k = 0; seen = 0; t0 = time.time()
while time.time() - t0 < 90:
    r, _, _ = select.select([fd], [], [], 0.3)
    if r:
        try: d = os.read(fd, 65536)
        except OSError: break
        if not d: break
        out += d
    done_ = out.count('◇'.encode()); tail = out[out.rfind('◇'.encode()):] if done_ else out
    if k < len(keys) and done_ >= k and '└'.encode() in tail and len(out) != seen:
        time.sleep(0.35); seen = len(out)
        for ch in keys[k].split('+'):  # several keys for one question, e.g. down+down+enter
            os.write(fd, {'up': '\x1b[A', 'down': '\x1b[B', 'space': ' ', 'enter': '\r', 'ctrlc': '\x03', 'bs': '\x7f', 'clear': '\x15'}.get(ch, ch).encode()); time.sleep(0.08)
        k += 1
open(os.environ.get('DRIVE_LOG', sys.argv[0].replace('drive.py', 'pty.log')), 'wb').write(out)
import signal
for _ in range(30):
    w, st = os.waitpid(pid, os.WNOHANG)
    if w: break
    time.sleep(0.2)
else:
    os.kill(pid, signal.SIGKILL); w, st = os.waitpid(pid, 0); print('exit timeout'); sys.exit(0)
try: print('exit', os.waitstatus_to_exitcode(st))
except Exception as e: print('exit ?', e)
