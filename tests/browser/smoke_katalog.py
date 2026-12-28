# 0.5.190: Baumodus -> E öffnet den Katalog beim gewählten Teil, Enter kauft (auch nachts), E schließt, Teil ist danach im Lager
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
        await pg.evaluate("() => { Object.defineProperty(document, 'pointerLockElement', { get: () => document.getElementById('c'), configurable: true }); document.dispatchEvent(new Event('pointerlockchange')); }")
        await pg.wait_for_timeout(200)
        out = {}
        async def key(k, wait=250):
            await pg.keyboard.press(k); await pg.wait_for_timeout(wait)
        st = "window.__dttc.state"; B = "window.__dttc.builder"
        await pg.evaluate(f"() => {{ const it = {st}.items; for (const k in it) it[k] = 0; {st}.known = {{}}; {st}.items.leiter = 2; {st}.money = 100000; {st}.minute = 180; }}")
        await key('b'); out['bar_ohne_besitz'] = await pg.evaluate(f"() => document.getElementById('buildbar').innerText.replace(/\\n/g,' | ').slice(0,160)")
        await key('4'); out['gruppe_strom'] = await pg.evaluate(f"() => {B}.selId")      # Strom-Gruppe: Generator noch nicht gekauft
        out['bar_strom'] = await pg.evaluate("() => document.getElementById('buildbar').innerText.replace(/\\n/g,' | ').slice(0,200)")
        await key('e', 400)
        out['katalog'] = await pg.evaluate("() => ({ offen: window.__dttc.ui.isOpen(), titel: (document.querySelector('.panel h2, .panel .ptitle, .panel header') || {}).innerText, tab: (document.querySelector('.shoptabs button.on') || {}).innerText, sel: (document.querySelector('.scard.sel .nm') || {}).innerText, kopf: (document.querySelector('.shopopen') || {}).innerText })")
        await pg.screenshot(path=D + 'out_katalog.png')
        g0 = await pg.evaluate(f"() => ({st}.items.generator || 0)")
        await key('Enter', 300)
        out['gewaehlt'] = await pg.evaluate(f"() => [{st}.items.generator || 0, {st}.money, {B}.selId, window.__dttc.ui.isOpen()]")
        await key('e', 400)
        await key('3', 300); out['tab3'] = await pg.evaluate("() => document.querySelector('.shoptabs button.on').innerText")
        out['reiter'] = await pg.evaluate("() => document.querySelectorAll('.shoptabs button').length"); await pg.wait_for_timeout(300)
        await key('e', 300); out['zu'] = await pg.evaluate("() => !window.__dttc.ui.isOpen()")
        out['baumodus_noch_an'] = await pg.evaluate(f"() => {B}.active")
        out['bar_nach_kauf'] = await pg.evaluate("() => document.getElementById('buildbar').innerText.replace(/\\n/g,' | ').slice(0,200)")
        print(json.dumps(out, ensure_ascii=False, indent=1))
        ok = (out['gruppe_strom'] == 'generator' and out['katalog']['offen'] and 'Katalog' in (out['katalog']['kopf'] or '') and g0 == 0
              and out['gewaehlt'][0] == 0 and out['gewaehlt'][1] >= 100000 and out['gewaehlt'][2:] == ['generator', False] and out['reiter'] == 5 and '1.060 €' in out['bar_strom'] and out['zu'] and out['baumodus_noch_an'])
        errs = [l for l in logs if 'PAGEERROR' in l or l.startswith('error')]
        for e in errs[:5]: print('ERR', e[:300])
        print('RESULT', 'OK' if ok and not errs else 'FAIL')
        await b.close()
        raise SystemExit(0 if ok and not errs else 1)
asyncio.run(main())
