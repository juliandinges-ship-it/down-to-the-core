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
        await pg.add_init_script("localStorage.setItem('dttc_save_v1', " + repr(open(D + 'save_pre.json').read()) + ")"); await pg.goto('http://localhost:8765/index.html?dev')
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
        r = await pg.evaluate('''() => { const d=window.__dttc; d.openMenu(); const btn=[...document.querySelectorAll('.panel.menu button')].find(b=>/Neustart-Bonus/.test(b.textContent)); btn.click();
          const sub=document.querySelector('.panel.prestige .settings').textContent.trim().slice(0,90);
          const buys=[...document.querySelectorAll('.panel.prestige .item .buy')]; buys[1].click(); buys.length;
          const b2=[...document.querySelectorAll('.panel.prestige .item .buy')]; b2[0].click();
          const go=()=>[...document.querySelectorAll('.panel.prestige .menubtns button')][0];
          go().click(); const conf=go().textContent; go().click(); return JSON.stringify({sub, conf}); }''')
        print('panels:', r)
        await pg.wait_for_timeout(9000)
        r = await pg.evaluate('''() => { const st=window.__dttc.state; return JSON.stringify({runs:st.meta.runs, shards:st.meta.shards, perks:st.meta.perks, seed:st.seed, money:st.money, tools:st.tools}); }''')
        print('panels:', r)
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=D + 'out_s2.png')
        errs = await pg.evaluate("window.__errs")
        for e in errs[:5]: print('ERR', e[:600])
        for l in logs:
            if 'error' in l.lower() or 'PAGEERROR' in l: print(l[:800])
        await b.close()
asyncio.run(main())
