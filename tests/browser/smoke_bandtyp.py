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
        r = await pg.evaluate("""async () => { const d = window.__dttc, bd = d.builder, out = [];
          const add = (p) => { p = { y: 0, yaw: 0, h: 0, len: 2, id: Math.floor(Math.random() * 1e9), load: {}, ...p }; d.state.placed.push(p); bd.onPlaced(p); return p; };
          const x = d.ctrl.x + 3, z = d.ctrl.z + 3;
          add({ t: 'band', x, z });
          const S1 = bd.routeStart({ id: 'schwerband' }, { x, y: 0, z: z + 1.2 }, 0); out.push('schwer-start-am-normalband:' + !!S1.fixed);
          const S2 = bd.routeStart({ id: 'band' }, { x, y: 0, z: z + 1.2 }, 0); out.push('normal-start-am-normalband:' + !!S2.fixed);
          add({ t: 'band', x: x + 10, z });
          const P1 = bd.planBelt({ x: x + 10, y: 0, z: z - 8 }, { x: x + 10, y: 0, z: z - 1.2 }, true); out.push('schwer-ziel-docken:' + P1.dock);
          const P2 = bd.planBelt({ x: x + 10, y: 0, z: z - 8 }, { x: x + 10, y: 0, z: z - 1.2 }, false); out.push('normal-ziel-docken:' + P2.dock);
          return out.join(' | '); }""")
        print('bandtyp:', r)
        errs = [l for l in logs if 'PAGEERROR' in l and 'Testfehler' not in l]
        ok = 'schwer-start-am-normalband:false' in r and 'normal-start-am-normalband:true' in r and 'schwer-ziel-docken:null' in r and 'normal-ziel-docken:band' in r and not errs
        for e in errs[:5]: print(e)
        print('RESULT', 'OK' if ok else 'FAIL')
        if not ok: sys.exit(1)
        errs = await pg.evaluate("window.__errs")
        for e in errs[:5]: print('ERR', e[:600])
        for l in logs:
            if 'error' in l.lower() or 'PAGEERROR' in l: print(l[:800])
        await b.close()
asyncio.run(main())

