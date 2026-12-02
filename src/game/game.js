// Authoritative game state. Every change goes through dispatch(cmd) so that a host
// can later validate and broadcast the same commands in co-op (host-authoritative).
import { MATERIALS, TOOLS, CONTAINERS, SKILLS, GEAR, PLACEABLES, skillPrice } from '../data/catalog.js';

export const DAY_MINUTES = 1440;
export const REAL_SECONDS_PER_DAY = 1200;      // 20 real minutes per in-game day
export const OPEN_FROM = 6 * 60, OPEN_TO = 22 * 60;
export const SAVE_KEY = 'dttc_save_v1';

export function newState(seed, name) {
  return {
    v: 1, seed: seed >>> 0, name: name || 'Meine Mine',
    money: 0, day: 1, minute: 8 * 60,
    tools: ['haende'], tool: 'haende', containers: ['haende'], container: null, gear: [],
    items: { leiter: 0, stuetze: 0, baustrahler: 0 }, placed: [],
    skills: { kraft: 0, ausdauer: 0, tragkraft: 0, laufen: 0, handel: 0 },
    carry: {}, stamina: 100, health: 100,
    digs: [], stats: { dugKg: 0, soldKg: 0, earned: 0 },
    tutorial: { enabled: true, step: 0 },
    pos: null, yaw: 0, created: Date.now(),
  };
}

// Fill in fields added in later versions (old saves stay loadable).
export function normalizeState(s) {
  const d = newState(s.seed, s.name);
  for (const k in d) if (s[k] === undefined) s[k] = d[k];
  for (const k in d.items) if (s.items[k] === undefined) s.items[k] = 0;
  for (const k in d.skills) if (s.skills[k] === undefined) s.skills[k] = 0;
  return s;
}

const r3 = (v) => Math.round(v * 1000) / 1000;

export class Game {
  constructor(state, world) {
    this.s = state;
    this.world = world;        // { dig(x,y,z,R,a)->bool, materialAt(x,y,z), insideProperty(x,z) }
    this.listeners = [];
    this.digCooldown = 0;
  }
  on(fn) { this.listeners.push(fn); }
  emit(ev) { for (const l of this.listeners) l(ev); }

  tool() { return TOOLS.find((t) => t.id === this.s.tool) || TOOLS[0]; }
  container() {
    if (this.s.container && this.s.containers.includes(this.s.container)) return CONTAINERS.find((c) => c.id === this.s.container);
    let best = CONTAINERS[0];
    for (const c of CONTAINERS) if (this.s.containers.includes(c.id) && c.cap > best.cap) best = c;
    return best;
  }
  capacity() { return r3(this.container().cap * (1 + 0.12 * this.s.skills.tragkraft)); }
  carried() { let s = 0; for (const k in this.s.carry) s += this.s.carry[k]; return r3(s); }
  maxStamina() { return 100 + 15 * this.s.skills.ausdauer; }
  speedMul() { return 1 + 0.05 * this.s.skills.laufen; }
  isOpen() { return this.s.minute >= OPEN_FROM && this.s.minute < OPEN_TO; }
  priceFactor(matId) {
    const i = Object.keys(MATERIALS).indexOf(matId);
    return (1 + 0.06 * Math.sin(this.s.day * 1.7 + i * 2.1)) * (1 + 0.04 * this.s.skills.handel);
  }
  sellPrice(matId) { return Math.round(MATERIALS[matId].price * this.priceFactor(matId) * 1000) / 1000; }

  tick(dt) {
    const s = this.s;
    s.minute += dt * DAY_MINUTES / REAL_SECONDS_PER_DAY;
    if (s.minute >= DAY_MINUTES) { s.minute -= DAY_MINUTES; s.day++; this.emit({ type: 'newDay', day: s.day }); }
    this.digCooldown = Math.max(0, this.digCooldown - dt);
  }

