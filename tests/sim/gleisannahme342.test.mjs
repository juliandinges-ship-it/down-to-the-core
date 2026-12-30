// 0.5.342: Gleise rasten an der Annahme ein (A62)
import { check, done } from './_helpers.mjs';
const imp = (f) => import('../../src/' + f), { makeGenerator, LAYOUT } = await imp('world/generator.js'), { VoxelGrid } = await imp('world/voxel.js'), { Builder } = await imp('game/building.js'), { Game, newState } = await imp('game/game.js'), { Logistics, loadSum } = await imp('game/logistics.js'), { Rails, RAIL, pointAt, pieceLen, buildNet, openEnds } = await imp('game/rails.js'), { pitJoints, PIT_RAIL } = await imp('game/gleisannahme.js');
const make = () => { const g = new VoxelGrid(makeGenerator(4)), s = newState(4); s.money = 1e5; const P = (q) => ({ x: q.x, y: g.heightAt(q.x, q.z), z: q.z }), game = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true, sellPit: P(LAYOUT.sellPit), cartPit: P(LAYOUT.cartPit) });
  const B = Object.create(Builder.prototype); Object.assign(B, { grid: g, game, scene: {}, objs: [], col: [], active: true, rot: 0, ghostOk: {}, ghostBad: {}, selId: 'gleis', route: null }); B.logi = new Logistics(game, () => []); const T = game.pits.map((q) => ({ x: q.x, y: q.y, z: q.z, r: 4, load: q.load, cap: 1e5, pit: true })); B.rails = new Rails(game, () => T);
  const at = (x, z) => ({ x, y: g.heightAt(x, z), z, n: [0, 1, 0], dist: 3 }), aim = (x, z, yaw = 0, px = x, pz = z) => B.update(at(x, z), yaw, px, g.heightAt(px, pz), pz), click = () => { const r = B.routeClick(); if (r && r.many) { const q = game.dispatch({ type: 'placeMany', pieces: r.many }); if (q.ok) B.routeContinue(r); return q; } return r; };
  return { g, s, game, B, aim, click }; };
const inside = (w, pit) => openEnds(buildNet(w.s.placed)).filter((e) => Math.hypot(e.x - pit.x, e.z - pit.z) < 1);
for (const [n, name] of [[1, 'Loren-Annahme'], [0, 'Annahme']]) {
  for (const [ax, az, from] of n ? [[-9, 0, 'von vorn'], [-9, 5, 'schräg'], [-7, -8, 'von der Seite'], [0, -10, 'seitlich gerade']] : [[-9, 0, 'von vorn'], [-9, 4, 'schräg']]) {
    const w = make(), pit = w.game.pits[n]; w.aim(pit.x + ax, pit.z + az); check(w.click() === 'start', `${name} ${from}: Start`);
    w.aim(pit.x - 1.1, pit.z + 0.7, 0, pit.x - 2, pit.z); check(w.B.valid && w.B.routeDock === 'abwurf', `${name} ${from}: rastet ein, obwohl daneben gezielt (${w.B.reason || 'gültig'})`);
    const r = w.click(), E = inside(w, pit)[0]; check(r && r.ok && !w.B.route && E && Math.abs(Math.hypot(E.x - pit.x, E.z - pit.z) - PIT_RAIL.over) < 0.02, `${name} ${from}: Strecke fertig, endet hinter der Mitte des Gitters`); if (!E) continue;
    const net = buildNet(w.s.placed); check(openEnds(net).length === 2, 'alle Stücke hängen zusammen');
    // Lore bis ans Ende schieben: steht über der Mitte und kann kippen
    const last = w.s.placed.at(-1), a = pointAt(last, 0.5), v = { t: 'lore', x: a.x, y: a.y, z: a.z, yaw: a.yaw, id: 5, cp: [], load: { erde: 300 } }; w.s.placed.push(v); w.B.rails.sync(); for (let i = 0; i < 80; i++) w.B.rails.moveConsist(v, 0.1);
    check(Math.hypot(v.x - pit.x, v.z - pit.z) < 0.15, `die Lore hält genau über der Mitte (${Math.hypot(v.x - pit.x, v.z - pit.z).toFixed(2)} m daneben)`); check(w.B.rails.dump(v, 999) > 299 && loadSum(pit.load) > 299, 'und kippt hinein');
  }
}
{ // Strecke an der Annahme beginnen
  const w = make(), pit = w.game.pits[1]; w.aim(pit.x - 0.5, pit.z + 0.3, Math.PI / 2, pit.x - 3, pit.z); check(w.B.valid && w.B.routeDock === 'abwurf', `Start an der Annahme (${w.B.reason || 'gültig'})`); w.click(); w.aim(pit.x - 12, pit.z + 3, 0, pit.x - 8, pit.z); check(w.B.valid, `erste Strecke gültig (${w.B.reason || '-'})`); w.click();
  check(inside(w, pit).length === 1 && w.B.route && !w.B.route.S.pre, 'liegt auf dem Gitter und geht am anderen Ende weiter'); const n = w.s.placed.length; w.aim(pit.x - 18, pit.z + 3, 0, pit.x - 13, pit.z + 3); w.click(); check(w.s.placed.length > n && openEnds(buildNet(w.s.placed)).length === 2, 'nächster Klick baut weiter');
  // zweites Gleis: endet am Rand, kreuzt das erste nicht und schließt nicht an dessen Ende an
  w.B.cancelRoute(); w.aim(pit.x, pit.z - 11); w.click(); w.aim(pit.x, pit.z - 1.2, 0, pit.x, pit.z - 3); check(w.B.valid && w.B.routeDock === 'abwurf', `zweites Gleis rastet auch ein (${w.B.reason || 'gültig'})`); w.click(); const e = openEnds(buildNet(w.s.placed)).filter((q) => Math.hypot(q.x - pit.x, q.z - pit.z) < 2.5); check(e.length === 2 && e.some((q) => Math.abs(Math.hypot(q.x - pit.x, q.z - pit.z) - PIT_RAIL.edge) < 0.05), 'das zweite endet am Rand des Gitters');
  check(pitJoints(pit, w.s.placed).length === 1, 'eine Seite ist noch frei'); check(PIT_RAIL.edge + 0.9 < 4, 'auch dort kippt die Lore noch hinein'); }
{ const w = make(), pit = w.game.pits[1]; w.aim(pit.x - 12, pit.z - 7); w.click(); w.aim(pit.x - 5, pit.z - 7, 0, pit.x - 8, pit.z - 7); check(w.B.valid && !w.B.routeDock, 'weiter weg wird wie bisher frei gebaut'); }
void RAIL; void pieceLen;
done();
