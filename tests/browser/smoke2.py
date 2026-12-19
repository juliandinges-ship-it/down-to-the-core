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
        r = await pg.evaluate('''() => { const d=window.__dttc; d.state.money=50; d.state.carry={erde:0.8,lehm:0.3};
          d.openShop(); const n1=document.querySelectorAll('.panel .scard:not(.lock)').length; document.querySelectorAll('.panel .scard .buy')[1]?.click();
          const t1=d.state.tool; document.querySelectorAll('.shoptabs button')[1].click(); const n2=document.querySelectorAll('.panel .scard:not(.lock)').length;
          document.querySelectorAll('.panel .scard .buy')[1]?.click(); document.querySelectorAll('.shoptabs button')[2].click(); document.querySelectorAll('.panel .scard .buy')[2]?.click();
          d.ui.close(); d.openBuyer(); const n3=document.querySelectorAll('.panel .scard:not(.lock)').length; document.querySelector('.foot button').click(); const m=d.state.money;
          d.ui.close(); d.state.money=500; d.openShop(); document.querySelectorAll('.shoptabs button')[2].click(); const nb=document.querySelectorAll('.panel .scard:not(.lock)').length; document.querySelectorAll('.panel .scard .buy')[0]?.click(); document.querySelectorAll('.panel .scard .buy')[0]?.click(); document.querySelectorAll('.shoptabs button')[1].click(); document.querySelectorAll('.panel .scard .buy')[3]?.click(); document.querySelectorAll('.shoptabs button')[0].click(); const lastBtn=[...document.querySelectorAll('.panel .scard .buy')].pop(); lastBtn?.click(); window.__b=[nb, d.state.items.leiter, JSON.stringify(d.state.containers), JSON.stringify(d.state.gear)];
          d.ui.close(); d.openMenu(); const n4=document.querySelectorAll('.settings [data-k]').length; d.ui.close();
          return [window.__b, n1,t1,n2,n3,m,JSON.stringify(d.state.containers),JSON.stringify(d.state.skills),n4]; }''')
        print('panels:', r)
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=D + 'out_s2.png')
        errs = await pg.evaluate("window.__errs")
        for e in errs[:5]: print('ERR', e[:600])
        for l in logs:
            if 'error' in l.lower() or 'PAGEERROR' in l: print(l[:800])
        await b.close()
asyncio.run(main())
