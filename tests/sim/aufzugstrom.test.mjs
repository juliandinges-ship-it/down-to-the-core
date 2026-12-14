import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { Logistics, LOGI } from '../../src/game/logistics.js';
// 0.5.109: Elektro-Dauerantrieb für Aufzüge: +50 % Ladung, 2 s statt 6 s Pause, +50 % Tempo – nur mit Strom
const s = newState(1); s.money = 1e6; s.minute = 600; s.gear.push('winde2');
const game = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true });
const lift = { t: 'aufzug', x: 0, y: 0, z: 0, yaw: 0, py: 0, load: {} };
s.placed.push(lift);
const Lf = { p: lift, y: -5, bottom: -20, target: null };
const L = new Logistics(game, () => [Lf]);
const base = L.liftCap(Lf);
check(base === LOGI.liftCap[1] && L.liftWait(Lf) === 6, 'ohne Elektro-Antrieb: ' + base + ' kg, 6 s Pause');
// buy via shop command
s.gear.push('winde_e'); // (Kauf selbst: Katalog-Eintrag unten geprüft)
game.powerTick(0.1);
L.tick(0.1);
check(Lf.epow === true || Lf.epow === undefined, 'ohne Last bleibt der Antrieb bereit (kein Strom gezogen)');
// with load but no grid → no bonus
lift.load = { erde: 10 }; L.tick(0.1);
check(Lf.epow === false && L.liftCap(Lf) === base && L.liftWait(Lf) === 6, 'unter Last ohne Stromnetz: normale Werte');
// with a generator grid → bonus
s.placed.push({ t: 'generator', x: 3, y: 0, z: 0, fuel: 50 }); game.power.sig = ''; game.powerTick(0.1);
L.tick(0.1);
check(Lf.epow === true && Math.abs(L.liftCap(Lf) / base - 1.5) < 1e-9 && L.liftWait(Lf) === 2, 'mit Strom: +50 % Ladung (' + L.liftCap(Lf) + ' kg), 2 s Pause');
// autoTarget: 3 s after last feed starts the trip only with the drive
Lf.y = -5; Lf.fedAt = -5; Lf.lastFeed = 3; Lf.target = null;
check(L.autoTarget(Lf, 0) === 0, 'Aufzug fährt schon nach 3 s ohne neue Ladung los');
s.gear.splice(s.gear.indexOf('winde_e'), 1); Lf.epow = false; Lf.lastFeed = 3;
check(L.autoTarget(Lf, 0) === null, 'ohne den Antrieb wartet er noch (6 s)');
import('../../src/data/catalog.js').then(({ GEAR }) => {
  const g = GEAR.find((x) => x.id === 'winde_e');
  check(g && g.requires === 'winde2' && g.price === 40000, 'Katalog: Elektro-Dauerantrieb 40.000 €, braucht die Elektrowinde');
  done();
});
