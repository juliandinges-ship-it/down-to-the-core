# Plays with real key presses (pointer lock is faked): build mode on/off, groups, place, pick up with X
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
        # fake pointer lock (headless browsers cannot lock the mouse)
        await pg.evaluate("() => { Object.defineProperty(document, 'pointerLockElement', { get: () => document.getElementById('c'), configurable: true }); document.dispatchEvent(new Event('pointerlockchange')); }")
        await pg.wait_for_timeout(200)
        out = {}
        async def key(k, wait=250):
            await pg.keyboard.press(k); await pg.wait_for_timeout(wait)
        T = lambda: pg.evaluate("() => [...document.querySelectorAll('.toast')].map(e=>e.innerText).slice(-1)[0] || ''")
        st = "window.__dttc.state"; B = "window.__dttc.builder"
        # 1) empty storage: build mode still opens and explains
        await pg.evaluate(f"() => {{ const it = {st}.items; for (const k in it) it[k] = 0; {st}.known = {{}}; }}")
        await key('b'); out['1_leer'] = await pg.evaluate(f"() => ({{ aktiv: {B}.active, leiste: document.getElementById('buildbar').innerText.slice(0,90) }})")
        await key('b')
        # 2) with pieces: groups, number keys, wheel
        await pg.evaluate(f"() => {{ Object.assign({st}.items, {{ trichter: 2, band: 3, generator: 1, leiter: 2 }}); {st}.money = 5000; }}")
        await key('b'); out['2_auf'] = await pg.evaluate(f"() => ({{ aktiv: {B}.active, gruppen: {B}.groups().map(g => g.id).join(','), wahl: {B}.selected().id }})")
        await key('1'); a = await pg.evaluate(f"() => {B}.selected().id")
        await key('2'); b2 = await pg.evaluate(f"() => {B}.selected().id")
        await key('2'); c = await pg.evaluate(f"() => {B}.selected().id")
        await pg.mouse.wheel(0, 100); await pg.wait_for_timeout(200); d = await pg.evaluate(f"() => {B}.selected().id")
        out['2_tasten'] = [a, b2, c, d]
        await key('b'); out['2_zu'] = await pg.evaluate(f"() => {B}.active")
        # 3) belts used up: still in the bar (known), build mode opens
        await pg.evaluate(f"() => {{ {st}.items.band = 0; {st}.items.trichter = 0; {st}.items.generator = 0; {st}.items.leiter = 0; }}")
        await key('b'); out['3_band_bekannt'] = await pg.evaluate(f"() => ({{ aktiv: {B}.active, sichtbar: {B}.visible().map(x => x.id).join(',') }})")
        await key('b')
        # 4) every game event once (cave-in on top of you, warnings, orders …) – handlers must not crash
        out['4_events'] = await pg.evaluate('''() => { const d = window.__dttc, g = d.game, p = g.player, h0 = d.state.health;
          for (const ev of [{ type: 'caveWarn', x: p.x, y: p.y, z: p.z }, { type: 'cavein', x: p.x, y: p.y + 1, z: p.z, R: 1.5 }, { type: 'orders', n: 2 },
            { type: 'orderDone', order: { mat: 'kupfererz', reward: 100 } }, { type: 'coupled' }, { type: 'found', mat: 'kupfererz' }, { type: 'dumped', kg: 5 }, { type: 'tbm', on: false, core: true }, { type: 'perk', id: 'kapital' }]) g.emit(ev);
          return { gesundheitVorher: h0, nachher: d.state.health }; }''')
        await pg.wait_for_timeout(300)
        # 5) change a key binding in the menu: build mode on N; N was free; then put build on X (pick up) → swapped
        await pg.evaluate("() => { localStorage.removeItem('dttc_keys'); window.__dttc.input.resetBindings(); window.__dttc.openMenu(); }")
        await pg.wait_for_timeout(200)
        clickKey = "() => [...document.querySelectorAll('.kbrow')].find(r => r.firstChild.textContent === 'Baumodus').querySelector('button').click()"
        await pg.evaluate(clickKey); await pg.keyboard.press('n'); await pg.wait_for_timeout(150)
        lbl = await pg.evaluate("() => [...document.querySelectorAll('.kbrow')].find(r => r.firstChild.textContent === 'Baumodus').querySelector('button').innerText")
        await pg.evaluate(clickKey); await pg.keyboard.press('x'); await pg.wait_for_timeout(150)
        out['5_tasten'] = await pg.evaluate("() => ({ bau: window.__dttc.input.bind.build, aufheben: window.__dttc.input.bind.pickup, gespeichert: JSON.parse(localStorage.getItem('dttc_keys')).build, steuerung: document.querySelector('.panel.menu .controls').innerText.slice(0, 60) })")
        out['5_label_nach_N'] = lbl
        await pg.evaluate("() => { window.__dttc.input.resetBindings(); window.__dttc.ui.close(); }")
        # 6) tips: first one appears after a few seconds, handbook opens with H and lists every tip
        await pg.evaluate("() => localStorage.removeItem('dttc_tips_seen')")
        await pg.wait_for_timeout(5500)
        out['6_tipp'] = await pg.evaluate("() => { const e = document.getElementById('tipcard'); return e && !e.classList.contains('hidden') ? e.innerText.slice(0, 80) : null; }")
        await key('h')
        out['6_handbuch'] = await pg.evaluate("() => ({ offen: !!document.querySelector('.panel.handbook'), themen: document.querySelectorAll('.hitem').length, lore: [...document.querySelectorAll('.hitem')].map(d => d.innerText).find(t => t.startsWith('Lore')).slice(0, 120) })")
        await key('h'); out['6_zu'] = await pg.evaluate("() => !document.querySelector('.panel.handbook')")
        # 7) performance test from the menu: runs 5 phases, shows a result, report contains it
        await pg.evaluate("() => window.__dttc.perfTest()")
        await pg.wait_for_timeout(2000)

        await pg.wait_for_timeout(15500)
        out['7_leistung'] = await pg.evaluate("() => ({ panel: !!document.querySelector('.panel.perf'), zeilen: document.querySelectorAll('.panel.perf tr').length, bericht: window.__dttc.report().split('\\n').find(l => l.startsWith('Leistungstest')).slice(0, 90) })")
        await pg.evaluate("() => window.__dttc.ui.close()")
        # (aiming + X is covered by tests/sim/routes.test.mjs – the stub browser has no real camera)
        out['errors'] = logs[-8:]
        print('RESULT', json.dumps(out, ensure_ascii=False, indent=1))
        await b.close()
asyncio.run(main())
