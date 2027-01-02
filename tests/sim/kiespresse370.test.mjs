// 0.5.370: Kiespresse: Steine werden Kilo für Kilo zu Kies, alles Wertvolle läuft durch, Strom, Anschlüsse, Einbau ins Band, Spielstand, Stempel
import { existsSync } from 'node:fs';
import { check, done } from './_helpers.mjs';
import { Game, newState, normalizeState } from '../../src/game/game.js';
import { Logistics, ports, PRESS, pressed, LOGI, capOf, crush } from '../../src/game/logistics.js';
import { DEMAND } from '../../src/game/power.js';
import { MATERIALS, PLACEABLES, BUILD_GROUPS, GOALS } from '../../src/data/catalog.js';
import { ICONS } from '../../src/ui/icons.js';
import { buildClash } from '../../src/game/bauregeln.js';
import { collectIssues } from '../../src/game/overview.js';
import { voiceOf } from '../../src/core/maschinenton.js';
import { worked } from '../../src/game/betrieb.js';
import { ramAt } from '../../src/render/maschinen.js';
const W = { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', groundAt: () => 0, solidAt: () => false, depthAt: () => 0, floorY: () => 0 };
const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0), near = (a, b, e = 0.05) => Math.abs(a - b) <= e;
const mk = (power = true, lifts = []) => { const s = newState(7); s.money = 1e6; s.placed = []; const g = new Game(s, W); if (power) g.powerUse = () => ({}); const L = new Logistics(g, () => lifts); return { s, g, L }; };
const band = (z, load = {}) => ({ t: 'band', x: 0, y: 0, z, yaw: 0, len: 4, h: 0, load });
const presse = (load = {}) => ({ t: 'kiespresse', x: 0, y: 0, z: 0, yaw: 0, load });
const silo = { t: 'lager', x: 0, y: 0, z: 2.35, yaw: 0, load: {} };
const run = (o, sec) => { for (let i = 0; i < sec * 10; i++) o.L.tick(0.1); };
const STEINE = ['feldstein', 'sandstein', 'schiefer', 'kalkstein', 'granit', 'basalt'];

// ---- im Katalog
{ const p = PLACEABLES.find((q) => q.id === 'kiespresse'), G = BUILD_GROUPS.find((q) => q.id === 'verarbeitung').items;
  check(p && p.price === 3500 && p.name.de === 'Kiespresse' && p.name.en === 'Gravel press' && DEMAND.kiespresse === 6, '3.500 €, 6 kW, Name auf Deutsch und Englisch'); check(G.indexOf('kiespresse') === G.indexOf('brecher') - 1, 'steht in „Verarbeitung“ vor dem Steinbrecher');
  check(ICONS.kiespresse && existsSync(new URL('../../assets/teile/kiespresse.webp', import.meta.url)), 'hat ein Symbol und ein Bild fürs Tablet');
  check(STEINE.every((m) => MATERIALS[m].price > MATERIALS.kies.price) && /weniger als jeder dieser Steine/.test(p.desc.de) && /less than any of these stones/.test(p.desc.en), 'Kies bringt weniger als jeder dieser Steine, und die Beschreibung sagt es'); }
// ---- was wird woraus
check(PRESS.size === 6 && STEINE.every((m) => PRESS.has(m) && pressed(m) === 'kies'), 'genau sechs Steinsorten werden zu Kies');
check(Object.keys(MATERIALS).filter((m) => !STEINE.includes(m)).every((m) => pressed(m) === m), 'jedes andere Material bleibt, was es ist');
// ---- im Betrieb: jedes Material einzeln von Band zu Band, nichts geht verloren
{ const falsch = []; for (const m of Object.keys(MATERIALS)) { const o = mk(), K = presse(); o.s.placed.push(band(-2.95, { [m]: 40 }), K, { ...silo, load: {} }); run(o, 30); const L = o.s.placed[2].load, want = STEINE.includes(m) ? 'kies' : m; if (!near(L[want] || 0, 40) || !near(sum(L), 40) || sum(K.load) > 0.01) falsch.push([m, L]); }
  check(!falsch.length, `alle ${Object.keys(MATERIALS).length} Materialien einzeln: 40 kg hinein, 40 kg heraus ${JSON.stringify(falsch)}`); }
{ const o = mk(), mix = { granit: 30, basalt: 20, golderz: 5, erzgestein: 15, erde: 10, kies: 4 }; o.s.placed.push(presse({ ...mix }), { ...silo, load: {} }); run(o, 20); const L = o.s.placed[1].load;
  check(near(L.kies, 54) && near(L.golderz, 5) && near(L.erzgestein, 15) && near(L.erde, 10) && near(sum(L), sum(mix)) && !L.granit && !L.basalt, 'gemischte Ladung: 50 kg Stein und 4 kg Kies ergeben 54 kg Kies, der Rest bleibt'); check(worked(o.s, 'crush') === 0, 'zählt nicht für die Aufgabe „Steine brechen“'); }
