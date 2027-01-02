// Authoritative game state. Every change goes through dispatch(cmd) so that a host
// can later validate and broadcast the same commands in co-op (host-authoritative).
import { UNDO_CMDS, UNDO_MAX, newStep, isStep, noteAdd, noteSwap, noteCut, noteLadder, pieceShape, undoBlock, undoStep } from './zurueck.js';
import { syncHooks, freeShelf } from './wand.js';
import { SCHACHT, SOHLEN, ROOM, roomSpec, partsOf } from './schacht.js';
import { kranFoot, kranCap } from './kran.js';
import { boreBlock, roomBlock, clearWay } from './stand.js';
import { linkOk } from './netz.js';
import { cableAt } from './kabel.js';
import { STONES, stonesOf, dropStones, settleStones, stonesAt, spread, near as nearOf } from './steine.js';
import { FUNDE, FUND } from '../data/funde.js';
import { fundRoll, layFind, findsFor } from './funde.js';
import { MATERIALS, TOOLS, CONTAINERS, SKILLS, GEAR, PLACEABLES, GOALS, START, WAYS, TASKS, FIRST, MAX_PINS, DAY_SETS, setCount, beltMetres, TOOL_UP, toolUpPrice, LOOSE, toolScoops, looseFactor } from '../data/catalog.js';
import { LAYOUT } from '../world/generator.js';
import { syncSlots, firstSlots, slotOfTool, slotOfCont, freeSlot, familyOf, isBucket, SLOTS } from './inventar.js';
import { STAGES, UNLOCK_DEPTH, barsLeft, stageStops, firstBore, WEAR, wearIn, headLeft, canFix, fixLeft, repair, NICKEL, nickelLeft, nickelTo } from './ausbau.js';
import { newRun, firstRun, runTick } from './zeit.js';
import { bigTick, takeBig, dropBig, bigSale } from './gross.js';
import { planInsert, planClose } from './einbau.js';
import { work, workDig } from './betrieb.js';
import { NIGHT, startNight, nightSale, endNight } from './nachtauftrag.js';
import { MECH, mechTick, mechPay, siloHas, takeOut } from './mechaniker.js';
import { PAL, stackBars, takeBars, palletsAt, inPallets } from './palette.js';
import { resaleTool, resaleCont, PERKS, shardsFor, afterOk, boreDepth, COAL_SACK, itemPrice, refundOf, rises } from '../data/catalog.js';
import { ACHIEVEMENTS } from '../data/achievements.js';
import { WERT, WERT_RATE, FINDS, FIND_RATE, RARITY, findById } from '../data/fundstuecke.js';
import { Power, DEMAND, NODE_TYPES, sunAt, isBatt } from './power.js';
import { BULK, LOGI, beltCapOf, BAGGER, RAEUMER, BECHER_PICK, OFEN, SMELT, BARS } from './logistics.js';
import { capOfCart, isTrack } from './rails.js';
import { GIFTS, firstCalls } from './anruf.js';
import { CALLS } from '../data/anrufe.js';
import { cutPiece } from './weichen.js';
import { buildClash, MOVABLE, tooFarFull, onPoleOf } from './bauregeln.js';
import { onRails, railObstacle } from './gleisabstand.js';
import { dropPieceLoad, takeFromHeap, heapDominant, heapKg, settleHeaps, addHeap, spoilSpot } from './haufen.js';
import { bayAdd, bayNight, BAY_START } from './boxen.js';
import { hourTick } from './potenzial.js';
import { skillSum, marksOf, marksWorth, DEPTH_MARKS, TON_MARKS } from '../data/skills.js';
import { isSrad, SR, sliceH, pitDepth, sradTick, sradInit, fieldCheck, oldPit } from './srad.js';

export const DAY_MINUTES = 1440;
export const REAL_SECONDS_PER_DAY = 1800;      // 30 real minutes per in-game day
export const OPEN_FROM = 6 * 60, OPEN_TO = 24 * 60; // shop hours for buying; the buyer takes material around the clock
export const SAVE_KEY = 'dttc_save_v1';

// belts and tracks are stocked and paid by the metre (curves come out of the track stock)
const r1 = (v) => Math.round(v * 10) / 10;
// a belt takes a heap of up to 3× its running load (at least 60 kg) when you shovel or dig onto it
export const beltHeap = (p) => Math.max(60, beltCapOf(p) * 3);
export const stockOf = (t) => (t === 'gleis_kurve' ? 'gleis' : t);
export function unitsOf(p) {
  if (p.t === 'steilband' || (p.t === 'band' && p.steil)) return r1(Math.hypot(p.len || 2, p.h || 0)); // steep belt: paid by its real length
  if (p.t === 'band' || p.t === 'gleis') return r1(p.len || 2);
  if (p.t === 'becherwerk') return r1(p.len || 3); // bucket elevator: paid by the metre of height
  if (p.t === 'gleis_kurve') return r1((p.r || 2) * Math.abs(p.a === undefined ? Math.PI / 2 : p.a));
  if (p.t === 'leiter') return Math.max(1, Math.min(12, Math.round(p.n || 1))); // 3 m sections (0.5.248)
  return 1;
}
export function newState(seed, name) {
  return {
    v: 1, seed: seed >>> 0, name: name || 'Meine Mine',
    money: 0, day: 1, minute: 8 * 60,
    tools: ['haende'], tool: 'haende', containers: ['haende'], container: null, gear: [],
    items: { leiter: 0, baustrahler: 0 }, placed: [], site: 2, metres: 1, // belts and tracks are counted in metres
    conts: [{ uid: 1, id: 'eimer_start', where: 'hand', x: 0, y: null, z: 0, yaw: 0, load: {} }], held: 1, nextUid: 2, tin: 1, toolUp: {},   // container instances: { uid, id, where: 'hand'|'belt'|'world', x,y,z,yaw, load }
    skills: Object.fromEntries(SKILLS.map((k) => [k.id, 0])),
    carry: {}, stamina: 100, health: 100,
    digs: [], shafts: [], stats: { dugKg: 0, soldKg: 0, earned: 0, maxDepth: 0, beltPit: 0, beltKg: 0 },
    beltPw: 1, goal: 0, goalDone: [], goalClaim: [], pins: [], goalVer: 13, calls: {}, sp: 0, marks: { d: 0, t: 0 }, skillVer: 1, today: null, best: {}, rowB: 0, nightKg: 0, night: null, nights: 0, nightLast: '', bore: { stage: 0, stock: {} }, big: { offers: [], job: null, next: 0, done: 0 }, mech: 0, run: newRun(), earnDays: [], earnBase: null, hours: null, soldDays: [], soldBase: null, matNow: {}, matDays: [], goalDone: [], heads: 1,
    pos: null, yaw: 0, created: Date.now(),
    meta: { shards: 0, runs: 1, perks: {}, best: { depth: 0, earned: 0 }, ach: {}, finds: {}, wert: {} },   // survives a restart with bonus
    bays: {}, bayMats: [...BAY_START], orders: [], orderDay: 0, nextOrder: 1, known: {},   // known: building pieces ever owned
    slots: [{ c: 1 }, ...Array(SLOTS - 1).fill(null)], chest: [], lying: [],   // the five places, the tool chest at the shop, tools lying about (0.5.277, see inventar.js)
    heaps: [], nextHeap: 1, stones: [], nextStone: 0, finds: [], nextFind: 0, hands: [],   // finds: lying about, hands: what you carry of them (kinds), see funde.js
    // heaps on the ground (what a removed piece carried), see haufen.js
  };
}

// a fresh run in a new world; Kernsplitter and perks carry over, start bonuses are applied
// the restart panel works on a draft: owned + new Kernsplitter, perks bought before confirming
export function prestigeDraft(old) {
  const m = old.meta || {};
  return {
    shards: (m.shards || 0) + shardsFor(old), gained: shardsFor(old), runs: (m.runs || 1) + 1, perks: { ...(m.perks || {}) }, ach: { ...(m.ach || {}) }, finds: JSON.parse(JSON.stringify(m.finds || {})), wert: { ...(m.wert || {}) },
    best: { depth: Math.max(m.best?.depth || 0, old.stats.maxDepth || 0), earned: Math.max(m.best?.earned || 0, old.stats.earned || 0) },
  };
}
export function buyPerk(draft, id) {
  const P = PERKS.find((x) => x.id === id); if (!P) return false;
  const lvl = draft.perks[id] || 0; if (lvl >= P.max) return false;
  const c = P.cost(lvl); if (draft.shards < c) return false;
  draft.shards -= c; draft.perks[id] = lvl + 1; return true;
}
export function prestigeState(old, draft = prestigeDraft(old)) {
  const n = newState((Math.random() * 2 ** 31) >>> 0, old.name);
  n.meta = { cond: [...(draft.cond || [])], shards: draft.shards, runs: draft.runs, perks: { ...draft.perks }, best: draft.best, ach: { ...(draft.ach || old.meta?.ach || {}) }, finds: JSON.parse(JSON.stringify(draft.finds || old.meta?.finds || {})), wert: { ...(draft.wert || old.meta?.wert || {}) } };
  n.calls = { ...(old.calls || {}), start: 1, gift: 1 };   // Hanne knows you by now
  applyPerks(n);
  return n;
}
export function applyPerks(n) {
  const P = n.meta.perks || {};
  n.money += 1000 * (P.kapital || 0);
  const eq = P.ausruestung || 0;
  if (eq >= 1) { n.tools.push('spitzhacke'); n.tool = 'spitzhacke'; n.containers.push('schubkarre'); n.conts.push({ uid: n.nextUid++, id: 'schubkarre', where: 'world', x: LAYOUT.spawn.x - 0.4, y: null, z: LAYOUT.spawn.z - 0.8, yaw: 0, load: {} }); }
  if (eq >= 2) { n.tools.push('spitzhacke_plus'); n.tool = 'spitzhacke_plus'; }
  if (eq >= 3) { n.tools.push('presslufthammer'); n.money += PLACEABLES.find((x) => x.id === 'generator').price; }
  if (P.grundstueck) n.gear.push('grund1');
  const v = P.vorraete || 0;
  if (v) { n.coalKg = 5 * COAL_SACK.kg * v; payOutStock(n); delete n.stockOut; } // sacks in front of the shop (0.5.320, before: ladders and lamps in storage)
  if (n.tools.includes('spitzhacke')) n.gear.push('taschenlampe');
  syncSlots(n);
}

// Fill in fields added in later versions (old saves stay loadable).
// size of the hole a strike leaves, relative to the tool values in the catalog (kg per strike are not affected)
export const DIG_SIZE = { radius: 1.2, depth: 2 };
const STATION_REFUND = 1500; // price of the former transfer station
const HEAVY_REFUND = 60;     // per metre: price of the former heavy-duty belt (90 €) minus the belt it became (30 €)
const PROP_REFUND = 6;       // price of the former timber prop
const GOALS_V2 = ['dig2', 'sell1', 'upgrade1', 'depth5', 'belt', 'pit', 'pick', 'depth35', 'depth80', 'hammer', 'depth150', 'pump', 'depth450', 'depth1000', 'tbm', 'core']; // order from 0.5.203 to 0.5.248
const GOALS_V3 = ['dig2', 'sell1', 'upgrade1', 'skill1', 'bucket2', 'trowel', 'sold200', 'barrow', 'build1', 'belt', 'belt1000', 'pick', 'lift', 'depth35', 'depth80', 'power', 'sieve', 'hammer', 'motor', 'depth150', 'furnace', 'pump', 'depth450', 'srad', 'depth1000', 'tbm', 'sole', 'core']; // order from 0.5.249 to 0.5.252
const GOALS_V4 = ['dig2', 'sell1', 'upgrade1', 'skill1', 'bucket2', 'trowel', 'sold200', 'barrow', 'build1', 'belt', 'belt1000', 'pick', 'lift', 'depth35', 'depth80', 'power', 'sieve', 'hammer', 'motor', 'depth150', 'furnace', 'srad', 'winch', 'pump', 'depth250', 'tbm', 'sole', 'depth450', 'head2', 'depth1000', 'head3', 'depth2000', 'head4', 'core']; // order from 0.5.253 to 0.5.272
const GOALS_V5 = ['dig2', 'sell1', 'upgrade1', 'skill1', 'bucket2', 'trowel', 'sold200', 'sold500', 'barrow', 'build1', 'belt', 'belt1000', 'pick', 'lift', 'depth35', 'depth80', 'power', 'hopper', 'hammer', 'motor', 'depth150', 'srad', 'winch', 'pump', 'depth250', 'furnace', 'crusher', 'tbm', 'sole', 'depth450', 'head2', 'depth1000', 'head3', 'depth2000', 'head4', 'core']; // order of 0.5.273
const GOALS_V6 = GOALS_V5.flatMap((id) => (id === 'power' ? ['pickplus', id] : [id])); // order of 0.5.274
const GOALS_V7 = GOALS_V6.filter((id) => !['power', 'furnace'].includes(id)).flatMap((id) => (id === 'depth80' ? ['power', 'furnace', id] : [id])); // order of 0.5.278
const GOALS_V8 = ['dig2', 'sell1', 'upgrade1', 'skill1', 'bucket2', 'trowel', 'sold200', 'sold500', 'barrow', 'build1', 'belt', 'belt1000', 'pick', 'lift', 'depth35', 'hopper', 'power', 'furnace', 'depth80', 'pickplus', 'hammer', 'motor', 'depth150', 'srad', 'winch', 'pump', 'depth250', 'crusher', 'tbm', 'sole', 'depth450', 'head2', 'depth1000', 'head3', 'depth2000', 'head4', 'core']; // order from 0.5.284 to 0.5.314
const GOALS_V9 = GOALS_V8.filter((id) => id !== 'pick').flatMap((id) => (id === 'belt' ? ['pick', 'cart', 'cart1000', id] : [id])); // order of 0.5.315
const GOALS_V10 = GOALS_V9.flatMap((id) => (id === 'upgrade1' ? [id, 'stones', 'shovel1'] : [id])); // order of 0.5.316 and 0.5.317
const GOALS_V11 = GOALS_V10.filter((id) => id !== 'power').flatMap((id) => (id === 'belt' ? ['power', id] : [id])); // order from 0.5.318 to 0.5.338
// the machine can be bought once the mine is 150 m deep; who has or had one keeps it
// 0.5.320: there is no storage any more. What an older save still has in it is paid out in full, coal waits as sacks in front of the shop
export function payOutStock(s) {
  let money = 0, n = 0;
  for (const id in s.items) {
    const it = PLACEABLES.find((x) => x.id === id), have = s.items[id] || 0; if (!(have > 0)) continue;
    if (it && !it.hidden) { if (rises(id)) for (let k = Math.floor(have); k > 0; k--) { money += refundOf(s, it); s.items[id]--; } else money += refundOf(s, { ...it, needs: null }, have) + (it.needs ? have * (refundOf(s, it, 0)) : 0); n++; }
    s.items[id] = 0;
  }
  delete s.cells;
  const sacks = []; let coal = s.coalKg || 0; while (coal > 0.05) { sacks.push(r3(Math.min(COAL_SACK.kg, coal))); coal -= COAL_SACK.kg; } delete s.coalKg;
  sacks.forEach((kg, i) => s.conts.push({ uid: s.nextUid++, id: COAL_SACK.id, where: 'world', x: LAYOUT.shopDoor.x - 3.2 - Math.floor(i / 4) * 0.8, y: null, z: LAYOUT.shopDoor.z + 1.6 - (i % 4) * 0.7, yaw: 0, load: { kohle: kg } }));
  if (n || sacks.length) { money = Math.round(money * 100) / 100; s.money = Math.round((s.money + money) * 100) / 100; s.stockOut = { money, sacks: sacks.length }; }
}
// saves from before the tin: whoever has no bucket or barrow yet gets one. What was in the bare hands goes into a container, what is left over onto a heap where you stand
function firstTin(s) {
  s.tin = 1; if (!s.conts.some((c) => c.id !== COAL_SACK.id)) {
    const where = !s.held ? 'hand' : freeSlot(s) >= 0 ? 'belt' : 'world', c = { uid: s.nextUid++, id: 'eimer_start', where, x: LAYOUT.spawn.x - 0.6, y: null, z: LAYOUT.spawn.z - 0.8, yaw: 0, load: {} };
    s.conts.push(c); if (where === 'hand') s.held = c.uid; syncSlots(s);
  }
  const L = s.carry || {}, sum = (q) => Object.values(q).reduce((a, b) => a + b, 0), cap = (c) => (CONTAINERS.find((x) => x.id === c.id) || {}).cap || 0;
  for (const c of s.conts) if (c.where !== 'world' && c.id !== COAL_SACK.id) for (const m in L) { const a = r3(Math.min(L[m], cap(c) - sum(c.load))); if (a <= 0) continue; c.load[m] = r3((c.load[m] || 0) + a); L[m] = r3(L[m] - a); if (L[m] <= 0.001) delete L[m]; }
  if (sum(L) > 0.001) { if (s.pos) addHeap(s, s.pos[0], s.pos[1], s.pos[2], { ...L }); else { const c = s.conts.find((q) => q.id !== COAL_SACK.id); for (const m in L) c.load[m] = r3((c.load[m] || 0) + L[m]); } }
  s.carry = {};
}
export const tbmUnlocked = (s) => (s.stats.maxDepth || 0) >= UNLOCK_DEPTH - 0.5 || s.items.tbm > 0 || !!(s.known && s.known.tbm) || (s.shafts || []).length > 0 || s.placed.some((p) => p.t === 'tbm');
export function normalizeState(s) {
  const goalsOld = (s.goalVer || 0) < 12 || s.goal === undefined;      // saved before the last goals rework (0.5.203: version 2, 0.5.249: version 3, 0.5.253: version 4, 0.5.273: version 5, 0.5.274: version 6, 0.5.278: version 7, 0.5.284: version 8, 0.5.315: version 9, 0.5.316: version 10, 0.5.318: version 11, 0.5.339: version 12, four ways)
  const slotsOld = s.slots === undefined;     // saved before the five places (0.5.277)
  const skillsOld = s.skillVer === undefined;   // saved before skills cost points (0.5.353)
  const callsOld = s.calls === undefined;     // saved before the calls (0.5.364)
  const headsOld = s.heads === undefined;     // saved before the boring heads (0.5.253)
  const goalList = { 2: GOALS_V2, 3: GOALS_V3, 4: GOALS_V4, 5: GOALS_V5, 6: GOALS_V6, 7: GOALS_V7, 8: GOALS_V8, 9: GOALS_V9, 10: GOALS_V10, 11: GOALS_V11 }[s.goalVer], goalWas = goalList ? goalList.slice(0, s.goal || 0).concat(s.goalDone || []) : [];
  if (goalWas.includes('skill1')) goalWas.push('stones', 'shovel1'); if (goalWas.includes('barrow')) goalWas.push('sold500'); if (goalWas.includes('sieve')) goalWas.push('hopper'); if (goalWas.includes('power')) goalWas.push('pickplus'); if (s.goalVer < 7 && goalWas.includes('hopper')) goalWas.push('furnace'); // new in 0.5.273 / 0.5.274, in places already passed
  const d = newState(s.seed, s.name); if (s.site === undefined) s.site = 1;   // buildings still at their places of before 0.5.289, see umzug.js
  // before 0.5.82 belts and tracks were bought as 2 m pieces (curves: 90°, r = 2 m) – now the stock is in metres
  if (s.metres === undefined && s.items) {
    if (s.items.band) s.items.band = s.items.band * 2;
    s.items.gleis = Math.round(((s.items.gleis || 0) * 2 + (s.items.gleis_kurve || 0) * Math.PI) * 10) / 10;
    if (s.items.gleis_kurve) s.items.gleis_kurve = 0;
  }
  if (s.beltPw === undefined && s.placed.some((p) => p.t === 'band')) s.beltNews = 1;   // belts need power now (0.5.318): say so once
  if (s.run === undefined) firstRun(s, REAL_SECONDS_PER_DAY, DAY_MINUTES);   // clock for the best times (0.5.283)
  if (s.bore === undefined) firstBore(s);   // extensions of the boring machine (0.5.280)
  const tinOld = s.tin === undefined; if (s.conts === undefined) { s.conts = []; s.held = null; }   // saved before the tin everybody begins with
  for (const k in d) if (s[k] === undefined && !(tinOld && k === 'slots')) s[k] = d[k];
  // 0.5.86: the transfer station is gone (replaced by the Annahme at the buyer) – built and stored ones are refunded
  if (s.items.station || s.placed.some((p) => p.t === 'station')) {
    const n = (s.items.station || 0) + s.placed.filter((p) => p.t === 'station').length;
    s.placed = s.placed.filter((p) => p.t !== 'station');
    s.money = Math.round((s.money + n * STATION_REFUND) * 100) / 100;
    s.stationRefund = { n, money: n * STATION_REFUND };
  }
  delete s.items.station; if (s.known) delete s.known.station;
  // 0.5.200: cave-ins and timber props are gone – built and stored props are refunded (6 € each), the old cave cells are dropped
  { const n = (s.items.stuetze || 0) + s.placed.filter((p) => p.t === 'stuetze').length;
    if (n) { s.placed = s.placed.filter((p) => p.t !== 'stuetze'); s.money = Math.round((s.money + n * PROP_REFUND) * 100) / 100; }
    delete s.items.stuetze; if (s.known) delete s.known.stuetze; delete s.cave;
    for (const p of s.placed) if (p.t === 'bagger') { delete p.prop; delete p.np; } }
  // 0.5.231: only one belt left – heavy-duty belts (built and stored) become normal ones, the difference in price is paid back
  { let m = s.items.schwerband || 0; if (m) s.items.band = r1((s.items.band || 0) + m);
    for (const p of s.placed) if (p.t === 'band' && p.heavy) { m += p.len || 2; delete p.heavy; delete p.st; }
    if (m > 0) { const money = Math.round(m * HEAVY_REFUND * 100) / 100; s.money = Math.round((s.money + money) * 100) / 100; s.beltRefund = { m: r1(m), money }; }
    delete s.items.schwerband; if (s.known) delete s.known.schwerband; }
  for (const k in d.items) if (s.items[k] === undefined) s.items[k] = 0;
  for (const k in d.skills) if (s.skills[k] === undefined) s.skills[k] = 0;
  if (!s.toolUp) s.toolUp = {};
  if (s.stats.maxDepth === undefined) s.stats.maxDepth = 0;
  if (s.stats.beltPit === undefined) s.stats.beltPit = (s.stats.pitKg || 0) > 0 && beltMetres(s) >= 8 ? 1 : 0; // before 0.5.247 not recorded
  if (s.stats.beltKg === undefined) s.stats.beltKg = s.stats.beltPit ? s.stats.pitKg || 0 : 0; // before 0.5.249 not recorded
  if (!s.meta.perks) s.meta.perks = {};
  if (!s.meta.ach) s.meta.ach = {};
  if (!s.meta.finds) s.meta.finds = {};
  if (!s.meta.wert) s.meta.wert = {};
  // pieces you own or have built count as known (stay in the build bar)
  for (const k in s.items) if (s.items[k] > 0) s.known[k] = 1;
  for (const p of s.placed) s.known[p.t] = 1;
  if (!s.meta.best) s.meta.best = { depth: 0, earned: 0 };
  // whoever bought the boring machine for 3 million keeps its full depth (0.5.253)
  if (headsOld && (s.items.tbm > 0 || s.placed.some((p) => p.t === 'tbm') || (s.shafts || []).length)) for (const id of ['tbm2', 'tbm3', 'tbm4']) if (!s.gear.includes(id)) s.gear.push(id);
  // goals were reworked in 0.5.203 (fewer, new order): everything already fulfilled counts as done, without a second reward
  // 0.5.249: more and smaller goals; whoever already had the belt goal is not sent back to the first steps
  if (goalsOld) {
    // 0.5.339: whoever was past the wheelbarrow finds the four ways open; what was done or is there already counts, nothing is paid for it
    const had = new Set(goalWas), begun = WAYS.some((w) => w.goals.some((g) => had.has(g.id))) || (!!s.stats.beltPit && beltMetres(s) >= 8);
    s.goalDone = GOALS.filter((g) => had.has(g.id) || g.check(s) || (begun && START.includes(g))).map((g) => g.id);
  }
  if (!s.goalDone) s.goalDone = [];
  // 0.5.352: the order is free and rewards wait in the tablet. What an older save has already fulfilled counts as done, without money; the next task of each way is pinned
  if ((s.goalVer || 0) < 13) {
    if (START.slice(0, FIRST).every((g) => s.goalDone.includes(g.id))) for (const g of GOALS) if (!s.goalDone.includes(g.id) && g.check(s)) s.goalDone.push(g.id);
    s.goalClaim = []; s.pins = TASKS.slice(0, -1).map((w) => w.goals.find((g) => !s.goalDone.includes(g.id))).filter(Boolean).slice(0, MAX_PINS).map((g) => g.id); s.goalVer = 13;
  }
  s.goalClaim = (s.goalClaim || []).filter((id) => GOALS.some((g) => g.id === id)); s.pins = (s.pins || []).filter((id) => GOALS.some((g) => g.id === id));
  // 0.5.353: skills cost points now. Older levels are not converted (Julian): all start at zero, with the points for what is already done
  if (skillsOld) { s.skills = { ...d.skills }; s.marks = marksOf(s); s.sp = marksWorth(s.marks) + s.goalDone.filter((id) => !s.goalClaim.includes(id)).reduce((a, id) => a + ((GOALS.find((g) => g.id === id) || {}).p || 0), 0); s.skillVer = 1; s.skillNew = 1; }
  s.goal = s.goalDone.length;
  // v0.2 -> v0.3: containers become real objects; old ones wait in front of the shop
  if (!s.conts.length) {
    let i = 0;
    for (const id of s.containers) if (id !== 'haende' && !s.conts.some((c) => c.id === id)) {
      const D = { x: LAYOUT.spawn.x - 2, z: LAYOUT.spawn.z - 2 };
      s.conts.push({ uid: s.nextUid++, id, where: 'world', x: D.x + 1.6 + i * 1.1, y: null, z: D.z + 1.2, yaw: 0, load: {} }); i++;
    }
  }
  if (slotsOld) firstSlots(s); else syncSlots(s);
  if (tinOld) firstTin(s);
  if (callsOld) firstCalls(s);
  payOutStock(s); // last: everything above still looks at what the save had in stock
  return s;
}

