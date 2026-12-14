import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Game, newState } from '../../src/game/game.js';
import { Logistics, BAGGER } from '../../src/game/logistics.js';
const gen = makeGenerator(3), g = new VoxelGrid(gen);
const mk = () => {
  const s = newState(3); s.money = 100000;
  const game = new Game(s, { insideProperty: () => true, materialAt: (x, y, z) => gen.materialAt(x, y, z, g.heightAt(x, z)), dig: (x, y, z, R, a) => !!g.dig(x, y, z, R, a), depthAt: (x, y, z) => g.heightAt(x, z) - y, ceilingAbove: () => false });
  return { s, game, L: new Logistics(game, () => []) };
};
// sink: something takes everything away at the belt's end (the test empties belts and buffer every tick)
const run = (game, L, sec, sink = false, dt = 0.25) => { for (let t = 0; t < sec; t += dt) { game.powerTick(dt); game.baggerTick(dt); L.tick(dt); if (sink) for (const q of game.s.placed) if ((q.t === 'band' && q.bg) || q.t === 'bagger') { for (const m in q.load) delete q.load[m]; } } };
const X = 20, Z = 20, top = g.heightAt(X, Z);

{ // Platzieren, Standardwerte
  const { s, game } = mk();
  check(game.dispatch({ type: 'place', item: 'bagger', x: X, y: top, z: Z, yaw: 0 }).ok === false, 'ohne Bagger im Lager: kann nicht gestellt werden');
  s.items.bagger = 1; game.dispatch({ type: 'place', item: 'bagger', x: X, y: top, z: Z, yaw: 0 });
  const b = s.placed.find((p) => p.t === 'bagger');
  check(b && b.len === 30 && b.band && b.prop && !b.on, 'Bagger steht mit Standard: 30 m, Band + Stützen an, aus');
  check(game.dispatch({ type: 'baggerSet', index: 0, len: 12, band: false }).ok && b.len === 12 && !b.band, 'Länge und Band lassen sich einstellen');
  check(game.dispatch({ type: 'baggerSet', index: 0, slope: -0.18 }).ok && b.slope === -0.18, 'Neigung einstellbar vor dem Start');
}
{ // ohne Strom: er steht
  const { s, game, L } = mk();
  s.items.bagger = 1; game.dispatch({ type: 'place', item: 'bagger', x: X, y: top, z: Z, yaw: 0 });
  const b = s.placed[0]; game.dispatch({ type: 'baggerToggle', index: 0 }); run(game, L, 10);
  check(b.on && (b.u || 0) === 0 && b.state === 'noPower', 'ohne Strom bewegt er sich nicht (' + b.state + ')');
}
{ // mit Strom, mit Band + Stützen, bergab
  const { s, game, L } = mk();
  s.placed.push({ t: 'generator', x: X + 4, y: top, z: Z + 4, fuel: 50 }, { t: 'generator', x: X + 5, y: top, z: Z + 4, fuel: 50 }, { t: 'generator', x: X + 6, y: top, z: Z + 4, fuel: 50 });
  s.items.bagger = 1; game.dispatch({ type: 'place', item: 'bagger', x: X, y: top, z: Z, yaw: 0 });
  const b = s.placed.find((p) => p.t === 'bagger');
  game.dispatch({ type: 'baggerSet', index: s.placed.indexOf(b), len: 20, slope: -0.18 });
  s.placed.push({ t: 'abwurf', x: X, y: top, z: Z - 1.2, yaw: 0, load: {} });
  s.gear.push('band4');
  const money0 = s.money, digs0 = s.digs.length;
  game.dispatch({ type: 'baggerToggle', index: s.placed.indexOf(b) }); run(game, L, 60);
  check(b.u > 8 && ['run', 'done'].includes(b.state), 'er gräbt vorwärts (' + b.u.toFixed(1) + ' m nach 60 s, ' + b.state + ')');
  check(Math.abs(b.y - (top + b.u * -0.18)) < 0.02, 'Bagger folgt der Neigung (y ' + b.y.toFixed(2) + ')');
  check(s.digs.length - digs0 >= 16, 'Grabungen werden für das Speichern vermerkt (' + (s.digs.length - digs0) + ')');
  const bands = s.placed.filter((p) => p.t === 'band' && p.bg === b.id), props = s.placed.filter((p) => p.t === 'stuetze' && p.bg === b.id);
  check(bands.length >= 3, 'legt Förderband dahinter (' + bands.length + ' Stück)');
  check(props.length >= 1, 'setzt Holzstützen (' + props.length + ')');
  const spent = s.stats.baggerSpent; check(Math.abs(spent - (bands.length * 60 + props.length * 6)) < 0.01, 'bezahlt 60 € je 2-m-Band + 6 € je Stütze (' + spent + ' €)');
  check(bands.every((q) => q.h > 0), 'Band steigt Richtung Ausgang (Stollen fällt)');
  // Ausbeute läuft aufs Band bis zum Ende (Band ohne Abnehmer → füllt sich), Puffer bleibt unter Grenze
  check(s.stats.dugKg > 150, 'gegrabene Menge wird gezählt (' + s.stats.dugKg.toFixed(0) + ' kg)');
  run(game, L, 200);
  check(s.money - money0 + s.stats.baggerSpent > 100, 'Ausbeute wird über Band bis in die Annahme verkauft (+' + (s.money - money0 + s.stats.baggerSpent).toFixed(0) + ' €)');
  check(b.u >= 20 - 1e-6 && !b.on && b.state === 'done', 'Stollen fertig, Bagger hält an (' + b.u.toFixed(1) + ' m, ' + b.state + ')');
}
{ // ohne Band: Puffer läuft voll, er wartet
  const { s, game, L } = mk();
  s.placed.push({ t: 'generator', x: X + 4, y: top, z: Z + 4, fuel: 50 }, { t: 'generator', x: X + 5, y: top, z: Z + 4, fuel: 50 }, { t: 'generator', x: X + 6, y: top, z: Z + 4, fuel: 50 });
  s.items.bagger = 1; game.dispatch({ type: 'place', item: 'bagger', x: X, y: top, z: Z, yaw: 0 });
  const b = s.placed[3]; game.dispatch({ type: 'baggerSet', index: 3, len: 100, band: false, prop: false, slope: -0.18 }); game.dispatch({ type: 'baggerToggle', index: 3 });
  const m0 = s.money; run(game, L, 200);
  check(b.state === 'full' && b.on, 'ohne Band: Puffer voll, wartet (' + b.state + ')');
  check(s.money === m0, 'ohne Band/Stützen kostet es nichts');
  // jetzt ein Band unter das Heck legen → leert den Puffer
  const dx = Math.sin(b.yaw), dz = Math.cos(b.yaw);
  s.placed.push({ t: 'band', x: b.x - dx * (BAGGER.rear + 0.5), y: b.y + 0.4, z: b.z - dz * (BAGGER.rear + 0.5), yaw: b.yaw + Math.PI, h: 0, len: 2, load: {} });
  const before = Object.values(b.load).reduce((a, c) => a + c, 0); run(game, L, 4);
  const after = Object.values(b.load).reduce((a, c) => a + c, 0);
  check(after < before, 'ein selbst gelegtes Band unter dem Heck nimmt die Ausbeute ab (' + before.toFixed(0) + ' → ' + after.toFixed(0) + ' kg)');
}
{ // Geld alle: stoppt
  const { s, game, L } = mk(); s.money = 70;
  s.placed.push({ t: 'generator', x: X + 4, y: top, z: Z + 4, fuel: 50 }, { t: 'generator', x: X + 5, y: top, z: Z + 4, fuel: 50 }, { t: 'generator', x: X + 6, y: top, z: Z + 4, fuel: 50 });
  s.items.bagger = 1; game.dispatch({ type: 'place', item: 'bagger', x: X, y: top, z: Z, yaw: 0 });
  const b = s.placed[3]; game.dispatch({ type: 'baggerSet', index: 3, len: 60, prop: false }); game.dispatch({ type: 'baggerToggle', index: 3 }); run(game, L, 120, true);
  check(b.state === 'money' && s.money >= 0, 'Geld reicht nicht mehr: er hält an (' + b.state + ', ' + s.money + ' €, u ' + b.u + ')');
}
{ // Vorrat an Band/Stützen wird zuerst genutzt
  const { s, game, L } = mk(); s.money = 0; s.items.band = 100; s.items.stuetze = 10;
  s.placed.push({ t: 'generator', x: X + 4, y: top, z: Z + 4, fuel: 50 }, { t: 'generator', x: X + 5, y: top, z: Z + 4, fuel: 50 }, { t: 'generator', x: X + 6, y: top, z: Z + 4, fuel: 50 });
  s.items.bagger = 1; game.dispatch({ type: 'place', item: 'bagger', x: X, y: top, z: Z, yaw: 0 });
  const b = s.placed[3]; game.dispatch({ type: 'baggerSet', index: 3, len: 12 }); game.dispatch({ type: 'baggerToggle', index: 3 }); run(game, L, 80, true);
  check(b.u >= 12 - 1e-6 && s.money === 0 && s.items.band < 100, 'ohne Geld: nimmt Band und Stützen aus dem Lager (Band ' + s.items.band + ' m, Stützen ' + s.items.stuetze + ')');
}
{ // Gebautes im Weg
  const { s, game, L } = mk();
  s.placed.push({ t: 'generator', x: X + 4, y: top, z: Z + 4, fuel: 50 }, { t: 'generator', x: X + 5, y: top, z: Z + 4, fuel: 50 }, { t: 'generator', x: X + 6, y: top, z: Z + 4, fuel: 50 }, { t: 'trichter', x: X, y: top, z: Z + 8, yaw: 0, load: {} });
  s.items.bagger = 1; game.dispatch({ type: 'place', item: 'bagger', x: X, y: top, z: Z, yaw: 0 });
  const b = s.placed[4]; game.dispatch({ type: 'baggerSet', index: 4, len: 30, band: false, prop: false }); game.dispatch({ type: 'baggerToggle', index: 4 }); run(game, L, 120, true);
  check(b.state === 'blocked' && b.u < 8, 'Gebautes im Weg: er hält an (' + b.state + ', ' + b.u + ' m, ' + b.t + ')');
}
done();
