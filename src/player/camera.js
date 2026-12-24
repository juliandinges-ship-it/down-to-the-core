// Camera: first person (mode 'fp', eyes of the figure) or over the shoulder ('tp').
// Direct mouse mapping (no smoothing on rotation) for instant response.
export class ShoulderCamera {
  constructor(scene, grid, colliders) {
    this.grid = grid; this.col = colliders;
    this.cam = new BABYLON.UniversalCamera('cam', new BABYLON.Vector3(0, 3, -6), scene);
    this.cam.minZ = 0.05; this.cam.maxZ = 6000; this.cam.fov = 1.0; this.cam.inertia = 0;
    this.yaw = 0; this.pitch = 0.12;
    this.dist = 3.1; this.cur = 3.1; this.side = 0.62; this.curSide = 0.62;
    this.fwd = new BABYLON.Vector3(0, 0, 1);
    this.mode = 'fp'; this.bob = 0; this.shake = null; // { pitch, yaw, roll } added to the picture only (ruck.js), never to the aim
  }
  rotate(dx, dy, sens, invertY) {
    this.yaw += dx * sens;
    this.pitch += dy * sens * (invertY ? -1 : 1);
    this.pitch = Math.max(-1.35, Math.min(1.45, this.pitch));
  }
  blocked(x, y, z) {
    if (this.grid.sample(x, y, z) > -0.05) return true;
    for (const c of this.col) if (c.minX !== undefined && x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ && y < c.maxY) return true;
    return false;
  }
  update(dt, px, py, pz) {
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const fx = sy * cp, fy = -sp, fz = cy * cp;
    this.fwd.set(fx, fy, fz); const S = this.shake;
    const rx = cy, rz = -sy;
    this.eye = this.eye ?? 1.62;
    this.eye += ((this.eyeTarget ?? 1.62) - this.eye) * Math.min(1, dt * 10);
    const headY = py + this.eye;
    if (this.mode === 'fp') {
      // eyes slightly in front of the body centre; small walking bob (this.bob, set by the game loop)
      const hl = Math.hypot(fx, fz) || 1;
      this.cur = 0.12;
      this.cam.position.set(px + fx / hl * 0.12, headY + this.bob, pz + fz / hl * 0.12);
      this.cam.rotation.set(this.pitch + (S ? S.pitch : 0), this.yaw + (S ? S.yaw : 0), S ? S.roll : 0);
      return;
    }
    // shoulder offset shrinks against walls
    let side = this.side;
    for (let s = this.side; s >= 0; s -= 0.1) { side = s; if (!this.blocked(px + rx * (s + 0.2), headY, pz + rz * (s + 0.2))) break; }
    this.curSide += (side - this.curSide) * Math.min(1, dt * (side < this.curSide ? 20 : 4));
    const pvx = px + rx * this.curSide, pvy = headY, pvz = pz + rz * this.curSide;
    // pull in when something is behind
    let allowed = this.dist;
    for (let t = 0.2; t <= this.dist; t += 0.08) {
      if (this.blocked(pvx - fx * t, pvy - fy * t, pvz - fz * t)) { allowed = Math.max(0.35, t - 0.3); break; }
    }
    if (allowed < this.cur) this.cur = allowed; else this.cur += (allowed - this.cur) * Math.min(1, dt * 3);
    const c = this.cam;
    c.position.set(pvx - fx * this.cur, pvy - fy * this.cur, pvz - fz * this.cur);
    c.rotation.set(this.pitch + (S ? S.pitch * 0.6 : 0), this.yaw + (S ? S.yaw * 0.6 : 0), S ? S.roll * 0.6 : 0);
  }
}
