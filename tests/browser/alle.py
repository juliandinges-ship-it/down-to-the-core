# Runs all smoke tests, two at a time, and says honestly which ones failed (23.12.2026: a shell script had counted every test as passed).
# python3 tests/browser/alle.py [part of a name …]   (starts its own server on port 8765 unless one is running)
import subprocess, sys, os, glob, time, socket
from concurrent.futures import ThreadPoolExecutor
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(D))
def verdict(name, rc, out):
    bad = [l for l in out.splitlines() if l.startswith('Traceback') or ('PAGEERROR' in l and 'Testfehler' not in l) or 'FEHLGESCHLAGEN' in l]
    return ('Code %s' % rc) if rc else (bad[0][:160] if bad else '')
def run(f):
    n = os.path.basename(f)[:-3]; t = time.time()
    try: r = subprocess.run([sys.executable, f], cwd=ROOT, capture_output=True, text=True, timeout=300); rc, out = r.returncode, r.stdout + r.stderr
    except subprocess.TimeoutExpired as e: rc, out = 'Zeit abgelaufen', str(e.stdout or '')
    why = verdict(n, rc, out); print(('✗ ' if why else '✓ ') + '%-18s %4.0f s  %s' % (n, time.time() - t, why), flush=True)
    if why: print('   ' + '\n   '.join(out.strip().splitlines()[-6:])[:900], flush=True)
    return n, why
if __name__ == '__main__':
    fs = [f for f in sorted(glob.glob(D + '/smoke*.py')) if len(sys.argv) < 2 or any(a in f for a in sys.argv[1:])]
    s = socket.socket(); busy = s.connect_ex(('127.0.0.1', 8765)) == 0; s.close()
    srv = None if busy else subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    try:
        with ThreadPoolExecutor(2) as ex: res = list(ex.map(run, fs))
    finally:
        if srv: srv.terminate()
    bad = [n for n, w in res if w]; print('%d von %d bestanden%s' % (len(res) - len(bad), len(res), ', fehlgeschlagen: ' + ', '.join(bad) if bad else '')); sys.exit(1 if bad else 0)
