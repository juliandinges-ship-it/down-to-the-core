// 0.5.229: the diggable block's surface mesh ends a few centimetres inside its edge, the far landscape starts exactly
// at the edge – the sky showed through as a thin white line. A narrow strip lying just below the ground closes it.
export const SEAM = { out: 0.3, in: 0.45, sink: 0.03, step: 1 / 3, cell: 5 }; // cell: vertex spacing of the far landscape

// height of the landscape's own edge: straight between its vertices (every SEAM.cell metres), not along every bump
export function edgeHeight(height, x, z, alongX) {
  const t = alongX ? x : z, a = Math.floor(t / SEAM.cell + 1e-9) * SEAM.cell, k = (t - a) / SEAM.cell;
  const h = (v) => (alongX ? height(v, z) : height(x, v));
  return k < 1e-6 ? h(a) : h(a) * (1 - k) + h(a + SEAM.cell) * k;
}

// { pos, ind } of the strip around the square block; height(x, z) = undug ground. Triangles face up (same winding as `up`).
export function seamStrip(region, height, up = 1) {
  const { x0, z0, size } = region, x1 = x0 + size, z1 = z0 + size, pos = [], ind = [];
  const n = Math.round(size / SEAM.step);
  // the four sides: a = outer corner → b = outer corner, (nx, nz) points into the block
  for (const [ax, az, bx, bz, nx, nz] of [[x0, z0, x1, z0, 0, 1], [x1, z0, x1, z1, -1, 0], [x1, z1, x0, z1, 0, -1], [x0, z1, x0, z0, 1, 0]]) {
    const base = pos.length / 3, alongX = nz !== 0;
    for (let i = 0; i <= n; i++) {
      const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n, e = edgeHeight(height, x, z, alongX);
      // under the landscape → exactly on its edge → just below the diggable ground
      pos.push(x - nx * SEAM.out, e - 0.2, z - nz * SEAM.out, x, e, z, x + nx * SEAM.in, height(x + nx * SEAM.in, z + nz * SEAM.in) - SEAM.sink, z + nz * SEAM.in);
    }
    for (let i = 0; i < n; i++) for (const j of [0, 1]) {
      const a = base + i * 3 + j, b = a + 1, c = a + 3, d = a + 4;
      for (const [p, q, r] of [[a, b, c], [b, d, c]]) {
        const cy = (pos[q * 3 + 2] - pos[p * 3 + 2]) * (pos[r * 3] - pos[p * 3]) - (pos[q * 3] - pos[p * 3]) * (pos[r * 3 + 2] - pos[p * 3 + 2]);
        if (Math.sign(cy) === up) ind.push(p, q, r); else ind.push(p, r, q);
      }
    }
  }
  return { pos, ind };
}
