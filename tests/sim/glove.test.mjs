// 0.5.105: leather work gloves instead of bare sphere hands (first person)
import { check, done } from './_helpers.mjs';
const G = await import('../../src/render/glove.js');
const V = await import('../../src/player/viewmodel.js');
const R = G.gloveParts(1), L = G.gloveParts(-1);
check(R.length === L.length && R.length >= 15, `Handschuh aus ${R.length} Teilen`);
check(R.filter((p) => /^gFinger\d[ab]$/.test(p.name)).length === 8, 'vier Finger mit je zwei Gliedern');
const thumbR = R.find((p) => p.name === 'gThumbB'), thumbL = L.find((p) => p.name === 'gThumbB');
check(thumbR.b[0] < 0 && thumbL.b[0] > 0, 'Daumen jeweils auf der Innenseite (rechts links, links rechts)');
// every part of the right glove has a partner in the left one with mirrored x (order of a/b or of equal parts may differ)
const key = (p, sx) => { const f = (v) => [(v[0] * sx).toFixed(4), v[1].toFixed(4), v[2].toFixed(4)].join(','); return p.name + ':' + (p.kind === 'cap' ? [f(p.a), f(p.b)].sort().join('|') : f(p.pos)); };
const left = L.map((p) => key(p, 1)).sort(), right = R.map((p) => key(p, -1)).sort();
const mirror = left.join(';') === right.join(';');
check(mirror, 'linker Handschuh ist das Spiegelbild des rechten');
const B = G.gloveBounds(R), size = B.max.map((v, i) => v - B.min[i]);
check(size[0] > 0.07 && size[0] < 0.12 && size[2] > 0.14 && size[2] < 0.23 && size[1] < 0.12, `Größe wie eine Hand mit Bund (${size.map((v) => (v * 100).toFixed(1)).join(' × ')} cm)`);
const back = R.find((p) => p.name === 'gBack'), knuckles = R.find((p) => p.name === 'gKnuckles');
check(Math.abs(knuckles.a[0]) + knuckles.r <= back.size[0] / 2 + 0.0025, 'Knöchelreihe steht seitlich nicht über (kein „Hundeknochen“)');
const cuff = R.find((p) => p.name === 'gCuff'), tips = R.filter((p) => /b$/.test(p.name) && p.name.startsWith('gFinger'));
check(cuff.pos[2] < 0 && tips.every((t) => t.b[2] > 0.03 && t.b[1] < -0.02), 'Bund hinten am Handgelenk, Fingerspitzen vorne unter der Hand eingerollt');
check(R.every((p) => p.kind !== 'cap' || Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1], p.b[2] - p.a[2]) > 0.01), 'alle Glieder haben eine Länge');
check(R.every((p) => ['leather', 'palm', 'cuff', 'stripe'].includes(p.mat)), 'nur Handschuh-Materialien (Leder, Innenseite, Strickbund, Streifen)');
const d = V.gloveDir({ x: 0.3, y: -0.5, z: 0 }, { x: 0.2, y: -0.2, z: 0.7 });
check(Math.abs(Math.hypot(...d) - 1) < 1e-9 && d[2] > 0.8, 'Handschuh zeigt entlang des Unterarms nach vorne');
check(V.GLOVE_SCALE >= 1 && V.GLOVE_SCALE <= 1.5, 'Handschuhgröße passt zum Ärmel');
const vmSrc = (await import('fs')).readFileSync(new URL('../../src/player/viewmodel.js', import.meta.url), 'utf8');
check(!/m\.skin/.test(vmSrc), 'in der Ich-Perspektive keine nackte Haut mehr (lange Ärmel, Handschuhe)');
done();
