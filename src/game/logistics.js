// Material flow for the automation: hopper → belts → (sieve) → lift → belt → Annahme (drop pit at the buyer, sells at once).
// Pure logic (no rendering), runs on the placed objects in the game state, so it is saved automatically.
// Every node has a buffer `p.load` {material: kg}. Connections are found by proximity: a node's output
// point must be close to the next node's input point.
import { addHeap, endRoom } from './haufen.js';
import { bandFeeds, carries } from './bandstrom.js';
import { pointAt as railPoint } from './rails.js';
import { DEMAND, NODE_TYPES } from './power.js';
import { isSrad, SRAD, sradOut } from './srad.js';

export const LOGI = {
  hopperCap: 400, beltCap: 30, sieveCap: 100, pitCap: 5000, tbmCap: 600, becherCap: 200,
  beltRate: 15,     // kg/s a belt moves
  sieveRate: 18,    // kg/s a sieve processes
  crushRate: 12,    // kg/s a stone crusher processes
  steilRate: 12,    // kg/s a steep (cleated) belt moves
  junctionRate: 60, // kg/s a merger / splitter passes (so it never limits a heavy-duty belt)
  heavyRate: 60,    // kg/s a heavy-duty belt moves (needs power: DEMAND.schwerband per 20 m)
  becherRate: 22,   // kg/s a bucket elevator lifts (needs power)
  liftCap: [400, 800, 2000, 5000], // platform load by lift drive level
};

// host rock / bulk material that the sieve throws out
export const BULK = new Set(['erde', 'lehm', 'feldstein', 'sand', 'kies', 'sandstein', 'schiefer', 'kalkstein', 'erzgestein', 'quarzgestein', 'granit', 'basalt', 'mantelgestein', 'kernschlacke']);

// tunnel excavator (0.5.111): speed in m/s of tunnel, dig step in m, kg per step, cutter radius / reach, outlet 'rear' m behind the centre
export const BAGGER = { speed: 0.2, step: 0.5, kgStep: 90, R: 1.45, reach: 2.0, rear: 1.6, cap: 600, maxLen: 200, beltPer: 30 };

const sum = (L) => { let s = 0; for (const k in L) s += L[k]; return s; };
const r3 = (v) => Math.round(v * 1000) / 1000;
const dirOf = (p) => [Math.sin(p.yaw), Math.cos(p.yaw)];

