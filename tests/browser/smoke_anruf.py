# 0.5.364: Hanne ruft an, mit echten Tasten: klingeln, Tab, Antworten 1–3, Geschenk, auflegen; verpasster Anruf und Rückruf im Tablet; Aufnahme wird abgespielt
import asyncio, io, json, os, sys, wave
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)) + '/'
STUB = open(D + 'stub.js').read()
w = io.BytesIO(); q = wave.open(w, 'wb'); q.setnchannels(1); q.setsampwidth(2); q.setframerate(8000); q.writeframes(b'\0\0' * 8000 * 2); q.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width': 1280, 'height': 800}); errs, bad, asked = [], [], []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        async def route(r): await r.fulfill(body=STUB if 'babylon.js' in r.request.url else '', content_type='application/javascript')
        await pg.route('**/lib/babylon/**', route)
        async def snd(r):
            asked.append(r.request.url.split('/')[-1])
            if r.request.url.endswith('.json'): await r.fulfill(body='{"de":["start_kern"],"en":[],"spieler/de":["start_a_1"],"spieler/en":[]}', content_type='application/json')
            else: await r.fulfill(body=w.getvalue(), content_type='audio/mpeg')
        await pg.route('**/assets/sound/anruf/**', snd)
        await pg.goto('http://localhost:8765/index.html?dev'); await pg.wait_for_selector('.newg', timeout=20000); await pg.click('.newg')
        await pg.wait_for_selector('.clickplay', timeout=60000); await pg.click('.clickplay')
        await pg.evaluate("() => { Object.defineProperty(document, 'pointerLockElement', { get: () => document.getElementById('c'), configurable: true }); document.dispatchEvent(new Event('pointerlockchange')); }")
        def check(ok, msg):
            print(('OK   ' if ok else 'FEHLGESCHLAGEN ') + msg)
            if not ok: bad.append(msg)
        js = pg.evaluate; txt = lambda s: js("(s) => { const e = document.querySelector(s); return e && !e.hidden ? e.innerText : ''; }", s)
        answers = lambda: pg.wait_for_selector('.ca, .cl.end', timeout=15000)
        await pg.wait_for_selector('#ringcard:not([hidden])', timeout=15000); check('Tablet nehmen' in await txt('#ringcard'), 'es klingelt nach dem Start')
        await pg.keyboard.press('Tab'); await pg.wait_for_selector('.cl.ring .ctake'); await pg.wait_for_timeout(900); await pg.screenshot(path=D + 'out_anruf_klingelt.png')
        check(not await txt('#ringcard') and 'ruft an' in await txt('.ctime') and not any('.mp3' in a for a in asked), 'Tab nimmt das Tablet, dort klingelt es weiter, noch spricht niemand')
        await pg.click('.clater'); await pg.wait_for_timeout(300); check(await js("() => !window.__dttc.ui.isOpen() && !window.__dttc.state.calls.start"), 'Später: sie versucht es noch einmal')
        await pg.keyboard.press('Tab'); await pg.click('.tb .cb'); await pg.wait_for_selector('.cl:not(.ring) .csay'); await pg.keyboard.press('Tab'); await pg.wait_for_timeout(60); check(await js("() => window.__dttc.ui.isOpen()"), 'Rückruf: sie ist sofort dran, Tab legt nicht aus Versehen auf')
        await pg.wait_for_timeout(400); check('Grundstück' in await txt('.csay') and await txt('.cwho') == 'HANNE' and await js("() => !document.querySelector('.ca')"), 'ihr Satz steht als Untertitel da, Antworten kommen danach')
        await pg.keyboard.press('Space'); await answers(); check(await js("() => document.querySelectorAll('.ca').length") == 3, 'Leertaste zeigt alles, drei Antworten')
        await pg.keyboard.press('1'); await pg.wait_for_timeout(900)
        check('start_a_1.mp3' in asked and 'start_kern.mp3' not in asked and await js("() => { const c = document.querySelector('.cl').classList; return c.contains('me') && !c.contains('talk'); }") and await txt('.cwho') == 'DU' and 'so lange' in await txt('.csay'), 'erst sprichst du deinen Satz, Hanne wartet'); await pg.screenshot(path=D + 'out_anruf_du.png')
        await pg.wait_for_function("() => document.querySelector('.cl').classList.contains('talk')", timeout=6000); await pg.wait_for_timeout(500); check(await txt('.cwho') == 'HANNE', 'dann antwortet sie'); check('start_kern.mp3' in asked and await js("() => document.querySelector('.cl').classList.contains('talk')"), 'Aufnahme wird geladen und gespielt')
        await js("() => window.__dttc.ui.refresh()"); await answers(); check('Erdkern' in await txt('.csay'), 'eine Auffrischung stört den Satz nicht')
        await pg.keyboard.press('2'); await pg.keyboard.press('Space'); await pg.keyboard.press('Space'); await answers(); await pg.wait_for_timeout(150); await pg.keyboard.press('2'); await pg.keyboard.press('Space'); await pg.wait_for_timeout(200)
        check('Kinderschaufel erhalten' in await txt('.cgot') and await js("() => window.__dttc.state.tool") == 'kinderschaufel', 'Geschenk kommt an und wird angezeigt')
        await pg.keyboard.press('Space'); await answers(); await pg.screenshot(path=D + 'out_anruf.png'); await pg.click('.ca'); await pg.wait_for_function("() => !document.querySelector('.cl').classList.contains('me')", timeout=9000); await pg.keyboard.press('Space'); await answers(); await pg.screenshot(path=D + 'out_anruf_ende.png'); check(await js("() => document.activeElement.classList.contains('chang') && document.querySelector('.cl').classList.contains('end')") and bool(await txt('.chint')), 'letzter Satz mit Hinweis und Auflegen')
        await pg.keyboard.press('1'); await pg.wait_for_timeout(400); check(await js("() => window.__dttc.state.tool") == 'kinderschaufel', 'Auflegen mit 1 legt das Werkzeug nicht weg')
        check(await js("() => !window.__dttc.ui.isOpen() && window.__dttc.state.calls.start === 1"), 'aufgelegt, Spiel läuft weiter')
        # später: Anruf bei 35 m, über das Tablet zurückrufen
        await js("() => { window.__dttc.state.stats.maxDepth = 36; }"); await pg.keyboard.press('Tab'); await pg.wait_for_selector('.tb .cb'); check('Hanne zurückrufen' in await txt('.tb .cb'), 'Tablet bietet den Rückruf an')
        await pg.click('.tb .cb'); await pg.wait_for_selector('.cl .csay'); await pg.keyboard.press('Space'); await answers(); check('Fünfunddreißig' in await txt('.csay'), 'Rückruf führt zum Anruf bei 35 m')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(700)
        if await js("() => window.__dttc.ui.isOpen()"): await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        check(await js("() => window.__dttc.state.calls.tief35 === 1"), 'mittendrin aufgelegt: dieser Anruf kommt nicht noch einmal')
        # abgeschaltet: kein Rückruf im Tablet
        print('Fehler:', errs); await b.close(); sys.exit(1 if bad or errs else 0)
asyncio.run(main())
