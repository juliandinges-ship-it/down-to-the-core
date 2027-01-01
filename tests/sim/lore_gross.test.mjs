// 0.5.208: Große Lore – 2000 kg, nur von der Grubenlok bewegt, im Shop erst nach dem Kauf der Lok
import { check, done, bareState as newState } from './_helpers.mjs';
import { Game } from '../../src/game/game.js';
import { RAIL, Rails, placeFrom, openEnds, buildNet, capOfCart, gapOf, isVehicle } from '../../src/game/rails.js';
import { capOf } from '../../src/game/logistics.js';
import { PLACEABLES, BUILD_GROUPS, afterOk } from '../../src/data/catalog.js';
import { sumKg } from '../../src/game/haufen.js';

const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
const mk = () => {
  const s = newState(1); s.minute = 600; s.money = 100000;
  const g = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true, depthAt: () => 1, floorY: () => 0 });
  g.powerUse = () => true;
  return { s, g };
};

// ---- Daten ----
const it = PLACEABLES.find((x) => x.id === 'lore_gross');
check(it && it.price === 4500 && it.after === 'lok', 'Katalog: Große Lore 4500 €, erst nach der Grubenlok');
check(BUILD_GROUPS.find((b) => b.id === 'bahn').items.includes('lore_gross'), 'Bau-Gruppe Bahn enthält die große Lore');
check(RAIL.bigCap === 2000 && capOfCart({ big: 1 }) === 2000 && capOfCart({}) === 500, 'Kapazität: groß 2000 kg, klein 500 kg');
check(capOf({ t: 'lore', big: 1 }) === 2000 && capOf({ t: 'lore' }) === 500, 'logistics.capOf kennt die große Lore');
check(isVehicle('lore_gross'), 'große Lore zählt als Schienenfahrzeug (Bau-Vorschau)');
check(gapOf({}, {}) === RAIL.gap && gapOf({ big: 1 }, {}) > RAIL.gap && gapOf({ big: 1 }, { big: 1 }) > gapOf({ big: 1 }, {}), 'Kuppelabstand wächst mit der Länge');

// ---- Shop: erst nach der Lok ----
{
  const { s, g } = mk();
  let r = g.dispatch({ type: 'buyItem', id: 'lore_gross' });
  check(!r.ok && r.reason === 'needLok', 'ohne Lok nicht kaufbar (needLok)');
  check(!afterOk(it, s), 'afterOk: ohne Lok gesperrt');
  r = g.dispatch({ type: 'buyItem', id: 'lok' });
  check(r.ok, 'Lok kaufen klappt');
  check(afterOk(it, s), 'afterOk: mit gekaufter Lok frei');
  const m0 = s.money; r = g.dispatch({ type: 'buyItem', id: 'lore_gross' });
  check(r.ok && s.items.lore_gross === 1 && Math.abs(m0 - s.money - 4500) < 0.01, 'nach der Lok kaufbar für 4500 €, 1 Stück im Lager');
}
{ // schon eingebaute Lok reicht auch (alter Spielstand)
  const { s } = mk(); s.placed.push({ t: 'lok', x: 0, y: 0, z: 0, yaw: 0, id: 9, cp: [] });
  check(afterOk(it, s), 'afterOk: eine platzierte Lok genügt');
}

// ---- Platzieren / Abbauen ----
{
  const { s, g } = mk(); s.items.lore_gross = 1;
  const r = g.dispatch({ type: 'place', item: 'lore_gross', x: 0, y: 0, z: 0, yaw: 0, h: 0 });
  const p = s.placed[s.placed.length - 1];
  check(r.ok && p && p.t === 'lore' && p.big === 1 && p.id && Array.isArray(p.cp) && p.load, 'platziert als Lore mit big-Flag, Id, Kupplungsliste und Ladung');
  check((s.items.lore_gross || 0) === 0, 'Lagerbestand verbraucht');
  p.load = { erde: 1500 };
  check(g.dispatch({ type: 'unplace', index: s.placed.indexOf(p) }).reason === 'notEmpty', 'volle große Lore lässt sich nicht abbauen');
  p.load = {};
  const idx = s.placed.indexOf(p);
  check(g.dispatch({ type: 'unplace', index: idx }).money === PLACEABLES.find((x) => x.id === 'lore_gross').price, 'leer abgebaut: zahlt den Preis der großen Lore (nicht der kleinen)');
}

