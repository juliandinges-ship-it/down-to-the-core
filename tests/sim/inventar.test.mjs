// 0.5.277: fünf Plätze, frei belegbar; Eimer in jeder Kombination; ablegen, aufheben, Werkzeugkiste; alte Spielstände
import { check, done } from './_helpers.mjs';
import { Game, newState, normalizeState, prestigeState } from '../../src/game/game.js';
import { TOOLS } from '../../src/data/catalog.js';
import { slotView, wheelSlot, SLOTS } from '../../src/game/inventar.js';
const world = { insideProperty: () => true, materialAt: () => 'erde', dig: () => true, depthAt: () => 1, floorY: () => 0, undermines: () => null };
const mk = (money = 1e7) => { const s = newState(1), g = new Game(s, world); s.minute = 600; s.money = money; return { s, g, D: (type, o = {}) => g.dispatch({ type, ...o }) }; };
const ids = (s) => s.slots.map((q, i) => (q ? slotView(s, i).id : '-')).join(' ');
{ const { s, D } = mk(); check(ids(s) === '- - - - -' && s.tool === 'haende', 'am Anfang nur die Hände, kein Platz belegt');
  D('buyContainer', { id: 'eimer_klein' }); D('buyTool', { id: 'schaufel' }); D('buyTool', { id: 'spitzhacke' }); D('buyTool', { id: 'spitzhacke_plus' });
  check(ids(s) === 'eimer_klein schaufel spitzhacke spitzhacke_plus -', 'Käufe gehen der Reihe nach auf Platz 1 bis 4: ' + ids(s));
  check(s.tool === 'spitzhacke_plus', 'das neue Werkzeug ist gleich in der Hand');
  D('slot', { i: 1 }); check(s.tool === 'schaufel', 'Taste 2: Schaufel'); D('slot', { i: 1 }); check(s.tool === 'haende', 'noch einmal: bloße Hände');
  D('swapSlots', { a: 0, b: 3 }); check(ids(s) === 'spitzhacke_plus schaufel spitzhacke eimer_klein -', 'Plätze tauschen'); D('swapSlots', { a: 2, b: 4 }); check(ids(s) === 'spitzhacke_plus schaufel - eimer_klein spitzhacke', 'auch auf einen leeren Platz');
  D('slot', { i: 0 }); check(s.tool === 'spitzhacke_plus', 'die Tasten folgen der neuen Belegung');
  let k = 0; const seen = []; while (k++ < 3) { D('slot', { i: wheelSlot(s, 1), keep: true }); seen.push(s.tool); } check(seen.join() === 'schaufel,spitzhacke,spitzhacke_plus', 'Mausrad nur über Werkzeuge, die dabei sind');
  D('buyTool', { id: 'loeffel' }); const r = D('buyTool', { id: 'spaten' }); check(r.ok && r.chest && s.chest.join() === 'spaten' && s.tool !== 'spaten' && s.tools.includes('spaten'), 'alle Plätze voll: Neues wartet in der Kiste');
  check(D('equip', { id: 'spaten' }).reason === 'notWithYou', 'aus der Kiste kann man nicht einfach so wechseln');
  D('packTool', { id: 'spaten' }); check(s.tool === 'spaten' && s.chest.length === 1 && ids(s).includes('spaten'), 'einpacken tauscht gegen ein Werkzeug derselben Art');
  D('packTool', { id: s.chest[0], i: 0 }); check(s.chest.join() === 'spitzhacke_plus', 'oder gegen den gewählten Platz');
  check(D('packTool', { id: 'spitzhacke_plus', i: s.slots.findIndex((q) => q.c) }).reason === 'slotsFull', 'ein Eimer wird dabei nicht verdrängt'); }
{ const { s, D } = mk(); D('buyTool', { id: 'spitzhacke' }); const r = D('dropTool', { x: 3, y: -20, z: 4 });
  check(r.ok && s.lying.length === 1 && s.tool === 'haende' && ids(s) === '- - - - -' && s.tools.includes('spitzhacke'), 'abgelegtes Werkzeug liegt in der Welt und gehört dir weiter');
  const o = normalizeState(JSON.parse(JSON.stringify(s))); check(o.lying[0].x === 3 && ids(o) === '- - - - -', 'Speichern und Laden: es liegt noch da');
  D('takeTool', { id: 'spitzhacke' }); check(s.lying.length === 0 && s.tool === 'spitzhacke', 'wieder aufheben');
  D('dropTool', { x: 0, y: 0, z: 0 }); for (const id of ['loeffel', 'gartenschaufel', 'schaufel', 'spaten', 'presslufthammer']) D('buyTool', { id }); check(D('takeTool', { id: 'spitzhacke' }).reason === 'slotsFull' && s.lying.length === 1, 'aufheben geht nur mit freiem Platz');
  D('storeTool', { id: 'loeffel' }); D('packTool', { id: 'spitzhacke' }); check(s.lying.length === 0 && s.tool === 'spitzhacke' && s.chest.join() === 'loeffel', 'in die Kiste legen, Abgelegtes zurückholen'); }
{ // Eimer in jeder Kombination
  const { s, g, D } = mk(); for (let i = 0; i < 3; i++) check(D('buyContainer', { id: 'eimer_klein' }).ok, 'Eimer ' + (i + 1) + ' gekauft');
  check(ids(s) === 'eimer_klein eimer_klein eimer_klein - -' && s.conts.filter((c) => c.where === 'belt').length === 2, 'drei Eimer gleichzeitig dabei'); D('buyTool', { id: 'spaten' });
  let n = 0; while (n++ < 40) { g.digCooldown = 0; s.stamina = 100; const r = g.dispatch({ type: 'dig', x: 0, y: -1, z: 1, px: 0, py: 0, pz: 0 }); if (!r.ok) { check(r.reason === 'full', 'Schluss, wenn alle voll sind'); break; } }
  const kg = () => s.conts.reduce((a, c) => a + g.loadOf(c.load), 0); check(Math.abs(kg() - 15) < 0.01, 'graben füllt einen nach dem anderen: ' + kg() + ' kg');
  check(Math.abs(g.loadSlow() - 0.7 * 0.95) < 0.001 && !g.canRun(), 'volle Eimer am Gürtel bremsen (0.5.284: je 15 %, kein Rennen)');
  s.placed.push({ t: 'trichter', x: 0, y: 0, z: 0, load: {} }); for (let i = 0; i < 3; i++) check(D('dumpInto', { index: 0 }).ok, 'ausleeren ' + (i + 1)); check(kg() < 0.01 && Math.abs(g.loadOf(s.placed[0].load) - 15) < 0.01, 'dreimal E leert alle drei, nichts geht verloren');
  for (const c of s.conts) c.load = { erde: 5 }; const m = s.money; D('sell', { near: [] }); check(s.money > m && kg() < 0.01, 'auf der Waage zählt auch, was am Gürtel hängt');
  if (s.held === s.slots[1].c) D('slot', { i: 0 }); D('slot', { i: 1 }); check(s.held === s.slots[1].c, 'Taste 2 nimmt den zweiten Eimer in die Hand'); D('slot', { i: 1 }); check(s.held === null, 'noch einmal: an den Gürtel');
  D('slot', { i: 0 }); D('dropCont', { x: 1, y: 0, z: 1 }); check(ids(s) === '- eimer_klein eimer_klein spaten -', 'abgestellt macht der Eimer seinen Platz frei');
  D('buyContainer', { id: 'schubkarre' }); check(!s.slots.some((q) => q && g.isBarrow(s.conts.find((c) => c.uid === q.c))) && g.holdingBarrow() && D('slot', { i: 1 }).reason === 'barrowFirst', 'Schubkarre belegt keinen Platz, Eimer erst nach dem Abstellen');
  check(D('buyContainer', { id: 'schubkarre' }).ok && s.conts.filter((c) => c.id === 'schubkarre').length === 2 && s.conts.at(-1).where === 'world', 'zweite Schubkarre steht bereit (0.5.312)'); const r = D('buyContainer', { id: 'eimer_gross' }); check(r.ok && r.belt && s.conts.at(-1).where === 'belt', 'neuer Eimer kommt neben der Schubkarre an den Gürtel');
  const mix = mk(); for (const id of ['eimer_gross', 'eimer_gross', 'eimer_klein', 'eimer_gross', 'eimer_klein']) mix.D('buyContainer', { id }); check(mix.s.slots.every(Boolean) && mix.s.conts.length === 5, 'auch fünf Eimer gemischt: ' + ids(mix.s)); }
{ // alter Spielstand
  const o = newState(3); delete o.slots; delete o.chest; delete o.lying; o.tools = TOOLS.map((t) => t.id).filter((id) => id !== 'thermobohrer'); o.tool = 'presslufthammer'; o.conts = [{ uid: 1, id: 'eimer_gross', where: 'hand', load: { erde: 3 } }]; o.nextUid = 2; o.held = 1; normalizeState(o);
  check(ids(o) === 'eimer_gross spaten spitzhacke_plus bohrer_industrie sauger_industrie' && o.tool === 'bohrer_industrie', 'alter Spielstand: Eimer und bestes Werkzeug je Art dabei'); check(o.chest.length === 9 && o.tools.length === 14, 'der Rest wartet in der Kiste, nichts fehlt');
  const p = newState(1); p.meta = { shards: 99, runs: 1, perks: { ausruestung: 3 }, best: {} }; p.stats.maxDepth = 1200; const n = prestigeState(p, { shards: 0, runs: 2, perks: { ausruestung: 3 }, best: {} }); check(ids(n).startsWith('spitzhacke spitzhacke_plus presslufthammer') && n.slots.length === SLOTS, 'Neustart-Bonus legt die Startwerkzeuge in die Plätze'); }
done();