const r3 = (v) => Math.round(v * 1000) / 1000;


export class Game {
  constructor(state, world) {
    this.s = state;
    this.world = world;        // { dig(x,y,z,R,a)->bool, materialAt(x,y,z), insideProperty(x,z), sellPit? {x,y,z} }
    // the Annahme (drop pit) next to the buyer's scale: a fixed logistics sink that sells at once
    // (0.5.289: two of them, the second one is meant for mine carts)
    this.pits = [world && world.sellPit, world && world.cartPit].filter(Boolean).map((P, n) => ({ t: 'abwurf', x: P.x, y: P.y, z: P.z, yaw: 0, load: {}, fixed: true, n }));
    this.pit = this.pits[0] || null; this.pitN = 0;
    this.listeners = [];
    this.digCooldown = 0;
    this.power = new Power(this); this.toolUseT = 0; this.player = { x: 0, y: 0, z: 0 };
  }
  on(fn) { this.listeners.push(fn); }
  emit(ev) { for (const l of this.listeners) l(ev); }

  tool() { return TOOLS.find((t) => t.id === this.s.tool) || TOOLS[0]; }
  // ---- containers ----
  sk(id) { return skillSum(id, this.s.skills[id]) / 100; }   // what a skill is worth now: 0.3 = 30 % (stamina: 0.3 = 30 points)
  orderPay(v) { return Math.round(v * (1 + this.sk('auftraege'))); }   // the bonus of any order with the skill; every display uses it too
  // your hands carry finds, one per place (never soil); the carrying skill adds places
  handSlots() { return FUND.hands + (this.s.skills.tragkraft || 0); }
  roomIn(h) { return h ? this.capOf(h) - this.loadOf(h.load) : 0; }   // (bare hands hold no material)
  isSack(c) { return !!c && !!(CONTAINERS.find((x) => x.id === c.id) || {}).sack; }
  capOf(c) { if (this.isSack(c)) return Math.max(0.001, this.loadOf(c.load)); /* (nothing goes back into a sack) */ return r3(CONTAINERS.find((x) => x.id === c.id).cap); }
  loadOf(load) { let t = 0; for (const k in load) t += load[k]; return r3(t); }
  held() { return this.s.conts.find((c) => c.uid === this.s.held) || null; }
  isBarrow(c) { return !!c && !!(CONTAINERS.find((x) => x.id === c.id) || {}).barrow; }
  barrowSpeed() { const h = this.held(); const it = h && CONTAINERS.find((x) => x.id === h.id); return it && it.speed ? Math.min(1.2, it.speed * (1 + this.sk('karre'))) : 1; }
  holdingBarrow() { return this.isBarrow(this.held()); }
  // several buckets with you (0.5.277): is the one in your hand full (room = true) or emptied (room = false), the next one that still has room / something in it takes its place
  turnBucket(room) {
    const s = this.s, h = this.held(); if (!isBucket(h) || !s.slots) return false;
    const ok = (c) => (room ? this.capOf(c) - this.loadOf(c.load) > 0.0005 : this.loadOf(c.load) > 0.001);
    const at = slotOfCont(s, h.uid); if (at < 0 || ok(h)) return false;
    for (let k = 1; k < SLOTS; k++) {
      const q = s.slots[(at + k) % SLOTS], c = q && q.c !== undefined ? s.conts.find((x) => x.uid === q.c) : null;
      if (c && c.where === 'belt' && ok(c)) { h.where = 'belt'; c.where = 'hand'; s.held = c.uid; return true; }
    }
    return false;
  }
  // Where freshly dug material goes: held bucket > nearest standing container (3 m) > the ground beside you.
  // below the top half metre soil is too firm for bare hands and a spoon (0.5.316)
  tooFirm(t, mat, depth) { return !!t.soft && mat === 'erde' && depth > t.soft; }
  // why a part cannot be had right now, or '' (0.5.320: parts are paid when they are placed)
  lacks(it, units = 1) {
    const s = this.s;
    if (it.requires && !s.gear.includes(it.requires)) return 'requires';
    if (!afterOk(it, s)) return 'needLok';
    if (it.id === 'tbm' && !tbmUnlocked(s)) return 'needDeep';
    if (it.needs && Object.keys(this.needsMiss(it.needs)).length) return 'noMetal';
    return s.money < Math.round(itemPrice(s, it) * units * 100) / 100 ? 'money' : '';
  }
  payFor(it, units) { const e = Math.round(itemPrice(this.s, it) * units * 100) / 100; if (it.needs) this.takeNeeds(it.needs); this.s.money = Math.round((this.s.money - e) * 100) / 100; return e; }
  // where a picked up stone goes: like the soil you dig, and also into the barrow you are holding
  stoneTarget(px, py, pz) { const h = this.held(); return this.isBarrow(h) ? { c: h, cap: this.capOf(h), load: h.load } : this.digTarget(px, py, pz); }
  // everything you carry that can be poured out: what is in your hand (bucket, barrow or bare hands), then the other buckets on you (0.5.334: like the scale, one press empties all)
  pourLoads() { const h = this.held(); return [h ? h.load : this.s.carry, ...this.s.conts.filter((c) => c.where === 'belt' && c !== h && isBucket(c) && !this.isSack(c)).map((c) => c.load)]; }
  carriedAll(takes = () => true) { let kg = 0; for (const L of this.pourLoads()) for (const m in L) if (takes(m)) kg += L[m]; return kg; }
  // pours up to room kg into a load → { kg, mats }
  pourOut(into, room, takes = () => true) {
    let left = room; const mats = {};
    for (const src of this.pourLoads()) {
      let have = 0; for (const m in src) if (takes(m)) have += src[m];
      if (have <= 0.001 || left <= 0.0005) continue;
      const amt = Math.min(have, left); left -= amt;
      for (const m in src) { if (!takes(m)) continue; const part = src[m] * amt / have; mats[m] = (mats[m] || 0) + part; src[m] = r3(src[m] - part); if (src[m] <= 0.001) delete src[m]; }
    }
    for (const m in mats) into[m] = r3((into[m] || 0) + mats[m]);
    return { kg: room - left, mats };
  }
  // … and with several buckets on you, all of them in turn, the one in your hand first (0.5.333)
  stoneStores(px, py, pz) {
    const s = this.s, h = this.held(), at = isBucket(h) && !this.isSack(h) && s.slots ? slotOfCont(s, h.uid) : -1, out = [this.stoneTarget(px, py, pz)];
    if (at >= 0) for (let k = 1; k < SLOTS; k++) {
      const q = s.slots[(at + k) % SLOTS], c = q && q.c !== undefined ? s.conts.find((x) => x.uid === q.c) : null;
      if (c && c.where === 'belt' && isBucket(c)) out.push({ c, cap: this.capOf(c), load: c.load });
    }
    return out.filter((T) => T.load && !T.ground);
  }
  // what is full is passed over; is there nothing else, the full one next to you says so (full: true) instead of letting everything fall to the ground
  digTarget(px, py, pz) { const T = this.findTarget(px, py, pz); if (!T.ground) return T; const F = this.findTarget(px, py, pz, true); return F.ground ? T : { ...F, full: true }; }
  findTarget(px, py, pz, any = false) {
    const h = this.held();
    if (h) return this.isBarrow(h) ? { blocked: 'barrowHands' } : this.isSack(h) ? { blocked: 'sackHands' } : { c: h, cap: this.capOf(h), load: h.load, name: CONTAINERS.find((x) => x.id === h.id).name };
    // a hopper (automation) next to you takes the dirt directly
    let hop = null, hd = 3.2;
    for (const p of this.s.placed) {
      if (p.t !== 'trichter') continue;
      const d = Math.hypot(p.x - px, p.z - pz), ld = p.load ? Object.values(p.load).reduce((a, b) => a + b, 0) : 0;
      if (d < hd && Math.abs(p.y - py) < 2.5 && (any || ld < LOGI.hopperCap - 0.1)) { hd = d; hop = p; }
    }
    if (hop) { if (!hop.load) hop.load = {}; return { c: null, hopper: hop, cap: LOGI.hopperCap, load: hop.load, name: { de: 'Trichter', en: 'Hopper' } }; }
    // the bucket of a bucket hoist hanging next to you (e.g. at the bottom of its shaft)
    let eb = null, ed = 2.6;
    for (const p of this.s.placed) {
      if (p.t !== 'eimerzug') continue;
      const d = Math.hypot(p.x - px, p.z - pz);
      if (d < ed && Math.abs(p.y + (p.by || 0) + 0.3 - py) < 2.0 && (any || this.loadOf(p.load || {}) < kranCap(p) - 0.1)) { ed = d; eb = p; }
    }
    if (eb) { if (!eb.load) eb.load = {}; return { c: null, eimer: eb, cap: kranCap(eb), load: eb.load, name: { de: 'Eimerzug', en: 'Bucket hoist' } }; }
    // the foot of a bucket elevator next to you takes the dirt directly
    let bw = null, bwd = 2.6;
    for (const p of this.s.placed) {
      if (p.t !== 'becherwerk') continue;
      const d = Math.hypot(p.x - px, p.z - pz);
      if (d < bwd && Math.abs(p.y - py) < 2.5 && (any || this.loadOf(p.load || {}) < LOGI.becherCap - 0.1)) { bwd = d; bw = p; }
    }
    if (bw) { if (!bw.load) bw.load = {}; return { c: null, becher: bw, cap: LOGI.becherCap, load: bw.load, name: { de: 'Becherwerk', en: 'Bucket elevator' } }; }
    // a mine cart next to you as well
    let cart = null, cd = 2.6;
    for (const p of this.s.placed) {
      if (p.t !== 'lore') continue;
      const d = Math.hypot(p.x - px, p.z - pz), ld = p.load ? Object.values(p.load).reduce((a, b) => a + b, 0) : 0;
      if (d < cd && Math.abs(p.y - py) < 2.2 && (any || ld < capOfCart(p) - 0.1)) { cd = d; cart = p; }
    }
    if (cart) { if (!cart.load) cart.load = {}; return { c: null, cart, cap: capOfCart(cart), load: cart.load, name: cart.big ? { de: 'Große Lore', en: 'Big mine cart' } : { de: 'Lore', en: 'Mine cart' } }; }
    // and a conveyor belt you dig next to (distance to the belt line, anywhere along it)
    let belt = null, bld = 2.0;
    for (const p of this.s.placed) {
      if (p.t !== 'band') continue;
      const ux = Math.sin(p.yaw), uz = Math.cos(p.yaw), hl = (p.len || 2) / 2;
      const t = Math.max(-hl, Math.min(hl, (px - p.x) * ux + (pz - p.z) * uz));
      const d = Math.hypot(p.x + ux * t - px, p.z + uz * t - pz), by = p.y + (p.h || 0) * t / (2 * hl);
      if (d < bld && py > by - 2.2 && py < by + 1.5 && (any || this.loadOf(p.load || {}) < beltHeap(p) - 0.1)) { bld = d; belt = p; }
    }
    if (belt) { if (!belt.load) belt.load = {}; return { c: null, belt, cap: beltHeap(belt), load: belt.load, name: { de: 'Förderband', en: 'Conveyor belt' } }; }
    let best = null, bd = 3.2;
    for (const c of this.s.conts) {
      if (c.where !== 'world' || c.y === null || any && (this.isSack(c) || c.shelf !== undefined)) continue;
      const d = Math.hypot(c.x - px, c.z - pz);
      if (d < bd && Math.abs(c.y - py) < 2.5 && (any || this.loadOf(c.load) < this.capOf(c) - 0.001)) { bd = d; best = c; }
    }
    if (best) return { c: best, cap: this.capOf(best), load: best.load, name: CONTAINERS.find((x) => x.id === best.id).name };
    return { c: null, ground: true, cap: Infinity, load: {}, name: { de: 'kein Behälter', en: 'no container' } };   // it falls down beside you
  }
  // choice of the spot for loosened rock: not onto something you built, gladly where a clearing conveyor or the foot of a bucket elevator reaches it
  spoilAvoid(x, z, py) {
    let v = 0;
    for (const p of this.s.placed) {
      if (Math.abs(p.y - py) > 2.5) continue;
      const d0 = Math.hypot(p.x - x, p.z - z), hl = (p.len || 0) / 2;
      if (d0 > 5 + hl) continue;
      if (p.t === 'raeumer' || p.t === 'becherwerk') { if (d0 < (p.t === 'raeumer' ? RAEUMER.reach : BECHER_PICK.reach) - 0.3) v = Math.min(v, -10); }
      const ux = Math.sin(p.yaw || 0), uz = Math.cos(p.yaw || 0), u = p.t === 'becherwerk' ? 0 : Math.max(-hl, Math.min(hl, (x - p.x) * ux + (z - p.z) * uz));
      if (Math.hypot(p.x + ux * u - x, p.z + uz * u - z) < 1.1) return 20;
    }
    return v;
  }
  // the ground under heaps was dug away (by hand, TBM, excavator, bucket-wheel excavator): they sink to the new ground
  settleHeapsAt(x, y, z, R) {
    if (this.world.floorY) { const fl = (a, b, c) => this.world.floorY(a, b, c); if (settleStones(this.s.stones, fl, x, y, z, R)) this.stoneV = (this.stoneV || 0) + 1; if (settleStones(this.s.finds, fl, x, y, z, R)) this.findV = (this.findV || 0) + 1; }
    if (this.world.floorY && this.s.heaps && this.s.heaps.length) settleHeaps(this.s, (a, b, c) => this.world.floorY(a, b, c), x, y, z, R);
  }
  // Shovel up a heap lying on the ground: the share of every material goes where fresh dirt would go (digTarget).
  // No find roll, no depth, no dug-kg statistics – the material was dug (and counted) once already.
  digHeap(cmd) {
    const s = this.s, t = this.tool();
    const h = (s.heaps || []).find((q) => q.id === cmd.heap);
    if (!h) return this.fail('nothing');
    if (!toolScoops(t)) return this.fail('notScoop');   // pickaxes, jackhammers and drills loosen only
    const cost = t.stamina * LOOSE.scoopStamina;
    const tired = s.stamina < cost;
    if (this.underwater) return this.fail('underwater');
    this.turnBucket(true);
    const tg = this.digTarget(cmd.px ?? h.x, cmd.py ?? h.y, cmd.pz ?? h.z);
    if (tg.blocked || tg.ground) return this.fail(tg.blocked || 'needCont');
    const free = tg.cap - this.loadOf(tg.load);
    if (tg.full || free <= 0.0005) return this.fail('full');
    if (t.power) { this.toolUseT = 0.7; if (!this.powerUse('tool', cmd.px ?? h.x, cmd.py ?? h.y, cmd.pz ?? h.z, t.kw || 5)) return this.fail(this.power.fail); } // the vacuum needs power
    const per = this.digKg(t) * LOOSE.scoopKg;
    const mat = heapDominant(h.load);
    const got = takeFromHeap(s, h.id, Math.min(free, per), cmd.px === undefined ? null : [cmd.px, cmd.pz]);
    if (got.kg <= 0) return this.fail('nothing');
    for (const m in got.taken) tg.load[m] = r3((tg.load[m] || 0) + got.taken[m]);
    if (t.sucks) work(s, 'vacuum', got.kg);
    s.stamina = Math.max(0, s.stamina - cost);
    this.digCooldown = this.strikeTime(this.digInterval(t) * LOOSE.scoopInterval, cost, tired);
    const res = { ok: true, heap: true, tired, mat, kg: got.kg, x: h.x, y: h.y, z: h.z, into: tg.c ? tg.c.uid : null };
    return res;
  }
  maxStamina() { return 100 + Math.round(100 * this.sk('ausdauer')); }
  // exhausted: every strike takes as long as catching your breath for it would (so resting in between is neither better nor worse)
  strikeTime(normal, cost, tired) { return tired ? Math.max(normal * 1.3, 0.82 + cost / this.staminaRegen()) : normal; }
  staminaRegen() { return 16 * (1 + 0.5 * this.sk('ausdauer')); } // per second while you rest (0.5.274: the skill speeds it up)
  // ---- tunnel boring machine: bores straight down 0.35 m/s, 18 kg per 0.3 m into its buffer ----
  // clearing machine (0.5.210) and bucket elevator foot (0.5.212): pull heaps in reach into the buffer, the logistics carries them off
  raeumerTick(dt) {
    const s = this.s;
    for (const p of s.placed) {
      const rae = p.t === 'raeumer';
      if (!rae && p.t !== 'becherwerk') continue;
      if (!p.load) p.load = {};
      const cap = rae ? RAEUMER.cap : LOGI.becherCap, reach = rae ? RAEUMER.reach : BECHER_PICK.reach;
      const buf = this.loadOf(p.load);
      if (buf >= cap - 0.01) { if (rae) p.st = 'full'; continue; }
      const near = (s.heaps || []).filter((h) => !h.pal && Math.hypot(h.x - p.x, h.z - p.z) < reach && h.y > p.y - 2.5 && h.y < p.y + 2.5);
      if (!near.length) { if (rae) p.st = 'idle'; continue; }
      if (rae) { // the clearing conveyor needs power to pull; the elevator foot only fills its buffer (its motor runs at the head)
        if (!this.powerUse(p, p.x, p.y, p.z, DEMAND.raeumer)) { p.st = this.power.fail || 'noPower'; continue; }
        p.st = 'run';
      }
      near.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
      let want = Math.min((rae ? RAEUMER.rate : LOGI.becherRate) * this.beltMulOf() * dt, cap - buf);
      for (const h of near) {
        if (want <= 0.0005) break;
        const got = takeFromHeap(s, h.id, want);
        if (got.kg <= 0) continue;
        for (const m in got.taken) p.load[m] = r3((p.load[m] || 0) + got.taken[m]);
        want -= got.kg; if (rae) work(s, 'clear', got.kg);
      }
    }
  }
  beltMulOf() { return [1, 2, 4, 8][this.beltLevel()]; }
  tbmTick(dt) {
    this.shaftParts();
    const s = this.s; if (s.mech) mechTick(s, dt, (e) => this.emit(e));
    for (const p of s.placed) {
      if (p.t !== 'tbm') continue;
      if (!p.load) p.load = {};
      const sh = this.shaftOf(p);
      if (!p.on) continue;
      if (this.solesDue(sh, p)) continue; // a chamber waits for something that stands in its way
      if (p.soles.length && (p.oy ?? p.y) - p.y >= Math.max(...p.soles) + SCHACHT.sump - 1e-6) { p.on = false; p.state = 'done'; this.emit({ type: 'tbm', on: false, done: true }); continue; }
      if ((p.oy ?? p.y) - p.y >= boreDepth(s.gear) - 1e-6) { p.on = false; p.state = 'head'; this.emit({ type: 'tbm', on: false, head: true }); continue; } // the rock is too hard for this head
      if (stageStops(s, sh, (p.oy ?? p.y) - p.y)) { p.state = 'stage'; continue; } // a new layer: it waits for its extension and goes on by itself (0.5.280)
      if (p.blk) { const q = clearWay(this, () => boreBlock(s.placed, sh, p)); if (q) { this.boreStop(p, q); continue; } delete p.blk; } // still in the way: it stands and takes no power
      const dNow = (p.oy ?? p.y) - p.y; p.hold = 1 / (1 - this.sk('wartung')); wearIn(p, dNow); const left = headLeft(p, dNow), worn = left < WEAR.slow;
      if (worn && !p.wornTold) this.emit({ type: 'tbm', on: true, worn: true }); p.wornTold = worn;
      if (left <= 0.001) { p.state = 'worn'; continue; } // the head is used up (0.5.281)
      // built-in vertical conveyor: the yield comes up at the start point – a belt there carries it off (logistics); nothing is sold without a belt
      const buf = Object.values(p.load).reduce((a, b) => a + b, 0);
      if (buf >= 600) { p.state = 'full'; continue; }
      // power comes down the machine's own supply line from where it started
      const g = this.powerUse(p, p.ox ?? p.x, p.oy ?? p.y, p.oz ?? p.z, DEMAND.tbm);
      if (!g) { p.state = this.power.fail; continue; }
      p.state = 'run';
      p.acc = (p.acc || 0) + 0.35 * (worn ? WEAR.slowMul : 1) * (this.cond('gestein') ? 0.8 : 1) * dt;
      while (p.acc >= 0.3) {
        if (stageStops(s, sh, (p.oy ?? p.y) - p.y) || headLeft(p, (p.oy ?? p.y) - p.y) <= 0.001) { p.acc = 0; break; }
        p.acc -= 0.3;
        const by = p.y - 1.1;
        const mat = this.world.materialAt(p.x, by, p.z);
        if ((MATERIALS[mat] || {}).hardness >= 99) { p.on = false; p.state = 'core'; this.emit({ type: 'tbm', on: false, core: true }); break; }
        { const q = clearWay(this, () => boreBlock(s.placed, sh, p)); if (q) { this.boreStop(p, q); p.acc = 0; break; } } // built things keep their ground (0.5.332)
        this.carveShaft(sh, p.y - 0.7, p.y + 0.3);
        this.settleHeapsAt(p.x, by, p.z, SCHACHT.R);
        p.load[mat] = r3((p.load[mat] || 0) + 54);
        s.stats.dugKg = r3((s.stats.dugKg || 0) + 54); work(s, 'bore', 0.3);
        this.findRoll(54, (p.oy ?? p.y) - by, 'tbm');
        if (!s.stats.found) s.stats.found = {};
        if (!s.stats.found[mat]) { s.stats.found[mat] = 1; this.emit({ type: 'found', mat }); }
        p.y = r3(p.y - 0.3);
        s.stats.maxDepth = Math.max(s.stats.maxDepth || 0, r3((p.oy ?? p.y) - p.y));
        this.shaftGrow(sh, p);
        s.stats.minY = Math.min(s.stats.minY ?? 1e9, r3(p.y - 1.5));
      }
    }
  }
  // bars out of the held container or the hands into `to`, never more than `left` asks for (gift: test mode)
  // bars you have ready for the machine p: what you carry and the pallets around it (0.5.292)
  barsReady(left, p) { const h = this.held(), src = h ? h.load : this.s.carry, L = palletsAt(this.s, p); let kg = 0; for (const m in left) kg += Math.min(left[m], (src[m] || 0) + inPallets(L, m)); return kg; }
  // bars for a purchase: what you carry, all pallets, all silos → what is still missing · take them (0.5.300)
  carriedLoad() { const h = this.held(); return h ? h.load : this.s.carry; }
  needsMiss(need) { const src = this.carriedLoad(), rest = {}; for (const m in need) { const r = need[m] - (src[m] || 0); if (r > 0.001) rest[m] = r; } return siloHas(this.s, rest); }
  takeNeeds(need) { const src = this.carriedLoad(), rest = {}; for (const m in need) { const a = Math.min(need[m], src[m] || 0); if (a > 0) { src[m] = r3(src[m] - a); if (src[m] <= 0.001) delete src[m]; } if (need[m] - a > 0.0005) rest[m] = r3(need[m] - a); } takeOut(this.s, rest); }
  giveBars(left, to, gift = false, p = null) {
    const h = this.held(), src = h ? h.load : this.s.carry, had = { ...src }; let kg = 0;
    for (const m in left) { const a = gift ? left[m] : r3(Math.min(left[m], src[m] || 0)); if (a <= 0.0005) continue; to[m] = r3((to[m] || 0) + a); kg += a; if (!gift) { src[m] = r3(src[m] - a); if (src[m] <= 0.001) delete src[m]; } }
    if (!gift && p) { const need = {}; for (const m in left) need[m] = Math.max(0, left[m] - Math.min(left[m], had[m] || 0)); const got = takeBars(this.s, palletsAt(this.s, p), need); for (const m in got) { to[m] = r3((to[m] || 0) + got[m]); kg += got[m]; } }
    return kg;
  }
  // ---- the shaft of a boring machine (0.5.243, see schacht.js) ----
  // power and hoppers at the soles; chambers cut before 0.5.246 are widened
  shaftParts() {
    const s = this.s;
    for (const sh of s.shafts || []) {
      if (!sh.soles.length) continue;
      if (sh.rv !== ROOM.v) { for (const d of sh.soles) this.cutRoom(sh, d); sh.rv = ROOM.v; }
      for (const q of partsOf(sh)) if (!s.placed.some((p) => p.shaft === q.shaft && p.sole === q.sole && p.t === q.t)) { s.placed.push(q); this.emit({ type: 'placed', p: q }); }
    }
  }
  cutRoom(sh, d) {
    const R = roomSpec(sh, d);
    if (this.world.room) this.world.room(R);
    this.s.digs.push({ rm: R });
  }
  // the shaft that belongs to machine p; machines from older saves get theirs here (their narrow hole is widened in one go)
  shaftOf(p) {
    const s = this.s; if (!s.shafts) s.shafts = [];
    if (!p.soles) p.soles = [];
    let sh = p.sid && s.shafts.find((q) => q.id === p.sid);
    if (sh) return sh;
    const top = p.oy ?? p.y;
    sh = s.shafts.find((q) => Math.hypot(q.x - p.x, q.z - p.z) < 0.5); // put back over an existing shaft
    if (!sh) {
      sh = { id: 1 + Math.floor(Math.random() * 1e9), x: p.x, z: p.z, yaw: p.yaw || 0, top, bottom: top, lb: top, soles: [] };
      s.shafts.push(sh);
      this.carveShaft(sh, Math.min(p.y, top) - 0.7, top + 2);
      if (p.y < top - 0.5) this.shaftGrow(sh, p);
    } else { p.y = sh.bottom; p.x = sh.x; p.z = sh.z; p.oy = sh.top; p.ox = sh.x; p.oz = sh.z; p.yaw = sh.yaw; if (sh.head) { Object.assign(p, sh.head); delete sh.head; } } // (its head is as worn as it was, 0.5.304)
    p.sid = sh.id;
    return sh;
  }
  carveShaft(sh, y0, y1) {
    if (this.world.shaft) this.world.shaft(sh.x, sh.z, SCHACHT.R, y0, y1); else this.world.dig(sh.x, (y0 + y1) / 2, sh.z, SCHACHT.R, 3);
    this.s.digs.push({ sh: [r3(sh.x), r3(sh.z), SCHACHT.R, r3(y0), r3(y1)] });
  }
  boreStop(p, q) { p.state = 'blocked'; p.blk = [q.t === 'band' && q.steil ? 'steilband' : q.t, r3(q.x), r3(q.z)]; }
  // cuts the chambers the shaft has passed; true = one cannot be cut yet because something stands there
  solesDue(sh, p) {
    for (const d of p.soles) if (sh.top - p.y >= d + SCHACHT.sump - 1e-6 && !sh.soles.includes(d)) { const q = clearWay(this, () => roomBlock(this.s.placed, roomSpec(sh, d))); if (q) { this.boreStop(p, q); return true; } this.buildSole(sh, d); }
    return false;
  }
  // the machine went deeper: ladder follows just above it, soles it has passed are cut into the wall
  shaftGrow(sh, p) {
    sh.bottom = r3(Math.min(sh.bottom, p.y));
    this.solesDue(sh, p);
    sh.lb = r3(Math.min(sh.lb, sh.top, sh.bottom + SCHACHT.ladderTop));
  }
  buildSole(sh, d) {
    if (!sh.soles.length) sh.rv = ROOM.v;
    this.cutRoom(sh, d);
    sh.soles.push(d); sh.soles.sort((a, b) => a - b);
    this.emit({ type: 'sole', d });
  }
  // ---- tunnel excavator (0.5.111): digs a level / gently sloping tunnel, optionally lays belt behind itself ----
  // u = metres driven (horizontal), slope = rise per metre (negative = down). The cutter sits 2 m ahead of the centre.
  baggerTick(dt) {
    const s = this.s;
    for (const p of s.placed) {
      if (p.t !== 'bagger' || !p.on) continue;
      if (!p.load) p.load = {};
      if ((p.u || 0) >= p.len - 1e-6) { p.on = false; p.state = 'done'; this.emit({ type: 'bagger', done: true }); continue; }
      if (this.loadOf(p.load) > BAGGER.cap - BAGGER.kgStep - 0.01) { p.state = 'full'; continue; }
      const g = this.powerUse(p, p.ox ?? p.x, p.oy ?? p.y, p.oz ?? p.z, DEMAND.bagger);
      if (!g) { p.state = this.power.fail; continue; }
      if (!p.state || ['off', 'noPower', 'lowPower', 'full'].includes(p.state)) p.state = 'run'; // (money / blocked stay shown until a step works again)
      p.acc = (p.acc || 0) + BAGGER.speed * dt;
      while (p.acc >= BAGGER.step && p.on) {
        if (this.loadOf(p.load) > BAGGER.cap - BAGGER.kgStep - 0.01) { p.state = 'full'; p.acc = 0; break; }
        const r = this.baggerStep(p);
        if (r !== 'ok') { p.state = r; p.acc = 0; if (r === 'core' || r === 'outside') { p.on = false; } break; }
        p.acc -= BAGGER.step; p.state = 'run';
        if ((p.u || 0) >= p.len - 1e-6) break;
      }
    }
  }
  // ---- bucket-wheel excavators (0.5.130, see srad.js) ----
  sradTick(dt) { sradTick(this, dt); }
  // one dig step; returns 'ok' or the reason it stopped: money | blocked | outside | core
  baggerStep(p) {
    const s = this.s, w = this.world;
    const dx = Math.sin(p.yaw), dz = Math.cos(p.yaw), sl = p.slope || 0, ox = p.ox ?? p.x, oy = p.oy ?? p.y, oz = p.oz ?? p.z;
    const u0 = p.u || 0, u1 = Math.min(p.len, u0 + BAGGER.step), du = u1 - u0;
    if (!p.id) p.id = 1 + Math.floor(Math.random() * 1e9);
    // cutter position
    const hu = u1 + BAGGER.reach, cx = ox + dx * hu, cz = oz + dz * hu, cy = oy + sl * hu + BAGGER.R;
    if (!w.insideProperty(cx, cz)) return 'outside';
    const mat = w.materialAt(cx, cy, cz), M = MATERIALS[mat];
    if (!M || M.hardness >= 99) return 'core';
    // nothing built by the player may lose its footing
    for (const q of s.placed) {
      if (q === p || q.bg === p.id) continue;
      if (Math.hypot(q.x - cx, q.z - cz) < BAGGER.R + 1.0 && q.y < cy + BAGGER.R && q.y + 2.5 > cy - BAGGER.R) return 'blocked';
    }
    // … nor may the tunnel take the ground from under something that stands above it (0.5.270)
    if (w.undermines && w.undermines(cx, cy, cz, BAGGER.R, 3, (q) => q === p || q.bg === p.id)) return 'blocked';
    // what has to be laid behind: belt pieces (2 m) up to the rear outlet
    const q1 = u1 - BAGGER.rear, lays = [];
    let nb = p.nb || 0, cost = 0;
    while (p.band && q1 >= 2 * nb) {
      const c = 2 * nb + 1;
      lays.push({ t: 'band', x: ox + dx * c, y: oy + sl * c, z: oz + dz * c, yaw: p.yaw + Math.PI, h: -2 * sl, len: 2 });
      cost += BAGGER.beltPer * 2;
      nb++;
    }
    if (cost > s.money + 1e-6) return 'money';
    s.money = Math.round((s.money - cost) * 100) / 100;
    s.stats.baggerSpent = Math.round(((s.stats.baggerSpent || 0) + cost) * 100) / 100;
    for (const L of lays) {
      const o = { t: L.t, x: r3(L.x), y: r3(L.y), z: r3(L.z), yaw: r3(L.yaw), h: r3(L.h), bg: p.id };
      if (L.t === 'band') { o.len = 2; o.load = {}; if (Math.abs(L.len - 2) > 1e-3) o.len = L.len; }
      s.placed.push(o); this.emit({ type: 'placed', p: o, index: s.placed.length - 1 });
    }
    p.nb = nb;
    // dig
    // only rock that is really removed pays: passing through an already dug tunnel yields (almost) nothing (0.5.202)
    const frac = w.removedFrac ? w.removedFrac(cx, cy, cz, BAGGER.cut, 3, Math.max(du, 0.05)) : 1;
    w.dig(cx, cy, cz, BAGGER.cut, 3); s.digs.push([r3(cx), r3(cy), r3(cz), BAGGER.cut, 3]); // (0.5.298: the ball fades towards its rim, `cut` leaves a round tunnel of about 1.25 m radius; R stays the size all rules reckon with)
    this.settleHeapsAt(cx, cy, cz, BAGGER.R);
    const kg = r3(BAGGER.kgStep * du / BAGGER.step * frac);
    p.load[mat] = r3((p.load[mat] || 0) + kg);
    if (!s.stats.found) s.stats.found = {};
    if (!s.stats.found[mat]) { s.stats.found[mat] = 1; this.emit({ type: 'found', mat }); }
    s.stats.dugKg = r3(s.stats.dugKg + kg);
    if (w.depthAt) this.findRoll(kg, w.depthAt(cx, cy, cz), 'bagger');
    // the machine follows
    work(s, 'tunnel', du); p.u = r3(u1); p.x = r3(ox + dx * u1); p.z = r3(oz + dz * u1); p.y = r3(oy + sl * u1);
    if (w.depthAt) s.stats.maxDepth = Math.max(s.stats.maxDepth || 0, r3(w.depthAt(cx, cy, cz)));
    s.stats.minY = Math.min(s.stats.minY ?? 1e9, r3(cy - BAGGER.R));
    return 'ok';
  }
  // ---- hazards of the depth ----
  // water: seeps in below 250 m and rises above the deepest dug point; powered pumps remove it
  // gas: below 450 m the air gets worse unless a powered fan is within 40 m
  // heat: 15 °C + 3.5 °C per 100 m; cooling vest up to 75 °C, heat suit everything
  hazardTick(dt, px, py, pz, depth) {
    const s = this.s; if (!s.haz) s.haz = { water: 0, air: 1 };
    const H = s.haz, deep = s.stats.maxDepth || 0;
    // pumps and fans draw power all the time; each remembers whether it got some (p.pw)
    for (const p of s.placed) if (p.t === 'pumpe' || p.t === 'luefter') { p.pw = !!this.powerUse(p, p.x, p.y, p.z, DEMAND[p.t]); if (p.pw) delete p.pf; else p.pf = this.power ? this.power.fail : 'noPower'; }
    const pumps = s.placed.filter((p) => p.t === 'pumpe' && p.pw);
    const wet = this.cond('wasser'), wd = wet ? 100 : 250, inflow = deep > wd ? 0.3 * (1 + (deep - wd) / 750) * (wet ? 1.5 : 1) : 0; // m per minute
    if (inflow > 0 && pumps.length) work(s, 'pump', dt / 60);
    if (s.placed.some((p) => p.t === 'luefter' && p.pw && this.world.depthAt && this.world.depthAt(p.x, p.y + 1, p.z) >= 449)) work(s, 'fan', dt / 60);   // (449: it stands on the floor of a 450 m chamber)
    H.water = Math.max(0, Math.min(30, H.water + (inflow - pumps.length * 0.8) * dt / 60));
    const waterY = (s.stats.minY ?? -1e9) + H.water;
    const inWater = H.water > 0.05 ? waterY - py : -1;
    // air
    const fan = s.placed.some((p) => p.t === 'luefter' && Math.hypot(p.x - px, p.y - py, p.z - pz) < 40 && p.pw);
    if (depth > 450 && !fan) H.air = Math.max(0, H.air - dt * 0.012 * (1 + (depth - 450) / 600) / (1 + this.sk('lunge')));
    else H.air = Math.min(1, H.air + dt * 0.12);
    const temp = 15 + Math.max(0, depth) * (this.cond('hitze') ? 0.0525 : 0.035);
    const limit = s.gear.includes('kuehl2') ? 999 : s.gear.includes('kuehl1') ? 75 : 45;
    let dmg = 0;
    if (inWater > 1.55) dmg += 9 * dt;            // head under water
    if (H.air < 0.4) dmg += (0.4 - H.air) * 20 * dt;
    if (temp > limit) dmg += (temp - limit) * 0.12 * dt;
    this.underwater = inWater > 1.25;
    dmg *= this.toughMul();
    return { waterY, inWater, air: H.air, temp, limit, dmg, slow: inWater > 0.3 ? 0.65 : 1, gasZone: depth > 450, hotZone: temp > 40 };
  }
  // ---- power ----
  // Network: generators with coal are sources; junctions link everything within 30 m (3D).
  // Returns the connected nodes that carry power.
  powerNodes() {
    const nodes = this.s.placed.filter((p) => NODE_TYPES.has(p.t));
    const on = new Set(nodes.filter((p) => (p.t === 'generator' && p.fuel > 0) || p.t === 'windrad' || (p.t === 'solar' && sunAt(this.s.minute) > 0.02) || p.t === 'geothermie' || (isBatt(p.t) && (p.e || 0) > 1)));
    let grew = true;
    while (grew) {
      grew = false;
      for (const n of nodes) {
        if (on.has(n)) continue;
        for (const o of on) if (linkOk(n, o, this.power.under)) { on.add(n); grew = true; break; }
      }
    }
    return on;
  }
  // ---- power grid (kW) ----
  powerTick(dt) {
    this.power.tick(dt);
    // a power tool in use keeps its share reserved first (the player has priority)
    if (this.toolUseT > 0) {
      this.toolUseT -= dt;
      const t = this.tool(); if (t && t.power) this.powerUse('tool', this.player.x, this.player.y, this.player.z, t.kw || 5);
    }
  }
  powerUse(key, x, y, z, kw) { return this.power.use(key, x, y, z, kw); }
  powerGridAt(x, y, z) { return this.power.gridAt(x, y, z); }
  // lift drive level 0..3 → speed (m/s) and cable length (m)
  liftLevel() { const lv = ['winde4', 'winde3', 'winde2'].find((g) => this.s.gear.includes(g)); return lv ? { winde2: 1, winde3: 2, winde4: 3 }[lv] : 0; }
  beltLevel() { const lv = ['band4', 'band3', 'band2'].find((g) => this.s.gear.includes(g)); return lv ? { band2: 1, band3: 2, band4: 3 }[lv] : 0; }
  liftElectric() { return this.s.gear.includes('winde_e'); }
  liftDual() { return this.s.gear.includes('korb2'); }
  liftSpec() { return [{ speed: 1.6, max: 120 }, { speed: 3, max: 400 }, { speed: 6, max: 1200 }, { speed: 12, max: 3000 }][this.liftLevel()]; }
  toolLvl(id) { return (this.s.toolUp && this.s.toolUp[id]) || 0; }
  // what one strike really brings: the only place for it, so every display follows skills and upgrades (0.5.349)
  digKg(t) { return t.kg * (1 + this.sk('kraft')) * (1 + 0.05 * this.perk('bergmann')) * (this.cond('gestein') ? 0.8 : 1) * (1 + TOOL_UP.kgPer * this.toolLvl(t.id)); }
  digInterval(t) { return t.interval * (1 - this.sk('grabtempo')) * (1 - TOOL_UP.speedPer * this.toolLvl(t.id)); }
  toughMul() { return 1 - this.sk('zaehigkeit'); }
  techMul() { return 1 + this.sk('technik'); }
  coalMul() { return 1 + this.sk('sparen'); }
  speedMul() { return 1 + this.sk('laufen'); }
  cartMul() { return 1 + this.sk('loren'); }
  // a full container slows you down (wheelbarrow up to 25 %, bucket 5 %); carrying skill reduces it
  loadSlow() {
    const h = this.held(), k = 1 - this.sk('tragkraft');
    let belt = 1; for (const c of this.s.conts) if (c.where === 'belt') belt -= 0.15 * k * Math.min(1, this.loadOf(c.load) / this.capOf(c));   // full buckets on the belt
    if (!h) return belt;
    const f = Math.min(1, this.loadOf(h.load) / this.capOf(h));
    const base = this.isBarrow(h) ? 0.25 : this.isSack(h) ? 0.15 : 0.05;
    return belt * (1 - base * f * k);
  }
  // with two buckets at least half full you walk, you do not run (0.5.284)
  canRun() { let n = 0; for (const c of this.s.conts) if ((c.where === 'belt' || c.uid === this.s.held && isBucket(c)) && this.loadOf(c.load) >= this.capOf(c) * 0.5) n++; return n < 2; }
  isOpen() { return this.s.minute >= OPEN_FROM && this.s.minute < OPEN_TO; }
  priceFactor(matId) {
    const i = Object.keys(MATERIALS).indexOf(matId);
    return (1 + 0.06 * Math.sin(this.s.day * 1.7 + i * 2.1)) * (1 + this.sk('handel'));
  }
  // ---- sales log (income rate) and trader orders ----
  recordSale(m, kg, euro, auto) {
    bayAdd(this.s, m, kg); if (auto) { this.pitT = this.clock || 0; this.pitMat = m; } // heaps in the buyer's hall
    { const N = this.s.matNow || (this.s.matNow = {}); N[m] = r3((N[m] || 0) + kg); } // sold today, per material (size of orders, 0.5.288)
    { const s = this.s, B = s.best; for (const q of DAY_SETS) if (q.mats.includes(m)) B[q.key] = Math.max(B[q.key] || 0, setCount(s, q));   // master tasks: all kinds on one day, tonnes of one night (0.5.354)
      if (s.minute >= NIGHT.from || s.minute < NIGHT.to) { s.nightKg = (s.nightKg || 0) + kg; B.nightT = Math.max(B.nightT || 0, Math.floor(s.nightKg + 0.001) / 1000); } }
    { const N = this.s.night, q = nightSale(this.s, m, kg, euro, (v) => this.orderPay(v)); if (q) { this.s.money = Math.round((this.s.money + q.pay) * 100) / 100; this.s.stats.earned = Math.round((this.s.stats.earned + q.pay) * 100) / 100; this.emit({ type: 'nightPay', pay: q.pay, finished: q.finished, job: { ...N, bonus: this.orderPay(N.bonus) } }); } }
    const J = bigSale(this.s, m, kg);
    if (J) { const pay = this.orderPay(J.bonus); this.s.money = Math.round((this.s.money + pay) * 100) / 100; this.s.stats.earned = Math.round((this.s.stats.earned + pay) * 100) / 100; this.row('rowB', 'bigs', true); this.emit({ type: 'bigDone', job: { ...J, bonus: pay } }); }
    if (!this.sales) this.sales = [];
    this.sales.push([this.clock || 0, euro, auto ? 1 : 0, kg]);
    while (this.sales.length && this.sales[0][0] < (this.clock || 0) - 900) this.sales.shift();
    for (const o of this.s.orders) {
      if (o.mat !== m || o.done >= o.kg) continue;
      o.done = r3(Math.min(o.kg, o.done + kg));
      if (o.done >= o.kg) {
        const pay = this.orderPay(o.reward); this.s.money = Math.round((this.s.money + pay) * 100) / 100;
        this.s.stats.earned = Math.round((this.s.stats.earned + pay) * 100) / 100;
        this.s.stats.orders = (this.s.stats.orders || 0) + 1;
        this.emit({ type: 'orderDone', order: { ...o, reward: pay } });
      }
    }
    this.s.orders = this.s.orders.filter((o) => o.done < o.kg);
  }
  // € per hour of play over the last 10 minutes (real time)
  incomeRate() {
    const now = this.clock || 0, from = Math.max(0, now - 600);
    let e = 0, a = 0, k = 0, ka = 0; for (const [t, v, au, kg] of this.sales || []) if (t >= from) { e += v; k += kg || 0; if (au) { a += v; ka += kg || 0; } }
    const span = Math.max(60, Math.min(600, now));
    return { perHour: e / span * 3600, autoShare: e > 0 ? a / e : 0, kgPerHour: k / span * 3600, kgAuto: ka / span * 3600 };
  }
  orderTick() {
    const s = this.s;
    const before = s.orders.length;
    s.orders = s.orders.filter((o) => o.until >= s.day);
    if (s.orders.length < before) this.emit({ type: 'orderExpired' });
    if (s.orderDay === s.day || s.day < 2) return;
    s.orderDay = s.day;
    // what can be ordered: materials you have found and that are worth something
    const found = Object.keys(s.stats.found || {}).filter((m) => MATERIALS[m] && MATERIALS[m].price > 0.3 && !['erde', 'schotter', 'grundgestein'].includes(m) && !BARS.has(m)); // (bars are for the big orders)
    if (!found.length) return;
    // (0.5.286: what the last two days brought, not the average since day 1 – that lagged far behind a growing mine)
    const mean = (L, all) => (L && L.length ? L.reduce((a, b) => a + b, 0) / L.length : (all || 0) / Math.max(1, s.day - 1));
    const daily = Math.max(150, mean(s.earnDays, s.stats.earned));
    let added = 0;
    while (s.orders.length < 3) {
      const m = found[Math.floor(Math.random() * found.length)];
      if (s.orders.some((o) => o.mat === m)) { if (found.length <= s.orders.length) break; continue; }
      // worth about a third of a day's income, but never more kilos than you sell in ~half a day
      const dailyKg = Math.max(80, mean(s.soldDays, s.stats.soldKg));
      // ores, coal and gems: about what you sell of them in a day – 31 t of an ore that lies in small nests was impossible (0.5.288)
      const own = Math.max(0, ...(s.matDays || []).map((q) => q[m] || 0), (s.matNow || {})[m] || 0), host = m === 'lehm' || m === 'sand' || m === 'kies' || BULK.has(m);
      const most = host ? dailyKg * 0.5 : own > 0 ? own * (0.8 + Math.random() * 0.8) : 60;
      const kg = Math.max(10, Math.round(Math.min(daily * (0.25 + Math.random() * 0.35) / MATERIALS[m].price, most) / 5) * 5);
      const reward = Math.round(kg * MATERIALS[m].price * 0.5 / 10) * 10 + 20;
      s.orders.push({ id: s.nextOrder++, mat: m, kg, done: 0, reward, until: s.day + 2 + Math.floor(Math.random() * 3) });
      added++;
    }
    if (added) this.emit({ type: 'orders', n: added });
  }
  cond(id) { const m = this.s.meta; return !!(m && m.cond && m.cond.includes(id)); }   // condition of this world (welten.js)
  perk(id) { return (this.s.meta && this.s.meta.perks && this.s.meta.perks[id]) || 0; }
  coalPrice() { return Math.max(COAL_SACK.price, Math.ceil(COAL_SACK.kg * COAL_SACK.over * this.sellPrice('kohle'))); } // one sack
  sellPrice(matId) { return Math.round(MATERIALS[matId].price * this.priceFactor(matId) * (1 + 0.05 * this.perk('kontakte')) * (this.cond('markt') ? 0.8 : 1) * 1000) / 1000; }

