// Material flow for the automation: hopper → belts → (sieve) → lift → belt → Annahme (drop pit at the buyer, sells at once).
// Pure logic (no rendering), runs on the placed objects in the game state, so it is saved automatically.
// Every node has a buffer `p.load` {material: kg}. Connections are found by proximity: a node's output
// point must be close to the next node's input point.
import { work } from './betrieb.js';
import { bechPowerY } from './netz.js';
import { addHeap, endRoom } from './haufen.js';
import { pointAt as railPoint, pieceLen as railLen, isTrack } from './rails.js';
import { DEMAND } from './power.js';
import { BeltMotors } from './bandmotor.js';
import { isSrad, sradSpec, sradRate, sradOut } from './srad.js';

export const LOGI = { splitWait: 50, ofenWait: 45,
  hopperCap: 400, beltCap: 60, sieveCap: 200, pitCap: 5000, tbmCap: 600, becherCap: 200,
  beltSpeed: 1.2,   // m/s the rubber runs: that long material really travels (0.5.232), the same as what is seen (bandfluss.js)
  mul: 1,           // belt motors of the running game (set every tick): a stronger belt also carries a thicker layer
  beltRate: 30,     // kg/s a belt moves (Julian, 01.01.2027: everything that carries twice as strong; a spade alone digs 22 kg/s)
  sieveRate: 36,    // kg/s a sieve processes
  crushRate: 30,    // kg/s a stone crusher processes (as much as a belt brings, 0.5.273)
  pressRate: 30,    // kg/s a gravel press takes (as much as a belt brings, 0.5.370)
  steilRate: 24,    // kg/s a steep (cleated) belt moves
  junctionRate: 120, // kg/s a merger / splitter passes (× belt motors, like the belts)
  becherRate: 44,   // kg/s a bucket elevator lifts (needs power)
  liftCap: [400, 800, 2000, 5000], // platform load by lift drive level
};

// host rock / bulk material that the sieve throws out
export const BULK = new Set(['erde', 'lehm', 'feldstein', 'sand', 'kies', 'sandstein', 'schiefer', 'kalkstein', 'erzgestein', 'quarzgestein', 'granit', 'basalt', 'mantelgestein', 'kernschlacke']);

// tunnel excavator (0.5.111): speed in m/s of tunnel, dig step in m, kg per step, cutter radius / reach, outlet 'rear' m behind the centre
export const BAGGER = { speed: 0.2, step: 0.5, kgStep: 90, R: 1.45, cut: 1.8, reach: 2.0, rear: 1.6, cap: 600, maxLen: 200, beltPer: 40 };

const sum = (L) => { let s = 0; for (const k in L) s += L[k]; return s; };
const r3 = (v) => Math.round(v * 1000) / 1000;
const dirOf = (p) => [Math.sin(p.yaw), Math.cos(p.yaw)];

