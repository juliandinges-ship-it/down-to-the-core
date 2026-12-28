import asyncio, sys, os, json
D = os.path.dirname(os.path.abspath(__file__)) + '/'
from playwright.async_api import async_playwright
STUB=open(D + 'stub.js').read()
# 0.5.108: neuer Laden – Reiter, Abschnitte, Maus, Tasten 1–5, Pfeile + Enter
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
        await pg.route('**/lib/babylon/**', route)
        await pg.goto('http://localhost:8765/index.html?dev')
        await pg.wait_for_selector('.newg', timeout=20000)
        await pg.click('.newg')
        await pg.wait_for_timeout(6000)
        res = {}
        res['tabs'] = await pg.evaluate("() => { const d=window.__dttc; d.state.minute=600; d.state.money=3000; d.openShop(); return [...document.querySelectorAll('.shoptabs button')].map(b=>b.textContent); }")
        await pg.keyboard.press('Digit2'); await pg.wait_for_timeout(100)
        res['gear'] = await pg.evaluate("() => ({ on: document.querySelector('.shoptabs button.on').textContent, buy: document.querySelectorAll('.shopgrid .scard:not(.lock)').length, locked: [...document.querySelectorAll('.scard.lock .ef')].map(e=>e.textContent), secs: [...document.querySelectorAll('.shopsec span')].map(e=>e.textContent) })")
        # mouse: buy the Stirnlampe (cheap) by clicking its button
        res['mouse'] = await pg.evaluate("() => { const c=[...document.querySelectorAll('.scard')].find(e=>e.textContent.includes('Stirnlampe')); c.querySelector('.buy').click(); return window.__dttc.state.gear.includes('taschenlampe'); }")
        res['owned'] = await pg.evaluate("() => [...document.querySelectorAll('.schip')].map(e=>e.textContent)")
        # keyboard: tab 1, arrow right twice, Enter buys the selected skill
        await pg.keyboard.press('Digit1'); await pg.wait_for_timeout(100)
        before = await pg.evaluate("() => [document.querySelector('.scard.sel .nm').textContent, JSON.stringify(window.__dttc.state.skills)]")
        await pg.keyboard.press('ArrowRight'); await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(100)
        sel = await pg.evaluate("() => document.querySelector('.scard.sel .nm').textContent")
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(100)
        after = await pg.evaluate("() => JSON.stringify(window.__dttc.state.skills)")
        res['keys'] = [before, sel, after]
        # 0.5.109: upgrade cards for owned tools (tab 4) – buy one with the mouse
        await pg.evaluate("() => { const d=window.__dttc; d.act({type:'buyTool',id:'schaufel'}); }"); await pg.keyboard.press('Digit4'); await pg.wait_for_timeout(100)
        res['sell'] = await pg.evaluate("() => { document.querySelectorAll('.shoptabs button')[4].click(); const n=document.querySelectorAll('.scard.back').length; document.querySelectorAll('.shoptabs button')[3].click(); return n; }")
        res['up'] = await pg.evaluate("() => { const d=window.__dttc; d.state.money=5000; d.ui.refresh(); const c=[...document.querySelectorAll('.scard')].find(e=>e.textContent.includes('Verbesserung')); if(!c) return null; const nm=c.querySelector('.nm').textContent; c.querySelector('.buy').click(); return [nm, JSON.stringify(d.state.toolUp)]; }")
        res['red'] = await pg.evaluate("() => { window.__dttc.state.money = 1; window.__dttc.ui.refresh(); return document.querySelectorAll('.scard .pr.no').length; }")
        # 0.5.190: Bauteile liegen im Katalog des Baumenüs (E im Baumodus), kein Reiter im Laden mehr
        await pg.evaluate("() => { const d=window.__dttc; d.ui.close(); d.state.minute=180; d.ui.openShop(d.game, (c) => d.game.dispatch(c), null, 'catalog', 'teiler'); }"); await pg.wait_for_timeout(200)
        res['cat_tabs'] = await pg.evaluate("() => [...document.querySelectorAll('.shoptabs button')].map(b=>b.textContent)")
        res['cat_open'] = await pg.evaluate("() => document.querySelector('.shopopen').textContent")
        res['build'] = await pg.evaluate("() => [document.querySelectorAll('.shopgrid .scard').length, document.querySelector('.scard .stk') ? document.querySelector('.scard .stk').textContent : '']")
        res['newparts'] = await pg.evaluate("() => ['Zusammenführer','Teiler'].map(n => [...document.querySelectorAll('.scard .nm')].some(e=>e.textContent.includes(n)))")
        await pg.screenshot(path=D + 'out_shop.png')
        await pg.wait_for_timeout(500) # (Escape is ignored for 0.4 s after a panel has opened, on purpose)
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500)
        res['closed'] = await pg.evaluate("() => !window.__dttc.ui.isOpen()")
        print(json.dumps(res, ensure_ascii=False, indent=1))
        ok = (len(res['tabs']) == 5 and 'Maschinen' in res['tabs'][2] and res['sell'] == 1 and len(res['cat_tabs']) == 5 and 'Katalog' in res['cat_open'] and 'Ausrüstung' in res['gear']['on'] and res['gear']['buy'] > 0 and any('Benötigt' in x for x in res['gear']['locked'])
              and res['mouse'] and any('Stirnlampe' in x for x in res['owned']) and before[0] != sel and json.loads(after) != json.loads(before[1])
              and res['up'] and 'Verbesserung' in res['up'][0] and json.loads(res['up'][1]) and all(res['newparts']) and res['red'] > 0 and res['build'][0] > 10 and 'Lager' not in res['build'][1] and res['closed'])
        errs = [l for l in logs if 'PAGEERROR' in l or l.startswith('error')]
        for e in errs[:5]: print('ERR', e[:400])
        print('RESULT', 'OK' if ok and not errs else 'FAIL')
        await b.close()
        sys.exit(0 if ok and not errs else 1)
asyncio.run(main())