  tick(dt) {
    const s = this.s;
    const before = s.minute;
    s.minute += dt * DAY_MINUTES / REAL_SECONDS_PER_DAY;
    if (before < NIGHT.from && s.minute >= NIGHT.from) s.nightKg = 0; // (what this night brings, for the master task)
    if (before < NIGHT.from && s.minute >= NIGHT.from) { endNight(s); const N = startNight(s, (m) => this.sellPrice(m)); if (N) this.emit({ type: 'night', job: N }); }
    if (before < NIGHT.to && s.minute >= NIGHT.to && s.night) { const N = endNight(s); this.emit({ type: 'nightEnd', job: N }); }
    if (before < OPEN_TO - 60 && s.minute >= OPEN_TO - 60) this.emit({ type: 'closingSoon' }); // one in-game hour before the shop shuts
    if (s.minute >= DAY_MINUTES) { s.minute -= DAY_MINUTES; s.day++; bayNight(s); this.dayEnd(); this.dayBook(true); this.emit({ type: 'newDay', day: s.day }); }
    hourTick(s); this.clock = (this.clock || 0) + dt; this.dayBook(); this.markCheck(); this.goalCheck(true); runTick(s, dt, (e) => this.emit(e));
    if (this.orderT === undefined || (this.orderT -= dt) <= 0) { this.orderT = 5; this.orderTick(); const b = bigTick(s); if (b === 'late') this.row('rowB', 'bigs', false); if (b) this.emit({ type: 'big', what: b }); }
    this.digCooldown = Math.max(0, this.digCooldown - dt);
  }

