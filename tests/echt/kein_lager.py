# 0.5.320: ohne Lager im echten Spiel: Baumenü, Bauen, Abbauen, Kohlesack im Laden, Karre, Generator, Computer-Reiter
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from pw import S
bad = []
def check(ok, tx):
    print(('  ✓ ' if ok else '  ✗ FEHLER: ') + tx)
    if not ok: bad.append(tx)
with S() as s:
    s.new(); s.js("() => { __dttc.game.dispatch({ type: 'slot', i: 0 }); }"); s.js("() => { const d = window.__dttc, u = d.ui, o = u.toast.bind(u); window.__m = []; u.toast = (m, k, ms) => { __m.push(m); return o(m, k, ms); }; d.state.minute = 720; d.state.money = 3000; }")
    # Baumenü: Katalog, Generator wählen, aufstellen
    r = s.js("""() => { const d = window.__dttc, S = d.state; d.ctrl.setPos(0, d.grid.heightAt(0, -6) + 0.05, -6); d.camera.yaw = 0; d.camera.pitch = 0.55; T.frame(5); T.tap('Tab'); T.frame(5); document.querySelector('.tb .ap[data-a=bauen]').click(); const g = [...document.querySelectorAll('.tb .ord h3')].map((b) => b.textContent).join(' '); document.querySelector('.tb [data-k=strom]').click(); T.frame(3);
      return [d.ui.isOpen(), g, document.querySelector('.tb .de').innerText.replace(/\\n/g, ' | ')]; }""")
    check(r[0] and 'Bahn' in r[1] and 'Aufstellen' in r[2] and '800' in r[2], f'Katalog: {r}'); s.shot('k_katalog')
    r = s.js("""() => { const d = window.__dttc, S = d.state; document.querySelector('.tb [data-b]').click(); T.frame(5); document.querySelector('.clickplay')?.click(); T.frame(20); return [d.ui.isOpen(), d.builder.active, d.builder.selId, d.builder.valid, d.builder.reason, S.money, document.getElementById('buildbar').innerText.replace(/\\n/g, ' | ')]; }""")
    check(not r[0] and r[1] and r[2] == 'generator' and r[3] and r[5] == 3000, f'gewählt, noch nichts bezahlt: {r}'); s.shot('k_bauen')
    r = s.js("""() => { const d = window.__dttc, S = d.state; T.click(); T.frame(5); const a = S.money, n = S.placed.length; T.tap('KeyQ'); T.frame(20); const p = T.prompt(); T.tap('KeyX'); T.frame(5); return [a, n, p, S.money, S.placed.length, __m.slice(-3)]; }""")
    check(r[0] == 2200 and r[1] == 1 and r[3] in (3000, 3030) and r[4] == 0, f'aufgestellt 800 € weg, abgebaut 800 € zurück: {r}')
    # Laden: Kohlesack
    r = s.js("""async () => { const d = window.__dttc, S = d.state, B = await import(new URL('src/world/buildings.js', location.href).href), L = (await import(new URL('src/world/generator.js', location.href).href)).LAYOUT.shop, w = B.shopWaresWorld(d.grid.heightAt(L.x, L.z)).find((q) => q.kind === 'coal');
      const c = Math.cos(L.rot), si = Math.sin(L.rot), at = (x, z) => [L.x + x * c + z * si, L.z - x * si + z * c], P = at(-2.0, 0.9); d.ctrl.setPos(P[0], d.grid.heightAt(L.x, L.z) + 0.3, P[1]); T.frame(20);
      const dx = w.x - d.ctrl.x, dz = w.z - d.ctrl.z; d.camera.yaw = Math.atan2(dx, dz); d.camera.pitch = 0.5; T.frame(20); return [T.prompt(), document.getElementById('warecard').innerText.replace(/\\n/g, ' | ')]; }""")
    check('Sack Kohle' in r[1] and '200' in r[1], f'Kohlesack im Laden anvisiert: {r}'); s.shot('k_laden')
    r = s.js("() => { const d = window.__dttc, S = d.state; T.tap('KeyE'); T.frame(20); const h = d.game.held(); d.camera.pitch = 0.2; T.frame(20); return [S.money, h && h.id, h && h.load.kohle, __m.slice(-2)]; }")
    check(r[0] in (2800, 2830) and r[1] == 'kohlesack' and r[2] == 25, f'gekauft, in der Hand: {r}'); s.shot('k_sack_hand')
    r = s.js("""() => { const d = window.__dttc, S = d.state; d.ctrl.setPos(0, d.grid.heightAt(0, -6) + 0.05, -6); d.camera.yaw = 0; d.camera.pitch = 0.5; T.frame(5); d.game.dispatch({ type: 'place', item: 'generator', x: 0, y: d.grid.heightAt(0, -4.4), z: -4.4, yaw: 0 }); T.frame(10);
      T.tap('KeyG'); T.frame(10); const lies = S.conts.find((c) => c.id === 'kohlesack'); return [lies && lies.where, T.prompt()]; }""")
    check(r[0] == 'world', f'abgestellt: {r}'); s.shot('k_sack_boden')
    r = s.js("""() => { const d = window.__dttc, S = d.state; T.tap('KeyG'); T.frame(10); const p = T.prompt(); T.tap('KeyE'); T.frame(10); return [p, (S.placed[0] || {}).fuel || 0, S.conts.filter((c) => c.id === 'kohlesack').length, d.game.held(), __m.slice(-2)]; }""")
    check(r[1] > 24 and r[2] == 0 and r[3] is None, f'eingefüllt, Sack weg: {r}')
    r = s.js("() => { const d = window.__dttc; d.camera.mode = 'tp'; T.frame(5); d.act({ type: 'buyCoal' }); T.frame(30); return d.game.held() && d.game.held().id; }"); check(r == 'kohlesack', 'dritte Person mit Sack'); s.shot('k_sack_tp')
    r = s.js("() => { const d = window.__dttc; d.camera.mode = 'fp'; d.openShop(); T.frame(3); T.tap('Digit2'); T.frame(3); return [...document.querySelectorAll('.scard .nm')].map((e) => e.textContent); }")
    check(len(r) >= 3, f'Reiter Maschinen: {r}'); s.shot('k_maschinen')
    # 0.5.321: Theke an der rechten Wand, Computer mit E
    r = s.js("""async () => { const d = window.__dttc; d.ui.close(); document.querySelector('.clickplay')?.click(); T.frame(20); d.state.minute = 720; const L = (await import(new URL('src/world/generator.js', location.href).href)).LAYOUT.shop, c = Math.cos(L.rot), si = Math.sin(L.rot), at = (x, z) => [L.x + x * c + z * si, L.z - x * si + z * c], P = at(3.5, 1.1), Q = at(5, 1.1);
      d.ctrl.setPos(P[0], d.grid.heightAt(L.x, L.z) + 0.3, P[1]); T.frame(10); d.camera.yaw = Math.atan2(Q[0] - P[0], Q[1] - P[1]); d.camera.pitch = 0.05; T.frame(30); const p = T.prompt(); return p; }"""); s.shot('k_computer')
    n = s.js("() => { const d = window.__dttc; T.tap('KeyE'); T.frame(5); return d.ui.isOpen() && document.querySelectorAll('.shoptabs button').length; }"); check(n == 4, f'Computer mit E geöffnet ({r}, {n} Reiter)')
    e = [l for l in s.logs if 'PAGEERROR' in l or l.startswith('error')]; check(not [l for l in e if 'accounts.google' not in l], 'keine Fehlermeldung ' + ' | '.join(e[:3]))
print('alles bestanden' if not bad else '%d fehlgeschlagen' % len(bad)); sys.exit(1 if bad else 0)
