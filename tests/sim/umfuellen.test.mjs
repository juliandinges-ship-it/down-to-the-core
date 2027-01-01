import { check, done, bareState as newState } from './_helpers.mjs';
import { Game } from '../../src/game/game.js';
import { CONTAINERS } from '../../src/data/catalog.js';
const s = newState(1), g = new Game(s, { insideProperty: () => true });
const ids = CONTAINERS.filter((c) => c.id !== 'haende' && !c.sack).map((c) => c.id), capOf = (id) => CONTAINERS.find((c) => c.id === id).cap;
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
// every source into every container
for (const from of ['haende', ...ids]) for (const to of ids) {
  const held = from === 'haende' ? null : { uid: 1, id: from, where: 'hand', load: {} }, c = { uid: 2, id: to, where: 'world', x: 0, y: 0, z: 0, yaw: 0, load: {} };
  s.conts = held ? [held, c] : [c]; s.held = held ? 1 : null; s.carry = {};
  const src = held ? held.load : s.carry; src.erde = 0.6; src.kohle = 0.4;
  const r = g.dispatch({ type: 'pourCont', uid: 2 });
  check(r.ok && Math.abs(sum(c.load) - 1) < 0.01 && !Object.keys(src).length, `${from} → ${to}`);
  const b = g.dispatch({ type: 'pourCont', uid: 2, take: true }); if (!held) { check(b.reason === 'needCont' && Math.abs(sum(c.load) - 1) < 0.01, `${to} → bloße Hände geht nicht`); continue; }
  check(b.ok && Math.abs(sum(src) - Math.min(1, capOf(from))) < 0.01 && Math.abs(sum(src) + sum(c.load) - 1) < 0.01, `${to} → ${from} (nichts geht verloren)`);
}
{ const c = { uid: 2, id: ids[0], where: 'world', load: { erde: capOf(ids[0]) } }; s.conts = [c]; s.held = null; s.carry = { erde: 0.5 };
  check(g.dispatch({ type: 'pourCont', uid: 2 }).reason === 'targetFull' && s.carry.erde === 0.5, 'voller Behälter nimmt nichts mehr');
  s.carry = {}; c.load = {}; check(g.dispatch({ type: 'pourCont', uid: 2, take: true }).reason === 'nothingCarried', 'aus leerem Behälter kommt nichts'); }
done();
