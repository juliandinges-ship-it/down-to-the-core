// 0.5.251: nichts steht mehr ineinander, Gebäude, Waage und Eingänge bleiben frei (Julian: Variante B)
import { check, done } from './_helpers.mjs';
const { buildClash, zoneOf, roomAbove, bodyOf, shapesHit, ZONES } = await import('../../src/game/bauregeln.js');
const { HIT } = await import('../../src/game/hitbox.js');
const { ports } = await import('../../src/game/logistics.js');
const { LAYOUT } = await import('../../src/world/generator.js');
const { Game, newState } = await import('../../src/game/game.js');
const { shopSolidsWorld, SHOP_WARES } = await import('../../src/world/buildings.js');
const { partsOf } = await import('../../src/game/schacht.js');
const at = (t, x, z, o = {}) => ({ t, x, y: 0, z, yaw: 0, ...(t === 'trichter' || t === 'lager' ? { top: 1 } : {}), ...o });
const why = (p, placed = [], o) => (buildClash(p, placed, o) || {}).reason || 'frei';
const types = [...Object.keys(HIT), 'aufzug', 'bagger', 'eimerzug', 'becherwerk'];
// --- jedes Paar: übereinander geht nicht, mit Abstand schon, nebeneinander ohne Lücke auch
let inside = 0, apart = 0, n = 0, tight = 0;
for (const a of types) for (const b of types) { n++; const A = at(a, 0, 0); if (why(at(b, 0.5, 0), [A]) === 'overlap') inside++; if (why(at(b, 0, -9), [A]) === 'frei') apart++;
  let d = 0; while (d < 9 && why(at(b, 0, -d), [A]) !== 'frei') d += 0.05; if (d < 5.6) tight++; }
