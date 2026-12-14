import asyncio, sys, os, json
D = os.path.dirname(os.path.abspath(__file__)) + '/'
from playwright.async_api import async_playwright
STUB=open(D + 'stub.js').read()
# 0.5.117: Controller – Menü mit Steuerkreuz bedienen, Spiel starten, laufen und umsehen (gefälschtes Gamepad)
FAKE = """
window.__pad = { axes:[0,0,0,0], b:{} };
const mk = () => ({ id:'Fake Pad', connected:true, axes: window.__pad.axes.slice(), buttons: Array.from({length:17},(_,i)=>({pressed:!!window.__pad.b[i], value: window.__pad.b[i]===true?1:(window.__pad.b[i]||0)})) });
navigator.getGamepads = () => [mk()];
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        async def route(r):
            if 'babylon.js' in r.request.url: await r.fulfill(body=STUB, content_type='application/javascript')
            else: await r.fulfill(body='', content_type='application/javascript')
        await pg.route('https://cdn.babylonjs.com/**', route)
        await pg.add_init_script(FAKE)
        await pg.add_init_script("localStorage.setItem('dttc_save_v1', " + repr(open(D + 'save_pre.json').read()) + ")")
        await pg.goto('http://localhost:8765/index.html?dev')
        await pg.wait_for_selector('.cont', timeout=20000)
        ok = []
        async def press(i, ms=150):
            await pg.evaluate(f"window.__pad.b[{i}]=true"); await pg.wait_for_timeout(ms)
            await pg.evaluate(f"window.__pad.b[{i}]=false"); await pg.wait_for_timeout(ms)
        await press(13)  # Steuerkreuz unten -> Fokus
        foc = await pg.evaluate("document.activeElement && document.activeElement.className")
        ok.append(('Fokus auf Weiterspielen', 'cont' in (foc or '')))
        await press(13)
        foc2 = await pg.evaluate("document.activeElement && document.activeElement.className")
        ok.append(('Steuerkreuz bewegt den Fokus', foc2 != foc))
        await press(12)
        await press(0)  # A -> Weiterspielen
        await pg.wait_for_selector('.clickplay', timeout=60000)
        await press(0)  # A -> Spiel startet
        await pg.wait_for_timeout(800)
        pm = await pg.evaluate("document.querySelector('.clickplay') === null")
        ok.append(('A startet das Spiel (ohne Mausklick)', pm))
        x0 = await pg.evaluate("[window.__dttc.ctrl.x, window.__dttc.ctrl.z, window.__dttc.camera.yaw]")
        await pg.evaluate("window.__pad.axes=[0,-1,1,0]"); await pg.wait_for_timeout(1500); await pg.evaluate("window.__pad.axes=[0,0,0,0]")
        x1 = await pg.evaluate("[window.__dttc.ctrl.x, window.__dttc.ctrl.z, window.__dttc.camera.yaw]")
        ok.append(('linker Stick bewegt die Figur', abs(x1[0]-x0[0]) + abs(x1[1]-x0[1]) > 0.3))
        ok.append(('rechter Stick dreht die Kamera', abs(x1[2]-x0[2]) > 0.2))
        await press(9)  # Start -> Pause
        await pg.wait_for_selector('.panel.menu', timeout=5000)
        ok.append(('Start öffnet das Pausenmenü', True))
        await press(1)  # B -> zurück ins Spiel
        await pg.wait_for_timeout(600)
        gone = await pg.evaluate("document.querySelector('.panel.menu') === null")
        ok.append(('B schließt das Pausenmenü', gone))
        await pg.evaluate("window.__dttc.openMenu()"); await pg.wait_for_timeout(400)
        sec = await pg.evaluate("document.querySelector('.panel.menu').innerText.includes('Stick-Empfindlichkeit') && document.querySelector('.panel.menu').innerText.includes('Totzone')")
        ok.append(('Einstellungen zeigen Controller-Regler', sec))
        await pg.evaluate("(()=>{const b=[...document.querySelectorAll('.panel.menu .kbrow')].filter(r=>/Springen/.test(r.innerText)).pop().querySelector('button'); b.click();})()")
        await pg.evaluate("window.__pad.b[2]=true"); await pg.wait_for_timeout(250); await pg.evaluate("window.__pad.b[2]=false"); await pg.wait_for_timeout(300)
        nb = await pg.evaluate("[...document.querySelectorAll('.panel.menu .kbrow')].filter(r=>/Springen/.test(r.innerText)).pop().querySelector('button').textContent")
        ok.append(('Belegung per Tastendruck geändert (Springen -> X)', nb == 'X'))
        await pg.evaluate("localStorage.removeItem('dttc_padkeys')")
        await pg.evaluate("window.__dttc.game.addFind('ammonit'); window.__dttc.game.addFind('ammonit')")
        await pg.evaluate("window.__dttc.openMenu()"); await pg.wait_for_timeout(300)
        await pg.evaluate("[...document.querySelectorAll('.panel.menu button')].find(x=>/Fundst/.test(x.textContent)).click()"); await pg.wait_for_timeout(300)
        ft = await pg.evaluate("document.querySelector('.panel').innerText")
        ok.append(('Fundstücke-Seite zeigt Ammonit zweimal und Verkaufen', 'Ammonit' in ft and '2× im Besitz' in ft and 'Doppelte verkaufen' in ft))
        await pg.evaluate("[...document.querySelectorAll('.panel button')].find(x=>/Doppelte/.test(x.textContent)).click()"); await pg.wait_for_timeout(300)
        ft2 = await pg.evaluate("document.querySelector('.panel').innerText")
        ok.append(('Doppelte verkaufen lässt eines übrig', '1× im Besitz' in ft2))
        for n, g in ok: print('OK  ' if g else 'FAIL', n)
        print('errors:', errs)
        await b.close()
        sys.exit(0 if all(g for _, g in ok) and not errs else 1)
asyncio.run(main())
