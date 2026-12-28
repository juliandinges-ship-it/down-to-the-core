// 0.5.237: SR 100 mit Antrieb Stufe 1 (ca. 50 m/h) und 2 (ca. 100 m/h, zwei Ausgänge)
import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Game, newState } from '../../src/game/game.js';
import { Logistics, ports } from '../../src/game/logistics.js';
import { SRAD, planOf, sradSpec, poseOf, floorY, pitDepth, carve, inField, sradOut } from '../../src/game/srad.js';
const S = SRAD.srad_b, depth = (o) => sradSpec(o).h / planOf(o).T * 3600;
check(Math.abs(depth({ t: 'srad_b', g: 2 }) - 50) < 3 && Math.abs(depth({ t: 'srad_b', g: 3 }) - 100) < 4, `Tiefe pro Stunde: ${depth({ t: 'srad_b', g: 2 }).toFixed(0)} m und ${depth({ t: 'srad_b', g: 3 }).toFixed(0)} m`);
for (const [g, r] of [[2, 120], [3, 240]]) { const P = planOf({ t: 'srad_b', g }); check(Math.abs(P.kg / P.T - r) < 1, `Stufe ${g - 1}: im Schnitt ${r} kg/s`);
  let hit = 0, jump = 0, last = null; const p = { t: 'srad_b', g, ox: 0, oy: 0, oz: 0, yaw: 0 };
  for (let lay = 0; lay < 2; lay++) for (let i = 0; i < P.steps.length; i++) for (let f = 0; f < 1; f += 0.1) { const st = P.steps[i]; Object.assign(p, { lay, si: i, q: st.t0 + (st.t1 - st.t0) * f }); const A = poseOf(p), rc = S.zP + S.L * Math.cos(A.luff), yc = A.y - floorY(p) + S.pivY + S.L * Math.sin(A.luff);
    if (last) jump = Math.max(jump, Math.hypot(A.z - last.z, A.y - last.y) + Math.abs(A.yaw - last.yaw) * 2); last = A;
    for (let a = 0; a < 6.28; a += 0.2) for (const w of [-1, 1]) for (const k of [0.6, 1]) { const rr = rc + Math.cos(a) * S.R * k, y = yc + Math.sin(a) * S.R * k, o = w * S.bw / 2, v = Math.sin(A.yaw) * rr + Math.cos(A.yaw) * o, z = A.z + Math.cos(A.yaw) * rr - Math.sin(A.yaw) * o, d = Math.abs(v - S.beltV); if ((d < 0.35 && z > -S.zE - 0.7 && z < S.zT && y > 0.2 && y < 0.6) || (d < 0.6 && Math.abs(z - S.zT) < 0.55 && y > 0)) hit++; } }
  check(hit === 0 && jump < 1, `Stufe ${g - 1}: Rad bleibt frei von Band und Turm, keine Sprünge (${hit}, ${jump.toFixed(2)})`); }