// input / output points of a node (world coordinates)
// 0.5.199: normal and heavy-duty belts do not connect to each other (a hopper between them does)
export const beltMismatch = (a, b) => a.t === 'band' && b.t === 'band' && !!a.heavy !== !!b.heavy;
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
    case 'brecher': return { in: { x: p.x - dx * 0.95, y: p.y, z: p.z - dz * 0.95 }, out: { x: p.x + dx * 0.95, y: p.y, z: p.z + dz * 0.95 } };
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
    case 'tbm': { const ox = p.ox ?? p.x, oy = p.oy ?? p.y, oz = p.oz ?? p.z; return { out: { x: ox + dx * 1.6, y: oy, z: oz + dz * 1.6 } }; }
    // the excavator drops its yield out of the rear onto whatever belt lies there (its own belt, or one you laid)
    case 'bagger': return { out: { x: p.x - dx * BAGGER.rear, y: p.y, z: p.z - dz * BAGGER.rear } };
    // bucket-wheel excavator: its own conveyor brings the yield up to the rim of the field
    case 'srad_a': case 'srad_b': return { out: sradOut(p) };
    case 'lore': return { in: { x: p.x, y: p.y, z: p.z, r: 1.0 } };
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
export const BAR_YIELD = 0.8;
export const SMELT = { eisenerz: 'eisenbarren', kupfererz: 'kupferbarren', zinnerz: 'zinnbarren', bleierz: 'bleibarren', zinkerz: 'zinkbarren', nickelerz: 'nickelbarren', silbererz: 'silberbarren', golderz: 'goldbarren', platin: 'platinbarren' };
export const BARS = new Set(Object.values(SMELT));
export const MERGE_REACH = 1.1, MERGE_DOCK = 0.8; // merger mouth: belts end 0.8 m from its centre
export const HOPPER_TOP = 0.9, TOP_DOCK = 0.45; // mouth height of hoppers filled from above; belts to them end 0.45 m before the middle
// lift: the winch stands behind the tower (local +z), a belt never leaves towards it – it takes the nearer side instead
export function liftDockDir(yaw, ux, uz) {
  const c = Math.cos(yaw), s = Math.sin(yaw), lx = ux * c - uz * s, lz = ux * s + uz * c;
  if (lz < 0.707) return [ux, uz];
  const side = lx < 0 ? -1 : 1;
  return [side * c, -side * s];
}
export const HOPPER_REACH = 1.25, HOPPER_DOCK = 0.8; // an output ending within 1.25 m of the hopper centre drops into its mouth; belts built to it stop 0.8 m short
export const PIT_REACH = 2.0;   // a belt/output ending within 2 m of the pit centre drops onto its grate
export const PIT_DOCK = 0.8;    // docked belts end 0.8 m from the centre, over the grate
export const capOf = (p) => ({ trichter: LOGI.hopperCap, band: LOGI.beltCap * (p.len || 2) / 2 * (p.heavy ? 4 : 1), sieb: LOGI.sieveCap, abwurf: LOGI.pitCap, tbm: LOGI.tbmCap, bagger: BAGGER.cap, srad_a: SRAD.srad_a.cap, srad_b: SRAD.srad_b.cap, becherwerk: LOGI.becherCap, raeumer: RAEUMER.cap, lore: p.big ? 2000 : 500, brecher: 150, sortierer2: 100, sortierer3: 100, zusammen: 100, teiler: 100, lager: 5000, ofen1: OFEN.ofen1.cap, ofen2: OFEN.ofen2.cap, ofen3: OFEN.ofen3.cap }[p.t] || 0);
// clearing machine (0.5.210): draws the heaps within `reach` into its own buffer and hands them to the belt at its front; works at belt speed x `rate`
export const RAEUMER = { rate: 25, reach: 4.2, cap: 150 };
// the bucket elevator also takes heaps lying within `reach` of its foot (0.5.212): no extra power, its own rate and 200 kg buffer
export const BECHER_PICK = { reach: 3.0 };
export const MACHINES = new Set(['brecher', 'sortierer2', 'sortierer3', 'becherwerk']);
// stone crusher: what it gets out of a host rock (share of the mass); loose soil becomes gravel
export const CRUSH = {
  schiefer: [['kohle', 0.04]], kalkstein: [['kupfererz', 0.03]], erzgestein: [['eisenerz', 0.06], ['zinnerz', 0.02]],
  quarzgestein: [['quarz', 0.06], ['silbererz', 0.01]], granit: [['golderz', 0.01]], basalt: [['schwefel', 0.03], ['obsidian', 0.015]],
  mantelgestein: [['platin', 0.005]], kernschlacke: [['magmakristall', 0.005]],
};
export const TO_GRAVEL = new Set(['erde', 'lehm', 'sand', 'kies']);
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

// sell a load at the full price (no fee) – only the Annahme does this; returns the sold kg
export function autoSell(game, load) {
  const s = game.s;
  let total = 0, kg = 0;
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
  game.emit({ type: 'autoSold', total, kg });
  return kg;
}

export class Logistics {
  // lifts(): [{ p, y (platform rel. to top), bottom, target, auto }]
  constructor(game, lifts) { this.game = game; this.lifts = lifts; this.sellT = 0; this.flow = new Map(); }

