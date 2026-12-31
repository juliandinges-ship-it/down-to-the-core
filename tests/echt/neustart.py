# 0.5.311: Weg eines Spielers: Hauptmenü mit laufender Welt dahinter → „Neues Spiel“ → Laden ansehen, zwei Eimer kaufen, Grube am Tag.
# Voraussetzung wie in README.md (aufbau.sh, Server auf 8790).
import sys, time, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pw import S, PORT
bad = []
def check(ok, msg):
    print(('✓ ' if ok else '✗ FEHLGESCHLAGEN: ') + msg, flush=True)
    if not ok: bad.append(msg)
FREMD = "() => { const sc = BABYLON.EngineStore.LastCreatedScene, o = new Set(); for (const m of sc.meshes) { const x = m.material; if (x && x.getScene() !== sc) o.add(m.name + ':' + x.name); } return [...o]; }"
with S() as s:
    s.new({'menuWorld': True}); s.js("async () => { await window.__dttc.save(); }"); time.sleep(1)
    s.pg.goto(f'http://localhost:{PORT}/index.html?dev'); t = time.time()
    while time.time() - t < 200 and not s.js("() => !!(window.BABYLON && BABYLON.EngineStore.LastCreatedScene && BABYLON.EngineStore.LastCreatedScene.meshes.length > 200 && window.__loopCb)"): time.sleep(2)
    time.sleep(5); s.js("() => { window.__alt = BABYLON.EngineStore.LastCreatedScene; }")
    s.pg.click('.newg'); t = time.time()
    while time.time() - t < 240 and not s.js("() => !!(window.__dttc && window.__loopCb && document.querySelector('.clickplay'))"): time.sleep(1)
    s.js("() => { T.frame(2); document.querySelector('.clickplay').click(); T.frame(5); }")
    check(s.js("() => window.__alt !== BABYLON.EngineStore.LastCreatedScene"), 'das neue Spiel hat eine eigene Szene')
    # Solarmodul und Grubenlampe hinstellen, dann alle Materialien prüfen
    print('  gebaut:', s.js("""() => { const d = window.__dttc, g = d.game, S = d.state; S.minute = 720; S.money = 5000; const out = [];
      for (const [it, x, z, h] of [['solar', 0, 0, 0], ['grubenlampe', 4, 0, 520200], ['band', -4, 0, 0]]) { S.items[it] = 10; out.push(it + ' ' + JSON.stringify(g.dispatch({ type: 'place', item: it, x, y: d.grid.heightAt(x, z), z, yaw: 0, len: 2, h, lg: 0 }).ok)); } T.frame(5); return out; }"""))
    f = s.js(FREMD); check(not f, 'kein Bauteil benutzt Material aus der alten Welt ' + ', '.join(f))
    check(s.js("() => !BABYLON.EngineStore.LastCreatedScene.meshes.some((m) => /^sp(1|2|Board)/.test(m.name))"), 'Grundstücksschild ist weg')
    s.js("() => { const d = window.__dttc; d.ctrl.setPos(27.2, d.grid.heightAt(27.2, 24) + 0.1, 24); d.camera.yaw = Math.atan2(4, -12); d.camera.pitch = 0; T.frame(20); }"); s.shot('n_laden')
    # zwei Eimer über den Steckbrief
    n = s.js("""() => { const d = window.__dttc; for (let i = 0; i < 2; i++) { d.ui.openWare(d.game, d.act, { kind: 'container', id: 'eimer_klein' }); T.frame(1); const b = document.querySelector('.panel.ware .warehead button.buy'); window.__txt = b.textContent + (b.disabled ? ' (gesperrt)' : ''); b.click(); T.frame(2); if (d.ui.panel) d.ui.close(); }
      return [d.state.conts.filter((c) => c.id === 'eimer_klein').length, window.__txt]; }""")
    check(n[0] == 2, f'zwei kleine Eimer im Laden gekauft ({n})')
    n = s.js("""() => { const d = window.__dttc, S = d.state; for (const [kind, id] of [['tool', 'spaten'], ['tool', 'spaten'], ['container', 'schubkarre'], ['container', 'schubkarre']]) { d.ui.openWare(d.game, d.act, { kind, id }); T.frame(1); document.querySelector('.panel.ware .warehead button.buy').click(); T.frame(2); if (d.ui.panel) d.ui.close(); }
      return [S.tools.filter((t) => t === 'spaten').length, S.chest.length, S.conts.filter((c) => c.id === 'schubkarre').length]; }""")
    check(n == [2, 1, 2], f'zwei Spaten (einer in der Kiste) und zwei Schubkarren gekauft ({n})')
    # auf Solarmodul zielen: erkannt, aber ohne gelbe Ecken
    r = s.js("""() => { const d = window.__dttc; d.state.held = null; d.ctrl.setPos(0.55, d.grid.heightAt(0.55, -2.6) + 0.05, -2.6); T.frame(3); d.camera.yaw = 0; d.camera.pitch = 0.3; T.frame(30);
      const F = () => BABYLON.EngineStore.LastCreatedScene.meshes.some((m) => m.name === 'hoverFrame'), a = d.builder.hoverIndex, e1 = F(), tx = document.body.innerText.includes('Solarmodul');
      d.builder.toggle(true); T.frame(10); const bau = d.builder.active, e2 = F(); d.builder.toggle(false); T.frame(5); return [a, e1 || e2, tx, bau]; }""")
    check(r[0] >= 0 and r[2] and not r[1] and r[3], f'Solarmodul anvisiert (auch im Baumodus): Name im Hinweis, keine gelben Ecken ({r})'); s.shot('n_ziel')
    # 0.5.318: der Hinweis zum angeschauten Teil darf in keinem Bild fehlen (flackerte bis 0.5.317)
    r = s.js("""() => { let n = 0, tx = new Set(); for (let i = 0; i < 60; i++) { T.frame(1, 22); if (window.__dttc.builder.hoverIndex >= 0) n++; tx.add(T.prompt()); } return [n, tx.size]; }""")
    check(r[0] == 60 and r[1] == 1, f'Hinweis steht ruhig, 60 Bilder lang ({r})')
    # 0.5.318: nach dem Wackeln beim Graben bleibt der Horizont waagerecht, egal wohin man sich dreht (kippte bis 63 Grad)
    for mode in ('fp', 'tp'):
        r = s.js("""(mode) => { const d = window.__dttc, S = d.state, c = d.camera, was = [c.mode, S.tool, c.yaw, c.pitch]; c.mode = mode; if (!S.tools.includes('spitzhacke')) S.tools.push('spitzhacke'); S.tool = 'spitzhacke'; S.carry = {};
          d.ctrl.setPos(8, d.grid.heightAt(8, -8) + 0.05, -8); c.yaw = 0; c.pitch = 1.1; T.frame(5); let shook = 0; T.each = () => { c.cam.getViewMatrix(true); shook = Math.max(shook, Math.abs(c.cam.rotation.z)); }; T.mouse(true); T.sec(1.5); T.mouse(false); T.sec(1.5);
          c.pitch = 0.3; let worst = 0; for (let y = 0; y < 6.3; y += 0.4) { c.yaw = y; T.frame(2); const v = c.cam.getViewMatrix(true).clone().invert().m; worst = Math.max(worst, Math.abs(Math.asin(Math.max(-1, Math.min(1, v[1])))) * 57.3); }
          T.each = null; [c.mode, S.tool, c.yaw, c.pitch] = was; return [shook > 0, Math.round(worst * 10) / 10]; }""", mode)
        check(r[0] and r[1] < 0.5, f'Horizont bleibt waagerecht nach dem Graben, Ansicht {mode} ({r[1]} Grad)')
    # offene Grube 4 m tief am Tag, danach Nacht
    r = s.js("""() => { const d = window.__dttc, x = -10, z = 8, y = d.grid.heightAt(x, z); for (let a = -4; a <= 4; a += 1) for (let b = -4; b <= 4; b += 1) for (let c = 0; c <= 3; c += 1) d.terrain.grid ? d.terrain.grid.dig(x + a, y - c, z + b, 1.3) : 0;
      d.ctrl.setPos(x, y - 3.9, z); T.frame(80); const h = () => document.body.innerText.includes('Zu dunkel?'), tief = y - d.ctrl.y, tag = h(); d.state.minute = 1430; T.frame(40); return [Math.round(tief * 10) / 10, tag, h()]; }""")
    check(r[0] > 2.5 and not r[1], f'offene Grube am Tag: kein Stirnlampen-Hinweis ({r})'); check(r[2], 'nachts kommt der Hinweis')
    e = [l for l in s.logs if 'PAGEERROR' in l or l.startswith('error')]; check(not [l for l in e if 'accounts.google' not in l], 'keine Fehlermeldung ' + ' | '.join(e[:3]))
print('alles bestanden' if not bad else '%d fehlgeschlagen' % len(bad)); sys.exit(1 if bad else 0)
