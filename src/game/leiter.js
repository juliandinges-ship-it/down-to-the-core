// 0.5.248: wooden ladders that always fit. One ladder may consist of several 3 m sections (p.n); its foot-to-wall distance
// stays the same, so a long one simply stands steeper. In a hole the builder looks for the best spot itself. Pure logic.
export const SECTION = { h: 3, off: 3 * Math.tan(0.18), max: 12 };
export const sectionsOf = (p) => Math.max(1, Math.min(SECTION.max, Math.round((p && p.n) || 1)));
// height, slope (metres forward per metre up) and tilt of a ladder
export const ladderDims = (p) => { const n = sectionsOf(p), H = n * SECTION.h, k = SECTION.off / H; return { n, H, k, lean: Math.atan(k) }; };
export const ladderLine = (p) => { const D = ladderDims(p); return { p, x: p.x, y: p.y, z: p.z, fx: Math.sin(p.yaw), fz: Math.cos(p.yaw), H: D.H, k: D.k, silo: false }; };

// the highest place to step off near the top: [x, y, z] or null. env: { ground(x, fromY, z) -> y | null, free(x, y, z) -> bool }
export function ladderLanding(L, env) {
  let best = null;
  for (const d of [0.4, 0.6, 0.8, 1.0, 1.25, 1.5]) for (const u of [1, 0.8, 0.6, 0.4]) {
    const h = L.H * u, x = L.x + L.fx * (h * L.k + d), z = L.z + L.fz * (h * L.k + d), gy = env.ground(x, L.y + L.H + 0.9, z);
    if (gy === null || gy < L.y + 0.8 || gy > L.y + L.H + 0.7 || (best && gy < best[1] + 0.4)) continue;
    if (env.free(x, gy + 0.03, z)) best = [x, gy + 0.02, z];
  }
  return best;
}
// where you stand at its foot: a spot in front of the rungs that is not inside the wall behind you, or null
export function ladderStand(L, env) {
  // body against the ground only: in a very narrow hole you may touch the ladder itself (you can always step out of it)
  const rock = (x, y, z) => { let n = 0; for (const h of [0.55, 1.1, 1.66]) { if (env.solid(x, y + h, z)) return 99; for (let a = 0; a < 8; a++) if (env.solid(x + Math.cos(a * Math.PI / 4) * 0.24, y + h, z + Math.sin(a * Math.PI / 4) * 0.24)) n++; } return n; };
  let least = 99, squeezed = null;
  for (const tight of env.solid ? [false, true] : [false]) for (const b of tight ? [0.3, 0.2, 0.1, 0, -0.1] : [0.45, 0.37, 0.55, 0.7]) for (const w of [0, 0.15, -0.15, 0.35, -0.35, 0.55, -0.55]) {
    const x = L.x - L.fx * b + L.fz * w, z = L.z - L.fz * b - L.fx * w, gy = env.ground(x, L.y + 0.8, z);
    if (gy === null || gy > L.y + 0.35 || gy < L.y - 1.5) continue;
    if (!tight) { if (env.free(x, gy + 0.03, z)) return { pos: [x, gy + 0.01, z], tight }; continue; }
    const n = rock(x, gy + 0.03, z); if (n < least) { least = n; squeezed = [x, gy + 0.01, z]; if (!n) break; }
  }
  return squeezed && { pos: squeezed, tight: true };
}
// does it already lead out of the hole?
export const reachesTop = (p, env) => { const l = ladderLanding(ladderLine(p), env); return !!l && l[1] > env.top(l[0], l[2]) - 0.8; };

// how far back from the aimed spot towards you a foot is tried, at most down to your own feet
const steps = (D) => [0, 0.3, 0.6, 0.9, 1.25, 1.6].filter((b) => b < D - 0.1).concat(D < 2 ? [D] : []);

