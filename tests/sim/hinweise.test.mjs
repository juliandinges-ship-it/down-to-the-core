// 0.5.252: Hinweise direkt an der Maschine (reine Logik)
import { check, done } from './_helpers.mjs';
import { hintFor, slowWay, powerWhy, outWay, digRate, soleWarn } from '../../src/game/hinweise.js';
import { collectIssues } from '../../src/game/overview.js';
import { Logistics } from '../../src/game/logistics.js';

const grid = (g) => ({ gridAt: () => g });
const G = (g, s = {}) => ({ power: grid(g), s: { placed: [], gear: [], stats: { maxDepth: 0 }, haz: { water: 0 }, ...s } });
const band = { t: 'band' };
// chain: Liste der Teile hinter der Maschine, zuletzt die Annahme
const chain = (list, mul = 1, jam = false) => ({ nodes: () => list, beltMul: () => mul, jammed: () => jam, targetOf: (q) => { const i = list.indexOf(q); const n = list[i + 1]; return n ? { node: n } : i >= 0 ? { pit: true } : list.length ? { node: list[0] } : null; } });
const none = { nodes: () => [], beltMul: () => 1, jammed: () => false, targetOf: () => null };

// Strom: drei verschiedene Gründe
check(/Bodenverteiler/.test(powerWhy(G(null), { t: 'pumpe' }, 6, true)), 'ohne Netz: Bodenverteiler nötig');
check(/Generator ist leer/.test(powerWhy(G({ cap: 0, nodes: [{ t: 'generator', fuel: 0 }] }), { t: 'pumpe' }, 6, true)), 'Generator leer');
check(/braucht 6 kW/.test(powerWhy(G({ cap: 5, nodes: [] }), { t: 'pumpe' }, 6, true)), 'zu wenig Strom nennt kW');
// Pumpe, Lüfter
check(hintFor(G(null), none, { t: 'pumpe', pw: false }, true).bad, 'Pumpe ohne Strom: Warnung');
check(!hintFor(G(null), none, { t: 'luefter', pw: true }, true).bad, 'Lüfter läuft: keine Warnung');
check(/250 m/.test(hintFor(G(null), none, { t: 'pumpe', pw: true }, true).txt), 'Pumpe oben: erst ab 250 m');
// Ofen
const o = (p) => hintFor(G(null), chain([band]), { t: 'ofen1', load: {}, ...p }, true);
check(/wartet auf Erz: 60 \/ 100 kg/.test(o({ load: { kupfererz: 60 } }).txt), 'Ofen wartet: 60 / 100 kg');
check(/braucht 100 kg/.test(o({}).txt) && !o({}).bad, 'leerer Ofen: braucht 100 kg');
check(/schmilzt .*1:05 min/.test(o({ melt: { m: 'kupfererz', kg: 100, left: 64.2 }, st: 'run' }).txt), 'Ofen schmilzt mit Restzeit');
check(o({ melt: { m: 'kupfererz', kg: 100, left: 60 }, st: 'noPower' }).bad, 'Ofen ohne Strom: Warnung');
// Band zu langsam
const tbm = { t: 'tbm', on: true, state: 'run' };
check(digRate(tbm) === 63, 'Bohrmaschine 63 kg/s');
check(slowWay(chain([band]), tbm, true) === 'Band zu langsam: schafft 15 von 63 kg/s', 'Band ohne Motor zu langsam');
check(slowWay(chain([band], 8), tbm, true) === '', 'mit stärkstem Motor reicht es');
check(slowWay(none, tbm, true) === '' && outWay(none, tbm).none === true, 'ohne Band: kein „zu langsam“');
check(slowWay(chain([band]), { ...tbm, on: false }, true) === '', 'ausgeschaltet: nichts');
check(slowWay(chain([band, { t: 'brecher' }], 8, false), { ...tbm, state: 'full' }, true) !== '', 'voll trotz Band: Grund wird genannt');
check(/15 von 45 kg/.test(slowWay(chain([band]), { t: 'srad_a', on: true, state: 'run' }, true)), 'kleiner Schaufelradbagger: Band zu langsam');
check(slowWay(chain([band], 4), { t: 'srad_a', on: true, state: 'run' }, true) === '', 'kleiner Schaufelradbagger mit Bandmotor 60 kg/s: reicht');
check(/15 von 36 kg/.test(slowWay(chain([band]), { t: 'bagger', on: true, state: 'run' }, true)), 'Tunnelbagger: Band zu langsam');
const ring = [band, { t: 'band' }]; let n = 0; slowWay({ ...chain(ring), targetOf: () => { n++; return { node: ring[n % 2] }; } }, tbm, true); check(n < 20, 'Bandkreis läuft nicht endlos');
// Übersicht
const kinds = (p, logi) => collectIssues({ s: { placed: [p] } }, logi, null).map((q) => q.kind).join();
check(kinds({ ...tbm, state: 'full' }, chain([band])) === 'slowBelt', 'Übersicht: Band zu langsam');
check(kinds({ ...tbm, state: 'full' }, none) === 'tbmFull', 'Übersicht: kein Band');
check(kinds({ t: 'ofen1', load: { kupfererz: 950 }, st: 'run', melt: { left: 5 } }, chain([band])) === '', 'arbeitender Ofen mit viel Erz: keine Störung');
check(kinds({ t: 'ofen1', load: { kupferbarren: 50 } }, none) === 'noOutput', 'Barren ohne Band: Störung');
check(kinds({ t: 'trichter', load: { erde: 400 }, out: 1 }, chain([band], 1, false)) === '', 'voller Trichter, der abfließt: keine Störung');
check(kinds({ t: 'trichter', load: { erde: 400 }, out: 1 }, chain([band], 1, true)) === 'blocked', 'voller Trichter, der steht: Störung');
// jammed: Uhr
const L = Object.create(Logistics.prototype); L.clock = 10; L.lastMove = new WeakMap(); const q = {}; check(L.jammed(q), 'nie bewegt: steht'); L.lastMove.set(q, 8); check(!L.jammed(q), 'vor 2 s bewegt: läuft');
// Aufzugmenü
const sh = { top: 0, x: 0, z: 0 };
check(soleWarn(G(null), sh, 100, true) === '', '100 m: kein Hinweis');
check(/Grubenlüfter/.test(soleWarn(G(null), sh, 500, true)), '500 m: Lüfter nötig');
check(!/Grubenlüfter/.test(soleWarn(G(null, { placed: [{ t: 'luefter', pw: true, x: 2, y: -500, z: 0 }] }), sh, 500, true)), 'laufender Lüfter: kein Hinweis');
done();
