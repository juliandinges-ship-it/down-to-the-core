// Geologist skill: press G → valuable ore in the rock around you glows through the walls for a few seconds.
import { MATERIALS } from '../data/catalog.js';
import { BULK } from '../game/logistics.js';

const PLAIN = new Set(['erde', 'lehm', 'sand', 'kies', 'schotter', 'grundgestein']);
export const SCAN = { ranges: [0, 4, 7, 10], show: 7, cooldown: 12, max: 140 };

export class OreScan {
  constructor(scene) {
    this.scene = scene; this.t = 0; this.cool = 0;
    const m = BABYLON.MeshBuilder.CreateSphere('oreScan', { diameter: 0.3, segments: 6 }, scene);
    const mat = new BABYLON.StandardMaterial('oreScanMat', scene);
    mat.disableLighting = true; mat.emissiveColor = new BABYLON.Color3(1, 1, 1);
    mat.alpha = 0.9; mat.depthFunction = BABYLON.Constants.ALWAYS; // visible through rock
    mat.disableDepthWrite = true;
    m.material = mat; m.isPickable = false; m.renderingGroupId = 1; m.setEnabled(false);
    m.thinInstanceRegisterAttribute('color', 4);
    this.mesh = m; this.mat = mat;
  }
  // collect valuable points around (x,y,z) – solid voxels only, the most valuable first, spaced out
  scan(isSolid, materialAt, x, y, z, R) {
    const step = R <= 4 ? 0.5 : R <= 7 ? 0.75 : 1.0, pts = [];
    for (let dx = -R; dx <= R; dx += step) for (let dy = -R; dy <= R; dy += step) for (let dz = -R; dz <= R; dz += step) {
      if (dx * dx + dy * dy + dz * dz > R * R) continue;
      const px = x + dx, py = y + dy, pz = z + dz;
      if (!isSolid(px, py, pz)) continue;
      const mt = materialAt(px, py, pz), M = MATERIALS[mt];
      if (!M || BULK.has(mt) || PLAIN.has(mt) || M.price <= 0) continue;
      pts.push([px, py, pz, mt, M.price]);
    }
    pts.sort((a, b) => b[4] - a[4]);
    const keep = [];
    for (const p of pts) {
      if (keep.length >= SCAN.max) break;
      if (keep.some((q) => (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2 < 0.8)) continue;
      keep.push(p);
    }
    const mats = new Float32Array(keep.length * 16), cols = new Float32Array(keep.length * 4);
    keep.forEach((p, i) => {
      BABYLON.Matrix.Translation(p[0], p[1], p[2]).copyToArray(mats, i * 16);
      const c = BABYLON.Color3.FromHexString(MATERIALS[p[3]].color || '#ffffff');
      cols.set([Math.min(1, c.r * 1.6 + 0.15), Math.min(1, c.g * 1.6 + 0.15), Math.min(1, c.b * 1.6 + 0.15), 1], i * 4);
    });
    this.mesh.thinInstanceSetBuffer('matrix', mats, 16, true);
    this.mesh.thinInstanceSetBuffer('color', cols, 4, true);
    this.mesh.setEnabled(keep.length > 0);
    this.t = SCAN.show; this.cool = SCAN.cooldown;
    return keep.length;
  }
  tick(dt) {
    this.cool = Math.max(0, this.cool - dt);
    if (this.t <= 0) return;
    this.t -= dt;
    // gentle pulse, fade out at the end
    this.mat.alpha = Math.max(0, Math.min(1, this.t / 1.5)) * (0.7 + 0.25 * Math.sin(this.t * 6));
    if (this.t <= 0) this.mesh.setEnabled(false);
  }
}
