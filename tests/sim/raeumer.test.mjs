// 0.5.210: Räumband – zieht Haufen im Umkreis selbstständig herein und gibt sie vorne auf ein Band ab
import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { Logistics, RAEUMER, ports } from '../../src/game/logistics.js';
import { PLACEABLES, BUILD_GROUPS } from '../../src/data/catalog.js';
import { addHeap, heapKg } from '../../src/game/haufen.js';
import { DEMAND } from '../../src/game/power.js';
import { HIT } from '../../src/game/hitbox.js';

const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
const mk = ({ power = true, gear = [] } = {}) => {
  const s = newState(1); s.money = 1e6; s.items.raeumer = 1; s.gear.push(...gear);
  const g = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true, depthAt: () => 1, floorY: () => 0 });
  g.powerUse = power ? () => true : () => null; if (!power) g.power.fail = 'noPower';
  g.dispatch({ type: 'place', item: 'raeumer', x: 0, y: 0, z: 0, yaw: 0, h: 0 });
  return { s, g, r: s.placed.find((p) => p.t === 'raeumer') };
};
const chain = (s) => { // Räumer -> Band (2 m) -> Trichter
  s.placed.push({ t: 'band', x: 0, y: 0, z: 2.0, yaw: 0, h: 0, len: 2, load: {} }, { t: 'trichter', x: 0, y: 0, z: 3.0, yaw: 0, load: {}, top: 0 });
  return { belt: s.placed.find((p) => p.t === 'band'), hop: s.placed.find((p) => p.t === 'trichter') };
};

// ---- Daten ----
const it = PLACEABLES.find((x) => x.id === 'raeumer');
check(it && it.price === 12000 && BUILD_GROUPS.find((b) => b.id === 'foerderung').items.includes('raeumer'), 'Katalog: Räumband 12.000 € in der Fördergruppe');
check(DEMAND.raeumer === 6 && RAEUMER.rate === 50 && RAEUMER.reach > 4, 'Strombedarf 6 kW, 50 kg/s, Reichweite über 4 m');
check(!!HIT.raeumer, 'hat eine Hitbox');
{ const { r } = mk(); const P = ports(r); check(!!P.out && !P.in && Math.abs(P.out.z - 1.0) < 1e-6, 'Ausgang vorn (1 m in Blickrichtung), kein Eingang'); }

// ---- Aufnehmen ----
{
  const { s, g, r } = mk();
  check(!!r && r.load && Object.keys(r.load).length === 0, 'platziert mit leerem Puffer');
  const near = addHeap(s, 2.0, 0, -1.5, { erde: 80 }), far = addHeap(s, 9, 0, 0, { sand: 50 }), deep = addHeap(s, 1, -6, 1, { kies: 40 });
  for (let i = 0; i < 100; i++) g.raeumerTick(0.1);
  check(Math.abs(sum(r.load) - 80) < 0.01 && !s.heaps.some((h) => h.id === near.id), 'Haufen in 4 m Reichweite wird komplett hereingezogen (80 kg)');
  check(heapKg(far) === 50 && heapKg(deep) === 40, 'zu weit entfernte oder tief darunter liegende Haufen bleiben liegen');
  check(r.st === 'idle', 'Status „nichts zu räumen“, wenn nichts mehr in Reichweite');
}
{ // ohne Strom
  const { s, g, r } = mk({ power: false }); const h = addHeap(s, 1, 0, 1, { erde: 100 });
  for (let i = 0; i < 50; i++) g.raeumerTick(0.1);
  check(heapKg(h) === 100 && sum(r.load) === 0 && r.st === 'noPower', 'ohne Strom bleibt alles liegen (Status noPower)');
}
{ // Puffer voll
  const { s, g, r } = mk(); addHeap(s, 1, 0, 1, { erde: 140 }); addHeap(s, -1, 0, 1, { erde: 140 });
  for (let i = 0; i < 400; i++) g.raeumerTick(0.1);
  check(Math.abs(sum(r.load) - RAEUMER.cap) < 0.01 && r.st === 'full' && s.heaps.reduce((a, h) => a + heapKg(h), 0) > 129.9, 'ohne Abnahme füllt er seinen Puffer (150 kg) und stoppt dann');
}
// ---- Kette Räumer -> Band -> Trichter: Menge und Tempo ----
{
  const { s, g, r } = mk(); const { belt, hop } = chain(s);
  const L = new Logistics(g, () => []);
  addHeap(s, 1.5, 0, -2, { erde: 600 }); addHeap(s, -1.5, 0, -2, { sand: 600 });
  let t = 0, out = 0; const t0 = []; 
  while (t < 120) { t += 0.05; g.raeumerTick(0.05); L.tick(0.05); const d = sum(hop.load); if (d > 0) { out += d; hop.load = {}; } if (!s.heaps.length && !t0.length) t0.push(t); }
  const left = s.heaps.reduce((a, h) => a + heapKg(h), 0) + sum(r.load) + sum(belt.load) + sum(hop.load);
  check(Math.abs(out + left - 1200) < 1 && out > 1190, 'Masse bleibt erhalten: 1200 kg Haufen → Band → Trichter (' + out.toFixed(0) + ' kg angekommen)');
  console.log('  Haufen in', t0[0] ? t0[0].toFixed(0) : '–', 's abgeräumt (Band 30 kg/s ist die Grenze)');
  check(t0[0] > 1200 / 40 && t0[0] < 1200 / 24 + 10, 'Tempo ≈ Bandtempo (30 kg/s, Räumer 50 kg/s): ' + t0[0].toFixed(0) + ' s für 1200 kg');
}
{ // Band-Upgrade beschleunigt den Räumer mit
  const a = mk(), b = mk({ gear: ['band2'] });
  for (const q of [a, b]) { addHeap(q.s, 1, 0, -1, { erde: 1000 }); for (let i = 0; i < 20; i++) q.g.raeumerTick(0.05); }
  check(sum(b.r.load) > sum(a.r.load) * 1.5, 'Band-Upgrade (×2) bringt auch den Räumer schneller (' + sum(a.r.load).toFixed(0) + ' → ' + sum(b.r.load).toFixed(0) + ' kg in 1 s, durch Puffer 150 gedeckelt)');
}
// ---- Abbauen: Ladung wird Haufen ----
{
  const { s, g, r } = mk(); r.load = { erde: 90 };
  const m0 = s.money, res = g.dispatch({ type: 'unplace', index: s.placed.indexOf(r), auto: true });
  check(res.ok && s.money - m0 === 12000 && Math.abs(s.heaps.reduce((a, h) => a + heapKg(h), 0) - 90) < 0.5, 'abgebaut: Gerät voll ausgezahlt, Pufferinhalt liegt als Haufen am Boden');
}
done();
