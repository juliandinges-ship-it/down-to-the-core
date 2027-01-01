// 0.5.290: Steckbrief mit allen Werten, Rückverkauf am Computer, Schubkarren warten vor dem Laden
import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { TOOLS, CONTAINERS, resaleTool, toolUpPrice } from '../../src/data/catalog.js';
import { wareFacts, perMinute } from '../../src/ui/steckbrief.js';
const W = { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true };
const s = newState(3), g = new Game(s, W), T = (id) => TOOLS.find((t) => t.id === id); s.minute = 720; s.money = 1000;
for (const t of TOOLS) if (t.id !== 'haende') { const F = wareFacts(s, { kind: 'tool', id: t.id }); check(F.rows.length >= (t.sucks ? 6 : 11) && F.rows.every((r) => r.name && r.now && !/undefined|NaN/.test(r.now + r.mine)), 'Steckbrief ' + t.id + ': ' + F.rows.length + ' Werte'); }
for (const c of CONTAINERS) if (!['haende', 'eimer_start'].includes(c.id)) check(wareFacts(s, { kind: 'container', id: c.id }).rows.every((r) => r.now && !/undefined|NaN/.test(r.now)), 'Steckbrief ' + c.id);
check(g.dispatch({ type: 'buyTool', id: 'gartenschaufel' }).ok, 'Gartenschaufel gekauft');
{ const F = wareFacts(s, { kind: 'tool', id: 'schaufel' }); check(F.mine === 'Gartenschaufel' && F.rows[0].better === true && F.rows.find((r) => /Ausdauer/.test(r.name)).better === false, 'Vergleich mit deinem besten Werkzeug dieser Art: mehr Abbau ist besser, mehr Ausdauer schlechter'); check(perMinute(T('schaufel')) === 10 / 0.75 * 60, 'Abbau pro Minute stimmt'); }
// Rückverkauf
let m = s.money; s.toolUp.gartenschaufel = 1; const want = Math.round((22 + toolUpPrice(T('gartenschaufel'), 0)) * 50) / 100; check(resaleTool(s, T('gartenschaufel')) === want, 'halber Preis, Verbesserungen zählen mit');
check(g.dispatch({ type: 'sellTool', id: 'gartenschaufel' }).ok && Math.abs(s.money - m - want) < 0.011 && !s.tools.includes('gartenschaufel') && !s.slots.some((q) => q && q.t === 'gartenschaufel') && s.tool === 'haende' && !s.toolUp.gartenschaufel, 'verkauft: Geld da, Werkzeug weg, Hände frei');
check(!g.dispatch({ type: 'sellTool', id: 'gartenschaufel' }).ok && !g.dispatch({ type: 'sellTool', id: 'haende' }).ok, 'was man nicht hat, kann man nicht verkaufen, Hände auch nicht'); check(g.dispatch({ type: 'buyTool', id: 'gartenschaufel' }).ok, 'man kann es wieder kaufen');
s.minute = 180; check(g.dispatch({ type: 'sellTool', id: 'gartenschaufel' }).reason === 'closed', 'nachts ist zu'); s.minute = 720;
// Schubkarre
check(g.dispatch({ type: 'buyContainer', id: 'schubkarre', deliver: { x: 29.6, y: null, z: 17, yaw: 0 } }).ok, 'Schubkarre gekauft'); const c = s.conts.find((q) => q.id === 'schubkarre'); check(c.where === 'world' && c.x === 29.6 && s.held !== c.uid, 'sie steht vor dem Laden');
c.load = { erde: 5 }; check(g.dispatch({ type: 'sellCont', uid: c.uid }).reason === 'notEmpty', 'voll nimmt sie der Laden nicht'); c.load = {}; m = s.money; check(g.dispatch({ type: 'sellCont', uid: c.uid }).ok && s.money === m + 40 && !s.containers.includes('schubkarre'), 'leer: 40 € zurück, danach wieder kaufbar');
g.dispatch({ type: 'buyContainer', id: 'eimer_klein' }); const e = s.conts.find((q) => q.id === 'eimer_klein'); check(e.where === 'hand' && g.dispatch({ type: 'sellCont', uid: e.uid }).ok && s.held === null && !s.slots.some((q) => q && q.c === e.uid), 'Eimer aus der Hand verkauft');
done();
