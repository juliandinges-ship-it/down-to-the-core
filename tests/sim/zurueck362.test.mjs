// Rückgängig-Taste beim Bauen: letzter Bauschritt weg, Geld und Band wie vorher
import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { UNDO_MAX } from '../../src/game/zurueck.js';
import { keyLabel } from '../../src/core/input.js';
const W = { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', groundAt: () => 0, solidAt: () => false, depthAt: () => 1, floorY: () => 0 };
const mk = () => { const s = newState(7); s.money = 1e7; s.placed = []; s.items = {}; const g = new Game(s, W), ev = []; g.powerUse = () => ({}); g.on((e) => ev.push(e)); return { s, g, ev }; };
const shape = (s) => JSON.stringify(s.placed.map((p) => [p.t, p.x, p.y, p.z, p.yaw, p.h || 0, p.len ?? null, p.a ?? null, p.n || 1]).sort());
const belt = (n, x = 0, z = 0) => Array.from({ length: n }, (_, i) => ({ item: 'band', x, y: 0, z: z + 2 + i * 4, yaw: 0, h: 0, len: 4 }));
const kg = (s) => [...s.placed, ...s.heaps].reduce((a, p) => a + Object.values(p.load || {}).reduce((x, y) => x + y, 0), 0);
const undo = (o) => o.g.dispatch({ type: 'undoBuild' });
{ const o = mk(); check(undo(o).reason === 'undoNone', 'ohne Gebautes: klare Meldung'); }
{ const o = mk(), e = o.s.money; o.g.dispatch({ type: 'placeMany', pieces: belt(5) }); const mid = o.s.money, r = undo(o); check(mid < e && r.ok && r.n === 5 && !o.s.placed.length && Math.abs(o.s.money - e) < 0.01, `Bandstrecke aus 5 Stücken in einem Schritt weg, ${r.money} € zurück`); }
for (const t of ['generator', 'windrad', 'trichter', 'teiler', 'ofen1', 'lore', 'strommast', 'becherwerk', 'akku']) { const o = mk(), e = o.s.money, r = o.g.dispatch({ type: 'place', item: t, x: 0, y: 0, z: 0, yaw: 0, len: 3 }); if (!r.ok) { check(false, `${t}: ${r.reason}`); continue; } const u = undo(o); check(u.ok && !o.s.placed.length && Math.abs(o.s.money - e) < 0.01, `${t}: weg, voller Preis zurück`); }
for (const t of ['teiler', 'zusammen', 'sieb', 'brecher', 'kiespresse', 'sortierer3', 'ofen2']) { const o = mk(); o.g.dispatch({ type: 'placeMany', pieces: belt(3) }); for (const p of o.s.placed) p.load = { erde: 9 }; const a = shape(o.s), e = o.s.money, r = o.g.dispatch({ type: 'buildIn', item: t, belt: 1, u: 2 }); if (!r.ok) { check(false, `${t}: ${r.reason}`); continue; }
  const u = undo(o); check(u.ok && shape(o.s) === a && Math.abs(o.s.money - e) < 0.01 && Math.abs(kg(o.s) - 27) < 0.02, `${t} eingebaut und zurückgenommen: Band, Geld und Ladung wie vorher`);
  check(undo(o).ok && !o.s.placed.length, '… und danach auch die Bandstrecke davor'); }
{ const o = mk(); o.g.dispatch({ type: 'placeMany', pieces: [{ item: 'gleis', x: 0, y: 0, z: 0, yaw: 0, h: 0, len: 6 }] }); const a = shape(o.s), e = o.s.money, p = o.s.placed[0], keys = JSON.stringify(p), r = o.g.dispatch({ type: 'placeMany', pieces: [{ item: 'gleis', x: 6, y: 0, z: 0, yaw: 0, h: 0, len: 2 }], cuts: [{ p, s: 2 }] });
  const n = o.s.placed.length, u = undo(o); check(r.ok && n === 3 && u.ok && shape(o.s) === a && JSON.stringify(p) === keys && Math.abs(o.s.money - e) < 0.01, 'Weiche zurückgenommen: das alte Gleis ist wieder ein Stück'); }
{ const o = mk(), e = o.s.money; o.g.dispatch({ type: 'place', item: 'leiter', x: 0, y: 0, z: 0, yaw: 0 }); o.g.dispatch({ type: 'ladderUp', index: 0, k: 2 }); const n = o.s.placed[0].n; undo(o); const m = o.s.placed[0].n; undo(o); check(n === 3 && m === 1 && !o.s.placed.length && Math.abs(o.s.money - e) < 0.01, 'Leiter: erst die Verlängerung, dann die Leiter'); }
{ const o = mk(); o.g.dispatch({ type: 'placeMany', pieces: belt(1) }); o.s.placed[0].load = { erde: 12 }; undo(o); check(Math.abs(kg(o.s) - 12) < 0.02 && o.s.heaps.length > 0, 'was auf dem Band lag, liegt danach als Haufen am Boden'); }
{ const o = mk(); o.g.dispatch({ type: 'place', item: 'lore', x: 0, y: 0, z: 0, yaw: 0 }); o.s.placed[0].load = { erde: 5 }; const r = undo(o); o.s.placed[0].load = {}; check(r.reason === 'notEmpty' && undo(o).ok, 'volle Lore bleibt stehen, leer geht es'); }
{ const o = mk(); o.g.dispatch({ type: 'place', item: 'generator', x: 9, y: 0, z: 0, yaw: 0 }); o.g.dispatch({ type: 'placeMany', pieces: belt(2) }); o.g.dispatch({ type: 'unplace', index: 1 }); const n = o.s.placed.length, r = undo(o), same = o.s.placed.length === n; check(r.reason === 'undoChanged' && same && undo(o).ok && !o.s.placed.some((p) => p.t === 'generator'), 'inzwischen verändert: nichts passiert, der Schritt davor geht noch'); }
{ const o = mk(); o.g.dispatch({ type: 'placeMany', pieces: belt(3) }); const r = o.g.dispatch({ type: 'buildIn', item: 'teiler', belt: 1, u: 2 }); r.p.x += 3; const a = shape(o.s); check(undo(o).reason === 'undoChanged' && shape(o.s) === a, 'versetzte Maschine: nichts passiert'); }
{ const o = mk(); o.g.dispatch({ type: 'place', item: 'bagger', x: 0, y: 0, z: 0, yaw: 0 }); const ok = o.s.placed.length === 1; if (ok) o.s.placed[0].u = 3; check(ok && undo(o).reason === 'undoWorks' && o.s.placed.length === 1, 'Tunnelbagger, der schon gegraben hat, bleibt'); }
{ const o = mk(); for (let i = 0; i < 14; i++) o.g.dispatch({ type: 'place', item: 'grubenlampe', x: (i % 5) * 3, y: 0, z: Math.floor(i / 5) * 3, yaw: 0 }); const n0 = o.s.placed.length; let n = 0; while (undo(o).ok) n++; check(n0 === 14 && n === UNDO_MAX && o.s.placed.length === 4, `höchstens ${UNDO_MAX} Schritte`); }
{ const o = mk(); o.s.money = 1; const r = o.g.dispatch({ type: 'place', item: 'generator', x: 0, y: 0, z: 0, yaw: 0 }); check(!r.ok && undo(o).reason === 'undoNone', 'ein gescheiterter Versuch zählt nicht'); }
check(keyLabel('KeyY') === 'Z' && keyLabel('KeyZ') === 'Y' && keyLabel('KeyY', 'en') === 'Y', 'deutsche Tastatur: die Taste heißt Z');
done();