// ---- Beladen: graben, auskippen ----
{
  const { s, g } = mk();
  const big = { t: 'lore', big: 1, x: 3, y: 0, z: 0, yaw: 0, id: 5, cp: [], load: {} }; s.placed.push(big);
  big.load = { erde: 1990 };
  let tg = g.digTarget(3, 0, 0);
  check(tg && tg.cart === big && tg.cap === 2000, 'Graben daneben: Ziel ist die große Lore mit Kapazität 2000');
  big.load = { erde: 600 };
  tg = g.digTarget(3, 0, 0);
  check(tg && tg.cart === big, 'bei 600 kg nimmt sie noch Material an (kleine Lore wäre voll)');
  big.load = { erde: 1999.95 };
  check(!(g.digTarget(3, 0, 0) || {}).cart, 'voll bei 2000 kg: kein Ziel mehr');
  big.load = { erde: 900 }; s.carry = { erde: 1500 };
  const r = g.dispatch({ type: 'dumpInto', index: s.placed.indexOf(big) });
  check(r.ok && Math.abs(r.kg - 1100) < 0.5 && Math.abs(sum(big.load) - 2000) < 0.5, 'Auskippen von Hand füllt bis 2000 kg (Rest bleibt in den Händen)');
}

// ---- Bahn: Lok zieht, Kuppeln, Warten bis voll ----
{
  const { s, g } = mk();
  const tr = [{ t: 'gleis', x: 0, y: 0, z: -14, yaw: 0, h: 0 }];
  for (let i = 0; i < 14; i++) { const e = openEnds(buildNet(tr)).sort((a, b) => b.z - a.z)[0]; tr.push(placeFrom('gleis', e, e.out, 0, 0)); }
  s.placed.push(...tr);
  const lok = { t: 'lok', x: 0, y: 0, z: -6, yaw: 0, id: 1, cp: [] };
  const c1 = { t: 'lore', big: 1, x: 0, y: 0, z: -9, yaw: 0, id: 2, cp: [], load: {} };
  const c2 = { t: 'lore', x: 0, y: 0, z: -12, yaw: 0, id: 3, cp: [], load: {} };
  s.placed.push(lok, c1, c2);
  const sink = { x: 0, y: 0, z: 13, r: 2.2, load: {}, cap: 1e9 };
  const R = new Rails(g, () => [sink]);
  R.sync();
  check(R.onTrack(lok) && R.onTrack(c1) && R.onTrack(c2), 'Lok, große und kleine Lore stehen auf dem Gleis');
  const r = R.moveConsist(lok, -4);
  check(r.blocked && lok.cp.includes(c1.id) && c1.cp.includes(lok.id), 'Lok fährt auf die große Lore auf und kuppelt');
  check(Math.hypot(lok.x - c1.x, lok.z - c1.z) >= gapOf(lok, c1) - 0.05, 'Abstand Lok–große Lore ≥ ' + gapOf(lok, c1).toFixed(2) + ' m (Ist ' + Math.hypot(lok.z - c1.z).toFixed(2) + ')');
  R.moveConsist(lok, 2);
  R.moveConsist(c2, 6);
  check(c2.cp.length >= 1, 'kleine Lore wird an die große angekuppelt');
  check(Math.hypot(c1.x - c2.x, c1.z - c2.z) >= gapOf(c1, c2) - 0.05, 'Abstand große–kleine Lore passt zur Länge');
  const train = R.consist(lok);
  check(train.length === 3 && train.reduce((a, w) => a + (w.t === 'lore' ? capOfCart(w) : 0), 0) === 2500, 'Zug fasst insgesamt 2500 kg (2000 + 500)');
  // Lok wartet, bis der Zug zu 95 % voll ist
  R.toggleLoco(lok);
  c1.load = { erde: 1500 }; c2.load = { erde: 400 };
  for (let t = 0; t < 5; t += 0.1) R.tick(0.1);
  check(lok.st === 'wait', 'bei 1900 von 2500 kg (76 %) wartet die Lok noch (Status ' + lok.st + ')');
  c1.load = { erde: 2000 }; c2.load = { erde: 450 };
  for (let t = 0; t < 2; t += 0.1) R.tick(0.1);
  check(lok.st === 'go', 'ab 95 % (2450 von 2500 kg) fährt die Lok los (Status ' + lok.st + ')');
  const before = sum(c1.load) + sum(c2.load);
  for (let t = 0; t < 200 && !(sum(c1.load) + sum(c2.load) < 1); t += 0.1) R.tick(0.1);
  const out = sum(sink.load);
  check(sum(c1.load) + sum(c2.load) < 1 && Math.abs(out - before) < 1, 'am Ziel kippt der Zug alles aus (' + out.toFixed(0) + ' von ' + before + ' kg)');
}

// ---- abgebaute volle große Lore (auto) lässt Haufen liegen ----
{
  const { s, g } = mk();
  const big = { t: 'lore', big: 1, x: 0, y: 0, z: 0, yaw: 0, id: 5, cp: [], load: { erde: 1200 } }; s.placed.push(big);
  const r = g.dispatch({ type: 'unplace', index: 0, auto: true });
  const kg = (s.heaps || []).reduce((a, h) => a + sumKg(h.load), 0);
  check(r.ok && Math.abs(kg - 1200) < 1, 'automatisch entfernte volle große Lore: 1200 kg liegen als Haufen am Boden (' + kg.toFixed(0) + ' kg)');
}

done();
