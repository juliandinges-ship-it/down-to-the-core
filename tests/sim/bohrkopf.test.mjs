// 0.5.253: Balancing Variante C – Bohrmaschine in Stufen, Kohle im Katalog, Strom günstiger, neue Ziele nach 150 m
import { check, done } from './_helpers.mjs';
import { Game, newState, normalizeState } from '../../src/game/game.js';
import { GOALS, GEAR, PLACEABLES, boreDepth, nextHead, COAL_SACK, isUpgradeGear } from '../../src/data/catalog.js';
const world = { insideProperty: () => true, materialAt: () => 'lehm', dig: () => true, depthAt: () => 1 };
const P = (id) => PLACEABLES.find((x) => x.id === id).price, H = (id) => GEAR.find((g) => g.id === id);
check(P('tbm') === 600000 && P('windrad') === 8000 && P('solar') === 3000, 'Preise: Bohrmaschine 600.000, Windrad 8.000, Solarmodul 3.000 €');
check(H('tbm2').price === 1500000 && H('tbm3').price === 5000000 && H('tbm4').price === 12000000 && ['tbm2', 'tbm3', 'tbm4'].every((id) => isUpgradeGear(H(id))), 'drei Bohrköpfe im Katalog unter Upgrades');
check(boreDepth([]) === 450 && boreDepth(['tbm2']) === 1000 && boreDepth(['tbm2', 'tbm3']) === 2000 && boreDepth(['tbm2', 'tbm3', 'tbm4']) > 3000, 'Tiefe je Bohrkopf');
check(nextHead([]).id === 'tbm2' && nextHead(['tbm2', 'tbm3', 'tbm4']) === null, 'nächster Bohrkopf');

const s = newState(1), g = new Game(s, world), ev = []; g.on((e) => { if (e.type === 'tbm') ev.push(e); });
g.powerUse = () => ({}); s.items.tbm = 1; s.bore.stage = 8; for (let i = 0; i < 2; i++) s.placed.push({ t: 'pumpe', x: 30, y: 0, z: 30, pw: true }, { t: 'luefter', x: 30, y: 0, z: 30, pw: true }); const r = g.dispatch({ type: 'place', item: 'tbm', x: 0, y: 0, z: 0, yaw: 0 }); check(r.ok, 'aufgestellt');
const tb = s.placed.find((p) => p.t === 'tbm'), i = () => s.placed.indexOf(tb), run = (n) => { for (let t = 0; t < n && tb.on; t += 1) { tb.load = {}; g.tbmTick(1); if (tb.state === 'worn') g.dispatch({ type: 'boreFix', index: i(), gift: true }); } }, depth = () => tb.oy - tb.y;
check(g.dispatch({ type: 'tbmSoles', index: i(), d: 550 }).reason === 'needHead', '550-m-Sohle geht mit dem ersten Bohrkopf nicht');
check(g.dispatch({ type: 'tbmSoles', index: i(), d: 350 }).ok, '350-m-Sohle geht'); g.dispatch({ type: 'tbmSoles', index: i(), d: 350 });
g.shaftOf(tb).soles.push(200, 350, 550, 850, 1200, 1700, 2300); // (extensions, pumps, fans and levels are there: only the head counts here)
g.dispatch({ type: 'tbmToggle', index: i() }); run(9000);
check(!tb.on && tb.state === 'head' && Math.abs(depth() - 450) < 1, 'hält bei 450 m (' + depth().toFixed(1) + ' m)');
check(ev.some((e) => e.head) && g.dispatch({ type: 'tbmToggle', index: i() }).reason === 'needHead', 'meldet den Bohrkopf und startet nicht wieder');
s.money = 1e8; check(g.dispatch({ type: 'buyGear', id: 'tbm3' }).reason === 'requires', 'Bohrköpfe nur der Reihe nach');
check(g.dispatch({ type: 'buyGear', id: 'tbm2' }).ok && tb.state === 'off', 'Bohrkopf gekauft: wartende Maschine ist wieder startbereit');
g.dispatch({ type: 'tbmToggle', index: i() }); run(9000); check(tb.state === 'head' && Math.abs(depth() - 1000) < 1, 'hält bei 1.000 m');
check(GOALS.find((q) => q.id === 'depth1000').check(s) && GOALS.find((q) => q.id === 'depth450').check(s), 'Tiefenziele sind mit dem Bohrkopf erreichbar');
s.gear.push('tbm3'); tb.state = 'off'; g.dispatch({ type: 'tbmToggle', index: i() }); run(12000); check(Math.abs(depth() - 2000) < 1 && GOALS.find((q) => q.id === 'depth2000').check(s), 'hält bei 2.000 m, Ziel zählt');

