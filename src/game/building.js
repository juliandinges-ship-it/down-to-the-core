// Build mode: placing ladders, timber props and work lights; ladder climbing helper.
import { buildPlaceable, LADDER } from '../render/models.js';
import { addCaster } from '../render/geo.js';
import { PLACEABLES } from '../data/catalog.js';

export class Builder {
  constructor(scene, grid, game, colliders) {
    this.scene = scene; this.grid = grid; this.game = game; this.col = colliders;
    this.objs = [];           // parallel to state.placed: { node, light, collider }
    this.active = false; this.sel = 0; this.rot = 0;
    this.ghost = null; this.ghostType = null; this.ghostH = 0; this.valid = false; this.target = null; this.hoverIndex = -1;
    const gm = (name, c) => { const m = new BABYLON.StandardMaterial(name, scene); m.diffuseColor = c; m.emissiveColor = c.scale(0.6); m.alpha = 0.45; m.disableLighting = false; return m; };
    this.ghostOk = gm('ghostOk', new BABYLON.Color3(0.3, 1, 0.45));
    this.ghostBad = gm('ghostBad', new BABYLON.Color3(1, 0.3, 0.25));
    // Two work lights exist from the start and are moved to the nearest lamps. Adding/removing lights
    // would force every material to recompile its shaders (long freeze, can even crash weak GPUs).
    this.pool = [0, 1].map((i) => {
      const L = new BABYLON.SpotLight('workLight' + i, new BABYLON.Vector3(0, -50, 0), new BABYLON.Vector3(0, -1, 0), 1.5, 2, scene);
      L.intensity = 0; L.range = 26; L.diffuse = new BABYLON.Color3(1, 0.95, 0.82); L.specular = new BABYLON.Color3(0.35, 0.33, 0.3);
      return L;
    });
    for (const p of game.s.placed) this.objs.push(this.spawn(p));
  }

  spawn(p) {
    const node = buildPlaceable(this.scene, p.t, { h: p.h });
    node.position.set(p.x, p.y, p.z); node.rotation.y = p.yaw;
    const o = { node, light: null, collider: null };
    if (p.t === 'stuetze') { o.collider = { x: p.x, z: p.z, r: 0.12, prop: true }; this.col.push(o.collider); }
    if (p.t === 'baustrahler') {
      // light source just in front of the lens, aimed forward and tilted down like the lamp head
      node.computeWorldMatrix(true);
      const lp = (node.metadata && node.metadata.head) || node;
      lp.computeWorldMatrix(true);
      const c = Math.cos(0.45), s = Math.sin(0.45);
      const dir = new BABYLON.Vector3(Math.sin(p.yaw) * c, -s, Math.cos(p.yaw) * c);
      o.light = { pos: lp.getAbsolutePosition().add(dir.scale(0.08)), dir };
    }
    return o;
  }
  despawn(o) {
    if (o.collider) { const i = this.col.indexOf(o.collider); if (i >= 0) this.col.splice(i, 1); }
    o.node.dispose(false, false);
  }
  onPlaced(p) { this.objs.push(this.spawn(p)); }
  onUnplaced(index) { const o = this.objs[index]; if (o) { this.despawn(o); this.objs.splice(index, 1); } }

  available() { return PLACEABLES.filter((it) => (this.game.s.items[it.id] || 0) > 0); }
  selected() { const a = PLACEABLES; return a[((this.sel % a.length) + a.length) % a.length]; }

  toggle(on) {
    this.active = on ?? !this.active;
    if (!this.active) this.clearGhost();
    else { const av = this.available(); if (av.length) this.sel = PLACEABLES.indexOf(av[0]); }
  }
  cycle(d) { this.sel += d; this.clearGhost(); }
  rotate() { this.rot += Math.PI / 2; }
  clearGhost() { if (this.ghost) this.ghost.dispose(false, false); this.ghost = null; this.ghostType = null; }

