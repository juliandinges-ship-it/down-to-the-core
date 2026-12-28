// 0.5.313: the stronger belt motors need power, the normal belt does not (Julian). A line = all belts that hand on to each other, also
// through mergers, splitters, sorters and sieves. One junction near any of its belts feeds the whole line, and only what lies loaded
// draws power. Without power the line keeps running at the normal 15 kg/s: nothing ever stops because of it. Pure logic.
export const MOTOR_KW = [0, 0.05, 0.1, 0.2]; // per metre of loaded belt, by motor
const PASS = new Set(['zusammen', 'teiler', 'sortierer2', 'sortierer3', 'sieb']);
const sum = (L) => { let s = 0; for (const k in L || {}) s += L[k]; return s; };

export class BeltMotors {
  constructor(game, logi) { this.game = game; this.logi = logi; this.lines = []; this.of = new Map(); this.sig = ''; this.t = 0; }
  build(nodes) {
    const up = new Map(), root = (p) => { while (up.get(p) !== p) p = up.get(p); return p; }, L = nodes.filter((p) => p.t === 'band' || PASS.has(p.t)); for (const p of L) up.set(p, p);
    for (const p of L) for (const key of p.t === 'band' ? ['out'] : ['out', 'R', 'L']) { const t = this.logi.targetOf(p, nodes, key); if (t && t.node && up.has(t.node)) up.set(root(p), root(t.node)); }
    const old = this.of, by = new Map(); this.of = new Map(); this.lines = [];
    for (const p of L) { if (p.t !== 'band') continue; const r = root(p); let l = by.get(r); if (!l) { const was = old.get(p); l = { t: 'band', belts: [], feed: null, on: was ? was.on : true, why: '' }; by.set(r, l); this.lines.push(l); } l.belts.push(p); this.of.set(p, l); }
  }
  // where the line gets its power: a belt within reach of a junction, a live grid first
  feedOf(l) {
    const P = this.game.power; let any = null;
    for (const p of l.belts) { const g = P.gridAt(p.x, p.y, p.z, 'cable', true); if (g && g.cap > 0) return p; if (g && !any) any = p; }
    return any;
  }
  tick(dt, nodes) {
    const lv = this.game.beltLevel ? this.game.beltLevel() : 0, P = this.game.power; if (!lv || !P || !P.gridAt || !this.game.powerUse) { if (this.lines.length) { this.lines = []; this.of = new Map(); this.sig = ''; } return; }
    const sig = nodes.length + ':' + P.nodes().length; this.t -= dt;
    if (this.t <= 0 || sig !== this.sig) { this.t = 2; this.sig = sig; this.build(nodes); for (const l of this.lines) l.feed = this.feedOf(l); }
    for (const l of this.lines) {
      let m = 0; for (const p of l.belts) if (sum(p.load) > 0.01) m += p.len || 2; l.kw = m * MOTOR_KW[lv]; const f = l.feed;
      if (!f) { l.on = false; l.why = 'noPower'; continue; }
      if (m > 0) { l.on = !!this.game.powerUse(l, f.x, f.y, f.z, l.kw); l.why = l.on ? '' : P.fail; } // (empty belts stand still and draw nothing)
      else { const g = P.gridAt(f.x, f.y, f.z, 'cable', true); l.on = !!g && g.cap > 0; l.why = l.on ? '' : 'noPower'; }
    }
  }
  on(p) { const l = this.of.get(p); return !l || l.on; }
}
