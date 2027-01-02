// Power grid with real output (kW). Pure logic, runs on the placed objects in the game state.
//
// Grid = generators, wind turbines, geothermal plants, batteries and junctions that are at most 30 m apart.
// Consumers ask for power every tick (powerUse). Order of supply: free power (wind, geothermal) →
// batteries → coal generators. Surplus free power charges the batteries.

import { work } from './betrieb.js';
import { linkOk, feeds, rimFeeds, isUnder } from './netz.js';
export const POWER = {
  range: 30,
  gen: 15,            // kW per coal generator (with fuel)
  wind: 20,           // kW per wind turbine at full wind
  solar: 8,           // kW per solar module at noon (only by day, surface)
  geo: 300,           // kW per geothermal plant
  battCap: 3600,      // kWs per small battery (= 1 kWh)
  battRate: 25,       // kW a small battery can give or take
  coalPerKWs: 0.01 / 15, // kg coal per kWs (full generator: 0.01 kg/s → 50 kg ≈ 83 min)
};
// the batteries: cap = kWs they store, rate = kW they give or take (0.5.300: big lead battery, a night for the SR 100)
export const BATT = { akku: { cap: POWER.battCap, rate: POWER.battRate }, bleispeicher: { cap: 36000, rate: 60 } };
export const isBatt = (t) => !!BATT[t];
export const chargeOf = (p) => (BATT[p.t] ? Math.max(0, Math.min(1, (p.e || 0) / BATT[p.t].cap)) : 0);
const rateOf = (list) => list.reduce((a, b) => a + ((b.e || 0) > 1 ? BATT[b.t].rate : 0), 0); // an empty one gives nothing
// demand of the consumers (kW)
export const DEMAND = { ofen1: 4, ofen2: 10, ofen3: 25, aufzug: 8, elkran: 4, lok: 8, tbm: 40, bagger: 30, srad_a: 35, srad_b: 60, becherwerk: 6, brecher: 10, kiespresse: 6, sortierer2: 3, sortierer3: 4, pumpe: 6, luefter: 4, raeumer: 6 };
export const NODE_TYPES = new Set(['generator', 'verteiler', 'strommast', 'windrad', 'solar', 'akku', 'bleispeicher', 'geothermie']);
// daylight from SUN_UP to SUN_DOWN (minutes of the day)
export const SUN_UP = 5 * 60, SUN_DOWN = 22 * 60;
// position of the sun as an angle: 0 = sunrise, π = sunset, π…2π = below the horizon (without a jump at midnight)
export const sunAngle = (minute) => {
  const day = SUN_DOWN - SUN_UP, t = (((minute - SUN_UP) % 1440) + 1440) % 1440;
  return t <= day ? Math.PI * t / day : Math.PI * (1 + (t - day) / (1440 - day));
};
// sun strength 0..1 by the time of day, peak in the middle of the day (13:30)
export const sunAt = (minute) => Math.max(0, Math.sin(sunAngle(minute)));

const r3 = (v) => Math.round(v * 1000) / 1000;

// wind strength 0..1, changes slowly; now and then a calm
export function windAt(t) {
  const w = 0.55 + 0.3 * Math.sin(t / 47) + 0.18 * Math.sin(t / 13.7 + 1) + 0.08 * Math.sin(t / 5.3 + 2);
  return w < 0.18 ? 0 : Math.min(1, w);
}

export class Power {
  constructor(game) { this.game = game; this.grids = []; this.sig = ''; this.t = 0; this.wind = windAt(0); this.fail = 'noPower'; this.under = (p) => isUnder(game.world, p); }

  nodes() { return this.game.s.placed.filter((p) => NODE_TYPES.has(p.t)); }
  // connected groups of nodes
  rebuild() {
    const nodes = this.nodes();
    let sig = ''; for (const n of nodes) sig += n.t[0] + n.x + ',' + n.y + ',' + n.z + ';';
    if (sig === this.sig) return;
    this.sig = sig;
    const seen = new Set(), grids = [];
    for (const n of nodes) {
      if (seen.has(n)) continue;
      const g = { nodes: [n], used: 0, cap: 0, keys: new Set(), last: 0 }; seen.add(n);
      for (let i = 0; i < g.nodes.length; i++) for (const m of nodes) if (!seen.has(m) && linkOk(g.nodes[i], m, this.under)) { seen.add(m); g.nodes.push(m); }
      grids.push(g);
    }
    // keep last frame's usage where the grid is (roughly) the same
    for (const g of grids) { const old = this.grids.find((o) => o.nodes[0] === g.nodes[0]); if (old) { g.used = old.used; g.last = old.last; } }
    this.grids = grids;
  }
  tech() { return this.game.techMul ? this.game.techMul() : 1; }
  freeOf(g) {
    let f = 0;
    for (const n of g.nodes) {
      if (n.t === 'windrad') f += POWER.wind * this.wind;
      else if (n.t === 'solar') f += POWER.solar * sunAt(this.game.s.minute);
      else if (n.t === 'geothermie' && (n.deep ?? true)) f += POWER.geo;
    }
    return f * this.tech();
  }

