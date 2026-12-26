// 0.5.289: Rohstoffankauf in der Mitte, Minenbedarf daneben, zweite Annahme für Loren – auch in alten Spielständen
import { check, done } from './_helpers.mjs';
import { Game, newState, normalizeState } from '../../src/game/game.js';
import { Logistics, ports } from '../../src/game/logistics.js';
import { LAYOUT, PROPERTY_LEVELS } from '../../src/world/generator.js';
import { zoneOf, zoneAt, ZONES } from '../../src/game/bauregeln.js';
import { moveSite } from '../../src/game/umzug.js';
const L = LAYOUT, W = { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true, floorY: () => 0, sellPit: { x: L.sellPit.x, y: 0, z: L.sellPit.z }, cartPit: { x: L.cartPit.x, y: 0, z: L.cartPit.z } };
check(L.sellPit.x - 16 <= 11.01 && Math.abs(L.sellPit.z) < 3, 'die Annahme liegt mittig, 11 m vor dem Grundstück'); check(L.sellPit.x - L.sellPit.half > PROPERTY_LEVELS[3].x1 && L.cartPit.x - L.cartPit.half > PROPERTY_LEVELS[3].x1, 'beide Annahmen liegen außerhalb des größten Grundstücks');
{ const B = ZONES.filter((z) => z.all && z.f.r === undefined), id = (z) => (['shop', 'shopDoor', 'save'].includes(z.id) ? 'laden' : 'ankauf'); let hit = 0; for (const a of B) for (const b of B) if (id(a) === 'laden' && id(b) === 'ankauf' && a.f.x0 < b.f.x1 && a.f.x1 > b.f.x0 && a.f.z0 < b.f.z1 && a.f.z1 > b.f.z0) hit++; check(!hit, 'Laden und Ankauf überschneiden sich nicht'); }
// neue Spiele ziehen nicht um
{ const s = newState(3), g = new Game(s, W); check(moveSite(g) === null, 'neues Spiel: nichts zu tun'); check(g.pits.length === 2 && g.pit === g.pits[0], 'das Spiel kennt zwei Annahmen');
  const lo = new Logistics(g, () => []); g.pits[0].load.erde = 100; g.pits[1].load.erde = 50; for (let i = 0; i < 25; i++) lo.tick(0.1); check(Math.abs(s.stats.soldKg - 150) < 0.01 && !Object.keys(g.pits[1].load).length, 'beide verkaufen');
  s.carry.erde = 10; check(g.dispatch({ type: 'dumpInto', pit: true, n: 1 }).ok && g.pits[1].load.erde === 10, 'von Hand auskippen geht auch an der Loren-Annahme');
  check(g.pitNear(30, -10) === g.pits[1] && g.pitNear(26, 0) === g.pits[0], 'die nähere Annahme zählt'); }
// alter Spielstand
{ const s = newState(3); delete s.site; let id = 1; const at = (t, x, z, o = {}) => ({ t, x, y: 0, z, yaw: 0, id: id++, ...o });
  s.placed.push(at('generator', 40, 0), at('generator', 5, 5), at('band', 34, -11.4, { yaw: Math.PI / 2, len: 4 }), at('band', 28.3, -11.4, { yaw: Math.PI / 2, len: 4 }), at('verteiler', 35, 17), at('lore', 38, 0, { cp: [], load: { kohle: 100 } }), at('generator', 60, 0));
  s.heaps = [{ id: 1, x: 40, y: 0, z: 1, load: { erde: 100 } }, { id: 2, x: 0, y: 0, z: 0, load: { erde: 5 } }]; s.nextHeap = 3; s.conts.push({ uid: 99, id: 'schubkarre', where: 'world', x: 36, y: 0, z: 17, yaw: 0, load: { erde: 7 } });
  normalizeState(s); const g = new Game(s, W), m0 = s.money, g0 = s.items.generator || 0, R = moveSite(g);
  check(R && R.n === 3, 'drei Teile standen im Weg (' + (R && R.n) + ')'); check(s.items.generator === g0 + 1 && s.items.verteiler >= 1 && s.items.lore >= 1, 'sie liegen wieder im Lager'); check(s.placed.length === 4 && s.placed.every((p) => !zoneOf(p, [])), 'alles andere steht noch, nichts mehr im Weg');
  const b = s.placed.find((p) => p.t === 'band' && p.x < 30), o = ports(b).out, lo = new Logistics(g, () => []); check(Math.hypot(o.x - L.cartPit.x, o.z - L.cartPit.z) < 2 && lo.targetOf(b, lo.nodes()).node === g.pits[1], 'das alte Band liefert weiter: es endet an der Loren-Annahme');
  check(s.money > m0 && s.heaps.length === 1 && s.heaps[0].id === 2, 'Haufen und Ladung unter den Gebäuden sind verkauft, andere bleiben'); const c = s.conts.find((q) => q.uid === 99); check(!zoneAt(c.x, c.z, 0.5) && c.load.erde === 7, 'die Schubkarre steht mit Ladung frei vor dem Laden');
  check(moveSite(g) === null && normalizeState(JSON.parse(JSON.stringify(s))).site === 2, 'es passiert nur einmal'); }
done();
