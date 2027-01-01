// 0.5.352: fünf Start-Aufgaben gleichzeitig, danach freie Liste; anpinnen (höchstens 5), Belohnung im Tablet abholen
import { check, done } from './_helpers.mjs';
import { Game, newState, normalizeState } from '../../src/game/game.js';
import { START, TASKS, GOALS, FIRST, MAX_PINS, PLACEABLES } from '../../src/data/catalog.js';
import { taskPic } from '../../src/ui/tablet.js';
import { ICONS } from '../../src/ui/icons.js';
const fresh = () => { const s = newState(1), g = new Game(s, { insideProperty: () => true, solid: () => false, floorY: () => 0, heightAt: () => 0 }), ev = []; g.on((e) => { if (e.type === 'goal' || e.type === 'claimed') ev.push(e); }); return { s, g, ev }; };
const bucket = (id) => ({ uid: 9, id, where: 'world', load: {} }), ids = (g) => g.pinned().join();
check(TASKS.length === 6 && TASKS.flatMap((w) => w.goals).length === 62 && GOALS.length === 67 && GOALS.every((q) => q.n && q.n.de && q.n.en && q.n.de.length <= 22), '54 Aufgaben (acht neue seit 0.5.359) und 8 Meisteraufgaben in sechs Gruppen, alle mit kurzem Namen');
{ const { s, g, ev } = fresh(); check(ids(g) === 'dig2,sell1,upgrade1,stones,shovel1' && g.goals().length === 5, 'am Anfang fünf Aufgaben gleichzeitig');
  s.stats.w = { strom: 3 }; s.stats.stoneKg = 2; g.goalCheck(); check(ev.map((e) => e.goal.id).join() === 'stones', 'Reihenfolge ist frei, die Liste zählt aber erst nach den fünf');
  check(s.money === 0 && s.goalClaim.join() === 'stones', 'Belohnung wartet, noch kein Geld'); check(g.dispatch({ type: 'pinGoal', id: 'cart' }).ok === false, 'aus der Liste lässt sich noch nichts anpinnen');
  s.tools.push('kinderschaufel'); g.goalCheck(); check(!s.goalDone.includes('upgrade1'), 'die Schaufel zählt nicht als Eimer');
  let r = g.dispatch({ type: 'claimGoal', id: 'stones' }); check(r.ok && r.money === 5 && s.money === 5 && !s.goalClaim.includes('stones'), 'abgeholt: +5 €'); check(!g.dispatch({ type: 'claimGoal', id: 'stones' }).ok && s.money === 5, 'zweimal abholen geht nicht');
  s.stats.hits = 2; s.stats.soldKg = 1; s.conts = [bucket('eimer_klein')]; g.goalCheck(); const op = ev.filter((e) => e.open); check(op.length === 1 && s.goalDone.includes('power'), 'nach der fünften öffnet sich die Liste genau einmal, was die Maschinen schon geleistet haben, zählt sofort');
  check(ids(g) === 'dig2,sell1,upgrade1,shovel1,skill1', 'Geschafftes bleibt stehen, bis es abgeholt ist; der erste Vorschlag füllt den freien Platz'); const m = s.money, w = s.goalClaim.reduce((a, id) => a + GOALS.find((q) => q.id === id).reward, 0); r = g.dispatch({ type: 'claimGoal' }); check(r.ok && r.n === 5 && s.money === m + w && !s.goalClaim.length, `alle auf einmal abgeholt (+${w} €)`);
  check(ids(g) === 'skill1,bucket2,sold200', 'nach dem Abholen sind die drei Vorschläge angepinnt'); check(!g.dispatch({ type: 'claimGoal' }).ok, 'ohne Belohnung passiert nichts');
  // anpinnen
  for (const id of ['wind', 'depth35']) g.dispatch({ type: 'pinGoal', id }); check(g.pinned().length === MAX_PINS, 'fünf angepinnt'); r = g.dispatch({ type: 'pinGoal', id: 'cart' }); check(!r.ok && r.reason === 'pinFull' && g.pinned().length === 5, 'die sechste geht nicht');
  g.dispatch({ type: 'pinGoal', id: 'skill1' }); check(!g.pinned().includes('skill1') && g.dispatch({ type: 'pinGoal', id: 'cart' }).ok && g.pinned().at(-1) === 'cart', 'lösen macht Platz'); check(!g.dispatch({ type: 'pinGoal', id: 'dig2' }).ok && !g.dispatch({ type: 'pinGoal', id: 'quatsch' }).ok, 'erledigte und unbekannte Aufgaben lassen sich nicht anpinnen');
  // freie Reihenfolge, Platz geht weiter
  s.stats.w.wind = 20; g.goalCheck(); check(s.goalDone.includes('wind') && !s.goalDone.includes('mast') && g.pinned()[2] === 'wind' && g.goals()[2].done, 'Windrad vor den Masten zählt und bleibt als geschafft angepinnt'); { const c = JSON.parse(JSON.stringify(s)), h = new Game(c, {}), n = h.pinned().length; h.claim('wind'); check(!h.pinned().includes('wind') && !h.pinned().includes('mast') && h.pinned().length === n - 1, 'erst das Abholen nimmt sie heraus, nichts rutscht nach'); }
  s.stats.maxDepth = 90; g.goalCheck(); check(s.goalDone.includes('depth35') && s.goalDone.includes('depth80') && g.pinned().length === 5, '35 und 80 m auf einmal');
  const c = JSON.parse(JSON.stringify(s)); normalizeState(c); check(c.pins.join() === s.pins.join() && c.goalClaim.join() === s.goalClaim.join() && c.goalDone.length === s.goalDone.length, 'Speichern behält Angepinntes und wartende Belohnungen'); }
{ const { s, g } = fresh(); s.goalDone = GOALS.map((q) => q.id); check(!g.goals().length && !g.openTasks().length, 'alles geschafft'); s.goalDone = GOALS.filter((q) => q.id !== 'core').map((q) => q.id); s.pins = ['core']; s.stats.coreSold = 100; g.goalCheck(); check(s.goalDone.includes('core') && s.goalClaim.includes('core') && g.claim('core').points === 5 && !g.pinned().length, 'Kernmetall bringt nur Skillpunkte'); }
// alter Spielstand
{ const o = newState(2); o.goalVer = 12; delete o.goalClaim; delete o.pins; o.goalDone = START.map((q) => q.id); o.money = 77; o.stats.maxDepth = 200; o.stats.w = { wind: 20 }; normalizeState(o); const g = new Game(o, {}); g.goalCheck(); check(o.money === 77 && !o.goalClaim.length && o.goalDone.includes('depth150') && o.goalDone.includes('wind') && g.pinned().length === 5, 'alter Spielstand: Erfülltes zählt ohne Nachzahlung, je Gruppe eine angepinnt (' + ids(g) + ')'); }
{ const o = newState(2); o.goalVer = 12; o.goalDone = ['dig2', 'sell1']; normalizeState(o); check(new Game(o, {}).pinned().join() === 'upgrade1,stones,shovel1' && START.length - FIRST === 6, 'alter Spielstand mitten im Anfang'); }
// im laufenden Spiel ohne Befehl erkannt
{ const { s, g } = fresh(); s.stats.hits = 5; for (let i = 0; i < 20; i++) g.tick(0.1); check(s.goalDone.includes('dig2'), 'wird nach höchstens einer halben Sekunde erkannt'); }
for (const q of GOALS) { const h = taskPic(q.id), m = /teile\/(\w+)\.webp/.exec(h); if (m ? !PLACEABLES.some((p) => p.id === m[1]) : !h.includes('tief') && h === ICONS.erde && q.id !== 'sell1') check(false, 'Bild fehlt: ' + q.id); }
done();
