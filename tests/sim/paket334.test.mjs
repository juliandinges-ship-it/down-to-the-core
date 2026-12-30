// 0.5.334: ein Druck auf E leert alle Eimer, eigene Taste (R) für Schubkarre und Lore, Lore nur schieben, Speicherpult und Werkzeugständer weg
import { check, done } from './_helpers.mjs';
import { readFileSync } from 'node:fs';
const { Game, newState } = await import('../../src/game/game.js'), { pushGrip, pushStep, capOfCart } = await import('../../src/game/rails.js');
const src = (f) => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8');
const mk = (loads, id = 'eimer_gross') => { const s = newState(1), g = new Game(s, { insideProperty: () => true, sellPit: { x: 27, y: 0, z: 2.6 } }); s.conts = loads.map((load, i) => ({ uid: i + 1, id, where: i ? 'belt' : 'hand', load: { ...load } })); s.held = 1; s.slots = [0, 1, 2, 3, 4].map((i) => (i < loads.length ? { c: i + 1 } : null)); return { s, g, rest: () => s.conts.map((c) => g.loadOf(c.load)) }; };
const near = (a, b) => Math.abs(a - b) < 0.01;

// ---- alle Eimer auf einmal ----
{ const T = mk([{ erde: 12 }, { erde: 5, feldstein: 3 }, { lehm: 4 }]), P = T.g.pits[0], want = 17 * T.g.sellPrice('erde') + 3 * T.g.sellPrice('feldstein') + 4 * T.g.sellPrice('lehm'), r = T.g.dispatch({ type: 'dumpInto', pit: true, n: 0 });
  check(r.ok && near(r.kg, 24) && T.rest().every((k) => k === 0), `Annahme: drei Eimer mit einem Druck leer (${r.kg} kg)`); check(near(P.load.erde, 17) && near(P.load.feldstein, 3) && near(P.load.lehm, 4), 'jeder Rohstoff kommt vollständig an'); check(near(r.worth, want), `Erlös stimmt (${r.worth} €)`); }
{ const T = mk([{ erde: 12 }, { feldstein: 12 }]), c = { t: 'lore', x: 0, y: 0, z: 0, yaw: 0, load: {} }; T.s.placed.push(c); const r = T.g.dispatch({ type: 'dumpInto', index: 0 }); check(r.ok && near(c.load.erde, 12) && near(c.load.feldstein, 12) && T.rest().every((k) => k === 0), 'Lore: beide Eimer mit einem Druck'); }
{ const T = mk([{ erde: 12 }, { erde: 12 }]), c = { t: 'lore', x: 0, y: 0, z: 0, yaw: 0, load: { erde: 485 } }; T.s.placed.push(c); const r = T.g.dispatch({ type: 'dumpInto', index: 0 }); check(r.ok && near(r.kg, 15) && near(c.load.erde, capOfCart(c)) && near(T.rest()[0] + T.rest()[1], 9), `fast volle Lore: der Rest bleibt im Eimer (${T.rest()})`); }
{ const T = mk([{}, { erde: 5 }]); check(near(T.g.carriedAll(), 5) && T.g.dispatch({ type: 'dumpInto', pit: true, n: 0 }).ok, 'auch mit leerem Eimer in der Hand'); check(!T.g.dispatch({ type: 'dumpInto', pit: true, n: 0 }).ok, 'nichts mehr da: Meldung'); }
{ const T = mk([{ kohle: 25 }]); T.s.conts[0].id = 'eimer_gross'; T.s.conts.push({ uid: 9, id: 'kohlesack', where: 'belt', load: { kohle: 25 } }); T.g.dispatch({ type: 'dumpInto', pit: true, n: 0 }); check(T.s.conts.find((c) => c.uid === 9).load.kohle === 25, 'ein Sack Kohle am Mann wird nicht mit verkauft'); }
{ const T = mk([{ eisenerz: 6, erde: 2 }, { eisenerz: 6 }]), o = { t: 'ofen1', x: 0, y: 0, z: 0, yaw: 0, load: {} }; T.s.placed.push(o); const r = T.g.dispatch({ type: 'dumpInto', index: 0 }); check(r.ok && near(o.load.eisenerz, 12) && !o.load.erde && near(T.g.carriedAll(), 2), 'Schmelzofen nimmt aus allen Eimern nur das Erz'); }

// ---- Schubkarre in die Lore ----
{ const T = mk([{ erde: 40, feldstein: 10 }], 'schubkarre'), c = { t: 'lore', x: 0, y: 0, z: 0, yaw: 0, load: {} }; T.s.placed.push(c); const r = T.g.dispatch({ type: 'dumpInto', index: 0 }); check(r.ok && near(r.kg, 50) && near(c.load.feldstein, 10), 'die Schubkarre lässt sich in die Lore kippen'); }

// ---- nur schieben ----
for (const yaw of [0, 1.1, Math.PI]) for (const side of [1, -1]) {
  const v = { x: 0, z: 0, yaw }, f = [Math.sin(yaw), Math.cos(yaw)], at = (d) => [-f[0] * d * side, -f[1] * d * side], G = pushGrip(v, ...at(1.6), 0); let bad = pushStep(v, G, ...at(1.6)) !== 0 || pushStep(v, G, ...at(2.2)) !== 0;
  const d = pushStep(v, G, ...at(1.0)); bad = bad || !near(d, 0.35 * side); check(!bad, `Blick ${yaw.toFixed(1)}, Seite ${side}: heranlaufen schiebt weg (${d.toFixed(2)} m), zurückgehen zieht nicht`);
}
{ const v = { x: 0, z: 0, yaw: 0 }, G = pushGrip(v, 1.2, 0.1, 0); check(pushStep(v, G, 1.2, 0.1) === 0 && near(pushStep(v, G, 1.2, 0.4), 0.3) && pushStep(v, G, 1.2, -0.5) === 0, 'seitlich angefasst: sie fährt, wohin man schaut, ohne Sprung'); }

// ---- Tasten und Welt ----
{ const m = src('main.js'), b = src('world/buildings.js'); check(/grabAct === 'release'/.test(m) && !/railAct = 'push'/.test(m) && !/K\('sprint'\) \+ '\+' \+ K\('interact'\)/.test(m), 'Schieben und Loslassen liegen nicht mehr auf E'); check(!/saveBox|rackBack|deco_rack/.test(b) && /c\.gone/.test(b), 'Speicherpult und Werkzeugständer sind weg'); }
done();
