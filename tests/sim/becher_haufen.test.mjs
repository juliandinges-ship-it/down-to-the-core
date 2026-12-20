// 0.5.212: Das Becherwerk nimmt am Fuß Haufen im Umkreis von 3 m selbstständig auf
import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { Logistics, LOGI, BECHER_PICK } from '../../src/game/logistics.js';
import { addHeap, heapKg } from '../../src/game/haufen.js';

const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
const mk = (gear = []) => {
  const s = newState(1); s.money = 1e6; s.gear.push(...gear);
  const g = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true, depthAt: () => 1, floorY: () => 0 });
  g.powerUse = () => true;
  s.placed.push({ t: 'becherwerk', x: 0, y: -8, z: 0, yaw: 0, len: 8, load: {} });
  s.placed.push({ t: 'trichter', x: 0, y: 0, z: 1.15, yaw: 0, load: {}, top: 0 });
  return { s, g, b: s.placed[0], hop: s.placed[1] };
};

check(BECHER_PICK.reach === 3.0, 'Umkreis 3 m');
{
  const { s, g, b } = mk();
  const near = addHeap(s, 2.0, -8, 1.0, { erde: 70 }), far = addHeap(s, 5.0, -8, 0, { sand: 50 }), other = addHeap(s, 1, 0, 1, { kies: 30 });
  for (let i = 0; i < 100; i++) g.raeumerTick(0.1);
  check(Math.abs(sum(b.load) - 70) < 0.01 && !s.heaps.some((h) => h.id === near.id), 'Haufen am Fuß (2,2 m) wird komplett aufgenommen');
  check(heapKg(far) === 50 && heapKg(other) === 30, 'Haufen außerhalb 3 m oder auf anderer Ebene (8 m höher) bleiben liegen');
  check(b.st === undefined, 'der Status des Becherwerks (Strom) bleibt unberührt');
}
{ // Tempo und Puffer
  const { s, g, b } = mk(); addHeap(s, 1, -8, 1, { erde: 500 });
  for (let i = 0; i < 10; i++) g.raeumerTick(0.1);
  check(Math.abs(sum(b.load) - LOGI.becherRate) < 0.5, 'Tempo = Becherwerk-Tempo (22 kg/s): ' + sum(b.load).toFixed(1) + ' kg in 1 s');
  for (let i = 0; i < 300; i++) g.raeumerTick(0.1);
  check(Math.abs(sum(b.load) - LOGI.becherCap) < 0.01, 'füllt höchstens den Puffer (200 kg), ohne Abnahme stoppt er');
}
{ // ganze Kette: Haufen → Becherwerk → Trichter oben; Masse bleibt erhalten
  const { s, g, b, hop } = mk(); const L = new Logistics(g, () => []);
  addHeap(s, 1.5, -8, 0.5, { erde: 300 }); addHeap(s, -1.5, -8, -1, { sand: 300 });
  let t = 0, out = 0, done_ = 0;
  while (t < 90) { t += 0.05; g.raeumerTick(0.05); L.tick(0.05); const d = sum(hop.load); if (d > 0) { out += d; hop.load = {}; } if (!s.heaps.length && !done_) done_ = t; }
  const left = s.heaps.reduce((a, h) => a + heapKg(h), 0) + sum(b.load) + sum(hop.load);
  check(Math.abs(out + left - 600) < 1 && out > 590, 'Haufen → Becherwerk → Trichter oben: 600 kg, nichts geht verloren (' + out.toFixed(0) + ' kg oben)');
  check(done_ > 600 / 25 && done_ < 600 / 15 + 5, 'Dauer ≈ 22 kg/s: ' + done_.toFixed(0) + ' s für 600 kg');
}
{ const a = mk(), b2 = mk(['band2']); for (const q of [a, b2]) { addHeap(q.s, 1, -8, 1, { erde: 500 }); for (let i = 0; i < 10; i++) q.g.raeumerTick(0.1); }
  check(sum(b2.b.load) > sum(a.b.load) * 1.8, 'Band-Upgrade (×2) beschleunigt die Aufnahme mit'); }
done();
