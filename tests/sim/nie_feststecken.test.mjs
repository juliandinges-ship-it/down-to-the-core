// 0.5.248 „Nie mehr feststecken“: Leitern passen in gegrabene Löcher und lassen sich verlängern, Karre über Stufen und im Schachtaufzug
import { check, done } from './_helpers.mjs';
const { makeGenerator } = await import('../../src/world/generator.js');
const { VoxelGrid } = await import('../../src/world/voxel.js');
const { Controller } = await import('../../src/player/controller.js');
const { ladderColliders } = await import('../../src/game/building.js');
const { fitLadder, ladderFoot, ladderDims, reachesTop } = await import('../../src/game/leiter.js');
const { findClimb, climbDown } = await import('../../src/game/ladderclimb.js');
const { Game, newState, unitsOf } = await import('../../src/game/game.js');
const S = await import('../../src/game/schacht.js');
const { BARROW } = await import('../../src/render/models.js');
const gen = makeGenerator(7);

// --- Löcher verschiedener Tiefe und Weite: aus (fast) jeder Blickrichtung passt eine Leiter, und E führt hinaus
for (const [depth, R] of [[2.5, 0.55], [4.5, 0.55], [2.5, 0.8], [4, 0.8], [5, 1.1], [8, 1], [14, 1.2]]) {
  const g = new VoxelGrid(gen), cx = 3, cz = -4, y0 = g.heightAt(cx, cz);
  for (let d = 0; d < depth - R * 0.6; d += 0.25) g.dig(cx + 0.15 * Math.sin(d * 2), y0 - d, cz + 0.15 * Math.cos(d * 3), R, 3);
  const c = new Controller(g, []); c.setPos(cx, y0 - depth + 1.4, cz); for (let i = 0; i < 180; i++) c.update(1 / 60, { mx: 0, mz: 0 }, 1.6);
  const env = { ground: (x, y, z) => { const h = g.raycast(x, y, z, 0, -1, 0, 40, 0.08); return h ? h.y : null; }, top: (x, z) => g.heightAt(x, z), solid: (x, y, z) => g.sample(x, y, z) > 0, free: (x, y, z) => !c.blockedBody(x, y, z) };
  let all = 0, fits = 0, out = 0, down = 0, shortUp = 0, nmax = 0, ms = 0; const y = c.y, deep = y0 - y;
  for (let a = 0; a < 8; a++) for (const p of [1.4, 1.1, 0.8, 0.4, 0]) {
    const yaw = a * Math.PI / 4, h = g.raycast(c.x, y + 1.62, c.z, Math.sin(yaw) * Math.cos(p), -Math.sin(p), Math.cos(yaw) * Math.cos(p), 13); if (!h) continue; all++;
    const t0 = performance.now(), f = fitLadder(env, h, yaw, c.x, y, c.z); ms = Math.max(ms, performance.now() - t0); if (!f) continue; if (f.y > y + 0.75) { check(false, 'Leiter steht über dem Boden'); continue; } fits++; nmax = Math.max(nmax, f.n);
    const L = { t: 'leiter', x: f.x, y: f.y, z: f.z, yaw: f.yaw, n: f.n }, q = new Controller(g, ladderColliders(L));
    const e2 = { ...env, free: (x, yy, z) => !q.blockedBody(x, yy, z) }, back = [f.x - Math.sin(f.yaw) * 0.45, f.y, f.z - Math.cos(f.yaw) * 0.45], cl = findClimb([L], back, e2);
    if (cl && cl.up && !cl.hang && reachesTop(L, e2)) { const e = cl.path.end; q.setPos(...e); for (let i = 0; i < 30; i++) q.update(1 / 60, { mx: Math.sin(f.yaw), mz: Math.cos(f.yaw) }, 1.6); if (q.y > y0 - 1) out++; }
    if (cl) { const dn = climbDown(cl.ladder, cl.path.end, e2).path.end; q.setPos(...dn); for (let i = 0; i < 60; i++) q.update(1 / 60, { mx: 0, mz: 0 }, 1.6); if (Math.abs(q.y - y) < 0.7) down++; }
    if (f.n > 1) { const K = findClimb([{ ...L, n: 1 }], back, env); if (K) shortUp++; }
  }
  check(all >= 32 && fits / all > 0.95 && out / all > 0.9 && down / all > 0.95, `Loch ${deep.toFixed(1)} m tief, ${(R * 2).toFixed(1)} m weit: Leiter passt ${fits}/${all}, führt hinaus ${out}/${all}, und wieder hinunter ${down}/${all}, bis ${nmax} Teile, längste Suche ${ms.toFixed(0)} ms`);
}
// --- auf freiem Gelände wie bisher: genau dort, wohin man zielt; auf einer Schräge wird Boden gefunden
{ const g = new VoxelGrid(gen), y = g.heightAt(6, 6), env = { ground: (x, yy, z) => { const h = g.raycast(x, yy, z, 0, -1, 0, 40, 0.08); return h ? h.y : null; }, top: (x, z) => g.heightAt(x, z), solid: (x, yy, z) => g.sample(x, yy, z) > 0, free: () => true };
  check(fitLadder(env, { x: 6, y, z: 6 }, 0, 6, y, 4.5) === null, 'auf freier Fläche rückt die Leiter nicht weg');
  const f = ladderFoot(env, { x: 6, y, z: 6 }, 6, y, 4.5); check(f && Math.abs(f.y - y) < 0.1, 'Fußpunkt auf dem Boden'); }
