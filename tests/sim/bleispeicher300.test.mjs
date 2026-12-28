// 0.5.300: Bleispeicher – Kauf mit Barren, Laden, eine Nacht Schaufelradbagger, gemischt mit Akkus
import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { BATT, DEMAND, chargeOf, SUN_DOWN, SUN_UP } from '../../src/game/power.js';
import { PLACEABLES, refundOf, itemPrice, MATERIALS } from '../../src/data/catalog.js';
const W = { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true }, it = PLACEABLES.find((p) => p.id === 'bleispeicher');
{ // Kauf
  const s = newState(1), g = new Game(s, W), buy = (x) => g.dispatch({ type: 'buyItem', id: 'bleispeicher', ...x }); s.money = 1e5; s.conts = []; s.held = null; s.carry = { bleibarren: 20, erde: 1 };
  check(buy().reason === 'noMetal' && s.money === 1e5 && s.carry.bleibarren === 20, 'ohne Blei kein Kauf, nichts wird abgezogen');
  s.heaps = [{ id: 1, x: 0, y: 0, z: 0, yaw: 0, pal: 1, load: { bleibarren: 60, eisenbarren: 10 } }]; const silo = { t: 'lager', x: 5, y: 0, z: 0, load: { bleibarren: 90 } }; s.placed.push(silo);
  check(Object.keys(g.needsMiss(it.needs)).length === 0, 'Hände, Palette und Silo zählen zusammen');
  check(buy().ok && s.money === 85000 && s.items.bleispeicher === 1, 'gekauft'); check(!s.carry.bleibarren && s.carry.erde === 1 && !s.heaps[0].load.bleibarren && s.heaps[0].load.eisenbarren === 10 && silo.load.bleibarren === 20, 'genau 150 kg weg: erst Hände, dann Palette, dann Silo');
  s.money = 100; silo.load.bleibarren = 500; check(buy().reason === 'money' && silo.load.bleibarren === 500, 'ohne Geld bleiben die Barren da');
  check(itemPrice(s, it) > 15000 && refundOf(s, it) === 15000 + 150 * MATERIALS.bleibarren.price, 'Rückkauf zahlt Preis und Barren'); s.money = 1e5; check(buy({ gift: true }).ok && s.run.bad === 'dev', 'Testmodus: geschenkt zählt nicht für die Bestzeit');
}
const s = newState(1), g = new Game(s, W); s.minute = 0; const B = { t: 'bleispeicher', x: 0, y: 0, z: 0, e: BATT.bleispeicher.cap }, big = { t: 'srad_b', x: 3, y: 0, z: 0 };
{ // eine Nacht: 525 s
  s.placed.push(B, { t: 'strommast', x: 1, y: 0, z: 0 }); const night = ((1440 - SUN_DOWN) + SUN_UP) / 1440 * 1800; let ok = true; for (let t = 0; t < night; t += 0.5) { g.powerTick(0.5); if (!g.powerUse(big, 3, 0, 0, DEMAND.srad_b)) ok = false; }
  check(ok && chargeOf(B) > 0.05 && chargeOf(B) < 0.2, `der SR 100 läuft die ganze Nacht (${night} s), Rest ${Math.round(chargeOf(B) * 100)} %`);
  g.powerTick(0.5); check(!g.powerUse(big, 3, 0, 0, 61) && g.power.fail === 'lowPower', 'mehr als 60 kW gibt er nicht her'); }
{ // gemischt: ein leerer Speicher bringt keine Leistung, Laden mit Überschuss
  B.e = 0; const A = { t: 'akku', x: -1, y: 0, z: 0, e: 3000 }; s.placed.push(A); g.powerTick(0.1); check(g.power.grids[0].cap === 25, 'leerer Speicher zählt nicht mit'); B.e = 9000; g.powerTick(0.1); check(g.power.grids[0].cap === 85 && Math.abs(g.power.grids[0].batt - 12000 / 39600) < 1e-3, 'beide zusammen 85 kW, Ladestand über alles');
  s.placed.push({ t: 'geothermie', x: 2, y: 0, z: 0 }); for (let i = 0; i < 700; i++) g.powerTick(1); check(B.e === BATT.bleispeicher.cap && A.e === BATT.akku.cap, 'Überschuss lädt beide voll, nicht darüber');
  const e = B.e; g.powerTick(1); check(B.e === e, 'voll bleibt voll'); }
done();
