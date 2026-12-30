// 0.5.342: Ladentüren schließen nachts (A79)
import { check, done } from './_helpers.mjs';
const imp = (f) => import('../../src/' + f), { ShopDoor, DOOR, doorSolid } = await imp('game/ladentuer.js'), { Controller } = await imp('player/controller.js'), { shopFloors } = await imp('world/laden.js'), { SHOP_SOLIDS } = await imp('world/buildings.js');
const run = (d, open, me, t = 2, things) => { for (let i = 0; i < t * 30; i++) d.update(1 / 30, open, me, things); return d; };
{ const d = new ShopDoor(true); check(!d.shut && d.at(1) - DOOR.leaf / 2 >= DOOR.half, 'offen: der Durchgang ist ganz frei'); run(d, false, null); check(d.shut && d.a === 0 && d.at(-1) + DOOR.leaf / 2 >= -0.02, 'um 24 Uhr zu, die Flügel treffen sich in der Mitte'); run(d, true, null); check(!d.shut && d.a === 1, 'um 6 Uhr wieder auf'); }
{ const d = run(new ShopDoor(true), false, [[0, 3.5]]); check(!d.shut, 'steht jemand in der Tür, wartet sie'); run(d, false, [[0, 6]]); check(d.shut, 'geht er weg, schließt sie'); run(d, false, [[0, 4.2]]); check(d.shut, 'von außen geht sie nachts nicht auf');
  run(d, false, [[0, 2]]); check(!d.shut && d.a === 1, 'von innen geht sie auf'); run(d, false, [[0, 4.6], [0, 4], [0, 3.4]]); check(!d.shut, 'Schubkarre noch in der Tür: sie wartet'); run(d, false, [[0, 6], [0, 5.4], [0, 4.8]]); check(d.shut, 'danach zu'); run(d, false, null, 2, [[0.5, 3.5]]); check(d.shut, 'was vor der Tür liegt, öffnet sie nicht'); }
{ const d = run(new ShopDoor(true), false, null, 2, [[0.5, 3.5]]); check(!d.shut, 'liegt ein Eimer in der Tür, bleibt sie offen'); }
{ const d = run(new ShopDoor(false), false, [[4, 0]]); check(d.shut, 'wer drinnen woanders steht, öffnet sie nicht'); check(!run(new ShopDoor(false), true, null).shut, 'nachts geladen: geht um 6 Uhr auf'); }
// mit echter Laufbewegung (Laden-Koordinaten): nachts nicht hinein, aber hinaus
const walk = (from, dir, open, t = 6) => { const cols = SHOP_SOLIDS.map(([a, b, c, d, y]) => ({ minX: a, maxX: b, minZ: c, maxZ: d, maxY: y })), [a, b, c0, e, y] = doorSolid, S = { minX: a, maxX: b, minZ: c0, maxZ: e, maxY: y }; cols.push(S);
  const c = new Controller({ sample: (x, h) => 0.2 - h }, cols), d = new ShopDoor(open); c.setPos(from[0], 0.25, from[1]); for (let i = 0; i < t * 60; i++) { d.update(1 / 60, open, [[c.x, c.z]]); S.off = !d.shut; c.update(1 / 60, { mx: 0, mz: dir }, 5); } return { z: c.z, d }; }; void shopFloors;
{ const a = walk([0, 7], -1, false), b = walk([0, 7], -1, true), c = walk([0, 1], 1, false); check(a.z > 4 && a.d.shut, `nachts von außen: Halt vor der Tür (${a.z.toFixed(1)})`); check(b.z < 1.5, 'tagsüber hinein'); check(c.z > 6 && c.d.shut, 'nachts von innen hinaus, hinter dir geht sie zu'); }
done();