// input / output points of a node (world coordinates)
export function ports(p) {
  const [dx, dz] = dirOf(p);
  switch (p.t) {
    // hopper: round mouth on top takes from every side (belts, steep belts, elevator heads, TBM …), one outlet at the front
    // p.top (0.5.141): built since then – filled from above only, belts end well over the mouth; older ones keep their low mouth
    case 'trichter': if (p.top) return { in: { x: p.x, y: p.y + HOPPER_TOP, z: p.z, r: HOPPER_REACH, top: true }, out: { x: p.x + dx * 0.9, y: p.y, z: p.z + dz * 0.9 } };
      return { in: { x: p.x, y: p.y + 0.5, z: p.z, r: HOPPER_REACH }, out: { x: p.x + dx * 0.9, y: p.y, z: p.z + dz * 0.9 } };
    case 'band': { const hh = (p.h || 0) / 2, hl = (p.len || 2) / 2; return { in: { x: p.x - dx * hl, y: p.y - hh, z: p.z - dz * hl }, out: { x: p.x + dx * hl, y: p.y + hh, z: p.z + dz * hl } }; }
    // merger (0.5.109): round mouth takes belts from every side, one outlet at the front
    case 'zusammen': return { in: { x: p.x, y: p.y + 0.3, z: p.z, r: MERGE_REACH }, out: { x: p.x + dx * 0.9, y: p.y, z: p.z + dz * 0.9 } };
    // splitter (0.5.109): input at the back, outlets straight on and to the right
    case 'teiler': return { in: { x: p.x - dx * 0.9, y: p.y, z: p.z - dz * 0.9 }, out: { x: p.x + dx * 0.9, y: p.y, z: p.z + dz * 0.9 }, R: { x: p.x + dz * 0.9, y: p.y, z: p.z - dx * 0.9 } };
    // silo with p.top: open on top, unloads straight down in its middle – onto a belt or into carts standing underneath
    case 'lager': if (p.top) return { in: { x: p.x, y: p.y + LAGER_TOP, z: p.z, r: 1.3, top: true }, out: { x: p.x, y: p.y, z: p.z } };
      return { in: { x: p.x, y: p.y + 0.4, z: p.z, r: LAGER_REACH }, out: { x: p.x + dx * 1.4, y: p.y, z: p.z + dz * 1.4 } };
    case 'ofen1': case 'ofen2': case 'ofen3': return { in: { x: p.x - dx * 1.2, y: p.y, z: p.z - dz * 1.2 }, out: { x: p.x + dx * 1.2, y: p.y, z: p.z + dz * 1.2 } };
    case 'sieb': return { in: { x: p.x - dx * 0.8, y: p.y, z: p.z - dz * 0.8 }, out: { x: p.x + dx * 0.8, y: p.y, z: p.z + dz * 0.8 }, R: { x: p.x + dz * 0.95, y: p.y, z: p.z - dx * 0.95 } };
    case 'brecher': case 'kiespresse': return { in: { x: p.x - dx * 0.95, y: p.y, z: p.z - dz * 0.95 }, out: { x: p.x + dx * 0.95, y: p.y, z: p.z + dz * 0.95 } };
    case 'sortierer2': case 'sortierer3': {
      const P = { in: { x: p.x - dx * 0.9, y: p.y, z: p.z - dz * 0.9 }, out: { x: p.x + dx * 0.9, y: p.y, z: p.z + dz * 0.9 }, R: { x: p.x + dz * 0.9, y: p.y, z: p.z - dx * 0.9 } };
      if (p.t === 'sortierer3') P.L = { x: p.x - dz * 0.9, y: p.y, z: p.z + dx * 0.9 };
      return P;
    }
    case 'generator': return { in: { x: p.x, y: p.y, z: p.z, r: 1.0 } };
    // clearing machine: no inlet (it takes heaps from the ground), outlet at the front
    case 'raeumer': return { out: { x: p.x + dx * 1.0, y: p.y + 0.1, z: p.z + dz * 1.0 } };
    // Annahme (drop pit at the buyer): takes material from every side over its whole grate
    case 'abwurf': return { in: { x: p.x, y: p.y, z: p.z, r: PIT_REACH } };
    // the TBM's built-in vertical conveyor brings the yield up to where it started – a belt takes it from there
    case 'tbm': { const ox = p.ox ?? p.x, oy = p.oy ?? p.y, oz = p.oz ?? p.z; return { out: { x: ox + dx * 2.56, y: oy, z: oz + dz * 2.56 } }; }
    // the excavator drops its yield out of the rear onto whatever belt lies there (its own belt, or one you laid)
    case 'bagger': return { out: { x: p.x - dx * BAGGER.rear, y: p.y, z: p.z - dz * BAGGER.rear } };
    // bucket-wheel excavator: its own conveyor brings the yield up to the rim of the field
    case 'srad_a': case 'srad_b': return p.two ? { out: sradOut(p), R: sradOut(p, 1) } : { out: sradOut(p) };
    case 'lore': return { in: { x: p.x, y: p.y, z: p.z, r: 1.0, up: CART.up } };
    // bucket elevator: fed at the foot from behind, unloads at the top 1.15 m in front of the shaft (p.len = height in m)
    case 'becherwerk': return { in: { x: p.x - dx * 1.1, y: p.y, z: p.z - dz * 1.1 }, out: { x: p.x + dx * 1.15, y: p.y + (p.len || 3), z: p.z + dz * 1.15 } };
    default: return {};
  }
}
// storage silo (0.5.110): big round mouth, outlet at the front
export const LAGER_REACH = 1.5, LAGER_DOCK = 1.1, LAGER_TOP = 3.2;
// smelting furnaces (0.5.110): ore → bars. A furnace collects ore and only melts when a full charge of ONE ore is there
// (100 kg ore → 80 kg bars); it melts for `time` s and needs power while it does. Several furnaces side by side add up.
export const OFEN = {
  ofen1: { cap: 1000, charge: 100, time: 120, kw: 4 },
  ofen2: { cap: 2500, charge: 250, time: 150, kw: 10 },
  ofen3: { cap: 6000, charge: 600, time: 180, kw: 25 },
};
export const BAR_YIELD = 0.8, POOR = { raseneisen: 0.25, malachit: 0.3 };   // kg of bars per kg of ore; the poor ores near the surface give little (0.5.278)
export const barYield = (ore) => POOR[ore] || BAR_YIELD;
export const SMELT = { eisenerz: 'eisenbarren', kupfererz: 'kupferbarren', zinnerz: 'zinnbarren', bleierz: 'bleibarren', zinkerz: 'zinkbarren', nickelerz: 'nickelbarren', silbererz: 'silberbarren', golderz: 'goldbarren', platin: 'platinbarren', raseneisen: 'eisenbarren', malachit: 'kupferbarren' };
export const BARS = new Set(Object.values(SMELT));
// carts are filled over their rim (0.5.302): a belt built to a track climbs `belt` m above it, a hopper that feeds a track stands `hopper` m higher; up = an outlet may lie this far above the rails
export const CART = { belt: 0.85, hopper: 1.1, lifts: [1.1, 0.8], up: 1.35 };
export const MERGE_REACH = 1.1, MERGE_DOCK = 0.8; // merger mouth: belts end 0.8 m from its centre
export const HOPPER_TOP = 0.9, TOP_DOCK = 0.45; // mouth height of hoppers filled from above; belts to them end 0.45 m before the middle
// lift: the winch stands behind the tower (local +z), a belt never leaves towards it – it takes the nearer side instead
export function liftDockDir(yaw, ux, uz) {
  const c = Math.cos(yaw), s = Math.sin(yaw), lx = ux * c - uz * s, lz = ux * s + uz * c;
  if (lz < 0.707) return [ux, uz];
  const side = lx < 0 ? -1 : 1;
  return [side * c, -side * s];
}
// 0.5.331: a belt that runs past beside a hopper and merely ends near it does not feed it: it has to point at the mouth (within 0.9 m of its middle).
// Whatever ends right over the mouth counts from every side.
export function aims(p, key, q, o) {
  if (p.t !== 'band' || key !== 'out' || q.t !== 'trichter') return true;
  const x = q.x - o.x, z = q.z - o.z; if (x * x + z * z < 0.7 * 0.7) return true;
  const [dx, dz] = dirOf(p); return x * dx + z * dz > 0 && Math.abs(x * dz - z * dx) < 0.9;
}
export const HOPPER_REACH = 1.25, HOPPER_DOCK = 0.8; // an output ending within 1.25 m of the hopper centre drops into its mouth; belts built to it stop 0.8 m short
export const PIT_REACH = 2.0;   // a belt/output ending within 2 m of the pit centre drops onto its grate
export const PIT_DOCK = 0.8;    // docked belts end 0.8 m from the centre, over the grate
export const beltLength = (p) => Math.hypot(p.len || 2, p.h || 0); // metres along the belt
export const beltCapOf = (p) => LOGI.beltCap * beltLength(p) / 2 * LOGI.mul;
export const capOf = (p) => ({ trichter: LOGI.hopperCap, band: p.t === 'band' ? beltCapOf(p) : 0, sieb: LOGI.sieveCap, abwurf: LOGI.pitCap, tbm: LOGI.tbmCap, bagger: BAGGER.cap, srad_a: isSrad(p.t) ? sradSpec(p).cap : 0, srad_b: isSrad(p.t) ? sradSpec(p).cap : 0, becherwerk: LOGI.becherCap, raeumer: RAEUMER.cap, lore: p.big ? 2000 : 500, brecher: 150, kiespresse: 150, sortierer2: 100, sortierer3: 100, zusammen: 100, teiler: 100, lager: 5000, ofen1: OFEN.ofen1.cap, ofen2: OFEN.ofen2.cap, ofen3: OFEN.ofen3.cap }[p.t] || 0);
// clearing machine (0.5.210): draws the heaps within `reach` into its own buffer and hands them to the belt at its front; works at belt speed x `rate`
export const RAEUMER = { rate: 50, reach: 4.2, cap: 150 };
// the bucket elevator also takes heaps lying within `reach` of its foot (0.5.212): no extra power, its own rate and 200 kg buffer
export const BECHER_PICK = { reach: 3.0 };
export const MACHINES = new Set(['brecher', 'kiespresse', 'sortierer2', 'sortierer3', 'becherwerk']);
// stone crusher: what it gets out of a host rock (share of the mass); sand and gravel become crushed stone
export const CRUSH = {
  // (0.5.273: richer, a crusher in the line is worth about 10 to 20 % in every rock)
  sandstein: [['quarz', 0.012]], schiefer: [['kohle', 0.15]], kalkstein: [['kupfererz', 0.08]], erzgestein: [['eisenerz', 0.12], ['zinnerz', 0.04]],
  quarzgestein: [['quarz', 0.08], ['silbererz', 0.02]], granit: [['golderz', 0.015]], basalt: [['schwefel', 0.05], ['obsidian', 0.03]],
  mantelgestein: [['platin', 0.01]], kernschlacke: [['magmakristall', 0.007]],
};
export const TO_GRAVEL = new Set(['sand', 'kies']);   // (0.5.284: no longer soil and clay, that was money for nothing)
export function crush(load) {
  const out = {};
  const add = (m, k) => { if (k > 0) out[m] = r3((out[m] || 0) + k); };
  for (const m in load) {
    const k = load[m];
    if (TO_GRAVEL.has(m)) { add('schotter', k); continue; }
    let rest = k;
    for (const [ore, f] of CRUSH[m] || []) { add(ore, k * f); rest -= k * f; }
    add(m, rest);
  }
  return out;
}

