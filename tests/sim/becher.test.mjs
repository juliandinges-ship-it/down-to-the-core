import { check, done, bareState as newState } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Builder } from '../../src/game/building.js';
import { Game } from '../../src/game/game.js';
import { Logistics, ports, LOGI } from '../../src/game/logistics.js';
import { PLACEABLES } from '../../src/data/catalog.js';
// 0.5.96: Becherwerk – senkrechter Dauerförderer (Fuß unten, Kopf an der Oberfläche, Strom, gibt oben aufs Band ab)
const gen = makeGenerator(7), g = new VoxelGrid(gen);
const s = newState(7); s.money = 5000;
let B;
const game = new Game(s, {
  insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde',
  dig: (x, y, z, R, a) => !!g.dig(x, y, z, R, a),
  undermines: (x, y, z, R, a) => B.undermines(x, y, z, R, a),
  depthAt: (x, y, z) => g.heightAt(x, z) - y,
});
B = Object.create(Builder.prototype);
Object.assign(B, { grid: g, game, objs: [], col: [], scene: null });
const L = new Logistics(game, () => []);
B.logi = L;

const item = PLACEABLES.find((x) => x.id === 'becherwerk');
check(!!item && item.unit === 'm' && item.pack === 5, 'Becherwerk im Katalog: Preis pro Meter, Laden verkauft 5 m');

// a 12 m deep shaft, 1.8 m wide, dug by hand straight from the surface
const X = 8, Z = 8, top = g.heightAt(X, Z);
for (let y = top + 0.3; y > top - 12; y -= 0.35) for (const [dx, dz] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]) g.dig(X + dx, y, Z + dz, 0.85, 3);
const floor = (() => { const h = g.raycast(X, top + 2, Z, 0, -1, 0, 30, 0.02); return h ? h.y : null; })();
check(floor !== null && top - floor > 10, 'Schacht gegraben (' + (top - floor).toFixed(1) + ' m tief)');
const len = Math.round((g.heightAt(X, Z) - floor) * 10) / 10;
check(B.bechColumnFree(X, floor, Z, 0, len), 'Schacht über dem Fuß ist frei');
check(!B.bechColumnFree(X + 3, floor, Z, 0, len), 'neben dem Schacht steckt Erde im Weg → nicht frei');

// buy by the metre, place, price = metres
s.items.becherwerk = 0;
check(game.dispatch({ type: 'buyItem', id: 'becherwerk' }).ok && s.items.becherwerk === 5, 'kaufen: 5 m im Lager');
{ const m = s.money; s.money = 1; check(game.dispatch({ type: 'place', item: 'becherwerk', x: X, y: floor, z: Z, yaw: 0, len }).reason === 'money', 'zu wenig Geld: aufstellen scheitert'); s.money = m; }
for (let i = 0; i < 3; i++) game.dispatch({ type: 'buyItem', id: 'becherwerk' });
const stock0 = s.items.becherwerk;
const pr = game.dispatch({ type: 'place', item: 'becherwerk', x: X, y: floor, z: Z, yaw: 0, len });
check(pr.ok && Math.abs(pr.p.len - len) < 0.01 && Math.abs((stock0 - s.items.becherwerk) - len) < 0.11, 'aufstellen kostet so viele Meter wie hoch (' + len + ' m)');
const bw = pr.p;
const P = ports(bw);
check(Math.abs(P.out.y - (floor + len)) < 0.01 && Math.abs(P.out.z - (Z + 1.15)) < 0.01 && P.in.z < Z, 'Ausgang oben 1,15 m vor dem Schacht, Eingang unten hinten');

// feeding: belt at the foot (from behind), belt at the top (in front); a generator at the surface powers the head
s.placed.push({ t: 'generator', x: X + 4, y: top, z: Z, fuel: 50, yaw: 0 });
s.placed.push({ t: 'band', x: P.in.x, y: P.in.y, z: P.in.z - 1, yaw: 0, len: 2, load: { erde: 100 } }); // ends at the foot input
s.placed.push({ t: 'band', x: P.out.x, y: P.out.y, z: P.out.z + 1, yaw: 0, len: 2, load: {} });          // starts at the head output
s.placed.push({ t: 'abwurf', x: P.out.x, y: P.out.y, z: P.out.z + 2.4, yaw: 0, load: {} });                 // collects what comes out
const pit = s.placed.find((q) => q.t === 'abwurf'), outBelt = s.placed.find((q) => q.t === 'band' && q.z > Z + 1.15);
const sold0 = s.stats.pitKg || 0, money0 = s.money;
let t = 0, maxRate = 0;
for (; t < 20; t += 0.25) { game.powerTick(0.25); L.tick(0.25); const f = L.flow.get(bw); if (f) maxRate = Math.max(maxRate, f); }
const sold = (s.stats.pitKg || 0) - sold0;
const carried = sold + Object.values(pit.load).reduce((a, b) => a + b, 0) + Object.values(outBelt.load).reduce((a, b) => a + b, 0) + Object.values(bw.load).reduce((a, b) => a + b, 0);
check(sold > 50 && s.money > money0, 'Erde vom unteren Band kommt oben aufs nächste Band und wird in der Annahme verkauft (' + sold.toFixed(0) + ' kg)');
check(maxRate > 5 && maxRate <= LOGI.becherRate + 0.5, 'Förderleistung bis ' + maxRate.toFixed(1) + ' kg/s (Grenze ' + LOGI.becherRate + ')');
check(Math.abs(carried - 100) < 0.5, 'nichts geht verloren oder wird erfunden (' + carried.toFixed(1) + ' kg)');

