// 0.5.229: Gleise tragen und schützen den Boden, Leitern mit E und fest, Schubkarren-Grundfläche, Bodennaht, weniger Stützen
import { check, done } from './_helpers.mjs';
const { makeGenerator, REGION } = await import('../../src/world/generator.js');
const { VoxelGrid } = await import('../../src/world/voxel.js');
const { Controller } = await import('../../src/player/controller.js');
const { Builder, ladderColliders } = await import('../../src/game/building.js');
const { trackFloors, pointAt } = await import('../../src/game/rails.js');
const { findClimb, climbDown } = await import('../../src/game/ladderclimb.js');
const { seamStrip, SEAM } = await import('../../src/world/naht.js');
const { BARROW, LADDER } = await import('../../src/render/models.js');
const gen = makeGenerator(7);

// --- unter Gleisen nicht graben (überall entlang des Stücks, auch Kurve)
for (const [name, rail] of [['gerade 4 m', { t: 'gleis', yaw: 0.6, len: 4, h: 0 }], ['Kurve', { t: 'gleis_kurve', yaw: 0.2, r: 3, h: 0 }]]) {
  const g = new VoxelGrid(gen), p = { x: 3, z: 3, ...rail }; p.y = g.heightAt(3, 3);
  const b = Object.create(Builder.prototype); b.grid = g; b.game = { s: { placed: [p] } };
  for (let s = 0.2; s < 3.9; s += 0.7) {
    const q = pointAt(p, s); let refused = false, dug = 0;
    for (let i = 0; i < 40 && !refused; i++) { const y = g.heightAt(q.x, q.z) - 0.1; if (b.undermines(q.x, y, q.z, 0.6, 0.8)) refused = true; else { g.dig(q.x, y, q.z, 0.6, 0.8); dug++; } }
    if (!refused) check(false, `${name}: bei ${s.toFixed(1)} m ließ sich ${dug}× graben`);
  }
  check([0.2, 0.9, 1.6, 2.3, 3.0, 3.7].every((s) => { const q = pointAt(p, s); return g.solid(q.x, q.y - 0.3, q.z); }), `${name}: Boden unter dem Gleis bleibt überall stehen`);
  check(b.undermines(p.x + 8, p.y - 0.1, p.z - 8, 0.6, 0.8) === null, `${name}: abseits darf gegraben werden`);
}
// --- Gleise tragen, auch wenn der Boden (z. B. durch eine Maschine) weg ist
{ const g = new VoxelGrid(gen), p = { t: 'gleis', x: 5, z: -4, yaw: 0, len: 4, h: 0 }; p.y = g.heightAt(5, -4) + 0.5;
  for (let s = 0; s <= 4; s += 0.5) for (let d = 0; d < 6; d++) g.dig(5, p.y - 0.8, -4 + s, 1.3, 3);
  const c = new Controller(g, []); c.setPos(5, p.y + 0.3, -2);
  for (let i = 0; i < 90; i++) { c.floors = trackFloors([p], c.x, c.y, c.z); c.update(1 / 60, { mx: 0, mz: i > 30 ? 0.5 : 0 }, 1.6); }
  check(Math.abs(c.y - (p.y + 0.07)) < 0.05, `man steht und läuft auf dem Gleis (${(c.y - p.y).toFixed(2)} m)`); }
// --- Leiter: fest
const flat = () => { const g = new VoxelGrid(gen); return { g, y: g.heightAt(8, 8) }; };
{ const { g, y } = flat(), p = { t: 'leiter', x: 8, y, z: 8, yaw: 0 };
  const c = new Controller(g, ladderColliders(p)); c.setPos(8, g.heightAt(8, 6.6) + 0.02, 6.6);
  for (let i = 0; i < 180; i++) c.update(1 / 60, { mx: 0, mz: 1 }, 1.6);
  check(c.z < 7.9, `man läuft nicht durch die Leiter (stehen geblieben bei z=${c.z.toFixed(2)})`); }
