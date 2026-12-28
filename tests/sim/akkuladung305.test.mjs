// 0.5.320: Abbauen verkauft einen Speicher, die Ladung verfällt (vorher blieb sie im Lager); Versetzen mit T behält sie
import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { BATT } from '../../src/game/power.js';
const W = { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true, floorY: () => 0 };
const s = newState(1), g = new Game(s, W); s.placed = []; s.conts = []; s.money = 1e5;
const a = g.dispatch({ type: 'place', item: 'akku', x: 0, y: 0, z: 0, yaw: 0 }).p; a.e = BATT.akku.cap;
check(g.dispatch({ type: 'moveObj', index: 0, x: 3, y: 0, z: 0, yaw: 0 }).ok && s.placed[0].e === BATT.akku.cap, 'versetzen behält die Ladung');
g.dispatch({ type: 'unplace', index: 0 }); check(s.money === 1e5, 'abgebaut: genau der Preis zurück');
check(!g.dispatch({ type: 'place', item: 'akku', x: 0, y: 0, z: 0, yaw: 0 }).p.e, 'ein neuer ist leer');
done();
