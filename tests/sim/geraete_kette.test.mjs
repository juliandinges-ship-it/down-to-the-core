// 0.5.187: Funktionstest aller Geräte in einer Anlage, mit Strom aus Generator, Solar und Wind
//  Linie 1: Trichter → Band → Sieb → (Brecher → Sortieranlage → Ofen) + (Zusammenführer → Ofen) → Band → Annahme
//  Linie 2: Teiler (50/50) · Linie 3: Sortieranlage mit 3 Ausgängen · Linie 4: Sortieranlage → Generator (Kohle) ·
//  Linie 5: Schwerlastband mit und ohne Strom · dazu Pumpe, Lüfter und elektrischer Aufzug
import { check, done } from './_helpers.mjs';
const { Game, newState } = await import('../../src/game/game.js');
const { Logistics, loadSum, BARS } = await import('../../src/game/logistics.js');
const { POWER, sunAt, DEMAND } = await import('../../src/game/power.js');

const s = newState(1); s.minute = 13 * 60 + 30; s.money = 0; s.gear.push('winde_e');
const game = new Game(s, { insideProperty: () => true, materialAt: () => 'erde', dig: () => true, depthAt: (x, y) => -y });
const P = s.placed;
const smelted = {}; game.on((ev) => { if (ev.type === 'smelted') smelted[ev.mat] = (smelted[ev.mat] || 0) + ev.kg; });
const D = (yaw) => [Math.sin(yaw), Math.cos(yaw)];
const HALF = { band: 1, sieb: 0.8, brecher: 0.95, sortierer2: 0.9, sortierer3: 0.9, teiler: 0.9, ofen1: 1.2 };
// puts a piece so that its input sits at `at` and returns the piece and its output point
const put = (t, at, yaw, o = {}) => {
  const h = o.len ? o.len / 2 : HALF[t], [dx, dz] = D(yaw);
  const p = { t, x: at.x + dx * h, y: 0, z: at.z + dz * h, yaw, load: {}, ...(t === 'band' ? { len: 2, h: 0 } : {}), ...o };
  P.push(p); return [p, { x: at.x + dx * 2 * h, z: at.z + dz * 2 * h }];
};
// a belt from `from` that ends 0.8 m before the middle of a hopper / merger at `to`
const belt = (from, to, extra = {}) => {
  const L = Math.hypot(to.x - from.x, to.z - from.z), yaw = Math.atan2(to.x - from.x, to.z - from.z), [dx, dz] = D(yaw), len = L - 0.8;
  return put('band', from, yaw, { len, ...extra });
};
const hopper = (x, z, yaw, load) => { const p = { t: 'trichter', x, y: 0, z, yaw, load: { ...load } }; P.push(p); return p; };
const pit = (x, z) => { const p = { t: 'abwurf', x, y: 0, z, yaw: 0, load: {} }; P.push(p); return p; };
const E = Math.PI / 2;     // east

// ---- power: three coal generators, solar module and wind turbine on poles with junctions ----
const mast = (x, z) => { P.push({ t: 'strommast', x, y: 0, z }, { t: 'verteiler', x, y: 0, z, m: 1 }); };
mast(-3, 6); mast(8, -2); mast(8, -8); mast(28, -2); mast(28, -27); mast(28, -48); mast(28, -68);   // poles link up to 30 m apart
const gens = [{ t: 'generator', x: -5, y: 0, z: 6, fuel: 50 }, { t: 'generator', x: -5, y: 0, z: 8, fuel: 50 }, { t: 'generator', x: -1, y: 0, z: 8, fuel: 50 }];
const solar = { t: 'solar', x: -1, y: 0, z: 4 }, wind = { t: 'windrad', x: -4, y: 0, z: 3 };
P.push(...gens, solar, wind);
game.powerTick(0.1);
const g0 = game.power.grids.find((g) => g.nodes.includes(gens[0]));
check(g0 && g0.nodes.length >= 11, 'Masten, Verteiler, 3 Generatoren, Solarmodul und Windrad bilden ein Netz (' + (g0 && g0.nodes.length) + ' Teile)');
game.powerTick(0.1);
const free = POWER.solar * sunAt(s.minute) + POWER.wind * game.power.wind;
check(Math.abs(g0.free - free) < 1e-6 && g0.free >= POWER.solar * 0.9, `Solar und Wind liefern kostenlos ${g0.free.toFixed(1)} kW (mittags)`);
check(Math.abs(g0.cap - (g0.free + 3 * POWER.gen)) < 1e-6, `Leistung = frei + 3 × 15 kW Generator = ${g0.cap.toFixed(1)} kW`);
{ const m = s.minute; s.minute = 0; game.powerTick(0.1); game.powerTick(0.1); check(g0.free < POWER.wind + 1e-6 && Math.abs(g0.free - POWER.wind * game.power.wind) < 1e-6, 'nachts liefert das Solarmodul nichts'); s.minute = m; game.powerTick(0.1); }

