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
        await pg.goto('http://localhost:8765/index.html?dev')
        await pg.wait_for_selector('.newg', timeout=20000)
        await pg.click('.newg')
        await pg.wait_for_timeout(6000)
        await pg.click('.clickplay')
        await pg.wait_for_timeout(800)
        # first-person view: default, switch with the view action, tools/buckets/barrow do not crash the loop
        r = await pg.evaluate('''async () => { const d=window.__dttc, out=[]; const wait=(ms)=>new Promise(r=>setTimeout(r,ms));
          out.push('start:'+d.camera.mode+' vm:'+d.vm.enabled);
          for (const tl of ['schaufel','spitzhacke','presslufthammer','loeffel','haende']) { if(!d.state.tools.includes(tl)) d.state.tools.push(tl); d.state.tool=tl; await wait(150); }
          out.push('tool:'+d.vm.toolId);
          d.setView('tp'); await wait(300); out.push('tp:'+d.camera.mode+' vm:'+d.vm.enabled);
          d.setView('fp'); await wait(300); out.push('fp:'+d.camera.mode+' vm:'+d.vm.enabled);
          return out.join(' | '); }''')
        print('view:', r)
        await pg.evaluate("window.__dttc.ui.isOpen() && window.__dttc.ui.close()")
        await pg.keyboard.press('p'); await pg.wait_for_timeout(300)
        k = await pg.evaluate("window.__dttc.camera.mode")
        print('after P:', k)
        errs = [l for l in logs if 'PAGEERROR' in l and 'Testfehler' not in l]
        ok = r.startswith('start:fp vm:true') and 'tp:tp vm:false' in r and 'fp:fp vm:true' in r and not errs
        for e in errs[:5]: print(e)
        print('RESULT', 'OK' if ok else 'FAIL')
        if not ok: sys.exit(1)
        errs = await pg.evaluate("window.__errs")
        for e in errs[:5]: print('ERR', e[:600])
        for l in logs:
            if 'error' in l.lower() or 'PAGEERROR' in l: print(l[:800])
        await b.close()
asyncio.run(main())

