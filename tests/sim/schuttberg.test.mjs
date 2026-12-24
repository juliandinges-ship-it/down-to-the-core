// 0.5.275: Gelöster Fels sammelt sich auf EINEM Berg neben bzw. hinter dem Spieler statt vor der Wand (echtes Voxelgitter)
import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Game, newState } from '../../src/game/game.js';
import { heapKg, spoilSpot, SPOIL } from '../../src/game/haufen.js';
import { tossAt } from '../../src/render/haufenform.js';
const Y = -200;
const mk = (hx, z0, z1, placed = []) => {
  const g = new VoxelGrid(makeGenerator(7));
  for (let x = -hx; x <= hx + 0.01; x += 0.4) for (let z = z0; z <= z1; z += 0.4) for (let y = 0.4; y < 2.4; y += 0.4) g.dig(x, Y + y, z, 0.55, 3);
  const w = { insideProperty: () => true, materialAt: () => 'kalkstein', dig: (x, y, z, R, a) => !!g.dig(x, y, z, R, a), depthAt: () => 200, undermines: () => null, solidAt: (x, y, z) => g.solid(x, y, z),
    floorY: (x, y, z) => { const r = g.raycast(x, y + 0.5, z, 0, -1, 0, 80, 0.1); return r ? (r.t > 0 ? r.y : null) : y; } };
  const s = newState(1); s.tools.push('presslufthammer'); s.tool = 'presslufthammer'; s.placed.push(...placed);
  const G = new Game(s, w); G.powerUse = () => ({}); return { g, w, s, G };
};
// Wand vor dem Spieler abbauen, er rückt nach
const work = ({ g, G }, pz, n) => {
  let k = 0, ok = 0, kg = 0;
  for (let i = 0; i < n; i++) {
    let f = 1e9; for (const x of [-0.5, 0, 0.5]) { const q = g.raycast(x, Y + 1.2, pz, 0, 0, 1, 30, 0.05); if (q) f = Math.min(f, q.z); }
    if (f - pz > 1.9) pz = f - 1.8;
    const [ax, ay] = [[-0.7, 0.5], [0, 0.5], [0.7, 0.5], [-0.7, 1.1], [0, 1.1], [0.7, 1.1], [-0.7, 1.8], [0, 1.8], [0.7, 1.8]][k++ % 9];
    let d = [ax, ay - 1.6, Math.max(1, f - pz)]; const l = Math.hypot(...d); d = d.map((v) => v / l);
    const q = g.raycast(0, Y + 1.6, pz, ...d, 5, 0.05); if (!q) continue;
    G.digCooldown = 0; const r = G.dispatch({ type: 'dig', x: q.x + d[0] * 0.1, y: q.y + d[1] * 0.1, z: q.z + d[2] * 0.1, px: 0, py: Y, pz }); if (r.ok) { ok++; kg += r.kg; }
  }
  return { pz, ok, kg };
};
{ // Raum: neben dem Spieler
  const m = mk(5, -5, 5), r = work(m, 3.4, 10), h = m.s.heaps;
  check(h.length === 1 && Math.abs(heapKg(h[0]) - r.kg) < 0.1, 'im Raum: ein einziger Berg mit allem (' + Math.round(r.kg) + ' kg)');
  check(Math.hypot(h[0].x, h[0].z - 3.4) < SPOIL.dist + 0.1 && Math.hypot(h[0].x, h[0].z - 3.4) > 2 && h[0].z < 3.8, 'er liegt 2 bis 3 m neben dem Spieler, nicht an der Wand (x ' + h[0].x + ', z ' + h[0].z + ')'); }
{ // enger Stollen: hinter dem Spieler, bleibt liegen, wächst; weiter weg ein neuer
  const m = mk(1.2, -6, 1), a = work(m, -0.6, 28), h = m.s.heaps;
  check(h.length === 1 && h[0].z < -2.5, 'im 2,4 m breiten Stollen: ein Berg hinter dem Spieler (z ' + h[0].z + ')'); check(Math.abs(h[0].y - Y) < 0.5, 'er liegt auf dem Boden, nicht auf dem Wandfuß');
  const z0 = h[0].z, b = work(m, a.pz, 150);
  check(m.s.heaps.length >= 2 && m.s.heaps.length <= 4 && m.s.heaps[0].z === z0, 'nach 180 Schlägen ' + m.s.heaps.length + ' große Berge statt vieler kleiner, der erste liegt noch am selben Platz');
  check(m.s.heaps.every((q) => q.z < b.pz - 1) && Math.abs(m.s.heaps.reduce((v, q) => v + heapKg(q), 0) - a.kg - b.kg) < 1, 'keiner liegt vor der Wand, kein Kilo geht verloren'); }
{ // Rampe 30° abwärts (auch wieder hinauf): der Berg liegt hinter dem Spieler auf dem Boden der Rampe
  const g = new VoxelGrid(makeGenerator(7)), k = Math.tan(Math.PI / 6); for (let z = -7; z <= 7; z += 0.3) for (let x = -1.2; x <= 1.21; x += 0.4) for (let y = 0.4; y < 2.4; y += 0.4) g.dig(x, Y - z * k + y, z, 0.55, 3);
  const w = { solidAt: (x, y, z) => g.solid(x, y, z), floorY: (x, y, z) => { const r = g.raycast(x, y + 0.5, z, 0, -1, 0, 80, 0.1); return r ? (r.t > 0 ? r.y : null) : y; } }, py = w.floorY(0, Y + 0.5, 0);
  const a = spoilSpot({ px: 0, py, pz: 0, x: 0, z: 2 }, null, w), b = spoilSpot({ px: 0, py, pz: 0, x: 0, z: -2 }, null, w);
  check(a && a.z < -1.5 && Math.abs(a.y - (py - a.z * k)) < 0.4, 'Rampe hinunter: Berg hinter dir (z ' + (a && a.z.toFixed(1)) + ')'); check(b && b.z > 1.5 && Math.abs(b.y - (py - b.z * k)) < 0.4, 'Rampe hinauf: ebenso (z ' + (b && b.z.toFixed(1)) + ')'); }
{ // enger Schacht: kein Platz, wie bisher
  const m = mk(0.8, -0.8, 0.8); check(spoilSpot({ px: 0, py: Y, pz: 0, x: 0, z: 1.2 }, null, m.w) === null, 'enger Schacht: kein Platz für einen Berg');
  const r = m.G.dispatch({ type: 'dig', x: 0, y: Y + 1, z: 1.4, px: 0, py: Y, pz: 0 }); check(r.ok && !r.spoil && m.s.heaps.length === 1, 'dort fällt der Fels weiter vor die Wand'); }
{ // nicht auf ein Band, gern zum Räumband
  const band = { t: 'band', x: 2.8, y: Y, z: 0, yaw: 0, len: 6, load: {} }, m = mk(5, -5, 5, [band]); work(m, 0, 1); m.s.heaps.length = 0; m.G.spoil = null;
  m.G.digCooldown = 0; m.G.dispatch({ type: 'dig', x: 0, y: Y + 0.1, z: 2, px: 0, py: Y, pz: 0 }); check(m.s.heaps[0].x < -2, 'liegt rechts ein Band, kommt der Berg auf die andere Seite');
  const n = mk(5, -5, 5, [{ t: 'raeumer', x: -4.5, y: Y, z: -2, yaw: 0, load: {} }]); n.G.dispatch({ type: 'dig', x: 0, y: Y + 0.1, z: 2, px: 0, py: Y, pz: 0 });
  check(Math.hypot(n.s.heaps[0].x + 4.5, n.s.heaps[0].z + 2) < 4.2, 'steht ein Räumband in der Nähe, landet der Berg in seiner Reichweite'); }
{ // Wand zwischen Spieler und altem Platz -> neuer Platz
  const m = mk(5, -5, 5); check(spoilSpot({ px: 0, py: Y, pz: 0, x: 0, z: 2 }, { x: 0, y: Y, z: 8 }, m.w).z < 1, 'hinter einer Wand wird kein alter Platz weiterbenutzt'); }
{ const f = { a: [0, 2, 0], b: [3, 0.2, 0], dur: 0.6, s: 0.1, spin: 1 }, p = (t) => tossAt({ ...f, t }); check(Math.abs(p(0).y - 2) < 1e-6 && Math.abs(p(0.6).x - 3) < 1e-6 && p(0.3).y < 0.8, 'fliegende Steine: von der Wand tief über den Boden zum Berg'); }
done();
