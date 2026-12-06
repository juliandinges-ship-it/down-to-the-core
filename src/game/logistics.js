// Material flow for the automation: hopper → belts → (sieve) → lift → transfer station (auto-sell).
// Pure logic (no rendering), runs on the placed objects in the game state, so it is saved automatically.
// Every node has a buffer `p.load` {material: kg}. Connections are found by proximity: a node's output
// point must be close to the next node's input point.
import { pointAt as railPoint } from './rails.js';

export const LOGI = {
  hopperCap: 120, beltCap: 12, sieveCap: 40, stationCap: 400, tbmCap: 200,
  beltRate: 5,      // kg/s a belt moves
  sieveRate: 6,     // kg/s a sieve processes
  sellFee: 0.08,    // transfer station keeps 8 %
  liftCap: [200, 400, 1000, 2500], // platform load by lift drive level
};

// host rock / bulk material that the sieve throws out
export const BULK = new Set(['erde', 'lehm', 'feldstein', 'sand', 'kies', 'sandstein', 'schiefer', 'kalkstein', 'erzgestein', 'quarzgestein', 'granit', 'basalt', 'mantelgestein', 'kernschlacke']);

const sum = (L) => { let s = 0; for (const k in L) s += L[k]; return s; };
const r3 = (v) => Math.round(v * 1000) / 1000;
const dirOf = (p) => [Math.sin(p.yaw), Math.cos(p.yaw)];

// input / output points of a node (world coordinates)
export function ports(p) {
  const [dx, dz] = dirOf(p);
  switch (p.t) {
    case 'trichter': return { out: { x: p.x + dx * 0.9, y: p.y, z: p.z + dz * 0.9 } };
    case 'band': return { in: { x: p.x - dx * 1, y: p.y, z: p.z - dz * 1 }, out: { x: p.x + dx * 1, y: p.y, z: p.z + dz * 1 } };
    case 'sieb': return { in: { x: p.x - dx * 0.8, y: p.y, z: p.z - dz * 0.8 }, out: { x: p.x + dx * 0.8, y: p.y, z: p.z + dz * 0.8 } };
    case 'station': return { in: { x: p.x, y: p.y, z: p.z, r: 1.6 } };
    case 'lore': return { in: { x: p.x, y: p.y, z: p.z, r: 1.0 } };
    case 'tbm': return { out: { x: p.x + dx * 1.6, y: p.y, z: p.z + dz * 1.6 } };
    default: return {};
  }
}
const capOf = (p) => ({ trichter: LOGI.hopperCap, band: LOGI.beltCap, sieb: LOGI.sieveCap, station: LOGI.stationCap, tbm: LOGI.tbmCap, lore: 300 }[p.t] || 0);

export class Logistics {
  // lifts(): [{ p, y (platform rel. to top), bottom, target, auto }]
  constructor(game, lifts) { this.game = game; this.lifts = lifts; this.sellT = 0; this.flow = new Map(); }

  nodes() { return this.game.s.placed.filter((p) => ['trichter', 'band', 'sieb', 'station', 'tbm', 'lore'].includes(p.t)); }

  // where does a node deliver to? → { node } or { lift } or null
  targetOf(p, nodes) {
    const o = ports(p).out; if (!o) return null;
    let best = null, bd = 0.95;
    for (const q of nodes) {
      if (q === p) continue;
      const i = ports(q).in; if (!i) continue;
      const d = Math.hypot(i.x - o.x, i.z - o.z), r = i.r || bd;
      if (d < r && Math.abs(i.y - o.y) < 0.8 && d < (best ? best.d : 99)) best = { node: q, d };
    }
    if (best) return best;
    // lift platform: output point over/at the platform at its current height
    for (const L of this.lifts()) {
      const d = Math.hypot(L.p.x - o.x, L.p.z - o.z);
      if (d < 1.15 && Math.abs(L.p.y + L.y - o.y) < 0.7) return { lift: L };
    }
    return null;
  }

