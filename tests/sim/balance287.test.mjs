// 0.5.287: Zielbelohnungen im Mittelteil, Akku, Erdwärme, Industriebohrer
import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { GOALS, PLACEABLES, TOOLS, TOOL_UP, toolUpPrice } from '../../src/data/catalog.js';
const world = { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true, depthAt: () => 5, undermines: () => null, floorY: () => 0 };
// ---- Ziele, Strom, Werkzeug
{ const R = (id) => GOALS.find((g) => g.id === id).reward; check(['depth80', 'hammer', 'depth150', 'pump', 'crusher'].map(R).join() === '4000,5000,8000,2500,10000', 'Belohnungen im Mittelteil (Pumpe und Brecher seit 0.5.358 unter dem Kaufpreis)'); check(R('power') === 250 && R('hopper') >= 250, 'Trichter ist bezahlt, der Generator gehört seit 0.5.318 zu den Kosten des Bandes'); }
const P = (id) => PLACEABLES.find((p) => p.id === id).price; check(P('akku') === 3000 && P('geothermie') === 150000, 'Akku und Erdwärme bezahlbar'); { const s = newState(1), g = new Game(s, world); s.placed.push({ t: 'geothermie', x: 0, y: -1200, z: 0 }); g.powerTick(0.1); check(!!g.powerUse('a', 0, -1200, 5, 290) && !g.powerUse('b', 0, -1200, 5, 40), 'Erdwärme: 300 kW'); }
{ const a = TOOLS.find((t) => t.id === 'bohrer_profi'), b = TOOLS.find((t) => t.id === 'bohrer_industrie'); let c = 0; for (let i = 0; i < TOOL_UP.max; i++) c += toolUpPrice(a, i); check(b.price > c * 1.5, 'Industriebohrer teurer als alle Verbesserungen des Profibohrers (' + Math.round(c) + ' €)'); }
done();
