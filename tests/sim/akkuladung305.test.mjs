// 0.5.305: Akku und Bleispeicher behalten beim Aufheben ihre Ladung
import { check, done } from './_helpers.mjs';
import { Game, newState, normalizeState } from '../../src/game/game.js';
import { BATT, nextCharge } from '../../src/game/power.js';
const W = { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true, floorY: () => 0 };
const mk = () => { const s = newState(1), g = new Game(s, W); s.placed = []; s.conts = []; return { s, g, put: (item, x) => { const r = g.dispatch({ type: 'place', item, x, y: 0, z: 0, yaw: 0 }); return r.p; }, up: (p) => g.dispatch({ type: 'unplace', index: s.placed.indexOf(p) }).ok }; };
for (const id of ['akku', 'bleispeicher']) {
  const { s, g, put, up } = mk(), cap = BATT[id].cap; s.items[id] = 3; const a = put(id, 0), b = put(id, 5), c = put(id, 10); check(!a.e && !b.e && !c.e, `${id}: neu gekauft ist leer`);
  a.e = cap * 0.25; b.e = cap; check(up(a) && up(b) && up(c) && s.items[id] === 3, 'alle drei aufgehoben'); check(nextCharge(s, id) === cap, 'der volle kommt zuerst');
  const l = normalizeState(JSON.parse(JSON.stringify(s))); check(nextCharge(l, id) === cap && l.cells[id].length === 2, 'Ladung übersteht Speichern und Laden');
  const p = put(id, 0), q = put(id, 5), r = put(id, 10); check(p.e === cap && q.e === cap * 0.25 && !r.e, 'hingestellt mit genau der alten Ladung, nichts doppelt'); check(nextCharge(s, id) === 0, 'Lager leer');
  up(p); up(q); up(r); check(g.dispatch({ type: 'sellItem', id }).ok && s.cells[id].length === 2, 'verkauft wird zuerst der leere'); g.dispatch({ type: 'sellItem', id }); check(s.cells[id].length === 1 && s.cells[id][0] === cap, 'dann der schwächere'); g.dispatch({ type: 'sellItem', id }); check(s.cells[id].length === 0, 'ohne Geräte keine Ladung');
  s.items[id] = 1; check(!put(id, 0).e, 'ein neuer danach ist leer'); }
{ const { s, put, up } = mk(); s.items.akku = 1; s.items.bleispeicher = 1; const a = put('akku', 0); a.e = 3000; up(a); check(!put('bleispeicher', 5).e && put('akku', 0).e === 3000, 'jede Sorte für sich'); }
{ const { s, put, up } = mk(); s.items.generator = 1; const g = put('generator', 0); g.e = 5; up(g); check(!s.cells, 'andere Geräte sind nicht betroffen'); }
done();