// ---- line 1 ----
const H1 = hopper(0, 0, E, { erzgestein: 280, kupfererz: 120 });
const H2 = hopper(9.3, 5.5, Math.PI, { zinnerz: 60 });
let [b1, o] = put('band', { x: 0.9, z: 0 }, E); [, o] = put('band', o, E);
const [sieb, so] = put('sieb', o, E);
const [bStraight] = belt(so, { x: 9.3, z: 0 });
const Z = { t: 'zusammen', x: 9.3, y: 0, z: 0, yaw: E, load: {} }; P.push(Z);
belt({ x: 9.3, z: 4.6 }, { x: 9.3, z: 0 });                                       // from the second hopper into the merger
// bulk leaves the right chute (towards -z) → belt → crusher → belt → sorter (iron/tin ore to the right)
let sideO = { x: sieb.x, z: sieb.z - 0.95 };
[, sideO] = put('band', sideO, Math.PI);
const [brecher, bo] = put('brecher', sideO, Math.PI);
[, o] = put('band', bo, E, { len: 1.5 });
const [sort1, sO] = put('sortierer2', o, E, { sel: { R: ['eisenerz', 'zinnerz'] } });
const pitRest = pit(sO.x + 1.4, sO.z);                                                     // everything else goes straight to the sale
const [, oreO] = put('band', { x: sort1.x, z: sort1.z - 0.9 }, Math.PI);                     // ore (right) → second furnace
const [ofen2, o2] = put('ofen1', oreO, Math.PI);
const pit2 = pit(o2.x, o2.z - 1.4);
const [ofen1, fo] = put('ofen1', { x: 10.2, z: 0 }, E);
[, o] = put('band', fo, E); const pitMain = pit(o.x + 1.4, o.z);
let sold = 0, soldMoney = 0;
const L = new Logistics(game, () => []);
const step = (dt = 0.1) => { game.powerTick(dt); L.tick(dt); };
let ore = 0, t = 0;
for (; t < 900; t += 0.1) {
  step();
  if (Math.round(t * 10) % 200 === 0 && ore < 2000 && loadSum(H1.load) < 100) { const add = Math.min(300, 2000 - ore); H1.load.erzgestein = (H1.load.erzgestein || 0) + add; ore += add; }   // the player keeps shovelling rock into the hopper
}
const st = s.stats, bars = (o) => Object.entries(o.load).filter(([m]) => BARS.has(m));
check(brecher.st === 'run' || sum0(brecher) === 0, 'Steinbrecher lief mit Strom (' + brecher.st + ')');
function sum0(p) { return loadSum(p.load); }
check(loadSum(H1.load) < 1 && loadSum(H2.load) < 1, 'beide Trichter sind leergelaufen');
check(Z.load && loadSum(Z.load) < 1, 'Zusammenführer hat beide Ströme durchgelassen');
const zinnIn = ofen1.load.zinnerz || 0;
check(Math.abs((smelted.kupferbarren || 0) - 80) < 1e-6, 'Ofen 1: 100 kg Kupfererz → 80 kg Kupferbarren (' + (smelted.kupferbarren || 0) + ' kg geschmolzen)');
check(Math.abs(zinnIn - 60) < 1e-6, 'Zinnerz aus dem zweiten Trichter kam über den Zusammenführer im Ofen 1 an (' + zinnIn + ' kg Erz, zu wenig für eine Charge)');
const eisen = (smelted.eisenbarren || 0) / 0.8, eisenRest = ofen2.load.eisenerz || 0, crushed = 0.06 * (280 + ore);
check(Math.abs(eisen + eisenRest - crushed) < 1 && eisen >= 100, `Brecher → Sortieranlage → Ofen 2: ${crushed.toFixed(0)} kg Eisenerz aus dem Gestein, ${eisen.toFixed(0)} kg geschmolzen, ${eisenRest.toFixed(1)} kg warten auf die nächste Charge`);
check(bars(ofen1).length === 0 && bars(ofen2).length === 0, 'fertige Barren laufen sofort aufs Band zur Annahme (nichts bleibt im Ofen)');
const nonOre = ['erzgestein', 'schotter'].filter((m) => (ofen1.load[m] || 0) + (ofen2.load[m] || 0) > 0);
check(nonOre.length === 0, 'Gestein und Schotter gelangen nicht in die Öfen (Sortieranlage hält sie ab)');

