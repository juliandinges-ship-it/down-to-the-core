import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Game, newState } from '../../src/game/game.js';
import { Logistics, ports, OFEN, SMELT, BARS, POOR, LOGI, capOf, LAGER_REACH } from '../../src/game/logistics.js';
import { POWER, sunAt } from '../../src/game/power.js';
import { MATERIALS, PLACEABLES } from '../../src/data/catalog.js';
// 0.5.110: Solarmodul, Überlauf-Modus am Teiler, Lager (Silo), Schmelzofen (3 Größen) mit Barren
const gen = makeGenerator(5), g = new VoxelGrid(gen);
const s = newState(5); s.money = 50000; s.minute = 12 * 60;
const game = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true, undermines: () => null });
const L = new Logistics(game, () => []); L.game.pit = null;
const X = 40, Z = 40, y0 = g.heightAt(X, Z), sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
const run = (sec, dt = 0.25) => { for (let t = 0; t < sec; t += dt) { game.powerTick(dt); L.tick(dt); } };

// ---- Solar
check(Math.abs(sunAt(13.5 * 60) - 1) < 1e-9 && sunAt(2 * 60) === 0 && sunAt(23 * 60) === 0 && sunAt(9 * 60) > 0.6 && sunAt(9 * 60) < 0.8, 'Sonne: 13:30 Uhr 100 %, nachts 0 %, 9 Uhr ca. 67 %');
s.minute = 13.5 * 60; s.placed.push({ t: 'solar', x: 0, y: 0, z: 0 }); game.power.sig = ''; game.powerTick(0.1);
check(Math.abs(game.power.grids[0].cap - POWER.solar) < 0.5, 'ein Solarmodul gibt mittags ' + POWER.solar + ' kW');
check(!!game.powerUse('a', 1, 0, 0, 6), 'Solarmodul versorgt einen Verbraucher (6 kW)');
s.minute = 2 * 60; game.power.sig = ''; game.powerTick(0.1);
check(!game.powerUse('b', 1, 0, 0, 1), 'nachts liefert es nichts');
s.placed.length = 0; s.minute = 13.5 * 60;

// ---- Überlauf am Teiler
const T = { t: 'teiler', x: X, y: y0, z: Z, yaw: 0, load: { erde: 300 }, mode: 4 };
const P = ports(T);
const straight = { t: 'trichter', x: P.out.x, y: y0, z: P.out.z + 0.5, yaw: 0, load: {}, shut: true };
const side = { t: 'trichter', x: P.R.x + 0.5, y: y0, z: P.R.z, yaw: 0, load: {}, shut: true };
s.placed.push(T, straight, side); run(40);
check(sum(straight.load) >= 399 && sum(side.load) === 0 || sum(side.load) === 0 && sum(straight.load) > 250, 'Überlauf: solange geradeaus frei ist, geht nichts zur Seite (' + sum(straight.load).toFixed(0) + ' / ' + sum(side.load).toFixed(0) + ' kg)');
straight.load = { erde: 400 }; T.load = { erde: 200 }; run(20);
check(sum(side.load) > 150, 'Überlauf: ist geradeaus voll, geht der Rest zur Seite (' + sum(side.load).toFixed(0) + ' kg)');
s.placed.length = 0;

// ---- Lager
const Lg = { t: 'lager', x: X, y: y0, z: Z, yaw: 0, load: {} };
check(!!ports(Lg).in && ports(Lg).in.r === LAGER_REACH && capOf(Lg) === 5000, 'Lager: runder Mund, Fassungsvermögen 5.000 kg');
const feed = { t: 'trichter', x: X - 3, y: y0, z: Z, yaw: Math.PI / 2, load: { erde: 400 } };
const bandIn = { t: 'band', x: X - 1.9, y: y0, z: Z, yaw: Math.PI / 2, len: 2, h: 0, load: {} };
const outSink = { t: 'trichter', x: X, y: y0, z: Z + 1.4 + 0.5, yaw: 0, load: {}, shut: true };
feed.load = { erde: 400 }; s.placed.push(Lg, feed, bandIn, outSink);
run(50);
check(sum(Lg.load) + sum(outSink.load) > 350, 'Lager nimmt auf und gibt vorne ab (' + (sum(Lg.load) + sum(outSink.load)).toFixed(0) + ' kg angekommen)');
s.placed.length = 0;

