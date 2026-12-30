// 0.5.335: Verkaufsliste, loser Fels fällt, Grenzsteine sinken, runde Feldsteine, nicht mehr in Möbeln stecken, ruhige Dämmerung
import { check, done } from './_helpers.mjs';
import { readFileSync } from 'node:fs';
const imp = (f) => import('../../src/' + f), src = (f) => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8'), near = (a, b, e = 0.01) => Math.abs(a - b) < e;
const { Game, newState } = await imp('game/game.js'), { matList } = await imp('game/tafel.js'), { autoSell } = await imp('game/logistics.js'), { Rails } = await imp('game/rails.js');
const { VoxelGrid } = await imp('world/voxel.js'), { makeGenerator, LAYOUT } = await imp('world/generator.js'), { findLoose, looseLoad, takeLoose, LOOSE_PIECE } = await imp('world/lose.js');

// ---- Verkaufsliste (A76, A77) ----
check(JSON.stringify(matList({ feldstein: 100, erde: 400, lehm: 0.001 })) === '[["erde",400],["feldstein",100]]', 'Liste: das meiste zuerst, Staub fehlt');
{ const L = matList({ a: 5, b: 4, c: 3, d: 2, e: 1 }); check(L.length === 4 && L[3][0] === '' && L[3][1] === 3, 'mehr als vier Sorten: der Rest in einer Zeile'); }
{ const s = newState(1), ev = [], g = new Game(s, { insideProperty: () => true }); g.on((e) => ev.push(e)); s.carry = { erde: 4, feldstein: 1 }; const r = g.dispatch({ type: 'sell' }); check(r.ok && r.mats.erde === 4 && r.mats.feldstein === 1 && ev.find((e) => e.type === 'sold').mats.erde === 4, 'Waage meldet jede Sorte');
  const load = { erde: 10, lehm: 2 }; autoSell(g, load); const e = ev.find((q) => q.type === 'autoSold'); check(e.mats.erde === 10 && e.mats.lehm === 2 && !Object.keys(load).length, 'Annahme meldet jede Sorte'); }
{ const T = { x: 0, y: 0, z: 0, r: 3, load: {}, cap: 2000, pit: true }, v = { x: 0, y: 0, z: 0, load: { erde: 400, feldstein: 100 } }, R = Object.create(Rails.prototype); R.targets = () => [T]; const kg = R.dump(v, 1e9);
  check(kg === 500 && R.tipped.pit && near(R.tipped.mats.erde, 400) && near(R.tipped.mats.feldstein, 100), 'Lore: Sorten und Ziel für die Meldung bekannt'); }

// ---- loser Fels (A78) ----
const gen = makeGenerator(7), mk = () => new VoxelGrid(gen);
const hollow = (g, x, y, z, R, keep) => { const n = Math.ceil(R / g.vs), c = [x - g.x0, y - g.y0, z - g.z0].map((v) => Math.round(v / g.vs)); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) for (let d = -n; d <= n; d++) if (Math.hypot(a, b, d) * g.vs < R && !keep(a, b, d)) g.setPv(c[0] + a, c[1] + b, c[2] + d, -0.3); return c; };
{ const g = mk(), y = g.heightAt(0, 0) - 4; hollow(g, 0, y, 0, 2.3, (a, b, d) => Math.hypot(a, b, d) <= 2); const L = findLoose(g, 0, y, 1, 0.8); check(L.length === 1 && L[0].pts.length === 33, `freier Block wird gefunden (${L.map((q) => q.pts.length)})`);
  const load = looseLoad(g, L[0], () => 'feldstein'); check(near(load.feldstein, 33 / 27 * LOOSE_PIECE.kg, 0.1), `Menge wie mit der Spitzhacke (${load.feldstein} kg)`); const b = takeLoose(g, L[0]); check(b.i1 - b.i0 === 4 && !g.solid(0, y, 0) && findLoose(g, 0, y, 1, 0.8).length === 0, 'danach ist die Stelle leer'); }
{ const g = mk(), y = g.heightAt(0, 0) - 4; hollow(g, 0, y, 0, 2.3, (a, b, d) => Math.hypot(a, b, d) <= 2 || (a === 0 && d === 0 && b < 0)); const L = findLoose(g, 0, y, 1, 0.8); check(L.length === 1 && L[0].pts.length >= 33, 'steht er nur auf einer dünnen Spitze, fällt er auch'); }
{ const g = mk(), y = g.heightAt(0, 0) - 4; hollow(g, 0, y, 0, 2.3, (a, b, d) => Math.hypot(a, b, d) <= 2 || (Math.abs(a) <= 1 && Math.abs(d) <= 1 && b < 0)); check(findLoose(g, 0, y, 1, 0.8).length === 0, 'auf einem dicken Sockel bleibt er stehen'); }
{ let bad = 0, t = 0; for (let k = 0; k < 40; k++) { const g = mk(), x = -8 + (k * 3.7) % 16, z = -8 + (k * 5.3) % 16, top = g.heightAt(x, z); for (let i = 0; i < 25; i++) { const a = i * 2.4, r = 1.4 * ((i * 0.618) % 1), X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, h = g.raycast(X, top + 1, Z, 0, -1, 0, 9); g.dig(h.x, h.y, h.z, 1.1, 1.4); const t0 = performance.now(); const L = findLoose(g, h.x, h.y, h.z, 1.1); t = Math.max(t, performance.now() - t0); for (const P of L) if (P.pts.length > 6) bad++; } }
  check(bad === 0, `gewöhnliche Gruben: nichts bricht von selbst heraus (${bad})`); check(t < 40, `Suche je Schlag kurz (längste ${t.toFixed(1)} ms)`); }
{ const s = newState(1); let n = 1; const ev = [], g = new Game(s, { insideProperty: () => true, materialAt: () => 'feldstein', loosePieces: () => (n-- > 0 ? [{ x: 1, y: -2, z: 1, load: { feldstein: 70 } }] : []) }); g.on((e) => ev.push(e)); s.tools.push('schaufel'); s.tool = 'schaufel';
  const r = g.dispatch({ type: 'dig', x: 0, y: -2, z: 0 }); check(!r.ok && s.heaps.length === 1 && near(s.heaps[0].load.feldstein, 70) && ev.some((e) => e.type === 'rockFall'), 'schwebender Fels: ein Stoß mit der Schaufel genügt, er liegt als Haufen da'); check(g.dispatch({ type: 'dig', x: 0, y: -2, z: 0 }).reason === 'tooHard', 'fester Fels bleibt zu hart für die Schaufel'); }

