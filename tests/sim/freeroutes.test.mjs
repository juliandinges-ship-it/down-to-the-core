import { check, done, bareState as newState } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Builder } from '../../src/game/building.js';
import { Game, normalizeState } from '../../src/game/game.js';
import { Logistics, ports } from '../../src/game/logistics.js';
import { Rails, buildNet, openEnds, pieceLen, pointAt } from '../../src/game/rails.js';
// free routes (0.5.82): any length, price per metre, every click builds on, curves by themselves, docking onto belts
const gen = makeGenerator(4), g = new VoxelGrid(gen);
const s = newState(4); s.money = 20000;
const game = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true });
const B = Object.create(Builder.prototype);
Object.assign(B, { grid: g, game, scene: {}, objs: [], col: [], active: true, rot: 0, ghostOk: {}, ghostBad: {} });
const logi = new Logistics(game, () => []); B.logi = logi; const rails = new Rails(game, () => []); B.rails = rails;
const sel = (id) => { B.selId = id; B.route = null; };
const at = (x, z) => ({ x, y: g.heightAt(x, z), z, n: [0, 1, 0], dist: 3 });
const aimAt = (x, z, px, pz) => B.update(at(x, z), 0, px, g.heightAt(px, pz), pz);
const click = () => { const r = B.routeClick(); if (r && r.many) { const res = game.dispatch({ type: 'placeMany', pieces: r.many }); if (res.ok) B.routeContinue(r); return res; } return r; };
const belts = () => s.placed.filter((p) => p.t === 'band');

// ---- belt: 7.3 m in one piece, paid by the metre
const x0 = 20, z0 = 20;
sel('band'); aimAt(x0, z0, x0, z0 - 1); click();
aimAt(x0, z0 + 7.3, x0, z0 + 3);
check(B.valid && Math.abs(B.routeLen - 7.3) < 0.15, 'Band: Länge frei (' + B.routeLen + ' m)');
check(Math.abs(B.routeCost - B.routeLen * 40) < 1, 'Preis nach Metern: ' + B.routeCost + ' € (40 €/m)');
const m0 = s.money; click();
check(belts().length >= 1 && Math.abs(m0 - s.money - B.routeLen * 40) < 6, 'gebaut und bezahlt (' + belts().length + ' Stück, ' + (m0 - s.money) + ' €)');
// route goes on from the end: next click builds the next leg with a bend
check(B.route && B.route.S, 'Strecke bleibt aktiv, nächster Klick geht am Ende weiter');
aimAt(x0 + 6, z0 + 11, x0, z0 + 7); click();
const nodes = logi.nodes();
let chain = 0, cur = belts()[0]; while (cur && chain < 20) { const tg = logi.targetOf(cur, nodes); cur = tg && tg.node; chain++; }
check(chain === belts().length, 'Knick: Bänder übergeben aneinander (' + belts().length + ' Stück verbunden)');
const bs = belts();
check(B.beltJoints(bs[1]).hubIn && !B.beltJoints(bs[0]).hubIn && !B.beltJoints(bs[0]).hubOut, 'Knick: genau eine Gelenktrommel über der Fuge (am später gebauten Band)');
B.cancelRoute();
// ---- docking: start right next to the free end of the existing line
const last = belts().find((p) => !logi.targetOf(p, logi.nodes()));
const o = ports(last).out;
sel('band'); aimAt(o.x + 1.2, o.z + 0.8, o.x, o.z - 2);
check(B.target.routeStart && B.target.routeStart.fixed && B.routeDock === 'band', 'Start rastet am freien Bandende ein (1,4 m daneben gezielt)');
click(); aimAt(o.x + 8, o.z + 2, o.x, o.z);
click();
check(logi.targetOf(last, logi.nodes()) && logi.targetOf(last, logi.nodes()).node.t === 'band', 'neues Band hängt am alten');
B.cancelRoute();
// ending at the start of a belt line docks and finishes the route
const first = belts()[0], fin = ports(first).in;
sel('band'); aimAt(fin.x - 6, fin.z - 4, fin.x - 6, fin.z - 5); click();
aimAt(fin.x + 0.9, fin.z - 0.7, fin.x - 3, fin.z - 3);
check(B.valid && B.routeDock === 'band', 'Ziel rastet am Bandanfang ein (dockt an)');
const rr = B.routeClick(); game.dispatch({ type: 'placeMany', pieces: rr.many }); B.routeContinue(rr);
check(!B.route, 'nach dem Andocken ist die Strecke fertig');
const feeder = belts()[belts().length - 1];
check(logi.targetOf(feeder, logi.nodes()) && logi.targetOf(feeder, logi.nodes()).node === first, 'zuführendes Band übergibt an den Bandanfang');
check(B.beltJoints(feeder).hubOut, 'angedocktes Band bekommt die Gelenktrommel an seinem Ende');

