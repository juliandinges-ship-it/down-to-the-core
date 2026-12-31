// Character movement against the voxel density field + simple building/tree colliders.
// how far you can lift the wheelbarrow over a bank in front of you (lower edge at your hands; 0.5.248, before: 0.35)
export const BARROW_LIFT = 0.8;
export const BARROW_STEP = 1.2; // upright bank its wheel still gets over; in front of a higher one it stops (0.5.346)
// how deep a point is inside the box c (widened by r)
const inside = (c, x, z, r) => Math.min(x - c.minX, c.maxX - x, z - c.minZ, c.maxZ - z) + r;
// does the body of C touch one of these? (still: also count the ones kept in the map of squares)
function hits(C, list, x, y, z, still) {
  const r = C.radius;
  for (const c of list) {
    if (c.off || (c.still && !still)) continue;
    if (c.seg) {
      if (y > c.maxY || (c.minY !== undefined && y < c.minY)) continue;
      if (c.under !== undefined && y + C.top() < c.under) continue; // fits underneath (e.g. crouching under a belt)
      if (C.ignoreCol && C.ignoreCol.has(c)) continue;
      const [ax, az, bx, bz] = c.seg, vx = bx - ax, vz = bz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)));
      if (Math.hypot(x - ax - vx * t, z - az - vz * t) < c.r + r) return true;
    } else if (c.obb) { // gedrehtes Rechteck (Geräte) mit Höhe
      if (y > c.maxY || y + C.top() < c.minY) continue;
      if (C.ignoreCol && C.ignoreCol.has(c)) continue;
      const dx = x - c.x, dz = z - c.z, lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c;
      const ex = Math.max(c.x0 - lx, 0, lx - c.x1), ez = Math.max(c.z0 - lz, 0, lz - c.z1);
      if (ex * ex + ez * ez < r * r) return true;
    } else if (c.r !== undefined) {
      if (c.maxY !== undefined && (y > c.maxY || y + C.top() < c.minY)) continue; // Kreis mit Höhe (Geräte, Bäume)
      if (C.ignoreCol && C.ignoreCol.has(c)) continue; if (Math.hypot(x - c.x, z - c.z) < c.r + r) return true; }
    else if (x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r && y < c.maxY && !(C.ignoreCol && C.ignoreCol.has(c) && inside(c, x, z, r) <= inside(c, C.x, C.z, r) + 1e-6)) return true; // (slipped in from above: only the way out is free)
  }
  return false;
}
export class Controller {
  constructor(grid, colliders) {
    this.grid = grid; this.col = colliders;
    // trees and stones never move: they are kept in a map of 8 m squares, so only those next to you are compared (0.5.255)
    this.still = new Map();
    for (const c of colliders || []) if (c.r !== undefined && !c.seg && !c.obb && !c.prop && c.minY !== undefined) { c.still = true; for (let i = Math.floor((c.x - c.r - 1) / 8); i <= Math.floor((c.x + c.r + 1) / 8); i++) for (let j = Math.floor((c.z - c.r - 1) / 8); j <= Math.floor((c.z + c.r + 1) / 8); j++) { const k = i * 100003 + j, L = this.still.get(k); if (L) L.push(c); else this.still.set(k, [c]); } }
    this.x = 0; this.y = 0; this.z = 0; this.vx = 0; this.vy = 0; this.vz = 0;
    this.grounded = false; this.radius = 0.3; this.height = 1.8; this.crouch = false;
    this.maxStep = 0.5;
  }
  setPos(x, y, z) { this.x = x; this.y = y; this.z = z; this.vx = this.vy = this.vz = 0; }