  // what the last two days brought (size of the bonus of big orders), wages
  dayEnd() { const s = this.s, e = s.stats.earned || 0; if (s.earnBase !== null) s.earnDays = [...(s.earnDays || []), Math.max(0, e - s.earnBase)].slice(-2); s.earnBase = e;
    const k = s.stats.soldKg || 0; if (s.soldBase != null) s.soldDays = [...(s.soldDays || []), Math.max(0, k - s.soldBase)].slice(-2); s.soldBase = k; s.matDays = [...(s.matDays || []), s.matNow || {}].slice(-2); s.matNow = {}; mechPay(s, (q) => this.emit(q)); }
  dispatch(cmd) {
    if (UNDO_CMDS.has(cmd.type)) this._step = newStep();
    const r = this._dispatch(cmd);
    if (this._step) { if (r && r.ok && isStep(this._step)) this.undos = [...(this.undos || []), this._step].slice(-UNDO_MAX); this._step = null; }
    if (r && r.ok && ['dumpInto', 'eimerFill', 'pourCont', 'refuel'].includes(cmd.type) && !cmd.take) this.turnBucket(false);
    if (r && r.ok && this.s.conts.some((c) => this.isSack(c) && this.loadOf(c.load) < 0.001)) { const s = this.s, h = this.held(); if (this.isSack(h) && this.loadOf(h.load) < 0.001) s.held = null; s.conts = s.conts.filter((c) => !this.isSack(c) || this.loadOf(c.load) >= 0.001); } // empty sacks are gone
    if (r && r.ok !== false) this.goalCheck();
    return r;
  }

