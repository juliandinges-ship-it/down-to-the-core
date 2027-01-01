// Mine railway: track pieces (straight, any length / curve with radius r and angle a), mine carts and a mine locomotive.
// Pure logic (no Babylon) so it can be simulated in node.
//
// Track piece p: { t: 'gleis' | 'gleis_kurve', x, y, z, yaw, h, len?, r?, a? } – starts at (x,y,z), heading yaw
// (direction (sin yaw, cos yaw)), h = height change over the piece (gentle slopes).
// Straight: len (default 2 m). Curve: radius r (default 2 m), angle a (default +90°, + = to the right).
// Vehicles p: { t: 'lore' | 'lok', x, y, z, yaw, id, cp: [ids of coupled neighbours], load }
// Runtime position on the net: { k: piece, s: distance along it, dir: ±1 (vehicle front vs. piece direction) }

import { work } from './betrieb.js';
import { trackMetres } from '../data/catalog.js';
import { addSwitches, onSwitch, setWay } from './weichen.js';

export const RAIL = {
  len: 2, R: 2,           // defaults of old pieces: straight length, curve radius
  routeR: 3,              // curve radius of routes built today
  sub: 4,                 // straights are split every ≤ 4 m to follow the ground
  gap: 1.85,              // centre distance of coupled vehicles
  cartCap: 500,           // kg per cart
  bigCap: 2000,           // kg per big cart (0.5.208): only moved by the loco, never by hand
  bigGap: 0.48,           // extra centre distance per big cart (it is longer)
  lokGap: 0.32,           // the same for the locomotive (0.5.242)
  locoSpeed: 3,           // m/s
  dumpRate: 80,           // kg/s when tipping into a hopper/lift/drop pit
  maxSlope: 0.45,         // height change per piece
  shuntSpeed: 1.5,        // m/s while the next cart is moved under the loading point (0.5.250)
  waitIdle: 10,           // loco departs when carts stop filling for this long (and are not empty)
};
// pushing by hand (0.5.334, Julian: pushing only, no pulling). grip = which way along the cart's heading it goes (dir), how close you stand to its
// middle on that line (gap), and the distance at which you have let go of it (off)
export function pushGrip(v, x, z, look = 0) {
  const s = Math.sin(v.yaw), c = Math.cos(v.yaw), at = (v.x - x) * s + (v.z - z) * c, beside = Math.abs(at) < 0.6;
  return { dir: (beside ? Math.sin(look) * s + Math.cos(look) * c : at) < 0 ? -1 : 1, gap: beside ? at * (Math.sin(look) * s + Math.cos(look) * c < 0 ? -1 : 1) : Math.min(1.35, Math.abs(at)), off: Math.max(2.3, Math.hypot(v.x - x, v.z - z) + 0.5) };
}
// metres (signed, along the heading) the cart has to move so that you do not walk into it; stepping back moves nothing
export function pushStep(v, grip, x, z) {
  const at = ((v.x - x) * Math.sin(v.yaw) + (v.z - z) * Math.cos(v.yaw)) * grip.dir;
  return Math.max(0, grip.gap - at) * grip.dir;
}
export const isTrack = (t) => t === 'gleis' || t === 'gleis_kurve';
export const isVehicle = (t) => t === 'lore' || t === 'lok' || t === 'lore_gross';
export const capOfCart = (p) => (p && p.big ? RAIL.bigCap : RAIL.cartCap);
const extraGap = (v) => (!v ? 0 : v.big ? RAIL.bigGap : v.t === 'lok' ? RAIL.lokGap : 0);
export const gapOf = (a, b) => RAIL.gap + extraGap(a) + extraGap(b);

const curveA = (p) => (p.a === undefined ? Math.PI / 2 : p.a);
export function pieceLen(p) { return p.t === 'gleis' ? (p.len || RAIL.len) : (p.r || RAIL.R) * Math.abs(curveA(p)); }
// local offset at distance s (+x = to the right of the start heading for the curve)
function local(p, s) {
  const L = pieceLen(p), ly = (p.h || 0) * s / L;
  if (p.t === 'gleis') return [0, ly, s, 0];
  const R = p.r || RAIL.R, sg = curveA(p) < 0 ? -1 : 1, th = s / R;
  return [sg * (R - R * Math.cos(th)), ly, R * Math.sin(th), sg * th];
}
export function pointAt(p, s) {
  const [lx, ly, lz, ta] = local(p, s), c = Math.cos(p.yaw), sn = Math.sin(p.yaw);
  return { x: p.x + lx * c + lz * sn, y: p.y + ly, z: p.z - lx * sn + lz * c, yaw: p.yaw + ta };
}
// where a new piece has to start so that its end `end` sits at joint J heading `out` (away from the old track)
export function placeFrom(t, J, out, end, h = 0) {
  const p = { t, x: J.x, y: J.y, z: J.z, yaw: out, h };
  if (end === 0) return p;
  // attach with its far end: the piece is laid "backwards" from the joint
  const L = pieceLen(p);
  p.yaw = t === 'gleis' ? out + Math.PI : out + Math.PI / 2;
  const [lx, ly, lz] = local({ ...p, h: -h }, L), c = Math.cos(p.yaw), sn = Math.sin(p.yaw);
  p.h = -h;
  p.x = J.x - (lx * c + lz * sn); p.z = J.z - (-lx * sn + lz * c); p.y = J.y - ly;
  return p;
}

