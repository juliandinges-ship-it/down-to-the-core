import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Builder } from '../../src/game/building.js';
import { Game, newState } from '../../src/game/game.js';
import { Logistics, ports, HOPPER_REACH } from '../../src/game/logistics.js';
// 0.5.99: Trichter als Sammelpunkt – runder Mund nimmt von allen Seiten an (Bänder, Steilband, Becherwerk)
const gen = makeGenerator(5), g = new VoxelGrid(gen);
const s = newState(5); s.money = 50000;
let B;
const game = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: (x, y, z, R, a) => !!g.dig(x, y, z, R, a), undermines: (x, y, z, R, a) => B.undermines(x, y, z, R, a), depthAt: (x, y, z) => g.heightAt(x, z) - y });
B = Object.create(Builder.prototype); Object.assign(B, { grid: g, game, objs: [], col: [], scene: null });
const L = new Logistics(game, () => []); B.logi = L;
const X = 40, Z = 40, y0 = g.heightAt(X, Z), sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);

const H = { t: 'trichter', x: X, y: y0, z: Z, yaw: 0, load: {} };
const P = ports(H);
check(!!P.in && !!P.out && P.in.r === HOPPER_REACH, 'Trichter hat jetzt Mund (Eingang, Radius ' + HOPPER_REACH + ' m) und Ausgang');
s.placed.push(H);
// belt A from the west, belt B from the east, both end over the mouth; outlet belt in front (+z) to the Annahme-like pit
const bandA = { t: 'band', x: X - 1.8, y: y0, z: Z, yaw: Math.PI / 2, len: 2, h: 0, load: { erde: 400 } };   // ends at X-0.8
const bandB = { t: 'band', x: X + 1.8, y: y0, z: Z, yaw: -Math.PI / 2, len: 2, h: 0, load: { kies: 400 } };  // ends at X+0.8
s.placed.push(bandA, bandB);
const out1 = { t: 'band', x: X, y: y0, z: Z + 0.9 + 1, yaw: 0, len: 2, h: 0, load: {} };
const pit = { t: 'trichter', x: X, y: y0, z: Z + 0.9 + 2 + 0.5, yaw: 0, load: {} }; // collects what arrives (another hopper, no outlet)
s.placed.push(out1, pit);
L.game.pit = null;
for (let t = 0; t < 120; t += 0.25) L.tick(0.25);
const carried = { erde: pit.load.erde || 0, kies: pit.load.kies || 0 };
check(carried.erde > 100 && carried.kies > 100, 'zwei Bänder aus entgegengesetzten Richtungen liefern in denselben Trichter (Erde ' + carried.erde.toFixed(0) + ' kg, Kies ' + carried.kies.toFixed(0) + ' kg)');
const rest = sum(bandA.load) + sum(bandB.load) + sum(H.load) + sum(out1.load) + sum(pit.load);
check(Math.abs(rest - 800) < 1, 'nichts geht verloren (' + rest.toFixed(1) + ' von 800 kg)');
// fairness: while the outlet is the bottleneck both feeders get a share
const sa = carried.erde, sb = carried.kies; const share = Math.min(sa, sb) / Math.max(sa, sb);
check(share > 0.5, 'beide Zulieferer kommen gerecht dran (Verhältnis ' + share.toFixed(2) + ')');

// back-up instead of loss: outlet blocked → hopper full, belts keep their load
s.placed.splice(s.placed.indexOf(out1), 1);
bandA.load = { erde: 60 }; bandB.load = { kies: 60 }; H.load = { erde: 380 };
for (let t = 0; t < 20; t += 0.25) L.tick(0.25);
check(sum(H.load) <= 400.01 && sum(bandA.load) + sum(bandB.load) > 90 && Math.abs(sum(H.load) + sum(bandA.load) + sum(bandB.load) - 500) < 0.5, 'Ausgang blockiert: Trichter voll, Bänder stauen sich, nichts verschwindet');

// belt planning: aiming anywhere at the mouth ends the belt over it (0.8 m short, from the side of the start), docks onto the hopper
const S = { x: X - 8, y: y0, z: Z + 6, fixed: false };
const pl = B.planBelt(S, { x: X + 0.4, y: y0, z: Z + 0.2 });
check(pl.dock === 'trichter', 'Band, das auf den Trichter zielt, dockt an');
check(Math.hypot(pl.end.x - X, pl.end.z - Z) > 0.7 && Math.hypot(pl.end.x - X, pl.end.z - Z) < 0.9, 'Band endet 0,8 m vor der Mitte über dem Mund');
// steep belt and bucket elevator also reach it
const ps = B.planSteil({ x: X + 4, y: y0 - 6, z: Z + 4, fixed: false }, { x: X + 0.3, y: y0 + 0.2, z: Z - 0.1 });
check(ps.dock === 'trichter', 'Steilband dockt an den Trichter an');
const bw = { t: 'becherwerk', x: X + 6, y: y0 - 8, z: Z, yaw: Math.PI / 2, len: 8, load: { erde: 100 } }; // out 1.15 m in front, 8 m up: at X+7.15
const H2 = { t: 'trichter', x: X + 7.15, y: y0, z: Z, yaw: 0, load: {} };
check(L.targetOf(bw, [bw, H2]) && L.targetOf(bw, [bw, H2]).node === H2, 'Becherwerk-Kopf liefert in einen Trichter');
done();