// alte Spielstände
const old = (f) => { const o = newState(3); delete o.heads; delete o.coalKg; o.goalVer = 3; f(o); normalizeState(o); return o; };
check(boreDepth(old((o) => { o.placed.push({ t: 'tbm', x: 0, y: -900, oy: 0, z: 0, soles: [], load: {} }); }).gear) > 3000, 'alte Bohrmaschine behält die volle Tiefe');
check(boreDepth(old((o) => { o.items.tbm = 1; }).gear) > 3000 && boreDepth(old((o) => { o.shafts = [{ soles: [] }]; }).gear) > 3000, 'auch im Lager oder mit fertigem Schacht');
const n = old(() => {}); check(boreDepth(n.gear) === 450, 'ohne Bohrmaschine: erster Bohrkopf');
n.items.tbm = 1; normalizeState(n); check(boreDepth(n.gear) === 450, 'nach dem Laden kein geschenkter Bohrkopf');
const o3 = old((o) => { o.goal = 20; o.stats.maxDepth = 155; o.money = 77; }); check(GOALS[o3.goal].id === 'srad' && o3.money === 77 && o3.goalVer === 10, 'Spielstand aus 0.5.252 macht beim selben Ziel weiter (' + GOALS[o3.goal].id + ')');

// Kohle
const c = newState(1), gc = new Game(c, world); c.money = 1000; c.placed.push({ t: 'generator', x: 0, y: 0, z: 0, fuel: 0 }); const G = c.placed[0];
check(gc.dispatch({ type: 'refuel', index: 0 }).reason === 'noCoal', 'ohne Kohle und ohne Kauf: Hinweis');
check(gc.dispatch({ type: 'refuel', index: 0, buy: true }).ok && G.fuel === 25 && c.money === 800, 'am Generator gekauft: 25 kg für 200 €');
check(gc.dispatch({ type: 'buyCoal' }).ok && c.coalKg === 25 && c.money === 600, 'im Katalog gekauft: liegt im Lager');
G.fuel = 40; check(gc.dispatch({ type: 'refuel', index: 0, buy: true }).ok && G.fuel === 50 && c.coalKg === 15 && c.money === 600, 'Lager zuerst, Rest bleibt liegen');
check(gc.dispatch({ type: 'refuel', index: 0, buy: true }).reason === 'tankFull' && c.money === 600, 'voller Tank kauft nichts');
G.fuel = 0; c.coalKg = 0; c.carry = { kohle: 3 }; gc.dispatch({ type: 'refuel', index: 0, buy: true }); check(G.fuel === 3 && c.money === 600, 'eigene Kohle geht vor');
G.fuel = 0; c.money = 10; check(gc.dispatch({ type: 'refuel', index: 0, buy: true }).reason === 'money' && G.fuel === 0, 'zu wenig Geld');
c.skills.handel = 8; c.meta.perks.kontakte = 10; let worst = 9; for (let d = 1; d < 60; d++) { c.day = d; worst = Math.min(worst, gc.coalPrice() / (COAL_SACK.kg * gc.sellPrice('kohle'))); } check(worst > 1.08, 'Weiterverkauf lohnt sich nie, auch mit allen Boni (Kauf mindestens ' + worst.toFixed(2) + '-mal so teuer)');
done();