// ---- Umriss der Feldsteine (A59) ----
{ let same = 0, all = 0, soft = 0, worst = 0; for (let i = 0; i < 40000; i++) { const x = -14 + (i * 0.7319) % 28, z = -14 + (i * 0.3717) % 28, h = gen.height(x, z), y = h - 0.75 - (i * 0.0137) % 30, b = gen.boulderAt(x, y, z, h), is = gen.materialAt(x, y, z, h) === 'feldstein'; all++; if ((b > 0.5) === is) same++; if (b > 0.05 && b < 0.95) soft++; worst = Math.max(worst, Math.abs(b - gen.boulderAt(x + 0.1, y, z, h))); }
  check(same === all, `Bild und Abbau stimmen überein (${same} von ${all})`); check(soft > 500 && worst < 0.45, `weicher Verlauf statt Kante (größter Sprung auf 10 cm: ${worst.toFixed(2)})`);
  const w = gen.vertexWeights(0, gen.height(0, 0) - 2, 0, 0, 1, 0, gen.height(0, 0)); check(w.length === 12, 'zwölf Werte je Bodenpunkt wie bisher'); }

// ---- Grenzsteine (A70) ----
{ globalThis.BABYLON = globalThis.BABYLON || {}; BABYLON.VertexBuffer = { PositionKind: 'position' }; const { markStones } = await imp('world/buildings.js'); const P = [0, 1, 0, 0, 2, 0, 5, 1, 0, 5, 2, 0], q = { getVerticesData: () => P, setVerticesData() {}, refreshBoundingInfo() {} }, f = markStones([q], [{ x: 0, z: 0, h: 0, y: 0 }, { x: 5, z: 0, h: 0, y: 0 }]);
  check(f((x) => (x === 0 ? -1.5 : 0)) === 1 && P[1] === -0.5 && P[4] === 0.5 && P[7] === 1, 'nur der untergrabene Stein sinkt'); check(f((x) => (x === 0 ? -1.5 : 0)) === 0, 'danach bleibt er ruhig liegen'); check(f(() => -3, [{ x: 5, z: 0.5, r: 1 }]) === 1 && P[1] === -0.5 && P[7] === -2, 'geprüft wird nur, wo gegraben wurde'); }

// ---- Möbel im Laden (A51) ----
{ const { FURNITURE_SOLIDS } = await imp('world/ladenmoebel.js'); check(FURNITURE_SOLIDS.filter((q) => q[4] < 1.6).length === 1, 'nur auf die Schubkarren kann man springen');
  const { Controller } = await imp('player/controller.js'); const c = new Controller({ sample: (x, y) => -y }, [{ minX: -1, maxX: 1, minZ: -0.6, maxZ: 0.6, maxY: 1.0 }]); let stuck = 0;
  for (let k = 0; k < 30; k++) { c.setPos(-0.6 + k * 0.04, 1.02, 0); for (let i = 0; i < 90; i++) c.update(1 / 60, { mx: 0, mz: 1, jump: false }, 4); if (c.z < 1) stuck++; } check(stuck === 0, `auf ein niedriges Möbel gesprungen: man kommt immer wieder weg (${stuck} von 30 hängen)`);
  c.setPos(0, 0, -2); for (let i = 0; i < 90; i++) c.update(1 / 60, { mx: 0, mz: 1, jump: false }, 4); check(c.z < -0.8, 'zu Fuß hält es weiter auf'); }

// ---- Dämmerung (A57) ----
{ const { quietSet } = await imp('render/licht.js'); let n = 0; const c = { _exposure: 1.4, get exposure() { return this._exposure; }, set exposure(v) { n++; this._exposure = v; } }, p = { imageProcessingConfiguration: c, get exposure() { return c.exposure; }, set exposure(v) { c.exposure = v; } };
  quietSet(p, 'exposure', 1.5); check(c.exposure === 1.5 && n === 0, 'Belichtung ändert sich, ohne alle Materialien neu zu prüfen'); quietSet(p, 'exposure', 1); check(n === 1, 'von und zu genau 1 auf dem üblichen Weg'); check(!/ip\.(exposure|contrast) = lk/.test(src('main.js')), 'main.js nutzt nur diesen Weg'); }
done();
