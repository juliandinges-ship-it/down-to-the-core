import { check, done, bareState as newState } from './_helpers.mjs';
import { Game } from '../../src/game/game.js';
import { LAYOUT } from '../../src/world/generator.js';
// selling: a mine cart next to the buyer's scale is sold with everything else
const s = newState(1); s.minute = 600; const g = new Game(s, { insideProperty: () => true });
const B = LAYOUT.buyerScale;
s.placed.push({ t: 'lore', x: B.x + 3, y: 0, z: B.z, yaw: 0, id: 1, cp: [], load: { kupfererz: 200, erde: 100 } }, { t: 'lore', x: B.x + 30, y: 0, z: B.z, yaw: 0, id: 2, cp: [], load: { kohle: 50 } });
const r = g.dispatch({ type: 'sell', near: [] });
check(r.ok && r.kg === 300 && !Object.keys(s.placed[0].load).length, 'Lore an der Waage wird komplett verkauft');
check(s.placed[1].load.kohle === 50, 'Lore weiter weg bleibt unberührt');
s.minute = 2 * 60; s.placed[0].load = { erde: 10 }; check(g.dispatch({ type: 'sell', near: [] }).ok, 'nachts wird trotzdem angekauft');
check(g.dispatch({ type: 'buyTool', id: 'spaten' }).reason !== undefined && !g.isOpen(), 'nachts verkauft der Laden nichts');
for (const [h, open] of [[6, true], [23.9, true], [0, false], [5.9, false]]) { s.minute = h * 60; check(g.isOpen() === open, `${h} Uhr: Laden ${open ? 'offen' : 'zu'}`); }
// emptying a bucket/wheelbarrow into a hopper (E at the hopper)
const s2 = newState(2); const g2 = new Game(s2, { insideProperty: () => true });
s2.placed.push({ t: 'trichter', x: 0, y: 0, z: 0, yaw: 0, load: { erde: 390 } });
s2.conts.push({ uid: 1, id: 'schubkarre', where: 'hand', load: { erde: 30, kohle: 10 } }); s2.held = 1;
const r2 = g2.dispatch({ type: 'dumpInto', index: 0 });
const hop = s2.placed[0], left = Object.values(s2.conts[0].load).reduce((a, b) => a + b, 0);
check(r2.ok && Math.abs(r2.kg - 10) < 0.01 && Math.abs(left - 30) < 0.01, 'Schubkarre in Trichter: nur so viel, wie reinpasst (400 kg)');
hop.load = {}; const r3 = g2.dispatch({ type: 'dumpInto', index: 0 });
check(r3.ok && !Object.keys(s2.conts[0].load).length && hop.load.kohle > 7, 'Rest landet im leeren Trichter');
check(!g2.dispatch({ type: 'dumpInto', index: 0 }).ok, 'leere Schubkarre: nichts zu schütten');
done();