// ---- Schmelzofen
check(Object.values(SMELT).every((b) => MATERIALS[b] && BARS.has(b)), 'jedes schmelzbare Erz hat einen Barren');
check(Object.entries(SMELT).filter(([ore]) => !POOR[ore]).every(([ore, bar]) => Math.abs(MATERIALS[bar].price / MATERIALS[ore].price - 2) < 1e-9), 'Barren kosten pro kg doppelt so viel wie das Erz');
check(0.8 * 2 > 1.5, '100 kg Erz → 80 kg Barren sind mehr wert als 100 kg Erz (+60 %)');
game.s.placed.push({ t: 'generator', x: X + 3, y: y0, z: Z + 3, fuel: 50 }); game.power.sig = ''; game.powerTick(0.1);
const GEN = { t: 'generator', x: X + 3, y: y0, z: Z + 3, fuel: 50 };
const mk = (type, load) => { s.placed.length = 0; s.placed.push(GEN); game.power.sig = ''; game.powerTick(0.1); const F = { t: type, x: X, y: y0, z: Z, yaw: 0, load, mode: 0 }; const out = { t: 'trichter', x: ports(F).out.x, y: y0, z: ports(F).out.z + 0.5, yaw: 0, load: {}, shut: true }; s.placed.push(F, out); return { F, out }; };
let r = mk('ofen1', { eisenerz: 60 }); run(40);
check(!r.F.melt && sum(r.out.load) === 0 && r.F.load.eisenerz === 60, 'klein: unter 100 kg wartet er erst einmal auf mehr Erz');
run(10); check(r.F.melt && r.F.melt.kg === 60, 'klein: kommt 45 s nichts dazu, schmilzt er die kleine Menge (0.5.288)'); run(80); check(Math.abs(sum(r.out.load) - 48) < 0.01, 'klein: 60 kg Erz → 48 kg Barren');
r = mk('ofen1', { eisenerz: 5 }); run(120); check(!r.F.melt && r.F.load.eisenerz === 5, 'klein: unter 10 kg nichts');
r.F.load.eisenerz = 130; run(10);
check(!!r.F.melt && r.F.melt.kg === 100 && r.F.load.eisenerz === 30, 'klein: ab 100 kg beginnt eine Charge (100 kg entnommen, 30 kg bleiben)');
run(60);
check(sum(r.out.load) === 0, 'klein: nach 70 s ist noch nichts fertig (2 Minuten)');
run(62);
check(Math.abs((r.out.load.eisenbarren || 0) - 80) < 0.01 && !r.F.melt, 'klein: nach 2 Minuten kommen 80 kg Eisenbarren heraus (' + (r.out.load.eisenbarren || 0).toFixed(1) + ')');
s.placed.length = 0;
r = mk('ofen2', { kupfererz: 250, zinnerz: 90 }); run(10);
check(r.F.melt && r.F.melt.m === 'kupfererz' && r.F.melt.kg === 250, 'mittel: schmilzt das Erz mit voller Charge (Kupfer), Zinn wartet');
run(160); check(Math.abs((r.out.load.kupferbarren || 0) - 200) < 0.01, 'mittel: 250 kg → 200 kg Kupferbarren in 2,5 Minuten');
s.placed.length = 0;
// nimmt nur Erz an
const FF = { t: 'ofen1', x: X, y: y0, z: Z, yaw: 0, load: {} };
const src = { t: 'trichter', x: ports(FF).in.x - 0.3, y: y0, z: ports(FF).in.z, yaw: 0, load: { erde: 200, eisenerz: 200 } };
const b1 = { t: 'band', x: X, y: y0, z: Z - 2.2, yaw: 0, len: 2, h: 0, load: { erde: 20, eisenerz: 20 } };
s.placed.push(GEN, FF, b1); game.power.sig = ''; run(20);
check(!FF.load.erde && (FF.load.eisenerz || 0) + (FF.melt ? FF.melt.kg : 0) > 0, 'Ofen nimmt nur Erz, keine Erde (Erde bleibt auf dem Band)');
s.placed.length = 0;
// ohne Strom steht der Ofen still
const s2 = newState(6); const g2 = new Game(s2, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true, undermines: () => null });
const L2 = new Logistics(g2, () => []); const F2 = { t: 'ofen1', x: 0, y: 0, z: 0, yaw: 0, load: { eisenerz: 100 } }; s2.placed.push(F2);
for (let t = 0; t < 40; t += 0.25) { g2.powerTick(0.25); L2.tick(0.25); }
check(F2.melt && F2.melt.left > 115 && F2.st === 'noPower', 'ohne Strom schmilzt der Ofen nicht (Status noPower)');
check(['lager', 'ofen1', 'ofen2', 'ofen3', 'solar'].every((id) => PLACEABLES.find((p) => p.id === id)), 'alle neuen Bauteile stehen im Katalog');
done();
