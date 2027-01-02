// Calls (0.5.364): which one is due, when it rings, and the present at the start. Pure logic; the words are in data/anrufe.js, the window in ui/anruf.js.
// Save: s.calls = { <call id>: 1 when heard, gift: 1 when the present was taken }
import { CALLS } from '../data/anrufe.js';
export const PHONE = { first: 1.5, gap: 45, ring: 40, again: 150, beat: 3.2 }; // seconds: first ring after the start · pause after a call · how long it rings · until it tries again · between two rings
export const GIFTS = { eimer: { cont: 'eimer_klein' }, schaufel: { tool: 'kinderschaufel' }, rat: { sp: 1 } };
export const dueCall = (s) => CALLS.find((c) => !s.calls[c.id] && (c.id === 'start' || s.calls.start) && c.when(s)) || null;
// saves from before the calls: what has already happened is not told afterwards
export function firstCalls(s) { s.calls = {}; const begun = (s.stats.hits || 0) > 0 || (s.stats.dugKg || 0) > 0 || s.day > 1 || s.tools.length > 1; if (!begun) return; s.calls.gift = 1; for (const c of CALLS) if (c.when(s) || (c.id === 'nacht' && s.day > 1)) s.calls[c.id] = 1; }
export class Phone {
  constructor(s) { this.s = s; this.call = null; this.wait = PHONE.first; this.left = 0; this.beat = 0; }
  // the call that waits for you, ringing or missed (the tablet offers to ring back)
  get open() { return dueCall(this.s); }
  // free: you can answer now. Returns 'ring' whenever the bell should sound
  tick(dt, free, on = true) {
    if (!on) { this.call = null; return ''; }
    if (this.call && dueCall(this.s) !== this.call) this.call = null;   // e.g. the night is over
    if (!free) return '';
    if (!this.call) { if ((this.wait -= dt) > 0) return ''; this.call = dueCall(this.s); if (!this.call) { this.wait = 1; return ''; } this.left = PHONE.ring; this.beat = 0; }
    if ((this.left -= dt) <= 0) { this.call = null; this.wait = PHONE.again; return 'missed'; }
    if ((this.beat -= dt) > 0) return ''; this.beat = PHONE.beat; return 'ring';
  }
  // taken off: the bell stops. `heard` = you accepted the call (also when you hang up in the middle, 0.5.371), otherwise she tries again later
  answer() { this.call = null; this.wait = PHONE.again; }
  end(heard) { this.call = null; this.wait = heard ? PHONE.gap : PHONE.again; }
}