  beltMul() { return [1, 2, 4, 8][this.game.beltLevel ? this.game.beltLevel() : 0]; }
  liftCap() { return LOGI.liftCap[this.game.liftLevel ? this.game.liftLevel() : 0]; }

  // move a share of `from` into `to` (up to `kg`, respecting capacity); returns moved kg
  move(from, to, cap, kg, filter) {
    let room = cap - sum(to); if (room <= 0.0005) return 0;
    let total = 0;
    const have = sum(from); if (have <= 0) return 0;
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

  tick(dt) {
    const s = this.game.s, nodes = this.nodes();
    this.flow.clear();
    for (const p of nodes) if (!p.load) p.load = {};
    for (const L of this.lifts()) if (!L.p.load) L.p.load = {};
    for (const p of nodes) {
      if (p.t === 'station' || p.t === 'lore') continue;
      const tgt = this.targetOf(p, nodes);
      p.out = tgt ? (tgt.node ? 'node' : 'lift') : null;
      if (!tgt || sum(p.load) <= 0) continue;
      if (p.t === 'sieb') {
        // throw out bulk material, pass the valuable rest on
        let bulk = 0; for (const m in p.load) if (BULK.has(m)) { bulk += p.load[m]; delete p.load[m]; }
        if (bulk) p.sieved = r3((p.sieved || 0) + bulk);
      }
      const rate = (p.t === 'sieb' ? LOGI.sieveRate : LOGI.beltRate) * this.beltMul() * dt;
      const moved = tgt.node ? this.move(p.load, tgt.node.load, capOf(tgt.node), rate) : this.move(p.load, tgt.lift.p.load, this.liftCap(), rate);
      if (moved > 0) { this.flow.set(p, moved / dt); if (tgt.lift) tgt.lift.fedAt = tgt.lift.y, tgt.lift.lastFeed = 0; }
    }
    // lifts: unload at the top into a transfer station next to the shaft
    for (const L of this.lifts()) {
      L.lastFeed = (L.lastFeed ?? 99) + dt;
      if (L.y > -0.05 && sum(L.p.load) > 0) {
        const st = nodes.find((q) => q.t === 'station' && Math.hypot(q.x - L.p.x, q.z - L.p.z) < 3.2 && Math.abs(q.y - L.p.y) < 1.2);
        if (st) this.move(L.p.load, st.load, LOGI.stationCap, LOGI.beltRate * 2 * this.beltMul() * dt);
      }
    }
    // transfer stations sell automatically (every 2 s)
    this.sellT += dt;
    if (this.sellT >= 2) {
      this.sellT = 0;
      let total = 0, kg = 0;
      for (const st of nodes) {
        if (st.t !== 'station') continue;
        for (const m in st.load) { total += st.load[m] * this.game.sellPrice(m) * (1 - LOGI.sellFee); kg += st.load[m]; if (m === 'kernmetall') s.stats.coreSold = r3((s.stats.coreSold || 0) + st.load[m]); }
        st.load = {};
      }
      if (kg > 0) {
        total = Math.round(total * 100) / 100;
        s.money = Math.round((s.money + total) * 100) / 100;
        s.stats.soldKg = r3(s.stats.soldKg + kg); s.stats.earned = Math.round((s.stats.earned + total) * 100) / 100;
        this.game.emit({ type: 'autoSold', total, kg });
        this.game.goalCheck();
      }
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
      if (load <= 0.01 && L.fedAt !== undefined && L.fedAt < -0.05) return L.fedAt; // empty → back down
      return null;
    }
    // standing empty somewhere else than at the feeder → go there
    if (load <= 0.01 && L.fedAt !== undefined && Math.abs(L.y - L.fedAt) > 0.3 && !(L.lastFeed < 3) && L.idle > 20) return L.fedAt; // after 20 s, so a player who called it can still board
    if (load >= this.liftCap() * 0.95 || (load > 0 && L.lastFeed > 6)) return 0;
    return null;
  }
}

export const loadSum = sum;
