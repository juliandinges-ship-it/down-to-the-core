// 0.5.358 (Julian): nach dem Anfang gibt es Belohnungen nur für den Betrieb, nie fürs Kaufen oder Hinstellen
import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { Logistics } from '../../src/game/logistics.js';
import { Rails } from '../../src/game/rails.js';
import { BeltMotors } from '../../src/game/bandmotor.js';
import { START, WAYS, GOALS, PLACEABLES, TOOLS, CONTAINERS, GEAR } from '../../src/data/catalog.js';
import { ACHIEVEMENTS } from '../../src/data/achievements.js';
import { worked } from '../../src/game/betrieb.js';
const W = (o = {}) => ({ insideProperty: () => true, solid: () => false, floorY: () => 0, heightAt: () => 0, materialAt: () => 'erde', dig: () => true, depthAt: () => 5, undermines: () => null, ...o });
const mk = (o) => { const s = newState(1), g = new Game(s, W(o)); s.goalDone = START.map((q) => q.id); return { s, g, L: new Logistics(g, () => g.lifts || []) }; }, ways = WAYS.flatMap((w) => w.goals.map((q) => q.id));
const near = (a, b, e) => Math.abs(a - b) <= e;
// alles kaufen, alles aufstellen
{ const { s, g } = mk(); s.minute = 600; s.money = 1e9; s.stats.maxDepth = 5; for (const q of [...TOOLS.map((t) => ['buyTool', t.id]), ...CONTAINERS.map((c) => ['buyContainer', c.id]), ...GEAR.map((c) => ['buyGear', c.id])]) g.dispatch({ type: q[0], id: q[1] });
  for (const t of TOOLS) for (let i = 0; i < 3; i++) g.dispatch({ type: 'buyToolUp', id: t.id }); let n = 0; s.known = { lok: 1, tbm: 1 };
  for (const p of PLACEABLES) { if (p.hidden) continue; const o = { t: p.id === 'steilband' ? 'band' : p.id === 'lore_gross' ? 'lore' : p.id, x: n * 9, y: 0, z: 0, yaw: 0, h: 0, len: 40, load: {} }; if (p.id === 'steilband') o.steil = 1; if (p.id === 'lore_gross') o.big = 1; if (o.t === 'generator') o.fuel = 50; for (let i = 0; i < 2; i++) { s.placed.push({ ...o, z: i * 9 }); n++; } }
  const m = s.money; for (let i = 0; i < 50; i++) { g.tick(0.1); g.goalCheck(); g.achCheck(); } const got = ways.filter((id) => s.goalDone.includes(id));
  check(s.gear.length > 15 && s.tools.length > 12 && n > 70, `${n} Teile, ${s.tools.length} Werkzeuge, ${s.gear.length} Ausrüstungen gekauft`); check(!got.length && !s.goalClaim.length, 'keine einzige Aufgabe erfüllt ' + got.join()); check(s.money === m && !Object.keys(s.meta.ach).length, 'kein Erfolg, kein Geld ' + Object.keys(s.meta.ach).join()); }
// keine Aufgabe zahlt mehr als das Gerät kostet
{ const R = (id) => GOALS.find((q) => q.id === id).reward, P = (id) => [...PLACEABLES, ...GEAR, ...TOOLS].find((q) => q.id === id).price; check([['pump', 'pumpe'], ['crusher', 'brecher'], ['motor', 'band2'], ['pickplus', 'spitzhacke_plus'], ['pick', 'spitzhacke'], ['hammer', 'presslufthammer'], ['furnace', 'ofen1'], ['solar', 'solar'], ['battery', 'akku'], ['wind', 'windrad'], ['loco', 'lok'], ['cartbig', 'lore_gross'], ['winch', 'winde3'], ['power', 'generator'], ['srad', 'srad_a'], ['tbm', 'tbm'], ['geo', 'geothermie']].every(([q, p]) => R(q) < P(p)), 'jede Belohnung liegt unter dem Kaufpreis'); }
// Strom: nur Minuten, in denen wirklich etwas läuft
{ const { s, g } = mk(); s.minute = 800; s.placed.push({ t: 'generator', x: 0, y: 0, z: 0, fuel: 50 }, { t: 'strommast', x: 2, y: 0, z: 0 }, { t: 'strommast', x: 20, y: 0, z: 0 }); const run = (sec, kw) => { for (let i = 0; i < sec * 10; i++) { if (kw) g.powerUse('a', 1, 0, 0, kw); g.powerTick(0.1); } };
  run(60, 0); check(worked(s, 'strom') === 0, 'Generator im Leerlauf zählt nicht'); run(120, 10); check(near(worked(s, 'strom'), 2, 0.02) && near(worked(s, 'mast'), 2, 0.02) && !worked(s, 'solar'), 'zwei Minuten Last, über zwei Masten');
  s.placed.push({ t: 'solar', x: 1, y: 0, z: 2 }, { t: 'akku', x: 1, y: 0, z: 4, e: 3600 }); run(60, 10); check(near(worked(s, 'solar'), 1, 0.02) && near(worked(s, 'batt'), 1, 0.05), 'Solarmodul und Akku zählen, wenn sie liefern'); s.minute = 60; const v = worked(s, 'solar'); run(30, 10); check(worked(s, 'solar') === v, 'nachts kein Solarstrom'); }
