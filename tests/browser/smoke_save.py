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
        await pg.add_init_script("localStorage.setItem('dttc_save_v1', " + repr(open(D + 'save.json').read()) + ")"); await pg.goto('http://localhost:8765/index.html?dev')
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
        r = await pg.evaluate('''async () => { const d=window.__dttc, g=d.grid; for(let i=0;i<300;i++) g.dig(2+i*0.05,-2-i*0.1,3,0.8,3); const before=[g.pages.size, g.sample(2.5,-2.5,3).toFixed(3), g.sample(10,-18,3).toFixed(3)];
          const ok = await d.save(true); return JSON.stringify({ok, before, slotsLS: localStorage.getItem('dttc_save_v1')}); }''')
        print('panels:', r)
        await pg.reload(); await pg.wait_for_selector('.cont', timeout=20000)
        await pg.click('.go-slots'); await pg.wait_for_selector('.slots')
        info = await pg.evaluate("document.querySelector('.slots').innerText.replace(/\\n/g,' | ')")
        print('panels:', info)
        await pg.click('.sback'); await pg.wait_for_selector('.cont')
        await pg.click('.cont'); await pg.wait_for_timeout(7000)
        r = await pg.evaluate('''() => { const g=window.__dttc.grid; return JSON.stringify([g.pages.size, g.sample(2.5,-2.5,3).toFixed(3), g.sample(10,-18,3).toFixed(3), window.__dttc.state.digs.length]); }''')
        print('panels:', r)
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=D + 'out_s2.png')
        errs = await pg.evaluate("window.__errs")
        for e in errs[:5]: print('ERR', e[:600])
        for l in logs:
            if 'error' in l.lower() or 'PAGEERROR' in l: print(l[:800])
        await b.close()
asyncio.run(main())
