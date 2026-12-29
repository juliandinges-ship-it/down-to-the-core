// How the electric tools move while they work (0.5.326). Pure: work = seconds since the start, run = 0 … 1.
// Every machine has its own way: the breaker drives its chisel in and levers, the drills screw themselves in and pull at your arms, the vacuums sweep.
const ease = (k) => k * k * (3 - 2 * k), seg = (t, a, b) => ease(Math.min(1, Math.max(0, (t - a) / (b - a)))), TAU = Math.PI * 2;
// T: length of one round (s), deep: how far it goes in (m), hz/amp: shaking, kick: pull at the start (rad), slow: seconds until it runs at full speed
export const MACHINE = {
  presslufthammer: { hit: true, T: 1.25, deep: 0.17, hz: 14, amp: 0.011 },
  bohrmaschine: { T: 1.7, deep: 0.25, hz: 21, amp: 0.0018, kick: 0.1, hold: 0.015, slow: 0.08 },
  bohrer_profi: { T: 2.1, deep: 0.27, hz: 16, amp: 0.0025, kick: 0.13, hold: 0.03, slow: 0.14 },
  bohrer_industrie: { T: 3, deep: 0.15, hz: 8, amp: 0.0045, kick: 0.17, hold: 0.05, slow: 0.4 },
  thermobohrer: { T: 3.6, deep: 0.18, hz: 24, amp: 0.0012, kick: 0.08, hold: 0.02, slow: 0.3 },
  sauger: { suck: true, T: 2.3, sweep: 0.17, hz: 17, amp: 0.0014, tug: 0.014 },
  sauger_industrie: { suck: true, T: 3, sweep: 0.14, hz: 12, amp: 0.0024, tug: 0.02 },
};
// { push: along the tool (m, + = into the ground), shake: [x, y], lift: grip down and point up (0 … 1), side: sideways (-1 … 1), turn: about the tool's own axis (rad), swing: yaw (rad) }
export function machineMove(id, work, run) {
  const m = MACHINE[id], o = { push: 0, shake: [0, 0], lift: 0, side: 0, turn: 0, swing: 0 }; if (!m || run <= 0) return o;
  const n = Math.floor(work / m.T), c = work / m.T - n, w = work * TAU * m.hz;
  o.shake = [Math.sin(w * 0.83 + 1) * m.amp * 0.5 * run, Math.sin(w * 1.09) * m.amp * 0.6 * run];
  if (m.hit) { // blows drive the chisel in, then the grip goes down and sideways and a piece breaks off
    const beat = (work * m.hz) % 1, lever = seg(c, 0.62, 0.74) * (1 - seg(c, 0.8, 0.94)), hush = 1 - 0.8 * lever;
    o.push = (m.deep * seg(c, 0, 0.6) * (1 - seg(c, 0.78, 0.97)) - m.amp * Math.exp(-beat * 4) * hush) * run;
    o.lift = lever * run; o.side = (n % 2 ? 1 : -1) * (0.35 * seg(c, 0, 0.3) * (1 - seg(c, 0.8, 1)) + 0.65 * lever) * run; return o;
  }
  if (m.suck) { // swept across the heap, now and then a stone sticks and tugs at it
    o.swing = Math.sin(c * TAU) * m.sweep * run; o.side = Math.sin(c * TAU) * 0.6 * run; o.lift = 0.12 * Math.cos(c * TAU * 2) * run;
    const g = (work * 2.7) % 1, big = Math.sin(Math.floor(work * 2.7) * 12.9) > -0.2 ? 1 : 0.3; o.push = (m.tug * big * Math.exp(-g * 5) * Math.min(1, g * 12) + 0.03 * (0.5 - 0.5 * Math.cos(c * TAU * 2))) * run; o.turn = Math.sin(c * TAU + 0.6) * 0.05 * run; return o;
  }
  // screws itself in, is pulled back a little to clear the hole, goes on
  o.push = (m.deep * (seg(c, 0, 0.72) - 0.72 * seg(c, 0.78, 1)) + (n ? m.deep * 0.28 * (1 - seg(c, 0, 0.72)) : 0) + Math.sin(w) * m.amp) * run;
  o.turn = (m.kick * Math.exp(-work * 5) * Math.min(1, work * 25) + m.hold * (0.7 + 0.3 * Math.sin(work * 5.1) + 0.35 * Math.sin(work * 12.7)) * seg(work, 0, 0.3)) * run;
  o.side = 0.25 * Math.sin(work * 2.1) * run; o.lift = 0.1 * Math.sin(work * 1.4) * run; return o;
}
