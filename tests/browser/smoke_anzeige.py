# 0.5.276: the texts at the bottom of the screen (hint, build bar, tool and bars, FPS, version) never cover each other, whatever the window size
import asyncio, sys, os
D = os.path.dirname(os.path.abspath(__file__)) + '/'
from playwright.async_api import async_playwright
STUB=open(D + 'stub.js').read()
SIZES = [(640,480),(800,600),(960,540),(1100,700),(1199,700),(1200,700),(1280,720),(1366,768),(1600,900),(1920,1080),(2560,1440)]
FPS = {'normal': '60 FPS · 1.00x', 'dev': 'DEV · 60 FPS · 1.00x · Frame 114.0 ms · Render 107.8 ms · Meshes 2.4 ms · DC 296 · Obj 124'}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width':1280,'height':800})
        logs=[]
        pg.on('pageerror', lambda e: logs.append('PAGEERROR: '+str(e)))
        async def route(r):
            if 'babylon.js' in r.request.url: await r.fulfill(body=STUB, content_type='application/javascript')
            else: await r.fulfill(body='', content_type='application/javascript')
        await pg.route('https://cdn.babylonjs.com/**', route)
        await pg.goto('http://localhost:8765/index.html?dev')
        await pg.wait_for_selector('.newg', timeout=20000)
        await pg.click('.newg')
        await pg.wait_for_timeout(6000)
        await pg.click('.clickplay')
        await pg.wait_for_timeout(800)
        # loops off and nothing painted (without a graphics card that takes minutes; sizes and places stay the same), fixed texts instead of what it writes
        await pg.evaluate('''() => { for (let i = setTimeout(() => {}, 0); i > 0; i--) clearInterval(i); document.body.style.visibility = 'hidden'; const u=window.__dttc.ui; u.isOpen() && u.close(); u.hud.classList.remove('hidden');
          window.__set = { prompt: u.prompt.bind(u), fps: u.fps.bind(u), bar: u.buildbar.bind(u), card: u.infoCard.bind(u) }; u.prompt = u.fps = u.buildbar = u.infoCard = () => {};
          window.__card = ([{ name: 'Trichter', lines: [{ t: '320 kg / 500 kg', fill: 0.64 }, { t: 'kein Ausgang – Band anschließen', warn: true, fill: null }] }]);
          __set.prompt([['E','Aufzug: Haltestelle wählen · 40 m'],['F','Zu dunkel? Stirnlampe gibt es im Minenbedarf']]); }''')
        bad = []
        for w, h in SIZES:
            await pg.set_viewport_size({'width': w, 'height': h})
            for name, txt in FPS.items():
                for build in (False, True):
                    r = await pg.evaluate('''([txt, build]) => {
                      __set.fps(txt, true); __set.card(build ? null : window.__card);
                      __set.bar(build ? '<div class="bsel"><div class="ico"></div><div><div class="bnm">Förderband</div></div></div><div class="help">' + 'R drehen · Mausrad wählen · Klick bauen · X aufheben · '.repeat(3) + '</div>' : null);
                      const q = (s) => [s, document.querySelector(s).getBoundingClientRect()], out = [];
                      const L = [q('#prompt'), q('#infocard'), q('.toolcard'), q('.bars'), q('#fps'), q('#version'), ...(build ? [q('#buildbar')] : [])];
                      for (const [s, a] of L) if (s === '#infocard' && build) { if (a.width) out.push('card in build mode'); } else if (a.width < 5 || a.left < 0 || a.right > innerWidth || a.bottom > innerHeight || (s !== '#infocard' && a.top < innerHeight * (innerHeight < 500 ? 0.3 : 0.4))) out.push(s + ' outside');
                      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i][1], c = L[j][1];
                        if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 1 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 1) out.push(L[i][0] + ' x ' + L[j][0]); }
                      { const c = document.querySelector('#infocard').getBoundingClientRect(), o = document.querySelector('.hud-tr').getBoundingClientRect(); if (c.width && o.bottom > c.top) out.push('#infocard x .hud-tr'); }
                      return out; }''', [txt, build])
                    if r: bad.append(f'{w}x{h} {name}{" build" if build else ""}: ' + ', '.join(r))
        for l in bad + logs: print(l)
        ok = not bad and not logs
        print('RESULT', 'OK' if ok else 'FAIL')
        await b.close()
        if not ok: sys.exit(1)
asyncio.run(main())
