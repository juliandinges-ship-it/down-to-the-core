// Schaufelradbagger (0.5.130): Zeitplan, Graben, Material, Strom, Kosten, Grubenband, alte Grube, Speichern
import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Game, newState } from '../../src/game/game.js';
import { Logistics, ports } from '../../src/game/logistics.js';
import { SRAD, planOf, carve, inField, poseOf, floorY, liftSpot, liftEnds, liftPath, safeSpot, toWorld, builtInField, sradOut } from '../../src/game/srad.js';
const gen = makeGenerator(3);
const mk = (prop = 24) => {
  const g = new VoxelGrid(gen), s = newState(3); s.money = 100000;
  const ground = (x, z) => { const r = g.raycast(x, 5, z, 0, -1, 0, 400, 0.2); return r ? r.y : 0; };
  const game = new Game(s, { insideProperty: (x, z) => Math.abs(x) <= prop && Math.abs(z) <= prop, canBuild: () => true, materialAt: (x, y, z) => gen.materialAt(x, y, z, g.heightAt(x, z)), dig: (x, y, z, R, a) => !!g.dig(x, y, z, R, a), carve: (d) => carve(g, d), solidAt: (x, y, z) => g.solid(x, y, z), groundAt: ground, depthAt: (x, y, z) => g.heightAt(x, z) - y, ceilingAbove: () => false });
  return { s, g, game, ground, L: new Logistics(game, () => []) };
};
const power = (game) => { game.powerUse = () => ({}); };
const run = (o, sec, sink = true, dt = 0.1) => { for (let t = 0; t < sec; t += dt) { o.game.sradTick(dt); if (sink) for (const p of o.s.placed) { for (const m in p.load || {}) { o.got = (o.got || 0) + p.load[m]; delete p.load[m]; } } } };
const put = (o, t = 'srad_a') => { o.s.items[t] = 1; const r = o.game.dispatch({ type: 'place', item: t, x: 0, y: 0, z: 0, yaw: 0 }); return r.ok ? r.p : r; };

