// Camera: first person (mode 'fp', eyes of the figure) or over the shoulder ('tp').
// Direct mouse mapping (no smoothing on rotation) for instant response.
export class ShoulderCamera {
  constructor(scene, grid, colliders) {
    this.grid = grid; this.col = colliders;
    this.cam = new BABYLON.UniversalCamera('cam', new BABYLON.Vector3(0, 3, -6), scene);
    this.cam.minZ = 0.05; this.cam.maxZ = 6000; this.cam.fov = 1.0; this.cam.inertia = 0;
    // 0.5.318: “up” follows the rotation every frame. Without this Babylon keeps the up of the moment the shake (roll) last changed, tilted with the
    // view of that moment, and the whole picture leans over as soon as you turn (since 0.5.285, in both views)
    this.cam.updateUpVectorFromRotation = true;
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
  // 0.5.312: room for the eyes (a hand's breadth all round, so the picture never cuts into the wall)?
  roomAt(x, y, z, r = 0.09) {
    const g = this.grid; if (g.sample(x, y, z) > 0) return false;
    return !(g.sample(x + r, y, z) > 0 || g.sample(x - r, y, z) > 0 || g.sample(x, y + r, z) > 0 || g.sample(x, y - r, z) > 0 || g.sample(x, y, z + r) > 0 || g.sample(x, y, z - r) > 0);
  }
  // the eyes never sit inside the ground: back to the middle of the body, then lower, else where they last had room.
  // (inside the ground nothing is drawn: you would see the sky and the grass from below)
  eyeSpot(px, py, pz, y, ox, oz) {
    for (let low = 0; low <= 1.2; low += 0.06) for (const k of [1, 0.5, 0, -1]) { const x = px + ox * k, z = pz + oz * k; if (y - low < py + 0.25) break; if (this.roomAt(x, y - low, z)) return [x, y - low, z]; }
    for (let r = 0.15; r <= 0.45; r += 0.1) for (let a = 0; a < 8; a++) for (const h of [y, py + 1.1, py + 0.7]) { const x = px + Math.sin(a * Math.PI / 4) * r, z = pz + Math.cos(a * Math.PI / 4) * r; if (this.roomAt(x, h, z)) return [x, h, z]; }
    const L = this.lastEye; return L && Math.hypot(L[0] - px, L[1] - y, L[2] - pz) < 1.5 ? L : [px + ox, y, pz + oz];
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
      const want = headY + this.bob, q = this.eyeSpot(px, py, pz, want, fx / hl * 0.12, fz / hl * 0.12), low = want - q[1];
      if (this.roomAt(q[0], q[1], q[2])) this.lastEye = q;
      // down at once, up again gently
      this.low = low >= (this.low || 0) ? low : Math.max(low, this.low - dt * 2.5); const y = want - this.low;
      this.cam.position.set(q[0], this.low > low && !this.roomAt(q[0], y, q[2]) ? q[1] : y, q[2]);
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
