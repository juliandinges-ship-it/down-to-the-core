// shared helpers for the simulation tests (run without a browser)
// a do-nothing Babylon stand-in so render-side imports load in node
const stub = () => new Proxy(function () {}, { get: (t, k) => (k === 'copyToArray' ? () => {} : ['r', 'g', 'b'].includes(k) ? 0.5 : stub()), construct: () => stub(), apply: () => stub() });
globalThis.BABYLON = stub();
// belts need power since 0.5.318; tests about other things run them without a grid (paket318 switches this off again)
const { BeltMotors } = await import('../../src/game/bandmotor.js'); BeltMotors.free = true;
// the next task of each group that is not done yet (0.5.352: the order is free, this only shows how far an old save has come)
const { START, WAYS } = await import('../../src/data/catalog.js');
const NEW359 = new Set(['silo', 'sift', 'clear', 'sort', 'vacuum', 'tunnel', 'fan']);   // newer than the old saves these tests load
export const openGoals = (s) => { const d = new Set(s.goalDone), a = START.find((g) => !d.has(g.id)); return a ? a.id : WAYS.map((w) => w.goals.find((g) => !d.has(g.id) && !NEW359.has(g.id))).filter(Boolean).map((g) => g.id).join(); };
let fails = 0, passes = 0;
export function check(cond, msg) {
  if (cond) { passes++; console.log('  ✓', msg); } else { fails++; process.exitCode = 1; console.log('  ✗ FEHLER:', msg); }
}
export function done() { console.log(`  → ${passes} ok, ${fails} fehlgeschlagen`); }

// Spielstand ohne die Blechdose vom Start und mit leeren Plätzen: für Tests, in denen es um etwas anderes geht (s.carry dient ihnen als Quelle)
import { newState as fullState } from '../../src/game/game.js';
export const bareState = (...a) => { const s = fullState(...a); s.conts = []; s.held = null; s.slots = s.slots.map(() => null); return s; };
