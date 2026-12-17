import { check, done } from './_helpers.mjs';
import { Logistics } from '../../src/game/logistics.js';
// 10 pieces of 2 m heavy-duty belt draw 5 kW together, as the shop says
let kw = 0;
const placed = Array.from({ length: 10 }, (_, i) => ({ t: 'band', heavy: 1, x: 0, y: 0, z: i * 2, yaw: 0, h: 0, len: 2, load: { erde: 20 } }));
const game = { s: { placed, gear: [], conts: [] }, powerUse: (p, x, y, z, k) => { kw += k; return {}; }, power: {}, emit() {}, loadOf: (l) => Object.values(l).reduce((a, b) => a + b, 0) };
const L = new Logistics(game, () => []);
L.tick(0.05);
check(Math.abs(kw - 5) < 1e-6, '20 m Schwerlastband brauchen 5 kW (' + kw.toFixed(2) + ')');
done();
