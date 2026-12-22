// 0.5.239: Boxen in der Ankaufshalle füllen sich mit den Verkäufen
import { check, done } from './_helpers.mjs';
import { Game, newState, normalizeState } from '../../src/game/game.js';
import { autoSell } from '../../src/game/logistics.js';
import { bayFill, bayView, bayNight, BAY_FULL } from '../../src/game/boxen.js';
import { heapH, heapFront, BAY } from '../../src/world/halle.js';
const s = newState(3), g = new Game(s, { insideProperty: () => true, canBuild: () => true });
check(bayView(s).map((b) => b.mat).join() === 'erde,lehm,feldstein' && bayView(s).every((b) => b.f === 0), 'am Anfang drei leere Boxen');
s.carry = { erde: 60 }; g.dispatch({ type: 'sell', near: [] }); const f1 = bayView(s)[0].f; check(f1 > 0.05, `die erste Schubkarre ist schon zu sehen (${(f1 * 100).toFixed(0)} %)`);
autoSell(g, { erde: 5000 }); const f2 = bayView(s)[0].f; check(f2 > f1 && s.bays.erde === 5060, 'Band und Loren zählen mit'); check(g.pitMat === 'erde' && g.pitT !== undefined, 'das Schrägband weiß, was gerade läuft');
let last = -1, up = true; for (const kg of [0, 50, 500, 5000, 50000, 5e6]) { const f = bayFill(kg); if (f < last) up = false; last = f; } check(up && bayFill(BAY_FULL) === 1 && bayFill(5e6) === 1, 'wächst immer weiter und ist bei 50 t voll');
autoSell(g, { kohle: 900 }); check(s.bayMats.includes('kohle') && s.bayMats[0] === 'erde', 'ein neuer Rohstoff übernimmt die leerste Box, die volle bleibt'); autoSell(g, { sand: 100 }); autoSell(g, { kies: 5 }); check(!s.bayMats.includes('kies'), 'Kleinmengen verdrängen nichts');
bayNight(s); check(s.bays.erde === 2530, 'über Nacht wird die Hälfte abgefahren');
let ok = true; for (let f = 0; f <= 1; f += 0.05) for (let x = -1.7; x <= 1.7; x += 0.2) for (let z = BAY.back; z < BAY.front + 0.7; z += 0.2) { const h = heapH(x, z, f); if (h > 2.6 || (Math.abs(x) > 1.6 && h > BAY.wall)) ok = false; } check(ok, 'der Haufen läuft nie über die Boxenwände');
check(heapH(0, BAY.front + 0.7, 1) < 0.1 && heapFront(1) > heapFront(0.3) && heapFront(1) < BAY.front + 0.7, 'auch voll bleibt der Haufen in der Box');
const old = newState(3); delete old.bays; delete old.bayMats; const n = normalizeState(JSON.parse(JSON.stringify(old))); check(bayView(n || old).length === 3, 'alter Spielstand: Boxen starten leer');
done();
