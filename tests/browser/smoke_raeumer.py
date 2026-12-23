# 0.5.210: Räumband im Browser (Stub-Babylon): kaufen, platzieren (Modell wird gebaut), Haufen hereinziehen
import asyncio, sys, os, json
D = os.path.dirname(os.path.abspath(__file__)) + '/'
from playwright.async_api import async_playwright
STUB=open(D + 'stub.js').read()
async def main():
    ok = True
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
        await pg.add_init_script("localStorage.setItem('dttc_save_v1', " + repr(open(D + 'save_rail.json').read()) + ")"); await pg.goto('http://localhost:8765/index.html?dev')
        await pg.wait_for_selector('.cont', timeout=20000)
        await pg.click('.cont')
        await pg.wait_for_timeout(5000)
        await pg.click('.clickplay')
        await pg.wait_for_timeout(1000)
        r = await pg.evaluate('''() => { const d = window.__dttc, s = d.state, g = d.game; const out = {}; d.ctrl.setPos(-8, d.grid.heightAt(-8, 2) + 0.05, 2); // on the property: in front of the shop building is not allowed any more (0.5.251)
          s.money = 1e6; out.buy = g.dispatch({ type: 'buyItem', id: 'raeumer' }).ok;
          const n0 = d.builder.objs.length, px = d.ctrl.x, pz = d.ctrl.z, py = d.ctrl.y;
          out.place = g.dispatch({ type: 'place', item: 'raeumer', x: px + 6, y: py, z: pz, yaw: 0, h: 0 }).ok; out.objsAdded = d.builder.objs.length - n0;
          const r = s.placed.find(p => p.t === 'raeumer'); g.powerUse = () => true;
          s.heaps = []; // (the saved plant drops a little next to it)
          s.heaps.push({ id: 9001, x: px + 7, y: py, z: pz - 2, load: { erde: 60 } }); s.nextHeap = 9002;
          for (let i = 0; i < 60; i++) g.raeumerTick(0.1);
          out.load = Object.values(r.load).reduce((a, b) => a + b, 0); out.heapsLeft = s.heaps.filter(h => h.id === 9001).length; out.st = r.st;
          d.builder.syncRail && d.builder.syncRail();
          return JSON.stringify(out); }''')
        print('raeumer:', r)
        o = json.loads(r)
        if not o['buy'] or not o['place'] or o['objsAdded'] != 1 or abs(o['load'] - 60) > 0.01 or o['heapsLeft'] != 0:
            ok = False; print('FEHLER in den Prüfungen')
        errs = await pg.evaluate("window.__errs")
        for e in (errs or [])[:5]: print('ERR', e[:600]); ok = False
        for l in logs:
            if 'PAGEERROR' in l or l.startswith('error'): print(l[:800]); ok = False
        await b.close()
    print('OK' if ok else 'FEHLGESCHLAGEN'); sys.exit(0 if ok else 1)
asyncio.run(main())
