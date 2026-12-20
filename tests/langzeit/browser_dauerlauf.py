"""Browser-Dauerlauf mit der ECHTEN Babylon-Engine (Software-Grafik, Chromium/SwiftShader).
Spielt einen Spielstand mit laufenden Maschinen (TBM, Tunnelbagger, Schaufelradbagger, Handgrabung) viele Bilder lang und misst
alle 100 Bilder: JS-Speicher, Anzahl Meshes/Materialien/Texturen/Lichter, Draw Calls, DOM-Knoten, Bildzeit, Fehler.
FPS sind im Testsystem bedeutungslos (keine Grafikkarte); gemessen wird, ob etwas über die Zeit WÄCHST.

Vorbereitung:  mkdir -p /tmp/bjs && cd /tmp/bjs && npm init -y && npm i babylonjs@9.38.1 babylonjs-materials@9.38.1 babylonjs-loaders@9.38.1
               python3 -m http.server 8765      (im Repo-Ordner, im Hintergrund)
               START_SAVE=/tmp/lz/start.json DAYS=0.01 node --expose-gc tests/langzeit/langzeit.mjs   (erzeugt den Start-Spielstand)
Aufruf:        FRAMES=3000 SAVE=/tmp/lz/start.json python3 -I tests/langzeit/browser_dauerlauf.py
"""
import asyncio, json, os, sys, time
from playwright.async_api import async_playwright

BJS = os.environ.get('BJS', '/tmp/bjs/node_modules')
FRAMES = int(os.environ.get('FRAMES', 3000))
SAVE = os.environ.get('SAVE', '/tmp/lz/start.json')
QUAL = os.environ.get('QUALITY', 'niedrig')
URL = os.environ.get('URL', 'http://localhost:8765/index.html?dev')
OUT = os.environ.get('OUT', '')
STEP = 20            # Bilder je Auswertungsaufruf
EVERY = 100          # Messpunkt alle ... Bilder

PATCH = """
;(function(){ const E = BABYLON.Engine.prototype;
  E.runRenderLoop = function(cb){ window.__loopCb = cb; window.__engine = this; };
  E.stopRenderLoop = function(){};
  E.getDeltaTime = function(){ return window.__dtms || 50; };
})();
"""
FILES = {
    'https://cdn.babylonjs.com/v9.38.1/babylon.js': BJS + '/babylonjs/babylon.js',
    'https://cdn.babylonjs.com/v9.38.1/materialsLibrary/babylonjs.materials.min.js': BJS + '/babylonjs-materials/babylonjs.materials.min.js',
    'https://cdn.babylonjs.com/v9.38.1/loaders/babylonjs.loaders.min.js': BJS + '/babylonjs-loaders/babylonjs.loaders.min.js',
}

METRICS = """() => {
  const d = window.__dttc, e = window.__engine, sc = e.scenes[0];
  if (window.gc) window.gc();
  const m = performance.memory ? performance.memory.usedJSHeapSize / 1048576 : -1;
  const tb = d.state.placed.find(p => p.t === 'tbm'), sr = d.state.placed.find(p => p.t === 'srad_a'), bg = d.state.placed.find(p => p.t === 'bagger');
  return {
    heap: +m.toFixed(1), meshes: sc.meshes.length, active: sc.getActiveMeshes().length, mats: sc.materials.length, tex: sc.textures.length, lights: sc.lights.length,
    dc: e._drawCalls ? e._drawCalls.current : -1, dom: document.getElementsByTagName('*').length, pages: d.grid.pages.size,
    day: d.state.day, minute: Math.round(d.state.minute), money: Math.round(d.state.money), placed: d.state.placed.length, cave: Object.keys(d.state.cave || {}).length,
    tbm: tb ? Math.round(-tb.y) : null, srLay: sr ? sr.lay : null, bgU: bg ? bg.u : null, maxDepth: Math.round(d.state.stats.maxDepth || 0),
    log: (window.__dttcLog || []).length, geoms: e.getLoadedTexturesCache ? e.getLoadedTexturesCache().length : -1,
  };
}"""


