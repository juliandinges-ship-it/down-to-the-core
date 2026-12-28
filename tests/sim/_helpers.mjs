// shared helpers for the simulation tests (run without a browser)
// a do-nothing Babylon stand-in so render-side imports load in node
const stub = () => new Proxy(function () {}, { get: (t, k) => (k === 'copyToArray' ? () => {} : ['r', 'g', 'b'].includes(k) ? 0.5 : stub()), construct: () => stub(), apply: () => stub() });
globalThis.BABYLON = stub();
// belts need power since 0.5.318; tests about other things run them without a grid (paket318 switches this off again)
const { BeltMotors } = await import('../../src/game/bandmotor.js'); BeltMotors.free = true;
let fails = 0, passes = 0;
export function check(cond, msg) {
  if (cond) { passes++; console.log('  ✓', msg); } else { fails++; process.exitCode = 1; console.log('  ✗ FEHLER:', msg); }
}
export function done() { console.log(`  → ${passes} ok, ${fails} fehlgeschlagen`); }
