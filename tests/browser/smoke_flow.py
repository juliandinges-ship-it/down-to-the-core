import asyncio, sys, os
D=os.path.dirname(os.path.abspath(__file__))+'/'
from playwright.async_api import async_playwright
STUB=open(D+'stub.js').read()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':1280,'height':800}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('console',lambda m: errs.append('C:'+m.text) if m.type=='error' else None)
        async def route(r):
            if 'babylon.js' in r.request.url: await r.fulfill(body=STUB,content_type='application/javascript')
            else: await r.fulfill(body='',content_type='application/javascript')
        await pg.route('https://cdn.babylonjs.com/**',route)
        await pg.add_init_script("localStorage.setItem('dttc_save_v1', "+repr(open(D+'save_pre.json').read())+")")
        ok=[]
        async def chk(n,c): ok.append((n,bool(c))); print('OK  ' if c else 'FAIL',n)
        await pg.goto('http://localhost:8765/index.html?dev'); await pg.wait_for_selector('.cont',timeout=20000)
        # 1 settings: world off/on
        await pg.click('.go-settings'); await pg.wait_for_timeout(300)
        await pg.evaluate("[...document.querySelectorAll('.startbox label.chk')].find(l=>/Spielwelt/.test(l.textContent)).querySelector('input').click()"); await pg.wait_for_timeout(500)
        await chk('Option Spielwelt abschalten geht', await pg.evaluate("JSON.parse(localStorage.getItem('dttc_settings')||'{}').menuWorld===false"))
        await pg.click('.sback'); await pg.wait_for_selector('.cont')
        # 2 continue with world off -> loads normally
        await pg.click('.cont'); await pg.wait_for_selector('.clickplay',timeout=30000)
        await chk('Weiterspielen ohne Menüwelt lädt das Spiel', await pg.evaluate("!!window.__dttc && !!window.__dttc.game"))
        # 3 pause -> main menu
        await pg.evaluate("window.__dttc.openMenu()"); await pg.wait_for_timeout(300)
        await pg.evaluate("[...document.querySelectorAll('.panel.menu button')].find(x=>/Hauptmen|Spielst|Beenden/.test(x.textContent)).click()"); await pg.wait_for_timeout(1500)
        await chk('Zurück zum Hauptmenü zeigt Startseite', await pg.evaluate("!!document.querySelector('.cont') || !!document.querySelector('.newg')"))
        # 4 world on again + quick new game while building
        await pg.click('.go-settings'); await pg.evaluate("[...document.querySelectorAll('.startbox label.chk')].find(l=>/Spielwelt/.test(l.textContent)).querySelector('input').click()"); await pg.wait_for_timeout(300)
        await pg.click('.sback'); await pg.wait_for_selector('.cont'); await pg.click('.newg')
        await pg.wait_for_selector('.clickplay',timeout=60000)
        await chk('Neues Spiel während die Menüwelt lädt: kein Absturz', await pg.evaluate("!!window.__dttc.game") and not errs)
        # 5 slots view: delete slot 1 while world could exist
        await pg.evaluate("window.__dttc.openMenu()"); await pg.wait_for_timeout(300)
        await pg.evaluate("[...document.querySelectorAll('.panel.menu button')].find(x=>/Hauptmen|Spielst|Beenden/.test(x.textContent)).click()"); await pg.wait_for_timeout(1500)
        await pg.wait_for_selector('.go-slots'); await pg.click('.go-slots'); await pg.wait_for_selector('.slots')
        await chk('Spielstände-Seite zeigt mehrere Plätze', await pg.evaluate("document.querySelectorAll('.slots > *').length>=3"))
        # 6 language switch
        await pg.click('.sback'); await pg.wait_for_selector('.langs'); await pg.click('.langs button[data-l=en]'); await pg.wait_for_timeout(300)
        await chk('Sprache Englisch im Hauptmenü', await pg.evaluate("document.querySelector('.startbox').innerText.includes('Quit')"))
        await pg.click('.langs button[data-l=de]')
        await chk('keine Fehler im Ablauf', not errs)
        print(errs[:5]); await b.close(); sys.exit(0 if all(g for _,g in ok) else 1)
asyncio.run(main())