for (const t of ['srad_a', 'srad_b']) {
  const S = SRAD[t], P = planOf(t);
  check(Math.abs(P.kg / P.T - S.rate) < 0.5, `${t}: im Schnitt ${S.rate} kg/s über eine ganze Scheibe (${Math.round(P.T)} s)`);
  let ok = true, jump = 0, wall = 1e9; const p = { t, g: 1, ox: 0, oy: 0, oz: 0, yaw: 0, lay: 0, q: 0, si: 0 }; let last = null;
  for (let lay = 0; lay < 2; lay++) for (let i = 0; i < P.steps.length; i++) for (let f = 0; f < 1; f += 0.05) {
    const st = P.steps[i]; Object.assign(p, { lay, si: i, q: st.t0 + (st.t1 - st.t0) * f }); const A = poseOf(p);
    if (last) jump = Math.max(jump, Math.hypot(A.z - last.z, A.y - last.y) + Math.abs(A.yaw - last.yaw) * 2); last = A;
    const rr = S.zP + S.L * Math.cos(A.luff); wall = Math.min(wall, inField(t, Math.sin(A.yaw) * rr, A.z + Math.cos(A.yaw) * rr), inField(t, -Math.sin(A.yaw) * S.tail, A.z - Math.cos(A.yaw) * S.tail));
    if (!Number.isFinite(A.y + A.yaw + A.luff)) ok = false;
  }
  check(ok && jump < 0.6, `${t}: fährt und schwenkt ohne Sprünge, auch beim Wechsel zur nächsten Scheibe (max. ${jump.toFixed(2)})`);
  check(wall > 0, `${t}: Rad und Ballast bleiben immer innerhalb der Grube (kleinster Abstand ${wall.toFixed(2)} m)`);
}
{ // Platzieren
  const o = mk(); o.s.money = 0; check(o.game.dispatch({ type: 'place', item: 'srad_a', x: 0, y: 0, z: 0, yaw: 0 }).reason === 'money', 'ohne Geld geht nichts'); o.s.money = 100000;
  const p = put(o); check(p && p.t === 'srad_a' && !p.on && p.lay === 0, 'steht, ist aus');
  const u = ports(p).out; check(inField('srad_a', u.x - p.ox, u.z - p.oz) < -1, 'Ausgang liegt außerhalb des Feldes am Grubenrand');
  const b = mk(12.5); check(put(b, 'srad_b').reason === 'srOutside' && b.s.items.srad_b === 1, 'der große passt nicht aufs kleinste Grundstück (und bleibt im Lager)');
  check(put(mk(12.5), 'srad_a').t === 'srad_a', 'der kleine passt aufs kleinste Grundstück');
  const c = mk(); c.s.placed.push({ t: 'generator', x: 3, y: c.ground(3, 3), z: 3, yaw: 0 }); check(put(c).reason === 'srBuilt', 'Gebautes im Feld: wird nicht aufgestellt');
  const d = mk(); for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) for (let y = 0; y < 6; y++) d.g.dig(x, d.g.heightAt(x, z) - y, z, 1.4, 3); check(put(d).reason === 'srHoles', 'breite alte Grube im Feld: gesperrt');
  const e = mk(); for (let y = 0; y < 6; y++) e.g.dig(0, e.g.heightAt(0, 0) - y, 3, 1.2, 3); check(put(e).t === 'srad_a', 'ein schmaler Schacht stört nicht');
}
{ // Strom, Geld, Graben
  const o = mk(), p = put(o); o.game.dispatch({ type: 'sradToggle', index: 0 }); run(o, 2);
  check(p.state === 'noPower' && p.q === 0, 'ohne Strom steht er');
  power(o.game); const m0 = o.s.money; run(o, 30); check(p.state === 'run' && Math.abs(m0 - o.s.money - 2.0 * 80) < 0.01, 'Grubenband kostet 80 € je Meter (2 m = 160 €)');
  run(o, planOf('srad_a').T - 20); check(p.lay === 1, 'nach einer Scheibe geht es eine Ebene tiefer');
  let lo = 1e9, hi = -1e9; for (let v = -6; v <= 6; v++) for (let z = -8; z <= 8; z++) if (inField('srad_a', v, z) > 0.8) { const y = o.ground(v, z) - p.oy; lo = Math.min(lo, y); hi = Math.max(hi, y); }
  // (die nächste Scheibe hat evtl. schon begonnen, deshalb zählt nur: nichts steht höher als die erste Sohle)
  check(hi < -1.95, `die erste Scheibe ist überall abgetragen (höchster Punkt ${hi.toFixed(2)} m)`);
  check(Math.abs(o.got - planOf('srad_a').kg) < planOf('srad_a').kg * 0.12, `Ausbeute stimmt mit dem Plan überein (${Math.round(o.got)} kg)`);
  check(o.ground(0, 12) > p.oy - 1.2 && o.ground(-9, 0) > p.oy - 1.2, 'außerhalb des Feldes bleibt der Boden unberührt');
  o.game.findRoll = () => null; o.s.money = 10; run(o, planOf('srad_a').T + 5); check(p.state === 'money' && p.lay === 2, 'ohne Geld für das Grubenband wartet er vor der nächsten Scheibe');
  o.s.money = 1000; run(o, 5); check(p.state === 'run', 'und macht weiter, sobald Geld da ist');
  // Speichern: Grabungen lassen sich aus state.digs nachspielen
  const g2 = new VoxelGrid(gen), digs = JSON.parse(JSON.stringify(o.s.digs)); for (const d of digs) carve(g2, d);
  let diff = 0; for (let v = -8; v <= 8; v++) for (let z = -10; z <= 10; z++) for (let y = -8; y < 2; y++) diff = Math.max(diff, Math.abs(g2.sample(v, y, z) - o.g.sample(v, y, z)));
  check(diff < 1e-3, 'geladener Spielstand ergibt genau dieselbe Grube');
  // Abbauen und weitermachen
  const lay = p.lay, si = p.si; o.game.dispatch({ type: 'unplace', index: 0 }); check(!o.s.items.srad_a && o.s.srPits.length === 1, 'Abbauen: Bagger verkauft, Grube gemerkt');
  o.s.items.srad_a = 1; const r = o.game.dispatch({ type: 'place', item: 'srad_a', x: 1.5, y: 0, z: 1, yaw: 1 }); check(r.ok && r.p.lay === lay && r.p.si === si && r.p.ox === 0 && o.s.srPits.length === 0, 'neu aufgestellt macht er in seiner alten Grube weiter');
}
{ // Puffer voll, Abgabe aufs Band, Gebautes im Weg
  const o = mk(), p = put(o); power(o.game); o.game.dispatch({ type: 'sradToggle', index: 0 }); run(o, 80, false);
  const l = o.game.loadOf(p.load); check(p.state === 'full' && l <= SRAD.srad_a.cap + 60, `ohne Band: Puffer voll (${Math.round(l)} kg), er wartet`);
  const u = sradOut(p); o.s.placed.push({ t: 'band', x: u.x, y: u.y, z: u.z + 1, yaw: 0, h: 0, len: 2, load: {} });
  let out = 0, q0 = p.q; for (let t = 0; t < 120; t += 0.05) { o.game.sradTick(0.05); o.L.tick(0.05); const b = o.s.placed[1].load; for (const m in b) { out += b[m]; delete b[m]; } }
  check(out / 120 > 40 && p.q > q0 + 100, `mit angeschlossenem Band läuft er durch (${(out / 120).toFixed(1)} kg/s im Schnitt)`);
  o.s.placed.push({ t: 'pumpe', x: 0, y: floorY(p) - 1, z: 5, yaw: 0 }); run(o, planOf('srad_a').T * 1.2); check(p.state === 'blocked', 'Gebautes im Feld: er hält vor der nächsten Scheibe an');
  o.s.placed.splice(o.s.placed.findIndex((x) => x.t === 'pumpe'), 1);
  const had = o.s.items.leiter || 0; o.s.placed.push({ t: 'leiter', x: 0, y: floorY(p) - 1, z: 5, yaw: 0 }); run(o, 2);
  check(p.state !== 'blocked' && !o.s.placed.some((x) => x.t === 'leiter') && !(o.s.items.leiter > had), 'eine vergessene Leiter im Feld räumt er weg (verkauft) und gräbt weiter');
  const solid = o.game.world.solidAt; // eine Leiter, die erst während der Scheibe hingestellt wird und dann in der Luft hängt
  const stand = (y) => { o.s.placed.push({ t: 'leiter', x: 0, y, z: 5, yaw: 0 }); o.game.sradTick(0.05); return o.s.placed.some((x) => x.t === 'leiter'); };
  o.game.world.solidAt = () => true; check(stand(floorY(p) - 1), 'steht sie auf festem Boden, bleibt sie');
  o.game.world.solidAt = () => false; o.game.sradTick(0.05); check(!o.s.placed.some((x) => x.t === 'leiter'), 'ist der Boden weg, kommt sie ins Inventar');
  o.game.world.solidAt = solid;
  check(builtInField(p, [{ t: 'generator', x: 0, y: -60, z: 0 }], -10) === null, 'Stollen tief darunter stören noch nicht');
}
for (const kind of ['srad_a', 'srad_b']) for (const yaw of [0, Math.PI / 2]) { // Weg aus der Grube (0.5.132)
  const o = mk(), S = SRAD[kind]; o.s.items[kind] = 1; const p = o.game.dispatch({ type: 'place', item: kind, x: 0, y: 0, z: 0, yaw }).p; for (let l = 0; l < 3; l++) carve(o.g, { t: kind, g: 1, ox: p.ox, oy: p.oy, oz: p.oz, yaw, lay: l, si: -1 }); p.lay = 3;
  const E = liftEnds(p, o.game.world); let ok = true;
  for (const l of [-S.zE, 0, S.zE]) { const [x, z] = toWorld(p, S.beltV + 1.5, l), y = o.ground(x, z); if (!liftSpot(p, x, y, z)) ok = false; }
  check(ok && !liftSpot(p, E.up[0], E.up[1], E.up[2]), `${kind}: Aufzug überall am Grubenband erreichbar, aber nicht von oben`);
  const P = liftPath([0, p.oy - 3 * S.h, 0], E.up, E.shaft), e = P.at(P.T); check(Math.hypot(e[0] - E.up[0], e[1] - E.up[1], e[2] - E.up[2]) < 0.01 && Math.abs(o.ground(E.up[0], E.up[2]) - p.ry) < 0.8 && inField(kind, ...[E.up].map((u) => { const c = Math.cos(yaw), q = Math.sin(yaw), dx = u[0] - p.ox, dz = u[2] - p.oz; return [dx * c - dz * q, dx * q + dz * c]; })[0]) < -0.5, `${kind}: oben steigt man auf festem Boden neben der Grube aus`);
  check(Math.abs(E.down[1] - (p.oy - 3 * S.h)) < 0.5, `${kind}: unten steigt man auf der Sohle aus`);
  const [sx, sz] = safeSpot({ x: 0, z: 0 }, (x, z) => o.g.heightAt(x, z), o.ground, o.s.placed); check(Math.abs(o.ground(sx, sz) - o.g.heightAt(sx, sz)) < 0.5 && Math.hypot(sx, sz) > 5, `${kind}: Startpunkt in der Grube → nächster fester Boden (${Math.hypot(sx, sz).toFixed(0)} m daneben)`);
}
{ // harter Fels und Zieltiefe
  const o = mk(), p = put(o); power(o.game); o.s.money = 1e6; o.game.dispatch({ type: 'sradSet', index: 0, goal: 3 }); o.game.dispatch({ type: 'sradToggle', index: 0 }); run(o, planOf('srad_a').T * 3);
  check(p.state === 'done' && !p.on && p.lay === 2, 'bei der Zieltiefe hört er auf'); check(p.goal === 4 || p.goal === 3, 'Zieltiefe gespeichert');
  const h = mk(); h.game.world.materialAt = () => 'kalkstein'; const q = put(h); power(h.game); h.game.dispatch({ type: 'sradToggle', index: 0 }); run(h, 60);
  check(q.state === 'hard' && !q.on, 'Kalkstein ist zu hart: Schluss');
}
{ // ganz nach unten bis in die Kohle
  const o = mk(), p = put(o); power(o.game); o.s.money = 1e6; p.on = true; let coal = 0; const P = planOf('srad_a');
  o.game.world.carve = () => {}; o.game.world.solidAt = null; o.s.digs = { push() {} };
  for (let i = 0; i < 4e5 && p.on; i++) { o.game.sradTick(1); coal += p.load.kohle || 0; for (const m in p.load) delete p.load[m]; }
  check(p.state === 'hard' || p.state === 'done', `Ende bei ${(p.lay * SRAD.srad_a.h).toFixed(0)} m (${p.state})`); check(p.lay * SRAD.srad_a.h > 135 && coal > 50000, `unterwegs ${Math.round(coal / 1000)} t Kohle gefördert`);
}

done();
