// 0.5.329: Steinhaufen aus Bruchsteinen, Abtragen an der getroffenen Stelle
import { check, done } from './_helpers.mjs';
const { cutStone, moundAt, liveHeap, biteHeap, settle, follow, trim, sag } = await import('../../src/render/schuttform.js');
const { heapChunks, HEAP_CHUNKS } = await import('../../src/render/haufenform.js');
const { heapSize } = await import('../../src/game/haufen.js');
const dirs = []; for (let i = 0; i < 200; i++) { const y = 1 - 2 * (i + 0.5) / 200, r = Math.sqrt(1 - y * y), a = i * 2.39996; dirs.push(Math.cos(a) * r, y, Math.sin(a) * r); }
const S = cutStone(dirs, 11), R = []; for (let i = 0; i < 600; i += 3) R.push(Math.hypot(S.pos[i], S.pos[i + 1], S.pos[i + 2]));
check(S.nor.every(Number.isFinite) && Math.min(...R) > 0.55 && Math.max(...R) <= 1.2501 && Math.max(...R) - Math.min(...R) > 0.2, 'ein Stein ist keine Kugel, aber geschlossen und ohne Ausreißer');
const at = (kg) => ({ id: 7, x: 2, y: 1, z: -3, load: { feldstein: kg } }), sz = (kg) => heapSize(kg);
let h = at(600); const L = liveHeap(600, sz(600).r); let C = heapChunks(h, 1, null, [], L); L.n0 = C.length - 1; let v = { live: L, chunks: follow(L, C, Infinity) };
check(C.length <= HEAP_CHUNKS.perHeap + 2 && C.filter((c) => c.grit).length > C.filter((c) => !c.grit).length, `große und viele kleine Steine (${C.length})`);
check(new Set(C.filter((c) => !c.core).map((c) => c.nr)).size === C.length - 1, 'jeder Stein hat seine eigene Nummer');
// ein Stich: 40 kg vorn am Haufen
const hx = 2, hz = -3 - sz(600).r * 0.5, near = (q) => q.filter((c) => !c.core && Math.hypot(c.x - hx, c.z - hz) < 0.3).map((c) => c.nr + ':' + c.ay).sort().join(), n0 = C.length, was = near(v.chunks), before = moundAt(h, sz(600).r, sz(600).h, hx, hz);
h = at(560); biteHeap(v, hx, hz, 40, 560); const cut = moundAt(h, sz(560).r, sz(560).h, hx, hz, L.dents);
check(before - cut > 0.1, `wo die Schaufel einsticht, entsteht eine Mulde (${Math.round((before - cut) * 100)} cm)`);
let maxStep = 0, pos = new Map(v.chunks.map((c) => [c.nr, c])), t = 0, on = true;
while (on && t < 12) { on = settle(L, 1 / 60); t += 1 / 60; v = { live: L, chunks: follow(L, sag(heapChunks(h, 1, null, [], L), L.dents), 1 / 60) }; for (const c of v.chunks) { const q = pos.get(c.nr); if (q && !c.core && q.ay === c.ay) maxStep = Math.max(maxStep, Math.hypot(c.x - q.x, c.y - q.y, c.z - q.z)); } pos = new Map(v.chunks.map((c) => [c.nr, c])); }
check(!on && L.dents.length === 0, `die Mulde füllt sich wieder und der Haufen kommt zur Ruhe (${t.toFixed(1)} s)`);
check(maxStep < 0.09, `kein Stein springt (größter Schritt ${(maxStep * 100).toFixed(1)} cm je Bild)`);
check(near(v.chunks) !== was, 'an der Stelle liegen danach andere Steine');
const want = L.n0 * Math.pow(560 / 600, 2 / 3); check(v.chunks.length < n0 && Math.abs(v.chunks.length - want) < L.n0 * 0.03, `der kleinere Haufen hat weniger Steine (${n0} → ${v.chunks.length})`);
// ein Räumband nimmt ohne Schaufel weg
const L2 = liveHeap(600, sz(600).r); C = heapChunks(at(600), 1, null, [], L2); L2.n0 = C.length - 1; const T = trim(L2, heapChunks(at(150), 1, null, [], L2), 150); check(T.length < C.length * 0.5 && T.some((c) => c.core), 'auch ohne Schaufel werden es weniger Steine');
check(heapChunks({ ...at(100), load: { feldstein: 100, eisenbarren: 60 } }).some((c) => c.bar), 'Haufen mit Barren gehen weiter');
check(moundAt(at(1), 0, 0, 2, -3) === 0, 'leerer Haufen: kein Hügel und kein Rechenfehler');
done();
