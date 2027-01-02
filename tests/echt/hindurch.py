# Zielt mit der Maus auf und neben Geräte: durch eine Maschine hindurch wird nicht gegraben, daneben schon.
import os, sys; D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
from pw import S, fab
bad = 0
def soll(n, r, frei):
    global bad; ok = (r[0] > 0) == frei; bad += not ok; print('✓' if ok else '✗', n, r, flush=True)
with S() as s:
    s.new(); s.js("() => { __dttc.game.dispatch({ type: 'slot', i: 0 }); }"); fab(s); s.js(open(os.path.join(D, 'messen.js')).read())
    s.js("""() => { F.mine = (from, at, sec = 3) => { const D = __dttc, st = D.state; D.builder.active = false; D.ctrl.setPos(from[0], F.ground(from[0], from[1]) + 0.1, from[1]); T.frame(6); T.lookAt(at[0], F.ground(0, 0) + at[1], at[2]); T.frame(8); const n = st.stats.hits || 0, z = T.hud().target; T.each = () => { st.carry = {}; st.stamina = 100; }; T.mouse(true); T.sec(sec); T.mouse(false); T.each = null; return [(st.stats.hits || 0) - n, z]; }; }""")
    for id in 'generator akku pumpe luefter trichter brecher kiespresse sieb teiler zusammen sortierer3 raeumer'.split():
        r = s.js("(id) => { F.reset(); const r = F.place(id, 0, 0, { yaw: 0 }); if (!r.ok) return [9, r.reason]; T.frame(3); const f = F.GA.footprint(__dttc.state.placed[0])[0], z = f.z0 - 0.4; const x = id === 'pumpe' ? -0.5 : 0; return F.mine([x, z], [x, 0, z + 1.3]); }", id); soll(id + ' anzielen', r, False)
        r = s.js("(id) => { F.reset(); F.place(id, 0, 0, { yaw: 0 }); T.frame(3); const f = F.GA.footprint(__dttc.state.placed[0])[0], z = f.z0 - 0.4; return F.mine([0, z], [0, 0, z - 1.4]); }", id); soll(id + ' im Rücken', r, True)
    soll('ohne Gerät', s.js("() => { F.reset(); return F.mine([0, -1.2], [0, 0, 0.2]); }"), True)
    soll('aufs Band', s.js("() => { F.reset(); F.route('band', { x: -5, z: 0 }, { x: 5, z: 0 }); T.frame(3); return F.mine([0.3, -1.2], [0.3, 0, 0.1]); }"), False)
    soll('Leiter davor', s.js("() => { F.reset(); F.raw({ t: 'leiter', x: 0, y: F.ground(0, 0), z: 0, yaw: 0 }); return F.mine([0, -1.2], [0, 0, 0.5]); }"), True)
    soll('Schacht vom Aufzug aus', s.js("() => { F.reset(); F.place('aufzug', 0, 0, { aim: F.aim(0, 0) }); T.frame(5); return F.mine([0, 0], [0.05, -0.3, 0.05]); }"), True)
    soll('unter dem Band hindurch', s.js("() => { F.reset(); F.route('band', { x: -5, z: 0 }, { x: 5, z: 0 }); T.frame(3); return F.mine([0.3, -1.2], [0.3, 0, -0.4], 0.5); }"), True)
    soll('Schulteransicht: Gerät nur hinter dir', s.js("() => { F.reset(); F.place('generator', 0, 0); __dttc.setView('tp'); T.frame(30); return F.mine([0, -1.4], [0, 0, -3]); }"), True)
    r = s.js("() => { F.reset(); F.place('ofen1', 0, 0); __dttc.setView('tp'); T.frame(30); return F.mine([0, -1.7], [0, 0, -0.6]); }"); soll('Schulteransicht: Ofen davor', r, False)
    s.js("() => { __dttc.setView('fp'); F.reset(); F.place('generator', 0, 0); F.mine([0, -1.1], [0, 0, 0.4], 1); }"); print(s.shot('im_weg')); print([l for l in s.logs if 'PAGEERROR' in l])
print('alles richtig' if not bad else f'{bad} falsch'); sys.exit(1 if bad else 0)