  _dispatch(cmd) {
    const s = this.s;
    switch (cmd.type) {
      case 'dig': {
        if (this.digCooldown > 0) return { ok: false, reason: 'cooldown' };
        if (cmd.heap !== undefined && cmd.heap !== null) return this.digHeap(cmd);   // shovelling up a heap from the ground
        const t = this.tool();
        if (t.sucks) return this.fail('suckOnly');   // a vacuum only takes up heaps
        const { x, y, z } = cmd;
        if (!this.world.insideProperty(x, z)) return this.fail('outside');
        const mat = this.world.materialAt(x, y, z);
        const M = MATERIALS[mat];
        if (M.hardness > t.hard && this.breakLoose(x, y, z, 0.6)) return { ok: false, reason: 'cooldown' };   // (a rock that already hangs in the air comes down at a knock, whatever you hold)
        if (M.hardness > t.hard) return this.fail(mat === 'grundgestein' ? 'bedrock' : 'tooHard', { mat });
        const deep = this.world.depthAt ? this.world.depthAt(x, y, z) : 0;
        if (this.tooFirm(t, mat, deep)) return this.fail('firmSoil');
        const tired = s.stamina < t.stamina;   // (0.5.284: exhausted you go on, only slower)
        if (this.underwater) return this.fail('underwater');
        let gen = null;
        if (t.power) { this.toolUseT = 0.7; gen = this.powerUse('tool', cmd.px ?? x, cmd.py ?? y, cmd.pz ?? z, t.kw || 5); if (!gen) return this.fail(this.power.fail); }
        // hard rock (field stone and up) is only loosened: it falls down as a heap, nothing is loaded (0.5.206)
        const loosen = M.hardness >= LOOSE.from;
        let tg = null, kg, amount;
        const sense = BULK.has(mat) || mat === 'erde' || mat === 'lehm' || mat === 'sand' || mat === 'kies' ? 1 : 1 + this.sk('erzgespuer');
        if (loosen) {
          if (this.holdingBarrow()) return this.fail('barrowHands');
          const f = looseFactor(t.hard, M.hardness);   // a jackhammer in soft rock takes off more than a pickaxe at its limit
          kg = r3(this.digKg(t) * f * sense);
          amount = t.depth * Math.min(LOOSE.hole, Math.sqrt(f / LOOSE.base));
        } else {
          this.turnBucket(true);
          tg = this.digTarget(cmd.px ?? x, cmd.py ?? y, cmd.pz ?? z);
          if (tg.blocked) return this.fail(tg.blocked);
          const free = tg.cap - this.loadOf(tg.load);
          if (tg.full || free <= 0.0005) return this.fail('full');
          const hf = M.hardness === 1 ? 1 : 0.7;
          kg = r3(Math.min(free, this.digKg(t) * hf * sense));
          amount = t.depth * Math.min(1, kg / (this.digKg(t) * hf));
        }
        // hole per strike (0.5.90: bigger – the yield in kg stays the same, you just get down faster)
        const R = r3(t.radius * DIG_SIZE.radius), A = Math.min(amount * DIG_SIZE.depth * (M.hardness === 3 ? 0.8 : 1), t.soft && mat === 'erde' ? Math.max(0.15, t.soft + 0.1 - deep) : Infinity); // (bare hands stop at the firm soil)
        // built things never vanish: a dig that would take the ground from under one is refused
        const under = this.world.undermines && this.world.undermines(x, y, z, R, A);
        if (under === 'stand') return this.fail('standDeep');
        if (under) return this.fail(isSrad(under) || under === 'tbm' ? 'keepGround' : 'undermine', { what: under });
        if (cableAt(this.cableRuns, this.cablePoles, x, y, z, R)) return this.fail('cable');
        if (!this.world.dig(x, y, z, R, A)) return this.fail('nothing');
        s.digs.push([r3(x), r3(y), r3(z), R, r3(A)]);
        this.breakLoose(x, y, z, R); this.settleHeapsAt(x, y, z, R);   // heaps sink with the ground
        let stones = null; if (mat === 'erde' && this.world.floorY) { stones = dropStones(s, stonesOf(kg, deep), { x, y, z, R, px: cmd.px ?? x, pz: cmd.pz ?? z }, (a, b, c) => this.world.floorY(a, b, c)); if (stones.length) this.stoneV = (this.stoneV || 0) + 1; }
        let heapId = null, spoil = null;
        if (loosen || tg.ground) {   // the loosened rock, or anything without a container, collects on one pile beside / behind you (0.5.275); without room it falls to the floor in front of the face
          let hp = null;
          const at = cmd.px === undefined ? null : spoilSpot({ px: cmd.px, py: cmd.py, pz: cmd.pz, x, z }, this.spoil, this.world, (a, b) => this.spoilAvoid(a, b, cmd.py));
          if (at) { this.spoil = at; hp = addHeap(s, at.x, at.y, at.z, { [mat]: kg }); spoil = hp && { x: hp.x, y: hp.y, z: hp.z }; }
          else {
            const px = cmd.px ?? x, pz = cmd.pz ?? z, dx = px - x, dz = pz - z, dd = Math.hypot(dx, dz) || 1, sh = Math.min(0.9, dd * 0.5);
            const fl = (a, b) => (this.world.floorY ? this.world.floorY(a, y - 0.4, b) : null);
            let hx = x + dx / dd * sh, hz = z + dz / dd * sh, hy = fl(hx, hz);
            if (hy === null || hy === undefined) { hx = x; hz = z; hy = fl(hx, hz); }
            if (hy === null || hy === undefined) hy = y - R * 0.8;   // no ground found: lies low in the fresh hole
            hp = addHeap(s, hx, hy, hz, { [mat]: kg });
          }
          heapId = hp ? hp.id : null;
        } else tg.load[mat] = r3((tg.load[mat] || 0) + kg);
        if (!s.stats.found) s.stats.found = {};
        if (!s.stats.found[mat]) { s.stats.found[mat] = 1; this.emit({ type: 'found', mat }); }
        s.stamina = Math.max(0, s.stamina - t.stamina);
        s.stats.hits = (s.stats.hits || 0) + 1; workDig(s, t, this.toolLvl(t.id), kg, M.hardness, loosen);
        s.stats.dugKg = r3(s.stats.dugKg + kg);
        const soil = (mat === 'erde' || mat === 'lehm') && !!this.world.floorY, lies = soil ? this.uncover(kg, deep, { x, y, z, R, px: cmd.px ?? x, pz: cmd.pz ?? z }) : null;
        if (this.world.depthAt) this.findRoll(kg, this.world.depthAt(x, y, z), 'hand', soil);
        if (this.world.depthAt) s.stats.maxDepth = Math.max(s.stats.maxDepth || 0, r3(this.world.depthAt(x, y, z)));
        s.stats.minY = Math.min(s.stats.minY ?? 1e9, r3(y - R * 0.6));
        this.digCooldown = this.strikeTime(this.digInterval(t), t.stamina, tired);
        this.goalCheck();
        const res = { ok: true, tired, mat, kg, x, y, z, into: tg && tg.c ? tg.c.uid : null, loose: loosen, heapId, spoil, stones, find: lies };
        return res;
      }
      case 'sell': {
        const loads = this.sellLoads(cmd.near || []);
        let total = 0, kg = 0; const mats = {}; for (const L of loads) for (const m in L) mats[m] = r3((mats[m] || 0) + L[m]);
        for (const L of loads) for (const m in L) { const e = L[m] * this.sellPrice(m); total += e; kg += L[m]; if (m === 'kernmetall') s.stats.coreSold = r3((s.stats.coreSold || 0) + L[m]); this.recordSale(m, L[m], e, false); }
        const hands = s.hands; for (const k of hands) total += FUNDE[k].v;
        if (kg <= 0 && !hands.length) return this.fail('nothingToSell');
        s.hands = [];
        total = Math.round(total * 100) / 100;
        s.money = Math.round((s.money + total) * 100) / 100;
        for (const L of loads) for (const m in L) delete L[m];
        s.stats.soldKg = r3(s.stats.soldKg + kg); s.stats.earned = Math.round((s.stats.earned + total) * 100) / 100;
        this.goalCheck();
        this.emit({ type: 'sold', total, kg, mats, hands });
        return { ok: true, total, kg, mats, hands };
      }
      case 'buyTool': case 'buyContainer': {
        if (!this.isOpen()) return this.fail('closed');
        const list = cmd.type === 'buyTool' ? TOOLS : CONTAINERS;
        const owned = cmd.type === 'buyTool' ? s.tools : s.containers;
        const it = list.find((t) => t.id === cmd.id);
        if (!it || it.id === 'haende' || it.id === 'eimer_start' || it.sack) return this.fail('invalid');   // everything as often as you like (buckets 0.5.277, tools and wheelbarrows 0.5.312)
        const bucket = cmd.type === 'buyContainer' && !it.barrow;
        if (s.money < it.price) return this.fail('money');
        s.money = Math.round((s.money - it.price) * 100) / 100;
        let swapped = null, chest = false, belt = false, shelf = false; syncSlots(s); const twin = cmd.type === 'buyTool' && slotOfTool(s, it.id) >= 0;
        if (cmd.type === 'buyTool' || !owned.includes(it.id)) owned.push(it.id);
        syncSlots(s);
        if (cmd.type === 'buyTool') { if (!twin && slotOfTool(s, it.id) >= 0) s.tool = it.id; else chest = true; }   // all five places taken, or you carry one already: it waits in the tool chest
        else if (bucket && this.held() && freeSlot(s) >= 0) {
          // a free place: the new bucket comes along; a bigger one goes straight into your hand if the old one is empty
          const h = this.held(), up = isBucket(h) && slotOfCont(s, h.uid) >= 0 && this.capOf(h) < it.cap && this.loadOf(h.load) < 0.01;
          const c = { uid: s.nextUid++, id: it.id, where: up ? 'hand' : 'belt', x: 0, y: null, z: 0, yaw: 0, load: {} };
          s.conts.push(c); if (up) { h.where = 'belt'; s.held = c.uid; } belt = true;
        } else {
          // 0.5.273: an empty smaller bucket in your hand makes room for the bigger one
          // 0.5.290: a wheelbarrow bought in the shop waits in front of it (cmd.deliver), also with free hands
          const out = it.barrow && cmd.deliver;
          const h = this.held(), swap = h && !this.isBarrow(h) && !it.barrow && this.capOf(h) < it.cap && this.loadOf(h.load) < 0.01;
          if (swap) { Object.assign(h, { where: 'world', x: cmd.deliver?.x ?? 0, y: cmd.deliver?.y ?? null, z: cmd.deliver?.z ?? 0, yaw: cmd.deliver?.yaw ?? 0 }); s.held = null; swapped = h.id; }
          const c = { uid: s.nextUid++, id: it.id, where: s.held || out ? 'world' : 'hand', x: cmd.deliver?.x ?? 0, y: cmd.deliver?.y ?? null, z: cmd.deliver?.z ?? 0, yaw: cmd.deliver?.yaw ?? 0, load: {} };
          s.conts.push(c); if (!s.held && !out) s.held = c.uid;
          for (const q of swap ? [h, c] : [c]) if (q.where === 'world' && !this.isBarrow(q)) { const k = freeShelf(s); if (k >= 0) { q.shelf = k; shelf = true; } }   // no place left: it waits on the shelf of the tool wall (0.5.347)
        }
        syncSlots(s);
        this.goalCheck();
        this.emit({ type: 'bought', id: it.id });
        return { ok: true, swapped, chest, belt, twin, shelf };
      }
      case 'sellTool': {
        // back to the shop for half the price; only what you have with you or in the tool chest
        if (!this.isOpen()) return this.fail('closed');
        const tl = TOOLS.find((x) => x.id === cmd.id); if (!tl || tl.id === 'haende' || !s.tools.includes(tl.id)) return this.fail('invalid');
        syncSlots(s); const inChest = s.chest.indexOf(tl.id), at = slotOfTool(s, tl.id); if (inChest < 0 && at < 0) return this.fail('invalid');   // (all of them lie outside)
        const back = resaleTool(s, tl); s.tools.splice(s.tools.lastIndexOf(tl.id), 1); if (s.toolUp && !s.tools.includes(tl.id)) delete s.toolUp[tl.id]; if (inChest >= 0) s.chest.splice(inChest, 1); else s.slots[at] = null;
        syncSlots(s); s.money = Math.round((s.money + back) * 100) / 100; this.emit({ type: 'wareSold', kind: 'tool', id: tl.id, back }); return { ok: true, back };
      }
      case 'sellCont': {
        if (!this.isOpen()) return this.fail('closed');
        const c = s.conts.find((x) => x.uid === cmd.uid), it = c && CONTAINERS.find((x) => x.id === c.id); if (!it || it.id === 'eimer_start') return this.fail('invalid');
        if (this.loadOf(c.load) > 0.01) return this.fail('notEmpty');
        const back = resaleCont(it); if (s.held === c.uid) s.held = null; s.conts = s.conts.filter((x) => x !== c); if (!s.conts.some((x) => x.id === c.id)) s.containers = s.containers.filter((id) => id !== c.id);
        syncSlots(s); s.money = Math.round((s.money + back) * 100) / 100; this.emit({ type: 'wareSold', kind: 'cont', id: it.id, back }); return { ok: true, back };
      }
      case 'buyToolUp': {
        if (!this.isOpen()) return this.fail('closed');
        const tl = TOOLS.find((x) => x.id === cmd.id);
        const lvl = this.toolLvl(cmd.id);
        if (!tl || !s.tools.includes(tl.id) || lvl >= TOOL_UP.max) return this.fail('invalid');
        const p = toolUpPrice(tl, lvl);
        if (s.money < p) return this.fail('money');
        s.money = Math.round((s.money - p) * 100) / 100;
        s.toolUp[tl.id] = lvl + 1;
        this.emit({ type: 'toolUp', id: tl.id, level: lvl + 1 });
        return { ok: true };
      }
      case 'learn': {
        const sk = SKILLS.find((k) => k.id === cmd.id), lvl = s.skills[cmd.id] || 0;
        if (!sk || lvl >= sk.max) return this.fail('invalid');
        if (s.sp < sk.cost[lvl]) return this.fail('points');
        s.sp -= sk.cost[lvl]; s.skills[cmd.id] = lvl + 1;
        this.emit({ type: 'skill', id: cmd.id, level: lvl + 1 });
        return { ok: true };
      }
      case 'buyGear': case 'buyItem': {
        const it = (cmd.type === 'buyGear' ? GEAR : PLACEABLES).find((x) => x.id === cmd.id);
        // 0.5.320: gear and all upgrades come from the computer in the shop. buyItem puts a piece in stock; the game itself no longer does that (parts are paid when placed), only the developer's gift button and tests
        if (cmd.type === 'buyGear' && !this.isOpen()) return this.fail('closed');
        if (!it || (cmd.type === 'buyGear' && s.gear.includes(it.id))) return this.fail('invalid');
        if (it.requires && !s.gear.includes(it.requires)) return this.fail('requires');
        if (cmd.type !== 'buyGear' && !afterOk(it, s)) return this.fail('needLok');
        if (cmd.id === 'tbm' && !tbmUnlocked(s)) return this.fail('needDeep');
        const qty = it.pack || 1, price = Math.round((cmd.type === 'buyItem' ? itemPrice(s, it) : it.price) * qty * 100) / 100;
        if (s.money < price) return this.fail('money');
        if (it.needs && cmd.type === 'buyItem') { // metal bars go into it (0.5.300): from your hands or barrow, pallets and silos
          if (cmd.gift) s.run.bad = 'dev'; else { if (Object.keys(this.needsMiss(it.needs)).length) return this.fail('noMetal'); this.takeNeeds(it.needs); }
        }
        s.money = Math.round((s.money - price) * 100) / 100;
        if (it.bore) for (const p of s.placed) if (p.t === 'tbm' && p.state === 'head') p.state = 'off'; // a waiting machine can go on
        if (cmd.type === 'buyGear') s.gear.push(it.id); else { s.items[it.id] = r1((s.items[it.id] || 0) + qty); if (!s.known) s.known = {}; s.known[it.id] = 1; }
        this.emit({ type: 'bought', id: it.id });
        return { ok: true };
      }
      case 'dropCont': {
        const h = this.held(); if (!h) return this.fail('invalid');
        if (cmd.shelf !== undefined && (!isBucket(h) || s.conts.some((c) => c.where === 'world' && c.shelf === cmd.shelf))) return this.fail('invalid');
        Object.assign(h, { where: 'world', x: r3(cmd.x), y: r3(cmd.y), z: r3(cmd.z), yaw: r3(cmd.yaw || 0) }); if (cmd.shelf !== undefined) h.shelf = cmd.shelf;
        s.held = null; syncSlots(s); return { ok: true };
      }
      case 'takeCont': {
        const c = s.conts.find((x) => x.uid === cmd.uid && x.where === 'world'); if (!c) return this.fail('invalid');
        const h = this.held();
        if (cmd.wall && c.shelf !== undefined && isBucket(h) && freeSlot(s) < 0) {   // at the tool wall with all places taken: the two buckets change places
          const k = slotOfCont(s, h.uid); Object.assign(h, { where: 'world', x: c.x, y: c.y, z: c.z, shelf: c.shelf }); delete c.shelf; c.where = 'hand'; s.held = c.uid; if (k >= 0) s.slots[k] = { c: c.uid }; syncSlots(s); return { ok: true, old: h.uid };
        }
        if (isBucket(h) && slotOfCont(s, h.uid) >= 0) h.where = 'belt';   // it has its place: it stays with you
        else if (h) Object.assign(h, { where: 'world', x: r3(cmd.drop.x), y: r3(cmd.drop.y), z: r3(cmd.drop.z), yaw: r3(cmd.drop.yaw || 0) });
        c.where = 'hand'; s.held = c.uid; syncSlots(s); return { ok: true };
      }
      case 'placeMany': {
        // a whole route (tracks / belts): buy what is missing, then place piece by piece
        const need = {}; for (const p of cmd.pieces) { const k = stockOf(p.item); need[k] = r1((need[k] || 0) + unitsOf({ t: p.item, ...p })); }
        let cost = 0; for (const t in need) cost += Math.max(0, need[t] - (s.items[t] || 0)) * PLACEABLES.find((x) => x.id === t).price;
        cost = Math.round(cost * 100) / 100;
        if (cost > s.money + 1e-6) return this.fail('money');
        s.money = Math.round((s.money - cost) * 100) / 100;
        const had = {}; for (const t in need) { had[t] = s.items[t] || 0; s.items[t] = Math.max(had[t], need[t]); }
        let n = 0; for (const p of cmd.pieces) if (this._dispatch({ type: 'place', ...p }).ok) n++;
        for (const t in need) { // what could not be placed is paid back, nothing stays in stock (0.5.320)
          const left = Math.max(0, r1(s.items[t] - Math.max(0, had[t] - need[t]))), paid = Math.max(0, need[t] - had[t]), back = Math.min(left, paid); if (back > 0) { s.items[t] = r1(s.items[t] - back); const e = Math.round(back * PLACEABLES.find((x) => x.id === t).price * 100) / 100; s.money = Math.round((s.money + e) * 100) / 100; cost = Math.round((cost - e) * 100) / 100; }
        }
        // a track that branches off or joins in the middle of a piece: the old piece is cut there (0.5.343)
        if (n > 0) for (const c of cmd.cuts || []) if (s.placed.includes(c.p) && isTrack(c.p.t)) { const was = pieceShape(c.p), q = cutPiece(c.p, c.s); s.placed.push(q); noteCut(this._step, c.p, was, q); this.emit({ type: 'trackCut', p: c.p, index: s.placed.indexOf(c.p) }); this.emit({ type: 'placed', p: q, index: s.placed.length - 1 }); }
        return { ok: n > 0, n, cost, bought: cost > 0 };
      }
      case 'place': {
        const key = stockOf(cmd.item), units = unitsOf({ t: cmd.item, ...cmd });
        const def = PLACEABLES.find((x) => x.id === key), short = (s.items[key] || 0) >= units - 0.051 ? 0 : r1(units - (s.items[key] || 0)); if (!def) return this.fail('invalid');
        if (short > 0) { const no = this.lacks(def, short); if (no) return this.fail(no); } // paid below, once everything else is fine (0.5.320)
        if (!(this.world.canBuild ? this.world.canBuild(cmd.x, cmd.z) : this.world.insideProperty(cmd.x, cmd.z))) return this.fail('outside');
        // turbines keep 7 m apart so the blades never touch; a ground junction may be bolted to a pole
        if (cmd.item === 'windrad' && s.placed.some((q) => q.t === 'windrad' && Math.hypot(q.x - cmd.x, q.z - cmd.z) < 7)) return this.fail('windClose');
        if (cmd.item === 'tbm') { // a 4.6 m hole: on the property and clear of everything built
          for (const [a, b] of [[2.6, 0], [-2.6, 0], [0, 2.6], [0, -2.6]]) if (!this.world.insideProperty(cmd.x + a, cmd.z + b)) return this.fail('outside');
          if (s.placed.some((q) => Math.hypot(q.x - cmd.x, q.z - cmd.z) < 3 && Math.abs(q.y - cmd.y) < 2.5)) return this.fail('occupied');
        }
        let pole = null;
        if (cmd.item === 'verteiler' && cmd.m) {
          pole = s.placed.find((q) => q.t === 'strommast' && Math.hypot(q.x - cmd.x, q.z - cmd.z) < 0.3 && Math.abs(q.y - cmd.y) < 0.5);
          if (!pole || s.placed.some((q) => q.m && q.t === 'verteiler' && Math.hypot(q.x - pole.x, q.z - pole.z) < 0.3)) return this.fail('occupied');
        }
        { // nothing but carts and locos on the tracks (0.5.230)
          const q = { ...cmd, t: cmd.item === 'steilband' ? 'band' : cmd.item === 'elektrokran' ? 'eimerzug' : cmd.item, el: cmd.item === 'elektrokran' ? 1 : 0, top: 1 };
          if (isTrack(q.t) ? railObstacle(q, s.placed) : onRails(q, s.placed)) return this.fail(isTrack(q.t) ? 'railWay' : 'onRails');
          const c = buildClash(pole ? { ...q, m: 1 } : q, s.placed, { shafts: s.shafts || [] }); if (c) return this.fail(c.reason); // (0.5.251)
        }
        let srOld = null, srChk = null;
        if (isSrad(cmd.item)) { // needs its whole field free; an own pit nearby is continued
          srOld = oldPit(s, cmd.item, cmd.x, cmd.z); srChk = srOld ? { ok: true, oy: srOld.oy, ry: srOld.ry } : fieldCheck({ t: cmd.item, ox: cmd.x, oz: cmd.z, yaw: cmd.yaw }, this.world, s.placed);
          if (!srChk.ok) return this.fail(srChk.reason);
        }
        const paid = short > 0 ? this.payFor(def, short) : 0; s.items[key] = short > 0 ? 0 : Math.max(0, r1((s.items[key] || 0) - units)); if (!s.known) s.known = {}; s.known[key] = 1;
        const p = { t: cmd.item === 'steilband' ? 'band' : cmd.item === 'elektrokran' ? 'eimerzug' : cmd.item === 'lore_gross' ? 'lore' : cmd.item, x: r3(cmd.x), y: r3(cmd.y), z: r3(cmd.z), yaw: r3(cmd.yaw), h: r3(cmd.h || 0) };
        if (cmd.item === 'steilband') { p.steil = 1; p.len = r3(cmd.len || 0.5); }
        if (cmd.item === 'lore_gross') p.big = 1; // big cart: 2000 kg, only the loco moves it (0.5.208)
        if ((p.t === 'band' || p.t === 'gleis') && !p.steil && cmd.len && Math.abs(cmd.len - 2) > 1e-3) p.len = r3(cmd.len);
        if (p.t === 'gleis_kurve' && cmd.a !== undefined) { p.r = r3(cmd.r || 2); p.a = r3(cmd.a); }
        if (isTrack(p.t) && cmd.st) p.st = 1; // on stands (0.5.343)
        if ((p.t === 'band' || p.t === 'trichter') && cmd.lg > 0) p.lg = r3(cmd.lg);
        if (p.t === 'trichter' && cmd.rl) p.rl = 1; // stands high to fill carts on a track (0.5.302)
        if (p.t === 'trichter' || p.t === 'lager') p.top = 1; // filled from above (0.5.141)
        if (p.t === 'lore' || p.t === 'lok') { p.id = 1 + Math.floor(Math.random() * 1e9); p.cp = []; if (p.t === 'lore') p.load = {}; }
        if (p.t === 'eimerzug') { p.by = 0; p.load = {}; if (cmd.item === 'elektrokran') p.el = 1; }
        if (p.t === 'leiter' && units > 1) p.n = units;
        if (p.t === 'becherwerk') { p.len = r3(cmd.len || 3); p.load = {}; }
        if (p.t === 'bagger') { p.id = 1 + Math.floor(Math.random() * 1e9); p.ox = p.x; p.oy = p.y; p.oz = p.z; p.u = 0; p.len = 30; p.slope = 0; p.band = true; p.on = false; p.acc = 0; p.nb = 0; p.load = {}; }
        if (isSrad(p.t)) { sradInit(p, srChk, srOld); if (srOld) s.srPits = s.srPits.filter((o) => o !== srOld); }
        if (p.t === 'raeumer') p.load = {};
        if (p.t === 'tbm') { p.ox = p.x; p.oy = p.y; p.oz = p.z; p.on = false; p.acc = 0; p.load = {}; p.soles = []; }
        if (pole) { p.m = 1; p.x = pole.x; p.y = pole.y; p.z = pole.z; }
        s.placed.push(p); noteAdd(this._step, p);
        this.emit({ type: 'placed', p, index: s.placed.length - 1 });
        return { ok: true, p, paid };
      }
      case 'buildIn': { // a machine into a belt that lies there already (0.5.355, einbau.js): { item, belt: index, u: metres from its start }
        const b = s.placed[cmd.belt], def = PLACEABLES.find((x) => x.id === cmd.item); if (!b || b.t !== 'band' || !def) return this.fail('invalid');
        const P = planInsert(s.placed, cmd.item, { b, u: cmd.u, open: false }); if (!P) return this.fail('invalid'); if (P.reason) return this.fail(P.reason);
        const short = (s.items[cmd.item] || 0) >= 0.949 ? 0 : 1, no = short ? this.lacks(def, short) : ''; if (no) return this.fail(no);
        if (!(this.world.canBuild ? this.world.canBuild(P.x, P.z) : this.world.insideProperty(P.x, P.z))) return this.fail('outside');
        const q = { t: cmd.item, x: P.x, y: P.y, z: P.z, yaw: P.yaw }, rest = [...s.placed.filter((o) => !P.gone.includes(o)), ...P.rests];
        if (onRails(q, rest)) return this.fail('onRails'); const c = buildClash(q, rest, { shafts: s.shafts || [] }); if (c) return this.fail(c.reason);
        this.swapBelts(P.gone, P.rests);
        const r = this._dispatch({ type: 'place', item: cmd.item, x: P.x, y: P.y, z: P.z, yaw: P.yaw }); if (!r.ok) return r;
        if (Object.keys(P.load).length) r.p.load = { ...P.load };
        const back = refundOf(s, PLACEABLES.find((x) => x.id === 'band'), P.cut); s.money = Math.round((s.money + back) * 100) / 100;
        noteSwap(this._step, r.p, P, back);
        this.emit({ type: 'builtIn', p: r.p, cut: P.cut, back, rests: P.rests }); return { ...r, cut: P.cut, back };
      }
      case 'ladderUp': { // another 3 m section on a standing ladder
        const p = s.placed[cmd.index]; if (!p || p.t !== 'leiter') return this.fail('invalid');
        if (unitsOf(p) >= 12) return this.fail('ladderMax');
        const k = Math.min(12 - unitsOf(p), Math.max(1, Math.round(cmd.k || 1))), L = PLACEABLES.find((x) => x.id === 'leiter'), short = Math.max(0, k - Math.floor(s.items.leiter || 0)), no = short ? this.lacks(L, short) : ''; if (no) return this.fail(no);
        if (short) this.payFor(L, short); s.items.leiter = Math.max(0, (s.items.leiter || 0) - k); p.n = unitsOf(p) + k; noteLadder(this._step, p, k);
        this.emit({ type: 'ladderUp', p, index: cmd.index }); return { ok: true, p };
      }
      case 'moveObj': {
        // move a machine (keeps its load, charge and settings): new place, heading and, for a hopper, stand height (since 0.5.307 not only hoppers)
        const p = s.placed[cmd.index]; if (!p || !MOVABLE.has(p.t) || p.m) return this.fail('invalid');
        if (p.fixed) return this.fail('fixed');
        if (!(this.world.canBuild ? this.world.canBuild(cmd.x, cmd.z) : this.world.insideProperty(cmd.x, cmd.z))) return this.fail('outside');
        const along = onPoleOf(s.placed, p), rest = s.placed.filter((q) => q !== p && !along.includes(q));
        if (p.t === 'windrad' && rest.some((q) => q.t === 'windrad' && Math.hypot(q.x - cmd.x, q.z - cmd.z) < 7)) return this.fail('windClose');
        if (p.t !== 'trichter' && tooFarFull(p, cmd.x, cmd.y, cmd.z)) return this.fail('moveFar');
        { const at = { t: p.t, top: p.top, x: cmd.x, y: cmd.y, z: cmd.z, yaw: cmd.yaw, lg: cmd.lg }; if (onRails(at, rest)) return this.fail('onRails'); const c = buildClash(at, rest, { shafts: s.shafts || [] }); if (c) return this.fail(c.reason); }
        const was = { ...p }; p.x = r3(cmd.x); p.y = r3(cmd.y); p.z = r3(cmd.z); p.yaw = r3(cmd.yaw);
        for (const q of along) { q.x = p.x; q.y = p.y; q.z = p.z; }
        if (cmd.lg > 0) p.lg = r3(cmd.lg); else delete p.lg; if (cmd.rl) p.rl = 1; else delete p.rl;
        this.emit({ type: 'moved', p, index: cmd.index, was, along });
        return { ok: true, p };
      }
      case 'pickStones': {
        // everything lying around that spot, as far as it fits (0.5.316)
        const list = stonesAt(s, cmd.x, cmd.y, cmd.z); if (!list.length) return this.fail('nothing');
        const parts = spread(list, this.stoneStores(cmd.px ?? cmd.x, cmd.py ?? cmd.y, cmd.pz ?? cmd.z)), got = parts.flatMap((q) => q.got); if (!got.length) return this.fail('full');
        const kgOfAll = (l) => r3(l.reduce((q, p) => q + p.kg, 0)), kg = kgOfAll(got), M = STONES.mat; for (const { store, got: g } of parts) store.load[M] = r3((store.load[M] || 0) + kgOfAll(g));
        const last = parts[parts.length - 1].store.c, h = this.held(); if (h && last && last !== h && last.where === 'belt') { h.where = 'belt'; last.where = 'hand'; s.held = last.uid; } // the bucket that is being filled is the one in your hand
        s.stones = s.stones.filter((q) => !got.includes(q)); this.stoneV = (this.stoneV || 0) + 1;
        s.stats.stoneKg = r3((s.stats.stoneKg || 0) + kg); if (!s.stats.found) s.stats.found = {}; if (!s.stats.found[M]) { s.stats.found[M] = 1; this.emit({ type: 'found', mat: M }); }
        this.goalCheck(); return { ok: true, kg, n: got.length, rest: list.length - got.length };
      }
      case 'pickFinds': {
        // what lies around that spot: coins are money at once, everything else goes into your hands (one place each)
        const list = nearOf(s.finds, cmd.x, cmd.y, cmd.z, FUND.reach); if (!list.length) return this.fail('nothing');
        const { got, rest } = findsFor(list, this.handSlots() - s.hands.length); if (!got.length) return this.fail('handsFull');
        let money = 0; const coins = [], things = [];
        for (const { k } of got) { if (FUNDE[k].coin) { money += FUNDE[k].v; coins.push(k); } else { s.hands.push(k); things.push(k); } this.noteFind(k); }
        money = Math.round(money * 100) / 100; s.money = Math.round((s.money + money) * 100) / 100; s.stats.earned = Math.round((s.stats.earned + money) * 100) / 100;
        s.finds = s.finds.filter((q) => !got.includes(q)); this.findV = (this.findV || 0) + 1; this.goalCheck(); return { ok: true, money, coins, things, rest };
      }
      case 'dropFind': {
        const k = s.hands[cmd.i]; if (!k || !this.putFind(k, cmd.x, cmd.y, cmd.z)) return this.fail('invalid');
        s.hands.splice(cmd.i, 1); return { ok: true, k };
      }
      case 'flipBelts': {
        // turn the running direction of a stretch of belt (0.5.314): it stays where it is, only start and end change places
        const list = (cmd.index || []).map((i) => s.placed[i]); if (!list.length || list.some((p) => !p || p.t !== 'band')) return this.fail('invalid');
        if (list.some((p) => p.fixed)) return this.fail('fixed');
        for (const p of list) { p.yaw = r3(Math.atan2(-Math.sin(p.yaw || 0), -Math.cos(p.yaw || 0))); if (p.h) p.h = -p.h; }
        this.emit({ type: 'flipped', list }); return { ok: true, n: list.length, len: r1(list.reduce((q, p) => q + (p.len || 2), 0)) };
      }
      case 'unplace': {
        const p = s.placed[cmd.index];
        if (!p) return this.fail('invalid');
        if (p.fixed) return this.fail('fixed');
        if (p.t === 'lore' && p.load && Object.values(p.load).some((v) => v > 0.01) && !cmd.auto) return this.fail('notEmpty');
        if (p.t === 'lok' && p.on) return this.fail('notEmpty');
        if (p.t === 'eimerzug' && !cmd.auto && p.load && Object.values(p.load).some((v) => v > 0.01)) return this.fail('notEmpty');
        if (p.t === 'strommast') { // its junction comes off with it
          const j = s.placed.findIndex((q) => q.m && q.t === 'verteiler' && Math.hypot(q.x - p.x, q.z - p.z) < 0.3 && Math.abs(q.y - p.y) < 0.5);
          if (j >= 0) { this._dispatch({ type: 'unplace', index: j, auto: true }); cmd = { ...cmd, index: s.placed.indexOf(p) }; }
        }
        if (p.cp) for (const q of s.placed) if (q.cp) q.cp = q.cp.filter((id) => id !== p.id);
        if (isSrad(p.t) && (p.lay > 0 || p.si > 0)) { if (!s.srPits) s.srPits = []; s.srPits.push({ t: p.t, ox: p.ox, oz: p.oz, oy: p.oy, ry: p.ry, yaw: p.yaw, lay: p.lay, q: p.q, si: p.si, goal: p.goal, g: p.g, up: p.up }); }
        // what the piece carried falls to the ground below it and stays there as a heap (0.5.205)
        const fy = this.world.floorY ? (x, y, z) => this.world.floorY(x, y, z) : null;
        const had = new Map((s.heaps || []).map((h) => [h.id, heapKg(h)]));
        const heaps = dropPieceLoad(s, p, fy);
        const falls = heaps.map((h) => ({ id: h.id, share: 1 - (had.get(h.id) || 0) / heapKg(h) }));
        // sold on the spot for the full price (0.5.320); counted before it is gone, so a rising price gives back what the last one cost
        const back = p.steil ? 'steilband' : p.el ? 'elektrokran' : p.big ? 'lore_gross' : stockOf(p.t), money = refundOf(s, PLACEABLES.find((x) => x.id === back), unitsOf(p));
        const gap = cmd.auto ? null : planClose(s.placed, p); // (built into a belt: the belt grows together again, 0.5.355)
        s.placed.splice(cmd.index, 1);
        // the state of the boring head and the bars already delivered stay with the shaft: picking the machine up is no free repair (0.5.304)
        if (p.t === 'tbm' && p.srv) { const sh = (s.shafts || []).find((q) => q.id === p.sid); if (sh) sh.head = JSON.parse(JSON.stringify({ srv: p.srv, fix: p.fix || {}, ...(p.ni !== undefined ? { ni: p.ni } : {}), ...(p.wornTold ? { wornTold: true } : {}) })); }
        // picked up before it drilled: no shaft, no railing stays behind (0.5.270)
        if (p.t === 'tbm' && s.shafts) s.shafts = s.shafts.filter((q) => q.id !== p.sid || q.soles.length || q.top - q.bottom > 0.25);
        s.money = Math.round((s.money + money) * 100) / 100;
        this.emit({ type: 'unplaced', p, index: cmd.index, auto: !!cmd.auto, quiet: !!cmd.quiet, falls, money, item: back });
        if (gap) {
          const band = PLACEABLES.find((x) => x.id === 'band'), cost = Math.round(itemPrice(s, band) * gap.len * 100) / 100, rest = s.placed.filter((q) => !gap.gone.includes(q));
          if (s.money >= cost && !buildClash(gap.add, rest, { shafts: s.shafts || [] })) { s.money = Math.round((s.money - cost) * 100) / 100; this.swapBelts(gap.gone, [gap.add]); this.emit({ type: 'beltClosed', p: gap.add, len: gap.len, cost }); }
        }
        return { ok: true, heaps: heaps.map((h) => h.id), money };
      }
      case 'undoBuild': { // the last thing you built goes again, for the full price (zurueck.js)
        const list = this.undos || [], q = list[list.length - 1]; if (!q) return this.fail('undoNone');
        const no = undoBlock(s, q); if (no) { if (!no.keep) this.undos = list.slice(0, -1); return this.fail(no.reason); }
        this.undos = list.slice(0, -1); const r = undoStep(this, q); this.emit({ type: 'undone', ...r }); return r;
      }
      case 'claimGoal': return this.claim(cmd.id);
      case 'callHeard': { if (!CALLS.some((c) => c.id === cmd.id)) return this.fail('invalid'); s.calls[cmd.id] = 1; if (cmd.cut && cmd.id === 'start') s.calls.gift = 1; return { ok: true }; }   // cut: hung up in the middle, her present is gone with it
      case 'callGift': {
        // the present of the first call: a bucket, a shovel or a skill point, once (0.5.364)
        const G = GIFTS[cmd.id]; if (!G || s.calls.gift) return this.fail('invalid');
        s.calls.gift = 1; s.calls.start = 1; syncSlots(s);
        if (G.sp) s.sp += G.sp;
        if (G.tool) { s.tools.push(G.tool); syncSlots(s); if (slotOfTool(s, G.tool) >= 0) s.tool = G.tool; }
        if (G.cont) {
          { const h = this.held(); if (h && h.id === 'eimer_start') { h.where = 'belt'; s.held = null; } }   // the better bucket goes into your hand
          const at = cmd.deliver || {}, c = { uid: s.nextUid++, id: G.cont, where: !s.held ? 'hand' : freeSlot(s) >= 0 ? 'belt' : 'world', x: at.x ?? 0, y: at.y ?? null, z: at.z ?? 0, yaw: 0, load: {} };
          s.conts.push(c); if (!s.held) s.held = c.uid; if (!s.containers.includes(G.cont)) s.containers.push(G.cont); syncSlots(s);
        }
        this.goalCheck(); this.emit({ type: 'gift', id: cmd.id, ...G }); return { ok: true, ...G };
      }
      case 'pinGoal': return this.pin(cmd.id);
      case 'buyCoal': {
        // a sack of coal from the shop (0.5.320): into the wheelbarrow you push, into your hands, or it waits in front of the shop
        if (!this.isOpen()) return this.fail('closed');
        const price = this.coalPrice(); if (s.money < price) return this.fail('money');
        s.money = Math.round((s.money - price) * 100) / 100; const h = this.held(), kg = COAL_SACK.kg; let where = 'hand';
        if (this.isBarrow(h) && this.capOf(h) - this.loadOf(h.load) >= kg - 0.001) { h.load.kohle = r3((h.load.kohle || 0) + kg); where = 'barrow'; }
        else {
          if (h && isBucket(h) && slotOfCont(s, h.uid) >= 0) h.where = 'belt'; else if (h) where = 'world';
          const D = cmd.deliver || {}, c = { uid: s.nextUid++, id: COAL_SACK.id, where, x: D.x ?? 0, y: D.y ?? null, z: D.z ?? 0, yaw: D.yaw ?? 0, load: { kohle: kg } };
          s.conts.push(c); if (where === 'hand') s.held = c.uid; syncSlots(s);
        }
        this.emit({ type: 'bought', id: COAL_SACK.id }); return { ok: true, price, where };
      }
      case 'refuel': {
        // put coal from the held container (or bare hands) into a generator
        const g = s.placed[cmd.index];
        if (!g || g.t !== 'generator') return this.fail('invalid');
        const src = this.held() ? this.held().load : s.carry;
        const have = src.kohle || 0, room = 50 - (g.fuel || 0);
        if (room <= 0.01) return this.fail('tankFull');
        if (have <= 0.0005) return this.fail('noCoal'); // (sacks come from the shop, 0.5.320)
        const k = r3(Math.min(have, room));
        g.fuel = r3((g.fuel || 0) + k); src.kohle = r3(have - k); if (src.kohle <= 0) delete src.kohle;
        this.emit({ type: 'refueled', kg: k, fuel: g.fuel });
        return { ok: true, kg: k };
      }
      case 'dumpInto': {
        // empty what you carry (bucket, wheelbarrow, hands) into a hopper, the Annahme at the buyer or straight onto a belt or into a mine cart
        const p = cmd.pit ? this.pits[cmd.n || 0] : s.placed[cmd.index], oven = p && OFEN[p.t]; if (!p || !oven && !['trichter', 'abwurf', 'band', 'becherwerk', 'lore'].includes(p.t)) return this.fail('invalid');
        const takes = (m) => !oven || !!SMELT[m];   // a furnace takes only ore out of your buckets (0.5.278)
        if (this.carriedAll(takes) <= 0.001) return this.fail(oven && this.carriedAll() > 0.001 ? 'noOre' : 'nothingCarried');
        if (!p.load) p.load = {};
        let inside = 0; for (const m in p.load) inside += p.load[m];
        // a belt takes a heap of up to 3× its running load (at least 60 kg) and carries it off at its normal rate
        const room = (oven ? oven.cap : p.t === 'trichter' ? LOGI.hopperCap : p.t === 'band' ? beltHeap(p) : p.t === 'becherwerk' ? LOGI.becherCap : p.t === 'lore' ? capOfCart(p) : LOGI.pitCap) - inside;
        if (room <= 0.01) return this.fail('targetFull');
        const { kg: amt, mats } = this.pourOut(p.load, room, takes);
        let worth = 0; if (cmd.pit) for (const m in mats) worth += mats[m] * this.sellPrice(m);
        this.emit({ type: 'dumped', kg: amt, into: p.t });
        return { ok: true, kg: amt, mats, worth: Math.round(worth * 100) / 100 };
      }
      case 'takeBars': {   // bars out of a furnace by hand (0.5.278)
        const p = s.placed[cmd.index]; if (!p || !OFEN[p.t] || !p.load) return this.fail('invalid');
        const h = this.held(); if (!h) return this.fail('needCont'); const dst = h.load; let room = this.roomIn(h), kg = 0;
        if (room <= 0.001) return this.fail('targetFull');
        for (const m in p.load) { if (!BARS.has(m) || room <= 0.001) continue; const a = r3(Math.min(p.load[m], room)); p.load[m] = r3(p.load[m] - a); if (p.load[m] <= 0.001) delete p.load[m]; dst[m] = r3((dst[m] || 0) + a); room -= a; kg += a; }
        if (kg <= 0) return this.fail('nothingCarried'); this.emit({ type: 'dumped', kg, into: 'hand' }); return { ok: true, kg: r3(kg) };
      }
      case 'stackBars': {   // bars out of your hands, bucket or barrow in order onto a pallet: an old one (id) or a new one at x, y, z (0.5.292)
        const h = this.held(), src = h ? h.load : s.carry, P = cmd.id !== undefined ? (s.heaps || []).find((q) => q.id === cmd.id && q.pal) : null;
        if (cmd.id !== undefined && !P) return this.fail('invalid');
        if (P && heapKg(P) >= PAL.cap - 0.01) return this.fail('palFull');
        const r = stackBars(s, src, P, cmd); if (r.kg <= 0) return this.fail('noBars');
        this.emit({ type: 'dumped', kg: r.kg, into: 'pallet' }); return { ok: true, kg: r.kg, id: r.h.id };
      }
      case 'unstackBars': {
        const P = (s.heaps || []).find((q) => q.id === cmd.id && q.pal); if (!P) return this.fail('invalid');
        const h = this.held(); if (!h) return this.fail('needCont'); const dst = h.load, room = this.roomIn(h); if (room <= 0.001) return this.fail('targetFull');
        const got = takeFromHeap(s, P.id, room); for (const m in got.taken) dst[m] = r3((dst[m] || 0) + got.taken[m]);
        this.emit({ type: 'dumped', kg: got.kg, into: 'hand' }); return { ok: true, kg: got.kg };
      }
      case 'pourCont': {
        // between what you carry (container or hands) and a container standing next to you; take = the other way round
        const c = s.conts.find((x) => x.uid === cmd.uid && x.where === 'world'); if (!c) return this.fail('invalid');
        const h = this.held(), mine = h ? h.load : s.carry, src = cmd.take ? c.load : mine, dst = cmd.take ? mine : c.load;
        const have = this.loadOf(src); if (have <= 0.001) return this.fail('nothingCarried'); if (cmd.take && !h) return this.fail('needCont');
        const room = cmd.take ? this.roomIn(h) : this.roomIn(c);
        if (room <= 0.001) return this.fail('targetFull');
        const amt = r3(Math.min(have, room));
        for (const m in src) { const part = src[m] * amt / have; dst[m] = r3((dst[m] || 0) + part); src[m] = r3(src[m] - part); if (src[m] <= 0.001) delete src[m]; }
        return { ok: true, kg: amt };
      }
      case 'eimerFill': {
        // pour what you carry (container or hands) into the bucket of a bucket hoist
        const p = s.placed[cmd.index]; if (!p || p.t !== 'eimerzug') return this.fail('invalid');
        if (this.carriedAll() <= 0.001) return this.fail('nothingCarried');
        if (!p.load) p.load = {};
        const room = kranCap(p) - this.loadOf(p.load);
        if (room <= 0.01) return this.fail('targetFull');
        const { kg: amt } = this.pourOut(p.load, room);
        this.emit({ type: 'dumped', kg: amt, into: 'eimerzug' });
        return { ok: true, kg: amt };
      }
      case 'eimerTip': {
        // tip the bucket at the top: into a hopper / belt / the drop pit next to the frame, otherwise into your container or hands
        const p = s.placed[cmd.index]; if (!p || p.t !== 'eimerzug') return this.fail('invalid');
        if (!p.load) p.load = {};
        const have = this.loadOf(p.load); if (have <= 0.001) return this.fail('nothingCarried');
        if ((p.by || 0) < -0.3) return this.fail('invalid');
        const [fx, fz] = kranFoot(p), near = (q) => Math.min(Math.hypot(q.x - p.x, q.z - p.z), Math.hypot(q.x - fx, q.z - fz));
        let target = null, td = 3.6;
        const inside = (q) => this.loadOf(q.load || {});
        const cap = { trichter: LOGI.hopperCap };
        for (const q of s.placed) {
          if (!['trichter', 'band', 'lore'].includes(q.t)) continue;
          const d = near(q);
          const room = (q.t === 'band' ? beltHeap(q) : q.t === 'lore' ? capOfCart(q) : cap[q.t]) - inside(q);
          if (d < td && Math.abs(q.y - p.y) < 2.5 && room > 0.01) { td = d; target = { load: q.load || (q.load = {}), room, into: q.t }; }
        }
        const pt = this.pitNear(p.x, p.z); if (pt && Math.hypot(pt.x - p.x, pt.z - p.z) < LAYOUT.sellPit.half + 2.4 && Math.abs(pt.y - p.y) < 2.5) { const room = LOGI.pitCap - inside(pt); if (room > 0.01 && (!target || Math.hypot(pt.x - p.x, pt.z - p.z) < td)) target = { load: pt.load || (pt.load = {}), room, into: 'abwurf' }; }
        // otherwise a container: the one in your hands (also a wheelbarrow) or one standing next to the frame
        if (!target) {
          const h = this.held();
          if (h) { const room = this.capOf(h) - this.loadOf(h.load); if (room > 0.01) target = { load: h.load, room, into: 'container' }; }
        }
        if (!target) {
          let bd = 3.6;
          for (const c of s.conts) {
            if (c.where !== 'world' || c.y === null) continue;
            const d = Math.hypot(c.x - p.x, c.z - p.z), room = this.capOf(c) - this.loadOf(c.load);
            if (d < bd && Math.abs(c.y - p.y) < 2.5 && room > 0.01) { bd = d; target = { load: c.load, room, into: 'container' }; }
          }
        }
        if (!target) return this.fail('noTarget');
        const amt = Math.min(have, target.room);
        for (const m in p.load) { const part = p.load[m] * amt / have; target.load[m] = r3((target.load[m] || 0) + part); p.load[m] = r3(p.load[m] - part); }
        for (const m in p.load) if (p.load[m] <= 0.001) delete p.load[m];
        work(s, 'up', amt); return { ok: true, kg: amt, into: target.into };
      }
      case 'hopperGate': {
        const p = s.placed[cmd.index]; if (!p || (p.t !== 'trichter' && p.t !== 'lager')) return this.fail('invalid');
        if (p.shut) delete p.shut; else p.shut = 1;
        this.emit({ type: 'hopperGate', shut: !!p.shut }); return { ok: true, shut: !!p.shut };
      }
      case 'baggerSet': {
        // settings of the excavator: length (m), slope (rise per metre, only before it started), heading, belt on or off
        const p = s.placed[cmd.index]; if (!p || p.t !== 'bagger') return this.fail('invalid');
        const fresh = !(p.u > 0);
        if (cmd.len !== undefined) p.len = Math.max(Math.ceil((p.u || 0) + 1), Math.min(BAGGER.maxLen, Math.round(cmd.len)));
        if (cmd.slope !== undefined && fresh) p.slope = Math.max(-0.4, Math.min(0.4, cmd.slope));
        if (cmd.yaw !== undefined && fresh) p.yaw = r3(cmd.yaw);
        if (cmd.band !== undefined) p.band = !!cmd.band;
        if (p.on && (p.u || 0) < p.len) p.state = 'run';
        return { ok: true, p };
      }
      case 'baggerToggle': {
        const p = s.placed[cmd.index]; if (!p || p.t !== 'bagger') return this.fail('invalid');
        if (!p.on && (p.u || 0) >= p.len - 1e-6) return this.fail('invalid');
        p.on = !p.on; p.state = p.on ? 'run' : 'off'; this.emit({ type: 'bagger', on: p.on }); return { ok: true, on: p.on };
      }
      case 'sradSet': {
        const p = s.placed[cmd.index]; if (!p || !isSrad(p.t)) return this.fail('invalid');
        if (cmd.goal !== undefined) { p.goal = Math.max(Math.ceil(pitDepth(p) + sliceH(p)), Math.min(SR.maxDepth, Math.round(cmd.goal))); if (p.state === 'done') p.state = 'off'; }
        return { ok: true, p };
      }
      case 'sradToggle': {
        const p = s.placed[cmd.index]; if (!p || !isSrad(p.t) || p.state === 'hard') return this.fail('invalid');
        p.on = !p.on; p.state = p.on ? 'run' : 'off'; this.emit({ type: 'srad', on: p.on, p }); return { ok: true, on: p.on };
      }
      case 'tbmSoles': {
        const p = s.placed[cmd.index]; if (!p || p.t !== 'tbm') return this.fail('invalid');
        const sh = this.shaftOf(p), d = cmd.d;
        if (!SOHLEN.some((q) => q.d === d)) return this.fail('invalid');
        if (sh.soles.includes(d)) return this.fail('invalid');
        if (d + SCHACHT.sump > boreDepth(s.gear) && !p.soles.includes(d)) return this.fail('needHead');
        p.soles = p.soles.includes(d) ? p.soles.filter((q) => q !== d) : [...p.soles, d].sort((a, b) => a - b);
        if (p.soles.includes(d) && this.solesDue(sh, p)) p.on = true; // already passed: cut it now
        if (p.state === 'done') p.state = 'off';
        return { ok: true, soles: p.soles };
      }
      case 'boreBars': {   // bars for the next extension out of your bucket, barrow or hands; with the last one it is fitted (0.5.280)
        const p = s.placed[cmd.index]; if (!p || p.t !== 'tbm') return this.fail('invalid');
        if (cmd.gift) s.run.bad = 'dev';
        const kg = this.giveBars(barsLeft(s), s.bore.stock, cmd.gift, p); if (kg <= 0) return this.fail('noBars');
        const S = STAGES[s.bore.stage]; let fitted = null;
        if (!Object.keys(barsLeft(s)).length) { s.bore.stage++; s.bore.stock = {}; fitted = S; this.emit({ type: 'boreStage', S }); }
        return { ok: true, kg: r3(kg), fitted };
      }
      case 'boreFix': {   // bars for repairing the boring head; with the last one it is as good as new (0.5.281)
        const p = s.placed[cmd.index]; if (!p || p.t !== 'tbm') return this.fail('invalid');
        const d = (p.oy ?? p.y) - p.y; p.hold = 1 / (1 - this.sk('wartung')); wearIn(p, d); if (!canFix(p, d)) return this.fail('noFix');
        if (cmd.gift) s.run.bad = 'dev';
        let kn = 0; if (cmd.nickel && Object.keys(nickelLeft(p)).length) { const nl = nickelLeft(p); if (!cmd.gift && this.barsReady(nl, p) < nl[NICKEL.m] - 0.001) return this.fail('noNickel'); kn = this.giveBars(nl, p.fix || (p.fix = {}), cmd.gift, p); }
        const kg = kn + this.giveBars(fixLeft(p), p.fix || (p.fix = {}), cmd.gift, p); if (kg <= 0) return this.fail('noBars');
        let fixed = false, again = false; if (!Object.keys(fixLeft(p)).length) { fixed = true; again = repair(p, d); p.wornTold = false; this.emit({ type: 'boreFixed', again, at: p.srv.at, ni: p.ni !== undefined, to: nickelTo(p) }); }
        return { ok: true, kg: r3(kg), fixed, again };
      }
      case 'bigTake': return takeBig(s, cmd.i) ? { ok: true } : this.fail('invalid');
      case 'bigDrop': return dropBig(s) ? (this.row('rowB', 'bigs', false), { ok: true }) : this.fail('invalid');
      case 'mech': { // hire (first day paid at once) or let go
        if (s.mech) { s.mech = 0; return { ok: true, on: false }; }
        if (s.money < MECH.wage) return this.fail('money');
        s.money = Math.round((s.money - MECH.wage) * 100) / 100; s.mech = 1; return { ok: true, on: true };
      }
      case 'tbmToggle': {
        const p = s.placed[cmd.index]; if (!p || p.t !== 'tbm') return this.fail('invalid');
        if (!p.on && (p.oy ?? p.y) - p.y >= boreDepth(s.gear) - 1e-6) return this.fail('needHead');
        p.on = !p.on; this.emit({ type: 'tbm', on: p.on }); return { ok: true, on: p.on };
      }
      case 'equip': {
        if (!s.tools.includes(cmd.id)) return this.fail('invalid');
        syncSlots(s); if (cmd.id !== 'haende' && slotOfTool(s, cmd.id) < 0) return this.fail('notWithYou');
        s.tool = cmd.id; this.emit({ type: 'equip', id: cmd.id }); return { ok: true };
      }
      // ---- the five places (0.5.277) ----
      case 'slot': {
        // key 1–5: a tool goes into your hand (the same key again: bare hands), a bucket into your left hand or back onto the belt
        syncSlots(s); const q = s.slots[cmd.i]; if (!q) return this.fail('slotEmpty');
        if (q.t) { s.tool = s.tool === q.t && !cmd.keep ? 'haende' : q.t; this.emit({ type: 'equip', id: s.tool }); return { ok: true, id: s.tool }; }
        const h = this.held(), c = s.conts.find((x) => x.uid === q.c);
        if (h && !isBucket(h)) return this.fail(this.isSack(h) ? 'sackFirst' : 'barrowFirst');
        if (h === c) { c.where = 'belt'; s.held = null; return { ok: true }; }
        if (h) { if (slotOfCont(s, h.uid) < 0) return this.fail('handFull'); h.where = 'belt'; }
        c.where = 'hand'; s.held = c.uid; return { ok: true };
      }
      case 'swapSlots': {
        syncSlots(s); const { a, b } = cmd; if (!(a >= 0 && a < SLOTS && b >= 0 && b < SLOTS)) return this.fail('invalid');
        [s.slots[a], s.slots[b]] = [s.slots[b], s.slots[a]]; return { ok: true };
      }
      case 'dropTool': {
        syncSlots(s); const id = cmd.id || s.tool; if (id === 'haende' || slotOfTool(s, id) < 0) return this.fail('invalid');
        s.slots[slotOfTool(s, id)] = null; s.lying.push({ id, x: r3(cmd.x), y: r3(cmd.y), z: r3(cmd.z), yaw: r3(cmd.yaw || 0) });
        if (s.tool === id) s.tool = 'haende'; this.emit({ type: 'toolDropped', id }); return { ok: true, id };
      }
      case 'takeTool': {
        syncSlots(s); const l = s.lying[cmd.k] && s.lying[cmd.k].id === cmd.id ? s.lying[cmd.k] : s.lying.find((q) => q.id === cmd.id); if (!l) return this.fail('invalid');
        if (slotOfTool(s, l.id) >= 0) return this.fail('twin');
        const f = freeSlot(s); if (f < 0) return this.fail('slotsFull');
        s.lying = s.lying.filter((q) => q !== l); s.slots[f] = { t: l.id }; s.tool = l.id; this.emit({ type: 'equip', id: l.id }); return { ok: true, id: l.id };
      }
      case 'storeTool': {   // onto the tool wall at the shop (hook: which one)
        syncSlots(s); const i = slotOfTool(s, cmd.id); if (i < 0) return this.fail('invalid');
        s.slots[i] = null; s.chest.push(cmd.id); if (cmd.hook !== undefined && !s.hooks[cmd.hook]) s.hooks[cmd.hook] = cmd.id; if (s.tool === cmd.id) s.tool = 'haende'; syncHooks(s); return { ok: true };
      }
      case 'packTool': {
        // out of the chest (a tool lying about is brought back) into a place: the given one, a free one, or instead of the same kind of tool / the tool in your hand
        syncSlots(s); if (!s.chest.includes(cmd.id) && !s.lying.some((q) => q.id === cmd.id)) return this.fail('invalid');
        if (slotOfTool(s, cmd.id) >= 0) {   // you carry one already: one lying outside at least comes back into the chest
          const k = s.lying.findIndex((q) => q.id === cmd.id); if (k < 0 || !cmd.lying) return this.fail('twin');
          s.lying.splice(k, 1); s.chest.push(cmd.id); syncHooks(s); return { ok: true, chest: true };
        }
        let i = cmd.i ?? freeSlot(s);
        if (i < 0) i = s.slots.findIndex((q) => q && q.t && familyOf(q.t) === familyOf(cmd.id));
        if (i < 0) i = slotOfTool(s, s.tool);
        if (i < 0) i = s.slots.findIndex((q) => q && q.t);
        if (i < 0 || (s.slots[i] && !s.slots[i].t)) return this.fail('slotsFull');
        const old = s.slots[i] ? s.slots[i].t : null;
        { const c = cmd.lying ? -1 : s.chest.indexOf(cmd.id); if (c >= 0) s.chest.splice(c, 1); else { const k = s.lying.findIndex((q) => q.id === cmd.id); if (k >= 0) s.lying.splice(k, 1); else s.chest.splice(s.chest.indexOf(cmd.id), 1); } } if (old) s.chest.push(old); if (cmd.hook !== undefined && s.hooks[cmd.hook] === cmd.id) s.hooks[cmd.hook] = old;
        s.slots[i] = { t: cmd.id }; s.tool = cmd.id; syncHooks(s); this.emit({ type: 'equip', id: cmd.id }); return { ok: true, i, old };
      }
      case 'fetchTool': {   // a tool that lies about somewhere comes back onto the wall (from the inventory, at the shop)
        syncSlots(s); const k = s.lying.findIndex((q) => q.id === cmd.id); if (k < 0) return this.fail('invalid'); s.lying.splice(k, 1); s.chest.push(cmd.id); syncHooks(s); return { ok: true };
      }
      case 'die': {
        s.health = 100; s.stamina = this.maxStamina();
        const h = this.held();
        if (h && cmd.y > -3005) { Object.assign(h, { where: 'world', x: r3(cmd.x), y: r3(cmd.y), z: r3(cmd.z) }); s.held = null; }
        if (cmd.y > -3005) for (const k of s.hands.splice(0)) this.putFind(k, cmd.x, cmd.y, cmd.z, 0.5);
        syncSlots(s);
        this.emit({ type: 'died', x: cmd.x, y: cmd.y, z: cmd.z });
        return { ok: true };
      }
      default: return this.fail('unknown');
    }
  }

