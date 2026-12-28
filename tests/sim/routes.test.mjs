import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Builder } from '../../src/game/building.js';
import { Game, newState } from '../../src/game/game.js';
import { Logistics } from '../../src/game/logistics.js';
import { Rails, buildNet, openEnds } from '../../src/game/rails.js';
import { PLACEABLES } from '../../src/data/catalog.js';
// building routes: click start, click target; missing pieces bought; whole line removable; outside the property
const gen = makeGenerator(4), g = new VoxelGrid(gen);
const s = newState(4); s.money = 5000;
const game = new Game(s, { insideProperty: (x, z) => gen.insideProperty(x, z), canBuild: (x, z) => Math.hypot(x, z) < 140, materialAt: () => 'erde', dig: () => true });
const B = Object.create(Builder.prototype);
Object.assign(B, { grid: g, game, scene: {}, objs: [], col: [], active: true, rot: 0, ghostOk: {}, ghostBad: {} });
B.logi = new Logistics(game, () => []); B.rails = new Rails(game, () => []);
const sel = (id) => { B.selId = id; B.route = null; };

const at = (x, z) => ({ x, y: g.heightAt(x, z), z, n: [0, 1, 0], dist: 3 });
const click = () => { const r = B.routeClick(); if (r && r.many) return game.dispatch({ type: 'placeMany', pieces: r.many }); return r; };
// a track route of ~12 m straight ahead, then 8 m to the right
sel('gleis');
const x0 = 2, z0 = -10;
B.update(at(x0, z0), 0, x0, g.heightAt(x0, z0), z0 - 2);
check(B.valid && B.target.routeStart, 'Gleis: Startpunkt kann gesetzt werden');
check(click() === 'start', 'erster Klick setzt den Start');
B.update(at(x0 + 8, z0 + 10), 0, x0 + 3, g.heightAt(x0, z0), z0 + 3);
console.log('  Plan:', B.routeCount, 'Teile, Kosten', B.routeCost, 'Grund', B.reason || '–');
const money0 = s.money, r = click();
check(r && r.ok && r.n === B.routeCount + 0 || (r && r.ok), 'zweiter Klick baut die Strecke (' + (r && r.n) + ' Teile)');
check(s.money < money0 && r.bought, 'fehlende Teile automatisch gekauft (' + (money0 - s.money) + ' €)');
const net = buildNet(s.placed);
check(openEnds(net).length === 2, 'Strecke ist durchgehend verbunden');
// remove the whole line
const iTrack = s.placed.findIndex((p) => p.t === 'gleis');
const line = B.lineOf(iTrack);
check(line.length === s.placed.filter((p) => p.t === 'gleis' || p.t === 'gleis_kurve').length, 'Shift+X erfasst die ganze Strecke');
const m1 = s.money; for (const i of line.sort((a, b) => b - a)) game.dispatch({ type: 'unplace', index: i });
check(!s.placed.some((p) => p.t === 'gleis' || p.t === 'gleis_kurve') && s.money > m1 + 125 && !(s.items.gleis > 0), 'abgebaute Teile sind verkauft, nichts im Lager');
// belts: from a hopper's output to a sieve's input 8 m away
const hx = -5, hz = 5;
s.placed.push({ t: 'trichter', x: hx, y: g.heightAt(hx, hz), z: hz, yaw: 0, load: {} });
s.placed.push({ t: 'sieb', x: hx, y: g.heightAt(hx, hz + 9.7), z: hz + 9.7, yaw: 0, load: {} });
sel('band');
B.update(at(hx, hz + 1), 0, hx, g.heightAt(hx, hz), hz - 1);
check(B.target.routeStart && B.target.routeStart.fixed, 'Band rastet am Trichter-Ausgang ein');
click();
B.update(at(hx + 0.4, hz + 8.6), 0, hx, g.heightAt(hx, hz), hz + 4);
const rb = click();
check(rb && rb.ok, 'Bandstrecke gebaut (' + (rb && rb.n) + ' Bänder)');
const nodes = B.logi.nodes(), hop = s.placed.find((p) => p.t === 'trichter');
let cur = hop, steps = 0; while (cur && cur.t !== 'sieb' && steps < 10) { const tg = B.logi.targetOf(cur, nodes); cur = tg && tg.node; steps++; }
check(cur && cur.t === 'sieb', 'Trichter ist über die Bänder mit dem Sieb verbunden');
// aiming at a belt: the ground point behind its end still selects it (it used to need the exact middle)
const belt = s.placed.find((p) => p.t === 'band');
const tip = { x: belt.x + Math.sin(belt.yaw) * 0.9 + Math.cos(belt.yaw) * 0.6, z: belt.z + Math.cos(belt.yaw) * 0.9 - Math.sin(belt.yaw) * 0.6 };
B.update(at(tip.x, tip.z), 0, belt.x, belt.y, belt.z - 3);
check(s.placed[B.hoverIndex] && s.placed[B.hoverIndex].t === 'band', 'Band wird auch am Ende/seitlich anvisiert');
const hovered = B.hoverIndex;
// outside build mode: X works on things in reach, not on things far away
B.active = false;
const b2 = s.placed.find((p) => p.t === 'band');
B.hoverOnly(at(b2.x, b2.z), b2.x, b2.y, b2.z - 2);
check(s.placed[B.hoverIndex] === b2, 'außerhalb des Baumodus: Band in Reichweite anvisiert');
B.hoverOnly(at(b2.x, b2.z), b2.x + 20, b2.y, b2.z);
check(B.hoverIndex === -1, 'außerhalb des Baumodus: zu weit weg → nichts markiert');
B.active = true;
const nB = s.placed.filter((p) => p.t === 'band').length, st0 = s.money, bl = s.placed[hovered].len || 2;
game.dispatch({ type: 'unplace', index: hovered });
check(s.placed.filter((p) => p.t === 'band').length === nB - 1 && Math.abs((s.money - st0) / 40 - bl) < 0.11, 'Band lässt sich mit X abbauen, voller Preis zurück (' + bl.toFixed(1) + ' m)');
// regression: switching from a route piece to anything else in build mode must not crash
// (the work-light list used the same property name as the route preview – froze the game, 0.5.68)
B.workLights = [{ intensity: 0 }, { intensity: 0 }]; B.pool = [{ intensity: 0 }, { intensity: 0 }];
s.items.leiter = 1; sel('band');
B.update(at(2, 2), 0, 2, g.heightAt(2, 2), 0);
let crashed = null;
try { sel('leiter'); B.update(at(2, 2), 0, 2, g.heightAt(2, 2), 0); B.update(null, 0, 2, g.heightAt(2, 2), 0); B.toggle(false); B.toggle(true); } catch (e) { crashed = e.message; }
check(!crashed, 'Wechsel Band → Leiter im Baumodus ohne Absturz' + (crashed ? ' (' + crashed + ')' : ''));
// outside the property, but inside the 140 m building area
sel('gleis'); B.route = null;
const ox = 60, oz = 40;
check(!gen.insideProperty(ox, oz), 'Testpunkt liegt außerhalb des Grundstücks');
B.update(at(ox, oz), 0, ox, g.heightAt(ox, oz), oz - 2);
check(B.valid, 'Gleise auch außerhalb des Grundstücks erlaubt');
B.update(at(170, 10), 0, 170, g.heightAt(170, 10), 8);
check(!B.valid && B.reason === 'buildArea', 'jenseits von 140 m abgelehnt');
done();
