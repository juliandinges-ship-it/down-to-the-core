// 0.5.188: eine tote Stromgruppe (nur ein Verteiler) darf eine funktionierende Gruppe in der Nähe nicht verdecken
import { check, done } from './_helpers.mjs';
const { Game, newState } = await import('../../src/game/game.js');
const { POWER } = await import('../../src/game/power.js');

const s = newState(1); s.minute = 13 * 60; s.money = 0;
const game = new Game(s, { insideProperty: () => true, materialAt: () => 'erde', dig: () => true, depthAt: (x, y) => -y });
const P = s.placed;
// lebendes Netz: Mast + Verteiler + Generator mit Kohle bei x=0
P.push({ t: 'strommast', x: 0, y: 0, z: 0 }, { t: 'verteiler', x: 0, y: 0, z: 0, m: 1 }, { t: 'generator', x: 0.6, y: 0, z: 0, fuel: 50 });
// tote Gruppe: ein einzelner Verteiler am Boden (8 m vom lebenden Netz, also nicht verbunden), näher am Verbraucher (3,4 m) als das lebende Netz (4,6 m)
P.push({ t: 'verteiler', x: 8, y: 0, z: 0 });
game.powerTick(0.1); game.powerTick(0.1);
const live = game.power.grids.find((g) => g.nodes.some((n) => n.t === 'generator'));
const dead = game.power.grids.find((g) => g !== live && g.nodes.some((n) => n.t === 'verteiler'));
check(live && live.cap >= POWER.gen - 1e-6, 'lebende Gruppe hat Leistung (' + (live && live.cap.toFixed(1)) + ' kW)');
check(dead && dead.cap <= 0, 'tote Gruppe hat keine Leistung');

const px = 4.6, py = 0, pz = 0;
const near = game.power.gridAt(px, py, pz, 'cable');
check(near === dead, 'gridAt ohne live liefert wie bisher die nächste Gruppe (die tote) – Kabelanzeige unverändert');
check(game.power.gridAt(px, py, pz, 'cable', true) === live, 'gridAt mit live bevorzugt die Gruppe mit Leistung');
const g = game.power.use('testgeraet', px, py, pz, 5);
check(g === live, 'Verbraucher bekommt Strom aus der lebenden Gruppe (nicht „noPower“)');

// ohne jede Leistung bleibt es bei „noPower“
const s2 = newState(1), game2 = new Game(s2, { insideProperty: () => true, materialAt: () => 'erde', dig: () => true, depthAt: (x, y) => -y });
s2.placed.push({ t: 'verteiler', x: 1, y: 0, z: 0 }); game2.powerTick(0.1); game2.powerTick(0.1);
check(game2.power.use('x', 1.5, 0, 0, 5) === null && game2.power.fail === 'noPower', 'ohne Leistung in allen Gruppen: weiter „noPower“');
// Bereich: weit entfernte lebende Gruppe wird nicht herangezogen
check(game.power.use('fern', 200, 0, 0, 5) === null, 'außerhalb der Reichweite gibt es keinen Strom');
done();
