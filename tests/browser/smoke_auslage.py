# 0.5.191: im Minenbedarf eine Ware anschauen -> Karte erscheint; E kauft (Werkzeug nur zu Öffnungszeiten, Bauteil jederzeit)
import asyncio, os, json
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)) + '/'
STUB = open(D + 'stub.js').read()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 1280, 'height': 800})
        logs = []
        pg.on('console', lambda m: logs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
        pg.on('pageerror', lambda e: logs.append('PAGEERROR: ' + str(e)))
        async def route(r):
            await r.fulfill(body=STUB if 'babylon.js' in r.request.url else '', content_type='application/javascript')
        await pg.route('https://cdn.babylonjs.com/**', route)
        await pg.add_init_script("localStorage.setItem('dttc_save_v1', " + json.dumps(open(D + 'save_rail.json').read()) + ")")
        await pg.goto('http://localhost:8765/index.html?dev')
        await pg.wait_for_selector('.cont', timeout=20000); await pg.click('.cont'); await pg.wait_for_timeout(6000)
        await pg.click('.clickplay'); await pg.wait_for_timeout(300)
        await pg.evaluate("() => { Object.defineProperty(document, 'pointerLockElement', { get: () => document.getElementById('c'), configurable: true }); document.dispatchEvent(new Event('pointerlockchange')); }")
        await pg.wait_for_timeout(200)
        out = {}
        st = "window.__dttc.state"
        # Standort im Laden vor den Tischen, Blick auf den Spaten (Laden-Koordinaten (-1.7,1.2) -> (-2.3,-0.6)); Welt über LAYOUT.shop
        aim = """(a) => { const d = window.__dttc, S = d.state, L = a.L, c = Math.cos(L.rot), s = Math.sin(L.rot);
          const W = (lx, lz) => [L.x + lx * c + lz * s, L.z - lx * s + lz * c];
          const [px, pz] = W(a.from[0], a.from[1]), [tx, tz] = W(a.to[0], a.to[1]);
          d.ctrl.setPos(px, d.ctrl.y, pz);
          const dx = tx - px, dz = tz - pz; d.camera.yaw = Math.atan2(dx, dz);
          const ey = d.ctrl.y + 1.55, h = Math.hypot(dx, dz); d.camera.pitch = Math.atan2(ey - a.ty, h); }"""
        # Welt-Layout und Höhe des Ladens vom Spiel lesen
        L = await pg.evaluate("() => { const l = window.__dttc.game.layout || null; return l; }")
        if not L:
            L = await pg.evaluate("async () => { const m = await import('./src/world/generator.js'); return { x: m.LAYOUT.shop.x, z: m.LAYOUT.shop.z, rot: m.LAYOUT.shop.rot }; }")
        y0 = await pg.evaluate("async () => { const d = window.__dttc; return d.grid.heightAt(%f, %f); }" % (L['x'], L['z']))
        async def look(frm, to, ty):
            await pg.evaluate(aim, {'L': L, 'from': frm, 'to': to, 'ty': y0 + ty}); await pg.wait_for_timeout(400)
            await pg.evaluate(aim, {'L': L, 'from': frm, 'to': to, 'ty': y0 + ty}); await pg.wait_for_timeout(500)  # noch einmal zielen: die Figur steht jetzt auf dem Ladenboden
        card = "() => { const e = document.getElementById('warecard'); return e && !e.classList.contains('hidden') ? e.innerText.replace(/\\n/g,' | ') : null; }"
        await pg.evaluate(f"() => {{ {st}.money = 5000; {st}.minute = 720; {st}.tools = ['haende']; {st}.items.generator = 0; }}")
        await look([-1.7, 1.2], [-2.3, -0.6], 1.12)
        out['karte_spaten'] = await pg.evaluate(card)
        await pg.screenshot(path=D + 'out_auslage.png')
        await pg.keyboard.press('e'); await pg.wait_for_timeout(400)
        out['spaten_gekauft'] = await pg.evaluate(f"() => [{st}.tools.includes('spaten'), {st}.money]")
        await pg.wait_for_timeout(300)
        out['karte_nach_kauf'] = await pg.evaluate(card)
        await look([-0.2, 1.2], [-0.8, -0.6], 1.3)
        out['karte_generator'] = await pg.evaluate(card)
        # nachts: Bauteil kaufbar, Werkzeug nicht
        await pg.evaluate(f"() => {{ {st}.minute = 180; }}")
        await pg.keyboard.press('e'); await pg.wait_for_timeout(400)
        out['generator_nachts'] = await pg.evaluate(f"() => {st}.items.generator || 0")
        await look([-1.7, 1.2], [-2.3, -0.9], 1.12)
        out['karte_schaufel_nachts'] = await pg.evaluate(card)
        await pg.keyboard.press('e'); await pg.wait_for_timeout(400)
        out['schaufel_nachts'] = await pg.evaluate(f"() => {st}.tools.includes('schaufel')")
        # wegschauen -> Karte weg
        await pg.evaluate("() => { window.__dttc.camera.yaw += 2.5; }"); await pg.wait_for_timeout(400)
        out['karte_weg'] = await pg.evaluate(card)
        # 0.5.192: Fähigkeiten-Tafel, Ausrüstungs-Tafel, Werkbank
        P = await pg.evaluate("async () => { const m = await import('./src/world/buildings.js'); const o = {}; for (const w of m.SHOP_WARES) o[w.kind + ':' + w.id] = w.p; return o; }")
        await pg.evaluate(f"() => {{ {st}.money = 20000; {st}.minute = 720; {st}.tool = 'spaten'; }}")
        pk = P['skill:kraft']; await look([-3.4, 0.6], [pk[0], pk[2]], pk[1])
        out['karte_kraft'] = await pg.evaluate(card)
        await pg.screenshot(path=D + 'out_tafel.png')
        await pg.keyboard.press('e'); await pg.wait_for_timeout(400)
        out['kraft_stufe'] = await pg.evaluate(f"() => {st}.skills.kraft || 0")
        pk = P['skill:geologe']; await look([-3.4, 0.6], [pk[0], pk[2]], pk[1])
        out['karte_geologe'] = await pg.evaluate(card)
        pl = P['gear:lamp']; await look([3.2, 0.3], [pl[0], pl[2]], pl[1])
        out['karte_lampe'] = await pg.evaluate(card)
        await pg.keyboard.press('e'); await pg.wait_for_timeout(400)
        out['lampe'] = await pg.evaluate(f"() => {st}.gear.includes('taschenlampe')")
        pg_ = P['gear:property']; await look([3.2, 0.3], [pg_[0], pg_[2]], pg_[1])
        out['karte_grund'] = await pg.evaluate(card)
        pb = P['toolup:bench']; await look([-3.6, 0.9], [pb[0], pb[2]], pb[1])
        out['karte_werkbank'] = await pg.evaluate(card)
        await pg.keyboard.press('e'); await pg.wait_for_timeout(400)
        out['spaten_stufe'] = await pg.evaluate(f"() => ({st}.toolUp || {{}}).spaten || 0")
        print(json.dumps(out, ensure_ascii=False, indent=1))
        ok = (out['karte_spaten'] and 'Spaten' in out['karte_spaten'] and '240' in out['karte_spaten']
              and out['spaten_gekauft'][0]
              and out['karte_nach_kauf'] and 'Gekauft' in out['karte_nach_kauf']
              and out['karte_generator'] and 'Generator' in out['karte_generator']
              and out['generator_nachts'] == 1
              and out['karte_schaufel_nachts'] and 'geschlossen' in out['karte_schaufel_nachts'] and not out['schaufel_nachts']
              and out['karte_weg'] is None
              and out['karte_kraft'] and 'Kraft' in out['karte_kraft'] and '0 / 10' in out['karte_kraft'] and out['kraft_stufe'] == 1
              and out['karte_geologe'] and 'Geologe' in out['karte_geologe'] and '{k:' not in out['karte_geologe']
              and out['karte_lampe'] and 'Stirnlampe' in out['karte_lampe'] and out['lampe']
              and out['karte_grund'] and 'Grundstück' in out['karte_grund']
              and out['karte_werkbank'] and 'Spaten' in out['karte_werkbank'] and 'Verbesserung 0 / 3' in out['karte_werkbank'] and out['spaten_stufe'] == 1)
        errs = [l for l in logs if 'PAGEERROR' in l or l.startswith('error')]
        for e in errs[:5]: print('ERR', e[:300])
        print('RESULT', 'OK' if ok and not errs else 'FAIL')
        await b.close()
        raise SystemExit(0 if ok and not errs else 1)
asyncio.run(main())
