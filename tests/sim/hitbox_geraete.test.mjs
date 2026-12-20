// 0.5.194: Hitboxen aller Geräte: Höhe, gedrehte Rechtecke nach Modellmaß, Lücken geschlossen
import { check, done } from './_helpers.mjs';
const { Controller } = await import('../../src/player/controller.js');
const { HIT, deviceHit, MIN_TOP, FOOT_BELOW } = await import('../../src/game/hitbox.js');
const { PLACEABLES } = await import('../../src/data/catalog.js');
const { baggerColliders } = await import('../../src/game/building.js');

const top = (crouch = false) => (crouch ? 0.98 : 1.66);
const blocked = (col, x, y, z) => Controller.prototype.blockedColliders.call({ radius: 0.3, col, ignoreCol: null, top: () => top() }, x, y, z);
const dev = (t, extra = {}) => ({ t, x: 0, y: 0, z: 0, yaw: 0, ...extra });

// --- Höhe ---
const gen = [deviceHit(dev('generator'))];
check(blocked(gen, 0.7, 0, 0), 'Generator blockt auf Bodenhöhe');
check(!blocked(gen, 0.7, -30, 0), 'Generator blockt nicht im Tunnel 30 m darunter');
check(!blocked(gen, 0.7, 10, 0), 'Generator blockt nicht auf einer Plattform 10 m darüber');
check(blocked(gen, 0.7, 0.5, 0), 'Generator: man springt nicht darüber (mind. 1,7 m hoch)');
const pumpe = [deviceHit(dev('pumpe', { y: -40 }))];
check(!blocked(pumpe, 0.4, 0, 0), 'Pumpe tief im Schacht (−40 m) blockt oben nichts');
check(blocked(pumpe, 0.4, -40, 0), 'Pumpe blockt auf ihrer eigenen Höhe');
check(!blocked([deviceHit(dev('windrad'))], 0.3, 12, 0) && blocked([deviceHit(dev('windrad'))], 0.5, 3, 0), 'Windrad: Turm blockt unten, nicht über dem Turm');
const lager = [deviceHit(dev('lager'))]; check(blocked(lager, 1.6, 0.5, 0) && !blocked(lager, 1.6, 3.5, 0), 'Silo blockt bis zum Rand, oben auf dem Gitter frei');
// Bäume/Felsen/Behälter mit Höhe
check(!blocked([{ x: 0, z: 0, r: 0.35, minY: -0.5, maxY: 8 }], 0.3, -20, 0), 'Baum blockt nicht im Tunnel darunter');

// --- Rechtecke ---
const long = [deviceHit(dev('sieb'))]; // x −0,68…1,06 / z ±0,9
check(blocked(long, 1.2, 0, 0) && !blocked(long, 1.6, 0, 0), 'Sieb: auf der langen Seite (+x) bis ~1,0 m fest, danach frei');
check(blocked(long, 0, 0, 1.05) && !blocked(long, 0, 0, 1.4), 'Sieb: in z bis ~0,9 m fest');
const rot = [deviceHit(dev('sieb', { yaw: Math.PI / 2 }))];
check(blocked(rot, 0, 0, -1.2) !== blocked(rot, 1.2, 0, 0) || blocked(rot, 0, 0, -1.2), 'Sieb gedreht um 90°: lange Seite zeigt jetzt nach −z');
check(blocked(rot, 0, 0, -1.2) && !blocked(rot, 1.2, 0, 0), 'Sieb 90°: bei x = +1,2 frei, bei z = −1,2 fest');
const solar = [deviceHit(dev('solar'))]; check(blocked(solar, 1.1, 0, 0) && !blocked(solar, 1.6, 0, 0), 'Solar: Breite ±0,96 m wird abgedeckt');
const geo = [deviceHit(dev('geothermie'))]; check(blocked(geo, -2.9, 0, 0) && blocked(geo, 2.5, 0, 0) && !blocked(geo, 0, 0, 1.7), 'Geothermie: ganze Länge −2,8…2,4 m fest');
check(blocked([deviceHit(dev('trichter'))], 0.95, 0, 0) && blocked([deviceHit(dev('teiler'))], 0, 0, 1.0) && blocked([deviceHit(dev('ofen1'))], 0, 0, 1.4), 'Trichter, Teiler, Ofen 1 decken ihre Modell-Kanten ab');

// --- jedes Gerät hat eine Hitbox oder ist bewusst ohne (Band-/Fahr-/Sonderfälle) ---
// steilband: eigene Hitbox (steilColliders), getestet in hitbox_steilband.test.mjs
const ohne = new Set(['leiter', 'grubenlampe', 'gleis', 'gleis_kurve', 'lore', 'lore_gross', 'lok', 'band', 'steilband', 'schwerband', 'bagger', 'srad_a', 'srad_b', 'tbm', 'eimerzug', 'elektrokran', 'becherwerk', 'aufzug']);
const fehl = PLACEABLES.filter((p) => !p.hidden && !HIT[p.id] && !ohne.has(p.id)).map((p) => p.id);
check(fehl.length === 0, 'jedes Gerät hat eine Hitbox oder steht bewusst auf der Ausnahmeliste (fehlt: ' + fehl.join(',') + ')');
check(Object.values(HIT).every((d) => d.h > 0 && (d.box ? d.box[0] < d.box[1] && d.box[2] < d.box[3] : d.r > 0)), 'alle Maße gültig');
check(deviceHit(dev('baustrahler')) !== null, 'Baustrahler hat jetzt eine Hitbox');

// --- Bagger: Heck bleibt mit Absicht frei (Bedienstelle), Bug und Seiten sind fest ---
const bg = baggerColliders({ x: 0, z: 0, y: 0, yaw: 0 });
check(blocked(bg, 0.75, 0, 2.3) && blocked(bg, 1.3, 0, 0) && !blocked(bg, 0.75, 0, -2.2), 'Bagger: Bug und Seiten fest, Heck frei (Bedienweite)');
// --- TBM: Mast hinter der Trommel ist fest ---
const tbmCols = [{ obb: true, x: 0, z: 0, c: 1, s: 0, x0: -2.38, x1: -0.37, z0: -0.33, z1: 0.25, minY: -0.5, maxY: 4.9, prop: true }];
check(blocked(tbmCols, -1.4, 0, 0) && !blocked(tbmCols, -1.4, 0, 1.0), 'TBM-Mast: fest, daneben frei');
done();
