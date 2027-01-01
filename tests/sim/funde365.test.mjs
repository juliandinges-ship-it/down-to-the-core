// Blechdose zum Start, Hände ohne Kilo, Funde im Boden (0.5.365)
import { check, done } from './_helpers.mjs';
import { Game, newState, normalizeState, prestigeState } from '../../src/game/game.js';
import { TOOLS, GOALS, CONTAINERS } from '../../src/data/catalog.js';
import { FUNDE, FUND } from '../../src/data/funde.js';
import { fundChance, fundRoll, layFind, findsFor } from '../../src/game/funde.js';
import { scaleOffer } from '../../src/game/tafel.js';
import { slotOfCont } from '../../src/game/inventar.js';
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0), near = (a, b, e = 1e-6) => Math.abs(a - b) < e, T = (id) => TOOLS.find((t) => t.id === id), real = Math.random;
let depth = 0.3, mat = 'erde', floor = -0.5;
const mk = () => { const s = newState(1), g = new Game(s, { insideProperty: () => true, materialAt: () => mat, depthAt: () => depth, dig: () => true, floorY: () => floor }); s.minute = 600; return { s, g, D: (type, o = {}) => g.dispatch({ type, ...o }), dig: (o = {}) => { g.digCooldown = 0; s.stamina = 100; return g.dispatch({ type: 'dig', x: 1, y: -0.3, z: 0, px: 0, py: 0, pz: 0, ...o }); } }; };
// ---- die Dose ----
{ const { s, g, D, dig } = mk(), tin = g.held(); check(tin.id === 'eimer_start' && g.capOf(tin) === 1.5 && slotOfCont(s, tin.uid) === 0, 'Start mit der Blechdose in der Hand, 1,5 kg, Platz 1');
  check(!GOALS.find((q) => q.id === 'upgrade1').check(s), 'sie erfüllt „Eimer kaufen“ nicht'); let n = 0; while (dig().ok && n < 20) n++;
  check(near(sum(tin.load), 1.5) && dig().reason === 'full' && !sum(s.carry), `voll nach ${n} Schlägen, nichts landet in den Händen`);
  s.money = 100; check(!D('buyContainer', { id: 'eimer_start' }).ok && !D('sellCont', { uid: tin.uid }).ok && s.conts.includes(tin), 'weder zu kaufen noch zu verkaufen');
  const m = s.money; D('sell'); check(s.money > m && !sum(tin.load), 'Inhalt verkauft'); check(D('buyContainer', { id: 'eimer_klein' }).ok && g.held().id === 'eimer_klein' && tin.where === 'belt' && GOALS.find((q) => q.id === 'upgrade1').check(s), 'gekaufter Eimer kommt in die Hand, die Dose an den Gürtel');
  D('slot', { i: 0 }); check(g.held() === tin, 'Taste 1 holt sie zurück'); D('dropCont', { x: 2, y: 0, z: 2 }); check(tin.where === 'world' && !s.held, 'ablegen'); D('takeCont', { uid: tin.uid }); check(g.held() === tin, 'wieder aufnehmen'); }
{ const { s, g, D } = mk(); D('callGift', { id: 'eimer' }); check(g.held().id === 'eimer_klein' && s.conts[0].where === 'belt', 'Hannes Eimer kommt in die Hand, die Dose bleibt dabei'); }
// ---- bloße Hände halten kein Material ----
{ const { s, g, D, dig } = mk(); s.conts = []; s.held = null; s.slots = s.slots.map(() => null); const a = dig(), b = dig(); check(a.ok && b.ok && !sum(s.carry) && near(s.heaps.reduce((q, h) => q + sum(h.load), 0), a.kg + b.kg, 1e-3) && a.spoil, 'ohne Behälter fällt die Erde daneben, kein Gramm geht verloren');
  check(dig({ heap: s.heaps[0].id }).reason === 'needCont', 'Haufen aufnehmen braucht einen Behälter'); check(!('handsCap' in g) && g.stoneStores(0, 0, 0).length === 0, 'kein Ort für Steine');
  s.placed.push({ t: 'ofen1', x: 0, y: 0, z: 0, load: { eisenbarren: 5 } }); check(D('takeBars', { index: 0 }).reason === 'needCont' && s.placed[0].load.eisenbarren === 5, 'Barren auch'); }
