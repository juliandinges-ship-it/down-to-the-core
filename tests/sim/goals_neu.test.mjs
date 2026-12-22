// 0.5.203: überarbeitete Zielliste (weniger Ziele, kleine Anfangsschritte, Trichter + Band früh)
import { check, done } from './_helpers.mjs';
import { Game, newState, normalizeState } from '../../src/game/game.js';
import { GOALS } from '../../src/data/catalog.js';
const ids = GOALS.map((g) => g.id);
check(GOALS.length <= 16, `höchstens 16 Ziele (jetzt ${GOALS.length})`);
check(ids.slice(0, 5).join() === 'dig2,sell1,upgrade1,depth5,belt', 'Reihenfolge am Anfang: 2× graben, verkaufen, erster Kauf, 5 m, Band zur Annahme (' + ids.slice(0, 5) + ')');
check(new Set(ids).size === ids.length, 'Ziel-IDs sind eindeutig');
check(GOALS.every((g) => g.text.de && g.text.en && g.reward >= 0), 'alle Ziele haben deutschen und englischen Text');
check(GOALS.find((g) => g.id === 'belt').reward >= 300, 'das Band zur Annahme zahlt mindestens 300 €');
const s0 = newState(1); check(s0.goalVer === 2 && Array.isArray(s0.goalDone) && s0.goalDone.length === 0, 'neuer Spielstand: Zielversion 2, nichts erledigt');
check(GOALS.every((g) => { try { return typeof g.check(s0) === 'boolean'; } catch (e) { return false; } }), 'jede Zielprüfung läuft auf einem leeren Spielstand');

// Spielverlauf vom ersten Schlag bis zum Kauf
const s = newState(1), g = new Game(s, { insideProperty: () => true, materialAt: () => 'erde', dig: () => true, depthAt: () => 1 });
const ev = []; g.on((e) => { if (e.type === 'goal') ev.push(e.goal.id); });
s.minute = 10 * 60;
const hit = () => { g.digCooldown = 0; s.stamina = 100; g.dispatch({ type: 'dig', x: 0, y: -1, z: 0 }); g.tutorialCheck(); };
hit(); check(s.goal === 0 && s.money === 0, 'ein Schlag reicht noch nicht');
hit(); check(ev[0] === 'dig2' && s.money === 2, 'zweiter Schlag: Ziel erfüllt, +2 €');
g.dispatch({ type: 'sell' }); g.tutorialCheck(); check(ev.includes('sell1') && s.money >= 5, 'erste Ladung verkauft: +3 € (Geld ' + s.money.toFixed(2) + ')');
check(s.money >= 4, 'das Geld reicht für den ersten kleinen Eimer (4 €)');
const r = g.dispatch({ type: 'buyContainer', id: 'eimer_klein' }); g.tutorialCheck();
check(r.ok && ev.includes('upgrade1'), 'Eimer gekauft: Ziel „erster Kauf“ erfüllt');
// Band zur Annahme (ohne Trichter): ein kurzes Stück zählt nicht, erst ab 12 m
s.stats.maxDepth = 6; s.placed.push({ t: 'band', x: 1, y: 0, z: 0, len: 4 }); let m0 = s.money; g.tutorialCheck();
check(ev.includes('depth5') && !ev.includes('belt') && Math.abs(s.money - m0 - 8) < 1e-6, 'ein 4-m-Stück Band zählt noch nicht (nur die 5 m zahlen +8 €)');
s.placed.push({ t: 'band', x: 5, y: 0, z: 0, len: 10 }); m0 = s.money; g.tutorialCheck();
s.stats.pitKg = 12; s.placed.push({ t: 'trichter', x: 9, y: 0, z: 0 }); g.tutorialCheck();
check(!ev.includes('belt'), 'loses Band, Trichter und ein Eimer in der Annahme reichen nicht (0.5.247)');
s.stats.beltPit = 1; m0 = s.money; g.tutorialCheck();
check(ev.includes('belt') && Math.abs(s.money - m0 - 500) < 1e-6, 'das Band liefert in die Annahme: +300 € und gleich das nächste Ziel (+200 €)');
check(['spitzhacke', 'spitzhacke_plus'].every((id) => GOALS.find((q) => q.id === 'pick').check({ tools: [id] })), 'Ziel Spitzhacke zählt auch die verbesserte');
check(['presslufthammer', 'bohrmaschine', 'thermobohrer'].every((id) => GOALS.find((q) => q.id === 'hammer').check({ tools: [id] })), 'Ziel Presslufthammer zählt auch Bohrer');

// alter Spielstand: nichts doppelt belohnen, Fortschritt neu bestimmen
const old = newState(2); old.goalVer = undefined; delete old.goalDone; old.goal = 9; old.money = 123;
old.tools = ['haende', 'loeffel', 'spaten', 'spitzhacke']; old.containers = ['haende', 'eimer_klein', 'schubkarre']; old.stats.dugKg = 500; old.stats.soldKg = 400; old.stats.maxDepth = 40;
old.placed.push({ t: 'trichter', x: 0, y: 0, z: 0 }, { t: 'band', x: 1, y: 0, z: 0, len: 14 }); old.stats.pitKg = 10; delete old.stats.beltPit;
normalizeState(old);
check(old.goalVer === 2 && old.goalDone.includes('belt') && old.goalDone.includes('pick'), 'alter Spielstand: erfüllte Ziele (auch spätere) sind erledigt');
check(GOALS[old.goal].id === 'depth80', 'alter Spielstand startet beim ersten offenen Ziel (' + GOALS[old.goal].id + ')');
const go = new Game(old, { insideProperty: () => true, materialAt: () => 'erde', dig: () => true, depthAt: () => 1 }); go.goalCheck();
check(old.money === 123, 'alter Spielstand bekommt keine Belohnung nachträglich (Geld ' + old.money + ')');
// Speichern und Laden verliert die Zielliste nicht
const copy = JSON.parse(JSON.stringify(old)); normalizeState(copy); check(copy.goal === old.goal && copy.goalDone.length === old.goalDone.length, 'Speichern/Laden behält Ziel-Fortschritt');
done();
