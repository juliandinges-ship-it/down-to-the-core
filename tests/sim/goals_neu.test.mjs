// 0.5.249: Ziele der ersten Stunde (Julian: Variante A) – kleine Schritte bis zum Band, kurze Texte, alte Spielstände
import { check, done, openGoals } from './_helpers.mjs';
import { Game, newState, normalizeState } from '../../src/game/game.js';
import { GOALS, START } from '../../src/data/catalog.js';
import { TIPS } from '../../src/data/tips.js';
const ids = GOALS.map((g) => g.id), G = (id) => GOALS.find((g) => g.id === id);
check(START.map((g) => g.id).join() === 'dig2,sell1,upgrade1,stones,shovel1,skill1,bucket2,trowel,sold200,sold500,barrow', 'erste Schritte bis zur Schubkarre, ohne „Baumodus öffnen“');
check([2, 3, 4, 5, 5, 5, 6, 10, 15, 20, 25].every((v, i) => GOALS[i].reward === v), 'Belohnungen wie in Variante A');
check(new Set(ids).size === ids.length && !ids.includes('depth5'), 'Ziel-IDs sind eindeutig, „5 m tief“ gibt es nicht mehr');
const len = (x) => x.replace(/\{k:\w+\}/g, 'E').length;
check(GOALS.every((g) => g.text.de && g.text.en && g.reward >= 0 && len(g.text.de) <= 90 && len(g.text.en) <= 90), 'alle Texte deutsch und englisch, höchstens 90 Zeichen');
const r = GOALS.slice(START.length, -1).filter((g) => g.id !== 'core' && !g.id.startsWith('m_')).map((g) => g.reward); check(G('depth35').reward >= 400 && G('depth1000').reward > G('depth450').reward && r.every((v) => v >= 150), 'nach dem Band spürbare Belohnungen');
check(TIPS.some((x) => x.id === 'erstesband'), 'Anleitung zum ersten Band steht im Handbuch');
const s0 = newState(1); check(s0.goalVer === 13 && s0.goalDone.length === 0, 'neuer Spielstand: Zielversion 13, nichts erledigt');
check(GOALS.every((g) => g.check(s0) === false), 'auf einem leeren Spielstand ist jedes Ziel offen');

// Spielverlauf bis zum Band
const s = newState(1), g = new Game(s, { insideProperty: () => true, materialAt: () => 'erde', dig: () => true, depthAt: () => 0.3 });
const ev = []; g.on((e) => { if (e.type === 'goal') { ev.push(e.goal.id); g.claim(e.goal.id); } }); // (whoever collects at once has the money as before) s.minute = 10 * 60;
const hit = () => { g.digCooldown = 0; s.stamina = 100; g.dispatch({ type: 'dig', x: 0, y: -1, z: 0 }); g.goalCheck(); };
const act = (cmd) => { const q = g.dispatch(cmd); g.goalCheck(); return q; };
hit(); check(s.goal === 0 && s.money === 0, 'ein Schlag reicht noch nicht');
hit(); check(ev[0] === 'dig2' && s.money === 2, 'zweiter Schlag: +2 €');
act({ type: 'sell' }); check(ev.includes('sell1') && s.money >= 5, 'erste Ladung verkauft: +3 €');
check(act({ type: 'buyContainer', id: 'eimer_klein' }).ok && ev.includes('upgrade1'), 'das Geld reicht für den ersten Eimer');
check(s.money >= 5, 'danach reicht es sofort für die Fähigkeit Kraft (' + s.money.toFixed(2) + ' €)');
s.money += 6; s.stats.stoneKg = 2; g.goalCheck(); check(ev.at(-1) === 'stones', '2 kg Steine gesammelt: +5 €'); check(act({ type: 'buyTool', id: 'kinderschaufel' }).ok && ev.at(-1) === 'shovel1', 'Kinderschaufel gekauft: +5 €'); check(act({ type: 'learn', id: 'kraft' }).ok && ev.includes('skill1'), 'Kraft gelernt: +5 €');
s.money = 500; act({ type: 'buyContainer', id: 'eimer_gross' }); act({ type: 'buyTool', id: 'gartenschaufel' }); check(ev.includes('bucket2') && ev.includes('trowel'), 'großer Eimer und Gartenschaufel zählen');
s.stats.soldKg = 200; g.goalCheck(); check(ev.at(-1) === 'sold200', '200 kg zählen, 500 kg kommt danach'); s.stats.soldKg = 500; g.goalCheck(); act({ type: 'buyContainer', id: 'schubkarre' }); check(ev.includes('sold200') && ev.includes('barrow') && !ev.includes('build1'), '200 kg und Schubkarre zählen, Baumodus noch offen');
check(openGoals(s) === 'cart,belt,power,pick', 'nach der Schubkarre sind vier Wege offen');
s.money = 1000; act({ type: 'buyTool', id: 'spitzhacke' }); s.placed.push({ t: 'gleis', x: 9, y: 0, z: 0, yaw: 0, len: 6, h: 0 }, { t: 'lore', id: 7, x: 9, y: 0, z: 0, yaw: 0, load: {} }); s.placed[0].len = 8; g.goalCheck(); check(!ev.includes('pick') && !ev.includes('cart'), 'Spitzhacke kaufen und Lore aufs Gleis stellen bringt nichts (0.5.358)'); s.stats.cartKg = 300; g.goalCheck(); check(ev.at(-1) === 'cart', '300 kg mit der Lore verkauft'); s.stats.cartKg = 1000; g.goalCheck(); check(ev.at(-1) === 'cart1000', '1.000 kg mit der Lore verkauft');
s.placed.push({ t: 'generator', x: 20, y: 0, z: 0, fuel: 0 }); g.goalCheck(); check(ev.at(-1) !== 'power', 'Generator ohne Kohle zählt nicht'); s.placed.at(-1).fuel = 5; g.goalCheck(); check(!ev.includes('power'), 'auch nicht, solange nichts daran hängt'); s.stats.w = { strom: 3 }; g.goalCheck(); check(ev.at(-1) === 'power', 'drei Minuten Strom für eine Maschine');
s.placed.push({ t: 'band', x: 5, y: 0, z: 0, len: 14 }); s.stats.pitKg = 12; g.goalCheck(); check(!ev.includes('belt'), 'loses Band und ein Eimer in der Annahme reichen nicht');
let m0 = s.money; s.stats.beltPit = 1; s.stats.beltKg = 200; g.goalCheck(); check(ev.includes('belt') && !ev.includes('belt1000') && Math.abs(s.money - m0 - 200) < 1e-6, 'das Band liefert: +200 €');
m0 = s.money; s.stats.beltKg = 1000; g.goalCheck(); check(ev.includes('belt1000') && Math.abs(s.money - m0 - 300) < 1e-6, '1.000 kg über das Band: +300 €');
// wer die Schubkarre auslässt und gleich ein Band baut, bleibt nicht hängen
check(G('barrow').check({ conts: [], stats: { beltPit: 1 } }) && G('bucket2').check({ conts: [], stats: { beltPit: 1 } }), 'mit fertigem Band sind Eimer und Schubkarre kein Muss mehr');
check(G('pick').check({ stats: { w: { loose: 60 } } }) && G('hammer').check({ stats: { w: { etool: 10000 } } }), 'gelöster Fels und elektrisch Gegrabenes zählen');
check(G('sole').check({ shafts: [{ soles: [40] }] }) && !G('sole').check({ shafts: [{ soles: [] }] }), 'erste Sohle');