// without power it stands still
const s2 = s.placed.find((q) => q.t === 'generator'); s2.fuel = 0; bw.load = { erde: 80 }; outBelt.load = {}; pit.load = {};
for (let k = 0; k < 20; k++) { game.powerTick(0.25); L.tick(0.25); }
check(bw.st === 'noPower' && Object.values(bw.load).reduce((a, b) => a + b, 0) > 79, 'ohne Strom steht es still, die Last bleibt drin');

// without an outlet at the top it does not lose anything either
s.placed.splice(s.placed.indexOf(outBelt), 1); s2.fuel = 50; bw.load = { erde: 80 };
for (let k = 0; k < 20; k++) { game.powerTick(0.25); L.tick(0.25); }
check(Object.values(bw.load).reduce((a, b) => a + b, 0) > 79 && !bw.out, 'ohne Ausgang oben bleibt die Last im Becherwerk (nichts verschwindet)');

// digging next to the foot fills it directly; pouring in by hand also works
bw.load = {}; game.digCooldown = 0; s.stamina = 999; s.carry = {};
s.tools.push('kinderschaufel'); s.tool = 'kinderschaufel'; // (0.5.316: zu tief für bloße Hände)
const dg = game.dispatch({ type: 'dig', x: X + 0.5, y: floor - 0.05, z: Z, px: X + 1.0, py: floor + 1.4, pz: Z });
check(dg.ok && Object.values(bw.load).reduce((a, b) => a + b, 0) > 0, 'beim Graben neben dem Fuß fällt die Erde direkt hinein');
s.carry = { erde: 0.9 }; const dp = game.dispatch({ type: 'dumpInto', index: s.placed.indexOf(bw) });
check(dp.ok && Math.abs(dp.kg - 0.9) < 0.01, 'Behälter einschütten funktioniert');

// the ground under the foot cannot be dug away
let refused = null; for (let i = 0; i < 40 && !refused; i++) { game.digCooldown = 0; s.stamina = 999; s.carry = {}; const y = floor - 0.05 - i * 0.0; const r = game.dispatch({ type: 'dig', x: X, y: floor - 0.1, z: Z, px: X, py: floor + 1.4, pz: Z + 1 }); if (!r.ok) refused = r; else { bw.load = {}; B.checkSupport(game); } }
check(refused && refused.reason === 'undermine' && refused.what === 'becherwerk' && s.placed.includes(bw), 'Graben unter dem Fuß wird verweigert, das Becherwerk bleibt');
// removing it gives the metres back
const have = s.money; const ru = game.dispatch({ type: 'unplace', index: s.placed.indexOf(bw) });
check(ru.ok && Math.abs((s.money - have) / PLACEABLES.find((x) => x.id === 'becherwerk').price - len) < 0.11, 'abbauen: die Meter werden ausgezahlt');
// free head height: a 6 m elevator in the same shaft ends on a middle level (paid 6 m, out port 6 m above the foot)
s.items.becherwerk = 0; game.dispatch({ type: 'buyItem', id: 'becherwerk' }); game.dispatch({ type: 'buyItem', id: 'becherwerk' });
const st1 = s.items.becherwerk;
const r2 = game.dispatch({ type: 'place', item: 'becherwerk', x: X, y: floor, z: Z, yaw: 0, len: 6 });
check(r2.ok && Math.abs(ports(r2.p).out.y - (floor + 6)) < 0.01 && Math.abs((st1 - s.items.becherwerk) - 6) < 0.11, 'Kopf auf Zwischenebene (6 m): Ausgang 6 m über dem Fuß, 6 m bezahlt');
check(B.bechColumnFree(X, floor, Z, 0, 6), 'Säule bis zur Zwischenebene frei');
done();
