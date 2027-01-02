// 0.5.364: Hanne ruft an: Gespräche vollständig, Startgeschenk einmal, Klingeln, spätere Anrufe, alte Spielstände
import { check, done } from './_helpers.mjs';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { Game, newState, normalizeState, prestigeState } from '../../src/game/game.js';
import { CALLS } from '../../src/data/anrufe.js';
import { Phone, PHONE, GIFTS, dueCall } from '../../src/game/anruf.js';
import { liftPose } from '../../src/player/anrufhand.js';
import { slotOfTool } from '../../src/game/inventar.js';
const fresh = () => { const s = newState(1), g = new Game(s, { insideProperty: () => true, solid: () => false, floorY: () => 0, heightAt: () => 0 }); return { s, g }; };
// Gespräche: jede Antwort führt irgendwohin, jeder Satz ist erreichbar, kein Kreis, beide Sprachen
for (const c of CALLS) {
  const seen = new Set(); let ends = 0, loop = false;
  const go = (id, way) => { if (way.includes(id)) { loop = true; return; } const n = c.nodes[id]; if (!n) { check(false, `${c.id}: Ziel ${id} fehlt`); return; } seen.add(id); if (!n.ans) { ends++; return; } for (const a of n.ans) go(a.to, [...way, id]); };
  go('a', []); const all = Object.values(c.nodes), txt = all.flatMap((n) => [n, ...(n.ans || [])]);
  check(ends > 0 && !loop && seen.size === all.length && all.every((n) => !n.ans || n.ans.length <= 3) && txt.every((q) => q.de && q.en) && txt.filter((q) => q.to).every((a) => a.say && [a.say.de, a.say.en].every((x) => x && x.length <= 110 && !/[{}\d–]/.test(x))) && all.every((n) => n.de.length <= 190 && !/[{}\d–]/.test(n.de + n.en)), `Gespräch „${c.id}“: vollständig, ohne Kreis, gesprochene Sätze ohne Tasten und Ziffern`);
}
check(new Set(CALLS.map((c) => c.id)).size === CALLS.length && CALLS.flatMap((c) => Object.values(c.nodes)).flatMap((n) => n.ans || []).filter((a) => a.gift).every((a) => GIFTS[a.gift]), 'Kennungen eindeutig, Geschenke bekannt');
// Geschenke
{ const { s, g } = fresh(), r = g.dispatch({ type: 'callGift', id: 'eimer' }); check(r.ok && g.held() && g.held().id === 'eimer_klein' && s.slots.some((q) => q && q.c === s.held) && s.money === 0, 'Eimer liegt in der Hand und hat einen Platz');
  check(s.goalDone.includes('upgrade1') && s.goalClaim.includes('upgrade1'), 'die Aufgabe „Eimer kaufen“ ist damit geschafft'); check(!g.dispatch({ type: 'callGift', id: 'rat' }).ok && s.sp === 0 && !g.dispatch({ type: 'callGift', id: 'x' }).ok, 'nur ein Geschenk');
  const c = JSON.parse(JSON.stringify(s)); normalizeState(c); check(c.calls.gift === 1 && dueCall(c) === null, 'bleibt nach dem Laden vergeben, der erste Anruf kommt nicht noch einmal'); }
{ const { s, g } = fresh(); g.dispatch({ type: 'callGift', id: 'schaufel' }); check(s.tool === 'kinderschaufel' && slotOfTool(s, 'kinderschaufel') >= 0 && s.goalDone.includes('shovel1'), 'Kinderschaufel in der Hand'); }
{ const { s, g } = fresh(); g.dispatch({ type: 'callGift', id: 'rat' }); check(s.sp === 1 && g.dispatch({ type: 'learn', id: 'kraft' }).ok && s.sp === 0, 'Skillpunkt lässt sich ausgeben'); }
// Klingeln
{ const { s, g } = fresh(), p = new Phone(s); let n = 0, miss = 0, t = 0; const run = (sec, free = true, on = true) => { for (let i = 0; i < sec * 10; i++) { const r = p.tick(0.1, free, on); t += 0.1; if (r === 'ring') n++; if (r === 'missed') miss++; } };
  run(1); check(n === 0, 'erst kurz nach dem Start'); run(5, false); check(n === 0, 'nicht, solange ein Fenster offen ist'); run(1); check(n === 1 && p.call.id === 'start', 'dann klingelt der erste Anruf');
  run(PHONE.ring); check(miss === 1 && !p.call && p.open.id === 'start' && n >= 12, 'nicht abgehoben: verpasst, Rückruf möglich'); const was = n; run(PHONE.again + 1); check(n === was + 1, 'sie versucht es später wieder');
  p.answer(); p.end(false); run(20); check(!p.call, 'aufgelegt ohne Geschenk: Pause'); g.dispatch({ type: 'callHeard', id: 'start' }); p.end(true); s.stats.maxDepth = 40; run(PHONE.gap - 2); check(!p.call, 'Abstand zwischen zwei Anrufen'); run(4); check(p.call && p.call.id === 'tief35', 'bei 35 m ruft sie wieder an');
  run(1, true, false); check(!p.call, 'abgeschaltet: Ruhe'); }
{ const { s } = fresh(); s.calls = { start: 1 }; s.minute = 22 * 60 + 5; check(dueCall(s).id === 'nacht', 'am ersten Abend der Anruf zur Nacht'); const p = new Phone(s); for (let i = 0; i < 40; i++) p.tick(0.1, true); check(p.call.id === 'nacht', 'klingelt'); s.minute = 30; p.tick(0.1, true); check(!p.call, 'nach Ladenschluss hört es auf'); }
{ const { s } = fresh(); s.placed.push({ t: 'lore' }); check(dueCall(s).id === 'start', 'der erste Anruf geht immer vor'); }
// mittendrin aufgelegt: der Anruf ist erledigt, das Geschenk ist weg, spätere Anrufe kommen trotzdem
{ const { s, g } = fresh(); check(g.dispatch({ type: 'callHeard', id: 'start', cut: 1 }).ok && !dueCall(s) && !g.dispatch({ type: 'callGift', id: 'eimer' }).ok && s.sp === 0, 'erster Anruf abgebrochen: kein zweiter Versuch, kein Geschenk'); s.stats.maxDepth = 40; check(dueCall(s).id === 'tief35', 'der nächste Anruf kommt trotzdem'); g.dispatch({ type: 'callHeard', id: 'tief35', cut: 1 }); check(!dueCall(s), 'auch der ist nach dem Auflegen erledigt'); }
// Tablet in den Händen: liegt am Ende genau auf dem Anruf-Fenster
{ const R = { x: 150, y: 10, w: 980, h: 590 }, q = liftPose(1, R, 1280, 720, Math.PI / 3), px = (v) => v / q.z / Math.tan(Math.PI / 6) * 360; check(Math.abs(px(q.w) - 980) < 0.01 && Math.abs(px(q.h) - 590) < 0.01 && Math.abs(px(q.x)) < 0.01 && Math.abs(px(q.y) - 55) < 0.01 && q.tilt === 0, 'deckungsgleich mit dem Fenster'); check(liftPose(0, R, 1280, 720, Math.PI / 3).y < q.y - 0.3, 'kommt von unten'); }
// alte Spielstände und Neustart
{ const o = newState(3); delete o.calls; o.stats.hits = 900; o.stats.dugKg = 9000; o.stats.maxDepth = 300; o.day = 6; o.placed = []; normalizeState(o); check(!dueCall(o) && o.calls.gift === 1, 'alter Spielstand: kein Anruf über längst Geschafftes'); o.stats.maxDepth = 460; check(dueCall(o).id === 'tief450', 'Neues meldet sich trotzdem'); }
{ const o = newState(4); delete o.calls; normalizeState(o); check(dueCall(o).id === 'start', 'unberührter alter Spielstand bekommt den ersten Anruf'); }
{ const o = newState(5); o.stats.maxDepth = 1200; o.calls = { start: 1, tief35: 1, gift: 1 }; const n = prestigeState(o); check(n.calls.gift === 1 && dueCall(n).id === 'wieder', 'nach dem Neustart: eigener Anruf, kein zweites Geschenk'); }
// Glückwunsch nach dem Sieg (100 kg Kernmetall verkauft, s.won)
{ const { s, g } = fresh(), p = new Phone(s), C = CALLS.find((c) => c.id === 'sieg'), run = (sec, free = true) => { let n = 0; for (let i = 0; i < sec * 10; i++) if (p.tick(0.1, free) === 'ring') n++; return n; };
  s.calls = Object.fromEntries(CALLS.filter((c) => c.id !== 'sieg').map((c) => [c.id, 1])); s.stats.coreSold = 99; check(!dueCall(s) && run(60) === 0, 'vor dem Sieg kein Glückwunsch');
  s.stats.coreSold = 100; s.won = true; check(run(60, false) === 0 && !p.call, 'solange das Sieg-Fenster offen ist, klingelt nichts'); check(run(3) > 0 && p.call === C, 'danach ruft Hanne an');
  p.answer(); g.dispatch({ type: 'callHeard', id: 'sieg' }); p.end(true); check(run(400) === 0 && !dueCall(s), 'der Glückwunsch kommt genau einmal');
  const way = (id) => { const n = C.nodes[id]; return n.ans ? n.ans.flatMap((a) => way(a.to)) : [id]; }; check(C.nodes.a.ans.length === 2 && way('a').join() === 'ende,ende', 'beide Antworten führen zum selben Ende');
  const n = prestigeState(s); n.won = true; check(n.calls.sieg === 1 && !dueCall(n), 'nach dem Neustart mit Bonus kein zweiter Glückwunsch'); }
{ const { s } = fresh(); s.calls = Object.fromEntries(CALLS.filter((c) => c.id !== 'sieg').map((c) => [c.id, 1])); s.won = true; s.stats.coreSold = 200; const c = JSON.parse(JSON.stringify(s)); normalizeState(c); check(dueCall(c).id === 'sieg', 'Spielstand, der schon gewonnen hat: ein Glückwunsch wird nachgeholt'); }
{ const o = newState(6); delete o.calls; o.won = true; o.stats.hits = 900; o.stats.maxDepth = 3000; o.stats.coreSold = 200; o.day = 9; normalizeState(o); check(o.calls.sieg === 1 && o.calls.kern === 1 && !o.calls.nope, 'sehr alter, gewonnener Spielstand: kein Anruf-Stau'); }
// Aufnahmen: die Liste nennt genau die Dateien, die da sind
{ const D = new URL('../../assets/sound/anruf/', import.meta.url), L = JSON.parse(readFileSync(new URL('stimmen.json', D))), ok = new Set(CALLS.flatMap((c) => Object.keys(c.nodes).map((n) => `${c.id}_${n}`)));
  for (const c of CALLS) for (const k in c.nodes) (c.nodes[k].ans || []).forEach((a, i) => ok.add(`spieler/${c.id}_${k}_${i + 1}`));
  check(L['spieler/de'].length === 41 && L.de.length === 47, 'Deutsch ist vollständig: 47 Sätze von Hanne, 41 von dir');
  for (const l of ['de', 'en', 'spieler/de', 'spieler/en']) { const F = readdirSync(new URL(l + '/', D)).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)); check(F.length === L[l].length && L[l].every((f) => ok.has(l.startsWith('spieler/') ? 'spieler/' + f : f) && existsSync(new URL(`${l}/${f}.mp3`, D))), `Aufnahmen ${l} stimmen mit stimmen.json überein (node tools/stimmen.mjs)`); } }
done();