// gravel press (0.5.370): plain stone becomes the same mass of gravel. Ore-bearing host rock and everything else passes unchanged, so nothing valuable is lost
export const PRESS = new Set(['feldstein', 'sandstein', 'schiefer', 'kalkstein', 'granit', 'basalt']);
export const pressed = (m) => (PRESS.has(m) ? 'kies' : m);

// sell a load at the full price (no fee) – only the Annahme does this; returns the sold kg
export function autoSell(game, load) {
  const s = game.s;
  let total = 0, kg = 0; const mats = { ...load };
  for (const m in load) {
    const e = load[m] * game.sellPrice(m); total += e; kg += load[m];
    if (m === 'kernmetall') s.stats.coreSold = r3((s.stats.coreSold || 0) + load[m]);
    if (game.recordSale) game.recordSale(m, load[m], e, true);
  }
  for (const m in load) delete load[m];
  if (kg <= 0) return 0;
  total = Math.round(total * 100) / 100;
  s.money = Math.round((s.money + total) * 100) / 100;
  s.stats.soldKg = r3(s.stats.soldKg + kg); s.stats.earned = Math.round((s.stats.earned + total) * 100) / 100;
  game.emit({ type: 'autoSold', total, kg, mats });
  return kg;
}

export class Logistics {
  // lifts(): [{ p, y (platform rel. to top), bottom, target, auto }]
  constructor(game, lifts) { this.game = game; this.lifts = () => this._lifts || lifts(); // (looked up once per tick, 0.5.255)
    this.sellT = 0; this.passed = new WeakMap(); this.lastMove = new WeakMap(); this.flow = new Map();
    this.clock = 0; this.way = new WeakMap(); // belt piece → what is on its way (see onTheWay)
    this.motors = new BeltMotors(game, this); this.rolling = new Set(); this.fed = new Set(); } // belts whose load is still travelling / that got something this tick

  nodes() {
    const N = this.game.s.placed.filter((p) => ['trichter', 'band', 'sieb', 'abwurf', 'tbm', 'bagger', 'srad_a', 'srad_b', 'lore', 'raeumer', 'brecher', 'kiespresse', 'sortierer2', 'sortierer3', 'generator', 'becherwerk', 'zusammen', 'teiler', 'lager', 'ofen1', 'ofen2', 'ofen3'].includes(p.t));
    if (this.game.pits && this.game.pits.length) N.push(...this.game.pits); else if (this.game.pit) N.push(this.game.pit); // the fixed drop pits at the buyer (not placed objects)
    return N;
  }
  // belts whose input lies at the top of a lift: the lift unloads onto them
  liftBelt(L, nodes) {
    let best = null, bd = 2.4;
    for (const q of nodes) {
      if (q.t !== 'band' && q.t !== 'abwurf') continue;
      const i = (this._ctx && this._ctx.nodes === nodes ? this._ctx.pc.get(q) || ports(q) : ports(q)).in, d = Math.hypot(i.x - L.p.x, i.z - L.p.z);
      if (d < (q.t === 'abwurf' ? PIT_REACH + 1.4 : bd) && Math.abs(i.y - L.p.y) < 1.2 && (!best || d < best.d)) best = { node: q, d };
    }
    return best;
  }