  // rock that nothing holds any more falls down and lies there as a heap (0.5.335, world/lose.js); returns the kg
  breakLoose(x, y, z, R) {
    let kg = 0; if (!this.world.loosePieces) return 0;
    for (const P of this.world.loosePieces(x, y, z, R)) { const n = this.loadOf(P.load), h = n > 0 ? addHeap(this.s, P.x, P.y, P.z, P.load) : null; kg += n; if (h) this.emit({ type: 'rockFall', kg: n, load: P.load, x: P.x, y: P.y, z: P.z }); }
    return kg;
  }

  // ---- finds that stay on the ground (data/funde.js) ----
  putFind(k, x, y, z, R = 0.1) { const q = layFind(this.s, k, { x, y, z, R, px: x, pz: z }, (a, b, c) => (this.world.floorY ? this.world.floorY(a, b, c) : b)); if (q) this.findV = (this.findV || 0) + 1; return q; }
  // one strike by hand in soil: the very first coin is certain, so that you learn about them
  uncover(kg, depth, at) {
    const s = this.s, [a, b] = FUND.first; let k = fundRoll(kg, depth, this.sk('fund'));
    if (!s.stats.coin1 && !(k && FUNDE[k].coin) && s.stats.dugKg >= a && s.stats.dugKg <= b) k = 'mess';
    if (!k) return null; if (FUNDE[k].coin) s.stats.coin1 = 1;
    const q = layFind(s, k, at, (u, v, w) => this.world.floorY(u, v, w)); if (q) { this.findV = (this.findV || 0) + 1; s.stats.lay = (s.stats.lay || 0) + 1; } return q;
  }
  // horseshoe and silver coin are also pages in the book of finds
  noteFind(k) {
    const m = this.s.meta; if (k === 'silber') { const W = m.wert || (m.wert = {}); W.silbermuenze = (W.silbermuenze || 0) + 1; }
    if (k === 'hufeisen') { const F = m.finds || (m.finds = {}), e = F.hufeisen || (F.hufeisen = { n: 0, ever: 0 }); e.ever++; }
  }

