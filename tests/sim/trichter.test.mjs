import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Builder } from '../../src/game/building.js';
import { Game, newState } from '../../src/game/game.js';
import { Logistics, ports, HOPPER_REACH } from '../../src/game/logistics.js';
// 0.5.99: Trichter als Sammelpunkt – runder Mund nimmt von allen Seiten an (Bänder, Steilband, Becherwerk)
const gen = makeGenerator(5), g = new VoxelGrid(gen);
const s = newState(5); s.money = 50000;
let B;
const game = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: (x, y, z, R, a) => !!g.dig(x, y, z, R, a), undermines: (x, y, z, R, a) => B.undermines(x, y, z, R, a), depthAt: (x, y, z) => g.heightAt(x, z) - y });
B = Object.create(Builder.prototype); Object.assign(B, { grid: g, game, objs: [], col: [], scene: null });
const L = new Logistics(game, () => []); B.logi = L;
const X = 40, Z = 40, y0 = g.heightAt(X, Z), sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);

const H = { t: 'trichter', x: X, y: y0, z: Z, yaw: 0, load: {} };
const P = ports(H);
check(!!P.in && !!P.out && P.in.r === HOPPER_REACH, 'Trichter hat jetzt Mund (Eingang, Radius ' + HOPPER_REACH + ' m) und Ausgang');
s.placed.push(H);
// belt A from the west, belt B from the east, both end over the mouth; outlet belt in front (+z) to the Annahme-like pit
const bandA = { t: 'band', x: X - 1.8, y: y0, z: Z, yaw: Math.PI / 2, len: 2, h: 0, load: { erde: 400 } };   // ends at X-0.8
const bandB = { t: 'band', x: X + 1.8, y: y0, z: Z, yaw: -Math.PI / 2, len: 2, h: 0, load: { kies: 400 } };  // ends at X+0.8
s.placed.push(bandA, bandB);
const out1 = { t: 'band', x: X, y: y0, z: Z + 0.9 + 1, yaw: 0, len: 2, h: 0, load: {} };
const pit = { t: 'trichter', x: X, y: y0, z: Z + 0.9 + 2 + 0.5, yaw: 0, load: {} }; // collects what arrives (another hopper, no outlet)
s.placed.push(out1, pit);
L.game.pit = null;
for (let t = 0; t < 120; t += 0.25) L.tick(0.25);
const carried = { erde: pit.load.erde || 0, kies: pit.load.kies || 0 };
check(carried.erde > 100 && carried.kies > 100, 'zwei Bänder aus entgegengesetzten Richtungen liefern in denselben Trichter (Erde ' + carried.erde.toFixed(0) + ' kg, Kies ' + carried.kies.toFixed(0) + ' kg)');
const rest = sum(bandA.load) + sum(bandB.load) + sum(H.load) + sum(out1.load) + sum(pit.load);
check(Math.abs(rest - 800) < 1, 'nichts geht verloren (' + rest.toFixed(1) + ' von 800 kg)');
// fairness: while the outlet is the bottleneck both feeders get a share
const sa = carried.erde, sb = carried.kies; const share = Math.min(sa, sb) / Math.max(sa, sb);
check(share > 0.5, 'beide Zulieferer kommen gerecht dran (Verhältnis ' + share.toFixed(2) + ')');

// back-up instead of loss: outlet blocked → hopper full, belts keep their load
s.placed.splice(s.placed.indexOf(out1), 1);
bandA.load = { erde: 60 }; bandB.load = { kies: 60 }; H.load = { erde: 380 };
for (let t = 0; t < 20; t += 0.25) L.tick(0.25);
check(sum(H.load) <= 400.01 && sum(bandA.load) + sum(bandB.load) > 90 && Math.abs(sum(H.load) + sum(bandA.load) + sum(bandB.load) - 500) < 0.5, 'Ausgang blockiert: Trichter voll, Bänder stauen sich, nichts verschwindet');

// belt planning: aiming anywhere at the mouth ends the belt over it (0.8 m short, from the side of the start), docks onto the hopper
const S = { x: X - 8, y: y0, z: Z + 6, fixed: false };
const pl = B.planBelt(S, { x: X + 0.4, y: y0, z: Z + 0.2 });
check(pl.dock === 'trichter', 'Band, das auf den Trichter zielt, dockt an');
check(Math.hypot(pl.end.x - X, pl.end.z - Z) > 0.7 && Math.hypot(pl.end.x - X, pl.end.z - Z) < 0.9, 'Band endet 0,8 m vor der Mitte über dem Mund');
// steep belt and bucket elevator also reach it
const ps = B.planSteil({ x: X + 4, y: y0 - 6, z: Z + 4, fixed: false }, { x: X + 0.3, y: y0 + 0.2, z: Z - 0.1 });
check(ps.dock === 'trichter', 'Steilband dockt an den Trichter an');
const bw = { t: 'becherwerk', x: X + 6, y: y0 - 8, z: Z, yaw: Math.PI / 2, len: 8, load: { erde: 100 } }; // out 1.15 m in front, 8 m up: at X+7.15
const H2 = { t: 'trichter', x: X + 7.15, y: y0, z: Z, yaw: 0, load: {} };
check(L.targetOf(bw, [bw, H2]) && L.targetOf(bw, [bw, H2]).node === H2, 'Becherwerk-Kopf liefert in einen Trichter');

