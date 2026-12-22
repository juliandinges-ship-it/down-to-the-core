// Where the power cables run (pure logic). Overhead between poles, on the ground to devices and machines,
// along the floor underground. Which parts connect is decided in netz.js (same rules as the power grid).
import { linkOk, feeds, rimFeeds, NETZ } from './netz.js';
export const KABEL = { poleH: 4.25, wire: 0.34, level: 0.4 };
const d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

// nodes / machines: {t, x, y, z, on}. env: surface(x,z) = original terrain height, ground(x,z,yRef) = floor or null.
// fields: excavator fields nothing may cross: {toL(x,z) -> [v,l], toW(v,l) -> [x,z], v, l (half sizes)}
export function crosses(f, a, b, m = 0.6) {
  const A = f.toL(a.x, a.z), B = f.toL(b.x, b.z), h = [f.v + m, f.l + m];
  let t0 = 0, t1 = 1;
  for (let k = 0; k < 2; k++) {
    const d = B[k] - A[k];
    if (Math.abs(d) < 1e-9) { if (Math.abs(A[k]) >= h[k]) return false; continue; }
    const u = (-h[k] - A[k]) / d, w = (h[k] - A[k]) / d; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w));
  }
  return t1 - t0 > 1e-6;
}
// shortest way from a to b around the fields (over their corners); straight if there is none
export function route(a, b, all) {
  const inside = (f, p) => { const q = f.toL(p.x, p.z); return Math.abs(q[0]) < f.v + 0.6 && Math.abs(q[1]) < f.l + 0.6; };
  const fields = all.filter((f) => !inside(f, a) && !inside(f, b)); // (a cable to a turbine may of course reach it)
  if (!fields.some((f) => crosses(f, a, b))) return [a, b];
  const pts = [a, b];
  for (const f of fields) for (const [i, k] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const [x, z] = f.toW(i * (f.v + 1.3), k * (f.l + 1.3)); pts.push({ x, y: a.y, z }); }
  const D = pts.map(() => 1e9), from = [], done = new Set(); D[0] = 0;
  for (;;) {
    let u = -1; for (let i = 0; i < pts.length; i++) if (!done.has(i) && D[i] < 1e9 && (u < 0 || D[i] < D[u])) u = i;
    if (u < 0 || u === 1) break; done.add(u);
    for (let i = 0; i < pts.length; i++) { if (done.has(i)) continue; const d = D[u] + Math.hypot(pts[i].x - pts[u].x, pts[i].z - pts[u].z); if (d < D[i] && !fields.some((f) => crosses(f, pts[u], pts[i]))) { D[i] = d; from[i] = u; } }
  }
  if (from[1] === undefined) return [a, b];
  const out = [b]; for (let i = from[1]; i !== 0; i = from[i]) out.unshift(pts[i]); out.unshift(a); return out;
}

