import asyncio, sys, os
D = os.path.dirname(os.path.abspath(__file__)) + '/'
from playwright.async_api import async_playwright
STUB=open(D + 'stub.js').read()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width':1280,'height':800})
        logs=[]
        pg.on('console', lambda m: logs.append(m.type+': '+m.text))
        pg.on('pageerror', lambda e: logs.append('PAGEERROR: '+str(e)))
        async def route(r):
            if 'babylon.js' in r.request.url: await r.fulfill(body=STUB, content_type='application/javascript')
            else: await r.fulfill(body='', content_type='application/javascript')
        await pg.route('https://cdn.babylonjs.com/**', route)
        await pg.goto('http://localhost:8765/index.html?dev')
        await pg.wait_for_selector('.newg', timeout=20000)
        await pg.click('.newg')
        await pg.wait_for_timeout(6000)
        await pg.click('.clickplay')
        await pg.wait_for_timeout(800)
        # Annahme next to the scale: exists, takes what you carry and sells it at the full price
        r = await pg.evaluate('''() => { const d=window.__dttc, g=d.game, P=g.pit; if (!P) return 'no pit';
          d.state.money=0; d.state.carry={erde:0.8}; const res=g.dispatch({type:'dumpInto', pit:true});
          return JSON.stringify({ t:P.t, x:P.x, y:+P.y.toFixed(2), z:P.z, ok:res.ok, kg:res.kg, load:P.load }); }''')
        print('pit:', r)
        # wait for the 2-s sale (tip cards may pause the game – close them)
        for i in range(12):
            await pg.evaluate("window.__dttc.ui.isOpen() && window.__dttc.ui.close()")
            await pg.wait_for_timeout(700)
            if await pg.evaluate("window.__dttc.state.money > 0"): break
        m = await pg.evaluate("window.__dttc.state.money + ' € · pitKg ' + window.__dttc.state.stats.pitKg + ' · station item ' + window.__dttc.state.items.station")
        print('after sale:', m)
        ok = '"ok":true' in r and float(m.split(' ')[0]) > 0
        print('RESULT', 'OK' if ok else 'FAIL')
        if not ok: sys.exit(1)
        errs = await pg.evaluate("window.__errs")
        for e in errs[:5]: print('ERR', e[:600])
        for l in logs:
            if 'error' in l.lower() or 'PAGEERROR' in l: print(l[:800])
        await b.close()
asyncio.run(main())

