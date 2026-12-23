// 0.5.257: ohne Band häuft sich das Material am Baggerauslauf und an der Rutsche des Siebs
import { check, done } from './_helpers.mjs';
import { Logistics, ports } from '../../src/game/logistics.js';
import { HEAP, heapKg } from '../../src/game/haufen.js';
import { dischargeBelt, sradOut, SRAD } from '../../src/game/srad.js';
const mk = (placed) => { const s = { placed, gear: [], conts: [], items: {}, money: 0, stats: {}, heaps: [] }, ev = [], g = { s, emit: (e) => ev.push(e), world: { floorY: () => 0 }, loadOf: (l) => Object.values(l).reduce((a, b) => a + b, 0), beltLevel: () => 0, goalCheck() {} }; return { s, ev, L: new Logistics(g, () => []) }; };
const sum = (l) => Object.values(l || {}).reduce((a, b) => a + b, 0), kg = (s) => s.heaps.reduce((a, h) => a + heapKg(h), 0);
for (const two of [0, 1]) for (const yaw of [0, 0.8]) {
  const e = { t: two ? 'srad_b' : 'srad_a', x: 0, y: 0, z: 0, ox: 0, oy: 0, oz: 0, ry: 0, yaw, lay: 0, si: 0, g: two ? 3 : 1, load: { lehm: 300 } }; if (two) e.two = 1;
  const V = dischargeBelt(e), u = sradOut(e), o = ports(V).out; check(Math.hypot(o.x - u.x, o.z - u.z) < 1e-6 && dischargeBelt(e) === V && V.srad === e && !JSON.stringify(V).includes('srad'), `Band des Baggers endet am Auslauf (${two}, ${yaw})`);
  const { s, L } = mk([e]); for (let i = 0; i < 400; i++) L.tick(0.05); check(Math.abs(kg(s) + sum(e.load) - 300) < 0.1 && kg(s) > 299 && Math.hypot(s.heaps[0].x - u.x, s.heaps[0].z - u.z) < 0.01, 'ohne Band: alles liegt als Haufen am Auslauf');
  if (!two) { e.load = { lehm: 600 }; for (let i = 0; i < 800; i++) L.tick(0.05); check(Math.abs(kg(s) - HEAP.beltCap) < 1 && Math.abs(sum(e.load) - 400) < 1, 'Haufen voll (500 kg): der Rest bleibt im Bagger, nichts verschwindet'); }
}
{ const e = { t: 'srad_a', x: 0, y: 0, z: 0, ox: 0, oy: 0, oz: 0, ry: 0, yaw: 0, lay: 0, si: 0, g: 1, load: { lehm: 100 } }, u = sradOut(e), b = { t: 'band', x: u.x, y: 0, z: u.z + 2, yaw: 0, len: 4, h: 0, load: {} };
  const { s, L } = mk([e, b]); for (let i = 0; i < 40; i++) L.tick(0.05); check(kg(s) === 0 && sum(b.load) > 20, 'mit Band um die Ecke: kein Haufen, alles aufs Band'); }
{ const p = { t: 'sieb', x: 0, y: 0, z: 0, yaw: 0, load: {} }, b = { t: 'band', x: 0, y: 0, z: 2.8, yaw: 0, len: 4, h: 0, load: {} }, { s, L } = mk([p, b]);
  p.load = { feldstein: 40, kohle: 5 }; for (let i = 0; i < 40; i++) L.tick(0.05); check(Math.abs(kg(s) - 40) < 0.1 && s.heaps[0].x > 1.5, 'Sieb: Gestein liegt als Haufen neben der Rutsche'); check(!p.load.feldstein && (b.load.kohle || 0) + kg(s) > 0, 'Kohle läuft weiter');
  s.heaps = s.heaps.filter((h) => h.load.feldstein); b.load = {};
  for (let k = 0; k < 40; k++) { p.load.feldstein = 50; for (let i = 0; i < 4; i++) L.tick(0.05); } check(Math.abs(kg(s) - HEAP.beltCap) < 1 && !p.load.feldstein, 'Haufen voll: das Sieb läuft trotzdem weiter'); }
void SRAD; done();
