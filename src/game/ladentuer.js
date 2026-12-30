// 0.5.342 (A79): the sliding doors of the mining supply. Shut while the shop is closed (24 to 6 o'clock). From inside they always open, nobody is
// locked in; from outside they stay shut. They wait as long as you, your wheelbarrow or something you put down is in the way. Pure logic, shop coordinates (front = +z).
export const DOOR = { half: 1.4, z0: 3.1, z1: 3.9, time: 1.3, leaf: 1.5, shut: 0.74, open: 2.26 };
export const doorSolid = [-DOOR.half, DOOR.half, DOOR.z0, DOOR.z1, 5.5];
export const inWay = (x, z, pad = 0) => Math.abs(x) < DOOR.half + 0.3 && z > DOOR.z0 - 0.35 - pad && z < DOOR.z1 + 0.35 + pad;
export const wantsOut = (x, z) => Math.abs(x) < DOOR.half + 0.4 && z > 1.3 && z < 3.5; // (also right at the shut door)
export class ShopDoor {
  constructor(open = true) { this.a = open ? 1 : 0; this.shut = !open; } // a: 1 = open … 0 = shut, shut: nobody gets through
  // me = points [x, z] of you (first) and your wheelbarrow, or null when you are not at the height of the shop; things = points of what lies around → 'open' | 'shut' at the moment it has closed or begins to open
  update(dt, open, me, things = []) {
    const way = (!!me && me.some(([x, z]) => inWay(x, z))) || things.some(([x, z]) => inWay(x, z, -0.2)), out = !!me && wantsOut(me[0][0], me[0][1]);
    // (what is in the way only holds a door that is still open: it does not open a shut one from outside)
    const go = open || out || (way && !this.shut), was = this.a;
    this.a = go ? Math.min(1, this.a + dt / DOOR.time) : Math.max(0, this.a - dt / DOOR.time);
    if (!go) this.shut = true; else if (this.a > 0.75) this.shut = false;
    return go && was === 0 ? 'open' : !go && was > 0 && this.a === 0 ? 'shut' : '';
  }
  // middle of a leaf (side = -1 | 1)
  at(side) { const k = this.a * this.a * (3 - 2 * this.a); return side * (DOOR.shut + (DOOR.open - DOOR.shut) * k); }
}
