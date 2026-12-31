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
        r = await pg.evaluate('''async () => { const d=window.__dttc, st=d.state; st.day=3; st.stats.found={kupfererz:1,kohle:1}; st.stats.earned=5000; d.game.orderT=0; d.game.tick(0.1);
          for(let i=0;i<200;i++) d.grid.dig(3+i*0.03,-1-i*0.15,2,0.9,3);
          st.placed.find(p=>p.t==='generator').fuel=2;
          let ov=''; for (const a of ['home','betrieb','aufgaben','auftraege','strom']) { d.tablet(a); const x=document.querySelector('.panel.tablet .pg').innerText.replace(/\\n+/g,' | '); if (x.length<20) throw new Error('Seite leer: '+a); ov+=a+': '+x.slice(0,220)+'  '; d.ui.close(); }
          d.map(); const cv=document.querySelector('.mapcv'); const px=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data; let n=0; for(let i=0;i<px.length;i+=4) if(px[i]>200&&px[i+1]>160&&px[i+2]<130) n++;
          const leg=document.querySelector('.panel.minemap .st').innerText; d.ui.close();
          const buy=(await import('/src/game/tafel.js')).boardData(d.game).orders.length>0;
          return JSON.stringify({ov, mapPixelsDug:n, leg, buyerOrders:buy}); }''')
        print('panels:', r)
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=D + 'out_s2.png')
        errs = await pg.evaluate("window.__errs")
        for e in errs[:5]: print('ERR', e[:600])
        for l in logs:
            if 'error' in l.lower() or 'PAGEERROR' in l: print(l[:800])
        await b.close()
asyncio.run(main())
