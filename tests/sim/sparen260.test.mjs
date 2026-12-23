// 0.5.260: Bänder in der Ferne seltener neu zeichnen, Rippen zwischenspeichern
import { check, done } from './_helpers.mjs';
import { beltPace, inPicture, BeltRibs, beltPath, ribs, RIB } from '../../src/render/bandgurt.js';
check(beltPace(0) === 1 && beltPace(17) === 1 && beltPace(20) === 2 && beltPace(40) === 3 && beltPace(5, false) === 6, 'nah jedes Bild, fern jedes 2. oder 3., außerhalb des Bildes jedes 6.');
// ein Würfel aus sechs Ebenen von -10 bis 10 (Normalen nach innen)
const P = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(([x, y, z]) => ({ normal: { x, y, z }, d: 10 }));
check(inPicture(P, 0, 0, 0, 1) && inPicture(P, 11, 0, 0, 2) && !inPicture(P, 13, 0, 0, 2) && inPicture(null, 99, 0, 0, 0), 'im Bild, angeschnitten, außerhalb, noch keine Kamera');
// gespeicherte Rippen = frisch gerechnete
const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 5, 1, 7, 1], R = new BeltRibs(null); let ups = 0;
R.one = { mesh: { isVisible: false, thinInstanceCount: 0, thinInstancePartialBufferUpdate: (k, n) => { ups = n; } }, buf: new Float32Array(2400 * 16), n: 0 };
const same = (path, ph) => { const b = new Float32Array(2400 * 16), n = ribs(path, ph, I, b, 0); return R.one.n === n && b.subarray(0, n * 16).every((v, i) => v === R.one.buf[i]); };
let bad = 0; for (const L of [0.5, 0.6, 0.9, 2, 7.3, 25]) for (const ph of [0, 0.3, 0.99]) { const o = {}, path = beltPath(L); R.begin(); R.keep(o, path, ph, I, true); R.end(); if (!same(path, ph) || ups !== R.one.n) bad++; }
check(bad === 0, 'gespeicherte Rippen stimmen mit den neu gerechneten überein');
const o = {}, path = beltPath(8); R.begin(); R.keep(o, path, 0.1, I, true); R.begin(); R.keep(o, path, 0.5, I, false); check(same(path, 0.1), 'nicht an der Reihe: alte Rippen bleiben stehen'); R.begin(); R.keep(o, path, 0.5, I, true); check(same(path, 0.5), 'an der Reihe: Rippen laufen weiter');
const p2 = beltPath(4); R.begin(); R.keep(o, p2, 0.5, I, false); check(same(p2, 0.5), 'umgebautes Band wird sofort neu gerechnet');
R.begin(); for (let i = 0; i < 300; i++) R.keep({}, path, 0, I, true); R.end(); check(R.one.n <= 2400, 'Platz reicht auch bei sehr vielen Bändern');
done();
