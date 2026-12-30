// 0.5.278: Erz näher an der Oberfläche, Ofen von Hand füttern und leeren, Teiler staut nicht, Zielreihenfolge
import { check, done, openGoals } from './_helpers.mjs';
import { Game, newState, normalizeState } from '../../src/game/game.js';
import { makeGenerator } from '../../src/world/generator.js';
import { MATERIALS, GOALS } from '../../src/data/catalog.js';
import { Logistics, ports, SMELT, BARS, POOR, barYield, OFEN, LOGI } from '../../src/game/logistics.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Builder } from '../../src/game/building.js';

// ---- Vorkommen
const share = (m, a, b) => { let n = 0, k = 0; for (const sd of [1, 7, 42, 99]) { const g = makeGenerator(sd); for (let x = -15; x <= 15; x += 1.5) for (let z = -15; z <= 15; z += 1.5) for (let y = a; y < b; y += (b - a) / 20) { n++; if (g.materialAt(x, -y, z, 0) === m) k++; } } return k / n * 100; };
const re = share('raseneisen', 13, 32), ma = share('malachit', 40, 75);
check(re > 3.5 && re < 9.5, 'Raseneisenerz ab 10 m: ' + re.toFixed(1) + ' %'); check(ma > 3.5 && ma < 9, 'Malachit ab 35 m: ' + ma.toFixed(1) + ' %');
{ const f = share('raseneisen', 5.5, 9.5); check(f > 0.7 && f < 5.5 && f < re, 'zwischen 5 und 10 m nur wenig: ' + f.toFixed(1) + ' % (0.5.279)'); }
check(share('raseneisen', 0, 3.4) === 0 && share('malachit', 0, 25) === 0 && share('raseneisen', 90, 140) === 0, 'oben und tiefer kommt keins davon vor');
check(MATERIALS.raseneisen.hardness === 3 && MATERIALS.malachit.hardness === 3, 'die Spitzhacke wird gebraucht');
{ const k = Object.keys(MATERIALS); check(k.indexOf('raseneisen') > k.indexOf('grundgestein'), 'am Ende der Liste: Tagespreise alter Spielstände bleiben gleich'); }
for (const m in POOR) check(BARS.has(SMELT[m]) && POOR[m] === barYield(m) && MATERIALS[SMELT[m]].price * POOR[m] > MATERIALS[m].price * 1.6, m + ': Barren bringen deutlich mehr als das Erz');
check(barYield('eisenerz') === 0.8, 'die tiefen Erze unverändert 80 %');

// ---- Ofen von Hand
{ const s = newState(1), g = new Game(s, { insideProperty: () => true, materialAt: () => 'erde', dig: () => true, undermines: () => null });
  const p = { t: 'ofen1', x: 0, y: 0, z: 0, yaw: 0, load: {} }; s.placed.push(p); const src = () => (g.held() ? g.held().load : s.carry);
  Object.assign(src(), { erde: 2 }); check(g.dispatch({ type: 'dumpInto', index: 0 }).reason === 'noOre', 'nur Erde: abgelehnt');
  src().raseneisen = 5; const r = g.dispatch({ type: 'dumpInto', index: 0 }); check(r.ok && p.load.raseneisen === 5 && !p.load.erde && src().erde === 2 && !(src().raseneisen > 0.001), 'nur das Erz geht hinein, die Erde bleibt');
  p.load.raseneisen = OFEN.ofen1.cap; src().raseneisen = 3; g.dispatch({ type: 'dumpInto', index: 0 }); check(src().raseneisen === 3, 'voller Ofen nimmt nichts mehr'); delete src().raseneisen; delete src().erde;
  check(!g.dispatch({ type: 'takeBars', index: 0 }).ok, 'ohne Barren nichts zu nehmen');
  p.load.eisenbarren = 1000; const room = (g.held() ? g.capOf(g.held()) : g.handsCap()), q = g.dispatch({ type: 'takeBars', index: 0 });
  check(q.ok && Math.abs(q.kg - room) < 0.01 && Math.abs(src().eisenbarren + p.load.eisenbarren - 1000) < 0.01 && p.load.raseneisen === OFEN.ofen1.cap, 'Barren nehmen: so viel wie hineinpasst, nichts geht verloren');
  check(g.dispatch({ type: 'takeBars', index: 0 }).reason === 'targetFull', 'Hände voll: abgelehnt');
  const w = { t: 'trichter', x: 5, y: 0, z: 0, load: {} }; s.placed.push(w); check(!g.dispatch({ type: 'takeBars', index: 1 }).ok, 'geht nur am Ofen'); }

// ---- Teiler: Seite voll → der Rest läuft geradeaus weiter
{ const grid = new VoxelGrid(makeGenerator(5)), s = newState(5); const game = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true, undermines: () => null });
  const B = Object.assign(Object.create(Builder.prototype), { grid, game, objs: [], col: [], scene: null }), L = new Logistics(game, () => []); B.logi = L; L.game.pit = null; const y = grid.heightAt(40, 40);
  const T = { t: 'teiler', x: 40, y, z: 40, yaw: 0, load: { erde: 200, raseneisen: 200 }, mode: 3, sel: { L: [], R: ['raseneisen'] } }, P = ports(T);
  const gerade = { t: 'trichter', x: P.out.x, y, z: P.out.z + 0.5, yaw: 0, load: {}, shut: true }, seite = { t: 'trichter', x: P.R.x + 0.5, y, z: P.R.z, yaw: 0, load: { erde: LOGI.hopperCap }, shut: true };
  s.placed.push(T, gerade, seite); for (let i = 0; i < 160; i++) L.tick(0.25);
  check((T.load.raseneisen || 0) <= LOGI.splitWait + 1 && gerade.load.raseneisen > 100 && gerade.load.erde > 150, 'Seite voll: das Band staut nicht, der Überschuss läuft geradeaus (' + (gerade.load.raseneisen || 0).toFixed(0) + ' kg)'); }

// ---- Ziele
{ const ids = GOALS.map((g) => g.id), i = ids.indexOf('hopper'); check(ids.slice(i, i + 3).join() === 'hopper,climb,furnace', 'Ofen-Ziel auf dem Weg Förderband');
  const alt = ['dig2', 'sell1', 'upgrade1', 'skill1', 'bucket2', 'trowel', 'sold200', 'sold500', 'barrow', 'build1', 'belt', 'belt1000', 'pick', 'lift', 'depth35', 'depth80', 'pickplus', 'power', 'hopper', 'hammer', 'motor', 'depth150', 'srad', 'winch', 'pump', 'depth250', 'furnace', 'crusher'];
  const V6 = (id) => { const o = newState(2); o.goalVer = 6; o.goal = alt.indexOf(id); o.money = 5; normalizeState(o); return o; };
  check(openGoals(V6('dig2')) === 'dig2' && openGoals(V6('sold200')) === 'sold200' && openGoals(V6('depth35')) === 'cart,hopper,power,depth35', 'Spielstand aus 0.5.277: selbes Ziel, mit Band aber ohne Strom erst der Generator');
  const o = V6('winch'); check(openGoals(o).endsWith(',winch') && o.money === 5 && o.goalVer === 12, 'weit gekommen: kein Rücksprung, kein geschenktes Geld (' + openGoals(o) + ')');
  check(openGoals(V6('crusher')) === 'cart,climb,mast,tbm', 'Ofen schon gebaut: auf dem Weg Förderband fehlt nur das Steilband davor'); }
done();
