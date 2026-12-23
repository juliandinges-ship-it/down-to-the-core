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
        r = await pg.evaluate('''() => { const d=window.__dttc, g=d.game, s=d.state, b=d.builder, c=d.ctrl; c.setPos(-8, d.grid.heightAt(-8,2)+0.05, 2); // on the property: in front of the shop building is not allowed any more (0.5.251)
          s.money=5000; s.items.trichter=3;
          const gy=(x,z)=>{const r=d.grid.raycast(x,80,z,0,-1,0,200,0.03); return r?r.y:d.grid.heightAt(x,z);};
          const x=c.x+6, z=c.z, y=gy(x,z);
          const pl=g.dispatch({type:'place', item:'trichter', x, y, z, yaw:0}); const idx=s.placed.length-1; s.placed[idx].load={erde:50};
          // a belt along z, 5 m away: the hopper snaps beside it and later moves there
          s.placed.push({t:'band', x:x+6, y:gy(x+6,z), z:z, yaw:0, len:10, h:0, load:{}}); b.onPlaced(s.placed[s.placed.length-1]);
          b.active=true; b.selId='trichter'; b.hoverIndex=idx;
          for (let i=b.col.length-1;i>=0;i--) if (b.col[i].minX!==undefined) b.col.splice(i,1); // (the Babylon stand-in puts all buildings at 0/0, in the way of the hopper)
          const st=b.startMove(idx); const was=b.objs[idx].node.isEnabled ? b.objs[idx].node.isEnabled() : null;
          b.update({x:x+4.5,y:gy(x+4.5,z+1),z:z+1,n:[0,1,0],dist:3}, 0, x+3, y, z);
          const tgt=b.target; const dock=b.snapDock;
          const ok1 = b.valid || b.reason; const res=b.moveClick();
          const p=s.placed[idx];
          b.active=false;
          return JSON.stringify({pl:pl.ok, st, moving:!!b.moving, tgt:!!tgt&&tgt.move, dock, ok1, res:res.ok, load:p.load.erde, moved:Math.abs(p.x-x)>0.3, n:b.objs.length===s.placed.length}); }''')
        print('move:', r)
        j = json.loads(r)
        ok = j['pl'] and j['st'] and j['tgt'] and j['dock'] == 'band' and j['res'] and j['load'] == 50 and j['moved'] and j['n'] and not j['moving']
        await pg.wait_for_timeout(1500)
        errs = await pg.evaluate("window.__errs")
        bad = [l for l in logs if 'PAGEERROR' in l]
        for e in (errs or [])[:5]: print('ERR', e[:600])
        for l in bad: print(l[:800])
        print('RESULT', 'OK' if ok and not errs and not bad else 'FAIL')
        if not ok or errs or bad: sys.exit(1)
        await b.close()
asyncio.run(main())