// Förderung: Trichter, Steilband, Brecher, Teiler, Motor, Ofen
{ const { s, L } = mk(); BeltMotors.free = true; s.placed.push({ t: 'trichter', x: 0, y: 0, z: 0, yaw: 0, load: { erde: 300 } }, { t: 'band', x: 0, y: 0, z: 2.9, yaw: 0, len: 4, load: {} }); for (let i = 0; i < 400; i++) L.tick(0.1); check(near(worked(s, 'hopper'), 300, 1), `Trichter: ${Math.round(worked(s, 'hopper'))} kg`); check(!worked(s, 'up'), 'ein flaches Band hebt nichts'); }
{ const { s, g, L } = mk(); g.powerUse = () => ({}); s.placed.push({ t: 'brecher', x: 0, y: 0, z: 0, yaw: 0, load: { erde: 50, sandstein: 50 } }, { t: 'band', x: 0, y: 0, z: 2.95, yaw: 0, len: 4, load: {} }); for (let i = 0; i < 400; i++) L.tick(0.1); check(near(worked(s, 'crush'), 50, 1), 'Brecher: Gestein zählt, Erde nicht'); }
{ const { s, g, L } = mk(); g.powerUse = () => ({}); s.placed.push({ t: 'ofen1', x: 0, y: 0, z: 0, yaw: 0, load: { eisenerz: 100 } }); for (let i = 0; i < 1300; i++) L.tick(0.1); check(near(worked(s, 'bars'), 80, 0.1), '100 kg Eisenerz: 80 kg Barren gezählt'); }
{ const { s, g } = mk(); const lift = { p: { t: 'aufzug', x: 0, y: 0, z: 0, yaw: 0, load: { erde: 100 } }, y: 0, target: null, auto: true }, L = new Logistics(g, () => [lift]); s.gear.push('winde2', 'winde3'); s.placed.push(lift.p, { t: 'band', x: 0, y: 0, z: 3.2, yaw: 0, len: 4, load: {} }); for (let i = 0; i < 100; i++) L.tick(0.1); check(worked(s, 'lift') > 95 && worked(s, 'winch') > 95 && worked(s, 'up') > 95, 'Aufzug auf ein Band, mit Fördermaschine'); }
// Loren: zwei Loren und 25 m Gleis
{ const { s, g } = mk(), R = new Rails(g), pit = { x: 0, y: 0, z: 0, load: {}, cap: 1e6, pit: true }, a = { t: 'lore', x: 0, y: 0, z: 0, load: { erde: 500 } }; s.placed.push(a, { t: 'gleis', len: 24 }); R.dump(a, 200, pit); check(!worked(s, 'cart2') && !worked(s, 'cart25'), 'eine Lore, 24 m: zählt für beides nicht'); s.placed.push({ t: 'lore', big: 1, load: { erde: 2000 } }, { t: 'gleis', len: 2 }); R.dump(a, 300, pit); R.dump(s.placed[2], 2000, pit); check(worked(s, 'cart2') === 2300 && worked(s, 'cart25') === 2300 && worked(s, 'big') === 2000, 'zwei Loren, 26 m, große Lore'); }
// Graben
{ const { s, g } = mk({ materialAt: () => 'sandstein' }); s.tools.push('spitzhacke_plus'); s.tool = 'spitzhacke_plus'; s.toolUp.spitzhacke_plus = 3; g.dispatch({ type: 'dig', x: 0, y: -1, z: 0 }); const kg = s.stats.dugKg; check(kg > 0 && worked(s, 'loose') === kg && worked(s, 'rock') === kg && worked(s, 'up3') === kg && !worked(s, 'etool') && s.stats.toolKg.spitzhacke_plus === kg, 'Sandstein lösen zählt als Fels und fürs Werkzeug'); }
// Pumpe
{ const { s, g } = mk(); g.powerUse = () => ({}); s.haz = { water: 0, air: 1 }; s.placed.push({ t: 'pumpe', x: 0, y: 0, z: 0 }); s.stats.maxDepth = 100; for (let i = 0; i < 600; i++) g.hazardTick(0.1, 0, 0, 0, 0); check(!worked(s, 'pump'), 'Pumpe ohne Wasser zählt nicht'); s.stats.maxDepth = 260; for (let i = 0; i < 600; i++) g.hazardTick(0.1, 0, 0, 0, 0); check(near(worked(s, 'pump'), 1, 0.01), 'ab 250 m zählt sie'); }
{ const { s } = mk(); s.stats.w = { wind: 7.5 }; check(JSON.parse(JSON.stringify(s)).stats.w.wind === 7.5, 'Zähler stehen im Spielstand'); }
done();