// ---- Annahme (drop pit at the buyer): belts dock onto it from any side and deliver there
const sx = 40, sz = 40, sy = g.heightAt(sx, sz);
game.pit = { t: 'abwurf', x: sx, y: sy, z: sz, yaw: 0, load: {}, fixed: true };
const stn = game.pit;
sel('band'); aimAt(sx + 3, sz - 9, sx + 3, sz - 10); click();
aimAt(sx + 1.2, sz - 1.3, sx + 2, sz - 6);
check(B.valid && B.routeDock === 'abwurf', 'Bandziel rastet an der Annahme ein');
const rs = B.routeClick(); game.dispatch({ type: 'placeMany', pieces: rs.many }); B.routeContinue(rs);
const toSt = belts()[belts().length - 1], toOut = ports(toSt).out;
check(Math.abs(Math.hypot(toOut.x - sx, toOut.z - sz) - 0.8) < 0.05, 'Band endet über dem Gitterrost (0,8 m vor der Mitte)');
check(logi.targetOf(toSt, logi.nodes()) && logi.targetOf(toSt, logi.nodes()).node === stn, 'Band liefert in die Annahme');
// shovel straight onto a belt (no hopper)
s.carry = { erde: 18 };
const bi = B.nearBelt(toSt.x + 0.9 * Math.cos(toSt.yaw), toSt.y, toSt.z - 0.9 * Math.sin(toSt.yaw));
check(bi === s.placed.indexOf(toSt), 'neben dem Band stehen: Band wird erkannt (auch neben der Bandmitte)');
const rd = game.dispatch({ type: 'dumpInto', index: bi });
check(rd.ok && rd.kg === 18 && (toSt.load.erde || 0) >= 17.9, 'aufs Band geschippt: 18 kg');
const m1 = s.money; for (let i = 0; i < 100; i++) logi.tick(0.1);
check(!toSt.load.erde && Math.abs(s.money - m1 - 18 * game.sellPrice('erde')) < 0.02, 'Band bringt es zur Annahme, dort zum vollen Preis verkauft (+' + (s.money - m1).toFixed(2) + ' €)');
// digging next to a belt: the dirt lands on the belt
const dpx = toSt.x + 1.5 * Math.cos(toSt.yaw), dpz = toSt.z - 1.5 * Math.sin(toSt.yaw);
const dt0 = game.digTarget(dpx, toSt.y, dpz);
check(dt0.belt === toSt, 'neben dem Band graben: Ziel ist das Band');
check(game.digTarget(dpx + 3 * Math.cos(toSt.yaw), toSt.y, dpz - 3 * Math.sin(toSt.yaw)).belt === undefined, '4,5 m daneben: nicht mehr');
B.cancelRoute();
// ---- tracks: free start, then a bend → a curve appears by itself, all connected
sel('gleis');
const tx = -40, tz = -30;
aimAt(tx, tz, tx, tz - 2); click();
aimAt(tx, tz + 12, tx, tz + 5); click();
aimAt(tx + 10, tz + 20, tx, tz + 12);
console.log('  Gleis-Bogen:', B.routeCount, 'Teile,', B.routeLen, 'm,', B.reason || 'ok');
click();
const tr = s.placed.filter((p) => p.t === 'gleis' || p.t === 'gleis_kurve');
check(tr.some((p) => p.t === 'gleis_kurve' && p.r === 3), 'Kurve (r = 3 m) entsteht von selbst');
const net = buildNet(s.placed);
check(openEnds(net).length === 2, 'Gleis durchgehend verbunden (' + tr.length + ' Teile)');
const endP = tr[tr.length - 1], E = pointAt(endP, pieceLen(endP));
check(Math.hypot(E.x - (tx + 10), E.z - (tz + 20)) < 0.3, 'Gleis endet genau am Klickpunkt');
const stock = s.items.gleis || 0, nT = tr.length;
// a cart rolls through the curve from one end to the other
B.cancelRoute();
s.placed.push({ t: 'lore', x: tx, y: g.heightAt(tx, tz + 1.5), z: tz + 1.5, yaw: 0, id: 7, cp: [], load: {} });
rails.sync(); const cart = s.placed.find((p) => p.t === 'lore');
let moved = 0; for (let i = 0; i < 400; i++) { const r = rails.moveConsist(cart, 0.1); moved += r.moved; if (r.blocked) break; }
check(moved > 20 && Math.hypot(cart.x - E.x, cart.z - E.z) < 1.5, 'Lore fährt durch die Kurve bis ans Ende (' + moved.toFixed(1) + ' m)');
// removing the line gives all metres back
const iT = s.placed.findIndex((p) => p.t === 'gleis');
const line = B.lineOf(iT), metres = line.reduce((a, i) => a + (s.placed[i].t === 'gleis' ? (s.placed[i].len || 2) : s.placed[i].r * Math.abs(s.placed[i].a)), 0);
const mBack = s.money; for (const i of line.sort((a, b) => b - a)) game.dispatch({ type: 'unplace', index: i });
check(Math.abs((s.money - mBack) / 25 - metres) < 0.1 * nT + 0.05, 'Shift+X: ' + metres.toFixed(1) + ' m voll ausgezahlt');

// ---- shop: 10 m packs
s.money = 1000; const b0 = s.items.band || 0;
game.isOpen = () => true;
game.dispatch({ type: 'buyItem', id: 'band' });
check(Math.abs(s.items.band - b0 - 10) < 0.01 && s.money === 600, 'Laden: 10 m Band für 400 €');

// ---- old save: pieces become metres, old pieces keep working
const old = newState(5); delete old.metres; old.items.band = 3; old.items.gleis = 4; old.items.gleis_kurve = 1;
old.placed.push({ t: 'gleis', x: 0, y: 0, z: 0, yaw: 0, h: 0 }, { t: 'gleis_kurve', x: 0, y: 0, z: 2, yaw: 0, h: 0 });
const mOld = old.money; normalizeState(old); const mNew = old.money;
check(Math.abs(mNew - mOld - 6 * 40 - (8 + Math.PI) * 25) < 3 && !old.items.gleis_kurve, 'alter Spielstand: 3 Bänder → 6 m, 4 Gleise + 1 Kurve → 11,1 m, ausgezahlt ' + (mNew - mOld) + ' €');
check(openEnds(buildNet(old.placed)).length === 2, 'alte 2-m-Gleise und 90°-Kurven bleiben verbunden');
normalizeState(old);
check(old.money === mNew, 'Umrechnung passiert nur einmal');
done();
