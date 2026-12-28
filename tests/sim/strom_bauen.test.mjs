import { check, done } from './_helpers.mjs';
import { PLACEABLES } from '../../src/data/catalog.js';
import { Game, newState } from '../../src/game/game.js';
const s = newState(1); const game = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true });
s.items.windrad = 3; s.items.strommast = 1; s.items.verteiler = 2;
const put = (item, x, o = {}) => game.dispatch({ type: 'place', item, x, y: 0, z: 0, yaw: 0, ...o });
check(put('windrad', 0).ok, 'erstes Windrad');
check(!put('windrad', 5).ok, 'zweites Windrad näher als 7 m wird abgelehnt');
check(put('windrad', 8).ok, 'ab 7 m geht es');
check(put('strommast', 20).ok, 'Mast');
check(!put('verteiler', 25, { m: 1 }).ok, 'ohne Mast kein Anbau');
check(put('verteiler', 20.1, { m: 1 }).ok, 'Verteiler an den Mast');
check(!put('verteiler', 20, { m: 1 }).ok, 'nur einer pro Mast');
{ const m = s.money, P = (id) => PLACEABLES.find((x) => x.id === id).price; game.dispatch({ type: 'unplace', index: s.placed.findIndex((p) => p.t === 'strommast') });
check(!s.placed.some((p) => p.t === 'strommast' || p.t === 'verteiler') && s.money - m === P('verteiler') + P('strommast'), 'Mast abbauen zahlt auch den Verteiler aus'); }
// below the ground (the game tells the depth) ground cables reach 30 m, on a hill the 5 m rule still holds
const deep = new Game(newState(2), { insideProperty: () => true, canBuild: () => true, depthAt: (x, y) => 12 - y });
check(deep.power.under({ x: 0, y: -20, z: 0 }) && !deep.power.under({ x: 0, y: 11, z: 0 }), 'unter Tage erkannt, auch bei Gelände auf 12 m Höhe');
done();
