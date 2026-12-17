// Where the power cables run (pure logic). Overhead between poles, on the ground to devices and machines,
// along the floor underground. Purely visual: the 30 m power rule is unchanged.
export const KABEL = { short: 8, span: 16, poleH: 4.25, under: 1.5 };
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
export function route(a, b, fields) {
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

export function planCables(nodes, machines, env, range = 30, fields = []) {
  const spans = [], runs = [], poles = [], air = [], beside = new Map();
  const under = (p) => p.y < env.surface(p.x, p.z) - KABEL.under;
  const isPole = (p) => p.t === 'strommast', isGround = (p) => p.t === 'verteiler';
  const top = (p) => ({ x: p.x, y: p.y + (p.H || KABEL.poleH), z: p.z });
  const run = (a, b, on, thick) => {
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
  // a pole next to a device that is far from the next junction (one per device)
  const poleFor = (p, towards) => {
    if (isPole(p)) return p;
    let m = beside.get(p); if (m) return m;
    const L = Math.hypot(towards.x - p.x, towards.z - p.z) || 1, x = p.x + (towards.x - p.x) / L * 1.7, z = p.z + (towards.z - p.z) / L * 1.7, y = env.ground(x, z, p.y);
    if (y == null || Math.abs(y - p.y) > 1.2) return null;
    m = { t: 'mast', x, y, z }; beside.set(p, m); poles.push(m); return m;
  };
  const overhead = (a, b, on) => {
    const way = route(a, b, fields);
    let start = a;
    for (let w = 1; w < way.length - 1; w++) { const y = env.ground(way[w].x, way[w].z, a.y); const m = { t: 'mast', x: way[w].x, y: y ?? a.y, z: way[w].z }; poles.push(m); line(start, m, on); start = m; }
    line(start, b, on);
  };
  const line = (a, b, on) => {
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / KABEL.span));
    let prev = a;
    for (let i = 1; i < n; i++) {
      const t = i / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, ref = a.y + (b.y - a.y) * t, y = env.ground(x, z, ref);
      if (y == null || Math.abs(y - ref) > 1.5) continue; // a pit below: longer span instead of a pole in the hole
      const m = { t: 'mast', x, y, z }; poles.push(m); spans.push({ a: top(prev), b: top(m), on }); prev = m;
    }
    spans.push({ a: top(prev), b: top(b), on });
  };
  // shortest tree per grid (every part hangs on one line), junctions preferred
  const left = new Set(nodes);
  while (left.size) {
    const first = left.values().next().value, tree = [first]; left.delete(first);
    for (;;) {
      let best = null, bc = 1e9;
      for (const a of tree) for (const b of left) { const d = d3(a, b); if (d > range) continue; const c = d * (isPole(a) || isPole(b) || isGround(a) || isGround(b) ? 1 : 1.5); if (c < bc) { bc = c; best = [a, b]; } }
      if (!best) break;
      const [a, b] = best, on = !!(a.on && b.on); tree.push(b); left.delete(b);
      if (under(a) || under(b) || isGround(a) || isGround(b)) run(a, b, on); // ground junction: always on the ground
      else if (isPole(a) && isPole(b)) overhead(a, b, on);
      else if (d3(a, b) <= KABEL.short) run(a, b, on);
      else {
        const A = poleFor(a, b), B = poleFor(b, a);
        if (!A || !B) { run(a, b, on); continue; }
        if (A !== a) run(a, A, on);
        if (B !== b) run(b, B, on);
        overhead(A, B, on);
      }
    }
  }
  // machines: a thick trailing cable from the nearest part of the grid
  for (const [k, m] of machines.entries()) {
    if (m.air) { // excavator: a tall mast at the field edge, from there the cable hangs through the air to the machine
      const y = env.ground(m.air.x, m.air.z, m.y) ?? m.y, mast = { t: 'mast', x: m.air.x, y, z: m.air.z, H: m.air.H, h: m.air.H };
      let best = null, bd = range;
      for (const n of nodes) { const d = d3(n, m); if (d <= bd) { bd = d; best = n; } }
      if (!best) continue;
      poles.push(mast);
      if (isPole(best)) overhead(best, mast, !!best.on); else run(best, mast, !!best.on, true);
      air.push({ i: k, at: top(mast), on: !!best.on });
      continue;
    }
    let best = null, bd = range;
    for (const n of nodes) { const d = d3(n, m); if (d <= bd) { bd = d; best = n; } }
    if (best) run(best, m, !!best.on, true);
  }
  return { spans, runs, poles, air };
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