  // held container + buckets on you + standing containers the client reports as being at the scale
  pitNear(x, z) { let b = null, bd = 1e9; for (const p of this.pits) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } } return b; }
  sellLoads(nearUids) {
    const L = [this.s.carry];
    for (const c of this.s.conts) if (c.where === 'hand' || c.where === 'belt' || nearUids.includes(c.uid)) L.push(c.load);
    // mine carts standing next to the buyer's scale are sold too
    const B = LAYOUT.buyerScale;
    if (B) for (const p of this.s.placed) if (p.t === 'lore' && p.load && Math.hypot(p.x - B.x, p.z - B.z) < 8) L.push(p.load);
    return L;
  }

  fail(reason, extra) { const r = { ok: false, reason, ...extra }; this.emit({ type: 'fail', ...r }); return r; }

  // find pieces (0.5.119): chance per kg of dug material (not per strike) -> a spoon finds rarely, a drill / excavator / TBM often
  // lies: horseshoe and silver coin stay on the ground here instead (see uncover)
  findRoll(kg, depth, by = 'hand', lies = false) {
    const F = this.s.meta.finds || (this.s.meta.finds = {});
    if (!(kg > 0) || !(depth >= 0)) return null;
    this.wertRoll(kg, depth, by, lies); // independent second roll: valuables that are paid out at once
    const pool = FINDS.filter((f) => depth >= f.from && depth <= f.to && !(f.once && F[f.id]) && !(lies && f.id === 'hufeisen' && depth <= FUNDE.hufeisen.to));
    if (!pool.length) return null;
    const open = pool.some((f) => !F[f.id]); // still something new to find here?
    if (Math.random() >= 1 - Math.exp(-kg * (1 + this.sk('fund')) * FIND_RATE * (open ? 1 : 0.25))) return null;
    const wt = (f) => RARITY[f.r].w * (F[f.id] ? 1 : 3) * (f.egg ? 3 : 1);
    let x = Math.random() * pool.reduce((a, f) => a + wt(f), 0), pick = pool[pool.length - 1];
    for (const f of pool) { x -= wt(f); if (x <= 0) { pick = f; break; } }
    return this.addFind(pick.id, by);
  }
  // valuables (0.5.128): coins, nuggets, gems – rare, paid out immediately (never stored), only counted in meta.wert
  wertRoll(kg, depth, by = 'hand', lies = false) {
    const pool = WERT.filter((w) => depth >= w.from && depth <= w.to && !(lies && w.id === 'silbermuenze' && depth <= FUNDE.silber.to));
    if (!pool.length || Math.random() >= 1 - Math.exp(-kg * (1 + this.sk('fund')) * WERT_RATE)) return null;
    let x = Math.random() * pool.reduce((a, w) => a + RARITY[w.r].w, 0), pick = pool[pool.length - 1];
    for (const w of pool) { x -= RARITY[w.r].w; if (x <= 0) { pick = w; break; } }
    const W = this.s.meta.wert || (this.s.meta.wert = {});
    W[pick.id] = (W[pick.id] || 0) + 1;
    const s = this.s;
    s.money = Math.round((s.money + pick.v) * 100) / 100; s.stats.earned = Math.round((s.stats.earned + pick.v) * 100) / 100;
    this.emit({ type: 'wert', w: pick, by });
    return pick;
  }
  addFind(id, by = 'hand') {
    const f = findById(id); if (!f) return null;
    const F = this.s.meta.finds || (this.s.meta.finds = {}), e = F[id] || (F[id] = { n: 0, ever: 0 });
    const isNew = !e.ever; e.n++; e.ever++;
    this.emit({ type: 'fund', find: f, isNew, by });
    return f;
  }
  // sell owned pieces: 'dupes' (all but one of each), 'all', or one id
  sellFinds(what) {
    const F = this.s.meta.finds || {}; let sum = 0, n = 0;
    for (const f of FINDS) {
      const e = F[f.id]; if (!e || !e.n) continue;
      const k = what === 'all' ? e.n : what === 'dupes' ? Math.max(0, e.n - 1) : what === f.id ? 1 : 0;
      if (!k) continue; e.n -= k; sum += k * f.v; n += k;
    }
    if (sum) { this.s.money = Math.round((this.s.money + sum) * 100) / 100; this.s.stats.earned = Math.round((this.s.stats.earned + sum) * 100) / 100; this.emit({ type: 'fundSold', sum, n }); }
    return { sum, n };
  }
  // achievements (0.5.114): checked about once a second; permanent (meta.ach survives a restart); reward = small money (+ a few shards)
  achCheck() {
    const s = this.s, A = s.meta.ach || (s.meta.ach = {});
    let n = 0;
    for (const a of ACHIEVEMENTS) {
      if (A[a.id]) continue;
      const ok = a.check ? a.check(s, s.meta) : ACHIEVEMENTS.every((b) => b === a || A[b.id]);
      if (!ok) continue;
      A[a.id] = Date.now(); n++;
      if (a.money) s.money = Math.round((s.money + a.money) * 100) / 100;
      if (a.shards) s.meta.shards = (s.meta.shards || 0) + a.shards;
      this.emit({ type: 'ach', ach: a });
    }
    return n;
  }
  // tasks (0.5.352): the five first ones together, then every other one in any order. Fulfilled = goalDone; its reward waits in goalClaim until it is collected in the tablet
  startTasks() { const done = new Set(this.s.goalDone); return START.slice(0, FIRST).filter((g) => !done.has(g.id)); }
  openTasks() { const first = this.startTasks(), done = new Set(this.s.goalDone); return first.length ? first : TASKS.flatMap((w) => w.goals).filter((g) => !done.has(g.id)); }
  // pinned tasks stay until their reward is collected (0.5.353, Julian), done ones are ticked off. The first five are always shown
  pinned() {
    const s = this.s, wait = new Set(s.goalClaim), done = new Set(s.goalDone), alive = (id) => !done.has(id) || wait.has(id);
    return this.startTasks().length ? START.slice(0, FIRST).map((g) => g.id).filter(alive) : (s.pins || []).filter(alive);
  }
  // the tasks in the box on the left: [{ g, way }]
  goals() { return this.pinned().map((id) => ({ g: GOALS.find((q) => q.id === id), done: this.s.goalDone.includes(id), way: TASKS.find((w) => w.goals.some((q) => q.id === id)) || null })); }
  goalCheck(lazy = false) {
    const s = this.s; if (!s.goalDone) s.goalDone = [];
    if (lazy) { if (Math.abs((this.clock || 0) - (this.goalT || 0)) < 0.5) return; this.goalT = this.clock || 0; }
    for (let n = 0; n < GOALS.length; n++) {
      const first = this.startTasks().length > 0, g = this.openTasks().find((q) => q.check(s)); if (!g) return;
      const way = first ? null : TASKS.find((w) => w.goals.includes(g));
      s.goalDone.push(g.id); s.goal = s.goalDone.length; s.goalClaim.push(g.id);
      const open = first && !this.startTasks().length;
      if (open) { s.pins = START.slice(0, FIRST).map((q) => q.id).filter((id) => s.goalClaim.includes(id)); s.pinNext = ['skill1', 'bucket2', 'sold200']; this.fillPins(); }
      this.emit({ type: 'goal', goal: g, way, open });   // open: from now on there is the whole list
    }
  }
  // collect one reward, or all of them
  claim(id) {
    const s = this.s, L = id ? s.goalClaim.filter((q) => q === id) : [...s.goalClaim]; if (!L.length) return this.fail('invalid');
    const money = L.reduce((a, q) => a + ((GOALS.find((g) => g.id === q) || {}).reward || 0), 0);
    const points = L.reduce((a, q) => a + ((GOALS.find((g) => g.id === q) || {}).p || 0), 0);
    s.goalClaim = s.goalClaim.filter((q) => !L.includes(q)); s.money = Math.round((s.money + money) * 100) / 100; s.sp += points;
    s.pins = (s.pins || []).filter((q) => !L.includes(q)); this.fillPins();
    this.emit({ type: 'claimed', ids: L, money, points }); return { ok: true, money, points, n: L.length };
  }
  // belts change places with others: nothing falls down, nothing is paid (0.5.355)
  swapBelts(gone, add) {
    const s = this.s; for (const q of gone) { const i = s.placed.indexOf(q); s.placed.splice(i, 1); this.emit({ type: 'beltSwap', p: q, index: i }); }
    for (const q of add) { s.placed.push(q); this.emit({ type: 'beltSwap', p: q, add: true }); }
  }
  // the three proposals at the start of the list move in once there is room; after that only you pin
  fillPins() { const s = this.s; while (s.pinNext && s.pinNext.length && s.pins.length < MAX_PINS) { const id = s.pinNext.shift(); if (!s.goalDone.includes(id) && !s.pins.includes(id)) s.pins.push(id); } if (s.pinNext && !s.pinNext.length) delete s.pinNext; }
  // points for depth and tonnes come by themselves
  markCheck() {
    const s = this.s, m = marksOf(s), M = s.marks; if (m.d <= M.d && m.t <= M.t) return;
    for (const [key, L] of [['d', DEPTH_MARKS], ['t', TON_MARKS]]) while (M[key] < m[key]) { const [at, p] = L[M[key]++]; s.sp += p; this.emit({ type: 'mark', kind: key, at, p }); }
  }
  // rows without a miss (big orders)
  row(key, best, ok) { const s = this.s; s[key] = ok ? (s[key] || 0) + 1 : 0; s.best[best] = Math.max(s.best[best] || 0, s[key]); }
  // what this day has brought, for the master tasks. A day only counts for "green" when it was played from its start
  dayBook(turn = false) {
    const s = this.s, e = s.stats.earned || 0, k = s.stats.soldKg || 0;
    const sum = () => { const T = s.today; T.eur = Math.max(0, Math.round((e - T.e0) * 100) / 100); T.t = Math.max(0, Math.round(k - T.k0) / 1000); };
    if (s.today) sum();
    if (turn && s.today) {
      const T = s.today, B = s.best; for (const q of ['eur', 't', 'bars']) B[q] = Math.max(B[q] || 0, T[q] || 0);
      if (T.full && !T.coal && (T.kws || 0) >= 100 * REAL_SECONDS_PER_DAY * 0.9) B.green = 1;
    }
    if (turn || !s.today) s.today = { e0: e, k0: k, eur: 0, t: 0, bars: 0, full: turn ? 1 : 0 };
    sum();
  }
  pin(id) {
    const s = this.s, L = this.pinned(); if (this.startTasks().length || !this.openTasks().some((g) => g.id === id)) return this.fail('invalid');
    if (L.includes(id)) s.pins = L.filter((q) => q !== id); else if (L.length >= MAX_PINS) return this.fail('pinFull'); else s.pins = [...L, id];
    return { ok: true, on: s.pins.includes(id) };
  }
}
