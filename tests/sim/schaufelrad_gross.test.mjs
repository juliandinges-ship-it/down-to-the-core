// 0.5.235: größeres Schaufelrad (1,5-fach), höhere Schichten, Rad frei von Band und Turm, alte Gruben laufen weiter
import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Game, newState } from '../../src/game/game.js';
import { SRAD, planOf, carve, poseOf, floorY, pitDepth, sliceH, inField } from '../../src/game/srad.js';
check(SRAD.srad_a.R === 2.1 && SRAD.srad_b.R === 2.85, 'Raddurchmesser 4,2 m und 5,7 m');
check(sliceH({ t: 'srad_a', g: 1 }) === 2 && sliceH({ t: 'srad_b', g: 1 }) === 2.8, 'Schichthöhe 2,0 m und 2,8 m');
check(sliceH({ t: 'srad_a' }) === 1.6 && sliceH({ t: 'srad_b' }) === 2.2, 'alte Gruben und Grabungen kennen ihre alte Schichthöhe');

for (const t of ['srad_a', 'srad_b']) { // das Rad geht weder durch das Band auf der Sohle noch durch den Förderturm
  const S = SRAD[t], P = planOf(t), p = { t, g: 1, ox: 0, oy: 0, oz: 0, yaw: 0 }; let hit = 0;
  for (let lay = 0; lay < 2; lay++) for (let i = 0; i < P.steps.length; i++) for (let f = 0.05; f < 1; f += 0.15) {
    const st = P.steps[i]; Object.assign(p, { lay, si: i, q: st.t0 + (st.t1 - st.t0) * f }); const A = poseOf(p), rc = S.zP + S.L * Math.cos(A.luff), yc = A.y - floorY(p) + S.pivY + S.L * Math.sin(A.luff);
    for (let a = 0; a < 6.28; a += 0.2) for (const w of [-1, 1]) for (const k of [0.6, 1]) {
      const r = rc + Math.cos(a) * S.R * k, y = yc + Math.sin(a) * S.R * k, o = w * S.bw / 2, v = Math.sin(A.yaw) * r + Math.cos(A.yaw) * o, z = A.z + Math.cos(A.yaw) * r - Math.sin(A.yaw) * o, d = Math.abs(v - S.beltV);
      if ((d < 0.35 && z > -S.zE - 0.7 && z < S.zT && y > 0.2 && y < 0.6) || (d < 0.6 && Math.abs(z - S.zT) < 0.55 && y > 0)) hit++;
    }
  }
  check(hit === 0, `${t}: Rad berührt Band und Turm nie (${hit})`);
}
// alter Spielstand: Maschine mitten in der dritten Schicht (ohne g), schon gegrabene Schichten in digs
const gen = makeGenerator(3);
for (const t of ['srad_a', 'srad_b']) {
  const g = new VoxelGrid(gen), s = newState(3); s.money = 1e6;
  const ground = (x, z) => { const r = g.raycast(x, 5, z, 0, -1, 0, 400, 0.2); return r ? r.y : 0; };
  const game = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', carve: (d) => carve(g, d), solidAt: (x, y, z) => g.solid(x, y, z), groundAt: ground, depthAt: () => 1, ceilingAbove: () => false }); game.powerUse = () => ({});
  s.items[t] = 1; const p = game.dispatch({ type: 'place', item: t, x: 0, y: 0, z: 0, yaw: 0 }).p; check(p.g === 1, `${t}: neu aufgestellt = neue Schichthöhe`);
  delete p.g; const h0 = sliceH(p); p.lay = 2; p.si = 40; p.q = planOf(p).steps[40].t0; p.on = true; p.paid = 1; p.kg = 5;
  for (let l = 0; l < 2; l++) { const d = { c: 1, t, ox: p.ox, oy: p.oy, oz: p.oz, yaw: p.yaw, lay: l, si: -1 }; carve(g, d); s.digs.push(d); }
  const old = planOf(p); check(old !== planOf(t) && Math.abs(floorY(p) - (p.oy - 2 * h0)) < 1e-9, `${t}: die angefangene Schicht läuft nach altem Plan`);
  let last = floorY(p), jump = 0, sw = null; const step = () => { game.sradTick(0.2); p.load = {}; const f = floorY(p); if (p.g && sw === null) sw = [f, pitDepth(p), p.lay]; jump = Math.max(jump, last - f); if (f > last + 1e-6) jump = 99; last = f; };
  for (let k = 0; k < 9000 && !sw; k++) step();
  const oy0 = p.oy - (p.up || 0); check(sw && sw[2] === 3 && Math.abs(sw[0] - (oy0 - 3 * h0)) < 0.01 && Math.abs(sw[1] - 3 * h0) < 0.01, `${t}: Umstellung zwischen zwei Schichten, die Sohle bleibt bei ${(3 * h0).toFixed(1)} m`);
  for (let k = 0; k < 9000 && p.lay < 4; k++) step();
  check(Math.abs(pitDepth(p) - (3 * h0 + SRAD[t].h)) < 0.01 && Math.abs(jump - SRAD[t].h) < 0.01, `${t}: danach geht es ${SRAD[t].h} m tiefer (${pitDepth(p).toFixed(1)} m)`);
  let hi = -1e9; for (let v = -5; v <= 5; v++) for (let z = -7; z <= 7; z++) if (inField(t, v, z) > 0.8) hi = Math.max(hi, ground(v, z)); check(hi < floorY(p) + 0.15, `${t}: die Sohle ist überall eben (${(hi - floorY(p)).toFixed(2)} m)`);
  const g2 = new VoxelGrid(gen); for (const d of JSON.parse(JSON.stringify(s.digs))) carve(g2, d); let diff = 0; for (let v = -9; v <= 9; v++) for (let z = -12; z <= 12; z++) for (let y = -14; y < 2; y++) diff = Math.max(diff, Math.abs(g2.sample(v, y, z) - g.sample(v, y, z)));
  check(diff < 1e-3, `${t}: neu geladen ergibt genau dieselbe Grube`);
  const f = floorY(p), dep = pitDepth(p); game.dispatch({ type: 'unplace', index: 0 }); s.items[t] = 1; const r = game.dispatch({ type: 'place', item: t, x: 0, y: 0, z: 0, yaw: 0 }); check(r.ok && Math.abs(floorY(r.p) - f) < 1e-6 && Math.abs(pitDepth(r.p) - dep) < 1e-6, `${t}: abbauen und neu aufstellen: gleiche Tiefe`);
}
done();