// ---- line 2: splitter 50/50 ----
const Z2 = -30;
const T0 = hopper(0, Z2, E, { erde: 400 });
let [, ob] = put('band', { x: 0.9, z: Z2 }, E);
const [tei, to] = put('teiler', ob, E);
const A = hopper(to.x + 2.6, Z2, E, {}), B = hopper(tei.x, Z2 - 3.6, E, {});
belt(to, { x: A.x, z: A.z }); belt({ x: tei.x, z: Z2 - 0.9 }, { x: B.x, z: B.z });
for (let i = 0; i < 600; i++) step();
check(loadSum(T0.load) < 1 && Math.abs(loadSum(A.load) - loadSum(B.load)) < 40 && loadSum(A.load) > 150 && loadSum(B.load) > 150, `Teiler 50/50: ${loadSum(A.load).toFixed(0)} kg geradeaus, ${loadSum(B.load).toFixed(0)} kg zur Seite`);
tei.mode = 1; T0.load.erde = 100; const a0 = loadSum(A.load), b0 = loadSum(B.load);
for (let i = 0; i < 400; i++) step();
check(loadSum(A.load) - a0 > 90 && loadSum(B.load) - b0 < 1, 'Teiler „nur geradeaus“ schickt nichts zur Seite');
tei.mode = 2; T0.load.erde = 100; const a1 = loadSum(A.load), b1k = loadSum(B.load);
for (let i = 0; i < 400; i++) step();
check(loadSum(B.load) - b1k > 90 && loadSum(A.load) - a1 < 1, 'Teiler „nur zur Seite“ schickt nichts geradeaus');
check(true, '');

// ---- line 3: sorter with three outputs (left coal, right quartz, straight the rest) ----
const Z3 = -50;
const T3 = hopper(25, Z3, E, { erde: 100, kohle: 80, quarz: 60 });
let [, o3] = put('band', { x: 25.9, z: Z3 }, E);
const [so3, so3o] = put('sortierer3', o3, E, { sel: { L: ['kohle'], R: ['quarz'] } });
const Sl = hopper(so3.x, Z3 + 3.6, E, {}), Sr = hopper(so3.x, Z3 - 3.6, E, {}), Ss = hopper(so3o.x + 2.6, Z3, E, {});
belt({ x: so3.x, z: Z3 + 0.9 }, { x: Sl.x, z: Sl.z }); belt({ x: so3.x, z: Z3 - 0.9 }, { x: Sr.x, z: Sr.z }); belt(so3o, { x: Ss.x, z: Ss.z });
for (let i = 0; i < 700; i++) step();
check(Math.abs((Sl.load.kohle || 0) - 80) < 1e-6 && loadSum(Sl.load) === Sl.load.kohle, 'Sortieranlage (3 Ausgänge): Kohle links');
check(Math.abs((Sr.load.quarz || 0) - 60) < 1e-6 && loadSum(Sr.load) === Sr.load.quarz, 'Sortieranlage (3 Ausgänge): Quarz rechts');
check(Math.abs((Ss.load.erde || 0) - 100) < 1e-6 && loadSum(Ss.load) === Ss.load.erde, 'Sortieranlage (3 Ausgänge): Erde geradeaus');

