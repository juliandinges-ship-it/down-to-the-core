// 0.5.285: you feel what you dig with – power tools shake the picture a little, a pickaxe gives it one short knock when it hits.
// Only the direction of view moves (never the position or the aim), and it always comes back to exactly where it was. Pure logic.
export const SHAKE = { vib: 0.0021, knock: 0.017, fade: 0.16, hitAt: 0.52, max: 0.03 };
const FEEL = { hammer: 1.25, drill: 0.8, vacuum: 0.3 };
export class DigShake {
  constructor() { this.v = 0; this.goal = 0; this.hold = 0; this.t = 0; this.wait = -1; this.next = 0; this.k = 0; this.kv = 0; this.side = 1; this.out = { pitch: 0, yaw: 0, roll: 0 }; }
  // one strike: kind (hammer / drill / vacuum / pick, anything else: nothing), how hard the ground is for this tool (0…1), length of the stroke in s
  strike(kind, hard, dur) {
    const h = Math.min(1, Math.max(0, hard));
    if (FEEL[kind]) { this.goal = FEEL[kind] * (0.6 + 0.4 * h); this.hold = dur + 0.12; }
    else if (kind === 'pick') { this.wait = dur * SHAKE.hitAt; this.next = 0.55 + 0.45 * h; }
  }
  update(dt, on = true) {
    const o = this.out; dt = Math.min(dt, 0.1);
    if (!on) { this.v = this.goal = this.hold = this.k = this.kv = 0; this.wait = -1; o.pitch = o.yaw = o.roll = 0; return o; }
    this.t += dt;
    // shaking: swells while strikes keep coming, fades right after the last one
    this.hold -= dt; const g = this.hold > 0 ? this.goal : 0; this.v += (g - this.v) * Math.min(1, dt / SHAKE.fade); if (this.v < 0.002 && !g) this.v = 0;
    // the knock: a damped spring that is pushed once, in small steps so it is the same at any frame rate
    if (this.wait >= 0 && (this.wait -= dt) < 0) { this.wait = -1; this.kv += this.next * 38; this.side = -this.side; }
    for (let r = dt; r > 1e-6; r -= 0.004) { const q = Math.min(0.004, r); this.kv += (-this.k * 900 - this.kv * 32) * q; this.k += this.kv * q; }
    if (Math.abs(this.k) < 1e-4 && Math.abs(this.kv) < 1e-2) this.k = this.kv = 0;
    const a = this.v * SHAKE.vib, w = this.t * 6.2832, lim = (x) => Math.max(-SHAKE.max, Math.min(SHAKE.max, x));
    o.pitch = lim(a * (Math.sin(w * 13.3) + 0.6 * Math.sin(w * 18.7 + 1)) + this.k * SHAKE.knock);
    o.yaw = lim(a * 0.7 * Math.sin(w * 15.1 + 2)); o.roll = lim(a * 0.8 * Math.sin(w * 11.9 + 4) + this.k * SHAKE.knock * 0.35 * this.side);
    return o;
  }
}
