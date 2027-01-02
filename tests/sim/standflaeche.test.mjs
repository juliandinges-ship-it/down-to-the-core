import { check, done, bareState as newState } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Builder } from '../../src/game/building.js';
import { Game } from '../../src/game/game.js';
import { footPoints, standsFirm } from '../../src/game/standflaeche.js';
import { buildClash } from '../../src/game/bauregeln.js';
import { bechPowerY } from '../../src/game/netz.js';
// 0.5.270: nothing can be dug away under a machine, neither at its edges nor from a tunnel below
const gen = makeGenerator(7), setup = () => {
  const g = new VoxelGrid(gen), s = newState(7); let B;
  const game = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', depthAt: (x, y, z) => g.heightAt(x, z) - y, dig: (x, y, z, R, a) => !!g.dig(x, y, z, R, a), undermines: (x, y, z, R, a, k) => B.undermines(x, y, z, R, a, k) });
  B = Object.create(Builder.prototype); Object.assign(B, { grid: g, game, objs: [], col: [] });
  const dig = (x, y, z) => { game.digCooldown = 0; s.stamina = 999; s.carry = {}; return game.dispatch({ type: 'dig', x, y, z, px: x, py: y + 1.5, pz: z }); };
  if (!s.tools.includes('spaten')) s.tools.push('spaten'); s.tool = 'spaten';
  return { g, s, B, game, dig };
};
const air = (g, p) => { const pts = footPoints(p); return pts.filter((q) => !g.solid(q.x, q.y - 0.35, q.z)).length / pts.length; };
const T = ['trichter', 'sieb', 'brecher', 'kiespresse', 'raeumer', 'teiler', 'sortierer3', 'lager', 'ofen1', 'ofen3', 'pumpe', 'luefter', 'generator', 'akku', 'solar', 'windrad', 'strommast', 'baustrahler', 'bagger', 'zusammen', 'geothermie', 'becherwerk'];
let bad = [], few = [], low = [];
for (const t of T) {
  const { g, s, dig } = setup(), y = g.heightAt(1, 1), p = { t, x: 1, y, z: 1, yaw: 0.5, top: 1, len: t === 'becherwerk' ? 5 : undefined, load: {} }; s.placed.push(p);
  let ok = 0; for (let r = 0; r < 5; r++) for (let x = -4; x <= 6; x += 0.5) for (let z = -4; z <= 6; z += 0.5) { const h = g.raycast(x, y + 1, z, 0, -1, 0, 6, 0.05); if (h && dig(x, h.y, z).ok) ok++; }
  if (air(g, p) > 0.02) bad.push([t, air(g, p).toFixed(2)]); if (ok < 100) few.push(t);
  const u = setup(); u.s.placed.push({ ...p, load: {} }); for (let x = -3; x <= 5; x += 0.4) for (let z = -3; z <= 5; z += 0.4) u.g.dig(x, y - 3.2, z, 0.9, 3);
  let up = 0; for (let r = 0; r < 5; r++) for (let x = -3; x <= 5; x += 0.4) for (let z = -3; z <= 5; z += 0.4) { const h = u.g.raycast(x, y - 3.2, z, 0, 1, 0, 6, 0.05); if (h && u.dig(x, h.y, z).ok) up++; }
  const q = footPoints(p).filter((k) => !u.g.solid(k.x, k.y - 0.65, k.z)).length; if (q || up < 20) low.push([t, q, up]);
}
console.log('  ', JSON.stringify({ bad, few, low }));
check(!bad.length, 'von oben: unter keinem Gerät lässt sich der Boden wegnehmen (ganze Standfläche)');
check(!few.length, 'daneben lässt sich weiter graben');
check(!low.length, 'von unten: 0,7 m Decke bleiben unter jedem Gerät stehen, tiefer ist Graben frei');
// old saves: what already hangs over a hole does not block digging elsewhere
{ const { g, s, dig } = setup(), y = g.heightAt(0, 0); for (let x = 0; x < 3; x += 0.4) for (let z = -2; z < 2; z += 0.4) g.dig(x, y, z, 1, 3); s.placed.push({ t: 'ofen1', x: 0, y, z: 0, yaw: 0, load: {} }); const h = g.raycast(1.8, y + 0.5, 0, 0, -1, 0, 8, 0.05); check(dig(2.2, h.y, 0).ok, 'Altbestand über einem Loch: das Loch lässt sich weiter vertiefen'); }
// the lift: its shaft is dug from the platform, its feet stay
{ const { g, s, dig } = setup(), y = g.heightAt(0, 0), p = { t: 'aufzug', x: 0, y, z: 0, yaw: 0, load: {} }; s.placed.push(p); let n = 0; for (let i = 0; i < 12; i++) { const h = g.raycast(0, y + 0.5, 0, 0, -1, 0, 20, 0.05); if (dig(0, h.y, 0).ok) n++; } check(n === 12, 'Aufzug: der Schacht unter dem Korb lässt sich graben'); for (let i = 0; i < 6; i++) for (let a = 0; a < 6.3; a += 0.5) dig(Math.sin(a) * 1.7, y - 0.1, Math.cos(a) * 1.7); check(g.solid(0, y - 0.4, 1.35), 'Aufzug: der Boden unter der Winde bleibt'); }
// putting it up at an edge
{ const { g } = setup(), y = g.heightAt(0, 0); for (let x = 0.8; x < 5; x += 0.4) for (let z = -3; z <= 3; z += 0.4) for (const d of [0, 1, 2]) g.dig(x, y - d, z, 0.9, 3); const S = (a, b, c) => g.solid(a, b, c), at = (x) => ({ t: 'ofen3', x, y, z: 0, yaw: 0 }); check(standsFirm(at(-2), S) && !standsFirm(at(0.2), S), 'Aufstellen: fest am Rand erlaubt, halb über der Grube nicht'); }
check(buildClash({ t: 'akku', x: 0.9, y: 0, z: 0, yaw: 0 }, [{ t: 'akku', x: 0, y: 0, z: 0, yaw: 0 }]) && !buildClash({ t: 'akku', x: 1.08, y: 0, z: 0, yaw: 0 }, [{ t: 'akku', x: 0, y: 0, z: 0, yaw: 0 }]), 'zwei Akkus berühren sich, stehen aber nicht ineinander');
check(buildClash({ t: 'luefter', x: 0, y: 0, z: -2.2, yaw: 0 }, [{ t: 'bagger', x: 0, y: 0, z: 0, yaw: 0 }]) && !buildClash({ t: 'trichter', x: 0, y: 0, z: -2.8, yaw: 0, top: 1 }, [{ t: 'bagger', x: 0, y: 0, z: 0, yaw: 0 }]), 'hinter dem Tunnelbagger: Lüfter gesperrt, Trichter am Auslauf erlaubt');
// elevator in the open: power at its foot, in a shaft at its head
check(bechPowerY({ y: 0, len: 12 }, 0) === 0 && bechPowerY({ y: -10, len: 10.3 }, 0) === 10.3 - 10 && bechPowerY({ y: -20, len: 8 }, 0) === -12, 'Becherwerk: Strom im Freien am Fuß, im Schacht am Kopf');
// boring machine picked up before it drilled: no railing stays
{ const { s, game } = setup(); s.money = 1e9; s.items.tbm = 1; const y = 0; const r = game.dispatch({ type: 'place', item: 'tbm', x: 0, y, z: 0, yaw: 0 }); game.shaftOf(r.p); check(s.shafts.length === 1 && game.dispatch({ type: 'unplace', index: 0 }).ok && s.shafts.length === 0, 'Bohrmaschine ungenutzt abgebaut: kein Schacht und kein Geländer bleiben'); }
// the tunnel excavator: runs on with its own belts, but stops before it takes the ground from under something above
{ const run = (dy) => { const { g, s, game } = setup(); s.money = 1e9; const y = g.heightAt(0, -10) - 9, p = { t: 'bagger', id: 5, x: 0, y, z: -10, ox: 0, oy: y, oz: -10, yaw: 0, u: 0, len: 14, slope: 0, band: true, load: {}, nb: 0 }; s.placed.push(p); if (dy !== null) { const o = { t: 'ofen1', x: 0, y: y + 2.9 + dy, z: 0, yaw: 0, load: {} }; for (let k = 0; k < 6; k++) for (let a = -1.6; a <= 1.6; a += 0.4) for (let b = -1.6; b <= 1.6; b += 0.4) g.dig(a, o.y + 0.75 + k * 0.4, b, 0.7, 3); s.placed.push(o); } let r = null, n = 0; while (p.u < p.len - 0.01 && n++ < 60) { r = game.baggerStep(p); if (r !== 'ok') break; } return [Math.round(p.u * 10) / 10, r]; };
  const frei = run(null), nah = run(-0.4), hoch = run(2); console.log('  ', frei, nah, hoch); check(frei[0] === 14 && hoch[0] === 14, 'Tunnelbagger fährt durch, auch mit genug Decke unter einem Ofen'); check(nah[1] === 'blocked' && nah[0] < 9, 'Tunnelbagger hält vor einem Ofen mit zu dünner Decke'); }
done();
