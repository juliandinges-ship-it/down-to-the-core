// 0.5.269: Wetter – fest aus Welt und Uhrzeit, sanfte Übergänge, Anteile, seltenes Gewitter, trocken unter Dach, Staub nur an laufenden Maschinen
import { check, done } from './_helpers.mjs';
import { weatherAt, kindOf, WETTER, KINDS, CLEAR } from '../../src/game/wetter.js';
const { greyLook, pack, nassHaze, underRoof, pickDusty } = await import('../../src/render/wetter.js');
const { LAYOUT } = await import('../../src/world/generator.js');
check(JSON.stringify(weatherAt(42, 7, 803)) === JSON.stringify(weatherAt(42, 7, 803)), 'nach dem Laden dasselbe Wetter');
let first = true; for (let s = 1; s < 60; s++) for (let m = 480; m < 900; m += 20) if (weatherAt(s, 1, m).rain > 0.01) first = false; check(first, 'die ersten Stunden eines neuen Spiels bleiben trocken');
const n = {}, days = 200; let run = 0, longest = 0, stormDays = 0; for (let s = 1; s <= 10; s++) for (let i = 8; i < days * 8; i++) { const k = kindOf(s, i); n[k] = (n[k] || 0) + 1; run = KINDS[k].rain > 0 ? run + 1 : 0; longest = Math.max(longest, run); if (k === 'gewitter') stormDays++; }
const all = Object.values(n).reduce((a, b) => a + b, 0), wetShare = (n.regen + n.schauer + n.gewitter) / all, every = 10 * days / stormDays;
check(wetShare > 0.12 && wetShare < 0.3 && n.sonne > n.regen * 2, `meist trocken (${Math.round(wetShare * 100)} % Regenabschnitte)`);
check(every > 3 && every < 6, `Gewitter etwa alle ${every.toFixed(1)} Spieltage`); check(longest <= 4, `kein endloser Regen (höchstens ${longest} Abschnitte)`);
let jump = 0, bad = 0, soaked = 0, bows = 0, dry = 0, last = null; for (let t = 1440; t < 1440 * 60; t += 1) { const w = weatherAt(7, Math.floor(t / 1440) + 1, t % 1440); if (last) for (const k of ['cover', 'shade', 'rain', 'wet', 'storm']) jump = Math.max(jump, Math.abs(w[k] - last[k])); if (w.rain > 0.3 && w.cover < 0.5) bad++; if (w.wet > 0.9) soaked++; if (w.bow > 0.5) bows++; if (w.wet < 0.01) dry++; for (const k in w) if (typeof w[k] === 'number' && !(w[k] >= 0 && w[k] <= 1)) bad += 1000; last = w; }
check(jump < 0.08, `alles wechselt sanft (höchstens ${jump.toFixed(3)} je Spielminute)`); check(bad === 0, 'kräftiger Regen nur unter Wolken, alle Werte zwischen 0 und 1');
check(soaked > 100 && dry > 10000, 'der Boden wird nass und trocknet wieder'); check(bows > 30, `nach dem Regen gibt es Regenbögen (${bows} Minuten in 60 Tagen)`);
const c = greyLook(CLEAR, 1), r = greyLook(weatherAt.call(null, 1, 1, 0) && { ...CLEAR, ...KINDS.regen }, 1), g = greyLook({ ...CLEAR, ...KINDS.gewitter }, 1), deep = greyLook({ ...CLEAR, ...KINDS.regen }, 1, 0);
check(c.sun === 1 && c.hemi === 1 && c.mix === 0, 'bei Sonne ändert sich das Licht nicht'); check(r.sun < 0.3 && r.sun > g.sun && g.fog[0] < r.fog[0], 'Regen nimmt die Sonne, Gewitter ist dunkler'); check(deep.mix === 0 && deep.hemi === 1, 'tief in der Mine ändert das Wetter nichts');
check([[0, 0], [1, 1], [0.4, 0.55], [0.99, 0]].every(([w, s]) => { const p = pack({ wet: w, shade: s }); return Math.abs(Math.floor(p + 1e-4) / 100 - Math.min(0.99, w)) < 0.011 && Math.abs((p + 1e-4) % 1 - s * 0.98) < 0.021; }), 'Nässe und Schatten passen in eine Zahl');
check(underRoof(LAYOUT.shop.x, LAYOUT.shop.z) && underRoof(LAYOUT.buyer.x, LAYOUT.buyer.z) && !underRoof(0, 0) && !underRoof(LAYOUT.spawn.x, LAYOUT.spawn.z), 'im Laden und in der Halle ist es trocken');
const st = { IncludesShadersStore: { fogFragmentDeclaration: '#ifdef FOG\nx\n#endif', fogFragment: '#ifdef FOG\nfloat fog=CalcFogFactor();\n#endif' } }; check(nassHaze(st) && !nassHaze(st) && /DTTC_NASS/.test(st.IncludesShadersStore.fogFragment) && !nassHaze(null), 'nasser Boden wird nur einmal eingebaut');
const P = [{ t: 'brecher', x: 5, y: 0, z: 0 }, { t: 'sieb', x: 2, y: 0, z: 0 }, { t: 'band', x: 1, y: 0, z: 0 }, { t: 'trichter', x: 80, y: 0, z: 0 }, { t: 'brecher', x: 3, y: 0, z: 0, off: 1 }], eye = { x: 0, y: 1, z: 0 };
check(pickDusty(P, eye, (p) => !p.off, 3).map((p) => p.x).join() === '2,5' && pickDusty(P, eye, (p) => !p.off, 1).length === 1, 'Staub nur an nahen, laufenden Maschinen, die nächste zuerst');
done();
