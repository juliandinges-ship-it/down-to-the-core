// 0.5.295: Elektrowerkzeuge als richtige Maschinen: beide Hände an Griffen, Spitze zeigt zum Ziel, bewegte Teile
import { check, done } from './_helpers.mjs';
const { LEFT, AIM, isPower, drawPower } = await import('../../src/render/elektro.js');
const { vmPose, toolKind, secondGrip, toolOfs } = await import('../../src/player/viewmodel.js');
const base = { phase: 0, walk: 0, sprint: false, time: 0.3, climbing: false };
const pts = (f) => Object.values(f).flatMap((g) => { const o = []; for (let i = 0; i < g.p.length; i += 3) o.push([g.p[i], g.p[i + 1], g.p[i + 2]]); return o; });
for (const id of Object.keys(LEFT)) {
  const { body, bit, o } = drawPower(id), P = pts(body), Q = pts(bit), tri = [body, bit].reduce((a, f) => a + Object.values(f).reduce((s, g) => s + g.i.length / 3, 0), 0);
  check(isPower(id) && [...P, ...Q].flat().every(Number.isFinite) && tri < 9000, `${id}: Modell vollständig, ${Math.round(tri)} Dreiecke`);
  const near = (h) => P.some((q) => Math.hypot(q[0] - h[0], q[1] - h[1], q[2] - h[2]) < 0.05); check(near([0, 0, 0]) && near(LEFT[id]) && secondGrip(id) === LEFT[id] && !toolOfs(id), `${id}: für jede Hand ist ein Griff da`);
  const tip = Q.reduce((a, q) => (q[1] < a[1] ? q : a)); check(tip[1] < Math.min(...P.map((q) => q[1])) && (o.spin || o.hit), `${id}: die Spitze ragt vorn heraus und bewegt sich`);
  // Spitze im Bild: unter dem Fadenkreuz, nicht verdeckend
  const p = vmPose({ ...base, kind: toolKind(id), dig: -1, run: 0, aim: AIM[id] }), L = -tip[1], y = -Math.cos(p.rx) * L, z = -Math.sin(p.rx) * L, x2 = z * Math.sin(p.ry), z2 = z * Math.cos(p.ry), sx = (p.R.x + x2) / (p.R.z + z2), sy = (p.R.y + y) / (p.R.z + z2);
  check(Math.abs(sx) < 0.16 && sy < 0.02 && sy > -0.25, `${id}: Spitze knapp unter dem Fadenkreuz (${sx.toFixed(2)} / ${sy.toFixed(2)})`);
}
const rest = vmPose({ ...base, kind: 'hammer', dig: -1, run: 0 }), on = vmPose({ ...base, kind: 'hammer', dig: 0.5, run: 1 }), off = vmPose({ ...base, kind: 'hammer', dig: 0.5, run: 0 });
check(on.R.z > rest.R.z + 0.04 && Math.abs(off.R.z - rest.R.z) < 1e-9, 'beim Arbeiten nach vorn gelehnt, ohne Lauf in Ruhe');
// Sauger: das lose Gestein fliegt vom Haufen in die Düse
const { suckAt } = await import('../../src/render/haufenform.js'), { MOUTH } = await import('../../src/render/elektro.js');
const f = { a: [0, 0, 2], b: [0.3, 1, 0.5], dur: 0.3, s: 0.03, spin: 1, w: 0.07 }, A = suckAt({ ...f, t: 0 }), E = suckAt({ ...f, t: 0.3 }), d = (q, v) => Math.hypot(q.x - v[0], q.y - v[1], q.z - v[2]);
check(d(A, f.a) < 1e-9 && d(E, f.b) < 1e-9 && E.sx < A.sx, 'Brocken startet am Haufen und endet genau in der Düse');
let last = 9, falls = true; for (let i = 0; i <= 20; i++) { const q = d(suckAt({ ...f, w: 0, t: i * 0.015 }), f.b); if (q > last + 1e-9) falls = false; last = q; } check(falls, 'und kommt ihr dabei immer näher');
check(['sauger', 'sauger_industrie'].every((id) => Math.abs(Math.min(...pts(drawPower(id).bit).map((q) => q[1])) - MOUTH[id]) < 0.005), 'die Öffnung liegt vorn an der Düse');
done();
