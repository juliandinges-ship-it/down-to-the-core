// 0.5.190: Bauteile werden im Baumenü gekauft (Katalog mit E): alle Teile sichtbar, Kauf rund um die Uhr, Upgrades im Katalog
import { check, done } from './_helpers.mjs';
const { Game, newState } = await import('../../src/game/game.js');
const { Builder } = await import('../../src/game/building.js');
const { PLACEABLES, GEAR, BUILD_GROUPS, isUpgradeGear } = await import('../../src/data/catalog.js');

const s = newState(1), game = new Game(s, { insideProperty: () => true, materialAt: () => 'erde' }), B = new Builder(null, null, game, []);
s.money = 1e7; s.items = {};
const vis = new Set(B.visible().map((x) => x.id));
check(vis.has('generator') && vis.has('band') && vis.has('trichter') && vis.has('leiter'), 'Baumenü zeigt auch Teile, die man noch nicht besitzt');
const grpItems = new Set(B.groups().flatMap((g) => g.items));
check(grpItems.has('generator') && B.groups().length === BUILD_GROUPS.length, 'alle 5 Gruppen sind auch ohne Lagerbestand da');
check(!vis.has('gleis_kurve'), 'versteckte Teile (Gleiskurve) bleiben versteckt');

// Teile mit Voraussetzung: erst sichtbar, wenn die Ausrüstung da ist
const req = PLACEABLES.find((p) => p.requires && !p.hidden);
if (req) {
  check(!B.visible().some((x) => x.id === req.id) || s.gear.includes(req.requires), 'Teil mit Voraussetzung (' + req.id + ') ohne Ausrüstung nicht in der Leiste');
  s.gear.push(req.requires); check(B.visible().some((x) => x.id === req.id), '… mit Ausrüstung in der Leiste');
}

B.selId = null; B.toggle(true); check(!!B.selId, 'Baumodus startet mit einem Teil in der Hand');
B.select('generator'); B.toggle(false); B.toggle(true);
check(B.selId === 'generator', 'ein ausgewähltes, noch nicht gekauftes Teil bleibt ausgewählt');
// Mausrad läuft durch alle Teile
const all = B.groups().flatMap((g) => g.items); const i0 = all.indexOf(B.selId); B.cycle(1);
check(B.selId === all[(i0 + 1) % all.length], 'Mausrad läuft auch über nicht gekaufte Teile');

// Kauf rund um die Uhr (Teile und Upgrades), Laden-Ausrüstung folgt weiter den Öffnungszeiten
s.minute = 3 * 60; check(!game.isOpen(), 'Testzeit: Laden geschlossen');
const g0 = s.money, r = game.dispatch({ type: 'buyItem', id: 'generator' });
check(r.ok && s.items.generator === 1 && s.money < g0, 'Bauteil nachts kaufbar (Preis abgezogen, 1 im Lager)');
const band = PLACEABLES.find((p) => p.id === 'band'); s.items.band = 0;
const rb = game.dispatch({ type: 'buyItem', id: 'band' });
check(rb.ok && Math.abs(s.items.band - band.pack) < 1e-6, 'Meterware kommt im Paket (Band ' + band.pack + ' m)');
const up = GEAR.find((g) => isUpgradeGear(g) && !g.requires);
check(!!up && game.dispatch({ type: 'buyGear', id: up.id }).reason === 'closed', 'Upgrade (' + up.id + ') nachts nicht kaufbar (Computer im Laden, 0.5.320)'); s.minute = 12 * 60; check(game.dispatch({ type: 'buyGear', id: up.id }).ok, 'tagsüber schon'); s.minute = 180;
const lamp = GEAR.find((g) => !isUpgradeGear(g) && !g.requires);
check(game.dispatch({ type: 'buyGear', id: lamp.id }).reason === 'closed', 'Ausrüstung des Ladens (' + lamp.id + ') nachts weiter nicht kaufbar');
s.money = 0; s.minute = 12 * 60;
check(game.dispatch({ type: 'buyItem', id: 'generator' }).reason === 'money', 'ohne Geld kein Kauf');
// Zuordnung: jedes Upgrade ist als solches erkannt, die übrigen Ausrüstungen nicht
const ups = GEAR.filter(isUpgradeGear).map((g) => g.id);
check(['band2', 'band3', 'band4', 'winde2', 'winde3', 'winde4', 'winde_e', 'korb2'].every((id) => ups.includes(id)), 'Band-/Aufzug-Antriebe und zweiter Korb sind Upgrades');
check(!['taschenlampe', 'grund1', 'kuehl1'].some((id) => ups.includes(id)), 'Stirnlampe, Grundstück, Kühlweste bleiben im Laden');
// jedes Bauteil einer Gruppe existiert im Katalog (sonst bliebe die Katalogkarte leer)
check(BUILD_GROUPS.every((g) => g.items.every((id) => PLACEABLES.some((p) => p.id === id))), 'alle Gruppeneinträge gibt es als Bauteil');
done();
