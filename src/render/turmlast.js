// What the buckets of the excavator's hoist tower carry (0.5.233), only looks, no Babylon: every bucket takes its material at the
// bottom, keeps it on the way up and tips it out at the top. Index 0 = topmost bucket.
export const TURM = { pitch: 0.5, speed: 1.2, near: 40 }; // metres between buckets · m/s upwards · buckets further from the eye are not drawn
export class BucketLoad {
  constructor() { this.full = []; this.ph = 0; this.out = 0; this.turn = 0; }
  // number of buckets on the rising run; a deeper pit adds empty ones at the bottom (fill = all full, e.g. after loading a save)
  size(n, fill = false) { while (this.full.length < n) this.full.push(fill); if (this.full.length > n) this.full.length = n; if (fill) this.full.fill(true); }
  // d = metres the belt moves up, fed = material arrives at the bottom → true when the picture of the filled buckets changed
  step(d, fed) {
    let changed = false; this.ph += d;
    while (this.ph >= TURM.pitch) { this.ph -= TURM.pitch; this.out = this.full.shift() ? 1 : 0; this.full.push(!!fed); this.turn++; changed = true; }
    return changed;
  }
}
// heights (above the tower's zero at the rim) of the filled buckets that can be seen from eyeY
export function filledHeights(full, topY, eyeY = null) {
  const out = []; for (let i = 0; i < full.length; i++) { const y = topY - i * TURM.pitch; if (full[i] && (eyeY === null || Math.abs(y - eyeY) < TURM.near)) out.push(y); } return out;
}
// how strong the stream was a moment ago: something t seconds down the belt carries what was dug t seconds before (time stands still with the belt)
export class Trail {
  constructor(len = 12, dt = 0.1) { this.dt = dt; this.h = new Float32Array(Math.ceil(len / dt) + 2); this.i = 0; this.acc = 0; }
  fill(v) { this.h.fill(v); }
  push(dt, v) { this.acc += dt; while (this.acc >= this.dt) { this.acc -= this.dt; this.i = (this.i + 1) % this.h.length; this.h[this.i] = v; } }
  at(t) { const n = this.h.length, k = Math.max(0, Math.min(n - 1, Math.round(t / this.dt))); return this.h[(this.i - k + n) % n]; }
}
