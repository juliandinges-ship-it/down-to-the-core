// 0.5.301: Nickelstahl-Bohrkopf (freiwillig) und Großaufträge mit Blei und Nickel
import { check, done } from './_helpers.mjs';
import { Game, newState, normalizeState } from '../../src/game/game.js';
import { wearIn, headLeft, canFix, fixLeft, repair, STAGES, NICKEL, nickelTo, nickelLeft } from '../../src/game/ausbau.js';
import { MECH } from '../../src/game/mechaniker.js';
import { bigTick, CLIENTS } from '../../src/game/gross.js';
const W = { insideProperty: () => true, canBuild: () => true, materialAt: () => 'granit', dig: () => true, depthAt: () => 10, undermines: () => null, floorY: () => 0 };
const rnd = Math.random; const mk = () => { const s = newState(1), g = new Game(s, W), ev = []; g.on((e) => ev.push(e)); g.powerUse = () => ({}); s.bore.stage = 8; s.items.tbm = 1; g.dispatch({ type: 'place', item: 'tbm', x: 0, y: 0, z: 0, yaw: 0 }); const p = s.placed.find((q) => q.t === 'tbm'); s.conts = []; s.held = null; return { s, g, p, ev }; };
{ Math.random = () => 0; const { s, g, p, ev } = mk(), at = (d) => { p.y = p.oy - d; wearIn(p, d); }; at(451); const w = p.srv.at; at(w - 0.5); check(canFix(p, w - 0.5), 'Kopf braucht eine Reparatur'); const need = fixLeft(p), kg = Object.values(need).reduce((a, b) => a + b, 0);
  s.carry = { ...need }; check(g.dispatch({ type: 'boreFix', index: s.placed.indexOf(p), nickel: true }).reason === 'noNickel' && s.carry.eisenbarren === need.eisenbarren, 'ohne 50 kg Nickel: nichts passiert');
  s.heaps = [{ id: 1, x: 2, y: 0, z: 0, yaw: 0, pal: 1, load: { nickelbarren: 70 } }]; const r = g.dispatch({ type: 'boreFix', index: s.placed.indexOf(p), nickel: true }); check(r.ok && r.fixed && !r.again && Math.abs(r.kg - kg - NICKEL.kg) < 0.01 && s.heaps[0].load.nickelbarren === 20, 'mit Nickel repariert, 50 kg von der Palette');
  check(p.ni === 3 && p.srv.at === null && nickelTo(p) === 1000 && ev.at(-1).ni, 'kein zweiter Schaden, hält bis 1.000 m (Risiko wäre sicher eingetreten)');
  at(701); check(p.srv.k === 3 && p.srv.at === null && headLeft(p, 995) >= 0.5, 'in der nächsten Schicht keine Reparatur'); at(1001); check(p.ni === undefined && p.srv.at !== null, 'danach normaler Verschleiß');
  const q = JSON.parse(JSON.stringify(p)); check(q.ni === p.ni, 'speicherbar'); }
{ Math.random = () => 0; const { s, g, p } = mk(); p.y = p.oy - 451; wearIn(p, 451); const d = p.srv.at; p.y = p.oy - d; const need = fixLeft(p); s.carry = { ...need }; const r = g.dispatch({ type: 'boreFix', index: s.placed.indexOf(p) }); check(r.fixed && r.again && p.ni === undefined, 'ohne Nickel alles wie bisher (zweiter Schaden möglich)');
  s.carry = { nickelbarren: 50 }; p.y = p.oy - p.srv.at; const r2 = g.dispatch({ type: 'boreFix', index: s.placed.indexOf(p), nickel: true }); check(r2.ok && !r2.fixed && !Object.keys(nickelLeft(p)).length, 'Nickel zuerst abgegeben'); s.carry = { ...fixLeft(p) }; check(g.dispatch({ type: 'boreFix', index: s.placed.indexOf(p) }).fixed && p.ni === 3, 'der Rest folgt später, Nickel zählt'); }
{ Math.random = () => 0.5; const { s, p } = mk(); p.srv = { k: STAGES.length - 1, from: 2601, at: 2800, n: 0 }; p.fix = { nickelbarren: 50 }; repair(p, 2790); check(nickelTo(p) === Infinity, 'letzte Schicht: hält bis zum Kern'); void s; }
{ Math.random = () => 0.5; const { s, g, p, ev } = mk(); s.money = 25000; g.dispatch({ type: 'tbmToggle', index: s.placed.indexOf(p) }); g.dispatch({ type: 'mech' }); s.placed.push({ t: 'lager', x: 5, y: 0, z: 0, load: { eisenbarren: 500, kupferbarren: 500, nickelbarren: 60 } }); for (let i = 0; i < 2500 && !ev.some((e) => e.type === 'boreFixed'); i++) { p.load = {}; g.tbmTick(1); } const L = s.placed.find((q) => q.t === 'lager').load; check(ev.some((e) => e.type === 'boreFixed' && e.mech && e.ni) && L.nickelbarren === 10, 'der Mechaniker nimmt Nickel, wenn 50 kg da sind'); void MECH; }
Math.random = rnd;
{ const all = (found) => { const S = new Set(); for (let i = 0; i < 400; i++) { const s = newState(1); s.day = 5; s.stats.maxDepth = 460; s.stats.found = found; bigTick(s); for (const o of s.big.offers) { for (const q of o.items) S.add(q.m); check.quiet = o.who < CLIENTS.length; } } return S; };
  const a = all({}), b = all({ bleierz: 1, nickelerz: 1 }); check(!a.has('bleibarren') && !a.has('nickelbarren'), 'Großaufträge: Blei und Nickel nur, wenn du das Erz schon gefunden hast'); check(b.has('bleibarren') && b.has('nickelbarren') && b.has('zinkbarren'), 'sonst sind sie dabei'); }
{ const { s } = mk(); check(normalizeState(JSON.parse(JSON.stringify(s))).placed.length === s.placed.length, 'alter Stand ohne Nickel lädt'); }
done();
