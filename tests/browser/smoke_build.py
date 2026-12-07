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
        await pg.add_init_script("localStorage.setItem('dttc_save_v1', " + repr(open(D + 'save_rail.json').read()) + ")"); await pg.goto('http://localhost:8765/index.html?dev')
        await pg.wait_for_selector('.cont', timeout=20000)
        await pg.click('.cont')
        await pg.wait_for_timeout(6000)
        await pg.screenshot(path=D + 'out_s1.png')
        html = await pg.evaluate("document.getElementById('overlay').className + ' | ' + (document.querySelector('.clickplay')?'clickplay':'') ")
        print('overlay:', html)
        await pg.click('.clickplay')
        await pg.wait_for_timeout(1500)
        # simulate opening the shop UI directly through keyboard would need pointer lock; check HUD text
        hud = await pg.evaluate("document.querySelector('.money').textContent + ' / ' + document.querySelector('.clock').textContent + ' / ' + document.querySelector('.tname').textContent")
        print('hud:', hud)
        r = await pg.evaluate('''() => { const d=window.__dttc, B=d.builder, st=d.state; st.items.gleis=2; st.items.gleis_kurve=1; st.items.lore=1;
          const out=[]; B.toggle(true);
          const PL=['gleis','gleis_kurve','lore'];
          for (const id of PL) { B.sel = B.available().length ? 0 : 0; const all = B.constructor; }
          const idx = (id)=> (window.__P || (window.__P = null), null);
          for (const id of PL) {
            // select by id
            for (let k=0;k<40;k++){ if (B.selected().id===id) break; B.cycle(1); }
            const h = d.game.world ? 0 : 0; const gy = 0;
            B.update({x:-6.3, y:st.placed.find(p=>p.t==='gleis').y, z:-3, n:[0,1,0], dist:2}, Math.PI/2, -7, 0, -3);
            out.push(id+':'+B.valid+':'+B.reason+':'+(B.target?[B.target.x.toFixed(2),B.target.z.toFixed(2),B.target.yaw.toFixed(2),B.target.h].join('/'):''));
            B.rotate();
            B.update({x:-6.3, y:st.placed.find(p=>p.t==='gleis').y, z:-3, n:[0,1,0], dist:2}, Math.PI/2, -7, 0, -3);
            out.push(' R:'+B.valid+':'+B.reason+':'+(B.target?[B.target.x.toFixed(2),B.target.z.toFixed(2),B.target.yaw.toFixed(2)].join('/'):''));
            B.rot=0;
          }
          B.toggle(false); return JSON.stringify(out); }''')
        print('panels:', r)
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=D + 'out_s2.png')
        errs = await pg.evaluate("window.__errs")
        for e in errs[:5]: print('ERR', e[:600])
        for l in logs:
            if 'error' in l.lower() or 'PAGEERROR' in l: print(l[:800])
        await b.close()
asyncio.run(main())
