// 0.5.299: Tunnelbagger: Ladung auf Schaufel und Kettenband, Signalleuchte, Scheinwerfer, Staub nur beim Schneiden
import { check, done } from './_helpers.mjs';
const { lumpAt, loadLen, wayLen, apronLen, LOAD, signalOf, lampsOn, darkAt, lightsOf, TB } = await import('../../src/render/fraese.js');
const { dustOf, FX } = await import('../../src/render/fraesefx.js');
{ let jump = 0, wide = 0, low = 9; for (const u of [-0.92, -0.4, 0, 0.5, 0.92]) for (let s = 0.01; s < loadLen; s += 0.01) { const a = lumpAt(s - 0.01, u), b = lumpAt(s, u); if (s < wayLen) jump = Math.max(jump, Math.abs(b[0] - a[0]), Math.abs(b[2] - a[2])); if (s > apronLen + 0.02) wide = Math.max(wide, Math.abs(b[0])); low = Math.min(low, b[1]); }
  check(jump < 0.03, `Brocken laufen ohne Sprung nach hinten (höchstens ${(jump * 100).toFixed(1)} cm je cm Weg)`); check(wide < 0.21, 'auf dem Kettenband bleiben sie in der Rinne'); check(low > 0.05, 'sie versinken nicht im Boden'); }
{ const e = lumpAt(loadLen, 0), d = lumpAt(wayLen, 0); check(e[1] < d[1] - 0.6 && e[2] < d[2] - 0.3, 'hinter der Trommel fallen sie auf das Förderband'); }
check(signalOf({ on: true, state: 'run' }) === 'run' && ['full', 'noPower', 'lowPower', 'money', 'blocked'].every((s) => signalOf({ on: true, state: s }) === 'wait'), 'Signalleuchte: grün beim Laufen, orange bei jeder Störung');
check(signalOf({ on: false, state: 'done' }) === 'off' && signalOf({ on: false, state: 'off' }) === 'off' && signalOf({}) === 'off', 'fertig oder ausgeschaltet: Leuchte aus');
check(lampsOn({ on: true, state: 'full' }) && !lampsOn({ on: true, state: 'noPower' }) && !lampsOn({ on: true, state: 'lowPower' }) && !lampsOn({ on: false, state: 'run' }), 'Scheinwerfer brennen nur eingeschaltet und mit Strom');
check(darkAt(0) === 0 && darkAt(10) === 1 && darkAt(0, 0.8) === 0.8, 'hell am Tag, dunkel im Stollen und nachts');
{ const L = lightsOf({ x: 5, y: -10, z: 7, yaw: Math.PI / 2, slope: -0.2 }, 0.5, 1); check(L.length === 2 && L[0].x > 5.9 && Math.abs(L[0].z - 7) < 1e-9 && L[1].x < 2.5 && L.every((l) => l.y > -10.1 && l.y < -7 && l.r > 2), 'Licht vor und hinter der Maschine, in Fahrtrichtung'); }
check(dustOf({ runK: 1, rock: 'erde' }, 5) === 1 && dustOf({ runK: 1, rock: null }, 5) === 0 && dustOf({ runK: 0, rock: 'erde' }, 5) === 0 && dustOf({ runK: 1, rock: 'erde' }, FX.far + 1) === 0 && dustOf(null, 1) === 0, 'Staub nur beim Schneiden, nicht im Leerlauf, nicht in der Ferne');
check(LOAD.n <= 200 && LOAD.v > 0 && TB.shoes < 60, 'Stückzahlen bleiben klein');
done();
