// 0.5.255: ferne Landschaft mit weniger Dreiecken, Kollision nur mit der Nähe, Aufzugsuche einmal je Tick, Zielerkennung zehnmal je Sekunde
import { check, done } from './_helpers.mjs';
import { readFileSync } from 'fs';
import { makeGenerator, REGION } from '../../src/world/generator.js';
import { farMesh, FERNE } from '../../src/world/ferne.js';
import { Controller } from '../../src/player/controller.js';
import { Logistics } from '../../src/game/logistics.js';
const gen = makeGenerator(7), H = (x, z) => gen.height(x, z), F = farMesh(H, REGION);
check(F.triangles < 190000 && F.triangles > 40000, 'unter 190.000 statt 460.000 Dreiecke (' + F.triangles + ')');
// Fläche: lückenlos und ohne Überlappung = Gesamtfläche minus Grabungsblock; alle Dreiecke gleich herum
let flat = 0, area = 0, flip = 0, on = 0; const edges = new Map(), key = (x, z) => x * 10007 + z;
for (const P of F.parts) for (let t = 0; t < P.idx.length; t += 3) {
  const v = [0, 1, 2].map((k) => { const i = P.idx[t + k]; return [P.pos[i * 3], P.pos[i * 3 + 1], P.pos[i * 3 + 2]]; }), cr = (v[1][2] - v[0][2]) * (v[2][0] - v[0][0]) - (v[1][0] - v[0][0]) * (v[2][2] - v[0][2]);
  area += Math.abs(cr) / 2; if (cr > 1e-6) flip++; if (Math.abs(cr) <= 1e-6) flat++; for (const q of v) if (Math.abs(q[1] - H(q[0], q[2])) > 1e-3) on++;
  for (let k = 0; k < 3; k++) { const a = key(v[k][0], v[k][2]), b = key(v[(k + 1) % 3][0], v[(k + 1) % 3][2]), e = a < b ? a + '|' + b : b + '|' + a; edges.set(e, (edges.get(e) || 0) + 1); }
}
check(Math.abs(area - (FERNE.size ** 2 - REGION.size ** 2)) < 1, 'keine Lücken, keine doppelten Flächen'); check(flip === 0, 'alle Dreiecke zeigen nach oben (' + flip + ', platt ' + flat + ')'); check(on === 0, 'jeder Punkt liegt auf dem Gelände');
// Risse: jede Kante gehört zu zwei Dreiecken, außer am Außenrand und am Block
let open = 0; const at = (k) => { const z = ((k % 10007) + 10007) % 10007, Z = z > 5000 ? z - 10007 : z; return [(k - Z) / 10007, Z]; };
for (const [e, n] of edges) if (n !== 2) { const [a, b] = e.split('|').map((q) => at(+q)), R = REGION.x0 + REGION.size, rim = [a, b].every((p) => Math.abs(p[0]) === 1200) || [a, b].every((p) => Math.abs(p[1]) === 1200) || [a, b].every((p) => Math.abs(p[0]) <= R && Math.abs(p[1]) <= R); if (!rim || n > 2) open++; }
check(open === 0, 'keine Risse zwischen groben und feinen Kacheln (' + open + ')');
const M = Math.sqrt(F.levels.length), S = FERNE.size / M; let near = 0; for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const x = -1200 + i * S, z = -1200 + j * S; if (Math.hypot(Math.max(0, x, -x - S), Math.max(0, z, -z - S)) < 160 && F.levels[j * M + i] !== 1) near++; }
check(near === 0, 'im Umkreis von 160 m bleibt alles so fein wie bisher');

// Kollision: dasselbe Ergebnis wie beim Vergleich mit allem
let sd = 5; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
const cols = Array.from({ length: 400 }, () => ({ x: rnd() * 200 - 100, z: rnd() * 200 - 100, r: 0.2 + rnd() * 3, minY: -0.5, maxY: 8 })), late = { x: 0, z: 0, r: 1, minY: 0, maxY: 3, prop: true };
const C = new Controller({ sample: () => -1 }, cols); C.col.push(late); let bad = 0, hit = 0;
for (let i = 0; i < 20000; i++) { const x = rnd() * 220 - 110, z = rnd() * 220 - 110, want = [...cols].some((c) => Math.hypot(x - c.x, z - c.z) < c.r + C.radius); if (want) hit++; if (C.blockedColliders(x, 0, z) !== want) bad++; }
check(bad === 0 && hit > 500, 'Kollision stimmt an 20.000 Stellen mit dem alten Verfahren überein'); late.x = 105; late.z = 105; check(C.blockedColliders(105, 0, 105) && !C.blockedColliders1(cols[0], 105, 0, 105), 'bewegliche Teile werden immer geprüft');

let calls = 0; const s = { placed: [], gear: [], conts: [], items: {}, money: 0, stats: {}, heaps: [] }, L = new Logistics({ s, emit() {}, loadOf: () => 0 }, () => { calls++; return []; }); L.tick(0.05); check(calls === 1, 'Aufzüge werden je Tick einmal gesucht (' + calls + ')'); L.lifts(); check(calls === 2, 'außerhalb des Ticks frisch');
const m = readFileSync(new URL('../../src/main.js', import.meta.url), 'utf8'); check(/hitAction\('pickup'\) \|\| input\.hitAction\('move'\) \? undefined : dt/.test(m), 'beim Druck auf X oder T wird sofort neu gezielt');
done();
