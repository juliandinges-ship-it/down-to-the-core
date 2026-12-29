// 0.5.332: Nichts hängt in der Luft – Stützen bis 20 m unter Band und Steilband, Bohrmaschine hält vor Gebautem unter Tage an
import { check, done } from './_helpers.mjs';
const { makeGenerator } = await import('../../src/world/generator.js'), { VoxelGrid } = await import('../../src/world/voxel.js'), { Builder } = await import('../../src/game/building.js'), { Game, newState } = await import('../../src/game/game.js');
const { BELT_STAND, boreBlock } = await import('../../src/game/stand.js'), { liftPoint } = await import('../../src/game/schacht.js');
const gen = makeGenerator(7);
const mk = () => { const g = new VoxelGrid(gen), s = newState(7); let B; const game = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: (...a) => !!g.dig(...a), shaft: (...a) => !!g.shaft(...a), room: (o) => !!g.room(o), undermines: (...a) => B.undermines(...a), solidAt: (...a) => g.solid(...a) });
  B = Object.create(Builder.prototype); Object.assign(B, { grid: g, game, objs: [], col: [] }); return { g, s, game, B }; };
const pit = (e, x, z, w, depth) => { const y0 = e.g.heightAt(x, z); let no = null; for (let d = 0; d < depth; d += 0.4) for (let a = -w; a <= w; a += 0.7) for (let b = -w; b <= w; b += 0.7) { const u = e.B.undermines(x + a, y0 - d, z + b, 1.1, 3); if (u) no = no || [u, d]; else e.g.dig(x + a, y0 - d, z + b, 1.1, 3); } e.B.checkSupport(e.game, [{ x, z, r: w }]); return no; };
const ground = (e, x, z, y) => { const h = e.g.raycast(x, y, z, 0, -1, 0, 60, 0.05); return h ? h.y : -99; };
const X = 4, Z = 4;

// Förderband: Stütze wächst mit, ab 20 m ist Schluss
{ const e = mk(), y = e.g.heightAt(X, Z), b = { t: 'band', x: X, y, z: Z, yaw: 0, len: 6, h: 0, lg: 0, load: {} }; e.s.placed.push(b);
  check(pit(e, X, Z, 4, 12) === null, 'unter dem Band darf man graben'); const L = e.B.beltLegs(b, null);
  check(L.length === 2 && L.every((l) => l.len > 11) && L.every((l) => Math.abs(l.top - l.len - ground(e, X, Z + l.s, y + 0.2)) < 0.15), `12 m tief: beide Stützen reichen bis auf den Boden (${L.map((l) => l.len).join(' / ')} m)`);
  const no = pit(e, X, Z, 4, 27), M = e.B.beltLegs(b, null); check(no && no[0] === 'stand' && no[1] > 17 && M.length === 2 && M.every((l) => l.len <= BELT_STAND + 0.6), `tiefer als 20 m wird verweigert, die Stützen bleiben stehen (ab ${no && no[1]} m, ${M.map((l) => l.len).join(' / ')} m)`);
  check(!e.B.undermines(X + 9, y - 1, Z, 0.8, 1), 'daneben geht es weiter'); }

// Steilband: eigene Stützen, oben unter dem Band
{ const e = mk(), y = e.g.heightAt(X, Z); pit(e, X, Z, 5, 9); const fy = ground(e, X, Z - 2, y), p = { t: 'band', steil: 1, x: X, y: (fy + y) / 2, z: Z, yaw: 0, len: 5, h: y - fy, lg: 0, load: {} }; e.s.placed.push(p); const L = e.B.beltLegs(p, null);
  check(L.length === 2 && L.some((l) => l.len > 4), `Steilband aus der Grube steht auf Stützen (${L.map((l) => l.len).join(' / ')} m)`);
  check(L.every((l) => l.top < p.y + 0.5 + p.h * l.s / p.len - 0.16), 'sie enden unter dem Band'); }
// Stütze weicht einer Maschine unter dem Band aus
{ const e = mk(), y = e.g.heightAt(X, Z), b = { t: 'band', x: X, y: y + 5, z: Z, yaw: 0, len: 4, h: 0, lg: 5, load: {} }; e.s.placed.push(b); const a = e.B.beltLegs(b, null)[0]; e.s.placed.push({ t: 'verteiler', x: X, y, z: Z, yaw: 0 }, { t: 'verteiler', x: X + 0.36, y, z: Z, yaw: 0 }); const c = e.B.beltLegs(b, null)[0];
  check(Math.abs(a.s) < 0.01 && c && Math.abs(c.s) >= 0.5, `steht eine Maschine darunter, rückt die Stütze zur Seite (${c && c.s} m)`); }