// --- verlängern, abbauen, bezahlen
{ const s = newState(1, 't'); s.items.leiter = 5; const g = new Game(s, { insideProperty: () => true, canBuild: () => true });
  const r = g.dispatch({ type: 'place', item: 'leiter', x: 0, y: 0, z: 0, yaw: 0, n: 2 }); check(r.ok && r.p.n === 2 && s.items.leiter === 3, 'zwei Teile auf einmal: 2 Leitern aus dem Lager');
  check(g.dispatch({ type: 'ladderUp', index: 0 }).ok && r.p.n === 3 && s.items.leiter === 2, 'verlängern kostet eine Leiter');
  check(ladderDims(r.p).H === 9 && ladderColliders(r.p).length === 9, '9 m hoch, überall fest');
  s.money = 0; check(!g.dispatch({ type: 'place', item: 'leiter', x: 5, y: 0, z: 0, yaw: 0, n: 3 }).ok && s.items.leiter === 2, 'ohne Geld nicht mehr als im Lager');
  g.dispatch({ type: 'unplace', index: 0 }); check(s.money === 36 && !s.placed.length, 'abbauen zahlt alle drei Teile aus');
  const one = g.dispatch({ type: 'place', item: 'leiter', x: 0, y: 0, z: 0, yaw: 0 }); check(one.p.n === undefined && unitsOf(one.p) === 1, 'einfache Leiter bleibt wie in alten Spielständen'); 
  s.items.leiter = 50; g.dispatch({ type: 'ladderUp', index: 0, k: 40 }); check(one.p.n === 12 && s.items.leiter === 39 && !g.dispatch({ type: 'ladderUp', index: 0 }).ok, 'höchstens 12 Teile'); }
{ const { ladderInView } = await import('../../src/game/leiter.js'), P = [{ t: 'leiter', x: 0, y: 0, z: 0, yaw: 0 }], ray = (dx) => ({ o: { x: 0, y: 1.6, z: -2 }, d: { x: dx, y: 0, z: Math.sqrt(1 - dx * dx) }, len: 6 });
  check(ladderInView(P, ray(0)) === 0 && ladderInView(P, ray(0.4)) === -1 && ladderInView(P, ray(0), 1) === -1, 'Leiter wird auch zwischen den Sprossen anvisiert, nicht daneben und nicht durch die Wand'); }