  // aim: { x,y,z,n,dist } from main; camYaw; player pos
  update(aim, camYaw, px, py, pz) {
    this.target = null; this.hoverIndex = -1;
    if (!this.active) return;
    // hover an existing object (for picking up)
    if (aim) {
      let best = 1.0;
      this.game.s.placed.forEach((p, i) => {
        const d = Math.hypot(p.x - aim.x, p.z - aim.z) + Math.max(0, Math.abs(p.y - aim.y) - 1.5);
        if (d < best) { best = d; this.hoverIndex = i; }
      });
    }
    const it = this.selected();
    const count = this.game.s.items[it.id] || 0;
    if (!aim) { if (this.ghost) this.ghost.setEnabled(false); return; }
    let h = 0;
    if (it.id === 'stuetze') {
      const up = this.grid.raycast(aim.x, aim.y + 0.08, aim.z, 0, 1, 0, 3.2, 0.04);
      h = up ? Math.max(1.0, up.t + 0.08) : 2.4;
    }
    const yaw = it.id === 'leiter' ? camYaw : camYaw + this.rot;
    const floor = aim.n[1] > 0.55;
    const reach = Math.hypot(aim.x - px, aim.z - pz) < 4.2 && Math.abs(aim.y - py) < 3.5;
    const own = this.game.world.insideProperty(aim.x, aim.z);
    const free = this.game.s.placed.every((p) => Math.hypot(p.x - aim.x, p.z - aim.z) > 0.45 || Math.abs(p.y - aim.y) > 1);
    this.valid = floor && reach && own && free && count > 0;
    this.reason = count <= 0 ? 'noItem' : !own ? 'outside' : !floor ? 'notFloor' : !reach ? 'tooFar' : !free ? 'occupied' : '';
    if (!this.ghost || this.ghostType !== it.id || (it.id === 'stuetze' && Math.abs(this.ghostH - h) > 0.05)) {
      this.clearGhost();
      this.ghost = buildPlaceable(this.scene, it.id, { ghostMat: this.ghostOk, h });
      this.ghostType = it.id; this.ghostH = h;
    }
    this.ghost.setEnabled(true);
    this.ghost.position.set(aim.x, aim.y - 0.02, aim.z);
    this.ghost.rotation.y = yaw;
    const gm = this.valid ? this.ghostOk : this.ghostBad;
    for (const m of this.ghost.getChildMeshes()) m.material = gm;
    this.target = { item: it.id, x: aim.x, y: aim.y - 0.02, z: aim.z, yaw, h };
  }

  // Objects whose ground was dug away go back to storage.
  checkSupport(game) {
    for (let i = game.s.placed.length - 1; i >= 0; i--) {
      const p = game.s.placed[i];
      if (!this.grid.solid(p.x, p.y - 0.12, p.z) && !this.grid.solid(p.x + 0.15, p.y - 0.12, p.z) && !this.grid.solid(p.x - 0.15, p.y - 0.12, p.z)) {
        game.dispatch({ type: 'unplace', index: i, auto: true });
      }
    }
  }

  // Ladder the player can climb right now (or null). Player stands in front of the ladder.
  ladderAt(px, py, pz) {
    const s = this.game.s.placed;
    for (let i = 0; i < s.length; i++) {
      const p = s[i]; if (p.t !== 'leiter') continue;
      const t = py - p.y;
      if (t < -0.4 || t > LADDER.height + 0.1) continue;
      const dx = px - p.x, dz = pz - p.z, sy = Math.sin(p.yaw), cy = Math.cos(p.yaw);
      const lz = dx * sy + dz * cy, lx = dx * cy - dz * sy;
      const zl = Math.max(0, t) * Math.tan(LADDER.lean);
      if (Math.abs(lx) < 0.5 && lz > zl - 0.95 && lz < zl + 0.3) return { p, fx: sy, fz: cy };
    }
    return null;
  }

  // Keep only the two closest work lights switched on (light limit per material).
  updateLights(px, pz) {
    const lamps = this.objs.filter((o) => o.light);
    lamps.sort((a, b) => Math.hypot(a.node.position.x - px, a.node.position.z - pz) - Math.hypot(b.node.position.x - px, b.node.position.z - pz));
    this.pool.forEach((L, i) => {
      const o = lamps[i];
      if (o) { L.position.copyFrom(o.light.pos); L.direction.copyFrom(o.light.dir); L.intensity = 60; }
      else L.intensity = 0;
    });
  }
}
