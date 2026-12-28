import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Game, newState, normalizeState, prestigeDraft, prestigeState } from '../../src/game/game.js';
import { Logistics } from '../../src/game/logistics.js';
import { TOOLS, PLACEABLES, GEAR, SKILLS, CONTAINERS, MATERIALS } from '../../src/data/catalog.js';
// Affentest (0.5.120): ein Spiel mit Zufallsbefehlen (feste Startzahl), danach muss alles heil sein: keine Fehler, keine kaputten Zahlen, Speichern/Laden und Neustart gehen
let seed = +(process.env.SEED || 20261215); const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); const pick = (a) => a[Math.floor(rnd() * a.length)];
Math.random = rnd;
const gen = makeGenerator(11), g = new VoxelGrid(gen);
const s = newState(11); s.money = 5e6; s.minute = 600;
const game = new Game(s, { insideProperty: () => true, materialAt: (x, y, z) => gen.materialAt(x, y, z, g.heightAt(x, z)), dig: (x, y, z, R, a) => !!g.dig(x, y, z, R, a), depthAt: (x, y, z) => g.heightAt(x, z) - y, undermines: () => null, canBuild: () => true });
const L = new Logistics(game, () => []);
const events = {}; game.on((e) => { events[e.type] = (events[e.type] || 0) + 1; });
const errors = [];
const top = g.heightAt(0, 0);
const bad = (v, path, out) => { if (typeof v === 'number') { if (!Number.isFinite(v)) out.push(path); } else if (v && typeof v === 'object') for (const k in v) bad(v[k], path + '.' + k, out); };
const guard = (name, f) => { try { return f(); } catch (e) { errors.push(name + ': ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)); } };
const cmds = ['dig', 'dig', 'dig', 'dig', 'dig', 'dig', 'dig', 'dig', 'buyTool', 'buyGear', 'buyItem', 'equip', 'sell', 'place', 'refuel', 'neu', 'neu', 'neu'];
const NEU = ['buyContainer', 'buySkill', 'slot', 'swapSlots', 'dropTool', 'takeTool', 'storeTool', 'packTool', 'dumpInto', 'takeBars', 'boreBars', 'boreFix', 'mech', 'bigTake', 'bigDrop', 'tbmToggle', 'tbmSoles', 'unplace', 'dropCont', 'takeCont', 'buyToolUp']; // (0.5.288: alles, was seit 0.5.273 dazukam)
s.stats.maxDepth = 160;
let dug = 0, deepest = 0;
for (let step = 0; step < 6000; step++) {
  const c = pick(cmds), dt = 0.2 + rnd() * 0.3;
  if (s.money < 1e5) s.money = 5e6; // genug Geld für alle Käufe
  if (step % 50 === 0) guard('best tool', () => game.dispatch({ type: 'equip', id: s.tools[s.tools.length - 1] }));
  guard('cmd ' + c, () => {
    if (c === 'dig') {
      const depth = rnd() < 0.8 ? rnd() * 12 : rnd() * 400, x = (rnd() - 0.5) * 20, z = (rnd() - 0.5) * 20;
      const r = game.dispatch({ type: 'dig', x, y: g.heightAt(x, z) - depth, z, px: x, py: top + 1.6, pz: z });
      if (r && r.ok) { dug += r.kg; deepest = Math.max(deepest, depth); }
    } else if (c === 'buyTool') game.dispatch({ type: 'buyTool', id: pick(TOOLS).id });
    else if (c === 'buyGear') game.dispatch({ type: 'buyGear', id: pick(GEAR).id });
    else if (c === 'buyItem') game.dispatch({ type: 'buyItem', id: pick(PLACEABLES).id, qty: 1 + Math.floor(rnd() * 3) });
    else if (c === 'equip' && rnd() < 0.2) game.dispatch({ type: 'equip', id: pick(s.tools) });
    else if (c === 'sell') game.dispatch({ type: 'sell', near: [] });
    else if (c === 'place') { const it = pick(PLACEABLES); game.dispatch({ type: 'place', item: it.id, x: (rnd() - 0.5) * 30, y: top, z: (rnd() - 0.5) * 30, yaw: rnd() * 6.28 }); }
    else if (c === 'neu') { const b = Object.keys(MATERIALS).filter((m) => /barren/.test(m)), h = game.held(); if (rnd() < 0.3) (h ? h.load : s.carry)[pick(b)] = 5; game.dispatch({ type: pick(NEU), id: pick([...TOOLS, ...CONTAINERS, ...SKILLS]).id, i: Math.floor(rnd() * 6), a: Math.floor(rnd() * 6), b: Math.floor(rnd() * 6), index: Math.floor(rnd() * Math.max(1, s.placed.length)), d: pick([40, 100, 200, 350]), uid: 1 + Math.floor(rnd() * 12), gift: rnd() < 0.1, x: 1, y: top, z: 1, drop: { x: 1, y: top, z: 1 } }); if (step % 600 === 0) s.day++; }
    else if (c === 'refuel') game.dispatch({ type: 'refuel', index: Math.floor(rnd() * Math.max(1, s.placed.length)) });
  });
  guard('tick', () => { game.digCooldown = 0; s.stamina = 100; game.tick(dt); game.powerTick(dt); game.baggerTick(dt); game.tbmTick(dt); L.tick(dt); if (step % 5 === 0) game.achCheck(); });
  if (step % 500 === 499) { // zwischendurch speichern und laden
    guard('save', () => { const copy = JSON.parse(JSON.stringify(s)); normalizeState(copy); const b = []; bad(copy, 's', b); if (b.length) errors.push('NaN nach Laden: ' + b.slice(0, 3).join(',')); });
  }
}
const nan = []; bad(s, 's', nan);
check(errors.length === 0, 'keine Fehler im Zufallsspiel' + (errors.length ? ': ' + [...new Set(errors)].slice(0, 5).join(' || ') : ''));
check(nan.length === 0, 'keine kaputten Zahlen im Spielstand' + (nan.length ? ': ' + nan.slice(0, 5).join(',') : ''));
check(Number.isFinite(s.money) && s.money > -0.01, 'Geld bleibt gültig (' + Math.round(s.money) + ' €)');
check(dug > 1000 && s.stats.dugKg > 1000, 'es wurde wirklich gegraben (' + Math.round(dug) + ' kg)');
check(s.placed.length > 3 || events.placed > 0, 'es wurde auch gebaut (' + s.placed.length + ' Teile)');
check(Object.keys(s.meta.ach).length > 0, 'Erfolge wurden freigeschaltet (' + Object.keys(s.meta.ach).length + ')');
// Speichern → Laden → gleiche Spielstände
{ for (const k in s.items) s.items[k] = 0; const copy = JSON.parse(JSON.stringify(s)); normalizeState(copy); check(JSON.stringify(copy.meta) === JSON.stringify(s.meta) && copy.money === s.money, 'Spielstand überlebt Speichern/Laden unverändert (Geld, Erfolge, Fundstücke)'); }
// Neustart-Bonus mit dem Spielstand
{ s.stats.maxDepth = Math.max(s.stats.maxDepth, 1200); const n = prestigeState(s, prestigeDraft(s)); const b = []; bad(n, 'n', b); check(b.length === 0 && n.meta.runs === 2 && Object.keys(n.meta.ach).length >= Object.keys(s.meta.ach).length, 'Neustart nach langem Spiel: gültig, Erfolge und Fundstücke bleiben'); }
done();