// 0.5.229: points of the ground a track rests on (every ~0.25 m along the whole piece, middle and both sleeper ends)
export function trackBed(p) {
  const L = pieceLen(p), n = Math.max(2, Math.ceil(L / 0.25)), out = [];
  for (let i = 0; i <= n; i++) {
    const P = pointAt(p, L * i / n), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    for (const w of [-0.44, -0.3, 0, 0.3, 0.44]) out.push({ x: P.x + rx * w, y: P.y, z: P.z + rz * w });
  }
  return out;
}
// 0.5.229: a track can be walked on like a path – thin floor slabs along the pieces next to the player
export function trackFloors(placed, x, y, z) {
  const out = [];
  for (const p of placed || []) {
    if (!isTrack(p.t) || Math.abs(p.x - x) > 8 || Math.abs(p.z - z) > 8) continue;
    const L = pieceLen(p), n = Math.max(1, Math.ceil(L / 0.4));
    for (let i = 0; i <= n; i++) {
      const P = pointAt(p, L * i / n);
      if (Math.hypot(P.x - x, P.z - z) < 2.2 && Math.abs(P.y - y) < 3) out.push({ x: P.x, y: P.y + 0.07, z: P.z, yaw: P.yaw, half: p.st ? 0.62 : 0.42 });
    }
  }
  return out;
}

// ---- network of connected pieces ----
export function buildNet(placed) {
  const pcs = [];
  placed.forEach((p, i) => {
    if (!isTrack(p.t)) return;
    const len = pieceLen(p);
    pcs.push({ p, i, len, ends: [pointAt(p, 0), pointAt(p, len)], link: [null, null] });
  });
  // three ends in one place are a switch (0.5.343)
  const spots = new Map(), groups = [], busy = new Set(), id = (k, e) => k * 2 + e;
  pcs.forEach((pc, k) => pc.ends.forEach((E, e) => { const q = Math.round(E.x) + ':' + Math.round(E.z); if (!spots.has(q)) spots.set(q, []); spots.get(q).push([k, e]); }));
  pcs.forEach((pc, k) => pc.ends.forEach((E, e) => { if (busy.has(id(k, e))) return; const g = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [k2, e2] of spots.get((Math.round(E.x) + i) + ':' + (Math.round(E.z) + j)) || []) { const F = pcs[k2].ends[e2]; if (Math.hypot(E.x - F.x, E.z - F.z) < 0.3 && Math.abs(E.y - F.y) < 0.25 && !busy.has(id(k2, e2))) g.push([k2, e2]); }
    if (g.length > 2 && new Set(g.map((q) => q[0])).size === g.length) { // (a tiny piece has both its ends in one place: no switch)
      for (const [a, b] of g) busy.add(id(a, b)); groups.push(g); } }));
  for (let a = 0; a < pcs.length; a++) for (let b = a + 1; b < pcs.length; b++) {
    for (let ea = 0; ea < 2; ea++) for (let eb = 0; eb < 2; eb++) {
      const A = pcs[a].ends[ea], B = pcs[b].ends[eb];
      if (Math.hypot(A.x - B.x, A.z - B.z) < 0.3 && Math.abs(A.y - B.y) < 0.25 && !pcs[a].link[ea] && !pcs[b].link[eb] && !busy.has(id(a, ea)) && !busy.has(id(b, eb))) {
        pcs[a].link[ea] = { k: b, e: eb }; pcs[b].link[eb] = { k: a, e: ea };
      }
    }
  }
  const net = { pcs, switches: [] }; if (groups.length) addSwitches(net, groups);
  return net;
}
// open track ends: { x,y,z, out (heading away from the track) }
export function openEnds(net) {
  const r = [];
  for (const pc of net.pcs) for (let e = 0; e < 2; e++) {
    if (pc.link[e]) continue;
    const E = pc.ends[e];
    r.push({ x: E.x, y: E.y, z: E.z, out: e === 1 ? E.yaw : E.yaw + Math.PI });
  }
  return r;
}
export function nearest(net, x, y, z, maxD = 1.2) {
  let best = null;
  net.pcs.forEach((pc, k) => {
    for (let s = 0; s <= pc.len + 1e-6; s += 0.05) {
      const P = pointAt(pc.p, Math.min(s, pc.len));
      const d = Math.hypot(P.x - x, P.z - z) + Math.max(0, Math.abs(P.y - y) - 0.4);
      if (d < maxD && (!best || d < best.d)) best = { k, s: Math.min(s, pc.len), d };
    }
  });
  return best;
}
// move a position by d metres along the vehicle's own forward direction; stops at dead ends
// pick(k, e): another way than the one the switch is set to (looking for a way), or null
export function move(net, pos, d, pick = null) {
  let { k, s, dir } = pos, blocked = false, moved = 0;
  if (!d) return { pos: { k, s, dir }, moved: 0, blocked: false };
  const sg = Math.sign(d);
  let rem = d * dir;
  for (let guard = 0; guard < 20; guard++) {
    const pc = net.pcs[k], ns = s + rem;
    if (ns >= 0 && ns <= pc.len) { s = ns; moved += Math.abs(rem); break; }
    const end = ns > pc.len ? 1 : 0, over = end ? ns - pc.len : -ns;
    moved += Math.abs(rem) - over;
    const L = (pick && pc.alt && pc.alt[end] && pick(k, end)) || pc.link[end];
    if (!L) { s = end ? pc.len : 0; blocked = true; break; }
    k = L.k;
    const m = L.e === 0 ? 1 : -1;            // direction of travel on the new piece
    s = L.e === 0 ? 0 : net.pcs[k].len;
    dir = m * sg; rem = over * m;
  }
  return { pos: { k, s, dir }, moved, blocked };
}
export function posPoint(net, pos) {
  const P = pointAt(net.pcs[pos.k].p, pos.s);
  return { x: P.x, y: P.y, z: P.z, yaw: pos.dir > 0 ? P.yaw : P.yaw + Math.PI };
}

