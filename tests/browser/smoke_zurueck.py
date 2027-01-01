# Rückgängig-Taste mit echtem Tastendruck: bauen, Hinweis in der Leiste, Z, Meldung; Skills mit echten Werten
import asyncio, os, json
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)) + '/'
STUB = open(D + 'stub.js').read()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 1280, 'height': 800})
        logs = []
        pg.on('console', lambda m: logs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
        pg.on('pageerror', lambda e: logs.append('PAGEERROR: ' + str(e)))
        async def route(r):
            await r.fulfill(body=STUB if 'babylon.js' in r.request.url else '', content_type='application/javascript')
        await pg.route('**/lib/babylon/**', route)
        await pg.add_init_script("localStorage.setItem('dttc_save_v1', " + json.dumps(open(D + 'save_rail.json').read()) + ")")
        await pg.goto('http://localhost:8765/index.html?dev')
        await pg.wait_for_selector('.cont', timeout=20000); await pg.click('.cont'); await pg.wait_for_timeout(6000)
        await pg.click('.clickplay'); await pg.wait_for_timeout(300)
        await pg.evaluate("() => { const g = window.__dttc.game, S = g.s; S.held && g.dispatch({ type: 'slot', i: S.slots.findIndex((q) => q && q.c === S.held) }); }")   # Dose an den Gürtel: Bauen geht nur mit freien Händen
        # fake pointer lock (headless browsers cannot lock the mouse)
        await pg.evaluate("() => { Object.defineProperty(document, 'pointerLockElement', { get: () => document.getElementById('c'), configurable: true }); document.dispatchEvent(new Event('pointerlockchange')); }")
        await pg.wait_for_timeout(200)
        out = {}
        async def key(k, wait=250):
            await pg.keyboard.press(k); await pg.wait_for_timeout(wait)
        st = "window.__dttc.state"; B = "window.__dttc.builder"
        n = lambda: pg.evaluate(f"() => [{st}.placed.length, {B}.objs.length, Math.round({st}.money * 100)]")
        await pg.evaluate(f"() => {{ {st}.money = 100000; {st}.items = {{}}; {B}.select('generator'); {B}.toggle(true); }}"); await pg.wait_for_timeout(300)
        out['vorher'] = await n()
        out['gebaut'] = await pg.evaluate("() => { const g = window.__dttc.game; return [g.dispatch({ type: 'place', item: 'generator', x: 24, y: 0, z: 24, yaw: 0 }).ok, g.dispatch({ type: 'placeMany', pieces: [0, 1, 2].map((i) => ({ item: 'band', x: 20, y: 0, z: 14 + i * 2, yaw: 0, h: 0, len: 2 })) }).n]; }"); await pg.wait_for_timeout(300)
        out['nachher'] = await n(); out['leiste'] = await pg.evaluate("() => document.getElementById('buildbar').innerText.replace(/\\n/g, ' | ')")
        await pg.screenshot(path=D + 'out_zurueck.png')
        async def undo():
            await key('KeyY'); return [await n(), await pg.evaluate("() => [...document.querySelectorAll('.toast')].map((e) => e.innerText).slice(-1)[0] || ''")]
        out['z1'] = await undo(); out['z2'] = await undo(); out['z3'] = await undo()
        await pg.evaluate(f"() => {{ {B}.toggle(false); {st}.sp = 20; {st}.tool = 'spaten'; }}"); await key('Tab', 400); await pg.click('.tb .ap[data-a=skills]'); await pg.wait_for_timeout(200)
        out['skills'] = await pg.evaluate("() => [...document.querySelectorAll('.tb .vn')].map((e) => e.innerText)"); await pg.screenshot(path=D + 'out_skills.png')
        print(json.dumps(out, ensure_ascii=False, indent=1))
        a, c = out['vorher'], out['nachher']
        ok = out['gebaut'] == [True, 3] and c[0] == a[0] + 4 and c[0] == c[1] and 'Z Letztes zurücknehmen (2)' in out['leiste'] and out['z1'][0][0] == a[0] + 1 and 'Förderband (3)' in out['z1'][1] and out['z2'][0][:2] == a[:2] and out['z2'][0][2] - c[2] == 130000 and 'nichts mehr' in out['z3'][1] and len(out['skills']) == 4 and '→' in out['skills'][0]
        errs = [l for l in logs if 'PAGEERROR' in l or l.startswith('error')]
        for e in errs[:5]: print('ERR', e[:300])
        print('RESULT', 'OK' if ok and not errs else 'FAIL'); await b.close()
        raise SystemExit(0 if ok and not errs else 1)
asyncio.run(main())
