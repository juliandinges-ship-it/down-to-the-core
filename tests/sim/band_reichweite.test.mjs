import { check, done } from './_helpers.mjs';
import { bandFeeds, BAND_REACH } from '../../src/game/bandstrom.js';
import { Logistics } from '../../src/game/logistics.js';
const line = Array.from({ length: 60 }, (_, i) => ({ t: 'band', heavy: 1, len: 2, i }));
const links = line.slice(1).map((p, i) => [line[i], p]);
// one connection in the middle: 50 m to both sides
let f = bandFeeds(line, links, (p) => (p.i === 30 ? 3 : null));
check(BAND_REACH === 50 && f.size === 51 && f.has(line[5]) && f.has(line[55]) && !f.has(line[4]) && !f.has(line[56]), 'ein Anschluss versorgt 50 m in jede Richtung (' + f.size + ' Stücke)');
check([...f.values()].every((s) => s === line[30]), 'alle hängen am selben Einspeisepunkt');
check(bandFeeds(line, links, () => null).size === 0, 'ohne Anschluss kein Strom');
// several pieces near one junction: only one feed point (one cable)
f = bandFeeds(line.slice(0, 10), links, (p) => (p.i < 4 ? 1 + p.i : null));
check(new Set(f.values()).size === 1 && f.size === 10, 'nur ein Kabel je Abschnitt');
// the cable runs on through a sieve
const a = { t: 'band', heavy: 1, len: 2 }, sv = { t: 'sieb' }, b = { t: 'band', heavy: 1, len: 2 };
check(bandFeeds([a, sv, b], [[a, sv], [sv, b]], (p) => (p === a ? 1 : null)).has(b), 'Kabel läuft durch das Sieb weiter');
// in the running game: a chain of real pieces, fed only at one end, carries its load
const placed = Array.from({ length: 10 }, (_, i) => ({ t: 'band', heavy: 1, x: 0, y: 0, z: i * 2, yaw: 0, h: 0, len: 2, load: { erde: 20 } }));
placed.push({ t: 'verteiler', x: 2, y: 0, z: 0 });
const power = { gridAt: (x, y, z) => (Math.hypot(x - 2, z) <= 5 ? { cap: 100 } : null) };
const used = [];
const game = { s: { placed, gear: [], conts: [] }, power, powerUse: (p, x, y, z, k) => { used.push(z); return power.gridAt(x, y, z); }, emit() {}, loadOf: (l) => Object.values(l).reduce((q, w) => q + w, 0) };
new Logistics(game, () => []).tick(0.05);
check(placed[9].st === 'run' && placed.slice(0, 10).every((p) => p.st === 'run'), '18 m vom Verteiler entfernt läuft das Band');
check(used.every((z) => z <= 5) && game.bandSources.length === 1, 'Strom kommt am Einspeisepunkt an');
done();