check(apart === n && tight === n, `${n} Paare: mit Abstand immer frei`);
const miss = []; for (const a of types) for (const b of types) if (why(at(b, 0.5, 0), [at(a, 0, 0)]) !== 'overlap') miss.push([a, b]);
// möglich bleibt nur, was sich wirklich nicht berührt: unter dem hängenden Eimer, unter dem Silo auf Stützen, dünne Masten nebeneinander
const thin = new Set(['verteiler', 'strommast', 'baustrahler']); check(inside === n - miss.length && miss.every((m) => m.includes('eimerzug') || m.includes('lager') || m.every((t) => thin.has(t))), `ineinander gesperrt: ${inside} von ${n} Paaren, der Rest berührt sich nicht`);
check(!miss.some(([a, b]) => a === b && !thin.has(a) && a !== 'eimerzug'), 'gleiche Maschinen nie ineinander');
check(why(at('ofen1', 0, 2.55), [at('ofen1', 0, 0)]) === 'frei' && why(at('solar', 1.95, 0), [at('solar', 0, 0)]) === 'frei', 'dicht nebeneinander ist erlaubt (Öfen, Solarmodule)');
check(why(at('ofen3', 0, 0, { y: -9 }), [at('ofen3', 0, 0)]) === 'frei', 'untereinander in verschiedener Tiefe stört nicht');
check(why(at('lager', 0, 0), [at('trichter', 0, 0)]) === 'frei' && why(at('leiter', 0, 0), [at('ofen1', 0, 0)]) === 'frei', 'Trichter unter dem Silo und Leiter an der Maschine gehen weiter');
// --- Bänder: docken ja, hindurch nein
const line = (x, z0, z1) => { const o = []; for (let z = z0; z < z1 - 1e-6; z += 2) o.push(at('band', x, z + 1, { len: 2 })); return o; };
const lay = (belts, dev) => belts.map((b) => why(b, [dev], { more: belts })).find((r) => r !== 'frei') || 'frei';
for (const t of ['ofen1', 'ofen2', 'ofen3', 'brecher', 'kiespresse']) { const D = at(t, 0, 0), P = ports(D); check(lay(line(0, P.in.z - 6, P.in.z), D) === 'frei' && lay(line(0, P.out.z, P.out.z + 6), D) === 'frei' && lay(line(0, -6, 6), D) === 'overlap', `${t}: Bänder an Ein- und Ausgang ja, mitten hindurch nein`);
  check(why(D, [...line(0, P.in.z - 6, P.in.z), ...line(0, P.out.z, P.out.z + 6)]) === 'frei' && why(D, line(0, -6, 6)) === 'overlap', `${t}: auf ein durchgehendes Band stellen geht nicht, zwischen zwei Bänder schon`); }
{ const G = at('generator', 0, 0); check(lay(line(0, -6.8, -0.8), G) === 'frei' && lay(line(0.1, -6, 6), G) === 'overlap', 'Generator: Kohleband ja, hindurch nein'); }
for (const t of ['akku', 'pumpe', 'verteiler', 'strommast', 'solar']) check(lay(line(0, -6, 6), at(t, 0, 0)) === 'overlap' && lay(line(1.5, -6, 6), at(t, 0, 0)) === 'frei', `${t}: Band daneben ja, hindurch nein`);
for (const t of ['sieb', 'teiler', 'sortierer2', 'sortierer3']) check(lay(line(0, -6, 6), at(t, 0, 0)) === 'overlap' && why(at(t, 0, 0), line(0, -6, 6)) === 'frei', `${t}: kein Band mitten hindurch (0.5.273), über ein liegendes Band stellen geht wie bisher`);
for (const t of ['trichter', 'lager', 'zusammen']) check(lay(line(0, -6, 6), at(t, 0, 0)) === 'frei', `${t}: steht wie bisher am oder über dem Band`);
check(lay([at('band', 0, 0, { len: 12 })], at('generator', 0.1, 1.3)) === 'overlap', 'auch lange Bandstücke laufen durch keine Maschine');
{ const b = []; for (let i = 0; i < 4; i++) b.push(at('band', (i * 2 + 1) * 0.707, (i * 2 + 1) * 0.707, { yaw: Math.PI / 4, len: 2 })); check(lay(b, at('lager', 0, 0)) === 'frei', 'vom Silo geht ein Band in jede Richtung weg, auch schräg'); }
// --- Sperrzonen
const Z = { Ladentür: [31.2, 17], 'im Laden': [35, 17], Speicherpult: [28.6, 19.4], Startpunkt: [27.2, 17], Waage: [29.7, -3.3], Halle: [40, -1], Annahme: [LAYOUT.sellPit.x, LAYOUT.sellPit.z], 'Loren-Annahme': [LAYOUT.cartPit.x, LAYOUT.cartPit.z], Preistafel: [30.5, -6.7] };
for (const [name, [x, z]] of Object.entries(Z)) check(['generator', 'ofen3', 'trichter', 'verteiler', 'windrad', 'lager'].every((t) => why(at(t, x, z)) === 'keepClear'), name + ' bleibt frei');
check(shopSolidsWorld().every((c) => zoneOf(at('verteiler', (c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2))), 'die Laden-Zone deckt jede Wand und jedes Möbel ab'); void SHOP_WARES;
check(why(at('generator', 20, 0)) === 'frei' && why(at('ofen3', 24, 6)) === 'frei' && why(at('windrad', 100, 60)) === 'frei', 'Weg und Umland bleiben bebaubar');
const P = LAYOUT.sellPit; check(['band', 'gleis'].every((t) => why({ t, x: P.x - 1.8, y: 0, z: P.z, yaw: Math.PI / 2, len: 2 }) === 'frei'), 'Band und Gleis dürfen zur Annahme');
check(why(at('trichter', P.x - 2.7, P.z, { yaw: Math.PI / 2 })) === 'frei', 'ein Trichter darf direkt neben der Annahme stehen');
check(why({ t: 'band', x: 40, y: 0, z: 5.5, yaw: 0, len: 4 }) === 'keepClear' && why({ t: 'gleis', x: 30, y: 0, z: 17, yaw: Math.PI / 2, len: 4 }) === 'keepClear', 'kein Band durch die Hallenwand, kein Gleis durch den Laden');
check(ZONES.every((q) => q.f.r !== undefined || (q.f.x1 > q.f.x0 && q.f.z1 > q.f.z0)) && ZONES.every((q) => q.id === 'x' || !shapesHit(q.f, { x: 0, z: 0, c: 1, s: 0, x0: -24, x1: 24, z0: -24, z1: 24, y0: -1, y1: 1 })), 'keine Zone ragt in das Grundstück, auch nicht in das größte');
// --- Schacht: Platz für Bunker und Verteiler, Gitter frei
{ const T = at('tbm', 0, 0, { ox: 0, oy: 0, oz: 0 }), sh = { id: 1, x: 0, z: 0, yaw: 0, top: 0, bottom: -60, lb: -50, soles: [40] }; const parts = partsOf(sh).filter((q) => !q.sole);
  check(parts.every((q) => why(at('generator', q.x, q.z), [T]) === 'overlap'), 'der Platz für Bunker und Verteiler am Schacht wird freigehalten');
  check(why(at('generator', 0, -3.2), [], { shafts: [sh] }) === 'keepClear' && why(at('generator', 0, -6), [], { shafts: [sh] }) === 'frei', 'vor dem Gitter des Schachtaufzugs bleibt es frei'); }
// --- Decke
const tunnel = (h) => (x, y) => y < 0 || y > h; check(!roomAbove(at('lager', 0, 0), tunnel(2.8)) && roomAbove(at('trichter', 0, 0), tunnel(2.8)) && roomAbove(at('lager', 0, 0), tunnel(9)), 'ein Silo passt nicht in eine 2,8 m hohe Sohle, ein Trichter schon');
// --- im Spielkern: gesperrt kostet nichts, Bestehendes bleibt und lässt sich abbauen
{ const s = newState(1); s.items.ofen1 = 3; const g = new Game(s, { insideProperty: () => true, canBuild: () => true }); const put = (x, z) => g.dispatch({ type: 'place', item: 'ofen1', x, y: 0, z, yaw: 0 });
  check(put(0, 0).ok && !put(0, 1).ok && !put(40, -1).ok && s.items.ofen1 === 2, 'abgelehnt: Teil bleibt im Lager');
  s.placed.push(at('ofen1', 0, 0.6), at('ofen1', 40, -1)); check(g.dispatch({ type: 'unplace', index: 1 }).ok && g.dispatch({ type: 'unplace', index: 1 }).ok && s.placed.length === 1, 'was früher ineinander oder in der Halle gebaut wurde, bleibt und lässt sich abbauen'); }
// --- Rechenzeit
{ const big = []; for (let i = 0; i < 150; i++) big.push(at('band', -20 + (i % 20) * 2, -10 + Math.floor(i / 20) * 2, { yaw: Math.PI / 2, len: 2 }), at('generator', -20 + (i % 20) * 2, 20 + Math.floor(i / 20) * 2)); const t0 = performance.now(); for (let i = 0; i < 300; i++) buildClash(at('ofen3', i / 30, 5), big); const ms = (performance.now() - t0) / 300; check(ms < 1, `Prüfung bei 300 Teilen: ${ms.toFixed(2)} ms`); }
done();
