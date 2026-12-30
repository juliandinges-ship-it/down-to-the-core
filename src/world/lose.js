// Nothing hangs in the air (0.5.335): when the ground around a boulder has been dug away it comes loose and falls down as a heap. Pure logic on
// the voxel field. A piece is loose when it touches nothing else, or when only a thin spike (up to 33 × 66 cm) still connects it to the rest.
export const LOOSE_PIECE = { max: 500, core: 4, kg: 60 }; // max: grid points of a piece (about 18 m³, more counts as part of the mountain); kg: per m³ in the heap, about what the pickaxe would bring
const N6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export function findLoose(g, x, y, z, R) {
  const vs = g.vs, W = g.nx + 1, H = g.ny + 1, key = (i, j, k) => (k * H + j) * W + i, at = (q) => { const i = q % W, r = (q - i) / W, j = r % H; return [i, j, (r - j) / H]; };
  const memo = new Map(), solid = (i, j, k) => { if (i < 0 || k < 0 || j <= g.coreJ || i > g.nx || k > g.nz) return true; if (j >= g.ny) return false; const q = key(i, j, k); let v = memo.get(q); if (v === undefined) { v = g.pv(i, j, k) > 0; memo.set(q, v); } return v; };
  const edge = (i, j, k) => i <= 0 || k <= 0 || j <= g.coreJ + 1 || i >= g.nx || k >= g.nz, core = (i, j, k) => { let n = 0; for (const [a, b, c] of N6) if (solid(i + a, j + b, k + c)) n++; return n >= LOOSE_PIECE.core; };
  const r = R + 0.7, lo = (v, o) => Math.ceil((v - r - o) / vs), hi = (v, o) => Math.floor((v + r - o) / vs), seeds = [];
  for (let k = lo(z, g.z0); k <= hi(z, g.z0); k++) for (let j = lo(y, g.y0); j <= hi(y, g.y0); j++) for (let i = lo(x, g.x0); i <= hi(x, g.x0); i++) if (!edge(i, j, k) && solid(i, j, k)) seeds.push([i, j, k]);
  const gone = new Set(), out = [];
  for (const thin of [false, true]) {          // first what touches nothing at all, then what hangs on a spike only
    const firm = new Set();
    for (const s of seeds) {
      const q0 = key(...s); if (gone.has(q0) || firm.has(q0) || (thin && !core(...s))) continue;
      const seen = new Set([q0]), todo = [s]; let held = false;
      while (todo.length && !held) {
        const [i, j, k] = todo.pop(); if (thin && !core(i, j, k)) continue;
        for (const [a, b, c] of N6) { const I = i + a, J = j + b, K = k + c; if (!solid(I, J, K)) continue; const q = key(I, J, K); if (seen.has(q) || gone.has(q)) continue;
          if (edge(I, J, K) || firm.has(q) && (!thin || core(I, J, K)) || seen.size >= LOOSE_PIECE.max) { held = true; break; } seen.add(q); todo.push([I, J, K]); }
      }
      if (held) { for (const q of seen) if (!thin || core(...at(q))) firm.add(q); continue; }
      for (const q of seen) gone.add(q); out.push([...seen].map(at));
    }
  }
  return out.map((pts) => piece(g, pts));
}
function piece(g, pts) {
  const P = { pts, x: 0, y: 0, z: 0, top: -1e9, low: 1e9, r: 0, m3: 0 };
  for (const [i, j, k] of pts) { const X = g.x0 + i * g.vs, Y = g.y0 + j * g.vs, Z = g.z0 + k * g.vs; P.x += X / pts.length; P.y += Y / pts.length; P.z += Z / pts.length; P.top = Math.max(P.top, Y); P.low = Math.min(P.low, Y); }
  for (const [i, , k] of pts) P.r = Math.max(P.r, Math.hypot(g.x0 + i * g.vs - P.x, g.z0 + k * g.vs - P.z));
  P.m3 = pts.length * g.vs ** 3; return P;
}
// what it is made of, in kg
export function looseLoad(g, P, materialAt) { const L = {}, kg = LOOSE_PIECE.kg * g.vs ** 3; for (const [i, j, k] of P.pts) { const m = materialAt(g.x0 + i * g.vs, g.y0 + j * g.vs, g.z0 + k * g.vs); L[m] = (L[m] || 0) + kg; } for (const m in L) L[m] = Math.round(L[m] * 1000) / 1000; return L; }
// takes the piece out of the ground; returns the changed box
export function takeLoose(g, P) {
  const b = { i0: 1e9, i1: -1, j0: 1e9, j1: -1, k0: 1e9, k1: -1 };
  for (const [i, j, k] of P.pts) { g.setPv(i, j, k, -g.vs); b.i0 = Math.min(b.i0, i); b.i1 = Math.max(b.i1, i); b.j0 = Math.min(b.j0, j); b.j1 = Math.max(b.j1, j); b.k0 = Math.min(b.k0, k); b.k1 = Math.max(b.k1, k); }
  return b;
}