// ---- Tempo wie Band, auch mit Upgrades
for (const gear of [[], ['band2'], ['band2', 'band3', 'band4']]) { const o = mk(); o.s.gear.push(...gear); const K = presse(), Z = { ...silo, load: {} }; o.s.placed.push(K, Z); const mul = o.L.beltMul(); for (let i = 0; i < 50; i++) { K.load.granit = 150; o.L.tick(0.1); } check(near(Z.load.kies / 5, LOGI.beltRate * mul, 1), `${gear.length} Band-Upgrades: ${Math.round(Z.load.kies / 5)} kg/s, so viel wie ein Band`); }
// ---- direkt an den Aufzug: auch dort kommt Kies an
{ const A = { t: 'aufzug', x: 0, y: 0, z: 2.2, yaw: 0, load: {} }, lift = { p: A, y: 0, bottom: -5, target: 0, auto: true }, o = mk(true, [lift]); o.L.deliver({ load: { granit: 10, kohle: 2 } }, { lift }, 99, null, null, pressed); check(near(A.load.kies, 10) && near(A.load.kohle, 2), 'direkt in einen Aufzug: ebenfalls Kies'); }
// ---- Strom
{ const o = mk(false), K = presse({ granit: 50 }), Z = { ...silo, load: {} }; o.s.placed.push(K, Z); const sec = (n) => { for (let i = 0; i < n * 10; i++) { o.g.powerTick(0.1); o.L.tick(0.1); } };
  sec(5); check(K.load.granit === 50 && !sum(Z.load) && K.st === 'noPower', 'ohne Strom: steht, nichts wird verarbeitet'); check(collectIssues(o.g, o.L, null).some((q) => q.p === K && q.kind === 'noPower'), 'und die Übersicht meldet es'); check(voiceOf(K) === null, 'und sie ist still');
  const G = { t: 'generator', x: 3, y: 0, z: 0, yaw: 0, fuel: 50 }; o.s.placed.push(G); sec(5); check(K.st === 'run' && near(Z.load.kies, 50), 'mit Generator: läuft'); K.load = { granit: 20 }; check(voiceOf(K) === 'brecher', 'und ist zu hören'); G.fuel = 0; const z = sum(Z.load); sec(3); check(K.st === 'noPower' && sum(Z.load) === z, 'Generator leer: steht wieder'); }
// ---- Anschlüsse wie beim Steinbrecher
for (const yaw of [0, 0.7, Math.PI / 2, -2]) { const at = { x: 3, y: 1, z: -2, yaw }; check(JSON.stringify(ports({ t: 'kiespresse', ...at })) === JSON.stringify(ports({ t: 'brecher', ...at })), `Ein- und Ausgang wie beim Brecher (${yaw.toFixed(1)})`); }
check(capOf({ t: 'kiespresse' }) === capOf({ t: 'brecher' }), 'fasst so viel wie der Brecher');
{ const K = presse(), line = (z, yaw) => ({ ...band(z), yaw }); check(!buildClash(line(-2.95, 0), [K]) && !buildClash(line(2.95, 0), [K]), 'Band hinten hinein und vorn heraus: frei'); check((buildClash({ ...band(0), len: 6 }, [K]) || {}).reason === 'overlap', 'Band von vorn mitten hindurch: abgelehnt');
  const o = mk(), v = line(2.95, Math.PI); v.load = { granit: 30 }; o.s.placed.push(K, v); run(o, 20); check(sum(K.load) === 0, 'ein Band, das von vorn kommt, liefert nicht hinein'); }