  // settle the energy used since the last tick, then open the next tick
  tick(dt) {
    this.t += dt; this.wind = windAt(this.t);
    this.rebuild(); const ran = new Set();   // which sources have fed a machine in this tick (tasks, 0.5.358)
    for (const g of this.grids) {
      const U = g.used, free = this.freeOf(g);
      const batts = g.nodes.filter((n) => isBatt(n.t)), gens = g.nodes.filter((n) => n.t === 'generator' && n.fuel > 0);
      let rem = Math.max(0, U - free);
      // batteries
      const stored = batts.reduce((a, b) => a + (b.e || 0), 0);
      const dis = Math.min(rem, rateOf(batts), stored / Math.max(dt, 1e-6));
      if (dis > 0) for (const b of batts) b.e = r3(Math.max(0, (b.e || 0) - dis * dt * ((b.e || 0) / stored)));
      rem -= dis;
      if (this.game.s.today) this.game.s.today.kws = (this.game.s.today.kws || 0) + U * dt;   // (master task: a day without coal)
      if (U > 0) { for (const n of g.nodes) if (n.t === 'windrad' ? this.wind > 0 : n.t === 'solar' ? sunAt(this.game.s.minute) > 0.02 : n.t === 'geothermie' && (n.deep ?? true)) ran.add(n.t); if (dis > 0) ran.add('batt'); if (rem > 0 && gens.length) ran.add('coal'); if (ran.size && g.nodes.filter((n) => n.t === 'strommast').length >= 2) ran.add('mast'); }
      // coal
      if (rem > 0 && gens.length) {
        const per = Math.min(POWER.gen * this.tech(), rem / gens.length);
        { const T = this.game.s.today; if (T) T.coal = 1; } for (const n of gens) n.fuel = Math.max(0, n.fuel - per * dt * POWER.coalPerKWs / (this.game.coalMul ? this.game.coalMul() : 1)); // not rounded: one frame burns less than half a gram
      }
      // surplus free power charges the batteries
      let sur = Math.max(0, free - U);
      if (sur > 0) for (const b of batts) { const add = Math.min(sur, BATT[b.t].rate, (BATT[b.t].cap - (b.e || 0)) / Math.max(dt, 1e-6)); if (add > 0) { b.e = r3((b.e || 0) + add * dt); sur -= add; } }
      g.last = U; g.free = free; g.batt = batts.length ? batts.reduce((a, b) => a + (b.e || 0), 0) / batts.reduce((a, b) => a + BATT[b.t].cap, 0) : null;
      g.cap = free + rateOf(batts) + POWER.gen * this.tech() * g.nodes.filter((n) => n.t === 'generator' && n.fuel > 0).length;
      g.used = 0; g.keys = new Set();
    }
    if (ran.size) { const s = this.game.s, m = dt / 60; work(s, 'strom', m); for (const [t, k] of [['mast', 'mast'], ['solar', 'solar'], ['windrad', 'wind'], ['batt', 'batt'], ['geothermie', 'geo']]) if (ran.has(t)) work(s, k, m); }
  }
  // mode: 'tool' (hand tools, loco: 30 m as before), 'rim' (bucket-wheel excavator), otherwise a ground cable
  // live = true: a grid that has power wins over a nearer one without (a dead junction box must not shadow a working grid);
  // when none has power, the nearest one is still returned (so the machine reports 'noPower' as before)
  gridAt(x, y, z, mode = 'tool', live = false) {
    let best = null, bd = 1e9, bestLive = null, bl = 1e9;
    const m = { x, y, z };
    for (const g of this.grids) for (const n of g.nodes) {
      const d = Math.hypot(n.x - x, n.y - y, n.z - z);
      if (!(mode === 'tool' ? d <= POWER.range : mode === 'rim' ? rimFeeds(n, m, this.under) : feeds(n, m, this.under))) continue;
      if (d < bd) { bd = d; best = g; }
      if (live && g.cap > 0 && d < bl) { bl = d; bestLive = g; }
    }
    return bestLive || best;
  }
  // a consumer asks for kw at a position; returns the grid or null (this.fail = 'noPower' | 'lowPower')
  use(key, x, y, z, kw) {
    const t = typeof key === 'object' && key ? key.t : key;
    const g = this.gridAt(x, y, z, t === 'tool' || t === 'lok' ? 'tool' : t === 'srad_a' || t === 'srad_b' ? 'rim' : 'cable', true);
    if (!g || g.cap <= 0) { this.fail = 'noPower'; return null; }
    if (g.keys.has(key)) return g;
    if (g.used + kw > g.cap + 1e-6) { this.fail = 'lowPower'; return null; }
    g.used += kw; g.keys.add(key);
    return g;
  }
}