// alte Spielstände (Version 2, Reihenfolge bis 0.5.248): nichts doppelt bezahlt, kein Rücksprung an den Anfang
const load = (goal, f) => { const o = newState(2); o.goalVer = 2; o.goal = goal; o.goalDone = []; o.money = 123; delete o.stats.beltKg; f(o); normalizeState(o); new Game(o, { insideProperty: () => true, materialAt: () => 'erde', dig: () => true, depthAt: () => 1 }).goalCheck(); return o; };
const a = load(8, (o) => { o.tools = ['haende', 'spaten', 'spitzhacke']; o.stats.maxDepth = 40; o.stats.soldKg = 4000; o.stats.pitKg = 3500; o.stats.beltPit = 1; o.placed.push({ t: 'band', x: 1, y: 0, z: 0, len: 14 }); });
check(openGoals(a) === 'cart,hopper,power,lift' && a.money === 123 && a.goalVer === 13, 'Spielstand mit Band: weiter beim ersten neuen offenen Ziel, ohne Nachzahlung (' + openGoals(a) + ')');
const b = load(8, (o) => { o.tools = ['haende', 'spitzhacke']; o.stats.maxDepth = 40; }); // Band wieder abgebaut
check(b.goalDone.includes('belt') && b.goalDone.includes('skill1') && openGoals(b).split(',')[2] === 'power' && b.money === 123, 'Band wieder abgebaut: es zählt trotzdem');
const c = load(3, (o) => { o.tools = ['haende', 'kinderschaufel']; o.stats.soldKg = 60; o.stats.hits = 9; o.conts.push({ uid: 9, id: 'eimer_klein', where: 'hand', load: {} }); });
check(openGoals(c) === 'stones' && c.money === 123, 'wer bei „5 m tief“ stand, ist jetzt bei den Steinen');
const d = load(15, (o) => { o.stats.maxDepth = 2900; o.shafts = [{ soles: [40] }]; o.stats.soldKg = 1e6; }); check(!d.goalDone.includes('core') && d.goalDone.includes('tbm') && d.goalDone.includes('sole') && d.money === 123, 'später Spielstand: Erreichtes ist abgehakt');
const copy = JSON.parse(JSON.stringify(a)); normalizeState(copy); check(copy.goal === a.goal && copy.goalDone.length === a.goalDone.length, 'Speichern und Laden behält den Fortschritt');
const v1 = newState(3); v1.goalVer = undefined; delete v1.goalDone; v1.goal = 9; v1.stats.soldKg = 5; normalizeState(v1); check(v1.goalVer === 13 && v1.goalDone.includes('sell1'), 'sehr alte Spielstände werden auch umgestellt');
done();
