import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { TOOLS, TOOL_UP, toolUpPrice } from '../../src/data/catalog.js';
// 0.5.109: Werkzeug-Upgrades – 3 Stufen, je +10 % Abbaumenge und −5 % Pause, Preis ×1,6
const s = newState(1); s.money = 100000; s.tools.push('spaten'); s.tool = 'spaten';
const game = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true });
game.isOpen = () => true;
const sp = TOOLS.find((t) => t.id === 'spaten');
const i0 = game.digInterval(sp);
const p1 = toolUpPrice(sp, 0), p2 = toolUpPrice(sp, 1), p3 = toolUpPrice(sp, 2);
check(Math.abs(p2 / p1 - 1.6) < 0.02 && Math.abs(p3 / p2 - 1.6) < 0.02, 'Preis steigt je Stufe um den Faktor 1,6 (' + [p1, p2, p3].join(' / ') + ' €)');
const m0 = s.money;
check(game.dispatch({ type: 'buyToolUp', id: 'spaten' }).ok && s.toolUp.spaten === 1 && Math.abs(m0 - s.money - p1) < 0.01, 'Stufe 1 gekauft, Geld abgezogen');
check(Math.abs(game.digInterval(sp) / i0 - 0.95) < 1e-9, 'Pause −5 % pro Stufe');
game.dispatch({ type: 'buyToolUp', id: 'spaten' }); game.dispatch({ type: 'buyToolUp', id: 'spaten' });
check(s.toolUp.spaten === TOOL_UP.max, 'maximal ' + TOOL_UP.max + ' Stufen');
check(game.dispatch({ type: 'buyToolUp', id: 'spaten' }).ok === false && s.toolUp.spaten === 3, 'vierte Stufe wird abgelehnt');
check(game.dispatch({ type: 'buyToolUp', id: 'schaufel' }).ok === false, 'nicht besessenes Werkzeug lässt sich nicht verbessern');
// Abbaumenge: +10 % je Stufe
const kg = (lvl) => { const g2 = new Game(Object.assign(newState(1), { tools: ['haende', 'spaten'], tool: 'spaten', toolUp: { spaten: lvl } }), { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true }); g2.digTarget = () => ({ cap: 1e6, load: g2.s.carry, blocked: null }); g2.dispatch({ type: 'dig', x: 0, y: 0, z: 0 }); return Object.values(g2.s.carry).reduce((a, b) => a + b, 0); };
const k0 = kg(0), k3 = kg(3);
check(k0 > 0 && Math.abs(k3 / k0 - 1.3) < 0.02, 'Abbaumenge Stufe 3 = +30 % (' + k0 + ' → ' + k3 + ' kg)');
// alte Spielstände ohne toolUp
const old = newState(2); delete old.toolUp;
const g3 = new Game(old, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true });
check(g3.toolLvl('spaten') === 0, 'alter Stand ohne toolUp funktioniert');
done();