async def main():
    save = open(SAVE).read()
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
                                          '--enable-precise-memory-info', '--js-flags=--expose-gc'])
        pg = await b.new_page(viewport={'width': 640, 'height': 360})
        pg.set_default_timeout(0)
        logs = []
        pg.on('console', lambda m: logs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
        pg.on('pageerror', lambda e: logs.append('PAGEERROR: ' + str(e)))

        async def route(r):
            url = r.request.url
            for k, f in FILES.items():
                if url.startswith(k):
                    body = open(f, encoding='utf-8').read()
                    if k.endswith('/babylon.js'):
                        body += PATCH
                    return await r.fulfill(body=body, content_type='application/javascript')
            return await r.fulfill(body='', content_type='application/javascript')
        await pg.route('https://cdn.babylonjs.com/**', route)
        settings = json.dumps({'v': 3, 'quality': QUAL, 'dynRes': False, 'tutorial': False, 'tips': False, 'view': 'fp', 'viewHint': 1, 'showFps': False,
                               'sfx': False, 'music': False, 'caveins': True})
        await pg.add_init_script("localStorage.setItem('dttc_settings', %s); localStorage.setItem('dttc_save_v1', %s); window.__dtms = 50;" % (json.dumps(settings), json.dumps(save)))
        await pg.goto(URL)
        await pg.wait_for_selector('.cont', timeout=60000)
        await pg.click('.cont')
        for _ in range(240):   # warten, bis das Spiel gebaut ist (alle 2 s nachsehen)
            await pg.wait_for_timeout(2000)
            if await pg.evaluate('() => !!(window.__dttc && window.__loopCb)'): break
        else:
            print('Spiel wurde nicht fertig geladen:', logs[-10:]); await b.close(); return
        # Overlay weg, „Spielen“ vortäuschen (Zeiger-Sperre gibt es im Testsystem nicht), Bildschirm klein halten
        await pg.evaluate("() => { const o = document.getElementById('overlay'); if (o) o.style.display = 'none'; const c = document.querySelector('.clickplay'); if (c) c.style.display = 'none'; window.__dttc.ui.close(); window.__dttc.input.plocked = true; }")
        # Maschinen einschalten (wie ein Spieler es täte)
        await pg.evaluate("""() => { const d = window.__dttc; d.state.placed.forEach((p, i) => { if (p.t === 'tbm' && !p.on) d.game.dispatch({ type: 'tbmToggle', index: i }); if (p.t === 'srad_a' && !p.on) d.game.dispatch({ type: 'sradToggle', index: i }); if (p.t === 'bagger' && !p.on) d.game.dispatch({ type: 'baggerToggle', index: i }); }); }""")
        print('Zustand vor dem Lauf: locked =', await pg.evaluate('() => [window.__dttc.input.locked, window.__dttc.ui.isOpen(), window.__dttc.input.plocked, window.__dttc.input.padMode]'))
        rows = []
        t_start = time.time()
        f = 0
        base = await pg.evaluate(METRICS); base['f'] = 0; base['ms'] = 0; rows.append(base)
        print('Start:', json.dumps(base))
        acc = 0.0
        while f < FRAMES:
            ms = await pg.evaluate("(n) => { const t0 = performance.now(); for (let i = 0; i < n; i++) window.__loopCb(); return performance.now() - t0; }", STEP)
            acc += ms; f += STEP
            if f % EVERY == 0:
                m = await pg.evaluate(METRICS); m['f'] = f; m['ms'] = round(acc / EVERY, 1); acc = 0.0; rows.append(m)
                print(f"  Bild {f:5d}: Heap {m['heap']:6.1f} MB · Meshes {m['meshes']} (aktiv {m['active']}) · Mat {m['mats']} · Tex {m['tex']} · DC {m['dc']} · DOM {m['dom']} · Seiten {m['pages']} · Zellen {m['cave']} · Teile {m['placed']} · TBM {m['tbm']} m · SR-Ebene {m['srLay']} · {m['ms']} ms/Bild · {time.time() - t_start:.0f} s", flush=True)
        errs = await pg.evaluate("() => (window.__dttcLog || []).slice(-20)")
        print('Spielfehler-Protokoll (window.__dttcLog):', json.dumps(errs)[:1500])
        bad = [l for l in logs if 'error' in l.lower() or 'PAGEERROR' in l]
        print('Konsolenfehler:', len(bad)); [print('  ', l[:400]) for l in bad[:10]]
        if OUT:
            json.dump({'frames': FRAMES, 'quality': QUAL, 'rows': rows, 'errors': bad[:50], 'log': errs}, open(OUT, 'w'), indent=1)
        await pg.screenshot(path=(OUT or '/tmp/lz/browser') + '.png') if True else None
        await b.close()

asyncio.run(main())
