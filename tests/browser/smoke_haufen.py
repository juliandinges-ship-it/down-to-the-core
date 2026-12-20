# 0.5.205: Haufen im echten Spielablauf (Babylon-Attrappe): Band mit Ladung abbauen -> Haufen entsteht, wird gezeichnet, aufgenommen, gespeichert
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
        r = await pg.evaluate('''() => { const d=window.__dttc, g=d.game, s=d.state||g.s, c=d.ctrl;
          const gy=(x,z)=>{const r=d.grid.raycast(x,80,z,0,-1,0,200,0.03); return r?r.y:d.grid.heightAt(x,z);};
          const x=c.x+6, z=c.z;
          s.placed.push({t:'band', x, y:gy(x,z)+0.2, z, yaw:0, len:12, h:0, load:{erde:60, sand:15}});
          const total0 = 75;
          const un = g.dispatch({type:'unplace', index:s.placed.length-1});
          const n1 = s.heaps.length, kg1 = s.heaps.reduce((a,h)=>a+Object.values(h.load).reduce((q,v)=>q+v,0),0);
          const ys = s.heaps.map(h=>h.y);
          return JSON.stringify({un:un.ok, n1, kg1, ys, gy:gy(x,z)}); }''')
        print('abbau:', r)
        j = json.loads(r)
        for _ in range(30):   # die Darstellung gleicht sich ab (bis zu 6 s, je nach Rechner)
            if await pg.evaluate('window.__dttc.heapViews.views.size') >= j['n1']: break
            await pg.wait_for_timeout(200)
        r2 = await pg.evaluate('''() => { const d=window.__dttc, g=d.game, s=g.s;
          const views = d.heapViews.views.size;
          s.tools.push('schaufel'); s.tool='schaufel'; s.stamina=100; g.digCooldown=0;
          const h = s.heaps[0], before = Object.values(h.load).reduce((a,v)=>a+v,0);
          const r = g.dispatch({type:'dig', heap:h.id, x:h.x, y:h.y+0.2, z:h.z, px:h.x, py:h.y, pz:h.z-1.5});
          const save = JSON.parse(JSON.stringify(s));
          return JSON.stringify({views, ok:r.ok, kg:r.kg, before, saved: save.heaps.length}); }''')
        print('aufnehmen:', r2)
        k = json.loads(r2)
        ok = j['un'] and j['n1'] >= 2 and abs(j['kg1']-75) < 0.01 and all(abs(y-j['gy'])<1.5 for y in j['ys']) and k['views'] == j['n1'] and k['ok'] and k['kg'] > 0 and k['saved'] == j['n1']
        r3 = await pg.evaluate('''() => { const d=window.__dttc, g=d.game, s=g.s, c=d.ctrl;
          s.tools.push('spitzhacke'); s.tool='spitzhacke'; s.stamina=100; g.digCooldown=0;
          const was = g.world.materialAt, wasIn = g.world.insideProperty; g.world.materialAt = () => 'feldstein'; g.world.insideProperty = () => true; const wasDig = g.world.dig; g.world.dig = () => true;
          const n0 = s.heaps.length, carry0 = Object.values(s.carry).reduce((a,v)=>a+v,0);
          const x=c.x+3, z=c.z, y=c.y-0.5;
          const r = g.dispatch({type:'dig', x, y, z, px:c.x, py:c.y, pz:c.z});
          g.world.materialAt = was; g.world.insideProperty = wasIn; g.world.dig = wasDig;
          const carry1 = Object.values(s.carry).reduce((a,v)=>a+v,0);
          const last = s.heaps[s.heaps.length-1];
          return JSON.stringify({ok:r.ok, reason:r.reason, loose:r.loose, n0, n1:s.heaps.length, carry0, carry1, hy:last?last.y:null, cy:c.y, kg:r.kg}); }''')
        print('loesen:', r3)
        l = json.loads(r3)
        await pg.wait_for_timeout(1000)
        ok = ok and l['ok'] and l['loose'] and l['n1'] >= l['n0'] and l['carry1'] == l['carry0'] and l['kg'] > 0
        errs = await pg.evaluate("window.__errs")
        bad = [l for l in logs if 'PAGEERROR' in l]
        for e in (errs or [])[:5]: print('ERR', e[:600])
        for l in bad: print(l[:800])
        print('RESULT', 'OK' if ok and not errs and not bad else 'FAIL')
        if not ok or errs or bad: sys.exit(1)
        await b.close()
asyncio.run(main())