// ---- runtime: vehicles on the net ----
const loadOf = (L) => { let s = 0; for (const k in L || {}) s += L[k]; return s; };

export class Rails {
  // targets(): dump targets [{ x, y, z, r, load, cap }] (hoppers, the drop pit, lift platforms)
  // feeders(near): places where material drops onto the track [{ x, y, z }] (silo, hopper, belt end …); near(x, y, z) -> is there track?
  constructor(game, targets = () => [], feeders = () => []) { this.game = game; this.targets = targets; this.feeders = feeders; this.mem = new WeakMap(); this.net = { pcs: [] }; this.pos = new Map(); this.sig = ''; }

  vehicles() { return this.game.s.placed.filter((p) => isVehicle(p.t)); }
  sync() {
    const pl = this.game.s.placed;
    let sig = pl.length + ':'; for (const p of pl) if (isTrack(p.t)) sig += p.x + ',' + p.z + ',' + (p.len || p.a || 0) + ';';
    if (sig === this.sig) return;
    this.sig = sig; this.net = buildNet(pl);
    const old = this.pos; this.pos = new Map();
    for (const v of this.vehicles()) {
      if (!v.id) v.id = 1 + Math.floor(Math.random() * 1e9);
      if (!v.cp) v.cp = [];
      const n = nearest(this.net, v.x, v.y, v.z, 1.0);
      if (!n) continue;
      const P = pointAt(this.net.pcs[n.k].p, n.s);
      const dir = Math.cos((v.yaw || 0) - P.yaw) >= 0 ? 1 : -1;
      this.pos.set(v, { k: n.k, s: n.s, dir });
      this.apply(v);
    }
    void old;
    this.respace();
  }
  // coupled vehicles that stand closer than their length allows (saves from before the bigger locomotive) are pushed apart
  // along the track, starting at the locomotive; vehicles already far enough apart stay where they are
  respace() {
    const seen = new Set(), all = this.vehicles().filter((v) => this.pos.has(v));
    for (const start of [...all.filter((v) => v.t === 'lok'), ...all]) {
      if (seen.has(start)) continue;
      seen.add(start);
      const queue = [start];
      for (let i = 0; i < queue.length; i++) {
        const a = queue[i];
        for (const id of a.cp || []) {
          const b = this.byId(id); if (!b || seen.has(b) || !this.pos.has(b)) continue;
          seen.add(b); queue.push(b);
          this.pushApart(a, b);
        }
      }
    }
  }
  pushApart(a, b) {
    const need = gapOf(a, b), dist = () => Math.hypot(a.x - b.x, a.z - b.z);
    if (dist() >= need - 0.02) return;
    // which way along the track leads away from a?
    const q0 = this.pos.get(b), from = dist();
    let sg = 0, best = from;
    for (const s of [1, -1]) {
      const P = posPoint(this.net, move(this.net, q0, s * 0.1).pos), d = Math.hypot(a.x - P.x, a.z - P.z);
      if (d > best + 1e-4) { best = d; sg = s; }
    }
    let q = q0;
    for (let i = 0; sg && i < 60 && dist() < need; i++) {
      const r = move(this.net, q, sg * 0.02); if (r.blocked) break;
      // a curve or switch of direction: keep going the way that still increases the distance
      const before = dist(); q = r.pos; this.pos.set(b, q); this.apply(b);
      if (dist() < before - 1e-3) break;
    }
  }
  apply(v) { const q = this.pos.get(v); if (!q) return; const P = posPoint(this.net, q); v.x = Math.round(P.x * 1000) / 1000; v.y = Math.round(P.y * 1000) / 1000; v.z = Math.round(P.z * 1000) / 1000; v.yaw = Math.round(P.yaw * 1000) / 1000; }
  onTrack(v) { return this.pos.has(v); }
  byId(id) { return this.vehicles().find((v) => v.id === id); }
  consist(v) {
    const out = [v], seen = new Set([v]);
    for (let i = 0; i < out.length; i++) for (const id of out[i].cp || []) { const w = this.byId(id); if (w && !seen.has(w)) { seen.add(w); out.push(w); } }
    return out;
  }
  fwd(v) { return [Math.sin(v.yaw), Math.cos(v.yaw)]; }
  signs(lead, train) {
    const sign = new Map([[lead, 1]]), queue = [lead];
    while (queue.length) {
      const a = queue.shift(), fa = this.fwd(a);
      for (const id of a.cp || []) {
        const b = this.byId(id); if (!b || sign.has(b) || !train.includes(b)) continue;
        const fb = this.fwd(b); sign.set(b, sign.get(a) * (fa[0] * fb[0] + fa[1] * fb[1] >= 0 ? 1 : -1)); queue.push(b);
      }
    }
    return sign;
  }
  // move a whole coupled train by d (in `lead`'s forward direction); bumping into another vehicle couples it
  moveConsist(lead, d) {
    if (!this.pos.has(lead)) return { moved: 0, blocked: true };
    const train = this.consist(lead).filter((v) => this.pos.has(v));
    const others = this.vehicles().filter((v) => !train.includes(v) && this.pos.has(v));
    let done = 0, blocked = false;
    // each vehicle's facing relative to the lead, compared link by link (neighbours are < 2 m apart,
    // so even in a curve their headings never differ by more than ~55°)
    const sign = this.signs(lead, train);
    const steps = Math.max(1, Math.ceil(Math.abs(d) / 0.05)), sd = d / steps;
    for (let i = 0; i < steps; i++) {
      const save = train.map((v) => [v, this.pos.get(v), v.x, v.y, v.z, v.yaw]);
      let hit = false; const cross = [];
      for (const v of train) {
        const q0 = this.pos.get(v), r = move(this.net, q0, sd * (sign.get(v) || 1));
        if (r.pos.k !== q0.k && this.net.switches.length) cross.push([q0.k, r.pos.k]);
        const e0 = this.endDist(q0), e1 = this.endDist(r.pos);
        if (r.blocked || (e1 < 0.9 && e1 < e0 - 1e-6)) hit = true; // buffer: vehicles stop before the last sleeper
        this.pos.set(v, r.pos); this.apply(v);
      }
      let bump = null;
      for (const v of train) for (const w of others) { const D = Math.hypot(v.x - w.x, v.z - w.z); if (D >= gapOf(v, w) - 0.01 || Math.abs(v.y - w.y) >= 1) continue;
        // on the other way of a switch or on a crossing track they do not couple; they only stop when they would touch (0.5.343)
        if (!this.net.switches.length || this.sameLine(v, w)) bump = [v, w]; else if (D < 1.15) hit = true; }
      if (hit || bump) {
        for (const [v, q, x, y, z, yaw] of save) { this.pos.set(v, q); v.x = x; v.y = y; v.z = z; v.yaw = yaw; }
        if (bump) this.couple(bump[0], bump[1]);
        blocked = true; break;
      }
      for (const [a, b] of cross) for (const sw of this.net.switches) if (sw.k === b) { const i = sw.alts.findIndex((q) => q.k === a); if (i >= 0 && i !== sw.i) this.throwTo(sw, i); } // coming out of a branch: the train moves the switch itself
      done += Math.abs(sd);
    }
    return { moved: done, blocked };
  }
  // is w the next vehicle on the same line as v?
  sameLine(v, w) {
    const q0 = this.pos.get(v), far = gapOf(v, w) + 0.3;
    for (const sg of [1, -1]) { let q = q0; for (let d = 0; d < far; d += 0.15) { const r = move(this.net, q, sg * 0.15); q = r.pos; const P = posPoint(this.net, q); if (Math.hypot(P.x - w.x, P.z - w.z) < 0.3) return true; if (r.blocked) break; } }
    return false;
  }
  // ---- switches (0.5.343) ----
  throwTo(sw, i) { setWay(this.net, sw, i); this.game.emit && this.game.emit({ type: 'switch', sw }); }
  trains() { const seen = new Set(), out = []; for (const v of this.vehicles()) if (!seen.has(v)) { const t = this.consist(v); t.forEach((w) => seen.add(w)); out.push(t); } return out; }
  // by hand or by the loco: 'busy' while a train stands on it
  throwSwitch(sw, i = (sw.i + 1) % sw.alts.length) { if (i === sw.i) return ''; if (onSwitch(sw, this.trains())) return 'busy'; this.throwTo(sw, i); return ''; }
  switchNear(x, y, z, r) { let b = null, bd = r; for (const sw of this.net.switches) { const P = leverAt(sw), d = Math.min(Math.hypot(P.x - x, P.z - z), Math.hypot(sw.x - x, sw.z - z)); if (d < bd && Math.abs(sw.y - y) < 1.6) { bd = d; b = sw; } } return b; }
  // the switch in front of the cart you push (you come from its toe), up to r metres ahead
  switchAhead(v, dir, r = 7) {
    let q = this.pos.get(v); if (!q) return null;
    for (let d = 0; d < r; d += 0.2) { const n = move(this.net, q, dir * 0.2); if (n.blocked) return null; if (n.pos.k !== q.k) { const sw = this.net.switches.find((w) => w.k === q.k && w.alts.some((a) => a.k === n.pos.k)); if (sw) return sw; } q = n.pos; }
    return null;
  }
  endDist(q) {
    const pc = this.net.pcs[q.k]; let d = Infinity;
    if (!pc.link[0]) d = Math.min(d, q.s);
    if (!pc.link[1]) d = Math.min(d, pc.len - q.s);
    return d;
  }
  couple(a, b) {
    if (!a.cp) a.cp = []; if (!b.cp) b.cp = [];
    if (!a.cp.includes(b.id)) a.cp.push(b.id);
    if (!b.cp.includes(a.id)) b.cp.push(a.id);
    this.game.emit && this.game.emit({ type: 'coupled' });
  }
  uncouple(v) {
    for (const id of v.cp || []) { const w = this.byId(id); if (w) w.cp = (w.cp || []).filter((x) => x !== v.id); }
    v.cp = [];
  }
  // 0.5.272: the loco brakes for you: do you stand on the track right in front of the train? (game.player.on: only the real game has a player)
  playerAhead(v, d) {
    const P = this.game.player; if (!P || !P.on || !d) return false;
    const train = this.consist(v).filter((w) => this.pos.has(w)), sign = this.signs(v, train);
    for (const w of train) {
      const f = this.fwd(w), s = Math.sign(d) * (sign.get(w) || 1), dx = P.x - w.x, dz = P.z - w.z, dy = P.y - w.y;
      const on = (dx * f[0] + dz * f[1]) * s, side = Math.abs(dx * f[1] - dz * f[0]), half = w.big ? 1.4 : w.t === 'lok' ? 1.25 : 0.95;
      if (on > 0.2 && on < half + 0.9 && side < 0.75 && dy > -0.8 && dy < 1.1) return true;
    }
    return false;
  }
  locoMove(v, d) { v.hold = this.playerAhead(v, d); return v.hold ? { moved: 0, blocked: false } : this.moveConsist(v, d); }
  // where can this cart tip its load? (full = also count places that have no room left)
  dumpTarget(v, extra = 0, full = false) {
    let best = null, bd = 99;
    for (const T of this.targets()) {
      const d = Math.hypot(T.x - v.x, T.z - v.z);
      if (d < (T.r || 2.05) + extra && Math.abs(T.y - v.y) < 1.4 && d < bd && (full || loadOf(T.load) < T.cap - 0.5)) { bd = d; best = T; }
    }
    return best;
  }
  dump(v, kg, T = this.dumpTarget(v)) {
    if (!T || !v.load) return 0;
    const have = loadOf(v.load), room = T.cap - loadOf(T.load), amt = Math.min(kg, have, room);
    if (amt <= 0) return 0;
    if (this.onTip) this.onTip(v, { ...v.load }, T); // (the picture: render/mulde.js)
    this.tipped = { pit: !!T.pit, mats: {} };   // what the last tipping brought (for the message)
    for (const m in v.load) {
      const part = amt * v.load[m] / have; this.tipped.mats[m] = part;
      T.load[m] = Math.round(((T.load[m] || 0) + part) * 1000) / 1000;
      v.load[m] = Math.round((v.load[m] - part) * 1000) / 1000;
      if (v.load[m] <= 0.001) delete v.load[m];
    }
    if (T.fed) T.fed(amt);
    if (this.game && this.game.s) { const s = this.game.s, pl = s.placed; if (v.big) work(s, 'big', amt); if (T.pit) { if (pl.filter((p) => p.t === 'lore').length >= 2) work(s, 'cart2', amt); if (trackMetres(s) >= 25) work(s, 'cart25', amt); } }   // (0.5.358)
    return amt;
  }

