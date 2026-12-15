# Feststecken (0.5.133): Figur wird in den Fels geklemmt, W gedrückt halten → sie kommt frei; der F9-Bericht nennt die Bewegung
import asyncio, sys, os
D = os.path.dirname(os.path.abspath(__file__)) + '/'
from playwright.async_api import async_playwright
STUB = open(D + 'stub.js').read()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        async def route(r): await r.fulfill(body=STUB if 'babylon.js' in r.request.url else '', content_type='application/javascript')
        await pg.route('https://cdn.babylonjs.com/**', route); await pg.add_init_script("localStorage.setItem('dttc_save_v1', " + repr(open(D + 'save.json').read()) + ")")
        await pg.goto('http://localhost:8765/index.html?dev'); await pg.wait_for_selector('.cont', timeout=20000); await pg.click('.cont'); await pg.wait_for_selector('.clickplay', timeout=40000); await pg.click('.clickplay'); await pg.wait_for_timeout(800)
        a = await pg.evaluate("() => { const d=window.__dttc, g=d.grid, x=7, z=7, y=g.heightAt(x,z)-6; for (const h of [0.3,0.9,1.5,2.1]) g.dig(x, y+h, z, 1.6, 3); d.ctrl.setPos(x+0.95, y+0.1, z); window.__p=[x,y,z]; return [d.ctrl.freeDirs(), d.ctrl.penetration(d.ctrl.x,d.ctrl.y,d.ctrl.z)]; }")
        await pg.keyboard.down('w'); 
        for _ in range(60):
            await pg.wait_for_timeout(500)
            if await pg.evaluate("(() => { const c=window.__dttc.ctrl; return c.penetration(c.x,c.y,c.z); })()") <= 4: break
        await pg.keyboard.up('w')
        r = await pg.evaluate("() => { const c=window.__dttc.ctrl; return [c.freeDirs(), c.penetration(c.x,c.y,c.z), Math.hypot(c.x-__p[0], c.y-__p[1], c.z-__p[2])]; }")
        await pg.keyboard.press('F9'); await pg.wait_for_timeout(500); txt = await pg.evaluate("(document.querySelector('.reporttxt')||{}).value || ''")
        line = [l for l in txt.split('\n') if l.startswith('Bewegung')]; print(a, r, line, errs[:3])
        ok = a[1] > 4 and r[0] >= 3 and r[2] < 4 and line and not errs; print('RESULT', 'ok' if ok else 'FEHLER'); await b.close(); sys.exit(0 if ok else 1)
asyncio.run(main())
