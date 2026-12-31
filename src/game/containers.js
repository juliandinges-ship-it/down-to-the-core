// Standing containers (buckets, wheelbarrow) as real objects in the world.
import { buildTool, buildCarry, setBucketFill, buildWheelbarrow, setBarrowFill } from '../render/models.js';
import { CONTAINERS } from '../data/catalog.js';
import { barMat, isBar } from '../render/barren.js';
import { lumpMat } from '../render/brocken.js';
import { shelfAt, inWorld } from './wand.js';

export function loadMat(load) {
  let dom = 'erde', best = 0;
  for (const k in load) if (load[k] > best) { best = load[k]; dom = k; }
  if (isBar(dom)) return barMat(dom);
  return lumpMat(dom);   // (0.5.294: ore with veins, crystals …)
}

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
    const model = barrow ? buildWheelbarrow(this.scene, it.barrow) : buildCarry(this.scene, c.id);
    const v = { model, barrow, collider: null };
    if (barrow) { const [hw, z0, z1] = model.dims.hit || [0.4, -0.7, 0.7]; v.collider = { obb: true, x: c.x, z: c.z, c: 1, s: 0, x0: -hw, x1: hw, z0, z1, minY: (c.y ?? 0) - 0.3, maxY: (c.y ?? 0) + 1.2, cont: true }; this.col.push(v.collider); } // measured footprint, turns with the barrow
    return v;
  }
  drop(v) {
    if (v.collider) { const i = this.col.indexOf(v.collider); if (i >= 0) this.col.splice(i, 1); }
    v.model.root.dispose(false, false);
  }
  // what stood on a platform or on ground that is gone falls (0.5.304). Only close to you: the platforms and floors around you are the only ones known
  fall(c, v, dt, me) {
    if (c.shelf !== undefined || c.y === null || Math.hypot(c.x - me.x, c.z - me.z) > 6 || Math.abs(c.y - me.y) > 2.5 && !v.vy) return;
    if (!v.vy) { if ((v.look = (v.look || 0) - dt) > 0) return; v.look = 0.3; if (c.y - this.groundY(c.x, c.y, c.z) < 0.6) return; v.vy = 0.01; }
    v.vy += 9.8 * dt; const g = this.groundY(c.x, c.y, c.z), y = c.y - v.vy * dt; if (y <= g) { c.y = g; v.vy = 0; } else c.y = y;
  }
  update(dt = 0, me = null) {
    const s = this.game.s, alive = new Set();
    for (const c of s.conts) {
      if (c.where !== 'world') continue;
      if (c.shelf !== undefined) { const p = inWorld(shelfAt(c.shelf), this.shopY || 0); c.x = p.x; c.y = p.y; c.z = p.z; } // on the shelf of the tool wall
      if (c.y === null) c.y = this.groundY(c.x, null, c.z);
      alive.add(c.uid);
      let v = this.views.get(c.uid);
      if (!v) { v = this.make(c); this.views.set(c.uid, v); }
      if (me && dt > 0) this.fall(c, v, dt, me);
      const r = v.model.root;
      r.position.set(c.x, c.y + (v.barrow ? 0 : (v.model.gripH ?? 0.355)), c.z); r.rotation.y = c.yaw; r.rotation.x = 0;
      if (v.collider) { v.collider.x = c.x; v.collider.z = c.z; v.collider.c = Math.cos(c.yaw); v.collider.s = Math.sin(c.yaw); v.collider.minY = c.y - 0.3; v.collider.maxY = c.y + 1.2; }
      const f = this.game.loadOf(c.load) / this.game.capOf(c);
      if (v.barrow) {
        setBarrowFill(v.model, f, loadMat(c.load), c.load);
      } else setBucketFill(v.model, f, loadMat(c.load), c.load);
    }
    for (const [uid, v] of this.views) if (!alive.has(uid)) { this.drop(v); this.views.delete(uid); }
  }
  // nearest standing container within reach of the player
  nearest(px, py, pz, maxD = 1.7, ok = null) {
    let best = null, bd = maxD;
    for (const c of this.game.s.conts) {
      if (c.where !== 'world' || c.y === null || (ok && !ok(c))) continue;
      const d = Math.hypot(c.x - px, c.z - pz);
      if (d < bd && Math.abs(c.y - py) < 1.6) { bd = d; best = c; }
    }
    return best;
  }
  near(x, z, r) { return this.game.s.conts.filter((c) => c.where === 'world' && Math.hypot(c.x - x, c.z - z) < r).map((c) => c.uid); }
}

// tools you put down somewhere (0.5.277): they lie flat on the ground and sink with it when it is dug away
export class ToolViews {
  constructor(scene, conts, game) { this.scene = scene; this.conts = conts; this.game = game; this.views = new Map(); this.t = 0; }
  update(dt) {
    const L = this.game.s.lying || [], alive = new Set(); this.t -= dt; const sink = this.t <= 0; if (sink) this.t = 0.5;
    for (const l of L) {
      alive.add(l);
      let r = this.views.get(l); if (!r) { r = buildTool(l.id, this.scene, 'lying'); this.views.set(l, r); }
      if (sink) { const y = this.conts.groundY(l.x, l.y, l.z); if (y < l.y - 0.02) l.y = Math.round(y * 1000) / 1000; }
      const k = LIE[l.id] || 0.06;
      r.position.set(l.x - Math.sin(l.yaw) * 0.4, l.y + k, l.z - Math.cos(l.yaw) * 0.4); r.rotation.set(-Math.PI / 2, l.yaw, 0);
    }
    for (const [l, r] of this.views) if (!alive.has(l)) { r.dispose(false, false); this.views.delete(l); }
  }
  nearest(px, py, pz, maxD) {
    let best = null, bd = maxD;
    for (const l of this.game.s.lying || []) { const d = Math.hypot(l.x - px, l.z - pz); if (d < bd && Math.abs(l.y - py) < 1.6) { bd = d; best = l; } }
    return best ? { id: best.id, k: this.game.s.lying.indexOf(best), d: bd } : null;
  }
}
const LIE = { presslufthammer: 0.08, bohrmaschine: 0.1, bohrer_profi: 0.12, bohrer_industrie: 0.14, thermobohrer: 0.15, sauger: 0.12, sauger_industrie: 0.15 };   // height of the grip above the ground
