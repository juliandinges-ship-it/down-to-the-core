// shared helpers for the simulation tests (run without a browser)
// a do-nothing Babylon stand-in so render-side imports load in node
const stub = () => new Proxy(function () {}, { get: (t, k) => (k === 'copyToArray' ? () => {} : ['r', 'g', 'b'].includes(k) ? 0.5 : stub()), construct: () => stub(), apply: () => stub() });
globalThis.BABYLON = stub();
// belts need power since 0.5.318; tests about other things run them without a grid (paket318 switches this off again)
const { BeltMotors } = await import('../../src/game/bandmotor.js'); BeltMotors.free = true;
// ids of the goals that are open in a state (0.5.339: one, or one of each way)
const { Game } = await import('../../src/game/game.js');
export const openGoals = (s) => new Game(s, { insideProperty: () => true }).goals().map((q) => q.g.id).join();
let fails = 0, passes = 0;
export function check(cond, msg) {
  if (cond) { passes++; console.log('  ✓', msg); } else { fails++; process.exitCode = 1; console.log('  ✗ FEHLER:', msg); }
}
export function done() { console.log(`  → ${passes} ok, ${fails} fehlgeschlagen`); }
