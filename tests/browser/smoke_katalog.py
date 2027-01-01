# 0.5.350: Bauen im Tablet (früher Katalog im Baumodus): Gruppe, Teil, Aufstellen, nachts, zu teuer, gesperrt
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
        await pg.evaluate("() => { Object.defineProperty(document, 'pointerLockElement', { get: () => document.getElementById('c'), configurable: true }); document.dispatchEvent(new Event('pointerlockchange')); }")
        await pg.wait_for_timeout(200)
        out = {}
        async def key(k, wait=250):
            await pg.keyboard.press(k); await pg.wait_for_timeout(wait)
        st = "window.__dttc.state"; B = "window.__dttc.builder"
        await pg.evaluate(f"() => {{ const it = {st}.items; for (const k in it) it[k] = 0; {st}.known = {{}}; {st}.items.leiter = 2; {st}.money = 100000; {st}.minute = 180; }}")
        await key('Tab', 400); await pg.click('.tb .ap[data-a=bauen]'); out['gruppen'] = await pg.evaluate("() => document.querySelectorAll('.tb .ord button').length")
        await pg.click('.tb [data-k=strom]'); out['teile'] = await pg.evaluate("() => document.querySelectorAll('.tb .te').length"); await pg.click('.tb [data-w=generator]')
        await pg.screenshot(path=D + 'out_katalog.png')
        await pg.click('.tb [data-b]'); await pg.wait_for_timeout(400)
        out['gewaehlt'] = await pg.evaluate(f"() => [{B}.active, {B}.selId, {st}.money, window.__dttc.ui.isOpen()]")
        out['leiste'] = await pg.evaluate("() => document.getElementById('buildbar').innerText.replace(/\\n/g,' | ')")
        await key('Tab', 400); out['zurueck'] = await pg.evaluate("() => document.querySelector('.tb [aria-pressed=true]').dataset.w")
        out['zu_teuer'] = await pg.evaluate(f"() => {{ {st}.money = 10; window.__dttc.ui.refresh(); return [document.querySelector('.tb [data-b]').disabled, document.querySelector('.tb .wy').innerText]; }}")
        await pg.evaluate(f"() => {{ {st}.stats.maxDepth = 3; {st}.shafts = []; {st}.placed = {st}.placed.filter((p) => p.t !== 'tbm'); }}"); await pg.click('.tb .sback'); await pg.click('.tb [data-k=graben]'); await pg.click('.tb [data-w=tbm]'); out['gesperrt'] = await pg.evaluate("() => [document.querySelector('.tb [data-b]').disabled, document.querySelector('.tb .wy').innerText]")
        await pg.click('.tb .hb'); out['home'] = await pg.evaluate("() => !!document.querySelector('.tb .dock')"); await pg.click('.tb .ap[data-a=karte]'); out['karte'] = await pg.evaluate("() => !!document.querySelector('.panel.minemap')")
        await pg.evaluate("() => window.__dttc.ui.close()"); out['karte_zurueck'] = await pg.evaluate("() => !!document.querySelector('.tb .dock')")
        print(json.dumps(out, ensure_ascii=False, indent=1))
        ok = (out['gruppen'] == 7 and out['teile'] == 8 and out['gewaehlt'][:2] == [True, 'generator'] and out['gewaehlt'][2] >= 100000 and out['gewaehlt'][3] is False and 'Generator' in out['leiste'] and 'Rechtsklick Ende' in out['leiste'] and out['zurueck'] == 'generator' and out['zu_teuer'][0] and 'fehlen' in out['zu_teuer'][1]
              and out['gesperrt'][0] and '150 m' in out['gesperrt'][1] and out['home'] and out['karte'] and out['karte_zurueck'])
        errs = [l for l in logs if 'PAGEERROR' in l or l.startswith('error')]
        for e in errs[:5]: print('ERR', e[:300])
        print('RESULT', 'OK' if ok and not errs else 'FAIL')
        await b.close()
        raise SystemExit(0 if ok and not errs else 1)
asyncio.run(main())
