// 0.5.304: fünf Fehler aus der Suche – Trichter im Stollen, Material beim Abbauen, Bohrkopf, Bauen auf Paletten, falscher Alarm
import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { Builder } from '../../src/game/building.js';
import { Logistics, CART, ports } from '../../src/game/logistics.js';
import { collectIssues, atRails } from '../../src/game/overview.js';
import { ContainerViews } from '../../src/game/containers.js';
import { wearIn, headLeft, repair, fixLeft } from '../../src/game/ausbau.js';
import { PLACEABLES } from '../../src/data/catalog.js';
const W = { insideProperty: () => true, canBuild: () => true, materialAt: () => 'granit', dig: () => true, shaft: () => true, room: () => true, depthAt: () => 10, undermines: () => null, floorY: () => 0 };
const mk = (...items) => { const s = newState(1), g = new Game(s, W); s.conts = []; s.held = null; s.placed = []; s.heaps = []; g.powerUse = () => ({}); for (const i of items) s.items[i] = 1; return { s, g }; };
const put = (g, item, x = 0, z = 0) => { const r = g.dispatch({ type: 'place', item, x, y: 0, z, yaw: 0 }); return r.ok ? g.s.placed.at(-1) : r; };
const kgOf = (s) => { const o = {}; for (const h of s.heaps) for (const m in h.load) o[m] = Math.round((o[m] || 0) + h.load[m]); return o; };
const gridWith = (roof) => ({ sample: (x, y) => (y < 0 || y > roof ? 1 : -1), solid: (x, y) => y < 0 || y > roof, raycast: (x, y, z, dx, dy) => (dy < 0 && y > 0 ? { t: y, x, y: 0, z } : null), heightAt: () => 0, normalAt: () => [0, 1, 0] });
const mkB = (g, roof = 99) => { const B = Object.create(Builder.prototype); return Object.assign(B, { grid: gridWith(roof), game: g, scene: null, objs: [], lifts: () => [] }); };
// 1 Trichter am Gleis unter niedriger Decke
{ const { s, g } = mk(); s.placed.push({ t: 'gleis', x: 0, y: 0, z: 0, yaw: 0, len: 12, h: 0 }); const at = (roof) => { const B = mkB(g, roof), r = B.railSide({ x: -0.4, y: 0, z: 0, n: [0, 1, 0] }, Math.PI / 2, null, -4, 0); return { lg: r.lg, why: B.clashOf({ t: 'trichter', top: 1, x: r.aim.x, y: r.aim.y, z: r.aim.z, yaw: r.yaw, lg: r.lg }) }; };
  check(at(99).lg === CART.hopper && !at(99).why, 'im Freien steht der Trichter so hoch wie bisher'); let last = 9;
  for (const roof of [2.9, 2.45, 2.2, 2]) { const q = at(roof); check(!q.why, `Decke ${roof} m: Trichter lässt sich bauen (Höhe ${q.lg} m)`); check(q.lg <= last, 'niedrigere Decke, nie höher'); last = q.lg; }
  const lore = { t: 'lore', x: 0, y: 0, z: 0, yaw: 0, load: {} }; s.placed.push(lore); const L = new Logistics(g, () => []); for (const lg of [0, ...CART.lifts]) { const B = mkB(g), r = B.railSide({ x: -0.4, y: 0, z: 0, n: [0, 1, 0] }, Math.PI / 2, null, -4, 0), h = { t: 'trichter', x: r.aim.x, y: lg + 0.02, z: 0, yaw: r.yaw, top: 1, lg, load: { erde: 50 } }; s.placed.push(h); const T = L.targetOf(h, L.nodes()); check(T && T.node === lore, `Höhe ${lg} m füllt die Lore`); s.placed.pop(); } }
// 2 beim Abbauen geht nichts verloren
{ const { s, g } = mk('ofen1'), p = put(g, 'ofen1'); p.load = { eisenerz: 50 }; p.melt = { m: 'eisenerz', kg: 200, left: 10 }; g.dispatch({ type: 'unplace', index: 0 }); check(kgOf(s).eisenerz === 250, 'Ofen: auch das Erz in der Schmelze liegt danach da'); }
{ const { s, g } = mk('aufzug'), p = put(g, 'aufzug'); p.load = { erde: 100 }; p.load2 = { kohle: 80, erde: 20 }; g.dispatch({ type: 'unplace', index: 0 }); const k = kgOf(s); check(k.erde === 120 && k.kohle === 80, 'Aufzug: Ladung beider Körbe'); }
// 3 Bohrmaschine abbauen ist keine Gratis-Reparatur
{ const { s, g } = mk('tbm'), p = put(g, 'tbm'); s.bore.stage = 8; g.shaftOf(p); const sh = s.shafts[0]; sh.bottom = p.y = p.oy - 451; wearIn(p, 451); const at = p.srv.at, d = at - 1; sh.bottom = p.y = p.oy - d; p.fix = { eisenbarren: 5, nickelbarren: 50 }; const left = headLeft(p, d), need = JSON.stringify(fixLeft(p));
  g.dispatch({ type: 'unplace', index: 0 }); check(!s.placed.length && s.shafts.length === 1, 'Maschine verkauft, Schacht bleibt'); const s2 = JSON.parse(JSON.stringify(s)); check(s2.shafts[0].head.srv.at === at, 'Zustand übersteht das Speichern');
  s.items.tbm = 1; const q = put(g, 'tbm'); g.shaftOf(q); check(q !== p && Math.abs(q.oy - q.y - d) < 1e-6, 'macht unten weiter'); check(q.srv && headLeft(q, d) === left && left < 0.1, 'der Kopf ist so abgenutzt wie vorher'); check(JSON.stringify(fixLeft(q)) === need && q.fix.nickelbarren === 50, 'gebrachte Barren und Nickel sind noch da'); check(!s.shafts[0].head, 'nur einmal übernommen');
  repair(q, d); check(q.ni === 3, 'Nickelstahl wirkt'); g.dispatch({ type: 'unplace', index: 0 }); const r = put(g, 'tbm'); g.shaftOf(r); check(r.ni === 3, 'Nickelstahl bleibt beim Umsetzen'); g.dispatch({ type: 'unplace', index: 0 }); const n = put(g, 'tbm', 40, 0); g.shaftOf(n); check(!n.srv && n.ni === undefined, 'ein neuer Schacht beginnt neu'); }
