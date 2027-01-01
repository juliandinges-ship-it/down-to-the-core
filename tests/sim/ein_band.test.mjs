// 0.5.231: nur noch ein Förderband – alte Spielstände, fallende Brocken am Bandende, rundes Ende
import { check, done } from './_helpers.mjs';
const { newState, normalizeState, Game } = await import('../../src/game/game.js');
const { PLACEABLES, BUILD_GROUPS } = await import('../../src/data/catalog.js');
const { Logistics, LOGI, loadSum } = await import('../../src/game/logistics.js');
const { makeRocks, dropAt, troughAt, freeEnds, END, beltSize } = await import('../../src/render/belt.js');
const { beltPath, ribs } = await import('../../src/render/bandgurt.js');
const { newFlow, flowStep, weight, FLOW } = await import('../../src/render/bandfluss.js');
const { Builder } = await import('../../src/game/building.js');

check(!PLACEABLES.some((p) => p.id === 'schwerband') && !BUILD_GROUPS.some((g) => g.items.includes('schwerband')), 'Schwerlastband ist aus Katalog und Baumenü verschwunden');
// --- alter Spielstand
{ const s = newState(3); s.money = 100; s.items.schwerband = 10; s.items.band = 5;
  s.placed.push({ t: 'band', heavy: 1, st: 'noPower', x: 0, y: 0, z: 0, yaw: 0, h: 0, len: 6, load: { erde: 300 } }, { t: 'band', x: 0, y: 0, z: 4, yaw: 0, h: 0, len: 2, load: {} });
  const n = normalizeState(JSON.parse(JSON.stringify(s))), p = n.placed[0];
  check(n.placed.length === 2 && !p.heavy && !p.st && p.load.erde === 300, 'gebautes Schwerlastband wird zum Förderband, Material bleibt darauf');
  check(n.items.band === 0 && n.items.schwerband === undefined && n.money === 100 + 16 * 60 + 15 * 40, 'Lager umgewandelt und ausgezahlt, 60 € je Meter gutgeschrieben (' + n.money + ' €)');
  check(n.beltRefund && n.beltRefund.m === 16, 'Hinweis für den Spieler liegt bereit');
  delete n.beltRefund; const again = normalizeState(JSON.parse(JSON.stringify(n))); check(again.money === n.money && !again.beltRefund, 'beim nächsten Laden keine zweite Gutschrift');
  const game = new Game(n, { insideProperty: () => true, materialAt: () => 'erde' }), L = new Logistics(game, () => []); game.pit = null; n.placed.push({ t: 'trichter', x: 0, y: 0, z: 5.8, yaw: 0, load: {} });
  for (let i = 0; i < 40; i++) L.tick(1);
  check(loadSum(n.placed[2].load) === 300, 'das überfüllte Band läuft leer, nichts geht verloren'); check(LOGI.beltRate === 30, 'Menge wie das normale Band: 30 kg/s'); }
{ const s = newState(1), game = new Game(s, { insideProperty: () => true, materialAt: () => 'erde' }), L = new Logistics(game, () => []); game.pit = null;
  const p = { t: 'band', x: 0, y: 0, z: 0, yaw: 0, h: 0, len: 2, load: { sand: 0.1 } }; s.placed.push(p, { t: 'trichter', x: 0, y: 0, z: 1.8, yaw: 0, load: {} }); L.tick(0.05);
  check(loadSum(p.load) === 0 && L.flow.get(p) > 0 && L.passed.get(p) === 'sand', 'gibt ein Band alles sofort weiter, ist bekannt, was durchlief (es sieht nicht leer aus)'); }
