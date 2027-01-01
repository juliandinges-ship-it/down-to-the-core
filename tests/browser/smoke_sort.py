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
        await pg.wait_for_timeout(1500)
        # simulate opening the shop UI directly through keyboard would need pointer lock; check HUD text
        hud = await pg.evaluate("document.querySelector('.money').textContent + ' / ' + document.querySelector('.clock').textContent + ' / ' + document.querySelector('.tname').textContent")
        print('hud:', hud)
        r = await pg.evaluate('''() => { const d=window.__dttc, st=d.state; st.stats.found=Object.assign(st.stats.found||{},{kupfererz:1,eisenerz:1}); const p={t:'sortierer3',x:3,y:0,z:3,yaw:0,h:0}; st.placed.push(p);
          d.ui.openSorter(d.game, p, ()=>{}); const q=(m,k)=>document.querySelector(`.rpseg [data-m="${m}"][data-d="${k}"]`), out=[document.querySelectorAll('.rprow').length];
          q('kohle','L').click(); out.push(JSON.stringify(p.sel)); q('kohle','R').click(); out.push(JSON.stringify(p.sel), q('kohle','R').getAttribute('aria-pressed'));
          document.querySelector('.rpg [data-d=L]').click(); out.push(JSON.stringify(p.sel)); document.querySelector('.rpfoot .ghost').click(); out.push(JSON.stringify(p.sel)); d.ui.close();
          const t={t:'teiler',x:3,y:0,z:3,yaw:0,h:0}; d.ui.openSplitter(d.game,t,()=>{}); const b=document.querySelectorAll('.rpmodes button'); out.push(b.length, document.querySelectorAll('.rplist').length); b[3].click(); out.push(t.mode, document.querySelectorAll('.rplist').length); document.querySelector('.rpfoot .buy:last-child').click(); out.push(d.ui.isOpen());
          st.placed.pop(); return out; }''')
        print('panels:', r)
        ok = r[1] == '{"L":["kohle"],"R":[]}' and r[2] == '{"L":[],"R":["kohle"]}' and r[3] == 'true' and 'kupfererz' in r[4] and 'eisenerz' in r[4] and r[5] == '{"L":[],"R":[]}' and r[6:] == [5, 0, 3, 1, False]
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=D + 'out_s2.png')
        errs = await pg.evaluate("window.__errs")
        for e in errs[:5]: print('ERR', e[:600])
        for l in logs:
            if 'error' in l.lower() or 'PAGEERROR' in l: print(l[:800])
        print('RESULT', 'OK' if ok else 'FAIL'); await b.close()
        raise SystemExit(0 if ok else 1)
asyncio.run(main())