  dispatch(cmd) {
    const s = this.s;
    switch (cmd.type) {
      case 'dig': {
        if (this.digCooldown > 0) return { ok: false, reason: 'cooldown' };
        const t = this.tool();
        const { x, y, z } = cmd;
        if (!this.world.insideProperty(x, z)) return this.fail('outside');
        const mat = this.world.materialAt(x, y, z);
        const M = MATERIALS[mat];
        if (M.hardness > t.hard) return this.fail(mat === 'grundgestein' ? 'bedrock' : 'tooHard', { mat });
        if (s.stamina < t.stamina) return this.fail('tired');
        const free = this.capacity() - this.carried();
        if (free <= 0.0005) return this.fail('full');
        const hf = M.hardness === 1 ? 1 : M.hardness === 2 ? 0.7 : 0.5;
        const kg = r3(Math.min(free, t.kg * hf * (1 + 0.12 * s.skills.kraft)));
        const amount = t.depth * (kg / (t.kg * hf * (1 + 0.12 * s.skills.kraft)));
        if (!this.world.dig(x, y, z, t.radius, amount * (M.hardness === 3 ? 0.8 : 1))) return this.fail('nothing');
        s.digs.push([r3(x), r3(y), r3(z), t.radius, r3(amount * (M.hardness === 3 ? 0.8 : 1))]);
        s.carry[mat] = r3((s.carry[mat] || 0) + kg);
        s.stamina = Math.max(0, s.stamina - t.stamina);
        s.stats.dugKg = r3(s.stats.dugKg + kg);
        this.digCooldown = t.interval;
        this.tutorialCheck();
        const res = { ok: true, mat, kg, x, y, z };
        this.emit({ type: 'dug', ...res });
        return res;
      }
      case 'sell': {
        if (!this.isOpen()) return this.fail('closed');
        let total = 0, kg = 0;
        for (const m in s.carry) { total += s.carry[m] * this.sellPrice(m); kg += s.carry[m]; }
        if (kg <= 0) return this.fail('nothingToSell');
        total = Math.round(total * 100) / 100;
        s.money = Math.round((s.money + total) * 100) / 100;
        s.carry = {};
        s.stats.soldKg = r3(s.stats.soldKg + kg); s.stats.earned = Math.round((s.stats.earned + total) * 100) / 100;
        this.tutorialCheck();
        this.emit({ type: 'sold', total, kg });
        return { ok: true, total, kg };
      }
      case 'buyTool': case 'buyContainer': {
        if (!this.isOpen()) return this.fail('closed');
        const list = cmd.type === 'buyTool' ? TOOLS : CONTAINERS;
        const owned = cmd.type === 'buyTool' ? s.tools : s.containers;
        const it = list.find((t) => t.id === cmd.id);
        if (!it || owned.includes(it.id)) return this.fail('invalid');
        if (s.money < it.price) return this.fail('money');
        s.money = Math.round((s.money - it.price) * 100) / 100;
        owned.push(it.id);
        if (cmd.type === 'buyTool') s.tool = it.id;
        this.tutorialCheck();
        this.emit({ type: 'bought', id: it.id });
        return { ok: true };
      }
      case 'buySkill': {
        if (!this.isOpen()) return this.fail('closed');
        const sk = SKILLS.find((k) => k.id === cmd.id);
        const lvl = s.skills[cmd.id] || 0;
        if (!sk || lvl >= sk.max) return this.fail('invalid');
        const p = skillPrice(sk, lvl);
        if (s.money < p) return this.fail('money');
        s.money = Math.round((s.money - p) * 100) / 100;
        s.skills[cmd.id] = lvl + 1;
        this.emit({ type: 'skill', id: cmd.id, level: lvl + 1 });
        return { ok: true };
      }
      case 'buyGear': case 'buyItem': {
        if (!this.isOpen()) return this.fail('closed');
        const it = (cmd.type === 'buyGear' ? GEAR : PLACEABLES).find((x) => x.id === cmd.id);
        if (!it || (cmd.type === 'buyGear' && s.gear.includes(it.id))) return this.fail('invalid');
        if (s.money < it.price) return this.fail('money');
        s.money = Math.round((s.money - it.price) * 100) / 100;
        if (cmd.type === 'buyGear') s.gear.push(it.id); else s.items[it.id] = (s.items[it.id] || 0) + 1;
        this.emit({ type: 'bought', id: it.id });
        return { ok: true };
      }
      case 'selectContainer': {
        if (!s.containers.includes(cmd.id)) return this.fail('invalid');
        s.container = cmd.id; this.emit({ type: 'container', id: cmd.id }); return { ok: true };
      }
      case 'place': {
        if (!(s.items[cmd.item] > 0)) return this.fail('noItem');
        if (!this.world.insideProperty(cmd.x, cmd.z)) return this.fail('outside');
        s.items[cmd.item]--;
        const p = { t: cmd.item, x: r3(cmd.x), y: r3(cmd.y), z: r3(cmd.z), yaw: r3(cmd.yaw), h: r3(cmd.h || 0) };
        s.placed.push(p);
        this.emit({ type: 'placed', p, index: s.placed.length - 1 });
        return { ok: true, p };
      }
      case 'unplace': {
        const p = s.placed[cmd.index];
        if (!p) return this.fail('invalid');
        s.placed.splice(cmd.index, 1);
        s.items[p.t] = (s.items[p.t] || 0) + 1;
        this.emit({ type: 'unplaced', p, index: cmd.index, auto: !!cmd.auto });
        return { ok: true };
      }
      case 'equip': {
        if (!s.tools.includes(cmd.id)) return this.fail('invalid');
        s.tool = cmd.id; this.emit({ type: 'equip', id: cmd.id }); return { ok: true };
      }
      case 'die': {
        const dropped = s.carry; s.carry = {}; s.health = 100; s.stamina = this.maxStamina();
        this.emit({ type: 'died', dropped, x: cmd.x, y: cmd.y, z: cmd.z });
        return { ok: true, dropped };
      }
      case 'pickup': {
        for (const m in cmd.items) s.carry[m] = r3((s.carry[m] || 0) + cmd.items[m]);
        this.emit({ type: 'pickup' }); return { ok: true };
      }
      default: return this.fail('unknown');
    }
  }

  fail(reason, extra) { const r = { ok: false, reason, ...extra }; this.emit({ type: 'fail', ...r }); return r; }

  tutorialCheck() {
    const t = this.s.tutorial, s = this.s;
    const before = t.step;
    if (t.step === 0 && s.stats.dugKg >= 0.5) t.step = 1;
    if (t.step === 1 && s.stats.soldKg > 0) t.step = 2;
    if (t.step === 2 && s.tools.length > 1) t.step = 3;
    if (t.step === 3 && (s.containers.length > 1 || s.skills.tragkraft > 0)) t.step = 4;
    if (t.step !== before) this.emit({ type: 'tutorial', step: t.step });
  }
}