// --- fallende Brocken
let buf = null, count = 0; const keep = globalThis.BABYLON;
const mesh = { thinInstanceSetBuffer: (k, b) => { if (k === 'matrix') buf = b; }, thinInstanceBufferUpdated() {}, thinInstanceRefreshBoundingInfo() {}, set thinInstanceCount(v) { count = v; } };
class Mx { constructor() { this.t = [0, 0, 0]; } copyToArray(a, o) { a[o] = a[o + 5] = a[o + 10] = 1; a[o + 12] = this.t[0]; a[o + 13] = this.t[1]; a[o + 14] = this.t[2]; } static ComposeToRef(s, q, t, m) { m.t = [t.x, t.y, t.z]; } }
class V3 { constructor(x, y, z) { this.x = x; this.y = y; this.z = z; } }
globalThis.BABYLON = { MeshBuilder: { CreateIcoSphere: () => mesh }, Matrix: Mx, Quaternion: class { static RotationYawPitchRollToRef() {} }, Vector3: V3 };
const len = 4, J = { len, h: 0 }, R = makeRocks({}, len, 3, J), dt = 1 / 30, st = newFlow(), zd = len / 2 - END.R;
const air = () => { let n = 0, deep = 0; for (let i = 0; i < count; i++) if (buf[i * 16] > 0.5 && buf[i * 16 + 14] > zd + 0.12) { n++; deep = Math.max(deep, -buf[i * 16 + 13]); } return { n, deep }; };
const run = (sec, on, depth) => { for (let t = 0; t < sec; t += dt) { flowStep(st, dt, len, on ? 0.4 : 0, on, false); R.step(dt * FLOW.speed, 1, 1, (s) => weight(st, s), null, depth); } return air(); };
run(0.1, false, 1.2); let q = run(2.5, true, 1.2); check(q.n === 0, 'solange die Ladung noch unterwegs ist, fällt nichts');
q = run(2, true, 1.2); check(q.n > 25 && q.deep > 0.9 && q.deep < 1.35, `Ladung am Ende: ${q.n} Brocken fallen, bis ${q.deep.toFixed(2)} m tief (Boden bei 1,2 m)`);
check(run(1, true, 0.3).deep < 0.45, 'in einen Trichter: verschwinden kurz unter dem Rand');
check(run(0.1, true, -9).n === 0, 'Band steht: nichts hängt in der Luft');
run(1, true, 1.2); check(run(8, false, 1.2).n === 0, 'Band leer: der Strom endet');
const F = makeRocks({}, len, 3, { ...J, nOut: true }); check(!F.falls, 'mitten in einer Strecke fällt nichts'); check(!makeRocks({}, len, 3, { ...J, steil: 1 }).falls, 'Steilband: wie bisher');
check(Math.abs(dropAt(FLOW.speed) - 4.905) < 0.01, 'Fallkurve: nach einer Sekunde 4,9 m');
globalThis.BABYLON = keep;
// --- rundes Ende
check(freeEnds({}).every(Boolean) && !freeEnds({ nOut: true })[1] && troughAt(0, 4, [true, true]) === 1 && troughAt(2, 4, [true, true]) === 0, 'Mulde läuft nur an freien Enden flach aus');
{ const P = beltPath(4, J), out = new Float32Array(16 * 200), I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; let under = 0, bad = 0;
  for (let ph = 0; ph < 1; ph += 0.05) { const n = ribs(P, ph, I, out, 0); for (let k = 0; k < n; k++) { const y = out[k * 16 + 13], z = out[k * 16 + 14]; if (!Number.isFinite(y + z) || Math.abs(z) > 2.01) bad++; if (y < -0.1) under++; } }
  check(under > 0 && bad === 0, 'Querrippen laufen um die Trommel und unten zurück'); check(2 * END.R > -beltSize().bot, 'Trommel passt zwischen Ober- und Untergurt'); }
// --- Bagger: sein Band läuft gerade in das angeschlossene über
{ const { SRAD, sradOut, toWorld, planOf } = await import('../../src/game/srad.js'); planOf('srad_a'); const e = { t: 'srad_a', x: 0, y: 0, z: 0, ox: 0, oy: 0, oz: 0, ry: 0, yaw: 0.7 }, u = sradOut(e), [x, z] = toWorld(e, SRAD.srad_a.beltV, SRAD.srad_a.zT), yaw = Math.atan2(u.x - x, u.z - z);
  const b = (w) => ({ t: 'band', x: u.x + Math.sin(w), y: 0, z: u.z + Math.cos(w), yaw: w, len: 2, h: 0 }), J = (w) => { const n = b(w), B = Object.create(Builder.prototype); B.game = { s: { placed: [e, n] } }; return [B.beltJoints(B.allBelts()[0]), B.beltJoints(n)]; };
  const [v0, n0] = J(yaw), [v1, n1] = J(yaw + Math.PI / 2);
  check(v0.nOut && n0.nIn && !v0.bendOut && !n0.bendIn && !v0.hubOut && !n0.hubIn, 'geradeaus: durchgehend, keine Trommel');
  check(v1.cOut > 0.5 && v1.cOut === n1.cIn && n1.hubIn && !v1.hubOut && Math.abs(n1.bendIn - Math.PI / 2) < 1e-6, 'um die Ecke: runde Kurve, das angebaute Band trägt den Bogen (' + v1.cOut + ' m)'); }
done();
