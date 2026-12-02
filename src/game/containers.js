// Standing containers (buckets, wheelbarrow) as real objects in the world.
import { buildBucket, setBucketFill, buildWheelbarrow } from '../render/models.js';
import { M } from '../render/materials.js';

export function loadMat(load) {
  let dom = 'erde', best = 0;
  for (const k in load) if (load[k] > best) { best = load[k]; dom = k; }
  return dom === 'lehm' ? M().clayHeap : dom === 'feldstein' ? M().gravelHeap : M().dirtHeap;
}

export class ContainerViews {
  constructor(scene, grid, game, colliders) {
    this.scene = scene; this.grid = grid; this.game = game; this.col = colliders;
    this.views = new Map(); // uid -> { root, model, collider }
  }
  groundY(x, y, z) {
    const h = this.grid.raycast(x, (y ?? this.grid.heightAt(x, z)) + 1.2, z, 0, -1, 0, 6, 0.03);
    return h ? h.y : this.grid.heightAt(x, z);
  }
  make(c) {
    const barrow = c.id === 'schubkarre';
    const model = barrow ? buildWheelbarrow(this.scene) : buildBucket(this.scene, c.id === 'eimer_gross');
    const v = { model, barrow, collider: null };
    if (barrow) { v.collider = { x: c.x, z: c.z, r: 0.42, cont: true }; this.col.push(v.collider); }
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
      r.position.set(c.x, c.y + (v.barrow ? 0 : 0.355), c.z); r.rotation.y = c.yaw; r.rotation.x = 0;
      if (v.collider) { v.collider.x = c.x + Math.sin(c.yaw) * 0.1; v.collider.z = c.z + Math.cos(c.yaw) * 0.1; }
      const f = this.game.loadOf(c.load) / this.game.capOf(c);
      if (v.barrow) {
        const k = Math.max(0, Math.min(1, f)), fm = v.model.fill;
        fm.isVisible = k > 0.01; fm.scaling.y = (0.02 + k * 0.3) / 0.02; fm.position.y = 0.38 + (0.02 + k * 0.3) / 2; fm.material = loadMat(c.load);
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