// --- Schubkarre: aus einem 1 m tiefen Graben kommt man ohne Rampe heraus, eine hohe Wand hält sie weiter auf
for (const size of ['mittel', 'gross']) { const [hw, z0, z1] = BARROW[size].hit;
  const mv = (c, ax, az, n) => { for (let i = 0; i < n; i++) { c.barrow = { hw, z0, z1, d: 0.98, fx: ax, fz: az }; c.update(1 / 60, { mx: ax, mz: az }, 1.2); } };
  const trench = (D) => { let ok = 0; for (let k = 0; k < 8; k++) { const g = new VoxelGrid(gen), y0 = g.heightAt(3, 0); for (let z = -3; z <= 3; z += 0.3) for (let d = 0; d <= D - 0.35; d += 0.15) for (const x of [2.5, 3, 3.5]) g.dig(x, y0 - d + 0.1, z, 0.55, 3); const c = new Controller(g, []); c.setPos(3, y0 - D + 0.5, 0); mv(c, 0, 1, 30); mv(c, Math.sin(k * Math.PI / 4), Math.cos(k * Math.PI / 4), 420); if (c.y > y0 - 0.25) ok++; } return ok; };
  const a = trench(1), b = trench(1.2); check(a === 8 && b === 8, `${size}: aus 1 m und 1,2 m tiefen Gräben heraus (${a}/8, ${b}/8)`); check(trench(2) === 0, `${size}: aus 2 m nicht (Rampe nötig)`);
  const g = { sample: (x, y, z) => (z > 6 ? 2.5 : 0) - y }, c = new Controller(g, []); c.setPos(0, 0.01, 3); mv(c, 0, 1, 500); check(c.z < 6 - 0.98 - z1 + 0.35, `${size}: an der Wand bleibt die Karre davor stehen (${c.z.toFixed(2)})`); }
// --- Karre im Schachtaufzug
for (const size of ['klein', 'mittel', 'gross']) for (const yaw of [0, 1.1]) {
  const sh = { id: 1, x: 2, z: 3, yaw, top: 0, bottom: -60, lb: -54, soles: [40], cage: 0 }, [hw, z0, z1] = BARROW[size].hit, back = [-Math.sin(yaw), -Math.cos(yaw)], fx = -back[0], fz = -back[1];
  const g = { sample: (x, y, z) => { const l = S.liftLocal(sh, x, z); return Math.hypot(x - sh.x, z - sh.z) < 2.3 ? -1 : -y; } };
  const c = new Controller(g, [...S.railSegs(sh), ...S.liftSegs(sh)]); const p0 = S.liftPoint(sh, 0, 5); c.setPos(p0[0], 0.01, p0[1]); c.barrow = { hw, z0, z1, d: 0.98, fx, fz };
  for (let i = 0; i < 400; i++) { c.floors = S.shaftFloors([sh], c.x, c.y, c.z); c.update(1 / 60, { mx: fx, mz: fz }, 1.2); }
  const pos = [c.x, c.y, c.z]; check(S.inCage([sh], pos) === sh && S.barrowInCage(sh, pos, c.barrow) && Math.abs(c.y) < 0.05, `${size}: Karre samt Spieler passt in den Korb (Drehung ${yaw})`);
  const q = S.liftPoint(sh, 0, 1.9); check(!S.barrowInCage(sh, [q[0], 0, q[1]], { ...c.barrow, fx: -fx, fz: -fz }), 'rückwärts herein: Karre ragt heraus');
  const at = [c.x + fx * 0.98, c.z + fz * 0.98], out = S.liftPoint(sh, 0, 4), conts = [{ where: 'world', x: at[0], y: 0.01, z: at[1] }, { where: 'world', x: out[0], y: 0, z: out[1] }, { where: 'hand', x: at[0], y: null, z: at[1] }];
  S.sendCage(sh, -40); let t = 0; while (sh.go != null && t++ < 2000) S.tickCages([sh], 0.03, conts);
  check(Math.abs(conts[0].y + 39.99) < 0.02 && conts[1].y === 0 && conts[2].y === null, 'abgestellte Karre fährt mit hinunter, eine daneben nicht');
}
done();
