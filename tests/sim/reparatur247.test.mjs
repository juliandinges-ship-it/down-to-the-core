// 0.5.247: Reparaturpaket – Kohleverbrauch bei echten Bildzeiten, Hallenwände, Band-Ziel, Betrag an der Annahme, Seitenausgänge
import { readFileSync } from 'node:fs';
import { check, done, bareState as newState } from './_helpers.mjs';
import { Game, normalizeState } from '../../src/game/game.js';
import { Logistics, ports } from '../../src/game/logistics.js';
import { Builder } from '../../src/game/building.js';
import { GOALS } from '../../src/data/catalog.js';
Math.random = () => 0.5;
const W = { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true, sellPit: { x: 31, y: 0, z: 0 } };

// Generator: 14 kW, 180 s – bei jeder Bildrate gleich viel Kohle
for (const fps of [20, 45, 120]) {
  const s = newState(1), g = new Game(s, W), q = { t: 'generator', x: 0, y: 0, z: 0, fuel: 50 }; s.placed.push(q);
  for (let i = 0; i < 180 * fps; i++) { g.powerUse('a', 1, 0, 0, 14); g.powerTick(1 / fps); }
  check(Math.abs(50 - q.fuel - 1.68) < 0.02, `${fps} Bilder/s: ${(50 - q.fuel).toFixed(3)} kg Kohle in 3 min (Soll 1,68)`);
}
{
  const s = newState(1), g = new Game(s, W), q = { t: 'generator', x: 0, y: 0, z: 0, fuel: 0.1 }; s.placed.push(q);
  for (let i = 0; i < 45 * 30; i++) { g.powerUse('a', 1, 0, 0, 14); g.powerTick(1 / 45); }
  check(q.fuel === 0 && !g.powerUse('a', 1, 0, 0, 14), 'leerer Generator liefert keinen Strom mehr');
}
// Hallenwände: die Zeile darf nicht wieder hinter einem Kommentar verschwinden
const src = readFileSync(new URL('../../src/world/buildings.js', import.meta.url), 'utf8');
check(src.split('\n').some((l) => l.split('//')[0].includes('for (const q of H.solids) colliders.push')), 'Hallenwände sind im Code aktiv');

// Band-Ziel: erst wenn ein Band wirklich in die Annahme liefert
const belt = GOALS.find((q) => q.id === 'belt');
{
  const s = newState(1), g = new Game(s, W), logi = new Logistics(g, () => []);
  for (let i = 0; i < 6; i++) s.placed.push({ t: 'band', x: 20 + i * 2, y: 0, z: 0, yaw: Math.PI / 2, load: {} });
  s.carry = { erde: 1 }; const m0 = s.money, r = g.dispatch({ type: 'dumpInto', pit: true });
  check(r.ok && Math.abs(r.worth - g.sellPrice('erde')) < 0.006, 'Ausschütten meldet den Betrag (' + r.worth + ' €)');
  for (let i = 0; i < 60; i++) logi.tick(0.05);
  check(Math.abs(s.money - m0 - r.worth) < 0.006, 'und genau der wird gutgeschrieben');
  check(!belt.check(s), 'ein Eimer von Hand erfüllt das Band-Ziel nicht');
  s.placed[0].load = { erde: 250 }; for (let i = 0; i < 1200; i++) logi.tick(0.05);
  check(s.stats.beltPit === 1 && belt.check(s), 'Lieferung über das Band erfüllt es');
}
{
  const s = newState(1); delete s.stats.beltPit; s.stats.pitKg = 50; s.placed.push({ t: 'band', x: 0, y: 0, z: 0, len: 14 }); normalizeState(s);
  check(s.stats.beltPit === 1, 'alter Spielstand mit Band und Lieferung zählt');
}
// Seitenausgänge: der Bandstart rastet dort ein, wohin man zielt
for (const [t, keys] of [['sieb', ['R']], ['teiler', ['R']], ['sortierer2', ['R']], ['sortierer3', ['R', 'L']]]) for (const key of [...keys, 'out']) {
  const s = newState(1), g = new Game(s, W), p = { t, x: 0, y: 0, z: 0, yaw: 0, load: {} }; s.placed.push(p);
  const B = Object.create(Builder.prototype); Object.assign(B, { game: g, logi: new Logistics(g, () => []) });
  const o = ports(p)[key], st = B.routeStart({ id: 'band' }, { x: o.x, y: o.y, z: o.z, n: [0, 1, 0] }, 0);
  check(st && Math.hypot(st.x - o.x, st.z - o.z) < 0.01, `${t}: Ausgang ${key} rastet richtig ein`);
}
done();
