// 0.5.255: the fixed landscape around the diggable block, coarser with distance. Pure logic (no Babylon).
// The old landscape had one vertex every 5 m over 2,400 × 2,400 m: 460,000 triangles, most of them a few pixels wide or lost in the haze.
// Now square tiles of 16 × 16 cells use every 1st, 2nd, 4th, 8th or 16th vertex – the coarsest one whose error stays below about a pixel as seen from
// anywhere the player can walk (in the haze a little more is allowed). Around the block nothing changes.
export const FERNE = { size: 2400, cell: 5, tile: 16, reach: 160, tol: 0.0012, haze: 0.0024, minSee: 0.04 };

export function farMesh(height, region, o = {}) {
  const F = { ...FERNE, ...o }, N = F.size / F.cell, T = F.tile, W = N + 1, M = N / T, h0 = -F.size / 2, H = new Float32Array(W * W);
  const px = (i) => h0 + i * F.cell;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[j * W + i] = height(px(i), px(j));
  const x0 = region.x0, x1 = x0 + region.size, z0 = region.z0, z1 = z0 + region.size;
  // ---- level of every tile ----
  const lv = new Uint8Array(M * M).fill(1);
  const err = (ti, tj, L) => { let e = 0; for (let j = 0; j <= T; j++) for (let i = 0; i <= T; i++) { const a = Math.min(T - L, Math.floor(i / L) * L), b = Math.min(T - L, Math.floor(j / L) * L), u = (i - a) / L, v = (j - b) / L, at = (p, q) => H[(tj * T + q) * W + ti * T + p];
    // (the two triangles of a cell, split like the ones below)
    const w = u + v <= 1 ? at(a, b) * (1 - u - v) + at(a + L, b) * u + at(a, b + L) * v : at(a + L, b + L) * (u + v - 1) + at(a, b + L) * (1 - u) + at(a + L, b) * (1 - v);
    e = Math.max(e, Math.abs(w - at(i, j))); } return e; };
  for (let tj = 0; tj < M; tj++) for (let ti = 0; ti < M; ti++) {
    const X = px(ti * T), Z = px(tj * T), S = T * F.cell, dx = Math.max(0, X, -X - S), dz = Math.max(0, Z, -Z - S), d = Math.max(0, Math.hypot(dx, dz) - F.reach);
    if (d <= 0 || (X < x1 && X + S > x0 && Z < z1 && Z + S > z0)) continue;
    const tol = F.tol * d / Math.max(F.minSee, Math.exp(-((F.haze * d) ** 2)));
    for (let L = 2; L <= T; L *= 2) { if (err(ti, tj, L) > tol) break; lv[tj * M + ti] = L; }
  }
  const level = (ti, tj) => (ti < 0 || tj < 0 || ti >= M || tj >= M ? 1 : lv[tj * M + ti]);
  // ---- triangles, in four quarters (what is behind you is not drawn) ----
  const parts = [0, 1, 2, 3].map(() => ({ pos: [], idx: [], map: new Map() }));
  const hx = (i) => px(i) > x0 + 0.01 && px(i) < x1 - 0.01, hz = (j) => px(j) > z0 + 0.01 && px(j) < z1 - 0.01;
  for (let tj = 0; tj < M; tj++) for (let ti = 0; ti < M; ti++) {
    const L = level(ti, tj), P = parts[(tj >= M / 2 ? 2 : 0) + (ti >= M / 2 ? 1 : 0)], I = ti * T, J = tj * T;
    // next to a coarser tile the edge uses that tile's points: both sides share exactly the same line, no gaps
    const eL = Math.max(L, level(ti - 1, tj)), eR = Math.max(L, level(ti + 1, tj)), eB = Math.max(L, level(ti, tj - 1)), eT = Math.max(L, level(ti, tj + 1));
    const snap = (v, q) => Math.round(v / q - 1e-6) * q;
    const vtx = (a, b) => {
      if (a === 0) b = snap(b, eL); else if (a === T) b = snap(b, eR);
      if (b === 0) a = snap(a, eB); else if (b === T) a = snap(a, eT);
      const i = I + a, j = J + b, key = j * W + i; let k = P.map.get(key); if (k === undefined) { k = P.pos.length / 3; P.map.set(key, k); P.pos.push(px(i), H[key], px(j)); } return k; };
    for (let b = 0; b < T; b += L) for (let a = 0; a < T; a += L) {
      if (L === 1 && (hx(I + a) || hx(I + a + 1)) && (hz(J + b) || hz(J + b + 1))) continue; // the diggable block itself
      const A = vtx(a, b), B = vtx(a + L, b), C = vtx(a, b + L), D = vtx(a + L, b + L);
      if (B !== D && D !== C && B !== C) P.idx.push(B, D, C); if (A !== B && B !== C && A !== C) P.idx.push(B, C, A);
    }
  }
  const at = (x, z) => { const i = (x - h0) / F.cell, j = (z - h0) / F.cell, a = Math.round(i), b = Math.round(j); return Math.abs(i - a) < 1e-4 && Math.abs(j - b) < 1e-4 && a >= 0 && b >= 0 && a <= N && b <= N ? H[b * W + a] : height(x, z); };
  // slope from the full 5 m grid, so the light on the hills keeps its detail
  const normal = (x, z) => { const c = F.cell, nx = at(x - c, z) - at(x + c, z), nz = at(x, z - c) - at(x, z + c), l = Math.hypot(nx, 2 * c, nz); return [nx / l, 2 * c / l, nz / l]; };
  return { parts: parts.map((p) => ({ pos: new Float32Array(p.pos), idx: p.idx })), levels: lv, normal, triangles: parts.reduce((n, p) => n + p.idx.length / 3, 0) };
}
