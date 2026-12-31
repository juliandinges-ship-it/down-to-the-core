// 0.5.356: ein neues Band seitlich an ein vorhandenes gezogen: der Zusammenführer entsteht von selbst
import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { Logistics, ports, MERGE_DOCK } from '../../src/game/logistics.js';
import { planMerge } from '../../src/game/einbau.js';
const W = { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', groundAt: () => 0, solidAt: () => false, depthAt: () => 1, floorY: () => 0 };
const mk = () => { const s = newState(7); s.money = 10000; const g = new Game(s, W); g.powerUse = () => ({}); const L = new Logistics(g, () => []); L.motors.on = () => true; for (let i = 0; i < 3; i++) s.placed.push({ t: 'band', x: 0, y: 0, z: 4 * i + 2, yaw: 0, len: 4, h: 0, load: {} }); return { s, g, L }; };
const lead = (S, E) => { const x = E.x - S.x, z = E.z - S.z, y = E.y - S.y, len = Math.hypot(x, z); return { item: 'band', x: S.x + x / 2, y: S.y + y / 2, z: S.z + z / 2, yaw: Math.atan2(x, z), len, h: y }; };
const metres = (s) => s.placed.filter((p) => p.t === 'band').reduce((a, p) => a + (p.len || 2), 0);
for (const [name, S] of [['von links', { x: -6, y: 0, z: 6 }], ['von rechts', { x: 6, y: 0, z: 6 }], ['schräg von hinten', { x: -5, y: 0, z: 2 }]]) {
  const o = mk(), M = planMerge(o.s.placed, S, { b: o.s.placed[1], u: 2 }, MERGE_DOCK); if (!M || !M.end) { check(false, name + ': kein Plan'); continue; }
  const B = lead(S, M.end), e = o.s.money, r = o.g.dispatch({ type: 'placeMany', pieces: [B], merge: { belt: 1, u: 2 } }); const n = o.s.placed.filter((p) => p.t === 'zusammen').length;
  check(r.ok && r.merge && n === 1 && Math.abs(e - o.s.money - 150 - Math.round(B.len * 10) / 10 * 40 + 1.7 * 40) < 5, `${name}: Zusammenführer steht, bezahlt werden er und das neue Band`);
  const q = o.s.placed.find((p) => p.t === 'band' && Math.hypot(ports(p).in.x - S.x, ports(p).in.z - S.z) < 0.05); q.load = { lehm: 20 }; o.s.placed.find((p) => p.t === 'band' && p.z < 3 && p.x === 0).load = { erde: 20 }; for (let t = 0; t < 40; t += 0.1) o.L.tick(0.1);
  const end = o.s.heaps.filter((h) => h.z > 11), got = (m) => end.reduce((a, h) => a + (h.load[m] || 0), 0); check(Math.abs(got('lehm') - 20) < 0.1 && Math.abs(got('erde') - 20) < 0.1, `${name}: beide Bänder kommen am Ende an`);
}
{ const o = mk(); const M = planMerge(o.s.placed, { x: 0.5, y: 0, z: 14 }, { b: o.s.placed[1], u: 2 }, MERGE_DOCK); check(M && M.P.reason === 'inFront' && !M.end, 'von vorn, wo das Band herausläuft, geht es nicht'); }
{ const o = mk(); check(planMerge(o.s.placed, { x: 0, y: 0, z: 12 }, { b: o.s.placed[1], u: 2 }, MERGE_DOCK) === null, 'das eigene, gerade verlegte Band ist nicht gemeint'); o.s.placed[1].steil = 1; check(planMerge(o.s.placed, { x: -6, y: 0, z: 6 }, { b: o.s.placed[1], u: 2 }, MERGE_DOCK).P.reason === 'inSteep', 'nicht in ein Steilband'); }
{ const o = mk(); o.s.money = 200; const n = JSON.stringify(o.s.placed), r = o.g.dispatch({ type: 'placeMany', pieces: [lead({ x: -6, y: 0, z: 6 }, { x: -0.8, y: 0.3, z: 6 })], merge: { belt: 1, u: 2 } }); check(!r.ok && r.reason === 'money' && o.s.money === 200 && JSON.stringify(o.s.placed) === n, 'reicht das Geld nicht für beides, passiert nichts'); }
{ const o = mk(), e = o.s.money, bad = { ...lead({ x: -6, y: 0, z: 6 }, { x: -0.8, y: 0.3, z: 6 }) }; o.g.world.canBuild = (x) => Math.abs(x) < 1; const r = o.g.dispatch({ type: 'placeMany', pieces: [bad], merge: { belt: 1, u: 2 } }); check(!r.ok && Math.abs(metres(o.s) - 12) < 0.01 && Math.abs(o.s.money - e) < 0.02, 'lässt sich das neue Band nicht legen, ist alles wieder wie vorher'); }
done();
