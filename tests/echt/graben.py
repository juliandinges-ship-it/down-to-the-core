# Gräbt rund um jedes Gerät und aus einem Stollen darunter; meldet, wie viel der Standfläche danach in der Luft hängt (soll 0 % sein).
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pw import S, fab
IDS = 'trichter sieb brecher kiespresse raeumer zusammen teiler sortierer2 sortierer3 ofen1 ofen2 ofen3 pumpe luefter bagger generator windrad solar akku verteiler strommast baustrahler'.split()
bad = 0
with S() as s:
    s.new(); fab(s); s.js(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'messen.js')).read())
    for id in IDS:
        for unten in (False, True):
            r = s.js("([id, u]) => { F.reset(); const r = F.place(id, 0.3, 0.4, { yaw: 0.4 }); if (!r.ok) return { fehlt: r.reason, frei: 100 }; T.frame(3); const p = __dttc.state.placed[0], c = F.campaign(p, u); return { ...F.gap(p), gegraben: c.ok }; }", [id, unten])
            ok = r['frei'] == 0; bad += not ok; print('✓' if ok else '✗', id, 'von unten' if unten else 'von oben', r, flush=True)
print('alles fest' if not bad else f'{bad} Fälle mit Boden in der Luft'); sys.exit(1 if bad else 0)