  // ---- locomotive automation ----
  toggleLoco(v) {
    v.on = !v.on;
    if (v.on) {
      // drive away from the carts (the loco pulls); with carts on both sides: its own forward
      const f = this.fwd(v);
      const ahead = this.consist(v).some((w) => w !== v && (w.x - v.x) * f[0] + (w.z - v.z) * f[1] > 0.2);
      const behind = this.consist(v).some((w) => w !== v && (w.x - v.x) * f[0] + (w.z - v.z) * f[1] < -0.2);
      v.go = ahead && !behind ? -1 : 1;
      v.st = 'wait'; v.idle = 0; v.last = -1; v.lp = null; v.short = 0; this.mem.delete(v); // (a loading point near the train is found again)
    } else v.st = 'off';
    return v.on;
  }
  // carts of the train, the one furthest ahead in the direction of the loaded trip first
  frontFirst(v, train) {
    const ends = train.filter((w) => train.filter((q) => (w.cp || []).includes(q.id)).length <= 1), seq = [], seen = new Set();
    let w = ends[0] || v;
    while (w) { seen.add(w); seq.push(w); const c = w; w = train.find((q) => !seen.has(q) && (c.cp || []).includes(q.id)); }
    const k = seq.indexOf(v), n = seq[k + 1] || seq[k - 1];
    if (n) { // is the neighbour ahead of the loco?
      const f = this.fwd(v), ahead = ((n.x - v.x) * f[0] + (n.z - v.z) * f[1]) * v.go > 0;
      if (ahead === (seq[k + 1] === n)) seq.reverse();
    }
    return seq.filter((q) => q.t === 'lore');
  }
  // signed way along the track (in w's own forward direction) until w stands at P, or null
  wayTo(w, P, max = 200) { const r = this.way(w, P, max); return r && r.d; }
  // the same with the switches that have to be set for it: { d, set: [{ p, e, to }] } (all ways are tried, at most 16)
  way(w, P, max = 200) {
    if (!this.net.switches.length) { const d = this.wayOn(w, P, max); return d === null ? null : { d, set: [] }; }
    const N = this.net, todo = [new Map()]; let best = null;
    for (let n = 0; n < todo.length && n < 16; n++) {
      const R = todo[n], met = [], d = this.wayOn(w, P, max, (k, e) => { const id = k * 2 + e; if (!met.includes(id)) met.push(id); return R.get(id) || null; });
      for (const id of met) if (!R.has(id)) { const k = id >> 1, e = id & 1, L = N.pcs[k].link[e]; for (const a of N.pcs[k].alt[e]) if (a.k !== L.k) { const Q = new Map(R); for (const o of met) if (o !== id && !Q.has(o) && met.indexOf(o) < met.indexOf(id)) Q.set(o, N.pcs[o >> 1].link[o & 1]); Q.set(id, a); todo.push(Q); } }
      if (d !== null && (!best || Math.abs(d) < Math.abs(best.d) - 0.05)) best = { d, set: [...R].map(([id, a]) => ({ p: N.pcs[id >> 1].p, e: id & 1, to: N.pcs[a.k].p })) };
    }
    return best;
  }
  wayOn(w, P, max, pick = null) {
    const q0 = this.pos.get(w); if (!q0) return null;
    const off = (q) => { const c = posPoint(this.net, q); return Math.abs(c.y - P.y) > 1.6 ? 9 : Math.hypot(c.x - P.x, c.z - P.z); };
    let best = null;
    for (const sg of [1, -1]) {
      let q = q0, near = null;
      for (let d = 0; d <= max; d += 0.2) {
        const e = off(q); if (e < 1 && (!near || e < near.e)) near = { e, d }; else if (near && e > near.e + 0.3) break;
        const r = move(this.net, q, sg * 0.2, pick); if (r.blocked) break; q = r.pos;
      }
      if (!near) continue;
      for (const h of [0.1, 0.05, 0.02]) for (const t of [-h, h]) { const d = near.d + t; if (d < 0) continue; const e = off(move(this.net, q0, sg * d, pick).pos); if (e < near.e) near = { e, d }; }
      if (!best || near.d < Math.abs(best)) best = sg * near.d;
    }
    return best;
  }
  byTrack(x, y, z) {
    for (const pc of this.net.pcs) {
      if (Math.abs(pc.p.x - x) > pc.len + 1 || Math.abs(pc.p.z - z) > pc.len + 1) continue;
      for (let s = 0; s <= pc.len + 0.19; s += 0.2) { const P = pointAt(pc.p, Math.min(s, pc.len)); if (Math.hypot(P.x - x, P.z - z) < 0.95 && P.y - y < 1 && y - P.y < 1.35) return true; }
    }
    return false;
  }
  // the loading point of this train: remembered (v.lp) as long as something still feeds there, otherwise the nearest one on its track
  loadPoint(v, M, carts) {
    if (!M.f || (M.ft -= M.dt) <= 0) { M.ft = 1; M.f = this.feeders((x, y, z) => this.byTrack(x, y, z)); }
    if (!M.f.length) return null;
    if (v.lp) { const k = M.f.find((P) => Math.hypot(P.x - v.lp[0], P.z - v.lp[2]) < 0.6); if (k) return k; v.lp = null; M.skip.clear(); M.job = null; }
    let best = null;
    for (const P of M.f) {
      const near = Math.min(...carts.map((w) => Math.hypot(w.x - P.x, w.z - P.z)));
      const d = near < 1 ? near : Math.abs(this.wayTo(carts[0], P) ?? 1e9); if (d < 1e8 && (!best || d < best.d)) best = { P, d };
    }
    if (best) v.lp = [best.P.x, best.P.y, best.P.z];
    return best && best.P;
  }
  // order the loco to put cart w under P; way in the loco's own forward direction
  jobFor(v, train, w, P) { const r = this.way(w, P); return r === null ? null : { w, rem: r.d * (this.signs(v, train).get(w) || 1), set: r.set }; }
  drive(v, M, speed, dt) {
    const J = M.job; for (const q of J.set || []) { const sw = this.net.switches.find((n) => this.net.pcs[n.k].p === q.p && n.e === q.e), i = sw ? sw.alts.findIndex((a) => this.net.pcs[a.k].p === q.to) : -1; if (i >= 0 && i !== sw.i && this.consist(v).some((w) => Math.hypot(w.x - sw.x, w.z - sw.z) < 7)) this.throwSwitch(sw, i); } // the loco sets the switches on its way back
    const d = Math.sign(J.rem) * Math.min(Math.abs(J.rem), speed * dt), r = this.locoMove(v, d);
    J.rem -= Math.sign(d) * r.moved;
    return r.blocked ? 'blocked' : Math.abs(J.rem) < 0.01 ? 'there' : 'driving';
  }
  tick(dt) {
    this.sync();
    for (const v of this.vehicles()) {
      if (v.t !== 'lok') continue; if (v.hold) v.hold = false; if (!v.on) continue;
      if (!this.pos.has(v)) { v.st = 'noTrack'; continue; }
      const train = this.consist(v), carts0 = train.filter((w) => w.t === 'lore');
      if (!carts0.length) { v.st = 'noCart'; continue; }
      // 0.5.273: several running locos in one train (they met on the same track): the first one drives, the others pull along.
      // Before, each followed its own plan and two trains together carried less than one.
      const lead = train.filter((w) => w.t === 'lok' && w.on).sort((a, b) => this.game.s.placed.indexOf(a) - this.game.s.placed.indexOf(b))[0];
      if (lead !== v) { v.st = 'assist'; continue; }
      if (v.st === 'assist') { v.st = 'wait'; v.idle = 0; v.last = -1; v.lp = null; this.mem.delete(v); }
      const load = carts0.reduce((a, w) => a + loadOf(w.load), 0), cap = carts0.reduce((a, w) => a + capOfCart(w), 0);
      let M = this.mem.get(v); if (!M || M.n !== train.length) { this.mem.set(v, M = { n: train.length, skip: new Set(), job: null, chg: false, f: null, ft: 0 }); }
      M.dt = dt;
      if (v.st === 'wait' || v.st === 'noPower' || v.st === 'lowPower' || v.st === 'noCart' || v.st === 'noTrack') {
        if (Math.abs(load - v.last) > 0.01) { v.idle = 0; v.last = load; } else v.idle += dt;
        // the battery loco charges somewhere during its stop (needs power there, 8 kW)
        const g = this.game.powerUse ? this.game.powerUse(v, v.x, v.y, v.z, 8) : true; if (g) M.chg = true;
        const no = !g && !M.chg ? (this.game.power && this.game.power.fail === 'lowPower' ? 'lowPower' : 'noPower') : null;
        v.st = no || 'wait';
        // 0.5.250: at a loading point every cart gets its turn, the one furthest ahead first
        const carts = this.frontFirst(v, train), P = this.loadPoint(v, M, carts);
        let ready = load >= cap * 0.95;
        if (P) {
          if (M.job) {
            const r = this.drive(v, M, RAIL.shuntSpeed, dt); v.idle = 0;
            if (r === 'driving') continue;
            if (r === 'blocked') { M.skip.add(M.job.w.id); v.short = Math.max(v.short || 0, Math.ceil(Math.abs(M.job.rem) + 0.05)); }
            M.job = null; continue;
          }
          const open = carts.filter((w) => !M.skip.has(w.id) && loadOf(w.load) < capOfCart(w) * 0.99);
          if (open.length) {
            const J = this.jobFor(v, train, open[0], P);
            if (!J) M.skip.add(open[0].id); else if (Math.abs(J.rem) > 0.12) { M.job = J; continue; }
          }
          ready = !open.length && load > 0.5;
        }
        if (ready || (load > 0.5 && v.idle >= RAIL.waitIdle)) {
          if (!M.chg) { v.st = no || 'noPower'; continue; }
          if (!M.skip.size) v.short = 0;
          v.st = 'go'; M.job = null;
        }
      } else if (v.st === 'go' || v.st === 'back') {
        let r;
        if (v.st === 'back') {
          if (M.job === null && v.lp) { // straight back to the loading point, not to the end of the track
            M.skip.clear(); v.short = 0; const carts = this.frontFirst(v, train), P = this.loadPoint(v, M, carts), J = P && this.jobFor(v, train, carts[0], P);
            M.job = J && J.rem * v.go < 0 ? J : false;
          }
          if (M.job) { const q = this.drive(v, M, RAIL.locoSpeed, dt); r = { blocked: q !== 'driving' }; if (q === 'blocked') { M.skip.add(M.job.w.id); v.short = Math.ceil(Math.abs(M.job.rem) + 0.05); } }
          else r = this.locoMove(v, -v.go * RAIL.locoSpeed * dt);
        } else r = this.locoMove(v, v.go * RAIL.locoSpeed * dt);
        if (r.blocked) { if (v.st === 'go') { v.st = 'unload'; v.idle = 0; } else { v.st = 'wait'; v.idle = 0; v.last = -1; M.job = null; M.chg = false; } }
      } else if (v.st === 'unload' || v.st === 'noTarget' || v.st === 'targetFull') {
        // tipping point: a hopper / lift / drop pit next to any vehicle of the train takes every cart's load
        let moved = 0, T = null;
        for (const w of train) { T = this.dumpTarget(w, 0.7); if (T) break; }
        if (!T) { v.st = load <= 0.01 ? 'back' : train.some((w) => this.dumpTarget(w, 0.7, true)) ? 'targetFull' : 'noTarget'; M.job = null; continue; } // waits at the end until a hopper/lift/drop pit is there
        v.st = 'unload';
        for (const w of carts0) moved += this.dump(w, RAIL.dumpRate * dt, T); work(this.game.s, 'loco', moved);
        v.idle = moved > 0 ? 0 : v.idle + dt;
        if (load <= 0.01 || v.idle > 4) { v.st = 'back'; M.job = null; }
      }
    }
  }
}
export const railLoad = loadOf;
// the lever of a switch stands beside its point, on the side the branch does not go to
export function leverAt(sw) { const s = sw.alts.reduce((a, q) => a + q.side, 0) > 0 ? -1 : 1; return { x: sw.x + s * Math.cos(sw.yaw) * 1.0 - Math.sin(sw.yaw) * 0.25, y: sw.y, z: sw.z - s * Math.sin(sw.yaw) * 1.0 - Math.cos(sw.yaw) * 0.25, side: s }; }