  nodes() {
    const N = this.game.s.placed.filter((p) => ['trichter', 'band', 'sieb', 'abwurf', 'tbm', 'bagger', 'srad_a', 'srad_b', 'lore', 'raeumer', 'brecher', 'sortierer2', 'sortierer3', 'generator', 'becherwerk', 'zusammen', 'teiler', 'lager', 'ofen1', 'ofen2', 'ofen3'].includes(p.t));
    if (this.game.pit) N.push(this.game.pit); // the fixed drop pit at the buyer (not a placed object)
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
  // 0.5.199: a belt end that touches the start of the other belt type (needs a hopper in between)
  mixedNear(p, nodes) {
    if (p.t !== 'band') return false; const o = ports(p).out; if (!o) return false;
    for (const q of nodes) { if (q === p || !beltMismatch(p, q)) continue; const i = ports(q).in; if (i && Math.hypot(i.x - o.x, i.z - o.z) < 0.95 && Math.abs(i.y - o.y) < 0.8) return true; }
    return false;
  }
  // where does a node deliver to? → { node } or { lift } or null
  targetOf(p, nodes, key = 'out') {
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
          if (e.q === p || beltMismatch(p, e.q)) continue;
          const i = e.i, d = Math.hypot(i.x - o.x, i.z - o.z), r = i.r || bd;
          if (d < r && (i.top ? o.y > i.y - 0.35 && o.y < i.y + 2 : Math.abs(i.y - o.y) < 0.8) && (!best || d < best.d || (d === best.d && (e.qi < bi || (e.qi === bi && e.ii < bj))))) { best = { node: e.q, d }; bi = e.qi; bj = e.ii; }
        }
      }
    } else
    for (const q of nodes) {
      if (q === p || beltMismatch(p, q)) continue;
      const pi = PO(q).in; if (!pi) continue;
      for (const i of pi.alt ? [pi, pi.alt] : [pi]) {
        const d = Math.hypot(i.x - o.x, i.z - o.z), r = i.r || bd;
        if (d < r && (i.top ? o.y > i.y - 0.35 && o.y < i.y + 2 : Math.abs(i.y - o.y) < 0.8) && d < (best ? best.d : 99)) best = { node: q, d };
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
        if (p.t === 'trichter' && Math.hypot(E.x - p.x, E.z - p.z) < HOPPER_REACH + 0.15) continue;      // that belt delivers into this hopper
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
  deliver(p, tgt, rate, filter, transform) {
    if (tgt.lift && tgt.cage2) {
      const L = tgt.lift; if (!L.p.load2) L.p.load2 = {};
      const k = this.move(p.load, L.p.load2, this.liftCap(L), rate, filter);
      if (k > 0) L.lastFeed2 = 0;
      return k;
    }
    if (tgt.lift) {
      const k = this.move(p.load, tgt.lift.p.load, this.liftCap(tgt.lift), rate, filter);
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
    if (!transform) return this.move(p.load, q.load, capOf(q), rate, filter);
    const tmp = {}, k = this.move(p.load, tmp, capOf(q) - sum(q.load), rate, filter);
    const out = transform(tmp); for (const m in out) q.load[m] = r3((q.load[m] || 0) + out[m]);
    return k;
  }
  dropEnd(p, rate) {
    const g = this.game, s = g.s, o = ports(p).out, fy = g.world && g.world.floorY ? g.world.floorY(o.x, o.y, o.z) : null, y = fy === null || fy === undefined ? o.y : fy;
    if (this.lifts().some((L) => Math.hypot(L.p.x - o.x, L.p.z - o.z) < 3)) return 0;   // ends at a shaft: the lift finds it itself
    const room = endRoom(s, o.x, y, o.z); if (room <= 0.01) return 0;
    const tmp = {}, k = this.move(p.load, tmp, room, rate);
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
      if (!best) { if (p.st !== 'noPower' && p.st !== 'lowPower') p.st = undefined; return; }
      const amt = Math.min(p.load[best], M.charge);
      p.load[best] = r3(p.load[best] - amt); if (p.load[best] <= 0.0005) delete p.load[best];
      p.melt = { m: best, kg: amt, left: M.time * amt / M.charge };
    }
    const ok = this.game.powerUse ? this.game.powerUse(p, p.x, p.y, p.z, M.kw) : {};
    if (!ok) { p.st = this.game.power ? this.game.power.fail : 'noPower'; return; }
    p.st = 'run';
    p.melt.left -= dt;
    if (p.melt.left <= 0) {
      const bar = SMELT[p.melt.m], out = r3(p.melt.kg * BAR_YIELD);
      p.load[bar] = r3((p.load[bar] || 0) + out);
      if (this.game.s.stats) { if (!this.game.s.stats.found) this.game.s.stats.found = {}; this.game.s.stats.found[bar] = 1; }
      this.game.emit({ type: 'smelted', mat: bar, kg: out });
      p.melt = null; p.st = undefined;
    }
  }
  beltMul() { return [1, 2, 4, 8][this.game.beltLevel ? this.game.beltLevel() : 0]; }
  // electric continuous drive (0.5.109): +50 % load while the lift has power
  liftCap(L) { return LOGI.liftCap[this.game.liftLevel ? this.game.liftLevel() : 0] * (L && this.game.liftElectric && this.game.liftElectric() && L.epow !== false ? 1.5 : 1); }
  liftWait(L) { return this.game.liftElectric && this.game.liftElectric() && L.epow !== false ? 2 : 6; }

  // move a share of `from` into `to` (up to `kg`, respecting capacity); returns moved kg
  move(from, to, cap, kg, filter) {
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
      to[m] = r3((to[m] || 0) + k); total += k;
    }
    return total;
  }

  // where every heavy-duty belt gets its power from (looked up twice a second)
  heavyFeeds(nodes, dt) {
    const s = this.game.s;
    this._feedT = (this._feedT || 0) - dt;
    if (this._feeds && this._feedT > 0 && this._feedN === s.placed.length) return this._feeds;
    this._feedT = 0.5; this._feedN = s.placed.length;
    const parts = nodes.filter(carries), links = [];
    if (parts.some((p) => p.heavy)) for (const p of parts) for (const k of ['out', 'R', 'L']) { const t = this.targetOf(p, nodes, k); if (t && t.node) links.push([p, t.node]); }
    const sources = s.placed.filter((q) => NODE_TYPES.has(q.t) && q.t !== 'strommast');
    const near = (p) => { const g = this.game.power.gridAt(p.x, p.y, p.z, 'cable'); return g && g.cap > 0 ? Math.min(1e6, ...sources.map((q) => Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z))) : null; };
    this._feeds = bandFeeds(parts, links, near);
    this.game.bandSources = [...new Set([...this._feeds].filter(([p]) => p.heavy).map(([, src]) => src))];
    return this._feeds;
  }
  tick(dt) {
    const nodes = this.nodes();
    this._ctx = this.noIndex ? null : this._index(nodes);
    try { return this._tick(dt, nodes); } finally { this._ctx = null; }
  }
  _tick(dt, nodes) {
    const s = this.game.s;
    const feeds = this.game.power && this.game.power.gridAt ? this.heavyFeeds(nodes, dt) : null;
    this.flow.clear();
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
      // an empty heavy-duty belt says too whether it has power (for the warning on screen)
      if (p.heavy && sum(p.load) <= 0 && feeds) p.st = feeds.has(p) ? 'run' : 'noPower';
      if (sum(p.load) <= 0) continue;
      if ((p.t === 'trichter' || p.t === 'lager') && p.shut) continue; // gate closed: hopper / silo only collects
      let rate = (p.t === 'zusammen' || p.t === 'teiler' || p.t === 'lager' ? LOGI.junctionRate : p.t === 'sieb' ? LOGI.sieveRate : p.t === 'becherwerk' ? LOGI.becherRate : p.steil ? LOGI.steilRate : p.heavy ? LOGI.heavyRate : LOGI.beltRate) * this.beltMul() * dt;
      if (isSrad(p.t)) rate = SRAD[p.t].rate * 1.3 * dt; // its own wide conveyor, independent of the belt motors
      // heavy-duty belts run on power (5 kW per 20 m); without power they stand still, the load stays on them
      if (p.heavy) {
        const at = (feeds && feeds.get(p)) || p; // the cable in the belt: drawn at its feed point
        const ok = this.game.powerUse ? this.game.powerUse(p, at.x, at.y, at.z, DEMAND.schwerband * (p.len || 2) / 20) : {};
        if (!ok) { p.st = this.game.power ? this.game.power.fail : 'noPower'; continue; }
        p.st = 'run';
      }
      // machines need power (a little coal per tonne)
      let gen = null;
      if (MACHINES.has(p.t)) {
        // the drive sits at the head of the elevator (the surface), that is where the power cable arrives
        gen = this.game.powerUse ? this.game.powerUse(p, p.x, p.y + (p.t === 'becherwerk' ? (p.len || 0) : 0), p.z, DEMAND[p.t]) : {};
        if (!gen) { p.st = this.game.power.fail; continue; }
        p.st = 'run';
        if (p.t === 'brecher') rate = LOGI.crushRate * this.beltMul() * dt;
      }
      if (p.t === 'raeumer') rate = RAEUMER.rate * this.beltMul() * dt;
      let moved = 0;
      if (p.t === 'sieb') {
        // bulk material goes out of the side chute (to a crusher, belt …) – with nothing there it is thrown away
        const side = this.targetOf(p, nodes, 'R');
        p.side = side ? 'node' : null;
        if (side) moved += this.deliver(p, side, rate, (m) => BULK.has(m));
        else { let bulk = 0; for (const m in p.load) if (BULK.has(m)) { bulk += p.load[m]; delete p.load[m]; } if (bulk) p.sieved = r3((p.sieved || 0) + bulk); }
        if (tgt) moved += this.deliver(p, tgt, rate, (m) => !BULK.has(m));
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
          if (tr) moved += this.deliver(p, tr, rate, (m) => R.has(m));
          if (tgt) moved += this.deliver(p, tgt, rate, (m) => !R.has(m));
        } else {
          // 50/50: each outlet gets half; what one cannot take (full or missing) goes to the other
          p.flip = !p.flip;
          const first = p.flip ? tr : tgt, second = p.flip ? tgt : tr;
          if (first && second) { const k = first ? this.deliver(p, first, rate / 2) : 0; moved += k + this.deliver(p, second, rate - k); }
          else if (first || second) moved += this.deliver(p, first || second, rate);
        }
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
        moved = this.deliver(p, tgt, rate, null, p.t === 'brecher' ? crush : null);
      }
      // open end of a belt: the load falls to the ground and piles up (up to HEAP.beltCap, then the belt backs up as before)
      if (p.t === 'band' && !tgt && moved === 0 && !p.steil) moved += this.dropEnd(p, rate);
      if (moved > 0) this.flow.set(p, moved / dt);
    }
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
      L.outBelt = false;
      if (L.y > -0.05) {
        const b = this.liftBelt(L, nodes);
        L.outBelt = !!b;
        if (b && sum(L.p.load) > 0) {
          const k = this.move(L.p.load, b.node.load, capOf(b.node), LOGI.beltRate * 2 * this.beltMul() * dt);
          if (k > 0) this.flow.set(L.p, k / dt);
        }
      }
    }
    // the Annahme sells everything it gets at the full price (checked every 2 s)
    this.sellT += dt;
    if (this.sellT >= 2) {
      this.sellT = 0;
      let kg = 0;
      for (const st of nodes) if (st.t === 'abwurf') kg += autoSell(this.game, st.load);
      if (kg > 0) { s.stats.pitKg = r3((s.stats.pitKg || 0) + kg); this.game.goalCheck(); }
    }
  }

  feederLevel(L) {
    let best = null;
    const outs = this.nodes().map((q) => ports(q).out).filter(Boolean);
    // track pieces ending next to the shaft: carts are tipped onto the platform there
    for (const q of this.game.s.placed) if (q.t === 'gleis' || q.t === 'gleis_kurve') for (const sv of [0, q.t === 'gleis' ? 2 : Math.PI]) {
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
