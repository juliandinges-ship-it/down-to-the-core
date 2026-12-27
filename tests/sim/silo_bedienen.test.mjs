// Silo bedienen (0.5.142): Schieber, Leiter hinauf und hinunter, Stehen auf dem Rost; Hüpfen auf dem Bagger
import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { siloLadder, siloFloors } from '../../src/game/building.js';
import { Logistics } from '../../src/game/logistics.js';
import { Controller } from '../../src/player/controller.js';
import { findClimb } from '../../src/game/ladderclimb.js';
import { TOWER } from '../../src/render/maschinen2.js';
import { boardDeck, deckPlan } from '../../src/render/sraddeck.js';
globalThis.document ||= { createElement: () => ({ getContext: () => BABYLON.any }) };
const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0), s = newState(1), ev = [], game = new Game(s, { insideProperty: () => true, materialAt: () => 'erde' }); game.powerUse = () => ({}); const em = game.emit.bind(game); game.emit = (e) => { ev.push(e); em(e); };
const grid = { sample: (x, y) => (y < 0 ? 1 : -1) }, p = { t: 'lager', top: 1, x: 5, y: 0, z: 5, yaw: 0.4, load: { erde: 1000 } }, band = { t: 'band', x: 5, y: 0, z: 5.5, yaw: 0.4, len: 6, h: 0, load: {} }; s.placed.push(p, band); const L = new Logistics(game, () => []);
L.tick(0.25); check(sum(band.load) > 3, 'offen: schüttet auf das Band darunter'); const r = game.dispatch({ type: 'hopperGate', index: 0 }); band.load = {}; const k = sum(p.load); for (let i = 0; i < 40; i++) L.tick(0.25); check(r.ok && r.shut && sum(p.load) === k && sum(band.load) === 0, 'Schieber zu: behält alles'); p.load = { erde: 5000 }; L.tick(0.25); L.tick(0.25); check(ev.filter((e) => e.type === 'hopperFull' && e.t === 'lager').length === 1, 'voll bei geschlossenem Schieber: eine Meldung'); check(!game.dispatch({ type: 'hopperGate', index: 0 }).shut, 'Schieber wieder auf'); L.tick(0.25); check(sum(band.load) > 3, 'schüttet wieder aus'); check(!game.dispatch({ type: 'hopperGate', index: 1 }).ok, 'andere Bauteile haben keinen Schieber');
s.placed.pop(); const C = new Controller(grid, []), q = siloLadder(p), env = { ground: () => 0, free: () => true };
// hinauf mit E, oben auf dem Rost stehen und gehen, mit E wieder hinunter
const up = findClimb([p], [q.x - q.fx * 0.4, 0, q.z - q.fz * 0.4], env); check(up && up.up, 'unten an der Leiter: E klettert hinauf');
C.setPos(...up.path.end); for (let i = 0; i < 60; i++) { C.floors = siloFloors(s.placed, C.x, C.y, C.z); C.update(0.02, { mx: q.fx * 0.3, mz: q.fz * 0.3 }, 1.6); } check(C.grounded && Math.abs(C.y - TOWER.rim) < 0.05, `oben trägt der Rost (Höhe ${C.y.toFixed(2)} m)`);
const down = findClimb([p], [C.x, C.y, C.z], env); check(down && !down.up && down.path.end[1] < 0.05, 'oben: E klettert wieder hinunter'); check(!siloFloors(s.placed, p.x, 1, p.z).length, 'unter dem Silo: keine Decke');
C.setPos(p.x - Math.sin(p.yaw) * 3, 0, p.z - Math.cos(p.yaw) * 3); C.floors = []; C.grounded = true; C.crouch = true; for (let i = 0; i < 400; i++) C.update(0.02, { mx: Math.sin(p.yaw + 0.1), mz: Math.cos(p.yaw + 0.1) }, 1.6); check(C.y < 0.05, 'am Boden: unten bleibt man unten');
// Bagger: hüpfen
const m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 3, 0, 1], D = boardDeck('srad_a', () => ({ sup: m, boom: m }), null), P = deckPlan('srad_a'); for (let i = 0; i < 200; i++) D.step(0.02, 0, 0, 1.6); const y0 = D.step(0.02, 0, 0, 1.6).y; let hi = 0, last, n = 0; for (let i = 0; i < 60; i++) { last = D.step(0.02, 0, 1, 1.6, i < 5); if (last.jumped) n++; hi = Math.max(hi, last.y - y0); } check(hi > 0.4 && hi < 0.7 && n === 1 && last.y === y0, `auf dem Bagger springen: ${hi.toFixed(2)} m hoch, landet wieder auf dem Steg`); check(D.pos.x === P.ladder.in && D.pos.z > P.ladder.z + 0.5, 'im Sprung weiterlaufen, das Geländer hält'); done();
