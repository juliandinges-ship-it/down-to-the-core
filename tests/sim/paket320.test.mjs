// 0.5.320: kein Lager mehr: Teile werden beim Aufstellen bezahlt und beim Abbauen voll ausgezahlt, Kohle gibt es als Sack im Laden
import { check, done } from './_helpers.mjs';
import { Game, newState, normalizeState } from '../../src/game/game.js';
import { PLACEABLES, itemPrice } from '../../src/data/catalog.js';
import { BAGGER } from '../../src/game/logistics.js';
import { syncSlots } from '../../src/game/inventar.js';
const W = { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true, depthAt: () => 1, floorY: () => 0 };
const mk = (money = 1e4) => { const s = newState(1), g = new Game(s, W); s.conts = []; s.held = null; s.money = money; s.minute = 720; return { s, g }; };
const it = (id) => PLACEABLES.find((p) => p.id === id), put = (g, item, o = {}) => g.dispatch({ type: 'place', item, x: 0, y: 0, z: 0, yaw: 0, ...o });
{ // jedes Teil: aufstellen und abbauen ist ein Nullsummenspiel, auch nachts, und nichts landet im Lager
  let n = 0; for (const p of PLACEABLES) { if (p.hidden || p.needs || p.id === 'verteiler') continue; const { s, g } = mk(1e8); s.minute = 180; if (p.requires) s.gear.push(p.requires); s.known = { lok: 1, tbm: 1 };
    const L = p.unit === 'm' ? { len: 7.3 } : {}, r = put(g, p.id, L); if (!r.ok) { console.log('  (nicht frei aufstellbar: ' + p.id + ' ' + r.reason + ')'); continue; }
    const paid = 1e8 - s.money, stock = Object.values(s.items).some((v) => v > 0); const u = g.dispatch({ type: 'unplace', index: s.placed.indexOf(r.p) }); n++;
    if (!(paid > 0 && u.ok && Math.abs(s.money - 1e8) < 0.01 && !stock && !Object.values(s.items).some((v) => v > 0))) check(false, `${p.id}: bezahlt ${paid}, zurück ${u.money}`); }
  check(n > 25, n + ' Teile: beim Aufstellen bezahlt, beim Abbauen genau so viel zurück'); }
{ const { s, g } = mk(100); check(put(g, 'generator').reason === 'money' && s.money === 100 && !s.placed.length, 'zu wenig Geld: nichts gebaut, nichts bezahlt'); check(put(g, 'tbm').reason === 'needDeep', 'Voraussetzungen gelten weiter'); }
{ const { s, g } = mk(1000); const r = put(g, 'leiter', { n: 2 }); check(s.money === 976, 'zwei Leiterteile 24 €'); g.dispatch({ type: 'ladderUp', index: 0, k: 3 }); check(s.money === 940 && r.p.n === 5, 'Verlängern kostet'); s.money = 10; check(g.dispatch({ type: 'ladderUp', index: 0 }).reason === 'money', 'ohne Geld keine Verlängerung'); g.dispatch({ type: 'unplace', index: 0 }); check(s.money === 70, 'fünf Teile 60 € zurück'); }
check(BAGGER.beltPer === it('band').price, 'der Tunnelbagger zahlt je Meter Band denselben Preis (sonst brächte Abbauen Gewinn)');
{ // Barren: gehen beim Aufstellen weg, kommen als Geld zurück
  const { s, g } = mk(1e5), b = it('bleispeicher'); check(put(g, 'bleispeicher').reason === 'noMetal' && s.money === 1e5, 'ohne Barren geht es nicht');
  s.placed.push({ t: 'lager', x: 9, y: 0, z: 0, load: { bleibarren: 200 } }); const r = put(g, 'bleispeicher'); check(r.ok && s.placed[0].load.bleibarren === 200 - b.needs.bleibarren && s.money === 1e5 - b.price, 'mit Barren: Geld und Barren weg'); }
{ // alte Spielstände
  const s = newState(1); s.money = 100; s.conts = []; s.items.leiter = 5; s.items.generator = 2; s.items.band = 12.5; s.coalKg = 60; s.cells = { akku: [5] };
  const n = normalizeState(JSON.parse(JSON.stringify(s))); check(n.money === 100 + 60 + 800 + 920 + 500, 'Lager voll ausgezahlt (' + n.money + ' €)');
  check(!Object.values(n.items).some((v) => v > 0) && n.coalKg === undefined && !n.cells && n.known.generator === 1, 'Lager leer');
  const K = n.conts.filter((c) => c.id === 'kohlesack'); check(K.length === 3 && K.map((c) => c.load.kohle).join() === '25,25,10' && n.stockOut.sacks === 3, 'Kohle steht als Säcke vor dem Laden');
  const m = normalizeState(JSON.parse(JSON.stringify(n))); check(m.money === n.money && m.conts.length === n.conts.length, 'nur einmal'); }
{ // Sack Kohle
  const { s, g } = mk(1000); s.placed.push({ t: 'generator', x: 0, y: 0, z: 0, fuel: 40 }); const gen = s.placed[0];
  check(g.dispatch({ type: 'refuel', index: 0 }).reason === 'noCoal' && s.money === 1000, 'der Generator kauft nichts mehr selbst');
  s.minute = 180; check(g.dispatch({ type: 'buyCoal' }).reason === 'closed', 'nachts zu'); s.minute = 720;
  s.conts = [{ uid: 900, id: 'eimer_klein', where: 'hand', load: {} }]; s.held = 900; syncSlots(s);
  const r = g.dispatch({ type: 'buyCoal' }), h = g.held(); check(r.ok && r.where === 'hand' && s.money === 800 && h.id === 'kohlesack' && h.load.kohle === 25 && s.conts[0].where === 'belt', 'Sack in der Hand, der Eimer hängt am Gürtel');
  check(!s.slots.some((q) => q && q.c === h.uid), 'der Sack belegt keinen Platz'); s.tools.push('gartenschaufel'); s.tool = 'gartenschaufel'; check(g.dispatch({ type: 'dig', x: 0, y: -1, z: 1 }).reason === 'sackHands', 'mit dem Sack in der Hand gräbt man nicht hinein');
  check(g.dispatch({ type: 'refuel', index: 0 }).ok && gen.fuel === 50 && g.held().load.kohle === 15, 'eingefüllt, was passt, der Rest bleibt im Sack');
  gen.fuel = 0; g.dispatch({ type: 'refuel', index: 0 }); check(gen.fuel === 15 && !g.held() && !s.conts.some((c) => c.id === 'kohlesack'), 'leerer Sack ist weg');
  s.conts = [{ uid: 901, id: 'schubkarre', where: 'hand', load: {} }]; s.held = 901; s.money = 1000; const cap = g.capOf(s.conts[0]); let k = 0; while (g.dispatch({ type: 'buyCoal', deliver: { x: 1, z: 2 } }).where === 'barrow') k++;
  check(k === Math.floor(cap / 25) && s.conts.filter((c) => c.id === 'kohlesack' && c.where === 'world').length === 1, `Schubkarre nimmt ${k} Säcke, der nächste liegt vor dem Laden`);
  const w = s.conts.find((c) => c.id === 'kohlesack'); s.conts[0].load = { erde: 5 }; check(g.dispatch({ type: 'pourCont', uid: w.uid }).reason === 'targetFull', 'in den Sack passt nichts anderes'); check(g.dispatch({ type: 'pourCont', uid: w.uid, take: true }).ok && s.conts.length === 1 && s.conts[0].load.kohle === 25, 'Sack in die Karre geleert'); }
void itemPrice; done();
