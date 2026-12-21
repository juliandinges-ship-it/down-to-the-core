// The running belt (0.5.222): fine cross ribs on the rubber that travel with the material. Only looks.
// All ribs of all belts are thin instances of one mesh per belt width, so the whole line costs one or two draw calls.
import { arcOf, beltSize } from './belt.js';
import { pbr } from './materials.js';

export const RIB = { spacing: 0.4, length: 0.035, near: 30 };

// where the middle of the belt is, s metres along a piece (frame of its tilted part, like the lumps): origin and axes
export function beltPath(L, J = {}) {
  const ca = J.len ? J.len / L : 1, sa = (J.h || 0) / L, A0 = J.len && arcOf(J, 0, J.len, J.h || 0), A1 = J.len && arcOf(J, 1, J.len, J.h || 0);
  const za = -L / 2 + (J.cIn || 0) / ca, zb = L / 2 - (J.cOut || 0) / ca, s0 = za - (A0 ? A0.len : 0), W = zb + (A1 ? A1.len : 0) - s0;
  const tilt = (v) => [v[0], v[1] * ca - v[2] * sa, v[2] * ca + v[1] * sa];
  return { s0, W, at(u) {
    const s = s0 + u, A = s < za ? A0 : s > zb ? A1 : null;
    if (!A) return { o: [0, 0, s], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
    const F = A.at(Math.max(0, Math.min(1, A === A0 ? (s - s0) / A.len : (s - zb) / A.len))), o = F([0, 0, 0]);
    return { o: tilt([o[0], o[1] - 0.5, o[2]]), x: tilt(F([1, 0, 0], 0)), y: tilt(F([0, 1, 0], 0)), z: tilt(F([0, 0, 1], 0)) };
  } };
}

// writes the ribs of one piece into buf (from index n on), world = 16 numbers of the piece; returns the new count
export function ribs(path, phase, world, buf, n) {
  const count = Math.max(1, Math.round(path.W / RIB.spacing)), step = path.W / count, w = world;
  for (let k = 0; k < count && (n + 1) * 16 <= buf.length; k++, n++) {
    const f = path.at((k + (phase % 1)) * step), rows = [[...f.x, 0], [...f.y, 0], [...f.z, 0], [...f.o, 1]];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const r = rows[i]; buf[n * 16 + i * 4 + j] = r[0] * w[j] + r[1] * w[4 + j] + r[2] * w[8 + j] + r[3] * w[12 + j]; }
  }
  return n;
}

export class BeltRibs {
  constructor(scene, max = 2400) { this.scene = scene; this.max = max; this.sets = {}; }
  set(heavy) {
    const key = heavy ? 'heavy' : 'normal';
    if (this.sets[key]) return this.sets[key];
    // the rib follows the trough: flat in the middle, up the two sides
    const S = beltSize(heavy), xs = [-S.W / 2 + 0.015, -S.f / 2, S.f / 2, S.W / 2 - 0.015], half = (S.W - S.f) / 2, pos = [], ind = [], nor = [];
    for (const z of [-RIB.length / 2, RIB.length / 2]) for (const x of xs) pos.push(x, Math.max(0, (Math.abs(x) - S.f / 2) / half) * S.rise + 0.005, z);
    for (let i = 0; i < 3; i++) ind.push(i, i + 4, i + 1, i + 1, i + 4, i + 5);
    for (let i = 0; i < 8; i++) nor.push(0, 1, 0);
    const mesh = new BABYLON.Mesh('beltRibs_' + key, this.scene), vd = new BABYLON.VertexData(); vd.positions = pos; vd.indices = ind; vd.normals = nor; vd.applyToMesh(mesh);
    const mat = pbr('beltRib', { color: '#55555a', roughness: 0.85 }); mat.backFaceCulling = false;
    mesh.material = mat; mesh.isPickable = false; mesh.alwaysSelectAsActiveMesh = true;
    const buf = new Float32Array(this.max * 16);
    mesh.thinInstanceSetBuffer('matrix', buf, 16, false); mesh.thinInstanceCount = 0; mesh.isVisible = false;
    return (this.sets[key] = { mesh, buf, n: 0 });
  }
  begin() { for (const k in this.sets) this.sets[k].n = 0; }
  add(heavy, path, phase, world) { const s = this.set(heavy); s.n = ribs(path, phase, world, s.buf, s.n); }
  end() { for (const k in this.sets) { const s = this.sets[k]; s.mesh.isVisible = s.n > 0; s.mesh.thinInstanceCount = s.n; if (s.n) s.mesh.thinInstanceBufferUpdated('matrix'); } }
}
