import { check, done } from './_helpers.mjs';
import { makeGenerator, LAYOUT } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Builder } from '../../src/game/building.js';
import { Game, newState, normalizeState } from '../../src/game/game.js';
import { Logistics, ports, loadSum } from '../../src/game/logistics.js';
import { GOALS, PLACEABLES } from '../../src/data/catalog.js';
// 0.5.86: the Annahme (drop pit next to the buyer's scale) replaces the transfer station; no selling fee any more
const gen = makeGenerator(3), g = new VoxelGrid(gen);
const P = LAYOUT.sellPit;
check(P && Math.hypot(P.x - LAYOUT.buyerScale.x, P.z - LAYOUT.buyerScale.z) < 8, 'Annahme liegt neben der Waage (' + Math.hypot(P.x - LAYOUT.buyerScale.x, P.z - LAYOUT.buyerScale.z).toFixed(1) + ' m)');
check(Math.hypot(P.x, P.z) < 140 - 10, 'Annahme liegt im Baubereich');
check(!PLACEABLES.some((p) => p.id === 'station'), 'Übergabestation gibt es nicht mehr zu kaufen');

// ---- a game with the fixed pit
const s = newState(3); s.money = 0;
const py = g.heightAt(P.x, P.z);
const game = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true, sellPit: { x: P.x, y: py, z: P.z } });
check(game.pit && game.pit.t === 'abwurf', 'Spiel kennt die Annahme');
const logi = new Logistics(game, () => []);
check(logi.nodes().includes(game.pit), 'Annahme ist Teil der Förderlogik');

// full price, no fee
game.pit.load.erde = 100; game.pit.load.kupfererz = 10;
const want = 100 * game.sellPrice('erde') + 10 * game.sellPrice('kupfererz');
for (let i = 0; i < 25; i++) logi.tick(0.1);
check(Math.abs(s.money - want) < 0.02 && !loadSum(game.pit.load), 'verkauft zum vollen Preis ohne Gebühr (' + s.money.toFixed(2) + ' € von ' + want.toFixed(2) + ' €)');
const loadRef = game.pit.load;
game.pit.load.erde = 1; for (let i = 0; i < 25; i++) logi.tick(0.1);
check(game.pit.load === loadRef, 'Ladung bleibt dasselbe Objekt (Loren kippen weiter hinein)');
check(GOALS.find((x) => x.id === 'pit').check(s), 'Ziel „in die Annahme liefern“ ist erfüllt');

// wheelbarrow / hands: E tips it in
s.carry = { lehm: 0.8 };
const r = game.dispatch({ type: 'dumpInto', pit: true });
check(r.ok && Math.abs(r.kg - 0.8) < 1e-6 && game.pit.load.lehm > 0.79, 'Behälter in die Annahme schütten');

// ---- belts dock from every side and end over the grate
const B = Object.create(Builder.prototype);
Object.assign(B, { grid: g, game, scene: {}, objs: [], col: [], active: true, rot: 0, ghostOk: {}, ghostBad: {} });
B.logi = logi;
for (const [ax, az] of [[-7, 0], [0, 7], [6, -5]]) {
  const S = { x: P.x + ax, y: g.heightAt(P.x + ax, P.z + az), z: P.z + az };
  const plan = B.planBelt(S, { x: P.x + ax * 0.12, y: py, z: P.z + az * 0.12 });
  const last = plan.pieces ? plan.pieces[plan.pieces.length - 1] : null;
  const o = last && ports(last).out;
  const ok = plan.dock === 'abwurf' && o && Math.abs(Math.hypot(o.x - P.x, o.z - P.z) - 0.8) < 0.05 && ((o.x - P.x) * ax + (o.z - P.z) * az) > 0;
  check(ok, `Band von (${ax}, ${az}) dockt an der Annahme an (${plan.err || plan.dock || 'kein Andocken'})`);
}

// ---- lift top: a belt starts at the shaft edge and the lift unloads onto it
const cx = 3, cz = 3, top = g.heightAt(cx, cz);
const lift = { t: 'aufzug', x: cx, y: top, z: cz, yaw: 0, load: { kalkstein: 120 } };
const L = { p: lift, y: 0, target: null };
logi.lifts = () => [L];
const S = B.routeStart({ id: 'band' }, { x: cx + 2.2, y: top, z: cz + 0.3 }, 0);
check(S.fixed && S.dock === 'aufzug' && Math.abs(Math.hypot(S.x - cx, S.z - cz) - 1.15) < 0.01, 'Bandstart rastet oben am Aufzug ein');
const belt = { t: 'band', x: cx + 1.15 + 1, y: top, z: cz, yaw: Math.PI / 2, len: 2, load: {} };
s.placed.push(belt);
check(!!logi.liftBelt(L, logi.nodes()), 'Aufzug erkennt das Band neben dem Schacht');
for (let i = 0; i < 10; i++) logi.tick(0.1);
check(loadSum(belt.load) > 5 && loadSum(lift.load) < 120, 'Aufzug lädt oben aufs Band ab (' + loadSum(belt.load).toFixed(1) + ' kg)');
const again = B.routeStart({ id: 'band' }, { x: cx - 2.2, y: top, z: cz }, 0);
check(again.dock !== 'aufzug', 'zweites Band am selben Aufzug rastet nicht mehr ein');

// ---- old saves: transfer stations are removed and refunded
const old = newState(6); old.money = 100; old.items.station = 1;
old.placed.push({ t: 'station', x: 5, y: 0, z: 5, yaw: 0, load: { erde: 30 } }, { t: 'station', x: 9, y: 0, z: 5, yaw: 0 }, { t: 'band', x: 0, y: 0, z: 0, yaw: 0 });
old.known = { station: 1 };
normalizeState(old);
check(!old.placed.some((p) => p.t === 'station') && old.placed.length === 1, 'alter Spielstand: Übergabestationen entfernt, Band bleibt');
check(old.money === 100 + 3 * 1500 && old.stationRefund && old.stationRefund.n === 3, 'alter Spielstand: 3 × 1.500 € erstattet');
check(old.items.station === undefined && !old.known.station, 'Station verschwindet aus Lager und Baumenü');
const m = old.money; delete old.stationRefund; normalizeState(old);
check(old.money === m && !old.stationRefund, 'Erstattung nur einmal');

done();