// 4 nicht auf Paletten, Karren und Eimern bauen
{ const { s, g } = mk(), B = mkB(g), solo = PLACEABLES.filter((p) => ['generator', 'bleispeicher', 'ofen1', 'sieb', 'brecher', 'trichter', 'pumpe'].includes(p.id)); check(solo.length === 7, '7 Geräte');
  const why = (t, x = 0) => B.clashOf({ t, x, y: 0.02, z: 0, yaw: 0, top: 1 });
  for (const it of solo) { s.heaps = []; s.conts = []; const free = why(it.id); check(!free, `${it.id}: freier Platz geht (${free})`); s.heaps = [{ id: 1, x: 0.1, y: 0, z: 0.1, yaw: 0, pal: 1, load: { bleibarren: 100 } }]; check(why(it.id) === 'thingThere', `${it.id}: nicht auf eine Palette`); check(!why(it.id, 5), 'daneben geht es');
    s.heaps = [{ id: 1, x: 0.1, y: 0, z: 0.1, load: { erde: 100 } }]; check(why(it.id) !== 'thingThere', 'lose Haufen stören nicht'); s.heaps = []; for (const id of ['schubkarre', 'eimer']) { s.conts = [{ uid: 1, id, where: 'world', x: 0.1, y: 0, z: 0.1, yaw: 0, load: {} }]; check(why(it.id) === 'thingThere', `${it.id}: nicht auf ${id}`); s.conts[0].where = 'held'; check(!why(it.id), 'in der Hand stört nichts'); s.conts[0].where = 'world'; s.conts[0].y = -6; check(!why(it.id), 'ein Stockwerk tiefer stört nichts'); } }
  s.conts = [{ uid: 1, id: 'schubkarre', where: 'world', x: 0, y: 0, z: 0, yaw: 0, load: {} }]; for (const t of ['band', 'gleis', 'leiter']) check(B.clashOf({ t, x: 0, y: 0, z: 0, yaw: 0, len: 2, h: 0 }) !== 'thingThere', `${t} bleibt frei baubar`); }
// 5 kein falscher Alarm beim Trichter über dem Gleis
{ const { s, g } = mk(), G = { t: 'gleis', x: 0, y: 0, z: 0, yaw: 0, len: 12, h: 0 }; s.placed.push(G); const B = mkB(g), L = new Logistics(g, () => []), r = B.railSide({ x: -0.4, y: 0, z: 0, n: [0, 1, 0] }, Math.PI / 2, null, -4, 0);
  for (const lg of [0, ...CART.lifts]) { const h = { t: 'trichter', x: r.aim.x, y: lg + 0.02, z: 0, yaw: r.yaw, top: 1, lg, load: { erde: 50 } }; s.placed = [G, h]; const kinds = () => collectIssues(g, L).filter((q) => q.p === h).map((q) => q.kind); check(!kinds().includes('noOutput') && atRails(L, s.placed, h), `Höhe ${lg} m: wartet auf eine Lore, keine Warnung`);
    s.placed = [h]; check(kinds().includes('noOutput'), 'ohne Gleis wird gewarnt'); const o = ports(h).out; s.placed = [{ ...G, x: o.x + 3 }, h]; check(kinds().includes('noOutput'), 'Gleis zu weit weg: Warnung'); } }
// Zugabe: eine Schubkarre auf der Bühne fällt, wenn der Aufzug weg ist
{ const { s, g } = mk(), c = { uid: 1, id: 'schubkarre', where: 'world', x: 0, y: 0, z: 0, yaw: 0, load: { erde: 40 } }; s.conts = [c]; const V = Object.create(ContainerViews.prototype), node = { root: { position: { set() {} }, rotation: {} } }; Object.assign(V, { game: g, col: [], floors: [{ x: 0, z: 0, y: 0, yaw: 0, half: 1.2 }], grid: { heightAt: () => 0, raycast: (x, y, z, dx, dy, dz, max) => (y + 6.8 <= max ? { y: -6.8 } : null) } });
  const v = { model: node, barrow: true, collider: null }, me = { x: 1, y: 0, z: 1 }, run = (t) => { for (let i = 0; i < t * 60; i++) V.fall(c, v, 1 / 60, me); }; run(1); check(c.y === 0, 'auf der Bühne bleibt sie stehen'); V.floors = []; run(3); check(Math.abs(c.y + 6.8) < 1e-6 && c.load.erde === 40, 'ohne Bühne fällt sie auf den Grund, Ladung bleibt'); c.y = 0.4; V.grid.raycast = () => ({ y: 0 }); run(1); check(c.y === 0.4, 'kleine Unebenheit: nichts passiert'); }
done();