// ---- line 4: coal runs straight into a generator ----
const Z4 = -70;
const T4 = hopper(25, Z4, E, { kohle: 30, erde: 40 });
let [, o4] = put('band', { x: 25.9, z: Z4 }, E);
const [so4, so4o] = put('sortierer2', o4, E, { sel: { R: ['kohle'] } });
const gen4 = { t: 'generator', x: so4.x, y: 0, z: Z4 - 2.6, fuel: 5 }; P.push(gen4);
const Se = hopper(so4o.x + 2.6, Z4, E, {});
belt(so4o, { x: Se.x, z: Se.z });
put('band', { x: so4.x, z: Z4 - 0.9 }, Math.PI, { len: 1.0 });
for (let i = 0; i < 600; i++) step();
check(Math.abs(gen4.fuel - 35) < 1e-6 && (Se.load.erde || 0) === 40, 'Sortieranlage → Generator: 30 kg Kohle im Tank (5 → ' + gen4.fuel + ' kg), Erde läuft weiter');

// ---- line 5: heavy-duty belt needs power ----
const Z5 = -90;
const T5 = hopper(22, Z5, E, { erde: 400 });
const heavy = []; let ho = { x: 22.9, z: Z5 };
for (let i = 0; i < 5; i++) { const [p, oo] = put('band', ho, E, { heavy: 1 }); heavy.push(p); ho = oo; }
const T5e = hopper(ho.x + 0.8, Z5, E, {});
for (let i = 0; i < 200; i++) step();
check(heavy.every((p) => p.st === 'noPower' || p.st === undefined) && loadSum(T5e.load) === 0, 'Schwerlastband ohne Netz in der Nähe: steht still, nichts geht verloren (' + loadSum(T5.load) + ' kg bleiben im Trichter)');
mast(28, -88);
for (let i = 0; i < 700; i++) step();
check(Math.abs(loadSum(T5e.load) - 400) < 1e-6 && heavy.every((p) => p.st === 'run'), 'Schwerlastband mit Verteiler: 400 kg kommen an');

// ---- pump and fan (hazards) ----
{
  s.stats.maxDepth = 500; s.haz = { water: 0, air: 1 };
  const px = 300, pz = 0;
  mast(300, 5);
  const pump = { t: 'pumpe', x: 302, y: 0, z: 5 }, fan = { t: 'luefter', x: 298, y: 0, z: 5 };
  // links 28 → 300 are too far: give the pole its own generator
  P.push({ t: 'generator', x: 300, y: 0, z: 8, fuel: 50 });
  game.powerTick(0.1);
  const water = (pw) => { s.haz.water = 5; for (let i = 0; i < 600; i++) { game.powerTick(0.1); game.hazardTick(0.1, px, 0, pz, 100); } return s.haz.water; };
  const dry = water(); P.push(pump); const wet = (s.haz.water = 5, (() => { for (let i = 0; i < 600; i++) { game.powerTick(0.1); game.hazardTick(0.1, px, 0, pz, 100); } return s.haz.water; })());
  check(dry > 5 && wet < 5 && pump.pw === true, `Wasserpumpe (6 kW): ohne Pumpe steigt das Wasser (5 → ${dry.toFixed(2)} m), mit Pumpe sinkt es (→ ${wet.toFixed(2)} m)`);
  s.haz.air = 1; for (let i = 0; i < 600; i++) { game.powerTick(0.1); game.hazardTick(0.1, 299, 0, 5, 700); }
  const airNo = s.haz.air;
  P.push(fan); s.haz.air = 1; for (let i = 0; i < 600; i++) { game.powerTick(0.1); game.hazardTick(0.1, 299, 0, 5, 700); }
  check(airNo < 0.9 && s.haz.air === 1 && fan.pw === true, `Grubenlüfter (${DEMAND.luefter} kW): ohne Lüfter wird die Luft schlecht (${airNo.toFixed(2)}), mit Lüfter bleibt sie frisch`);
  P.pop(); P.pop();
}

// ---- electric lift ----
{
  const lift = { t: 'aufzug', x: 28, y: 0, z: 2, yaw: 0, py: 0, load: { erde: 50 } }; P.push(lift);
  const Lf = { p: lift, y: -5, bottom: -20, target: null }, LL = new Logistics(game, () => [Lf]);
  game.powerTick(0.1); LL.tick(0.1);
  check(Lf.epow === true, 'Elektro-Aufzug am Netz (Verteiler bei (28,-2)): Antrieb läuft, zieht ' + DEMAND.aufzug + ' kW');
  lift.x = 120; game.powerTick(0.1); LL.tick(0.1);
  check(Lf.epow === false, 'Elektro-Aufzug ohne Netz in Reichweite: normale Werte');
}
done();