// --- Leiter: E bringt ganz hoch und ganz runter
{ const p = { t: 'leiter', x: 0, y: 0, z: 0, yaw: 0 }, ledge = 2.6;
  const env = { ground: (x, fromY, z) => (z > 0.8 ? Math.min(ledge, fromY) : 0), free: () => true };
  const up = findClimb([p], [0, 0, -0.6], env);
  check(up && up.up && !up.hang, 'unten: E klettert hoch');
  const top = up.path.at(up.path.T + 1);
  check(Math.abs(top[1] - ledge - 0.02) < 0.05 && top[2] > 0.8, `oben steigt man auf den Absatz aus (Höhe ${top[1].toFixed(2)})`);
  const down = findClimb([p], top, env);
  check(down && !down.up, 'oben: E klettert runter');
  const end = down.path.at(down.path.T + 1);
  check(Math.abs(end[1]) < 0.05 && end[2] < 0, 'unten angekommen steht man vor der Leiter');
  const air = findClimb([p], [0, 0, -0.6], { ground: () => 0, free: () => true });
  check(air.hang && air.path.end[1] > 2, 'ohne Absatz bleibt man oben auf der Leiter');
  check(climbDown(air.ladder, air.path.end, env).path.end[1] < 0.05, '… und kommt mit E wieder runter');
  check(findClimb([p], [3, 0, 0], env) === null, 'weit weg: nichts'); }
{ const p = { t: 'lager', top: 1, x: 0, y: 0, z: 0, yaw: 0 }, env = { ground: () => 0, free: () => true };
  const { siloLadder } = await import('../../src/game/building.js'), q = siloLadder(p);
  const up = findClimb([p], [q.x - q.fx * 0.4, 0, q.z - q.fz * 0.4], env);
  check(up && up.up && up.path.end[1] > 3.3, 'Silo-Leiter: E klettert auf das Gitter');
  const down = findClimb([p], up.path.end, env);
  check(down && !down.up && down.path.end[1] < 0.05, 'Silo-Leiter: E klettert wieder runter'); }
// --- Schubkarre: ihre Grundfläche vor einem stößt an
{ const { g, y } = flat(), [hw, z0, z1] = BARROW.mittel.hit;
  const run = (col, barrow) => { const c = new Controller(g, col); c.setPos(8, g.heightAt(8, 3) + 0.02, 3); c.barrow = barrow; for (let i = 0; i < 300; i++) c.update(1 / 60, { mx: 0, mz: 1 }, 1.2); return c; };
  const thing = () => [{ x: 8, z: 7, r: 0.4, minY: y - 2, maxY: y + 2 }], b = { hw, z0, z1, d: 0.98, fx: 0, fz: 1 };
  const free = run(thing(), null), held = run(thing(), b);
  check(free.z > 6.2 && held.z < 7 - 0.4 - 0.98 - z1 + 0.3, `ohne Karre bis ${free.z.toFixed(2)}, mit Karre nur bis ${held.z.toFixed(2)}`);
  held.barrow = b; const z = held.z; for (let i = 0; i < 60; i++) held.update(1 / 60, { mx: 0, mz: -1 }, 1.2);
  check(held.z < z - 0.5, 'rückwärts kommt man wieder weg');
  const t = new Controller(g, thing()); t.setPos(8, g.heightAt(8, 6) + 0.02, 5.9); t.barrow = b;
  for (let i = 0; i < 90; i++) t.update(1 / 60, { mx: 0, mz: 0 }, 1.2);
  check(t.barrowHits(t.x, t.z) === 0, 'in ein Hindernis gedreht: man weicht aus, bis die Karre frei ist');
  const slim = run([], b); check(slim.z > 7, 'auf freier Fläche schiebt man ungehindert'); }
// --- Bodennaht
{ const { pos, ind } = seamStrip(REGION, () => 0, 1), xs = pos.filter((_, i) => i % 3 === 0);
  check(Math.min(...xs) <= -25 && ind.length > 0 && SEAM.in > 0.2, 'der Streifen reicht über den Rand (±25 m) und nach innen über die Lücke (~0,17 m)'); }
// --- Förderband: eine Stütze je 2-m-Stück
{ const legs = Builder.prototype.beltLegs.call({ grid: { raycast: () => ({ y: 0 }) } }, { len: 2, x: 0, y: 0.5, z: 0, yaw: 0 }, {});
  check(legs.length === 1, `2-m-Stück: ${legs.length} Stütze (vorher 2)`); }
done();
