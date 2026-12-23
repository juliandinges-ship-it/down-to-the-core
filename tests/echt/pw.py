# Hilfen: startet das echte Spiel (echtes Babylon, Software-Renderer) und führt JS darin aus.
# Aufbau einmalig: tests/echt/aufbau.sh; dann:  from pw import S, fab
import json, time, os, glob, shutil, tempfile
from playwright.sync_api import sync_playwright
PORT = os.environ.get('SITE', '8790'); OUT = os.environ.get('BILDER', '/tmp/bilder/'); os.makedirs(OUT, exist_ok=True)
EXE = (sorted(glob.glob('/opt/pw-browsers/chromium-*/chrome-linux64/chrome')) + [None])[0]
class S:
    def __enter__(s):
        s.p = sync_playwright().start(); s.dir = tempfile.mkdtemp(prefix='chr_')
        s.ctx = s.p.chromium.launch_persistent_context(s.dir, executable_path=EXE, headless=True, viewport={'width': 1280, 'height': 720}, args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-first-run', '--mute-audio'])
        s.pg = s.ctx.pages[0]; s.pg.set_default_timeout(0); s.logs = []
        s.pg.on('console', lambda m: s.logs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
        s.pg.on('pageerror', lambda e: s.logs.append('PAGEERROR: ' + str(e)))
        return s
    def __exit__(s, *a):
        try: s.ctx.close()
        finally: s.p.stop(); shutil.rmtree(s.dir, ignore_errors=True)
    def js(s, code, arg=None): return s.pg.evaluate(code, arg)
    def shot(s, name):
        s.js('() => T.shot()'); path = OUT + name + '.jpg'; s.pg.screenshot(path=path, type='jpeg', quality=88); return path
    def new(s, settings=None, save=None, quality='mittel'):
        st = {'v': 3, 'quality': quality, 'dynRes': False, 'tutorial': True, 'tips': False, 'view': 'fp', 'viewHint': 1, 'showFps': False, 'sfx': False, 'music': False, 'menuWorld': False, 'lang': 'de', 'fov': 60, 'shadows': True}
        st.update(settings or {}); url = f'http://localhost:{PORT}/index.html?dev'
        s.pg.goto(url)
        s.js("([st, save]) => { localStorage.clear(); localStorage.setItem('dttc_settings', JSON.stringify(st)); if (save) localStorage.setItem('dttc_save_v1', save); }", [st, save])
        s.pg.goto(url); b = '.cont' if save else '.newg'
        s.pg.wait_for_selector(b, timeout=60000); s.pg.click(b); t = time.time()
        while time.time() - t < 240:
            time.sleep(1)
            if s.js("() => !!(window.__dttc && window.__loopCb && document.querySelector('.clickplay'))"): break
        else: raise SystemExit('nicht geladen: ' + json.dumps(s.logs[-8:]))
        s.js("() => { T.frame(2); document.querySelector('.clickplay').click(); T.frame(3); }"); return time.time() - t
def fab(s):
    s.js("""async () => { await new Promise((r) => { const e = document.createElement('script'); e.src = 'bjs/fab.js?' + Date.now(); e.onload = r; document.head.appendChild(e); });
      const I = (m) => import(new URL('src/' + m + '.js', location.href).href); F.L = await I('game/logistics'); F.ports = F.L.ports; F.K = await I('data/catalog'); F.HB = await I('game/hitbox'); F.SR = await I('game/srad'); F.R = await I('game/rails'); F.BR = await I('game/bauregeln'); F.GA = await I('game/gleisabstand'); F.SC = await I('game/schacht'); F.BU = await I('game/building'); F.GE = await I('world/generator');
      const u = window.__dttc.ui, o = u.toast.bind(u); T.toasts = []; u.toast = (m, k, ms) => { if (m) T.toasts.push([Math.round(T.t * 10) / 10, m, k || '']); return o(m, k, ms); }; F.rich(); }""")