const gen = makeGenerator(3), g = new VoxelGrid(gen), s = newState(3); s.money = 1e7; s.gear.push('grund1', 'grund2', 'grund3', 'band2', 'band3', 'band4');
const ground = (x, z) => { const r = g.raycast(x, 5, z, 0, -1, 0, 400, 0.2); return r ? r.y : 0; };
const game = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', carve: (d) => carve(g, d), solidAt: (x, y, z) => g.solid(x, y, z), groundAt: ground, depthAt: () => 1, ceilingAbove: () => false }); game.powerUse = () => ({}); const L = new Logistics(game, () => []); L.motors.on = () => true;
s.items.srad_b = 1; const p = game.dispatch({ type: 'place', item: 'srad_b', x: 0, y: 0, z: 0, yaw: 0 }).p; p.on = true;
const belt = (u) => { const b = { t: 'band', x: u.x - 1, y: u.y, z: u.z, yaw: -Math.PI / 2, h: 0, len: 2, load: {} }; s.placed.push(b); return b; };
const run = (sec, bs) => { let kg = 0; for (let t = 0; t < sec; t += 0.05) { game.sradTick(0.05); L.tick(0.05); for (const b of bs) for (const m in b.load) { kg += b.load[m]; delete b.load[m]; } } return kg / sec; };
check(!ports(p).R, 'ohne Upgrade: ein Ausgang'); const b1 = belt(sradOut(p)); run(20, [b1]); const f0 = floorY(p);
check(!game.dispatch({ type: 'buyGear', id: 'srx2' }).ok, 'Stufe 2 erst nach Stufe 1'); check(game.dispatch({ type: 'buyGear', id: 'srx1' }).ok && game.dispatch({ type: 'buyGear', id: 'srx2' }).ok, 'beide Stufen gekauft');
const q0 = p.q; run(10, [b1]); check(p.bo === 3 && p.g === 1 && p.q - q0 > 12 && !!ports(p).R, `wirkt sofort, auch mitten in der Schicht (${((p.q - q0) / 10).toFixed(1)}-faches Tempo), zweiter Ausgang da`);
const R = ports(p).R, O = ports(p).out; check(Math.hypot(R.x - O.x, R.z - O.z) > 1.2 && inField('srad_b', R.x - p.ox, R.z - p.oz) < -1, 'zweiter Ausgang liegt daneben am Grubenrand');
const b2 = belt(R); const got = run(60, [b1, b2]); check(p.sides[1] && got > 200, `mit zwei Bändern ${got.toFixed(0)} kg/s`);
for (let k = 0; k < 6000 && p.g !== 3; k++) { game.sradTick(0.1); p.load = {}; }
check(p.g === 3 && !p.bo && Math.abs(floorY(p) - (f0 - 2.8)) < 0.01 && Math.abs(pitDepth(p) - 2.8) < 0.01, 'nächste Schicht mit neuen Maßen, die Sohle bleibt');
let t = 0; for (; t < 400 && p.lay < 2; t += 0.1) { game.sradTick(0.1); p.load = {}; } check(Math.abs(t - planOf(p).T) < 3 && Math.abs(pitDepth(p) - 6.2) < 0.01, `eine 3,4-m-Schicht in ${t.toFixed(0)} s`);
let hi = -1e9; for (let v = -8; v <= 8; v++) for (let z = -10; z <= 10; z++) if (inField('srad_b', v, z) > 0.8) hi = Math.max(hi, ground(v, z)); check(hi < floorY(p) + 0.15, `Sohle eben (${(hi - floorY(p)).toFixed(2)} m)`);
const g2 = new VoxelGrid(gen); for (const d of JSON.parse(JSON.stringify(s.digs))) carve(g2, d); let diff = 0; for (let v = -11; v <= 11; v++) for (let z = -14; z <= 14; z++) for (let y = -11; y < 2; y++) diff = Math.max(diff, Math.abs(g2.sample(v, y, z) - g.sample(v, y, z))); check(diff < 1e-3, 'neu geladen: dieselbe Grube');
// echte Bänder dahinter: je Band höchstens 120 kg/s
const far = (b) => { const u = ports(b).out, n = { t: 'band', x: u.x - 1, y: u.y, z: u.z, yaw: b.yaw, h: 0, len: 2, load: {} }; s.placed.push(n); return n; }; const e1 = far(b1), e2 = far(b2); run(20, [e1, e2]); const both = run(60, [e1, e2]); check(both > 215 && both < 260, `zwei echte Bänder: ${both.toFixed(0)} kg/s`);
s.placed.splice(s.placed.indexOf(b2), 1); run(30, [e1]); const q1 = p.lay * 1e4 + p.q, one = run(60, [e1]); check(one > 100 && one < 135 && p.state !== 'blocked', `nur ein Band: ${one.toFixed(0)} kg/s, der Bagger wartet zwischendurch`);
s.items.srad_a = 1; const a = game.dispatch({ type: 'place', item: 'srad_a', x: 40, y: 0, z: 0, yaw: 0 }); if (a.ok) { a.p.on = true; game.sradTick(0.1); check(a.p.g === 1 && !a.p.two, 'der SR 45 bleibt unverändert'); }
done();
