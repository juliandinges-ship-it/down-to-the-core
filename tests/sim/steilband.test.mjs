import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Builder } from '../../src/game/building.js';
import { Game, newState } from '../../src/game/game.js';
import { Logistics, ports, LOGI } from '../../src/game/logistics.js';
import { PLACEABLES } from '../../src/data/catalog.js';
// 0.5.97: Steilband – steiles Förderband (30°–80°), Start und Ende frei, auch auf Zwischenebenen
const gen = makeGenerator(11), g = new VoxelGrid(gen);
const s = newState(11); s.money = 20000;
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
const item = PLACEABLES.find((x) => x.id === 'steilband');
check(!!item && item.unit === 'm' && item.pack === 5, 'Steilband im Katalog: Preis pro Meter, Laden verkauft 5 m');

const X = 30, Z = 30, top = g.heightAt(X, Z);
// planning in free air above the ground (a middle level is just a point somewhere)
const S = { x: X, y: top + 1, z: Z, fixed: false };
const ok = B.planSteil(S, { x: X + 3, y: top + 9, z: Z });
const p = ok.pieces && ok.pieces[0];
check(p && !p.bad && p.steil === 1 && Math.abs(ok.len - Math.hypot(3, 8)) < 0.01, 'Plan: ein Stück, Länge = echte Länge (' + (ok.len || 0).toFixed(2) + ' m), Winkel ' + (ok.slope || 0).toFixed(0) + '°');
check(Math.abs(ok.end.y - (top + 9)) < 1e-6 && Math.abs(p.y - (top + 5)) < 1e-6, 'Ende frei gewählt (Zwischenebene, nicht an der Oberfläche)');
check(B.planSteil(S, { x: X + 6, y: top + 3, z: Z }).pieces[0].bad === 'steilFlat', 'unter 30° → „zu flach“');
check(B.planSteil(S, { x: X + 0.4, y: top + 12, z: Z }).pieces[0].bad === 'steilVertical', 'über 80° → „zu steil“');
check(B.planSteil(S, { x: X + 1, y: top + 1.4, z: Z }).err === 'tooShort', 'sehr kurz → Fehler');
check(B.planSteil(S, { x: X + 3, y: top + 90, z: Z }).err === 'tooLong', 'über 60 m → Fehler');
check(B.planSteil({ x: X, y: top - 8, z: Z, fixed: false }, { x: X + 3, y: top - 1, z: Z }).pieces[0].bad === 'steilBlocked', 'durch Fels hindurch → „Erde im Weg“');
// a belt going down also works (earth can be sent down)
check(!B.planSteil({ x: X, y: top + 9, z: Z, fixed: false }, { x: X + 3, y: top + 1, z: Z }).pieces[0].bad, 'auch abwärts möglich');

// buy + build the route as updateRoute hands it to the game
const pc = { item: 'steilband', x: p.x, y: p.y, z: p.z, yaw: p.yaw, h: p.h, len: p.len };
const m0 = s.money, many = game.dispatch({ type: 'placeMany', pieces: [pc] });
const placed = s.placed.find((q) => q.steil);
check(many.ok && placed && placed.t === 'band' && placed.steil === 1 && Math.abs(placed.h - 8) < 0.01, 'bauen: wird ein Band mit steil-Markierung');
check(Math.abs((m0 - s.money) - ok.len * item.price) < item.price * 0.11, 'kostet Meter × Preis (' + (m0 - s.money).toFixed(0) + ' €)');
check(!!JSON.parse(JSON.stringify(s.placed)).find((q) => q.steil === 1 && Math.abs(q.h - 8) < 0.01), 'bleibt im Spielstand erhalten');
const P = ports(placed);
check(Math.abs(P.in.y - (top + 1)) < 0.01 && Math.abs(P.out.y - (top + 9)) < 0.01, 'Eingang unten, Ausgang oben');

// flow: a normal belt feeds it from below, another one takes over at the top, then the Annahme
const bx = P.in.x - 1, bz = P.in.z, tx = P.out.x + 1;
s.placed.push({ t: 'band', x: bx, y: P.in.y, z: bz, yaw: placed.yaw, len: 2, h: 0, load: { erde: 100 } });
s.placed.push({ t: 'band', x: tx, y: P.out.y, z: P.out.z, yaw: placed.yaw, len: 2, h: 0, load: {} });
s.placed.push({ t: 'abwurf', x: tx + 2.4, y: P.out.y, z: P.out.z, yaw: placed.yaw, load: {} });
const sold0 = s.stats.pitKg || 0; let maxRate = 0;
for (let t = 0; t < 60; t += 0.25) { L.tick(0.25); const f = L.flow.get(placed); if (f) maxRate = Math.max(maxRate, f); }
const sold = (s.stats.pitKg || 0) - sold0;
check(sold > 95, 'Erde läuft unten rein, oben aufs nächste Band und in die Annahme (' + sold.toFixed(0) + ' kg)');
check(maxRate > 5 && maxRate <= LOGI.steilRate + 0.5, 'Förderleistung im Steilband bis ' + maxRate.toFixed(1) + ' kg/s (Grundwert ' + LOGI.steilRate + ')');

// the pit under it can be dug – nothing disappears, nothing is refused
B.checkSupport(game);
check(s.placed.includes(placed), 'Graben/Stützenprüfung entfernt das Steilband nicht');

// removing gives the real length back
const have = s.money, un = game.dispatch({ type: 'unplace', index: s.placed.indexOf(placed) });
check(un.ok && Math.abs((s.money - have) / PLACEABLES.find((x) => x.id === 'steilband').price - ok.len) < 0.11, 'abbauen: echte Länge wird ausgezahlt');
done();