// Bohrmaschine
const bore = (build, sole = 40, sec = 260) => { const e = mk(), { game, s } = e; game.power.fail = 'noPower'; game.powerUse = () => true; s.items.tbm = 1; const top = e.g.heightAt(0, 0); game.dispatch({ type: 'place', item: 'tbm', x: 0, y: top, z: 0, yaw: 0 }); const m = s.placed.find((p) => p.t === 'tbm'); if (sole) game.dispatch({ type: 'tbmSoles', index: s.placed.indexOf(m), d: sole });
  build(e, top, m); game.dispatch({ type: 'tbmToggle', index: s.placed.indexOf(m) }); e.run = (n) => { for (let t = 0; t < n; t += 0.25) { m.load = {}; game.tbmTick(0.25); } }; e.run(sec); return { ...e, m, top, run: e.run }; };
{ let q; const e = bore((e, top) => { const f = top - 20; for (let a = -3; a <= 3; a += 0.7) for (const h of [0.7, 1.5, 2.2]) for (const c of [-0.7, 0, 0.7]) e.g.dig(a, f + h, c, 1, 1); q = { t: 'generator', x: 0.5, y: ground(e, 0.5, 0, f + 2), z: 0, yaw: 0, fuel: 0 }; e.s.placed.push(q); });
  check(e.m.on && e.m.state === 'blocked' && e.m.blk[0] === 'generator' && e.m.y > q.y + 1.5 && e.m.y < q.y + 5, `hält über dem Generator im Stollen an (Tiefe ${(e.top - e.m.y).toFixed(1)} m, Generator bei ${(e.top - q.y).toFixed(1)} m)`);
  check(e.B.supported(q), 'der Generator steht noch auf festem Boden');
  e.s.placed.splice(e.s.placed.indexOf(q), 1); e.run(260); check(e.m.state === 'done', 'nach dem Abbauen bohrt sie von selbst bis zum Ziel weiter'); }
{ const money = []; const e = bore((e, top) => { money.push(e.s.money); e.s.placed.push({ t: 'grubenlampe', x: 1, y: top - 15, z: 0, h: 0 }, { t: 'leiter', x: -1, y: top - 22, z: 0, yaw: 0, n: 1 }); });
  check(e.m.state === 'done' && !e.s.placed.some((p) => !p.fixed && (p.t === 'grubenlampe' || p.t === 'leiter')) && e.s.money > money[0], 'Lampe und Leiter packt sie ein, das Geld kommt zurück'); }
{ let q; const e = bore((e, top, m) => { const [x, z] = liftPoint({ x: 0, z: 0, yaw: 0 }, 1, 6); q = { t: 'gleis', x, y: top - 39.5, z, yaw: 0, len: 2, h: 0 }; e.s.placed.push(q); });
  check(e.m.state === 'blocked' && !e.s.shafts[0].soles.length, 'eine Kammer wird nicht durch ein Gleis gebaut'); e.s.placed.splice(e.s.placed.indexOf(q), 1); e.run(20); check(e.s.shafts[0].soles.join() === '40' && e.m.state === 'done', 'nach dem Abbauen kommt die Kammer nach'); }
{ const sh = { x: 0, z: 0, top: 0 }, me = { t: 'tbm', y: -8 }, at = (o) => boreBlock([{ t: 'sieb', x: 0, y: -10, z: 0, yaw: 0, ...o }], sh, me); check(at({}) && !at({ x: 5 }) && !at({ y: -30 }) && !at({ y: -1 }) && !at({ fixed: 1 }), 'nur was im Schacht und dicht darunter steht, hält sie auf'); }

// Altbestand
{ const e = mk(), y = e.g.heightAt(X, Z), a = { t: 'sieb', x: X, y: y + 3, z: Z, yaw: 0 }, b = { t: 'sieb', x: X + 5, y: e.g.heightAt(X + 5, Z), z: Z, yaw: 0 }; e.s.placed.push(a, b); const F = e.B.floating(X, y, Z); check(F.includes(a) && !F.includes(b) && e.s.placed.length === 2, 'schwebender Altbestand wird markiert, nicht gelöscht'); }
done();
