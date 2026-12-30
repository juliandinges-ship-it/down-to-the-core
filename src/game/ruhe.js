// 0.5.286: resting on the bench in front of the shop until 6 o'clock. The time really passes: every machine runs through the
// same steps as in normal play, only many of them per picture. Pure logic, `step(h)` is given by the game loop.
export const REST = { from: 22 * 60, to: 6 * 60, h: 0.1, budget: 28, look: 4.5 }; // look: seconds the night takes at least, so you see it pass
export const canRest = (minute) => minute >= REST.from || minute < REST.to;
export const minutesLeft = (minute) => (minute >= REST.from ? 1440 - minute + REST.to : Math.max(0, REST.to - minute));
export class Rest {
  constructor(s) { this.s = s; this.total = Math.max(0.01, minutesLeft(s.minute)); this.earned = s.stats.earned || 0; this.sold = s.stats.soldKg || 0; this.stops = new Map(); this.mats = {}; this.done = !canRest(s.minute); }
  // as many steps as fit into `ms` → true when it is morning
  run(step, now, ms = REST.budget, dt = 0) {
    const t0 = now(), most = dt > 0 ? Math.max(1, Math.ceil(this.total * 1.25 / REST.look * dt / REST.h)) : Infinity; let n = 0; // (1 game minute = 1.25 s)
    while (!this.done) { step(REST.h); n++; if (!canRest(this.s.minute)) this.done = true; if (n >= most) break; if (!(n % 4) && now() - t0 > ms) break; }
    return this.done;
  }
  note(list) { for (const q of list) this.stops.set(q.p.t + q.reason, q); }   // machines that came to a standstill
  get part() { return this.done ? 1 : 1 - minutesLeft(this.s.minute) / this.total; }
  get income() { return (this.s.stats.earned || 0) - this.earned; }
  get kg() { return (this.s.stats.soldKg || 0) - this.sold; }
}
