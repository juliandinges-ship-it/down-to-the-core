import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Builder, BELT_MAX_DEG } from '../../src/game/building.js';
import { Game, newState } from '../../src/game/game.js';
import { Logistics, ports } from '../../src/game/logistics.js';
import { Rails } from '../../src/game/rails.js';
// inclined belts: hopper at the bottom of a pit, belt up the ramp, station on top – material arrives up there
const gen = makeGenerator(4), g = new VoxelGrid(gen);
const groundAt = (x, z) => { const h = g.raycast(x, g.heightAt(x, z) + 3, z, 0, -1, 0, 30); return h ? h.y : g.heightAt(x, z); };
const s = newState(4); s.money = 5000;
const game = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true });
const B = Object.create(Builder.prototype);
Object.assign(B, { grid: g, game, scene: {}, objs: [], col: [], active: true, rot: 0, ghostOk: {}, ghostBad: {} });
const logi = new Logistics(game, () => []); B.logi = logi; B.rails = new Rails(game, () => []);
const sel = (id) => { B.selId = id; B.route = null; };
const click = () => { const r = B.routeClick(); if (r && r.many) return game.dispatch({ type: 'placeMany', pieces: r.many }); return r; };
// pit 4 m deep: flat floor 3 m long, then a ramp of ~25° up to the rim (along +z)
const x0 = 10, z0 = -20, top = g.heightAt(x0, z0), depth = 4, ramp = depth / Math.tan(25 * Math.PI / 180);
for (let z = z0 - 3; z <= z0 + ramp; z += 0.3) {
  const floor = z <= z0 ? top - depth : top - depth + (z - z0) * Math.tan(25 * Math.PI / 180);
  for (let y = top + 1; y > floor + 0.2; y -= 0.3) for (let x = x0 - 1.5; x <= x0 + 1.5; x += 0.6) g.dig(x, y, z, 0.6, 3);
}
const fy = groundAt(x0, z0 - 1.5);
check(top - fy > 3, 'Grube ist ' + (top - fy).toFixed(1) + ' m tief');
s.placed.push({ t: 'trichter', x: x0, y: fy, z: z0 - 2.5, yaw: 0, load: { erde: 300 } });
const endZ = z0 + ramp + 2, ty = groundAt(x0, endZ);
s.placed.push({ t: 'station', x: x0, y: ty, z: endZ + 1.2, yaw: 0, load: {} });
sel('band');
const at = (x, z) => ({ x, y: groundAt(x, z), z, n: [0, 1, 0], dist: 3 });
B.update(at(x0, z0 - 1.6), 0, x0, fy, z0 - 1);
check(B.target.routeStart && B.target.routeStart.fixed, 'Start rastet am Trichter unten in der Grube ein');
click();
B.update(at(x0, endZ + 1), 0, x0, fy, z0 + 2);
console.log('  Plan:', B.routeCount, 'Bänder, Steigung', Math.round(B.routeSlope) + '°, Grund:', B.reason || '–');
check(B.valid, 'schräge Bandstrecke aus der Grube ist erlaubt' + (B.valid ? '' : ' (' + B.reason + ')'));
check(B.routeSlope > 10 && B.routeSlope <= BELT_MAX_DEG, 'Band steigt (' + Math.round(B.routeSlope) + '°)');
const r = click();
check(r && r.ok, 'Strecke gebaut (' + (r && r.n) + ' Bänder)');
const belts = s.placed.filter((p) => p.t === 'band');
check(belts.filter((p) => p.h > 0.3).length >= 3 && belts.every((p) => p.h > -0.05), 'Band folgt der Rampe nach oben (' + belts.map((p) => p.h.toFixed(1)).join(' · ') + ')');
// chained ends meet in height
let gap = 0; for (let i = 1; i < belts.length; i++) gap = Math.max(gap, Math.abs(ports(belts[i - 1]).out.y - ports(belts[i]).in.y));
check(gap < 0.05, 'Bandenden schließen in der Höhe aneinander an');
// run the logistics: earth goes up and is sold at the station
const money0 = s.money;
for (let i = 0; i < 400; i++) logi.tick(0.1);
const st = s.placed.find((p) => p.t === 'station'), hop = s.placed.find((p) => p.t === 'trichter');
const left = Object.values(hop.load).reduce((a, b) => a + b, 0);
console.log('  Trichter noch', Math.round(left), 'kg · Geld +', Math.round(s.money - money0), '€');
check(left < 300, 'Erde fließt den Hang hinauf aus dem Trichter');
check(s.money > money0 || Object.values(st.load).some((v) => v > 0), 'Erde kommt oben an der Station an');
// a wall straight up: too steep
sel('band'); s.items.band = 50;
B.update(at(x0, z0 - 1.6), 0, x0, fy, z0 - 1); click();
B.update({ x: x0 + 2, y: top, z: z0 - 2.5, n: [0, 1, 0], dist: 3 }, 0, x0, fy, z0 - 1);
check(!B.valid && (B.reason === 'beltSteep' || B.reason === 'beltBlocked'), 'senkrecht nach oben: abgelehnt (' + B.reason + ')');
// flat ground still works like before
sel('band');
const fx = -30, fz = 30;
B.update(at(fx, fz), 0, fx, g.heightAt(fx, fz), fz - 1); click();
B.update(at(fx, fz + 8), 0, fx, g.heightAt(fx, fz), fz + 3);
console.log('  ebener Boden: Steigung', Math.round(B.routeSlope) + '°, Grund:', B.reason || '–');
check(B.valid, 'auf normalem Boden geht es weiterhin');
done();
