// Character movement against the voxel density field + simple building/tree colliders.
export class Controller {
  constructor(grid, colliders) {
    this.grid = grid; this.col = colliders;
    this.x = 0; this.y = 0; this.z = 0; this.vx = 0; this.vy = 0; this.vz = 0;
    this.grounded = false; this.radius = 0.3; this.height = 1.8;
    this.fallSpeed = 0;
  }
  setPos(x, y, z) { this.x = x; this.y = y; this.z = z; this.vx = this.vy = this.vz = 0; }

  solidAt(x, y, z) { return this.grid.sample(x, y, z) > 0; }
  blockedBody(x, y, z) {
    const r = this.radius;
    for (const h of [0.5, 1.05, 1.62]) {
      if (this.solidAt(x, y + h, z)) return true;
      for (let a = 0; a < 6; a++) { const t = a / 6 * Math.PI * 2; if (this.solidAt(x + Math.cos(t) * r, y + h, z + Math.sin(t) * r)) return true; }
    }
    for (const c of this.col) {
      if (c.r !== undefined) { if (Math.hypot(x - c.x, z - c.z) < c.r + r) return true; }
      else if (x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r && y < c.maxY) return true;
    }
    return false;
  }

  // input: {mx, mz (world-space desired dir, len<=1), sprint, jump}; returns events
  update(dt, input, speed) {
    const ev = {};
    const accel = this.grounded ? 14 : 3;
    const k = Math.min(1, dt * accel);
    this.vx += (input.mx * speed - this.vx) * k;
    this.vz += (input.mz * speed - this.vz) * k;
    // horizontal, per axis
    const nx = this.x + this.vx * dt;
    if (!this.blockedBody(nx, this.y, this.z)) this.x = nx; else this.vx = 0;
    const nz = this.z + this.vz * dt;
    if (!this.blockedBody(this.x, this.y, nz)) this.z = nz; else this.vz = 0;
    // vertical
    if (this.grounded && input.jump) { this.vy = input.jumpSpeed || 6.2; this.grounded = false; ev.jump = true; }
    this.vy -= 22 * dt;
    if (this.vy < -40) this.vy = -40;
    const ny = this.y + this.vy * dt;
    if (this.vy > 0 && this.solidAt(this.x, ny + this.height + 0.05, this.z)) this.vy = 0;
    else this.y = ny;
    if (this.solidAt(this.x, this.y, this.z)) {
      let lift = 0;
      while (lift < 0.9 && this.solidAt(this.x, this.y + lift, this.z)) lift += 0.02;
      this.y += lift;
      if (!this.grounded && this.vy < 0) { ev.land = -this.vy; }
      this.vy = 0; this.grounded = true;
    } else if (this.grounded && this.vy <= 0) {
      // stick to ground when walking down slopes
      let drop = 0;
      while (drop < 0.35 && !this.solidAt(this.x, this.y - drop - 0.02, this.z)) drop += 0.02;
      if (drop < 0.35) { this.y -= drop; this.vy = 0; } else this.grounded = false;
    } else {
      this.grounded = false;
    }
    return ev;
  }
}
