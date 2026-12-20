# 0.5.208: große Lore im Browser (Stub-Babylon): kaufen erst nach Lok, platzieren, auf dem Gleis, Speichern, Lok-Fahrt ohne Fehler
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
        r = await pg.evaluate('''() => { const d = window.__dttc, s = d.state, g = d.game, R = d.rails; const out = {};
          const sp = s.placed.find(p => p.t === 'lok'); s.placed = s.placed.filter(p => p.t !== 'lok'); s.items.lok = 0; if (s.known) delete s.known.lok; // Lok wegnehmen: Test 'erst nach der Lok'
          s.money = 100000;
          out.buyBefore = JSON.stringify(g.dispatch({ type: 'buyItem', id: 'lore_gross' }));
          out.buyLok = g.dispatch({ type: 'buyItem', id: 'lok' }).ok; out.buyBig = g.dispatch({ type: 'buyItem', id: 'lore_gross' }).ok; out.items = s.items.lore_gross;
          s.placed.push(sp); R.sync();
          const gl = s.placed.filter(p => p.t === 'gleis'); const last = gl[gl.length - 1];
          const len = last.len || 2, x = last.x + Math.sin(last.yaw) * len / 2, z = last.z + Math.cos(last.yaw) * len / 2;
          const n0 = d.builder.objs.length;
          const pr = g.dispatch({ type: 'place', item: 'lore_gross', x, y: last.y, z, yaw: last.yaw, h: 0 });
          out.place = pr.ok; out.objsAdded = d.builder.objs.length - n0;
          const big = s.placed.find(p => p.big); out.big = !!big; R.sync(); out.onTrack = big ? R.onTrack(big) : null;
          d.builder.syncRail && d.builder.syncRail();
          const lok = s.placed.find(p => p.t === 'lok'); R.toggleLoco(lok); for (let i = 0; i < 120; i++) R.tick(0.05); out.lokSt = lok.st;
          big.load = { erde: 1234 }; out.json = JSON.stringify(s.placed.find(p => p.big)).includes('"big":1');
          return JSON.stringify(out); }''')
        print('lore_gross:', r)
        o = json.loads(r)
        if 'needLok' not in o['buyBefore'] or not o['buyLok'] or not o['buyBig'] or o['items'] != 1 or not o['place'] or o['objsAdded'] != 1 or not o['big'] or not o['onTrack'] or not o['json']:
            ok = False; print('FEHLER in den Prüfungen')
        errs = await pg.evaluate("window.__errs")
        for e in (errs or [])[:5]: print('ERR', e[:600]); ok = False
        for l in logs:
            if 'PAGEERROR' in l or l.startswith('error'): print(l[:800]); ok = False
        await b.close()
    print('OK' if ok else 'FEHLGESCHLAGEN'); sys.exit(0 if ok else 1)
asyncio.run(main())
