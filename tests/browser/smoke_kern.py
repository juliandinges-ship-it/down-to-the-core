import asyncio, sys, os
D = os.path.dirname(os.path.abspath(__file__)) + '/'
from playwright.async_api import async_playwright
STUB = open(D + 'stub.js').read()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 1280, 'height': 800})
        logs = []
        pg.on('console', lambda m: logs.append(m.type + ': ' + m.text))
        pg.on('pageerror', lambda e: logs.append('PAGEERROR: ' + str(e)))
        async def route(r):
            if 'babylon.js' in r.request.url: await r.fulfill(body=STUB, content_type='application/javascript')
            else: await r.fulfill(body='', content_type='application/javascript')
        await pg.route('https://cdn.babylonjs.com/**', route)
        await pg.add_init_script("localStorage.setItem('dttc_save_v1', " + repr(open(D + 'save_pre.json').read()) + ")")
        await pg.goto('http://localhost:8765/index.html?dev')
        await pg.wait_for_selector('.cont', timeout=20000)
        await pg.click('.cont'); await pg.wait_for_timeout(5000)
        await pg.click('.clickplay'); await pg.wait_for_timeout(1500)
        r1 = await pg.evaluate("(() => { const e = document.querySelector('.coreprog'); return JSON.stringify({hidden: e.classList.contains('hidden'), txt: e.querySelector('.cp-txt').textContent, w: e.querySelector('.cp-bar i').style.width, ticks: e.querySelectorAll('.cp-bar b').length, maxDepth: window.__dttc.state.stats.maxDepth}) })()")
        print('Anzeige (Spielstand):', r1)
        await pg.evaluate("window.__dttc.state.stats.maxDepth = 1500"); await pg.wait_for_timeout(800)
        r2 = await pg.evaluate("document.querySelector('.coreprog .cp-txt').textContent + ' | ' + document.querySelector('.coreprog .cp-bar i').style.width")
        print('Anzeige (1500 m):', r2)
        await pg.screenshot(path=D + 'out_kern.png', clip={'x': 880, 'y': 0, 'width': 400, 'height': 140})
        errs = await pg.evaluate("window.__errs") if await pg.evaluate("typeof window.__errs") != 'undefined' else []
        bad = [l for l in logs if l.startswith('PAGEERROR') or l.startswith('error')]
        ok = ('Erdkern' in r2 and '50 %' in r2 and '1.500 / 3.000 m' in r2 and 'Erzregion' not in r2 and not bad)
        print('Fehler:', bad[:3], 'errs:', errs)
        await b.close()
        sys.exit(0 if ok else 1)
asyncio.run(main())
