import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { LAYOUT } from '../../src/world/generator.js';
// selling: a mine cart next to the buyer's scale is sold with everything else
const s = newState(1); s.minute = 600; const g = new Game(s, { insideProperty: () => true });
const B = LAYOUT.buyerScale;
s.placed.push({ t: 'lore', x: B.x + 3, y: 0, z: B.z, yaw: 0, id: 1, cp: [], load: { kupfererz: 200, erde: 100 } }, { t: 'lore', x: B.x + 30, y: 0, z: B.z, yaw: 0, id: 2, cp: [], load: { kohle: 50 } });
const r = g.dispatch({ type: 'sell', near: [] });
check(r.ok && r.kg === 300 && !Object.keys(s.placed[0].load).length, 'Lore an der Waage wird komplett verkauft');
check(s.placed[1].load.kohle === 50, 'Lore weiter weg bleibt unberührt');
s.minute = 23 * 60; check(!g.dispatch({ type: 'sell', near: [] }).ok, 'nachts geschlossen');
done();