// ---- hintereinander mit dem Brecher: erst Resterz, dann Kies
{ const o = mk(), B = { t: 'brecher', x: 0, y: 0, z: -3.9, yaw: 0, load: { schiefer: 100 } }; o.s.placed.push(B, { ...band(-1.95), len: 2 }, presse(), { ...silo, load: {} }); run(o, 30); const L = o.s.placed[3].load, r = crush({ schiefer: 100 }); check(near(L.kohle, r.kohle, 0.2) && near(L.kies, r.schiefer, 0.2) && near(sum(L), 100, 0.2), `Brecher davor: ${Math.round(L.kohle)} kg Kohle und ${Math.round(L.kies)} kg Kies`); }
// ---- ins laufende Band einbauen, zurücknehmen, versetzen
{ const o = mk(); for (const z of [2, 6, 10]) o.s.placed.push(band(z)); const e = o.s.money, r = o.g.dispatch({ type: 'buildIn', item: 'kiespresse', belt: 1, u: 2 }); check(r.ok && near(r.cut, 1.9) && o.s.placed.length === 5, 'ins laufende Band eingebaut');
  o.s.placed.find((p) => p.t === 'band' && p.z < 3).load = { granit: 40 }; run(o, 30); const H = o.s.heaps.reduce((a, h) => a + (h.load.kies || 0), 0); check(near(H, 40, 0.2), 'am Ende des Bandes liegen 40 kg Kies');
  check(o.g.dispatch({ type: 'undoBuild' }).ok && near(o.s.money, e, 0.01) && o.s.placed.length === 3, 'Rückgängig: Band und Geld wie vorher'); }
{ const o = mk(), r = o.g.dispatch({ type: 'place', item: 'kiespresse', x: 0, y: 0, z: 0, yaw: 0 }); check(r.ok && o.s.money === 1e6 - 3500, 'aufgestellt, 3.500 € bezahlt'); r.p.load = { granit: 20 }; const m = o.g.dispatch({ type: 'moveObj', index: 0, x: 4, y: 0, z: 1, yaw: 1 }); check(m.ok && near(r.p.x, 4) && r.p.load.granit === 20 && o.s.money === 1e6 - 3500, 'versetzt (T): Ladung bleibt, kostet nichts'); }
// ---- Spielstände
{ const o = mk(); o.s.placed.push(presse({ granit: 12, kies: 3 }), { ...silo, load: {} }); const n = normalizeState(JSON.parse(JSON.stringify(o.s))), K = n.placed[0]; check(K.t === 'kiespresse' && K.load.granit === 12 && K.load.kies === 3, 'gespeichert und geladen: steht da, Ladung noch drin'); const q = { s: n, L: new Logistics(Object.assign(new Game(n, W), { powerUse: () => ({}) }), () => []) }; run(q, 10); check(near(n.placed[1].load.kies, 15), 'und arbeitet weiter');
  const alt = JSON.parse(JSON.stringify(newState(3))); alt.placed = [{ t: 'brecher', x: 0, y: 0, z: 0, yaw: 0, load: { granit: 9 } }]; const a = normalizeState(alt); check(a.placed.length === 1 && a.placed[0].t === 'brecher' && a.placed[0].load.granit === 9, 'alter Spielstand ohne Kiespresse lädt unverändert'); }
check(!GOALS.some((g) => /kiespresse/i.test(JSON.stringify(g))), 'keine neue Aufgabe');
// ---- Stempel: ein Hub geht einmal ganz hinunter und wieder hinauf, ohne Sprung
{ let lo = 1, hi = 0, jump = 0; for (let i = 0; i <= 1000; i++) { const v = ramAt(i / 1000); lo = Math.min(lo, v); hi = Math.max(hi, v); if (i) jump = Math.max(jump, Math.abs(v - ramAt((i - 1) / 1000))); } check(lo >= 0 && hi === 1 && ramAt(0) === 0 && near(ramAt(1), 0, 1e-9) && jump < 0.02, 'Stempel: ein voller Hub ohne Sprung'); }
done();