  solidAt(x, y, z) {
    if (this.floors) for (const f of this.floors) {
      // lift platforms: thin walkable slab
      if (y > f.y || y < f.y - 0.18) continue;
      const dx = x - f.x, dz = z - f.z, c = Math.cos(f.yaw), s = Math.sin(f.yaw);
      if (Math.abs(dx * c - dz * s) <= f.half && Math.abs(dx * s + dz * c) <= (f.halfZ || f.half)) return true;
    }
    return this.grid.sample(x, y, z) > 0;
  }
  // Terrain uses a slightly slimmer probe than buildings so narrow pits and tunnels stay walkable.
  // probe heights of the body: standing up to 1.66 m, crouched up to 0.98 m
  probes(low) { return this.crouch ? [low, 0.98] : [low, 1.1, 1.66]; }
  top() { return this.topOverride || (this.crouch ? 0.98 : 1.66); }
  // room to stand up here?
  canStand() { const c = this.crouch; this.crouch = false; const ok = !this.blockedBody(this.x, this.y, this.z); this.crouch = c; return ok; }
  blockedBody(x, y, z, low = 0.55) {
    const r = 0.24;
    for (const h of this.probes(low)) {
      if (this.solidAt(x, y + h, z)) return true;
      for (let a = 0; a < 8; a++) { const t = a / 8 * Math.PI * 2; if (this.solidAt(x + Math.cos(t) * r, y + h, z + Math.sin(t) * r)) return true; }
    }
    return this.blockedColliders(x, y, z);
  }
  // number of terrain probe points inside solid ground (used to escape when already touching a wall)
  penetration(x, y, z, low = 0.55) {
    const r = 0.24; let n = 0;
    for (const h of this.probes(low)) {
      if (this.solidAt(x, y + h, z)) n++;
      for (let a = 0; a < 8; a++) { const t = a / 8 * Math.PI * 2; if (this.solidAt(x + Math.cos(t) * r, y + h, z + Math.sin(t) * r)) n++; }
    }
    return n;
  }
  blockedColliders(x, y, z) {
    const near = this.still && this.still.get(Math.floor(x / 8) * 100003 + Math.floor(z / 8));
    return (!!near && hits(this, near, x, y, z, true)) || hits(this, this.col, x, y, z, false);
  }
  // Move horizontally; if a low ledge blocks, step up onto it (up to 0.5 m, like stairs).
  tryMove(nx, nz) {
    // already inside an obstacle (landed on a belt, it was built around us …): it must not trap us – only the others count
    this.ignoreCol = null;
    if (this.blockedColliders(this.x, this.y, this.z)) { this.ignoreCol = new Set(this.col.filter((c) => (c.seg || c.obb || c.r !== undefined || c.maxY - this.y < 1.5) && // (0.5.335: also low furniture and railings you jumped onto)
      this.blockedColliders1(c, this.x, this.y, this.z))); }
    try { return this.tryMove0(nx, nz); } finally { this.ignoreCol = null; }
  }
  blockedColliders1(c, x, y, z) { return hits(this, [c], x, y, z, true); }
  tryMove0(nx, nz) {
    if (!this.blockedBody(nx, this.y, nz)) { this.x = nx; this.z = nz; return true; }
    // already scraping a wall: allow any move that does not push deeper into it
    const now = this.penetration(this.x, this.y, this.z);
    if (now > 0 && !this.blockedColliders(nx, this.y, nz)) {
      const pn = this.penetration(nx, this.y, nz);
      const coreFree = !this.solidAt(nx, this.y + 0.55, nz) && !this.solidAt(nx, this.y + (this.crouch ? 0.8 : 1.1), nz) && !this.solidAt(nx, this.y + this.top(), nz);
      if (coreFree && (pn < now || (pn === now && pn <= 4))) { this.x = nx; this.z = nz; return true; }
    }
    // on the ground: full step-up; at the top of a jump only a small ledge grab (0.3 m) so jumps stay limited
    const ground = this.grounded || (this.airTime < 0.15 && this.vy <= 0.5);
    const lim = ground ? this.maxStep : (this.vy < 1.5 && this.airTime < 0.9 ? Math.min(0.3, this.maxStep) : 0);
    for (const step of [0.15, 0.3, 0.45, 0.5]) {
      if (step > lim) break;
      if (this.solidAt(this.x, this.y + this.top() + 0.04 + step, this.z)) break; // head room above us
      if (!this.blockedBody(nx, this.y + step, nz, 0.3)) { this.x = nx; this.z = nz; this.y += step; this.stepped = true; return true; }
    }
    return false;
  }