// where a ladder should stand when you aim somewhere in a hole. env additionally: top(x, z) = surface before digging, solid(x, y, z)
// -> { x, y, z, yaw, n (sections needed), land } | null (not in a hole: it is placed exactly where you aim)
export function fitLadder(env, aim, yaw, px, py, pz) {
  const dx = px - aim.x, dz = pz - aim.z, D = Math.hypot(dx, dz), ux = D > 0.05 ? dx / D : 0, uz = D > 0.05 ? dz / D : 0;
  let best = null;
  for (const b of steps(D)) {
    const x = aim.x + ux * b, z = aim.z + uz * b;
    let from = Math.max(aim.y, py) + 0.8; if (env.solid(x, from, z)) from = aim.y + 0.25; if (env.solid(x, from, z)) continue;
    const y = env.ground(x, from, z); if (y === null || y < py - 3.4 || y > py + 0.7 || y > aim.y + 0.6) continue; // (not on a ledge above you)
    const deep = env.top(x, z) - y; if (deep < 0.9) continue;
    for (let i = 0; i < 12; i++) {
      const a = yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 6, turn = Math.ceil(i / 2) * Math.PI / 6, fx = Math.sin(a), fz = Math.cos(a);
      const rim = env.top(x + fx * 1.3, z + fz * 1.3) - y, n = Math.max(1, Math.min(SECTION.max, Math.ceil((rim - 0.5) / SECTION.h)));
      const near = Math.hypot(x - px, z - pz), c0 = b + 0.3 * turn + (near < 0.35 ? 0.5 : 0); if (best && c0 >= best.cost) continue;
      const L = ladderLine({ x, y, z, yaw: a, n }), land = ladderLanding(L, env); if (!land) continue;
      let hit = 0, all = 0, bury = 0; for (let h = 0.6; h < land[1] - y - 0.3; h += 0.45) { all++; const w = h * L.k; if (env.solid(x + fx * (w - 0.2), y + h, z + fz * (w - 0.2))) hit++; for (const u of [-0.24, 0.24]) if (env.solid(x + fx * w + fz * u, y + h, z + fz * w - fx * u)) bury += 0.5; }
      if (all && hit / all > 0.3) continue; // through solid rock (a tunnel): no
      const st = ladderStand(L, env), room = !st ? 1.5 : st.tight ? 0.5 : 0; // room to stand in front of it
      const left = Math.max(0, env.top(land[0], land[2]) - land[1]), cost = c0 + room + 1.5 * Math.max(0, y - py - 0.1) + (all ? (2 * hit + 1.6 * bury) / all : 0) + (left > 0.8 ? 1.5 + 0.3 * left : 0);
      if (!best || cost < best.cost) best = { cost, x, y, z, yaw: a, n: Math.max(1, Math.min(n, Math.ceil((land[1] - y - 0.6) / SECTION.h))), land };
    }
  }
  return best;
}
// uneven ground: the floor below the aimed spot, or a step back towards you
export function ladderFoot(env, aim, px, py, pz) {
  const dx = px - aim.x, dz = pz - aim.z, D = Math.hypot(dx, dz) || 1;
  for (const b of steps(D)) {
    const x = aim.x + dx / D * b, z = aim.z + dz / D * b, from = b ? Math.max(aim.y, py) + 0.8 : aim.y + 0.25; if (env.solid(x, from, z)) continue;
    const y = env.ground(x, from, z); if (y !== null && y < aim.y + 0.6 && y > py - 3.4 && y < py + 0.7) return { x, y, z };
  }
  return null;
}

// the ladder the crosshair points at, anywhere between its rails (index in placed or -1). R: { o, d, len }, wall: distance to the ground hit
export function ladderInView(placed, R, wall) {
  if (!R) return -1;
  const far = Math.min(R.len || 6, 6, wall === undefined || wall === null ? 99 : wall + 0.3); let best = -1, bt = far;
  placed.forEach((p, i) => {
    if (p.t !== 'leiter' || Math.hypot(p.x - R.o.x, p.z - R.o.z) > 7) return;
    const L = ladderLine(p);
    for (let t = 0.2; t < bt; t += 0.05) {
      const h = R.o.y + R.d.y * t - L.y; if (h < -0.1 || h > L.H + 0.1) continue;
      const dx = R.o.x + R.d.x * t - L.x, dz = R.o.z + R.d.z * t - L.z, w = dx * L.fz - dz * L.fx, l = dx * L.fx + dz * L.fz - h * L.k;
      if (Math.abs(w) < 0.34 && Math.abs(l) < 0.12) { bt = t; best = i; return; }
    }
  });
  return best;
}