// ---- Chancen ----
{ const pc = (id) => Math.round(fundChance(T(id).kg) * 100); check(['haende', 'loeffel', 'kinderschaufel', 'gartenschaufel', 'schaufel', 'spaten'].map(pc).join() === '5,6,8,10,12,14', 'Chance je Schlag: ' + ['haende', 'loeffel', 'kinderschaufel', 'gartenschaufel', 'schaufel', 'spaten'].map(pc).join(' · ') + ' %');
  check(near(fundChance(1, 2), fundChance(1) / 2) && near(fundChance(1, 4), fundChance(1) / 4) && fundChance(1, 6) === 0 && near(fundChance(1, 0, 0.7), fundChance(1) * 1.7), 'tiefer seltener, Fundglück zählt dazu');
  const n = {}, N = 300000; let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let i = 0; i < N; i++) { const k = fundRoll(T('spaten').kg, 0.5, 0, r); if (k) n[k] = (n[k] || 0) + 1; }
  const all = Object.values(n).reduce((a, b) => a + b, 0); check(near(all / N, fundChance(T('spaten').kg), 0.004) && near(n.cent / all, 0.3, 0.01) && near(n.flasche / all, 0.2, 0.01) && Object.keys(n).every((k) => !FUNDE[k].deep && FUNDE[k].w), 'im ersten Meter: nur Münzen, Flaschen, Dosen, im richtigen Verhältnis');
  const d = {}; for (let i = 0; i < N; i++) { const k = fundRoll(T('spaten').kg, 10, 0, r); if (k) d[k] = (d[k] || 0) + 1; } check(Object.keys(d).sort().join() === 'hufeisen,silber' && near(d.hufeisen / N, 0.005, 0.0006) && near(d.silber / N, 0.002, 0.0005), `in 10 m: Hufeisen ${(d.hufeisen / N * 100).toFixed(2)} %, Silbermünze ${(d.silber / N * 100).toFixed(2)} %`);
  let low = 0; for (let i = 0; i < N; i++) if (fundRoll(18, 25, 0, r)) low++; check(!low, 'unter 20 m nichts mehr'); }
