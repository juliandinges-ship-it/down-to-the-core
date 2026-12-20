// 0.5.200: Einstürze und Holzstützen sind aus dem Spiel genommen – alte Spielstände werden umgestellt
import { check, done } from './_helpers.mjs';
import { Game, newState, normalizeState } from '../../src/game/game.js';
import { PLACEABLES } from '../../src/data/catalog.js';

// 1) die Stütze gibt es nicht mehr im Katalog, Neustart-Bonus „Vorräte" gibt keine mehr
check(!PLACEABLES.some((p) => p.id === 'stuetze'), 'Holzstütze ist nicht mehr im Katalog');
check(newState(1).items.stuetze === undefined, 'neuer Spielstand hat keine Stützen im Lager');

// 2) alter Spielstand mit Stützen, Einsturz-Zellen und Bagger mit Stützen-Einstellung
{
  const s = newState(7);
  s.money = 100; s.items.stuetze = 4;
  s.placed.push({ t: 'stuetze', x: 1, y: -40, z: 2, yaw: 0, h: 2.2 }, { t: 'stuetze', x: 3, y: -40, z: 2, yaw: 0, h: 2.2, bg: 5 });
  s.placed.push({ t: 'bagger', x: 0, y: 0, z: 0, yaw: 0, id: 5, len: 30, slope: 0, band: true, prop: true, np: 3, nb: 0, u: 0, load: {} });
  s.cave = { '1,2,3': { v: 9, x: 1, y: -40, z: 2, mat: 'stein', t: 0 } };
  s.known = { stuetze: 1, leiter: 1 };
  const n = normalizeState(JSON.parse(JSON.stringify(s)));
  check(!n.placed.some((p) => p.t === 'stuetze'), 'gebaute Stützen sind weg');
  check(n.items.stuetze === undefined && n.known.stuetze === undefined, 'Stützen im Lager und in der Bauleiste sind weg');
  check(Math.abs(n.money - (100 + 6 * 6)) < 0.001, 'Stützen werden mit 6 € erstattet (' + n.money + ' €)');
  check(n.cave === undefined, 'alte Einsturz-Zellen werden verworfen');
  const b = n.placed.find((p) => p.t === 'bagger');
  check(b && b.prop === undefined && b.np === undefined && b.band === true, 'Bagger verliert nur die Stützen-Einstellung, das Band bleibt');
  // zweites Normalisieren erstattet nichts mehr
  const m = n.money; normalizeState(n);
  check(n.money === m, 'zweites Laden erstattet nicht noch einmal');
}

// 3) Spiel ohne Einsturz-Logik: tief graben erzeugt nichts, kein Spielstand-Wachstum
{
  const s = newState(3); s.items.tbm = 0;
  const world = { insideProperty: () => true, materialAt: () => 'stein', dig: () => true, depthAt: () => 80 };
  const g = new Game(s, world);
  check(typeof g.caveTick === 'undefined' && typeof g.caveDug === 'undefined', 'keine Einsturz-Funktionen mehr im Spiel');
  for (let i = 0; i < 100; i++) g.tick(0.1);
  check(s.cave === undefined, 'es entstehen keine Einsturz-Zellen im Spielstand');
}
done();