// all track pieces connected to the piece at placed-index i (for removing a whole line)
export function connectedTrack(placed, i) {
  const net = buildNet(placed), k0 = net.pcs.findIndex((pc) => pc.i === i);
  if (k0 < 0) return [i];
  const seen = new Set([k0]), q = [k0];
  while (q.length) { const k = q.shift(); for (const L of [...net.pcs[k].link, ...(net.pcs[k].alt || []).flatMap((a) => a || [])]) if (L && !seen.has(L.k)) { seen.add(L.k); q.push(L.k); } }
  return [...seen].map((k) => net.pcs[k].i);
}

// ---- free routes (today): from a point with heading through a target point ----
// one leg = optional curve (radius RAIL.routeR, turning towards the target) + a straight to the target.
// J: { x, y, z }, out: heading (null = free: straight towards T). Returns [{ t, x, z, yaw, len | r, a }] (no heights yet) or { err }
export function railLeg(J, out, T, R = RAIL.routeR) {
  const dx = T.x - J.x, dz = T.z - J.z, D = Math.hypot(dx, dz);
  if (D < 0.8) return { err: 'tooShort' };
  if (out === null || out === undefined) return [{ t: 'gleis', x: J.x, z: J.z, yaw: Math.atan2(dx, dz), len: D }];
  const f = dx * Math.sin(out) + dz * Math.cos(out), l = dx * Math.cos(out) - dz * Math.sin(out);
  if (Math.abs(l) < 0.05 && f > 0) return [{ t: 'gleis', x: J.x, z: J.z, yaw: out, len: f }];
  const sg = l >= 0 ? 1 : -1;
  // centre of the turning circle; target must lie outside it
  const cx = J.x + sg * R * Math.cos(out), cz = J.z - sg * R * Math.sin(out);
  if (Math.hypot(T.x - cx, T.z - cz) < R + 0.3) return { err: 'tooClose' };
  // turn until the heading points at the target (cross product changes sign)
  const at = (phi) => pointAt({ t: 'gleis_kurve', x: J.x, y: 0, z: J.z, yaw: out, r: R, a: sg * phi }, R * phi);
  const cross = (phi) => { const P = at(phi), hx = Math.sin(P.yaw), hz = Math.cos(P.yaw); return (hx * (T.z - P.z) - hz * (T.x - P.x)) * sg; };
  let lo = 0, hi = null, prev = cross(1e-4);
  for (let phi = 0.02; phi < 2 * Math.PI; phi += 0.02) { const c = cross(phi); if ((c > 0) !== (prev > 0)) { lo = phi - 0.02; hi = phi; break; } prev = c; }
  if (hi === null) return { err: 'tooClose' };
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if ((cross(m) > 0) === (cross(lo) > 0)) lo = m; else hi = m; }
  const phi = (lo + hi) / 2, E = at(phi), rest = Math.hypot(T.x - E.x, T.z - E.z);
  if (phi > Math.PI * 1.01) return { err: 'tooClose' };
  const out2 = [{ t: 'gleis_kurve', x: J.x, z: J.z, yaw: out, r: R, a: sg * phi }];
  if (rest > 0.05) out2.push({ t: 'gleis', x: E.x, z: E.z, yaw: E.yaw, len: rest });
  return out2;
}

