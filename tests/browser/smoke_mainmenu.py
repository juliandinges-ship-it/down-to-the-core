import asyncio, sys, os
D = os.path.dirname(os.path.abspath(__file__)) + '/'
from playwright.async_api import async_playwright
STUB=open(D + 'stub.js').read()
# 0.5.115: Hauptmenü mit Unteransichten (Spielstände, Erfolge, Einstellungen, Credits, Beenden)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        async def route(r):
            if 'babylon.js' in r.request.url: await r.fulfill(body=STUB, content_type='application/javascript')
            else: await r.fulfill(body='', content_type='application/javascript')
        await pg.route('https://cdn.babylonjs.com/**', route)
        await pg.add_init_script("localStorage.setItem('dttc_save_v1', " + repr(open(D + 'save_pre.json').read()) + ")")
        await pg.goto('http://localhost:8765/index.html')
        await pg.wait_for_selector('.cont', timeout=20000)
        ok = [True]
        async def view(btn, needle):
            await pg.click(btn); await pg.wait_for_timeout(500)
            txt = await pg.evaluate("document.querySelector('.startbox').innerText")
            good = needle in txt; ok[0] = ok[0] and good
            print(('OK  ' if good else 'FAIL'), btn, '->', needle)
            await pg.click('.sback'); await pg.wait_for_selector('.cont', timeout=5000)
        await view('.go-slots', 'Platz 1')
        await view('.go-ach', 'Erfolge')
        await view('.go-settings', 'Lautstärke')
        await view('.go-credits', 'Babylon.js')
        # 0.5.144: Schatten im Hauptmenü abschalten, bleibt gespeichert
        await pg.click('.go-settings'); await pg.wait_for_selector('[data-k=shadows]'); on = await pg.is_checked('[data-k=shadows]'); await pg.click('[data-k=shadows]'); await pg.wait_for_timeout(300)
        saved = await pg.evaluate("JSON.parse(localStorage.getItem('dttc_settings')).shadows"); good = on and saved is False; ok[0] = ok[0] and good; print(('OK  ' if good else 'FAIL'), 'Schatten aus, gespeichert'); await pg.click('.sback'); await pg.wait_for_selector('.cont', timeout=5000)
        await pg.click('.quit'); await pg.wait_for_timeout(300)
        print('errors:', errs)
        await pg.screenshot(path=D + 'out_mm.png')
        await b.close()
        sys.exit(0 if ok[0] and not errs else 1)
asyncio.run(main())
