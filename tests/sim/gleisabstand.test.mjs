// 0.5.230: Auf Gleisen stehen nur Loren und Loks; Geräte halten Abstand, Trichter und Bänder docken seitlich an
import { check, done } from './_helpers.mjs';
const { onRails, railObstacle, besideTrack, footprint } = await import('../../src/game/gleisabstand.js');
const { PLACEABLES } = await import('../../src/data/catalog.js');
const { Builder } = await import('../../src/game/building.js');
const { Game, newState } = await import('../../src/game/game.js');
const { Logistics } = await import('../../src/game/logistics.js');
const { isTrack, isVehicle } = await import('../../src/game/rails.js');
const G = { t: 'gleis', x: 0, y: 0, z: 0, yaw: 0, len: 8, h: 0 }, K = { t: 'gleis_kurve', x: 0, y: 0, z: 8, yaw: 0, r: 3, a: Math.PI / 2, h: 0 };
const P = [G, K], at = (t, x, z, o = {}) => ({ t, x, y: 0, z, yaw: 0, top: 1, ...o });

// jedes Gerät aus dem Katalog mitten auf dem Gleis wird abgelehnt
const skip = new Set(['gleis', 'gleis_kurve', 'lore', 'lore_gross', 'lok', 'srad_a', 'srad_b', 'lager', 'eimerzug', 'elektrokran']);
for (const it of PLACEABLES) { if (skip.has(it.id)) continue; const t = ['steilband', 'schwerband'].includes(it.id) ? 'band' : it.id;
  check(onRails(at(t, 0, 4, { yaw: 0.5 }), P), `${it.id}: nicht auf dem Gleis`); if (!onRails(at(t, 4.5, 3), P)) continue; check(false, `${it.id}: 4,5 m daneben müsste gehen`); }
check(onRails(at('verteiler', 0.6, 4), P) && onRails(at('verteiler', -1.0, 4), P) && !onRails(at('verteiler', 1.15, 4), P), 'Verteiler: ab gut 1,1 m neben der Gleismitte');
const c = { x: 3 - 3 * Math.cos(0.8), z: 8 + 3 * Math.sin(0.8) };
check(onRails(at('verteiler', c.x, c.z), P), 'Verteiler: auch nicht in der Kurve (Julians Bild)');
check(!onRails(at('verteiler', 0, 4, { m: 1 }), P), 'Verteiler am Mast: der Mast zählt, nicht der Kasten');
check(!onRails(at('grubenlampe', 0, 4, { y: 2.2 }), P) && !onRails(at('leiter', 0, 4, { y: -5 }), P), 'Lampe an der Decke, Leiter im Stollen darunter: erlaubt');
check(!onRails(at('lager', 0, 4), P) && onRails(at('lager', 0.6, 4), P), 'Silo steht mittig über dem Gleis, aber nicht mit den Pfosten darauf');
check(!onRails(at('band', 0, 4, { yaw: Math.PI / 2, len: 6, y: 1.4 }), P) && onRails(at('band', 0, 4, { yaw: Math.PI / 2, len: 6 }), P), 'Band hoch darüber erlaubt, am Boden quer nicht');
// Gleis durch vorhandene Geräte
check(railObstacle(G, [at('verteiler', 0.3, 4)]) !== null && railObstacle(G, [at('verteiler', 1.3, 4)]) === null, 'Gleis lässt sich nicht durch einen Verteiler legen');
check(railObstacle(G, [at('lore', 0, 4), { ...G, z: 1 }]) === null, 'Loren und andere Gleise stören nicht');
// Trichter: seitlich in Kippweite, am Gleisende dicht davor
for (const yaw of [0, 0.4, 1.2, 2.9]) { const q = besideTrack(at('trichter', 0.1, 4, { yaw }), P, { x: 3, z: 4 }), d = q ? Math.hypot(q.x, 0) : 9;
  check(q && q.x > 0 && !onRails(q, P) && d < 1.8, `Trichter aufs Gleis gezielt: rückt ${d.toFixed(2)} m daneben (Lore kippt bis 1,8 m)`); }
{ const E = [{ ...G }], h = at('trichter', 0, 8.8); check(!onRails(h, E) && Math.hypot(0, 8.8 - 7.1) < 1.8, 'Trichter am Prellbock: nah genug zum Kippen'); check(onRails(h, P), '… aber nicht, wenn das Gleis dort weitergeht'); }
// Spiel: place wird abgelehnt, nichts verloren; Altbestand bleibt
{ const s = newState(1); s.items.verteiler = 2; s.items.gleis = 20; const g = new Game(s, { insideProperty: () => true });
  const put = (o) => g.dispatch({ type: 'place', y: 0, yaw: 0, h: 0, ...o });
  check(put({ item: 'gleis', x: 0, z: 0, len: 8 }).ok, 'Gleis gelegt');
  const r = put({ item: 'verteiler', x: 0.2, z: 4 }); check(!r.ok && r.reason === 'onRails' && s.items.verteiler === 2, 'Verteiler aufs Gleis: abgelehnt, bleibt im Lager');
  check(put({ item: 'verteiler', x: 1.4, z: 4 }).ok, 'daneben: gebaut');
  const r2 = put({ item: 'gleis', x: 1.4, z: 2, len: 4 }); check(!r2.ok && r2.reason === 'railWay', 'Gleis durch den Verteiler: abgelehnt'); }
// Band: endet neben dem Gleis und findet die Lore
for (const heavy of [false, true]) for (const [sx, sz] of [[6, 4], [5, 7], [-6, 3]]) {
  const s = newState(1), lore = { t: 'lore', id: 1, cp: [], load: {}, x: 0, y: 0, z: 4, yaw: 0 }; s.placed.push({ ...G }, lore);
  const flat = { solid: (x, y) => y < 0, raycast: (x, y, z, a, b, cc, max) => (y >= 0 && y <= max ? { y: 0 } : null) };
  const b = Object.create(Builder.prototype); Object.assign(b, { game: { s }, grid: flat, logi: null });
  const plan = b.planBelt({ x: sx, y: 0, z: sz }, { x: 0, y: 0, z: 4 }, heavy);
  const ok = plan.pieces && plan.dock === 'gleis' && plan.pieces.every((p) => !onRails({ ...p, heavy }, s.placed)), d = plan.end ? Math.hypot(plan.end.x, plan.end.z - 4) : 9;
  check(ok && d < 1.0, `${heavy ? 'Schwerlastband' : 'Band'} von (${sx}, ${sz}): endet ${d.toFixed(2)} m vor der Lorenmitte (Reichweite 1,0 m)`); }
done();
