// 0.5.307: alle Geräte lassen sich versetzen, Inhalt und Einstellungen bleiben; Anzeigegröße
import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { MOVABLE, canMove, MOVE_FULL } from '../../src/game/bauregeln.js';
import { PLACEABLES } from '../../src/data/catalog.js';
import { uiZoom, UI_SIZES } from '../../src/ui/anzeige.js';
const W = { insideProperty: (x) => Math.abs(x) < 60, canBuild: (x) => Math.abs(x) < 60, materialAt: () => 'erde', dig: () => true, floorY: () => 0 };
const mk = () => { const s = newState(1), g = new Game(s, W), ev = []; g.on((e) => ev.push(e)); s.placed = []; s.heaps = []; const put = (item, x, z = 0) => { s.items[item] = 1; const r = g.dispatch({ type: 'place', item, x, y: 0, z, yaw: 0 }); return r.ok ? r.p : r; }; const mv = (p, x, z = 0, y = 0) => g.dispatch({ type: 'moveObj', index: s.placed.indexOf(p), x, y, z, yaw: 1.2 }); return { s, g, ev, put, mv }; };
for (const t of MOVABLE) { const { s, ev, put, mv } = mk(), p = put(t, 0); if (p.reason) { check(false, `${t}: ${p.reason}`); continue; } p.load = { eisenerz: 200, kohle: 30 }; p.sorts = ['kohle']; p.e = 500; p.fuel = 20; const was = JSON.stringify({ l: p.load, s: p.sorts, e: p.e, f: p.fuel }), n = { ...s.items };
  const r = mv(p, 0.5); check(r.ok && p.x === 0.5 && Math.abs(p.yaw - 1.2) < 1e-6, `${t}: ein halber Meter zur Seite geht (${r.reason || 'ok'})`); check(JSON.stringify({ l: p.load, s: p.sorts, e: p.e, f: p.fuel }) === was && s.placed.length === 1 && !s.heaps.length && JSON.stringify(n) === JSON.stringify(s.items), 'Inhalt, Einstellungen, Ladung bleiben; nichts im Lager, nichts am Boden');
  if (t !== 'trichter') { check(mv(p, 0.5 + MOVE_FULL + 1).reason === 'moveFar' && p.x === 0.5, 'gefüllt nicht quer über das Gelände'); check(mv(p, 0.5, 0, -40).reason === 'moveFar', 'auch nicht nach oben oder unten'); } p.load = {}; check(mv(p, -30).ok, 'leer überall hin'); check(mv(p, 70).reason === 'outside', 'nur auf dem Grundstück');
  const q = put('ofen1', -35); check(mv(p, -35).reason && q.x === -35, 'nicht in ein anderes Gerät'); check(ev.some((e) => e.type === 'moved' && e.was.x === 0), 'Ereignis mit altem Platz'); }
{ const { s, put, mv } = mk(), a = put('strommast', 0), j = { t: 'verteiler', m: 1, x: a.x, y: 0, z: 0, yaw: 0 }; s.placed.push(j); check(mv(a, 6).ok && j.x === 6 && !canMove(j), 'der Verteiler am Mast geht mit'); }
{ const { put, mv } = mk(), a = put('windrad', 0), b = put('windrad', 10); check(mv(b, 5).reason === 'windClose' && mv(b, 8).ok && a.x === 0, 'Windräder halten Abstand'); }
{ const { s, g, put } = mk(); for (const t of ['band', 'aufzug', 'leiter', 'tbm']) { const p = put(t, 0); check(!canMove(p) && g.dispatch({ type: 'moveObj', index: s.placed.indexOf(p), x: 1, y: 0, z: 0, yaw: 0 }).reason === 'invalid', `${t} bleibt an seinem Platz`); s.placed = []; } const o = put('ofen1', 0); o.melt = { m: 'eisenerz', kg: 90, left: 5 }; check(g.dispatch({ type: 'moveObj', index: 0, x: 30, y: 0, z: 0, yaw: 0 }).reason === 'moveFar' && g.dispatch({ type: 'moveObj', index: 0, x: 3, y: 0, z: 0, yaw: 0 }).ok && o.melt.kg === 90, 'der Ofen schmilzt weiter'); }
for (const t of MOVABLE) check(PLACEABLES.some((p) => p.id === t), t + ' gibt es');
check(uiZoom(undefined, 1280, 720) === 1 && uiZoom('1.3', 1920, 1080) === 1.3 && uiZoom(1.5, 1024, 600) < 1.12 && uiZoom(0.9, 800, 500) === 0.9 && UI_SIZES.includes(1), 'Anzeige wächst nur so weit, wie alles hineinpasst');
done();
