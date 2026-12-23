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
        # shop lists it, buy + place it next to the player, the object appears, the zone is found
        r = await pg.evaluate('''() => { const d=window.__dttc, g=d.game, s=d.state, c=d.ctrl; c.setPos(-8, d.grid.heightAt(-8,2)+0.05, 2); // on the property: in front of the shop building is not allowed any more (0.5.251)
          s.money=500; const buy=g.dispatch({type:'buyItem', id:'eimerzug'});
          let x=c.x+4, z=c.z, y=d.grid.heightAt(x,z); let ok=false;
          for (let i=0;i<30 && !ok;i++){ x=c.x+4+i*0.5; y=d.grid.heightAt(x,z); ok=d.builder.eimerLegsOk(x,y,z,0); }
          const grp=d.builder.available().some(i=>i.id==='eimerzug'); const pl=g.dispatch({type:'place', item:'eimerzug', x, y, z, yaw:0, h:0});
          return JSON.stringify({buy:buy.ok, legs:ok, place:pl.ok, n:d.builder.eimerzugs().length, grp, x, y, z}); }''')
        print('placed:', r)
        j = __import__('json').loads(r)
        ok = j['buy'] and j['place'] and j['n'] == 1 and j['grp']
        # stand next to it, load the bucket, hold E and Q for a moment: prompts and the crank logic run without errors
        r2 = await pg.evaluate('''(j) => { const d=window.__dttc, s=d.state, c=d.ctrl; c.setPos(j.x+1.4, j.y+0.05, j.z+0.4);
          const p=s.placed.find(q=>q.t==='eimerzug'); p.load={erde:60};
          const z=d.builder.eimerAt(c.x,c.y,c.z); return JSON.stringify({zone: !!z, atTop: z && z.atTop}); }''', j)
        print('zone:', r2)
        ok = ok and '"zone":true' in r2
        await pg.keyboard.down('KeyE'); await pg.wait_for_timeout(700); await pg.keyboard.up('KeyE')
        await pg.keyboard.down('KeyQ'); await pg.wait_for_timeout(700); await pg.keyboard.up('KeyQ')
        await pg.evaluate("window.__dttc.ui.isOpen() && window.__dttc.ui.close()")
        r3 = await pg.evaluate('''() => { const d=window.__dttc, s=d.state, g=d.game; const p=s.placed.find(q=>q.t==='eimerzug');
          const tip=g.dispatch({type:'eimerTip', index:s.placed.indexOf(p)}); const fill=g.dispatch({type:'eimerFill', index:s.placed.indexOf(p)});
          return JSON.stringify({by:p.by, tip:tip.reason||'ok', fill:fill.reason||'ok'}); }''')
        print('commands:', r3)
        errs = await pg.evaluate("window.__errs")
        bad = [l for l in logs if 'PAGEERROR' in l or l.startswith('error')]
        for e in (errs or [])[:5]: print('ERR', e[:600])
        for l in bad: print(l[:800])
        print('RESULT', 'OK' if ok and not errs and not [l for l in bad if 'PAGEERROR' in l] else 'FAIL')
        if not ok or errs: sys.exit(1)
        await b.close()
asyncio.run(main())
