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
        r = await pg.evaluate('''() => { const d=window.__dttc, g=d.game, s=d.state, c=d.ctrl; c.setPos(-8, d.grid.heightAt(-8,2)+0.05, 2); // on the property (building rules since 0.5.251)
          s.money=3000; const buy=g.dispatch({type:'buyItem', id:'steilband'}).ok;
          const grp=d.builder.available().some(i=>i.id==='steilband');
          const y0=d.grid.heightAt(c.x+5,c.z)+1.5;
          const plan=d.builder.planSteil({x:c.x+5,y:y0,z:c.z,fixed:false},{x:c.x+8,y:y0+7,z:c.z});
          const pc=plan.pieces[0];
          const res=g.dispatch({type:'placeMany', pieces:[{item:'steilband',x:pc.x,y:pc.y,z:pc.z,yaw:pc.yaw,h:pc.h,len:pc.len}]});
          const p=s.placed.find(q=>q.steil);
          return JSON.stringify({buy, grp, bad:pc.bad, place:res.ok, steil:!!p, n:d.builder.objs.length===s.placed.length}); }''')
        print('placed:', r)
        j = json.loads(r)
        ok = j['buy'] and j['grp'] and j['bad'] == '' and j['place'] and j['steil'] and j['n']
        await pg.wait_for_timeout(1500)
        errs = await pg.evaluate("window.__errs")
        bad = [l for l in logs if 'PAGEERROR' in l]
        for e in (errs or [])[:5]: print('ERR', e[:600])
        for l in bad: print(l[:800])
        print('RESULT', 'OK' if ok and not errs and not bad else 'FAIL')
        if not ok or errs or bad: sys.exit(1)
        await b.close()
asyncio.run(main())
