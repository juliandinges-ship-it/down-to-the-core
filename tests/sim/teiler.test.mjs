import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Builder } from '../../src/game/building.js';
import { Game, newState } from '../../src/game/game.js';
import { Logistics, ports, MERGE_REACH, LOGI } from '../../src/game/logistics.js';
// 0.5.109: Zusammenführer (zwei Bänder → eins) und Teiler (ein Band → zwei: 50/50, geradeaus, Seite, Material)
const gen = makeGenerator(5), g = new VoxelGrid(gen);
const s = newState(5); s.money = 50000;
let B;
const game = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: (x, y, z, R, a) => !!g.dig(x, y, z, R, a), undermines: () => null });
B = Object.create(Builder.prototype); Object.assign(B, { grid: g, game, objs: [], col: [], scene: null });
const L = new Logistics(game, () => []); B.logi = L; L.game.pit = null;
const X = 40, Z = 40, y0 = g.heightAt(X, Z), sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
const run = (sec) => { for (let t = 0; t < sec; t += 0.25) L.tick(0.25); };

// ---- Zusammenführer: zwei Bänder von gegenüber, ein Band hinten raus in einen Sammel-Trichter
const Mg = { t: 'zusammen', x: X, y: y0, z: Z, yaw: 0, load: {} };
check(!!ports(Mg).in && ports(Mg).in.r === MERGE_REACH && !!ports(Mg).out, 'Zusammenführer hat runden Mund und einen Ausgang');
const a = { t: 'band', x: X - 1.8, y: y0, z: Z, yaw: Math.PI / 2, len: 2, h: 0, load: { erde: 300 } };
const b = { t: 'band', x: X + 1.8, y: y0, z: Z, yaw: -Math.PI / 2, len: 2, h: 0, load: { kies: 300 } };
const o1 = { t: 'band', x: X, y: y0, z: Z + 0.9 + 1, yaw: 0, len: 2, h: 0, load: {} };
const sink = { t: 'trichter', x: X, y: y0, z: Z + 0.9 + 2 + 0.5, yaw: 0, load: {}, shut: false };
s.placed.push(Mg, a, b, o1, sink);
run(60);
check((sink.load.erde || 0) > 80 && (sink.load.kies || 0) > 80, 'beide Bänder kommen am Ausgang des Zusammenführers an (Erde ' + (sink.load.erde || 0).toFixed(0) + ', Kies ' + (sink.load.kies || 0).toFixed(0) + ' kg)');
s.placed.length = 0;

// ---- Teiler: Eingang hinten, Ausgang geradeaus (+z) und rechts (+x: yaw 0 → R = (+dz, −dx) = +x)
const mk = (mode, sel) => {
  s.placed.length = 0;
  const T = { t: 'teiler', x: X, y: y0, z: Z, yaw: 0, load: { erde: 400, kohle: 400 }, mode, sel };
  const P = ports(T);
  const straight = { t: 'trichter', x: P.out.x, y: y0, z: P.out.z + 0.5, yaw: 0, load: {}, shut: false };
  const side = { t: 'trichter', x: P.R.x + 0.5, y: y0, z: P.R.z, yaw: 0, load: {}, shut: false };
  // the sinks must not drain on: no outlets of their own → gate shut keeps their load
  straight.shut = true; side.shut = true;
  s.placed.push(T, straight, side);
  run(30);
  return { T, straight, side };
};
let r = mk(0);
const sa = sum(r.straight.load), sb = sum(r.side.load);
check(sa > 50 && sb > 50 && Math.abs(sa - sb) / (sa + sb) < 0.1, '50/50: beide Ausgänge bekommen etwa gleich viel (' + sa.toFixed(0) + ' / ' + sb.toFixed(0) + ' kg)');
r = mk(1); check(sum(r.straight.load) > 50 && sum(r.side.load) === 0, 'nur geradeaus: nichts geht zur Seite');
r = mk(2); check(sum(r.side.load) > 50 && sum(r.straight.load) === 0, 'nur zur Seite: nichts geht geradeaus');
r = mk(3, { L: [], R: ['kohle'] });
check((r.side.load.kohle || 0) > 50 && !r.side.load.erde && (r.straight.load.erde || 0) > 50 && !r.straight.load.kohle, 'nach Material: Kohle zur Seite, Erde geradeaus');
// ist ein Ausgang voll oder fehlt er, geht alles auf den anderen
s.placed.length = 0;
const T2 = { t: 'teiler', x: X, y: y0, z: Z, yaw: 0, load: { erde: 300 }, mode: 0 };
const st2 = { t: 'trichter', x: ports(T2).out.x, y: y0, z: ports(T2).out.z + 0.5, yaw: 0, load: {}, shut: true };
s.placed.push(T2, st2); run(40);
check(sum(st2.load) > 250, '50/50 mit nur einem Ausgang: alles geht dorthin (' + sum(st2.load).toFixed(0) + ' kg)');
// Teiler bremst ein Schwerlastband nicht
check(LOGI.junctionRate >= LOGI.heavyRate, 'Durchsatz bremst das Schwerlastband nicht (' + LOGI.junctionRate + ' kg/s)');
done();