export function planCables(nodes, machines, env, fields = []) {
  const spans = [], runs = [], poles = [], air = [];
  const under = (p) => p.y < env.surface(p.x, p.z) - NETZ.under;
  const isPole = (p) => p.t === 'strommast' || p.t === 'mast', isGround = (p) => p.t === 'verteiler';
  const top = (p) => ({ x: p.x, y: p.y + (p.H || KABEL.poleH), z: p.z });
  const run = (a, b, on, thick) => {
    if (Math.hypot(b.x - a.x, b.z - a.z) < 0.3 && Math.abs(b.y - a.y) < 1) return; // junction on its own pole
    const way = route(a, b, fields), pts = [];
    let y = a.y;
    for (let w = 1; w < way.length; w++) {
      const p = way[w - 1], q = way[w], L = Math.hypot(q.x - p.x, q.z - p.z), n = Math.max(1, Math.ceil(L / 0.5));
      for (let i = w === 1 ? 0 : 1; i <= n; i++) {
        const t = i / n, wob = way.length > 2 ? 0 : Math.sin(t * Math.PI) * Math.sin(t * L * 1.3) * 0.12, x = p.x + (q.x - p.x) * t - (q.z - p.z) / (L || 1) * wob, z = p.z + (q.z - p.z) * t + (q.x - p.x) / (L || 1) * wob;
        const g = env.ground(x, z, y); if (g != null) y = g;
        pts.push({ x, y: y + (thick ? 0.06 : 0.035), z });
      }
    }
    runs.push({ pts, on, thick: !!thick, from: a, to: b });
  };
  const lines = [];
  const overhead = (a, b, on) => {
    const way = route(a, b, fields);
    let start = a;
    for (let w = 1; w < way.length - 1; w++) { // a bend around a turbine or an excavator field
      const y = env.ground(way[w].x, way[w].z, a.y), m = { t: 'mast', x: way[w].x, y: y ?? a.y, z: way[w].z }; poles.push(m); lines.push({ a: start, b: m, on }); start = m;
    }
    lines.push({ a: start, b, on });
  };
  // shortest tree per grid (every part hangs on one line), poles and junctions preferred
  const left = new Set(nodes);
  while (left.size) {
    const first = left.values().next().value, tree = [first]; left.delete(first);
    for (;;) {
      let best = null, bc = 1e9;
      for (const a of tree) for (const b of left) { if (!linkOk(a, b, under)) continue; const c = d3(a, b) * (isPole(a) || isPole(b) || isGround(a) || isGround(b) ? 1 : 1.5); if (c < bc) { bc = c; best = [a, b]; } }
      if (!best) break;
      const [a, b] = best, on = !!(a.on && b.on); tree.push(b); left.delete(b);
      if (a.shaft && a.shaft === b.shaft) continue; // runs down the shaft, not over the ground
      if (isPole(a) && isPole(b) && !under(a) && !under(b)) overhead(a, b, on);
      else run(a, b, on);
    }
  }
  // machines: a thick cable from the nearest part that can feed them
  for (const [k, m] of machines.entries()) {
    const ok = m.air ? rimFeeds : feeds;
    let best = null, bd = 1e9;
    for (const n of nodes) { const d = d3(n, m); if (d < bd && ok(n, m, under)) { bd = d; best = n; } }
    if (!best) continue;
    if (m.air) { // excavator: a tall mast at the field edge, from there the cable hangs through the air to the machine
      const y = env.ground(m.air.x, m.air.z, m.y) ?? m.y, mast = { t: 'mast', x: m.air.x, y, z: m.air.z, H: m.air.H, h: m.air.H };
      poles.push(mast);
      if (isPole(best) && !under(best)) overhead(best, mast, !!best.on); else run(best, mast, !!best.on, true);
      air.push({ i: k, at: top(mast), on: !!best.on });
    } else run(best, m, !!best.on, true);
  }
  // crossarms: every pole turns one towards its line; lines from another direction get a second one below
  const arms = new Map(), key = (m) => m.x + ',' + m.z;
  const levelFor = (m, a) => {
    let L = arms.get(key(m)); if (!L) { L = []; arms.set(key(m), L); }
    let l = L.find((q) => Math.abs(Math.atan2(Math.sin(2 * (a - q.a)), Math.cos(2 * (a - q.a)))) / 2 < 0.45);
    if (!l) { l = { a, m, k: L.length }; L.push(l); }
    return l;
  };
  for (const s of lines) { const a = Math.atan2(s.b.z - s.a.z, s.b.x - s.a.x); s.A = levelFor(s.a, a); s.B = levelFor(s.b, a); s.dir = a; }
  for (const s of lines) {
    const end = (l, side) => { const ux = -Math.sin(l.a), uz = Math.cos(l.a), g = Math.sign(ux * -Math.sin(s.dir) + uz * Math.cos(s.dir)) || 1, t = top(l.m); return { x: t.x + ux * KABEL.wire * side * g, y: t.y - l.k * KABEL.level, z: t.z + uz * KABEL.wire * side * g }; };
    for (const side of [-1, 1]) spans.push({ a: end(s.A, side), b: end(s.B, side), on: s.on });
  }
  for (const m of [...nodes.filter((n) => n.t === 'strommast'), ...poles]) if (!arms.has(key(m))) arms.set(key(m), [{ a: Math.PI / 2, m, k: 0 }]);
  const list = [...arms.values()].flat().map((l) => { const t = top(l.m); return { x: t.x, y: t.y - l.k * KABEL.level, z: t.z, ux: -Math.sin(l.a), uz: Math.cos(l.a) }; });
  return { spans, runs, poles, air, arms: list };
}

// is a ground cable or an automatic pole in the way of a dig at x,y,z with radius R?
export function cableAt(runs, poles, x, y, z, R) {
  for (const p of poles || []) if (Math.hypot(p.x - x, p.z - z) < R + 0.15 && Math.abs(p.y - y) < R + 0.3) return true;
  for (const r of runs || []) for (let i = 1; i < r.pts.length; i++) {
    const a = r.pts[i - 1], b = r.pts[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    if (Math.hypot(x - a.x - dx * t, z - a.z - dz * t) < R + 0.08 && Math.abs(y - a.y - (b.y - a.y) * t) < R + 0.25) return true;
  }
  return false;
}
