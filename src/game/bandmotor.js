// Every belt needs power while something lies on it (Julian, 0.5.317: „Bänder sollten immer Strom verbrauchen“; from 0.5.313 to 0.5.317 only
// the stronger motors did). A line = all belts that hand on to each other, also through mergers, splitters, sorters and sieves: one junction
// near any of its belts feeds all of it. Without power it stands still, with too little it runs slower. Empty belts draw nothing. Pure logic.
export const MOTOR_KW = [0.125, 0.25, 0.5, 1]; // per metre of loaded belt: normal belt, then the three stronger motors
const PASS = new Set(['zusammen', 'teiler', 'sortierer2', 'sortierer3', 'sieb']);
const sum = (L) => { let s = 0; for (const k in L || {}) s += L[k]; return s; };

export class BeltMotors {
  static free = false; // tests about other things let belts run without a grid
  constructor(game, logi) { this.game = game; this.logi = logi; this.lines = []; this.of = new Map(); this.sig = ''; this.t = 0; }
  build(nodes) {
    const up = new Map(), root = (p) => { while (up.get(p) !== p) p = up.get(p); return p; }, L = nodes.filter((p) => p.t === 'band' || PASS.has(p.t)); for (const p of L) up.set(p, p);
    for (const p of L) for (const key of p.t === 'band' ? ['out'] : ['out', 'R', 'L']) { const t = this.logi.targetOf(p, nodes, key); if (t && t.node && up.has(t.node)) up.set(root(p), root(t.node)); }
    const old = this.of, by = new Map(); this.of = new Map(); this.lines = [];
    for (const p of L) { if (p.t !== 'band') continue; const r = root(p); let l = by.get(r); if (!l) { const was = old.get(p); l = { t: 'band', belts: [], feed: null, part: was ? was.part : 0, kw: 0, why: '' }; by.set(r, l); this.lines.push(l); } l.belts.push(p); this.of.set(p, l); }
  }
  // where the line gets its power: a belt within reach of a junction, a live grid first
  feedOf(l) {
    const P = this.game.power; let any = null;
    for (const p of l.belts) { const g = P.gridAt(p.x, p.y, p.z, 'cable', true); if (g && g.cap > 0) return p; if (g && !any) any = p; }
    return any;
  }
  tick(dt, nodes) {
    const lv = this.game.beltLevel ? this.game.beltLevel() : 0, P = this.game.power; if (!this.live()) { if (this.lines.length) { this.lines = []; this.of = new Map(); this.sig = ''; } return; }
    const sig = nodes.length + ':' + P.nodes().length; this.t -= dt;
    if (this.t <= 0 || sig !== this.sig) { this.t = 2; this.sig = sig; this.build(nodes); for (const l of this.lines) l.feed = this.feedOf(l); }
    for (const l of this.lines) {
      let m = 0; for (const p of l.belts) if (sum(p.load) > 0.01) m += p.len || 2; l.kw = m * MOTOR_KW[lv]; const f = l.feed, g = f && P.gridAt(f.x, f.y, f.z, 'cable', true);
      if (!g || !(g.cap > 0)) { l.part = 0; l.why = 'noPower'; continue; }
      if (!m) { l.part = 1; l.why = ''; continue; }
      const get = Math.min(l.kw, g.cap - g.used); // the machines are served first, the belts share what is left
      l.part = get > 0.001 && this.game.powerUse(l, f.x, f.y, f.z, get) ? get / l.kw : 0; l.why = l.part > 0.99 ? '' : 'lowPower';
    }
  }
  live() { return !BeltMotors.free && !!(this.game.power && this.game.power.gridAt && this.game.powerUse); }
  // 0 = stands still … 1 = full speed; a belt just laid waits for the next look at the grid
  part(p) { const l = this.of.get(p); return l ? l.part : this.live() ? 0 : 1; }
  why(p) { const l = this.of.get(p); return l ? l.why : ''; }
  kwOf(p) { const l = this.of.get(p); return l ? l.kw : 0; }
}
