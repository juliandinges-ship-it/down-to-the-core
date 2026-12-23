// Standing containers (buckets, wheelbarrow) as real objects in the world.
import { buildBucket, setBucketFill, buildWheelbarrow, setBarrowFill } from '../render/models.js';
import { CONTAINERS, MATERIALS } from '../data/catalog.js';
import { M } from '../render/materials.js';

export function loadMat(load) {
  let dom = 'erde', best = 0;
  for (const k in load) if (load[k] > best) { best = load[k]; dom = k; }
  if (dom === 'lehm') return M().clayHeap;
  if (dom === 'erde') return M().dirtHeap;
  if (dom === 'feldstein') return M().gravelHeap;
  // other materials: rock-textured heap tinted with the material colour (cached per material)
  if (!heapCache[dom]) {
    const m = M().gravelHeap.clone('heap_' + dom);
    m.bumpTexture = M().gravelHeap.bumpTexture;   // 0.5.214: a cloned canvas texture never gets ready, the material stayed invisible
    m.albedoColor = BABYLON.Color3.FromHexString((MATERIALS[dom] && MATERIALS[dom].color) || '#8d8a84').toLinearSpace();
    heapCache[dom] = m;
  }
  return heapCache[dom];
}
const heapCache = {};

export class ContainerViews {
  constructor(scene, grid, game, colliders) {
    this.scene = scene; this.grid = grid; this.game = game; this.col = colliders;
    this.views = new Map(); // uid -> { root, model, collider }
  }
  groundY(x, y, z) {
    const from = (y ?? this.grid.heightAt(x, z)) + 1.2;
    // 0.5.272: over a deep shaft there is no ground within 6 m – look further down (before: the surface was taken, and what you put down in the cage was up there)
    const h = this.grid.raycast(x, from, z, 0, -1, 0, 6, 0.03) || this.grid.raycast(x, from - 5.9, z, 0, -1, 0, 3100, 0.2);
    let gy = h ? h.y : this.grid.heightAt(x, z);
    // lift platforms count as ground
    for (const f of this.floors || []) {
      if (f.y > from || f.y < gy) continue;
      const dx = x - f.x, dz = z - f.z, c = Math.cos(f.yaw), s = Math.sin(f.yaw);
      if (Math.abs(dx * c - dz * s) <= f.half && Math.abs(dx * s + dz * c) <= (f.halfZ || f.half)) gy = f.y;
    }
    return gy;
  }
  make(c) {
    const it = CONTAINERS.find((x) => x.id === c.id) || {};
    const barrow = !!it.barrow;
    const model = barrow ? buildWheelbarrow(this.scene, it.barrow) : buildBucket(this.scene, c.id === 'eimer_gross');
    const v = { model, barrow, collider: null };
    if (barrow) { const [hw, z0, z1] = model.dims.hit || [0.4, -0.7, 0.7]; v.collider = { obb: true, x: c.x, z: c.z, c: 1, s: 0, x0: -hw, x1: hw, z0, z1, minY: (c.y ?? 0) - 0.3, maxY: (c.y ?? 0) + 1.2, cont: true }; this.col.push(v.collider); } // measured footprint, turns with the barrow
    return v;
  }
  drop(v) {
    if (v.collider) { const i = this.col.indexOf(v.collider); if (i >= 0) this.col.splice(i, 1); }
    v.model.root.dispose(false, false);
  }
  update() {
    const s = this.game.s, alive = new Set();
    for (const c of s.conts) {
      if (c.where !== 'world') continue;
      if (c.y === null) c.y = this.groundY(c.x, null, c.z);
      alive.add(c.uid);
      let v = this.views.get(c.uid);
      if (!v) { v = this.make(c); this.views.set(c.uid, v); }
      const r = v.model.root;
      r.position.set(c.x, c.y + (v.barrow ? 0 : (v.model.gripH ?? 0.355)), c.z); r.rotation.y = c.yaw; r.rotation.x = 0;
      if (v.collider) { v.collider.x = c.x; v.collider.z = c.z; v.collider.c = Math.cos(c.yaw); v.collider.s = Math.sin(c.yaw); v.collider.minY = c.y - 0.3; v.collider.maxY = c.y + 1.2; }
      const f = this.game.loadOf(c.load) / this.game.capOf(c);
      if (v.barrow) {
        setBarrowFill(v.model, f, loadMat(c.load));
      } else setBucketFill(v.model, f, loadMat(c.load));
    }
    for (const [uid, v] of this.views) if (!alive.has(uid)) { this.drop(v); this.views.delete(uid); }
  }
  // nearest standing container within reach of the player
  nearest(px, py, pz, maxD = 1.7) {
    let best = null, bd = maxD;
    for (const c of this.game.s.conts) {
      if (c.where !== 'world' || c.y === null) continue;
      const d = Math.hypot(c.x - px, c.z - pz);
      if (d < bd && Math.abs(c.y - py) < 1.6) { bd = d; best = c; }
    }
    return best;
  }
  near(x, z, r) { return this.game.s.conts.filter((c) => c.where === 'world' && Math.hypot(c.x - x, c.z - z) < r).map((c) => c.uid); }
}