// Route that ends exactly at an open track end E (arriving in its direction, so the joint is straight):
// curve – straight – curve with radius R (a Dubins path). J/out = start and heading (out null = free start).
// E.out = heading away from the old track there; we arrive heading E.out + π. Returns pieces like railLeg or { err }.
export function railLegTo(J, out, E, R = RAIL.routeR) {
  const h2 = E.out + Math.PI, TAU = 2 * Math.PI;
  const norm = (a) => ((a % TAU) + TAU) % TAU;
  if (Math.hypot(E.x - J.x, E.z - J.z) < 0.8) return { err: 'tooShort' };
  const outs = out === null || out === undefined ? Array.from({ length: 24 }, (_, i) => i * TAU / 24) : [out];
  let best = null;
  for (const o of outs) for (const s1 of [1, -1]) for (const s2 of [1, -1]) {
    const c2x = E.x + s2 * R * Math.cos(h2), c2z = E.z - s2 * R * Math.sin(h2);
    const at = (phi) => (phi < 1e-6 ? { x: J.x, z: J.z, yaw: o } : pointAt({ t: 'gleis_kurve', x: J.x, y: 0, z: J.z, yaw: o, r: R, a: s1 * phi }, R * phi));
    const g = (phi) => { const P = at(phi), hx = Math.sin(P.yaw), hz = Math.cos(P.yaw), tx = c2x - s2 * R * Math.cos(P.yaw), tz = c2z + s2 * R * Math.sin(P.yaw); return { v: hx * (tz - P.z) - hz * (tx - P.x), f: hx * (tx - P.x) + hz * (tz - P.z), P }; };
    const roots = [];
    let prev = g(0);
    if (Math.abs(prev.v) < 1e-3) roots.push(0);
    for (let phi = 0.02; phi <= Math.PI * 1.05; phi += 0.02) {
      const c = g(phi);
      if ((c.v > 0) !== (prev.v > 0)) { let lo = phi - 0.02, hi = phi; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if ((g(m).v > 0) === (g(lo).v > 0)) lo = m; else hi = m; } roots.push((lo + hi) / 2); }
      prev = c;
    }
    for (const phi1 of roots) {
      const r = g(phi1); if (r.f < -0.02) continue;
      const phi2 = norm(s2 * (h2 - r.P.yaw)), p2 = phi2 > TAU - 0.01 ? 0 : phi2;
      if (p2 > Math.PI * 1.05) continue;
      const total = R * phi1 + Math.max(0, r.f) + R * p2;
      if (!best || total < best.total) best = { total, o, s1, s2, phi1, f: Math.max(0, r.f), P: r.P, phi2: p2 };
    }
  }
  if (!best) return { err: 'tooClose' };
  const pcs = [];
  if (best.phi1 > 0.01) pcs.push({ t: 'gleis_kurve', x: J.x, z: J.z, yaw: best.o, r: R, a: best.s1 * best.phi1 });
  const A = best.phi1 > 0.01 ? best.P : { x: J.x, z: J.z, yaw: best.o };
  if (best.f > 0.05) pcs.push({ t: 'gleis', x: A.x, z: A.z, yaw: A.yaw, len: best.f });
  const B = { x: A.x + Math.sin(A.yaw) * best.f, z: A.z + Math.cos(A.yaw) * best.f };
  if (best.phi2 > 0.01) pcs.push({ t: 'gleis_kurve', x: B.x, z: B.z, yaw: A.yaw, r: R, a: best.s2 * best.phi2 });
  if (!pcs.length) return { err: 'tooShort' };
  return pcs;
}