  // 0.5.186: for the duration of one tick every node's ports are built once and its input points sit in a coarse grid,
  // so targetOf only looks at the few inputs near an output instead of every node (was quadratic). Nothing is kept
  // between ticks: moving parts (cart, excavator, TBM, wheel excavator) and new/removed parts are always current.
  _index(nodes) {
    const CELL = 2.5, pc = new Map(), grid = new Map(); let maxR = 0;
    nodes.forEach((q, qi) => {
      const P = ports(q); pc.set(q, P); const pi = P.in; if (!pi) return;
      (pi.alt ? [pi, pi.alt] : [pi]).forEach((i, ii) => {
        maxR = Math.max(maxR, i.r || 0);
        const k = Math.floor(i.x / CELL) * 65536 + Math.floor(i.z / CELL), e = { q, qi, i, ii };
        const a = grid.get(k); if (a) a.push(e); else grid.set(k, [e]);
      });
    });
    return { nodes, pc, grid, CELL, ok: maxR < CELL };
  }
  // where does a node deliver to? → { node } or { lift } or null
  targetOf(p, nodes, key = 'out') {
    // the loading hopper of a sole: its bucket belt goes up into the bunker at the head of that shaft
    if (p.shaft && p.sole) { const top = key === 'out' && nodes.find((q) => q.shaft === p.shaft && q.t === 'trichter' && !q.sole); return top ? { node: top } : null; }
    const cx = this._ctx && this._ctx.nodes === nodes ? this._ctx : null;
    const PO = cx ? (q) => cx.pc.get(q) || ports(q) : ports;
    const o = PO(p)[key]; if (!o) return null;
    let best = null, bd = 0.95;
    if (cx && cx.ok) {
      // same rule as the plain loop below: nearest input that reaches, ties go to the earlier node / input
      const gx = Math.floor(o.x / cx.CELL), gz = Math.floor(o.z / cx.CELL); let bi = 0, bj = 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const list = cx.grid.get((gx + a) * 65536 + gz + b); if (!list) continue;
        for (const e of list) {
          if (e.q === p) continue;
          const i = e.i, d = Math.hypot(i.x - o.x, i.z - o.z), r = i.r || bd;
          if (d < r && aims(p, key, e.q, o) && (i.top ? o.y > i.y - 0.35 && o.y < i.y + 2 : i.y - o.y < 0.8 && o.y - i.y < (i.up || 0.8)) && (!best || d < best.d || (d === best.d && (e.qi < bi || (e.qi === bi && e.ii < bj))))) { best = { node: e.q, d }; bi = e.qi; bj = e.ii; }
        }
      }
    } else
    for (const q of nodes) {
      if (q === p) continue;
      const pi = PO(q).in; if (!pi) continue;
      for (const i of pi.alt ? [pi, pi.alt] : [pi]) {
        const d = Math.hypot(i.x - o.x, i.z - o.z), r = i.r || bd;
        if (d < r && aims(p, key, q, o) && (i.top ? o.y > i.y - 0.35 && o.y < i.y + 2 : i.y - o.y < 0.8 && o.y - i.y < (i.up || 0.8)) && d < (best ? best.d : 99)) best = { node: q, d };
      }
    }
    if (best) return best;
    // the excavator moves on: its outlet drops onto any point of a belt that lies under the rear of the machine
    if (p.t === 'bagger' && key === 'out') {
      for (const q of nodes) {
        if (q.t !== 'band' || q.steil) continue;
        const Q = PO(q), A = Q.in, E = Q.out, vx = E.x - A.x, vz = E.z - A.z, l2 = vx * vx + vz * vz;
        if (l2 < 0.01) continue;
        const t = ((o.x - A.x) * vx + (o.z - A.z) * vz) / l2; if (t < -0.05 || t > 1.05) continue;
        const tt = Math.max(0, Math.min(1, t)), d = Math.hypot(A.x + vx * tt - o.x, A.z + vz * tt - o.z), yAt = A.y + (E.y - A.y) * tt;
        if (d < 0.7 && Math.abs(yAt - o.y) < 0.8 && (!best || d < best.d)) best = { node: q, d, mid: true };
      }
      if (best) return best;
    }
    // a hopper's outlet may drop onto any point of a belt (not onto one that feeds the hopper itself)
    if ((p.t === 'trichter' || (p.t === 'lager' && p.top)) && key === 'out') {
      for (const q of nodes) {
        if (q.t !== 'band') continue;
        const Q = PO(q), A = Q.in, E = Q.out, vx = E.x - A.x, vz = E.z - A.z, l2 = vx * vx + vz * vz;
        if (l2 < 0.01 || Math.abs(E.y - A.y) > 0.7 * Math.sqrt(l2)) continue;       // steep belts take no side feeding
        if (p.t === 'trichter' && Math.hypot(E.x - p.x, E.z - p.z) < HOPPER_REACH + 0.15 && aims(q, 'out', p, E)) continue;      // that belt delivers into this hopper
        const t = ((o.x - A.x) * vx + (o.z - A.z) * vz) / l2; if (t < 0 || t > 1) continue;
        const d = Math.hypot(A.x + vx * t - o.x, A.z + vz * t - o.z), yAt = A.y + (E.y - A.y) * t;
        if (d < 0.6 && Math.abs(yAt - o.y) < 0.6 && (!best || d < best.d)) best = { node: q, d, mid: true };
      }
      if (best) return best;
    }
    // lift platform: output point over/at the platform at its current height
    const dual = this.game.liftDual && this.game.liftDual();
    for (const L of this.lifts()) {
      const d = Math.hypot(L.p.x - o.x, L.p.z - o.z);
      if (d < 1.15 && Math.abs(L.p.y + L.y - o.y) < 0.7) return { lift: L };
      // second cage: waits at the loading level while the first one is at the top
      if (dual && d < 1.15 && L.fedAt !== undefined && L.fedAt < -0.05 && L.target === null && L.y > -0.05 && Math.abs(L.p.y + L.fedAt - o.y) < 0.7) return { lift: L, cage2: true };
    }
    return null;
  }

  // hand material from p to a target (node / lift / generator), optionally filtered and transformed on the way
  deliver(p, tgt, rate, filter, transform, as) {
    if (tgt.lift && tgt.cage2) {
      const L = tgt.lift; if (!L.p.load2) L.p.load2 = {};
      const k = this.move(p.load, L.p.load2, this.liftCap(L), rate, filter, as);
      if (k > 0) L.lastFeed2 = 0;
      return k;
    }
    if (tgt.lift) {
      const k = this.move(p.load, tgt.lift.p.load, this.liftCap(tgt.lift), rate, filter, as);
      if (k > 0) { tgt.lift.fedAt = tgt.lift.y; tgt.lift.lastFeed = 0; }
      return k;
    }
    const q = tgt.node;
    if (q.t === 'generator') {
      // a generator only takes coal, straight into its tank
      const tmp = {}, k = this.move(p.load, tmp, 50 - (q.fuel || 0), rate, (m) => m === 'kohle' && (!filter || filter(m)));
      if (k > 0) q.fuel = r3((q.fuel || 0) + k);
      return k;
    }
    if (OFEN[q.t]) { const f0 = filter; filter = (m) => !!SMELT[m] && (!f0 || f0(m)); } // a furnace only takes ore it can melt
    if (!transform) return this.move(p.load, q.load, capOf(q), rate, filter, as);
    const tmp = {}, k = this.move(p.load, tmp, capOf(q) - sum(q.load), rate, filter);
    const out = transform(tmp); for (const m in out) q.load[m] = r3((q.load[m] || 0) + out[m]);
    return k;
  }
  /* 0.5.232: material travels along a belt at the speed you see. Whatever lands on a piece (from a machine, a shovel, a barrow …)
     becomes a parcel that reaches its end after length / beltSpeed seconds; only what has arrived may be handed on.
     p.load stays the total, so nothing else has to know. Not saved: after loading, what lies on a belt counts as arrived. */
  onTheWay(p) {
    let w = this.way.get(p);
    if (!w) {
      w = { ready: {}, transit: {}, known: {}, list: [], src: Object.create(p) }; w.src.load = w.ready; this.way.set(p, w);
      for (const m in p.load) { w.ready[m] = p.load[m]; w.known[m] = p.load[m]; }
      return w;
    }
    const { ready, transit, known, list } = w; let add = null;
    for (const m in known) if (known[m] > 0 && p.load[m] === undefined) { this._lost(w, m, known[m]); known[m] = 0; }
    for (const m in p.load) { const d = p.load[m] - (known[m] || 0); if (d > 1e-6) (add || (add = {}))[m] = d; else if (d < -1e-6) this._lost(w, m, -d); }
    if (add) {
      this.fed.add(p);
      const at = this.clock + beltLength(p) / LOGI.beltSpeed, last = list[list.length - 1];
      const q = last && at - last.at < 0.1 ? last : { at, load: {} }; if (q !== last) list.push(q); // (parcels of a tenth of a second are fine enough)
      for (const m in add) { q.load[m] = (q.load[m] || 0) + add[m]; transit[m] = (transit[m] || 0) + add[m]; }
    }
    let k = 0; while (k < list.length && list[k].at <= this.clock + 1e-9) { const q = list[k++].load; for (const m in q) { ready[m] = r3((ready[m] || 0) + q[m]); transit[m] -= q[m]; } }
    if (k) { list.splice(0, k); if (!list.length) for (const m in transit) transit[m] = 0; }
    return w;
  }
  // somebody took material off the belt: first what has arrived, then what came last
  _lost(w, m, kg) {
    w.dirty = true;
    const a = Math.min(kg, w.ready[m] || 0); if (a > 0) { w.ready[m] -= a; if (w.ready[m] < 5e-4) delete w.ready[m]; kg -= a; }
    for (let i = w.list.length - 1; i >= 0 && kg > 1e-9; i--) { const q = w.list[i].load, b = Math.min(kg, q[m] || 0); if (b > 0) { q[m] -= b; w.transit[m] -= b; kg -= b; } }
  }
  // after handing on: the total on the piece is what still waits at its end plus what is on its way
  _settle(p, w) {
    w.dirty = false;
    for (const m in p.load) { const v = r3((w.ready[m] || 0) + (w.transit[m] || 0)); if (v > 5e-4) p.load[m] = w.known[m] = v; else { delete p.load[m]; w.known[m] = 0; } }
  }
  // where material drops onto a track (loading points of the locomotive): outlets near track that feed nothing but carts
  feeders(near) {
    const nodes = this.nodes().filter((q) => q.t !== 'lore'), out = [];
    for (const p of nodes) {
      if (p.t === 'abwurf' || p.t === 'generator' || (p.shut && (p.t === 'trichter' || p.t === 'lager'))) continue;
      const P = ports(p); for (const key of ['out', 'R', 'L']) { const o = P[key]; if (o && near(o.x, o.y, o.z) && !this.targetOf(p, nodes, key)) out.push({ x: o.x, y: o.y, z: o.z }); }
    }
    return out;
  }
  // does this belt end over a track with carts on it? then it waits for the next cart instead of tipping onto the rails (0.5.250)
  waitsForCart(p) {
    if (!this._wfc) this._wfc = new WeakMap();
    const c = this._wfc.get(p); if (c && this.clock - c.t < 1) return c.v;
    const o = ports(p).out, pl = this.game.s.placed; let v = false;
    if (pl.some((q) => q.t === 'lore')) for (const q of pl) {
      if (!isTrack(q.t) || Math.hypot(q.x - o.x, q.z - o.z) > railLen(q) + 1.5) continue;
      const L = railLen(q); for (let s = 0; s <= L + 0.01 && !v; s += 0.25) { const a = railPoint(q, Math.min(s, L)); v = Math.hypot(a.x - o.x, a.z - o.z) < 0.95 && a.y - o.y < 0.8 && o.y - a.y < CART.up; }
      if (v) break;
    }
    this._wfc.set(p, { t: this.clock, v }); return v;
  }
  // (at: another place than the end of p; quiet = no message)
  dropEnd(p, rate, at = null, filter = null) {
    const g = this.game, s = g.s, o = at || ports(p).out, fy = g.world && g.world.floorY ? g.world.floorY(o.x, o.y, o.z) : null, y = fy === null || fy === undefined ? o.y : fy;
    if (this.lifts().some((L) => Math.hypot(L.p.x - o.x, L.p.z - o.z) < 3)) return 0;   // ends at a shaft: the lift finds it itself
    const room = endRoom(s, o.x, y, o.z, filter ? null : p.load); if (room <= 0.01) return 0;
    const tmp = {}, k = this.move(p.load, tmp, room, rate, filter);
    if (k > 0) { const h = addHeap(s, o.x, y, o.z, tmp); if (g.emit && h) g.emit({ type: 'beltDrop', p, heap: h.id, kg: k }); }
    return k;
  }
  // furnace: waits for a full charge of one ore, then melts it (needs power while melting)
  smelt(p, dt) {
    const M = OFEN[p.t]; if (!p.load) p.load = {};
    if (!p.melt) {
      let best = null, bk = 0;
      for (const m in p.load) if (SMELT[m] && p.load[m] >= M.charge && p.load[m] > bk) { best = m; bk = p.load[m]; }
      // the buffer is almost full and no ore has a full charge: melt the biggest heap anyway (min. 10 kg), so nothing jams
      if (!best && sum(p.load) >= M.cap * 0.95) for (const m in p.load) if (SMELT[m] && p.load[m] >= 10 && p.load[m] > bk) { best = m; bk = p.load[m]; }
      // 0.5.288: no full charge comes together for a while: it melts what is there (min. 10 kg, takes accordingly less time)
      if (best) p.ruht = 0; else { let k = null; for (const m in p.load) if (SMELT[m] && p.load[m] >= 10 && (!k || p.load[m] > p.load[k])) k = m; p.ruht = k ? (p.ruht || 0) + dt : 0; if (p.ruht >= LOGI.ofenWait) { best = k; p.ruht = 0; } }
      if (!best) { p.st = undefined; return; } // (nothing to melt: it asks for no power)
      const amt = Math.min(p.load[best], M.charge);
      p.load[best] = r3(p.load[best] - amt); if (p.load[best] <= 0.0005) delete p.load[best];
      p.melt = { m: best, kg: amt, left: M.time * amt / M.charge };
    }
    const ok = this.game.powerUse ? this.game.powerUse(p, p.x, p.y, p.z, M.kw) : {};
    if (!ok) { p.st = this.game.power ? this.game.power.fail : 'noPower'; return; }
    p.st = 'run';
    p.melt.left -= dt;
    if (p.melt.left <= 0) {
      const bar = SMELT[p.melt.m], out = r3(p.melt.kg * barYield(p.melt.m));
      p.load[bar] = r3((p.load[bar] || 0) + out);
      if (this.game.s.stats) { if (!this.game.s.stats.found) this.game.s.stats.found = {}; this.game.s.stats.found[bar] = 1; }
      { const T = this.game.s.today; if (T) T.bars = Math.round(((T.bars || 0) + out / 1000) * 1000) / 1000; } work(this.game.s, 'bars', out);
      this.game.emit({ type: 'smelted', mat: bar, kg: out });
      p.melt = null; p.st = undefined;
    }
  }
  // nothing has left this piece for 3 s (a full machine that still passes material on is working, not jammed; 0.5.252)
  jammed(p) { return this.clock - (this.lastMove.get(p) ?? -9) > 3; }
  beltMul() { return [1, 2, 4, 8][this.game.beltLevel ? this.game.beltLevel() : 0]; }
  // a belt without power stands still, with too little it runs slower (0.5.318)
  mulOf(p) { return this.beltMul() * (p.t === 'band' ? this.motors.part(p) : 1); }
  // a belt was turned round (0.5.314): what lies on it keeps its place and now travels back to the other end
  flip(p) {
    const w = this.way && this.way.get(p); if (!w) return; const T = beltLength(p) / LOGI.beltSpeed;
    const list = w.list.map((q) => ({ at: this.clock + Math.max(0, T - Math.max(0, q.at - this.clock)), load: q.load })).reverse(), at = { at: this.clock + T, load: {} };
    for (const m in w.ready) if (w.ready[m] > 0) { at.load[m] = w.ready[m]; w.transit[m] = (w.transit[m] || 0) + w.ready[m]; w.ready[m] = 0; }
    w.list.splice(0, w.list.length, ...list, ...(Object.keys(at.load).length ? [at] : []));
  }
  // electric continuous drive (0.5.109): +50 % load while the lift has power
  liftCap(L) { return LOGI.liftCap[this.game.liftLevel ? this.game.liftLevel() : 0] * (L && this.game.liftElectric && this.game.liftElectric() && L.epow !== false ? 1.5 : 1); }
  liftWait(L) { return this.game.liftElectric && this.game.liftElectric() && L.epow !== false ? 2 : 6; }

  // move a share of `from` into `to` (up to `kg`, respecting capacity); returns moved kg
  move(from, to, cap, kg, filter, as) { // as: what a material becomes on the way (gravel press), the mass stays
    let room = cap - sum(to); if (room <= 0.0005) return 0;
    let total = 0;
    let have = 0; for (const m in from) if (!filter || filter(m)) have += from[m];
    if (have <= 0) return 0;
    const amount = Math.min(kg, room, have);
    for (const m in from) {
      if (filter && !filter(m)) continue;
      const k = r3(Math.min(from[m], amount * (from[m] / have)));
      if (k <= 0) continue;
      from[m] = r3(from[m] - k); if (from[m] <= 0.0005) delete from[m];
      const n = as ? as(m) : m; to[n] = r3((to[n] || 0) + k); total += k;
    }
    return total;
  }

  tick(dt) {
    const nodes = this.nodes();
    this._ctx = this.noIndex ? null : this._index(nodes); this._lifts = this.lifts();
    try { return this._tick(dt, nodes); } finally { this._ctx = null; this._lifts = null; }
  }
  _tick(dt, nodes) {
    const s = this.game.s;
    this.clock += dt; LOGI.mul = this.beltMul(); this.flow.clear(); this.rolling.clear(); this.fed.clear();
    for (const p of nodes) if (!p.load) p.load = {};
    for (const L of this.lifts()) {
      if (!L.p.load) L.p.load = {};
      // electric drive: draws power only while moving or carrying a load; optimistic while idle
      if (this.game.liftElectric && this.game.liftElectric() && this.game.powerUse) {
        const busy = L.target !== null || sum(L.p.load) > 0 || sum(L.p.load2 || {}) > 0;
        L.epow = busy ? !!this.game.powerUse(L.p, L.p.x, L.p.y, L.p.z, DEMAND.aufzug) : (L.epow !== false);
      } else L.epow = false;
    }
    // the order rotates every tick, so several feeders share a hopper's room fairly (nobody starves)
    const rot = nodes.length > 1 ? (this._rot = ((this._rot || 0) + 1) % nodes.length) : 0;
    const order = rot ? nodes.slice(rot).concat(nodes.slice(0, rot)) : nodes;
    for (const p of order) {
      if (p.t === 'abwurf' || p.t === 'lore' || p.t === 'generator') continue;
      const tgt = this.targetOf(p, nodes);
      p.out = tgt ? (tgt.node ? 'node' : 'lift') : null;
      if (OFEN[p.t]) this.smelt(p, dt);
      const way = p.t === 'band' ? this.onTheWay(p) : null, run = way ? this.motors.part(p) : 1;
      if (way && run < 1) for (const q of way.list) q.at += dt * (1 - run); // what lies on a slow or standing belt does not travel on by itself
      if (sum(p.load) <= 0) continue;
      if (way && !(run > 0)) { if (way.dirty || this.fed.has(p)) this._settle(p, way); continue; } // no power
      if (way && way.list.length) this.rolling.add(p);
      if (way && sum(way.ready) <= 0) { if (way.dirty || this.fed.has(p)) this._settle(p, way); continue; } // still on its way
      if ((p.t === 'trichter' || p.t === 'lager') && p.shut) continue; // gate closed: hopper / silo only collects
      let rate = (p.t === 'zusammen' || p.t === 'teiler' || p.t === 'lager' ? LOGI.junctionRate : p.t === 'sieb' ? LOGI.sieveRate : p.t === 'becherwerk' ? LOGI.becherRate : p.steil ? LOGI.steilRate : LOGI.beltRate) * this.mulOf(p) * dt;
      if (isSrad(p.t)) rate = sradRate(p) * 1.3 * dt; // its own wide conveyor, independent of the belt motors
      // machines need power (a little coal per tonne)
      let gen = null;
      if (MACHINES.has(p.t)) {
        // the power cable of an elevator arrives at the surface: at the head in a shaft, at the foot in the open
        gen = this.game.powerUse ? this.game.powerUse(p, p.x, p.t === 'becherwerk' ? bechPowerY(p, this.game.world.depthAt ? p.y + this.game.world.depthAt(p.x, p.y, p.z) : 1e9) : p.y, p.z, DEMAND[p.t]) : {};
        if (!gen) { p.st = this.game.power.fail; continue; }
        p.st = 'run';
        if (p.t === 'brecher') rate = LOGI.crushRate * this.beltMul() * dt;
        else if (p.t === 'kiespresse') rate = LOGI.pressRate * this.beltMul() * dt;
      }
      if (p.shaft && p.sole) { // the bucket belt in the shaft needs power
        if (!tgt) continue;
        rate = LOGI.becherRate * this.beltMul() * dt;
        if (this.game.powerUse && !this.game.powerUse(p, p.x, p.y, p.z, DEMAND.becherwerk)) { p.st = this.game.power.fail; continue; }
        p.st = 'run';
      }
      if (p.t === 'raeumer') rate = RAEUMER.rate * this.beltMul() * dt;
      let moved = 0, main = null; if (way || p.t === 'becherwerk') { const have = way ? way.ready : p.load; for (const m in have) if (main === null || have[m] > have[main]) main = m; }
      if (p.t === 'sieb') {
        // bulk material goes out of the side chute (to a crusher, belt …) – with nothing there it piles up next to it (0.5.257);
        // once that heap is full the rest is thrown away, so the line never stops because of it
        const side = this.targetOf(p, nodes, 'R'), sumOf = () => Object.values(p.load).reduce((a, b) => a + b, 0), had = sumOf();
        p.side = side ? 'node' : null;
        if (side) moved += this.deliver(p, side, rate, (m) => BULK.has(m));
        else { const R = ports(p).R; this.dropEnd(p, Infinity, { x: R.x + Math.cos(p.yaw) * 1.1, y: R.y, z: R.z - Math.sin(p.yaw) * 1.1 }, (m) => BULK.has(m)); let bulk = 0; for (const m in p.load) if (BULK.has(m)) { bulk += p.load[m]; delete p.load[m]; } if (bulk) p.sieved = r3((p.sieved || 0) + bulk); }
        if (tgt) moved += this.deliver(p, tgt, rate, (m) => !BULK.has(m));
        work(s, 'sift', had - sumOf());   // everything it has sorted, also what piles up beside it (task, 0.5.359)
      } else if (p.t === 'teiler') {
        // splitter: mode 0 = alternate 50/50, 1 = straight on only, 2 = side only, 3 = ticked materials to the side, rest straight
        const tr = this.targetOf(p, nodes, 'R'), mode = p.mode || 0;
        p.sides = [false, !!tr];
        if (mode === 1) { if (tgt) moved += this.deliver(p, tgt, rate); }
        else if (mode === 2) { if (tr) moved += this.deliver(p, tr, rate); }
        else if (mode === 4) {
          // overflow: everything goes straight on; only what the straight outlet cannot take (full, missing) goes to the side
          const k = tgt ? this.deliver(p, tgt, rate) : 0; moved += k;
          if (tr && rate - k > 0.0001) moved += this.deliver(p, tr, rate - k);
        } else if (mode === 3) {
          const R = new Set((p.sel || {}).R || []);
          const kr = tr ? this.deliver(p, tr, rate, (m) => R.has(m)) : 0; moved += kr; if (kr > 0.0001 || !p.sideAt || p.sideAt > this.clock) p.sideAt = this.clock;
          if (tgt) moved += this.deliver(p, tgt, rate, (m) => !R.has(m));
          // the side has not taken anything for 3 s (furnace or generator full): before the belt jams, the rest goes straight on (0.5.278)
          let w = 0; for (const m in p.load) if (R.has(m)) w += p.load[m];
          if (tgt && w > LOGI.splitWait && this.clock - p.sideAt > 3) moved += this.deliver(p, tgt, Math.min(rate, w - LOGI.splitWait), (m) => R.has(m));
        } else {
          // 50/50: each outlet gets half; what one cannot take (full or missing) goes to the other
          p.flip = !p.flip;
          const first = p.flip ? tr : tgt, second = p.flip ? tgt : tr;
          if (first && second) { const k = first ? this.deliver(p, first, rate / 2) : 0; moved += k + this.deliver(p, second, rate - k); }
          else if (first || second) moved += this.deliver(p, first || second, rate);
        }
      } else if (p.two) {
        // the fast excavator has two outlets: half each, what one cannot take goes to the other
        const tr = this.targetOf(p, nodes, 'R'); p.flip = !p.flip; p.sides = [false, !!tr];
        const a = p.flip ? tr : tgt, b = p.flip ? tgt : tr;
        if (a && b) { let k = this.deliver(p, a, rate / 2); k += this.deliver(p, b, rate - k); if (rate - k > 0.0001) k += this.deliver(p, a, rate - k); moved += k; }
        else if (a || b) moved += this.deliver(p, a || b, rate);
      } else if (p.t === 'sortierer2' || p.t === 'sortierer3') {
        // ticked materials leave at the side(s), everything else goes straight on
        const sel = p.sel || {}, L = new Set(sel.L || []), R = new Set(sel.R || []);
        const tl = p.t === 'sortierer3' ? this.targetOf(p, nodes, 'L') : null, tr = this.targetOf(p, nodes, 'R');
        p.sides = [!!tl, !!tr];
        if (tl) moved += this.deliver(p, tl, rate, (m) => L.has(m));
        if (tr) moved += this.deliver(p, tr, rate, (m) => R.has(m) && !L.has(m));
        if (tgt) moved += this.deliver(p, tgt, rate, (m) => !L.has(m) && !R.has(m));
      } else if (OFEN[p.t]) {
        if (tgt) moved = this.deliver(p, tgt, rate, (m) => BARS.has(m));
      } else if (tgt) {
        moved = this.deliver(way ? way.src : p, tgt, rate, null, p.t === 'brecher' ? (L) => { let n = 0; for (const m in L) if (CRUSH[m] || TO_GRAVEL.has(m)) n += L[m]; work(s, 'crush', n); return crush(L); } : null, p.t === 'kiespresse' ? pressed : null);
      }
      // open end of a belt: the load falls to the ground and piles up (up to HEAP.beltCap, then the belt backs up as before)
      if (p.t === 'band' && !tgt && moved === 0 && !p.steil && !this.waitsForCart(p)) moved += this.dropEnd(way.src, rate);
      // nor does the excavator's: without a belt at the rim its yield piles up there, then its buffer fills and it stops (0.5.257)
      if (isSrad(p.t) && !tgt && !(p.two && p.sides[1])) { moved += this.dropEnd(p, rate); if (p.two) moved += this.dropEnd(p, rate, ports(p).R); }
      if (way) { this._settle(p, way); if (moved <= 0) this.rolling.delete(p); } // (what has arrived cannot get off: it backs up)
      if (moved > 0 && p.t === 'band' && tgt && tgt.node && tgt.node.t === 'abwurf') this.beltFed = true;
      if (moved > 0) { // what it does counts for the tasks (0.5.358)
        const sole = p.shaft && p.sole; if (p.t === 'trichter' && !p.shaft) work(s, 'hopper', moved); if (sole || p.t === 'becherwerk' || (p.steil && p.h > 0)) work(s, 'up', moved); if (sole) work(s, 'winch', moved); if (p.t === 'teiler' || p.t === 'zusammen') work(s, 'split', moved); if (p.t === 'lager') work(s, 'silo', moved); if (p.t === 'sortierer2' || p.t === 'sortierer3') work(s, 'sort', moved);
      }
      if (moved > 0) { this.lastMove.set(p, this.clock); this.flow.set(p, moved / dt); if (main) this.passed.set(p, main); }
    }
    this.motors.tick(dt, nodes);
    // a full hopper warns once (again only after it has emptied to 80 %)
    if (!this.fullW) this.fullW = new WeakSet();
    for (const p of nodes) {
      if (p.t !== 'trichter' && !(p.t === 'lager' && (p.shut || this.fullW.has(p)))) continue;
      const f = sum(p.load) / capOf(p);
      if (f >= 0.995 && !this.fullW.has(p)) { this.fullW.add(p); this.game.emit({ type: 'hopperFull', x: p.x, y: p.y, z: p.z, shut: !!p.shut, t: p.t }); }
      else if (f < 0.8) this.fullW.delete(p);
    }
    // lifts: unload at the top onto a belt that starts next to the shaft
    for (const L of this.lifts()) {
      L.lastFeed = (L.lastFeed ?? 99) + dt; L.lastFeed2 = (L.lastFeed2 ?? 99) + dt;
      if (L.y > -0.05) {
        const b = this.liftBelt(L, nodes);
        if (b && sum(L.p.load) > 0) {
          const k = this.move(L.p.load, b.node.load, capOf(b.node), LOGI.beltRate * 2 * this.beltMul() * dt);
          if (k > 0) { this.flow.set(L.p, k / dt); work(s, 'up', k); work(s, 'lift', k); if (this.game.liftLevel && this.game.liftLevel() >= 2) work(s, 'winch', k); }
        }
      }
    }
    // the Annahme sells everything it gets at the full price (checked every 2 s)
    this.sellT += dt;
    if (this.sellT >= 2) {
      this.sellT = 0;
      let kg = 0;
      for (const st of nodes) if (st.t === 'abwurf') { const k = autoSell(this.game, st.load); if (k > 0) this.game.pitN = st.n || 0; kg += k; }
      if (kg > 0) { s.stats.pitKg = r3((s.stats.pitKg || 0) + kg); if (this.beltFed) { s.stats.beltPit = 1; s.stats.beltKg = r3((s.stats.beltKg || 0) + kg); if (this.beltMul() > 1) work(s, 'motor', kg); } this.beltFed = false; this.game.goalCheck(true); } // beltPit: a belt really delivers here (goal 5)
    }
  }

  feederLevel(L) {
    let best = null;
    const outs = this.nodes().map((q) => ports(q).out).filter(Boolean);
    // track pieces ending next to the shaft: carts are tipped onto the platform there
    for (const q of this.game.s.placed) if (q.t === 'gleis' || q.t === 'gleis_kurve') for (const sv of [0, railLen(q)]) { // (both ends of the piece, however long it is; 0.5.273)
      const P = railPoint(q, sv); if (Math.hypot(L.p.x - P.x, L.p.z - P.z) < 2.6) outs.push({ x: L.p.x, y: P.y, z: L.p.z });
    }
    for (const o of outs) {
      if (Math.hypot(L.p.x - o.x, L.p.z - o.z) >= 1.15) continue;
      const rel = o.y - L.p.y;
      if (rel < -0.5 && (L.bottom === undefined || rel >= L.bottom - 0.7) && (best === null || rel < best)) best = rel;
    }
    return best;
  }
  // automatic lift: waits at the level where it is fed; goes up when full or when the feed stops,
  // unloads at the top and returns. Returns the wanted target (rel. y) or null.
  autoTarget(L, dt = 0) {
    const load = sum(L.p.load || {});
    if (L.target !== null) { L.idle = 0; return null; }
    L.idle = (L.idle || 0) + dt;
    // learn the loading level by itself: a hopper/belt/sieve/TBM whose output ends at the shaft
    if (L.fedAt === undefined) {
      const f = this.feederLevel(L); if (f !== null) L.fedAt = f;
    }
    if (L.y > -0.05) { // at the top
      // second cage: the empty cage goes down while the loaded one comes up (they swap at the end of the trip)
      if (this.game.liftDual && this.game.liftDual() && L.fedAt !== undefined && L.fedAt < -0.05) {
        const l2 = sum(L.p.load2 || {});
        if (load <= 0.01 && (l2 >= this.liftCap(L) * 0.95 || (l2 > 0 && L.lastFeed2 > this.liftWait(L)))) { L.dual = true; return L.fedAt; }
        return null;
      }
      if (load <= 0.01 && L.fedAt !== undefined && L.fedAt < -0.05) return L.fedAt; // empty → back down
      return null;
    }
    // standing empty somewhere else than at the feeder → go there
    if (load <= 0.01 && L.fedAt !== undefined && Math.abs(L.y - L.fedAt) > 0.3 && !(L.lastFeed < 3) && L.idle > 20) return L.fedAt; // after 20 s, so a player who called it can still board
    if (load >= this.liftCap(L) * 0.95 || (load > 0 && L.lastFeed > this.liftWait(L))) return 0;
    return null;
  }
}

export const loadSum = sum;
