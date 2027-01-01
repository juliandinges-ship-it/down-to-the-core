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
        await pg.route('**/lib/babylon/**', route)
        await pg.add_init_script("localStorage.setItem('dttc_save_v1', " + repr(open(D + 'save_rail.json').read()) + ")"); await pg.goto('http://localhost:8765/index.html?dev')
        await pg.wait_for_selector('.cont', timeout=20000)
        await pg.click('.cont')
        await pg.wait_for_timeout(6000)
        await pg.screenshot(path=D + 'out_s1.png')
        html = await pg.evaluate("document.getElementById('overlay').className + ' | ' + (document.querySelector('.clickplay')?'clickplay':'') ")
        print('overlay:', html)
        await pg.click('.clickplay')
        await pg.evaluate("() => { const g = window.__dttc.game, S = g.s; S.held && g.dispatch({ type: 'slot', i: S.slots.findIndex((q) => q && q.c === S.held) }); }")   # Dose an den Gürtel: Bauen geht nur mit freien Händen
        await pg.wait_for_timeout(1500)
        # simulate opening the shop UI directly through keyboard would need pointer lock; check HUD text
        hud = await pg.evaluate("document.querySelector('.money').textContent + ' / ' + document.querySelector('.clock').textContent + ' / ' + document.querySelector('.tname').textContent")
        print('hud:', hud)
        r = await pg.evaluate('''() => { const d=window.__dttc, B=d.builder, st=d.state; st.money=5000; const out=[]; B.toggle(true);
            st.items.gleis=1; st.items.trichter=2; st.items.generator=1; B.toggle(false); B.toggle(true); B.select('gleis');
            const y=d.grid.heightAt(4,-12); B.update({x:4,y,z:-12,n:[0,1,0],dist:2}, 0, 4, y, -14); out.push('start:'+B.valid+':'+!!(B.target&&B.target.routeStart));
            B.routeClick(); B.update({x:4,y,z:-2,n:[0,1,0],dist:2}, 0, 4, y, -8); out.push('ziel:'+B.valid+':'+B.reason+':'+B.routeCount+'teile');
            const r=B.routeClick(); const res=r&&r.many? d.game.dispatch({type:'placeMany',pieces:r.many}) : null; out.push('gebaut:'+JSON.stringify(res));
            st.items.gleis=0; B.update({x:4,y,z:-12,n:[0,1,0],dist:2}, 0, 4, y, -14);
            out.push('gruppen:'+B.groups().map(g=>g.id+'='+g.items.join('/')).join(' '));
            B.cycle(1); out.push('mausrad:'+B.selected().id);
            await_frame=1; return JSON.stringify(out); }''')
        await pg.wait_for_timeout(300)
        await pg.evaluate("() => { const d=window.__dttc, st=d.state; st.items.band=3; st.items.sieb=1; st.items.brecher=1; d.builder.select('band'); }")
        await pg.wait_for_timeout(400)
        await pg.locator('#buildbar').screenshot(path=D + 'out_buildbar.png')
        r2 = await pg.evaluate("document.getElementById('buildbar').innerText.replace(/\\n+/g,' | ')")
        r = r[:-1] + ',' + repr(r2).replace("'", '"') + ']'
        print('panels:', r)
        # inclined belt with a trestle: built, previewed and removed without errors
        sl = await pg.evaluate('''() => { const d=window.__dttc, st=d.state, y=d.grid.heightAt(-6,-8); st.items.band=(st.items.band||0)+2;
            const r=d.game.dispatch({type:'place',item:'band',x:-6,y:y+1,z:-8,yaw:0,h:0.9,lg:1.0});
            d.builder.select('band'); d.builder.update({x:-6,y,z:-12,n:[0,1,0],dist:2},0,-6,y,-14); d.builder.routeClick();
            d.builder.update({x:-6,y:y+3,z:-2,n:[0,1,0],dist:2},0,-6,y,-8);
            const i=st.placed.indexOf(r.p); const u=d.game.dispatch({type:'unplace',index:i});
            return 'schraeg:'+r.ok+':h='+r.p.h+':lg='+r.p.lg+':vorschau='+d.builder.reason+'/'+Math.round(d.builder.routeSlope||0)+'°:abbau='+u.ok; }''')
        print('beltslope:', sl)
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=D + 'out_s2.png')
        errs = await pg.evaluate("window.__errs")
        for e in errs[:5]: print('ERR', e[:600])
        for l in logs:
            if 'error' in l.lower() or 'PAGEERROR' in l: print(l[:800])
        await b.close()
asyncio.run(main())