// ---- step 2/3: outlet onto the middle of a belt, snapping, moving ----
const gnd = (x, z) => { const r = g.raycast(x, 80, z, 0, -1, 0, 200, 0.03); return r ? r.y : g.heightAt(x, z); };
const X3 = 80, Z3 = 80, yg = gnd(X3, Z3);
const belt = { t: 'band', x: X3, y: yg, z: Z3, yaw: Math.PI / 2, len: 10, h: 0, load: {} };      // runs east–west, centre line z = Z3
const sink = { t: 'trichter', x: X3 + 5 + 0.5, y: yg, z: Z3, yaw: 0, load: {} };                    // belt end over its mouth
s.placed.push(belt, sink);
const hop = { t: 'trichter', x: X3 - 1.5, y: yg, z: Z3 - 1.15, yaw: 0, load: { erde: 200 } };       // beside the belt, outlet (0.9 m ahead, +z) on the centre line
s.placed.push(hop);
const tg = L.targetOf(hop, L.nodes());
check(tg && tg.node === belt && tg.mid, 'Trichter neben dem Band: Ausgang liegt auf der Bandmitte → Ziel ist das Band (mitten, nicht am Anfang)');
let moved = 0; for (let t = 0; t < 60; t += 0.25) L.tick(0.25);
check(sum(hop.load) < 1 && sum(sink.load) > 150, 'Material wandert vom Trichter mitten aufs Band und zum Ende (' + sum(sink.load).toFixed(0) + ' kg am Ende)');
// a belt that feeds the hopper is not fed back by it
const hop2 = { t: 'trichter', x: X3 + 40, y: yg, z: Z3 + 40, yaw: 0, load: {} };
const feed = { t: 'band', x: X3 + 40, y: yg, z: Z3 + 40 + 0.8 + 1, yaw: Math.PI, len: 2, h: 0, load: {} }; // ends 0.8 m from the hopper centre, on its outlet side
s.placed.push(hop2, feed);
const t2 = L.targetOf(hop2, L.nodes());
check(!t2 || t2.node !== feed, 'ein Band, das in den Trichter liefert, wird nicht zurückgespeist');

// snapping (aim near the belt start / a free end / the middle)
const aimAt = (x, z) => ({ x, y: gnd(x, z), z, n: [0, 1, 0] });
const sn1 = B.hopperSnap(aimAt(X3 + 1, Z3 - 2), 0, hop);
check(sn1 && sn1.dock === 'band' && Math.abs(sn1.z - (Z3 - 1.15)) < 0.05 && Math.abs(sn1.x - (X3 + 1)) < 0.05, 'Magnet: neben dem Band rastet der Trichter mit dem Ausgang auf die Bandmitte ein');
check(sn1 && Math.abs(Math.sin(sn1.yaw) * 0 + Math.cos(sn1.yaw) - 1) < 0.01, 'und dreht sich dabei zum Band (Ausgang zeigt auf die Mittellinie)');
// raised belt: stand grows
const yh = gnd(X3 + 20, Z3 - 1.15) + 3;
const hi = { t: 'band', x: X3 + 20, y: yh, z: Z3, yaw: Math.PI / 2, len: 10, h: 0, load: {}, lg: 3 };
s.placed.push(hi);
const sn2 = B.hopperSnap(aimAt(X3 + 20, Z3 - 2), 0, hop);
check(sn2 && Math.abs(sn2.y - yh) < 0.05 && sn2.lg > 2.5 && sn2.lg < 3.5, 'Band in 3 m Höhe: Trichter bekommt ein Gestell von ca. 3 m (' + (sn2 ? sn2.lg : '–') + ')');
check(B.hopperSnap(aimAt(X3 + 90, Z3 + 90), 0, hop) === null, 'weit weg von allem: kein Magnet');
// the raised hopper is supported by its stand, the stand follows the dug ground
const raised = { t: 'trichter', x: sn2.x, y: sn2.y, z: sn2.z, yaw: sn2.yaw, lg: sn2.lg, load: {} };
check(B.supported(raised), 'Trichter mit Gestell steht sicher (Boden unter dem Gestell)');
raised.lg = 1; check(!B.supported(raised), 'endet das Gestell in der Luft (Boden weggegraben), gilt er als nicht gestützt – Graben darunter wird verweigert');

// moving: command keeps the load, sets position/heading/stand
const before = JSON.stringify(hop.load);
const mv = game.dispatch({ type: 'moveObj', index: s.placed.indexOf(hop), x: X3 + 2, y: yg, z: Z3 + 6, yaw: 1.5, lg: 0 });
check(mv.ok && hop.x === X3 + 2 && hop.yaw === 1.5 && JSON.stringify(hop.load) === before && hop.lg === undefined, 'Verschieben: neue Lage, Inhalt bleibt');
check(!game.dispatch({ type: 'moveObj', index: s.placed.indexOf(belt), x: 0, y: 0, z: 0, yaw: 0 }).ok, 'nur Trichter lassen sich verschieben');
s.items.trichter = 2; const pl2 = game.dispatch({ type: 'place', item: 'trichter', x: X3 + 3, y: yg + 3, z: Z3 + 30, yaw: 0, lg: 3 });
check(pl2.ok && pl2.p.lg === 3, 'Aufstellen mit Gestellhöhe wird gespeichert');
done();
