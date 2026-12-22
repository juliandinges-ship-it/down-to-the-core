# Schaufelradbagger im Browser: kaufen, aufstellen, starten, Menü, Speichern + Laden (mit Babylon-Attrappe)
import asyncio, sys, os, json
D = os.path.dirname(os.path.abspath(__file__)) + '/'
from playwright.async_api import async_playwright
STUB = open(D + 'stub.js').read()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_' not in m.text and '404' not in m.text else None)
        async def route(r): await r.fulfill(body=STUB if 'babylon.js' in r.request.url else '', content_type='application/javascript')
        await pg.route('https://cdn.babylonjs.com/**', route)
        sv = json.load(open(D + 'save.json')); sv.update(money=500000, gear=['taschenlampe'], placed=[], digs=[], minute=600)
        await pg.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('dttc_save_v1', " + repr(json.dumps(sv)) + ")}")
        async def start():
            await pg.goto('http://localhost:8765/index.html?dev'); await pg.wait_for_selector('.cont', timeout=20000); await pg.click('.cont'); await pg.wait_for_selector('.clickplay', timeout=40000); await pg.click('.clickplay'); await pg.wait_for_timeout(1000)
        await start()
        r = await pg.evaluate('''() => { const d=window.__dttc, g=d.game, st=d.state, B=d.builder, o={};
          o.gesperrt = g.dispatch({type:'buyItem',id:'srad_b'}).reason; o.kauf = g.dispatch({type:'buyItem',id:'srad_a'}).ok; o.geld = st.money;
          B.toggle(true); B.select('srad_a'); B.update(null, 0, 0, 0, -11); o.vorschau = [B.valid, B.reason]; const T = B.target;
          o.steht = g.dispatch({type:'place', ...T}).ok; B.toggle(false); const p = st.placed[0]; g.powerUse = () => ({});
          d.ui.openSrad(g, p, () => {}); o.menue = document.querySelector('.panel, .window, #ui')?.textContent.includes('Scheibe 1') || document.body.textContent.includes('Scheibe 1');
          [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Bagger starten')).click(); o.an = p.on; d.ui.close();
          for (let i = 0; i < 3600; i++) { g.sradTick(0.1); p.load = {}; } B.syncSrad(0.1, {x:0,y:2,z:0}, null, d.ctrl); o.lay = p.lay; o.q = p.q; o.y = d.grid.raycast(p.ox, 4, p.oz + 4, 0, -1, 0, 20).y;
          // eine Leiter, unter der der Boden weggegraben ist, darf nicht in der Luft hängen bleiben
          st.placed.push({ t: 'leiter', x: p.ox, y: -0.2, z: p.oz + 4, yaw: 0 }); B.onPlaced(st.placed[st.placed.length - 1]); g.sradTick(0.05); o.leiter = st.placed.some((q) => q.t === 'leiter') ? 'haengt' : 'weg';
          return o; }''')
        # feste Zeile beim Stehenbleiben (0.5.148): Puffer voll halten, nach ein paar Sekunden steht der Grund oben
        await pg.click('.clickplay') if await pg.query_selector('.clickplay') else None
        await pg.evaluate("() => { const d=window.__dttc, p=d.state.placed[0]; p.load={erde:1e5}; d.input.locked=true; }")
        for _ in range(60):
            await pg.wait_for_timeout(500)
            if 'Puffer voll' in await pg.evaluate("document.querySelector('#stopline').textContent"): break
        meld = await pg.evaluate("document.querySelector('#stopline').textContent"); print('meldung:', meld[:200])
        await pg.evaluate("() => { window.__dttc.state.placed[0].load={}; }")
        await pg.evaluate("() => window.__dttc.save(true)"); await pg.wait_for_timeout(1500)
        await start()
        r2 = await pg.evaluate("() => { const d=window.__dttc, p=d.state.placed.find((q)=>q.t==='srad_a'); return p && { lay: p.lay, on: p.on, y: d.grid.raycast(p.ox, 4, p.oz + 4, 0, -1, 0, 20).y }; }")
        # unten in der Grube: E fährt nach oben; „Zurück zum Laden“ landet auf festem Boden, auch wenn der Platz vor dem Haus weggebaggert ist
        await pg.evaluate("() => { const d=window.__dttc, p=d.state.placed.find((q)=>q.t==='srad_a'); p.on=false; const c=Math.cos(p.yaw), s=Math.sin(p.yaw), v=-4.6, z=0; d.ctrl.setPos(p.ox+v*c+z*s, p.oy-1.5, p.oz-v*s+z*c); }"); await pg.wait_for_timeout(1500)
        lift = {'unten': await pg.evaluate("window.__dttc.ctrl.y")}; await pg.keyboard.press('e')
        for _ in range(60): # (langsame Testrechner: warten, bis die Fahrt zu Ende ist)
            await pg.wait_for_timeout(500)
            if await pg.evaluate("window.__dttc.ctrl.y") > -0.6: break
        await pg.wait_for_timeout(2500); lift['oben'] = await pg.evaluate("window.__dttc.ctrl.y"); lift['prompt'] = await pg.evaluate("document.body.textContent.includes('Aufzug')")
        await pg.evaluate("() => { const d=window.__dttc, p=d.state.placed.find((q)=>q.t==='srad_a'); p.ox=27.2; p.oz=11; d.ctrl.setPos(27.2, -1, 11); d.openMenu(); }"); await pg.wait_for_timeout(500); await pg.evaluate("() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Zurück zum Laden')).click()"); await pg.wait_for_timeout(800)
        home = await pg.evaluate("() => { const c=window.__dttc.ctrl; return [c.x, c.y, c.z, Math.hypot(c.x-27.2, c.z-11)]; }")
        print(r, r2, lift, home, errs[:5])
        ok = r['leiter'] == 'weg' and 'Schaufelradbagger' in meld and 'Puffer voll' in meld and r['gesperrt'] == 'requires' and r['kauf'] and r['vorschau'][0] and r['steht'] and r['menue'] and r['an'] and r['lay'] == 1 and r['y'] < -1.8 and r2 and r2['lay'] == 1 and r2['y'] < -1.8 and not errs and lift['unten'] < -1 and lift['oben'] > -0.6 and home[3] > 5
        print('RESULT', 'ok' if ok else 'FEHLER'); await b.close(); sys.exit(0 if ok else 1)
asyncio.run(main())
