// 0.5.346: Schubkarre und Lore auskippen, Karre an der Erdwand
import { check, done } from './_helpers.mjs';
const { pourAt, gripTilt, tilted, cut, level, holds, FULL, tipStep, TIP, tipSide, slopeAt } = await import('../../src/game/kippen.js');
const { BARROW } = await import('../../src/render/models.js'), { Controller, BARROW_STEP } = await import('../../src/player/controller.js');
// Karre
check(pourAt(0).out === 0 && pourAt(1).out === 1 && pourAt(1).up === 0 && pourAt(0.5).up === 1, 'Karre: hoch, leer, wieder herunter');
{ let ok = true; for (let t = 0; t < 1; t += 0.02) if (pourAt(t + 0.02).out > pourAt(t).out + 1e-6 && pourAt(t + 0.02).up < 0.3) ok = false; check(ok, 'es fällt erst etwas heraus, wenn die Karre gekippt ist'); }
for (const s of ['klein', 'mittel', 'gross']) { const B = BARROW[s]; for (const g of [0, 0.3, 0.6, 1.1]) { const y = g + tilted(B, B.gripY, B.gripZ, gripTilt(B, 0.8, g))[0]; check(Math.abs(y - 0.8) < 0.02, `${s}: Griffe in der Hand, Rad ${g} m höher (${y.toFixed(2)})`); } }
// Mulde
check(Math.abs(cut(0, 5).area - FULL) < 1e-6 && holds(0) > 0.99 && holds(TIP.angle) < 0.1, 'Mulde fasst aufrecht alles, gekippt fast nichts');
{ let ok = true; for (const a of [0, 0.5, 0.9, 1.3]) for (const v of [0.1, 0.4, 0.8]) { const s = slopeAt(a), L = level(s, v); if (Math.abs(L.area / FULL - v) > 0.01 || Math.abs(L.b[1] - L.a[1] - Math.tan(s) * (L.b[0] - L.a[0])) > 0.02) ok = false; } check(ok, 'Oberfläche: richtige Menge, natürliche Neigung'); }
{ const K = { k: 0, q: 0, v: 1, real: 0, hold: 0.5 }; let t = 0, out = 0, big = 0; while (t < 6 && !(t > 1 && K.q <= 0)) { tipStep(K, 1 / 60); out += K.rate; big = Math.max(big, K.rate); t += 1 / 60; } check(Math.abs(out - 1) < 1e-6 && K.v === 0 && t > 2.2 && t < 4.5, `Lore leer und wieder aufrecht nach ${t.toFixed(1)} s`); check(big < 0.02, `läuft gleichmäßig, nicht auf einen Schlag (höchstens ${(big * 100).toFixed(1)} % je Bild)`); }
{ const K = { k: 0, q: 0, v: 1, real: 0.6, hold: 0.5 }; for (let i = 0; i < 300; i++) tipStep(K, 1 / 60); check(Math.abs(K.v - 0.6) < 1e-6 && K.q === 0, 'Ziel fast voll: der Rest bleibt in der Lore'); }
{ const v = { x: 0, z: 0, yaw: 0 }, P = { x: 0, z: 0 }; check(tipSide(v, P, 1, 0) === -1 && tipSide(v, P, -1, 0) === 1 && tipSide(v, P, 0.8, -1.4) === 1 && tipSide(v, P, -0.8, -1.4) === -1 && tipSide(v, { x: 1.5, z: 0 }, 1, 0) === 1, 'kippt nicht auf die Füße, sonst zur Seite, auf der man steht; neben dem Gleis zum Ziel hin'); }
// Erdwand: Boden 0, ab z = 1,5 so hoch wie h
const [hw, z0, z1] = BARROW.klein.hit, wall = (h) => { const c = new Controller({ solid: (x, y, z) => y < (z > 1.5 ? h : 0), sample: (x, y, z) => ((z > 1.5 ? h : 0) - y) }, []); c.setPos(0, 0.01, 0); c.barrow = { hw, z0, z1, d: 0.98, fx: 0, fz: 1 }; return c; };
check(wall(0).barrowHits(0, 0) === 0 && wall(0.6).barrowHits(0, 0) === 0, 'über eine niedrige Kante rollt sie'); check(wall(BARROW_STEP + 0.2).barrowHits(0, 0.3) > 0, 'vor einer höheren Wand hält sie an');
check(Math.abs(wall(0.6).rise(0, 2) - 0.6) < 0.06 && wall(0).rise(0, 2) < 0.05, 'Rad steht auf dem Boden darunter'); check(wall(3).barrowRoom(0.2) < 0.2 && wall(0).barrowRoom(0.2) === 0.2, 'vor der Wand näher an den Körper genommen');
done();