  // in how many of 8 directions can the body get at least 25 cm away? (0 = stuck)
  freeDirs(d = 0.1, n = 3) {
    const s = [this.x, this.y, this.z, this.stepped]; let ok = 0;
    for (let a = 0; a < 8; a++) {
      const t = a / 8 * Math.PI * 2, dx = Math.sin(t) * d, dz = Math.cos(t) * d;
      for (let i = 0; i < n; i++) if (!this.tryMove(this.x + dx, this.z + dz) && !this.tryMove(this.x + dx, this.z) && !this.tryMove(this.x, this.z + dz)) break;
      if (Math.hypot(this.x - s[0], this.z - s[2]) > 0.2) ok++;
      [this.x, this.y, this.z, this.stepped] = s;
    }
    return ok;
  }
  // wedged into the rock (asked only after the player has been pushing for a moment without moving)
  wedged() { return this.penetration(this.x, this.y, this.z) > 4 || this.freeDirs() === 0; }
  // last resort when nothing moves any more: the nearest place close by where the body fits and has ground under its feet
  freeSelf(max = 3) {
    for (let r = 0; r <= max; r += 0.15) for (const dy of [0, 0.2, 0.4, 0.7, 1, 1.4, 1.8, -0.3, -0.6]) { const n = r ? Math.ceil(r * 10) + 6 : 1;
      for (let a = 0; a < n; a++) { const t = a / n * Math.PI * 2, x = this.x + Math.sin(t) * r, y = this.y + dy, z = this.z + Math.cos(t) * r;
        if (this.blockedBody(x, y, z, 0.3) || this.solidAt(x, y + 0.05, z) || this.solidAt(x, y + 0.55, z) || this.solidAt(x, y + 0.8, z) || this.solidAt(x, y + 1.4, z) || this.solidAt(x, y + this.top() + 0.15, z)) continue;
        let g = 0; while (g < 1.2 && !this.solidAt(x, y - g, z)) g += 0.05; if (g >= 1.2) continue;
        const keep = [this.x, this.y, this.z]; this.setPos(x, y, z); if (this.freeDirs() >= 3) return true; this.setPos(...keep); } }
    return false;
  }

  // 0.5.229: the wheelbarrow in front of you has its own footprint. this.barrow = { hw, z0, z1, d (centre ahead), fx, fz } | null
  // number of its probe points that are inside ground or an obstacle
  barrowHits(x, z) {
    const b = this.barrow; if (!b) return 0;
    const keep = [this.radius, this.topOverride]; this.radius = 0.1; this.topOverride = 0.8;
    let n = 0;
    const w0 = Math.max(0.35, b.d + b.z0 * 0.6), w1 = b.d + b.z1 - 0.1, m = Math.max(2, Math.ceil((w1 - w0) / 0.22));
    for (const u of [-(b.hw - 0.08), 0, b.hw - 0.08]) {
      let g = 0; // the ground below it, followed from your feet to the front (0.5.346): a step of more than BARROW_STEP is a wall
      for (let i = 0; i <= m; i++) {
        const w = w0 + (w1 - w0) * i / m;
        const px = x + b.fx * w + b.fz * u, pz = z + b.fz * w - b.fx * u;
        // the ground may rise towards the front (ramps), walls and banks do not pass
        if (this.solidAt(px, this.y + (b.lift ?? BARROW_LIFT) + 0.6 * w, pz) || this.blockedColliders(px, this.y, pz)) { n++; continue; }
        const top = g + BARROW_STEP; while (g < top && this.solidAt(px, this.y + g + 0.12, pz)) g += 0.1; if (g >= top) n++;
      }
    }
    [this.radius, this.topOverride] = keep;
    return n;
  }
  // height of the ground (above your feet, 0 … max) at a point in front of you
  rise(x, z, max = 1) { let g = 0; while (g < max && this.solidAt(x, this.y + g + 0.02, z)) g += 0.04; return g; }
  // how much further than b.d the wheelbarrow can be held out before its front touches something (0 … more)
  barrowRoom(more) { const b = this.barrow; if (!b) return more; const keep = b.d; let e = more; for (; e > 0.01; e -= more / 4) { b.d = keep + e; if (!this.barrowHits(this.x, this.z)) break; } b.d = keep; return Math.max(0, e); }
  // move, but never push the wheelbarrow further into something
  moveWithLoad(nx, nz) {
    if (this.barrow && this.barrowHits(nx, nz) > this.barrowHits(this.x, this.z)) return false;
    return this.tryMove(nx, nz);
  }
  // turned the barrow into something: you give way backwards / sideways until it is free again
  clearBarrow(dt) {
    const b = this.barrow, now = this.barrowHits(this.x, this.z); if (!now) return;
    for (const [dx, dz] of [[-b.fx, -b.fz], [b.fz, -b.fx], [-b.fz, b.fx]]) {
      const nx = this.x + dx * 1.2 * dt, nz = this.z + dz * 1.2 * dt;
      if (this.barrowHits(nx, nz) < now && this.tryMove(nx, nz)) return;
    }
    // deep inside (its far end sticks through): pull back anyway
    this.tryMove(this.x - b.fx * 1.2 * dt, this.z - b.fz * 1.2 * dt);
  }

