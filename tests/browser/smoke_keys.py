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
        await pg.route('**/lib/babylon/**', route)
        await pg.add_init_script("localStorage.setItem('dttc_save_v1', " + json.dumps(open(D + 'save_rail.json').read()) + ")")
        await pg.goto('http://localhost:8765/index.html?dev')
        await pg.wait_for_selector('.cont', timeout=20000); await pg.click('.cont'); await pg.wait_for_timeout(6000)
        await pg.click('.clickplay'); await pg.wait_for_timeout(300)
        await pg.evaluate("() => { const g = window.__dttc.game, S = g.s; S.held && g.dispatch({ type: 'slot', i: S.slots.findIndex((q) => q && q.c === S.held) }); }")   # Dose an den Gürtel: Bauen geht nur mit freien Händen
        # fake pointer lock (headless browsers cannot lock the mouse)
        await pg.evaluate("() => { Object.defineProperty(document, 'pointerLockElement', { get: () => document.getElementById('c'), configurable: true }); document.dispatchEvent(new Event('pointerlockchange')); }")
        await pg.wait_for_timeout(200)
        out = {}
        async def key(k, wait=250):
            await pg.keyboard.press(k); await pg.wait_for_timeout(wait)
        T = lambda: pg.evaluate("() => [...document.querySelectorAll('.toast')].map(e=>e.innerText).slice(-1)[0] || ''")
        st = "window.__dttc.state"; B = "window.__dttc.builder"
        # 1) 0.5.350: B does nothing any more, Tab opens the tablet on its home screen and closes it again
        await key('b'); out['1_b_tot'] = await pg.evaluate(f"() => !{B}.active && !window.__dttc.ui.isOpen()")
        await key('Tab', 400); out['1_home'] = await pg.evaluate("() => [document.querySelectorAll('.tb .ap').length, document.querySelectorAll('.tb .wi').length, !!document.querySelector('.tb .lift')]")
        await key('Tab', 400); out['1_zu'] = await pg.evaluate("() => !window.__dttc.ui.isOpen()")
        # 2) choose a part, the wheel browses, Tab goes back to the parts, right click ends building
        await pg.evaluate(f"() => {{ {st}.money = 5000; window.__dttc.tablet('bauen'); document.querySelector('.tb [data-k=foerderung]').click(); document.querySelector('.tb [data-w=trichter]').click(); document.querySelector('.tb [data-b]').click(); }}"); await pg.wait_for_timeout(300)
        out['2_auf'] = await pg.evaluate(f"() => [{B}.active, {B}.selId]")
        await pg.mouse.wheel(0, 100); await pg.wait_for_timeout(200); out['2_rad'] = await pg.evaluate(f"() => {B}.selId")
        await key('Tab', 400); out['2_tab'] = await pg.evaluate("() => (document.querySelector('.tb [data-w][aria-pressed=true]') || {dataset:{}}).dataset.w")
        await key('Tab', 400); await pg.mouse.click(300, 300, button='right'); await pg.wait_for_timeout(250); out['2_zu'] = await pg.evaluate(f"() => {B}.active")
        # 3) hands full: no building
        await pg.evaluate(f"() => {{ const d = window.__dttc, u = {st}.nextUid++; {st}.conts.push({{ uid: u, id: 'eimer_klein', where: 'hand', load: {{}} }}); {st}.held = u; d.tablet('bauen', 'trichter'); document.querySelector('.tb [data-b]').click(); }}"); await pg.wait_for_timeout(200)
        out['3_voll'] = await pg.evaluate(f"() => {{ const r = [{B}.active, window.__dttc.ui.isOpen()]; {st}.held = null; window.__dttc.ui.close(); return r; }}"); await pg.wait_for_timeout(300)
        assert out['1_b_tot'] and out['1_home'] == [8, 4, True] and out['1_zu'] and out['2_auf'] == [True, 'trichter'] and out['2_rad'] == out['2_tab'] != 'trichter' and out['2_zu'] is False and out['3_voll'] == [False, True], out
        # 4) every game event once (orders, finds …) – handlers must not crash
        out['4_events'] = await pg.evaluate('''() => { const d = window.__dttc, g = d.game, p = g.player, h0 = d.state.health;
          for (const ev of [{ type: 'orders', n: 2 },
            { type: 'orderDone', order: { mat: 'kupfererz', reward: 100 } }, { type: 'coupled' }, { type: 'found', mat: 'kupfererz' }, { type: 'dumped', kg: 5 }, { type: 'tbm', on: false, core: true }, { type: 'perk', id: 'kapital' }]) g.emit(ev);
          return { gesundheitVorher: h0, nachher: d.state.health }; }''')
        await pg.wait_for_timeout(300)
        # 5) change a key binding in the menu: tablet on N; N was free; then put it on X (pick up) → swapped
        await pg.evaluate("() => { localStorage.removeItem('dttc_keys'); window.__dttc.input.resetBindings(); window.__dttc.openMenu(); }")
        await pg.wait_for_timeout(200)
        clickKey = "() => [...document.querySelectorAll('.kbrow')].find(r => r.firstChild.textContent === 'Tablet').querySelector('button').click()"
        await pg.evaluate(clickKey); await pg.keyboard.press('n'); await pg.wait_for_timeout(150)
        lbl = await pg.evaluate("() => [...document.querySelectorAll('.kbrow')].find(r => r.firstChild.textContent === 'Tablet').querySelector('button').innerText")
        await pg.evaluate(clickKey); await pg.keyboard.press('x'); await pg.wait_for_timeout(150)
        out['5_tasten'] = await pg.evaluate("() => ({ tablet: window.__dttc.input.bind.inventory, aufheben: window.__dttc.input.bind.pickup, gespeichert: JSON.parse(localStorage.getItem('dttc_keys')).inventory, steuerung: document.querySelector('.panel.menu .controls').innerText.slice(0, 60) })")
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
