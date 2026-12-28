// 0.5.315 Spielanfang: Preise, Fortschritt der Ziele, Lore vor Band, Hinweise zur Nacht
import { check, done } from './_helpers.mjs';
import { readFileSync } from 'node:fs';
import { Game, newState, normalizeState } from '../../src/game/game.js';
import { TOOLS, CONTAINERS, PLACEABLES, SKILLS, GOALS, skillPrice, trackMetres } from '../../src/data/catalog.js';
import { Rails } from '../../src/game/rails.js';
const P = (L, id) => L.find((q) => q.id === id).price;
check(P(TOOLS, 'schaufel') === 60 && P(TOOLS, 'spaten') === 150 && P(TOOLS, 'spitzhacke') === 280 && P(CONTAINERS, 'schubkarre') === 80, 'Werkzeuge und Schubkarre günstiger');
check(P(PLACEABLES, 'lore') === 250 && P(PLACEABLES, 'gleis') === 25 && P(PLACEABLES, 'band') === 40 && P(PLACEABLES, 'steilband') > 40, 'Lore 250 €, Gleis 25 €/m, Band 40 €/m');
const way = (m) => [250 + 25 * m, 40 * m]; check(way(20)[0] < way(20)[1] && way(10)[0] > way(10)[1], 'ab rund 17 m ist die Lore billiger als das Band');
const k = SKILLS.find((q) => q.id === 'kraft'); check(skillPrice(k, 0) === 2.5 && skillPrice(k, 4) === Math.round(5 * 1.8 ** 4 * 50) / 100 && skillPrice(k, 5) === Math.round(5 * 1.8 ** 5 * 100) / 100, 'Fähigkeiten bis Stufe 5 zum halben Preis, danach wie bisher');
check(SKILLS.filter((q) => q.easy).length === 6 && skillPrice(SKILLS.find((q) => q.id === 'technik'), 0) === 2000, 'nur die sechs Grundfähigkeiten');
const s = newState(1), g = new Game(s, { insideProperty: () => true, materialAt: () => 'erde', depthAt: () => 1 }), G = (id) => GOALS.find((q) => q.id === id);
s.stats.soldKg = 320.7; check(G('sold500').prog(s).join() === '320.7,500,kg', 'Fortschritt: 320 von 500 kg');
check(GOALS.filter((q) => q.prog).every((q) => { const [h, n, u] = q.prog(newState(2)); return h === 0 && n > 0 && ['kg', 'm', '€'].includes(u); }), 'jeder Fortschritt beginnt bei 0');
check(['sold200', 'sold500', 'cart1000', 'belt1000', 'depth35', 'depth2000', 'hopper', 'barrow', 'core'].every((id) => G(id).prog), 'alle Ziele mit Menge, Tiefe, Strecke oder Sparbetrag');
s.placed.push({ t: 'gleis', len: 6 }, { t: 'gleis_kurve', r: 2 }); check(Math.abs(trackMetres(s) - 9.14) < 0.01, 'Kurven zählen als Gleis mit');
{ let n = 0; const v = { t: 'lore', id: 1, x: 0, y: 0, z: 0, load: { erde: 100 } }, T = { x: 0, y: 0, z: 0, r: 3, load: {}, cap: 60, fed: (kg) => { n += kg; } }, R = new Rails(g, () => [T]); R.dump(v, 80, T); check(n === 60 && v.load.erde === 40, 'Auskippen meldet die Menge an die Annahme (' + n + ' kg)'); }
{ const e = newState(1), h = new Game(e, { insideProperty: () => true }); e.conts = [{ uid: 1, id: 'eimer_klein', where: 'hand', load: { erde: 5 } }]; e.held = 1; check(Math.abs(h.loadSlow() - 0.95) < 1e-9, 'voller Eimer bremst 5 %'); }
{ const o = newState(2); o.goalVer = 8; o.goal = 12; o.goalDone = []; o.stats.soldKg = 9000; o.stats.beltPit = 1; o.stats.beltKg = 5000; o.placed.push({ t: 'band', x: 0, y: 0, z: 0, len: 20 }); o.money = 7; normalizeState(o); check(GOALS[o.goal].id === 'pick' && o.goalDone.includes('cart') && o.money === 7, 'Spielstand mit Band: bleibt beim Ziel Spitzhacke, Lore ist kein Muss mehr'); }
{ const q = readFileSync(new URL('../../src/ui/i18n.js', import.meta.url), 'utf8'); check(q.split('shopSoon:').length === 3 && q.split('shopShut:').length === 3, 'Nachthinweis deutsch und englisch'); }
{ const m = readFileSync(new URL('../../src/main.js', import.meta.url), 'utf8'); check(/\? 6\.2 : 4\.0\)/.test(m) && /shopNote\(\)/.test(m), 'Gehen 4,0 m/s, Hinweis eingebaut'); }
done();