  // input: {mx, mz (world-space desired dir, len<=1), sprint, jump}; returns events
  update(dt, input, speed) {
    const ev = {};
    const accel = this.grounded ? 14 : 3;
    const k = Math.min(1, dt * accel);
    this.vx += (input.mx * speed - this.vx) * k;
    this.vz += (input.mz * speed - this.vz) * k;
    // horizontal, per axis
    this.stepped = false;
    this.airTime = this.grounded ? 0 : (this.airTime || 0) + dt;
    const nx = this.x + this.vx * dt, nz = this.z + this.vz * dt;
    if (!this.moveWithLoad(nx, nz)) {      // diagonal blocked -> slide along the wall
      if (!this.moveWithLoad(nx, this.z)) this.vx *= 0.3;
      if (!this.moveWithLoad(this.x, nz)) this.vz *= 0.3;
    }
    if (this.barrow) this.clearBarrow(dt);
    // vertical
    if (this.grounded && input.jump) { this.vy = input.jumpSpeed || 6.2; this.grounded = false; ev.jump = true; }
    this.vy -= 22 * dt;
    if (this.vy < -40) this.vy = -40;
    const ny = this.y + this.vy * dt;
    if (this.vy > 0 && this.solidAt(this.x, ny + (this.crouch ? 1.2 : this.height) + 0.05, this.z)) this.vy = 0;
    else this.y = ny;
    if (this.solidAt(this.x, this.y, this.z)) {
      let lift = 0;
      while (lift < 0.9 && this.solidAt(this.x, this.y + lift, this.z)) lift += 0.02;
      // refine to the exact surface so standing still never bobs by the 2 cm search step
      let lo = Math.max(0, lift - 0.02), hi = lift;
      for (let k = 0; k < 8; k++) { const mid = (lo + hi) / 2; if (this.solidAt(this.x, this.y + mid, this.z)) lo = mid; else hi = mid; }
      this.y += hi;
      if (!this.grounded && this.vy < 0) { ev.land = -this.vy; }
      this.vy = 0; this.grounded = true;
    } else if (this.grounded && this.vy <= 0) {
      // stick to ground when walking down slopes
      let drop = 0;
      while (drop < 0.35 && !this.solidAt(this.x, this.y - drop - 0.02, this.z)) drop += 0.02;
      if (drop < 0.35) {
        let lo = Math.max(0, drop - 0.02), hi = drop; // lo: free, hi: solid (probe at y - d - 0.02)
        for (let k = 0; k < 8; k++) { const mid = (lo + hi) / 2; if (this.solidAt(this.x, this.y - mid - 0.02, this.z)) hi = mid; else lo = mid; }
        this.y -= lo; this.vy = 0;
      } else this.grounded = false;
    } else {
      this.grounded = false;
    }
    return ev;
  }
}
