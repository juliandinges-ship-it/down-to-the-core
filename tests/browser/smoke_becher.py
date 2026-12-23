import asyncio, sys, os, json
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
        # shop lists it; place one directly (3 m deep hole is not needed: command path), object appears, node + ports exist
        r = await pg.evaluate('''() => { const d=window.__dttc, g=d.game, s=d.state, c=d.ctrl; c.setPos(-8, d.grid.heightAt(-8,2)+0.05, 2); // on the property (building rules since 0.5.251)
          s.money=2000; let buy=true; for(let i=0;i<2;i++) buy=buy&&g.dispatch({type:'buyItem', id:'becherwerk'}).ok;
          const grp=d.builder.available().some(i=>i.id==='becherwerk');
          const x=c.x+4, z=c.z, y=d.grid.heightAt(x,z)-4;
          const pl=g.dispatch({type:'place', item:'becherwerk', x, y, z, yaw:0, len:4});
          const p=s.placed.find(q=>q.t==='becherwerk');
          return JSON.stringify({buy, grp, place:pl.ok, len:p&&p.len, x, y, z, left:s.items.becherwerk}); }''')
        print('placed:', r)
        j = json.loads(r)
        ok = j['buy'] and j['grp'] and j['place'] and j['len'] == 4 and abs(j['left'] - 6) < 0.11
        # stand at the foot, pour something in with E: prompts and logistics tick run without errors
        r2 = await pg.evaluate('''(j) => { const d=window.__dttc, s=d.state, c=d.ctrl; c.setPos(j.x+1.4, j.y+0.05, j.z+0.4);
          s.carry={erde:0.8}; const i=d.builder.nearPlaced(['becherwerk'], c.x, c.y, c.z); return JSON.stringify({near:i}); }''', j)
        print('near:', r2)
        ok = ok and '"near":0' in r2.replace('"near":0','"near":0')  and json.loads(r2)['near'] >= 0
        await pg.keyboard.down('KeyE'); await pg.wait_for_timeout(600); await pg.keyboard.up('KeyE')
        await pg.wait_for_timeout(1200)
        r4 = await pg.evaluate('''() => { const d=window.__dttc, b=d.builder, s=d.state, c=d.ctrl; s.items.becherwerk=20; b.active=true; b.selId='becherwerk';
          const x=c.x-4, z=c.z, y=d.grid.heightAt(x,z)-5; b.bechFoot={x,y,z,yaw:0};
          b.updateBecherTop({id:'becherwerk'}, 20, {x:x+1,y:y+7,z,n:[0,0,1]}); const a={valid:b.valid, reason:b.reason, len:b.target.len};
          b.updateBecherTop({id:'becherwerk'}, 20, {x:x+1,y:y+1,z,n:[0,0,1]}); const lo={valid:b.valid, reason:b.reason};
          b.cancelRoute(); b.active=false; return JSON.stringify({a, lo, cleared: !b.bechFoot}); }''')
        print('top:', r4)
        j4 = json.loads(r4)
        ok = ok and j4['lo']['reason'] == 'bechMin' and j4['a']['len'] == 7 and j4['cleared']
        errs = await pg.evaluate("window.__errs")
        bad = [l for l in logs if 'PAGEERROR' in l]
        for e in (errs or [])[:5]: print('ERR', e[:600])
        for l in bad: print(l[:800])
        print('RESULT', 'OK' if ok and not errs and not bad else 'FAIL')
        if not ok or errs or bad: sys.exit(1)
        await b.close()
asyncio.run(main())