// ---- finden, aufheben, verkaufen ----
{ Math.random = () => 0.9999; const { s, g, D, dig } = mk(); let coin = null; for (let i = 0; i < 6 && !coin; i++) coin = dig().find; Math.random = real;
  check(coin && coin.k === 'mess' && s.finds.length === 1 && coin.y === floor && s.stats.dugKg <= 1.5, 'die erste Münze kommt sicher, noch bevor die Dose voll ist'); const m = s.money, r = D('pickFinds', { x: coin.x, y: coin.y, z: coin.z }); check(r.ok && near(s.money - m, 0.5) && !s.finds.length && !s.hands.length, 'Münze ist sofort Geld'); }
{ const { s, g, D } = mk(), lay = (k) => layFind(s, k, { x: 0, y: 0, z: 0, R: 0.2, px: 0, pz: 1 }, () => 0); for (const k of ['flasche', 'hammer', 'cent', 'dose', 'axt', 'flascheG']) lay(k);
  const r = D('pickFinds', { x: 0, y: 0, z: 0 }); check(r.ok && s.hands.length === 4 && r.coins.join() === 'cent' && r.rest === 1 && s.finds.length === 1, 'vier Plätze: Münze zählt nicht mit, eins bleibt liegen'); check(D('pickFinds', { x: 0, y: 0, z: 0 }).reason === 'handsFull', 'Hände voll');
  s.skills.tragkraft = 5; check(g.handSlots() === 9 && D('pickFinds', { x: 0, y: 0, z: 0 }).ok && s.hands.length === 5, 'Skill „Tragen“: bis 9 Plätze'); check(g.held().id === 'eimer_start', 'die Dose bleibt dabei in der Hand');
  const c = JSON.parse(JSON.stringify(s)); normalizeState(c); check(c.hands.join() === s.hands.join() && c.conts.length === 1, 'Speichern und Laden');
  const k = s.hands[0]; check(D('dropFind', { i: 0, x: 3, y: 0, z: 3 }).ok && s.finds[0].k === k && s.hands.length === 4, 'ablegen'); const want = s.hands.reduce((a, q) => a + FUNDE[q].v, 0), off = scaleOffer(g, []), m = s.money, v = D('sell');
  check(near(off.eur, want) && near(v.total, Math.round(want * 100) / 100) && near(s.money - m, v.total) && !s.hands.length && v.kg === 0, `an der Waage: ${v.total} €, wie angezeigt`); check(D('sell').reason === 'nothingToSell', 'danach nichts mehr da'); }
{ const { s, D } = mk(); s.hands = ['hammer', 'dose']; D('die', { x: 5, y: -2, z: 5 }); check(!s.hands.length && s.finds.length === 2 && s.conts[0].where === 'world', 'beim Unfall bleibt alles an der Stelle liegen'); }
{ const { s, g, D } = mk(); layFind(s, 'hufeisen', { x: 0, y: 0, z: 0, R: 0.1, px: 0, pz: 1 }, () => 0); layFind(s, 'silber', { x: 0, y: 0, z: 0, R: 0.1, px: 0, pz: 1 }, () => 0); D('pickFinds', { x: 0, y: 0, z: 0 }); check(s.money === 80 && s.meta.wert.silbermuenze === 1 && s.meta.finds.hufeisen.ever === 1 && !s.meta.finds.hufeisen.n && D('sell').total === 25, 'Hufeisen und Silbermünze stehen im Fundbuch, bezahlt wird einmal');
  for (let i = 0; i < 80; i++) layFind(s, i === 3 ? 'axt' : 'cent', { x: i, y: 0, z: 0, R: 0.1, px: 0, pz: 1 }, () => 0); check(s.finds.length === FUND.max && s.finds.some((q) => q.k === 'axt'), 'höchstens 60 liegen da, das Billigste macht Platz');
  floor = -2; const q = s.finds.at(-1); g.settleHeapsAt(q.x, 0, 0, 1); check(q.y === -2, 'sie sinken mit dem Boden'); floor = -0.5; check(findsFor([{ k: 'cent' }, { k: 'axt' }], 0).got.length === 1, 'Münzen gehen immer'); }
{ mat = 'sand'; Math.random = () => 0; const { s, g, dig } = mk(); s.tools.push('spaten'); s.tool = 'spaten'; const r = dig(); Math.random = real; check(r.ok && !r.find, 'in Sand liegt nichts davon'); mat = 'erde'; }
// ---- alte Spielstände und Neustart ----
const old = (f) => { const o = newState(2); delete o.tin; delete o.finds; delete o.hands; delete o.nextFind; o.conts = []; o.held = null; o.nextUid = 1; o.slots = o.slots.map(() => null); f && f(o); normalizeState(o); return o; };
{ const o = old((q) => { q.carry = { erde: 0.9 }; }); check(o.conts.length === 1 && o.held === o.conts[0].uid && near(o.conts[0].load.erde, 0.9) && !sum(o.carry) && o.slots[0].c === o.held, 'alter Stand: Dose dazu, was in den Händen war, liegt darin'); const c = JSON.parse(JSON.stringify(o)); normalizeState(c); check(c.conts.length === 1, 'nur einmal');
  c.conts = []; c.held = null; normalizeState(c); check(!c.conts.length, 'verloren ist verloren: kein Ersatz beim Laden');
  const p = old((q) => { q.conts = [{ uid: 1, id: 'eimer_klein', where: 'hand', load: { erde: 9.5 } }]; q.held = 1; q.nextUid = 2; q.carry = { lehm: 3 }; q.pos = [5, 0, 5]; }); check(p.held === 1 && p.conts.length === 1 && near(sum(p.conts[0].load) + p.heaps.reduce((a, h) => a + sum(h.load), 0), 12.5, 1e-3), 'wer schon einen Eimer hat, bekommt keine Dose; was in den Händen war, kommt hinein, der Rest auf einen Haufen');
  const v = newState(2); for (const k of ['conts', 'held', 'nextUid', 'slots', 'chest', 'lying', 'tin']) delete v[k]; v.containers = ['haende', 'eimer_klein', 'schubkarre']; normalizeState(v); check(v.conts.map((q) => q.id).sort().join() === 'eimer_klein,schubkarre', 'uralter Stand behält Eimer und Karre'); }
{ const o = newState(5); o.meta.perks = { ausruestung: 1 }; o.hands = ['axt']; const n = prestigeState(o); normalizeState(n); check(n.conts.map((c) => c.id).sort().join() === 'eimer_start,schubkarre' && !n.hands.length, 'Neustart: neue Dose, Schubkarre aus dem Bonus'); }
check(CONTAINERS.every((c) => c.name.de && c.name.en) && Object.values(FUNDE).every((f) => f.name.de && f.name.en && f.v > 0), 'Namen in beiden Sprachen');
done();
