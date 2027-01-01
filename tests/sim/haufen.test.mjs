// 0.5.205: Haufen auf dem Boden – was ein abgebautes Teil geladen hatte, bleibt als Haufen liegen und wird mit der Schaufel wieder aufgenommen
import { check, done, bareState as newState } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Game, normalizeState } from '../../src/game/game.js';
import { addHeap, dropPieceLoad, takeFromHeap, heapKg, heapSize, rayHeaps, settleHeaps, HEAP } from '../../src/game/haufen.js';

const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const total = (s) => sum(s.carry) + (s.heaps || []).reduce((a, h) => a + heapKg(h), 0) + s.placed.reduce((a, p) => a + (p.load ? sum(p.load) : 0), 0) + s.conts.reduce((a, c) => a + sum(c.load || {}), 0);
let ground = 0;                                    // flacher Boden auf Höhe `ground`
const mk = () => {
  const s = newState(1);
  const g = new Game(s, { insideProperty: () => true, materialAt: () => 'erde', dig: () => true, depthAt: () => 1, floorY: (x, y, z) => ground });
  return { s, g };
};

// --- neuer Spielstand und Verschmelzen (reine Logik) ---
{
  const s = newState(1);
  check(Array.isArray(s.heaps) && s.heaps.length === 0 && s.nextHeap === 1, 'neuer Spielstand: keine Haufen');
  const a = addHeap(s, 5, 0, 5, { erde: 10 });
  const b = addHeap(s, 5.8, 0.2, 5, { sand: 2 });
  check(s.heaps.length === 1 && a === b && Math.abs(heapKg(a) - 12) < 1e-6, 'zwei Ladungen nebeneinander werden ein Haufen (12 kg)');
  check(a.load.erde === 10 && a.load.sand === 2, 'die Mischung bleibt erhalten (Erde 10, Sand 2)');
  addHeap(s, 20, 0, 5, { erde: 3 });
  check(s.heaps.length === 2, 'weit entfernt: eigener Haufen');
  addHeap(s, 5, 6, 5, { erde: 3 });
  check(s.heaps.length === 3, 'sehr viel höher am selben Ort (anderes Stockwerk): eigener Haufen');
  check(addHeap(s, 40, 0, 40, { erde: 0.005 }) === null && s.heaps.length === 3, 'Staub unter 0,02 kg gibt keinen Haufen');
  const sz1 = heapSize(10), sz2 = heapSize(1000), sz3 = heapSize(1e7);
  check(sz2.r > sz1.r && sz3.r <= 3.2 + 1e-9, 'große Haufen sind größer, aber höchstens 3,2 m Radius');
}

// --- Obergrenze: höchstens 150 Haufen, nichts geht verloren ---
{
  const s = newState(1); let kg = 0;
  for (let i = 0; i < 200; i++) { addHeap(s, i * 5, 0, 0, { erde: 1 + (i % 7) }); kg += 1 + (i % 7); }
  const t = s.heaps.reduce((a, h) => a + heapKg(h), 0);
  check(s.heaps.length <= HEAP.max, 'höchstens ' + HEAP.max + ' Haufen (jetzt ' + s.heaps.length + ')');
  check(Math.abs(t - kg) < 0.01, 'beim Zusammenlegen geht keine Masse verloren (' + t + ' von ' + kg + ' kg)');
}

// --- Teil mit Ladung abbauen: Haufen mit genau der Ladung ---
{
  const { s, g } = mk(); ground = 0;
  s.items.trichter = 0; s.placed.push({ t: 'trichter', x: 10, y: 3, z: 10, yaw: 0, load: { erde: 80, sand: 20 } });
  const before = total(s);
  const r = g.dispatch({ type: 'unplace', index: 0 });
  check(r.ok && s.placed.length === 0, 'Trichter abgebaut');
  check(s.heaps.length === 1 && Math.abs(heapKg(s.heaps[0]) - 100) < 1e-6, 'die 100 kg Ladung liegen als ein Haufen da');
  check(s.heaps[0].y === 0 && s.heaps[0].x === 10 && s.heaps[0].z === 10, 'der Haufen liegt auf dem Boden unter dem Trichter (y 0, nicht in der Luft bei y 3)');
  check(s.heaps[0].load.erde === 80 && s.heaps[0].load.sand === 20, 'Erde 80 und Sand 20 – die Mischung bleibt');
  check(Math.abs(total(s) - before) < 1e-6, 'Gesamtmasse im Spiel unverändert');
}
{ // leeres Teil: kein Haufen
  const { s, g } = mk(); s.placed.push({ t: 'trichter', x: 0, y: 0, z: 0, yaw: 0, load: {} });
  g.dispatch({ type: 'unplace', index: 0 }); check(s.heaps.length === 0, 'leeres Teil abbauen gibt keinen Haufen');
}
{ // langes Band verteilt die Ladung entlang seiner Länge
  const { s, g } = mk(); ground = 0;
  s.metres = 100; s.placed.push({ t: 'band', x: 0, y: 1, z: 0, yaw: 0, len: 20, h: 0, load: { feldstein: 100 } });
  const m0 = s.money; g.dispatch({ type: 'unplace', index: 0 });
  const zs = s.heaps.map((h) => h.z).sort((a, b) => a - b);
  check(s.heaps.length >= 4 && s.heaps.length <= 6, '20-m-Band: mehrere Haufen entlang der Länge (' + s.heaps.length + ')');
  check(zs[0] < -5 && zs[zs.length - 1] > 5, 'sie liegen entlang des Bandes verteilt (z ' + zs[0].toFixed(1) + ' bis ' + zs[zs.length - 1].toFixed(1) + ')');
  check(Math.abs(s.heaps.reduce((a, h) => a + heapKg(h), 0) - 100) < 0.01, 'zusammen wieder genau 100 kg');
  check(s.money - m0 === 800, 'das Band selbst wird voll ausgezahlt');
}
{ // Generator: Kohle im Tank fällt als Kohlehaufen herunter
  const { s, g } = mk(); s.placed.push({ t: 'generator', x: 3, y: 0, z: 3, yaw: 0, fuel: 30 });
  g.dispatch({ type: 'unplace', index: 0 });
  check(s.heaps.length === 1 && Math.abs(s.heaps[0].load.kohle - 30) < 1e-6, 'Generator: 30 kg Kohle liegen als Haufen da');
}
{ // Lore mit Ladung lässt sich weiter nicht abbauen
  const { s, g } = mk(); s.placed.push({ t: 'lore', x: 0, y: 0, z: 0, yaw: 0, load: { erde: 50 } });
  const r = g.dispatch({ type: 'unplace', index: 0 }); check(!r.ok && s.heaps.length === 0 && s.placed.length === 1, 'volle Lore: weiter nicht abbaubar, nichts geht verloren');
}

// --- Aufnehmen mit der Schaufel ---
{
  const { s, g } = mk(); ground = 0;
  s.tools.push('schaufel'); s.tool = 'schaufel';
  addHeap(s, 5, 0, 5, { erde: 90, sand: 10 });
  check(g.dispatch({ type: 'dig', heap: s.heaps[0].id, x: 5, y: 0.2, z: 5, px: 4, py: 0, pz: 4 }).reason === 'needCont' && heapKg(s.heaps[0]) === 100, 'ohne Behälter: Hinweis, der Haufen bleibt');
  s.conts.push({ uid: 7, id: 'eimer_gross', where: 'hand', load: {} }); s.held = 7;
  const id = s.heaps[0].id, t0 = total(s);
  g.digCooldown = 0; s.stamina = 100;
  const r = g.dispatch({ type: 'dig', heap: id, x: 5, y: 0.2, z: 5, px: 4, py: 0, pz: 4 });
  check(r.ok && r.heap && r.kg > 0, 'Schaufel nimmt vom Haufen (' + r.kg + ' kg)');
  check(Math.abs(sum(s.conts[0].load) - r.kg) < 1e-6 && !sum(s.carry), 'der Haufen landet im Eimer');
  const h = s.heaps[0];
  check(h && Math.abs(heapKg(h) - (100 - r.kg)) < 1e-6, 'der Haufen wird um genau diese Menge kleiner');
  check(Math.abs(h.load.erde / heapKg(h) - 0.9) < 0.01, 'das Mischverhältnis bleibt 9:1');
  check(Math.abs(total(s) - t0) < 1e-6, 'Gesamtmasse unverändert');
  check(!(s.stats.dugKg > 0) && !s.stats.hits && s.digs.length === 0 && !s.stats.found, 'keine Statistik, kein Fund, kein Loch im Boden beim Aufnehmen');
  check(s.stamina < 100, 'Ausdauer wird verbraucht');
}
{ // Eimer in der Hand wird gefüllt, bis er voll ist
  const { s, g } = mk(); s.tools.push('schaufel'); s.tool = 'schaufel';
  s.conts.push({ uid: 7, id: 'eimer_klein', where: 'hand', load: {} }); s.held = 7;
  addHeap(s, 0, 0, 0, { kies: 50 });
  for (let i = 0; i < 4; i++) { g.digCooldown = 0; s.stamina = 100; g.dispatch({ type: 'dig', heap: s.heaps[0].id, x: 0, y: 0.2, z: 0 }); }
  check(Math.abs(sum(s.conts[0].load) - 10) < 1e-6, 'kleiner Eimer ist nach ein paar Schaufeln voll (10 kg)');
  g.digCooldown = 0; s.stamina = 100; const r = g.dispatch({ type: 'dig', heap: s.heaps[0].id, x: 0, y: 0.2, z: 0 });
  check(!r.ok && r.reason === 'full' && Math.abs(heapKg(s.heaps[0]) - 40) < 1e-6, 'voller Eimer: kein Aufnehmen, der Haufen bleibt (40 kg)');
}
{ // Trichter daneben bekommt die Schaufel (wie beim normalen Graben)
  const { s, g } = mk(); s.tools.push('schaufel'); s.tool = 'schaufel';
  s.placed.push({ t: 'trichter', x: 6, y: 0, z: 5, yaw: 0, load: {} });
  addHeap(s, 5, 0, 5, { erde: 30 });
  g.digCooldown = 0; s.stamina = 100; const r = g.dispatch({ type: 'dig', heap: s.heaps[0].id, x: 5, y: 0.2, z: 5, px: 5, py: 0, pz: 4 });
  check(r.ok && s.placed[0].load.erde > 0 && sum(s.carry) === 0, 'neben einem Trichter geht die Schaufel direkt in den Trichter');
}
{ // ganz aufnehmen: der Haufen verschwindet
  const { s, g } = mk(); s.tools.push('schaufel'); s.tool = 'schaufel';
  s.conts.push({ uid: 7, id: 'eimer_gross', where: 'hand', load: {} }); s.held = 7;
  addHeap(s, 0, 0, 0, { erde: 9 });
  g.digCooldown = 0; s.stamina = 100; g.dispatch({ type: 'dig', heap: s.heaps[0].id, x: 0, y: 0.2, z: 0 });
  check(s.heaps.length === 0 && Math.abs(sum(s.conts[0].load) - 9) < 1e-6, 'letzte Schaufel: alles im Eimer, der Haufen ist weg');
  const r = g.dispatch({ type: 'dig', heap: 999, x: 0, y: 0, z: 0 }); check(!r.ok, 'unbekannter Haufen: Fehler statt Absturz');
}
{ // Kreislauf: abbauen -> aufnehmen -> verkaufen schafft kein Geld aus dem Nichts
  const { s, g } = mk(); s.tools.push('schaufel'); s.tool = 'schaufel'; s.minute = 10 * 60;
  s.placed.push({ t: 'trichter', x: 0, y: 0, z: 0, yaw: 0, load: { erde: 40 } });
  g.dispatch({ type: 'unplace', index: 0 }); s.conts.push({ uid: 7, id: 'eimer_gross', where: 'hand', load: {} }); s.held = 7;
  for (let i = 0; i < 80 && s.heaps.length; i++) { g.digCooldown = 0; s.stamina = 100; g.dispatch({ type: 'dig', heap: s.heaps[0].id, x: 0, y: 0.2, z: 0 }); s.carry = { ...s.carry }; g.dispatch({ type: 'sell', near: [] }); }
  const rest = sum(s.conts[0].load) + s.heaps.reduce((a, h) => a + heapKg(h), 0);
  check(Math.abs(rest + s.stats.soldKg - 40) < 0.01 && s.heaps.length === 0, 'abgebaut, aufgenommen, verkauft: genau 40 kg insgesamt (verkauft ' + s.stats.soldKg + ', im Eimer ' + sum(s.conts[0].load).toFixed(2) + ')');
}

// --- Zielstrahl ---
{
  const s = newState(1); addHeap(s, 0, 0, 5, { erde: 200 });
  const hit = rayHeaps(s, 0, 1.2, 0, 0, -0.2, 0.98, 10);
  check(hit && hit.heap === s.heaps[0] && hit.t > 0 && hit.t < 5.5, 'Blick schräg nach unten trifft den Haufen');
  check(hit && Math.abs(hit.n[0]) < 0.2 && hit.n[2] < 0, 'Normale zeigt zum Spieler hin');
  check(rayHeaps(s, 0, 1.2, 0, 1, 0, 0, 10) === null, 'Blick zur Seite: kein Treffer');
  { const up = rayHeaps(s, 0, 1.2, 0, 0, 0.1, 0.99, 10); check(up === null || up.y >= 0, 'nach oben geblickt: nur Treffer über dem Boden'); }
}

// --- Haufen sinken mit dem Boden ---
{
  const s = newState(1); addHeap(s, 5, 0, 5, { erde: 20 });
  const n = settleHeaps(s, () => -2, 5, 0, 5, 1);
  check(n === 1 && s.heaps[0].y === -2, 'Boden darunter weggegraben: der Haufen sinkt mit (y −2)');
  const m = settleHeaps(s, () => 5, 5, -2, 5, 1); check(m === 0 && s.heaps[0].y === -2, 'höhere „Böden“ (z. B. Treffer in Fels) heben nichts an');
  const far = settleHeaps(s, () => -9, 40, -2, 40, 1); check(far === 0, 'weit weg vom Loch bleibt der Haufen liegen');
}

// --- Speichern, Laden, alter Spielstand ---
{
  const { s } = mk(); addHeap(s, 1, 0, 2, { erde: 7, lehm: 3 });
  const copy = normalizeState(JSON.parse(JSON.stringify(s)));
  check(copy.heaps.length === 1 && copy.heaps[0].load.lehm === 3 && copy.nextHeap === s.nextHeap, 'Haufen überstehen Speichern und Laden');
  const old = newState(3); delete old.heaps; delete old.nextHeap; normalizeState(old);
  check(Array.isArray(old.heaps) && old.heaps.length === 0 && old.nextHeap === 1, 'alter Spielstand ohne Haufen: wird leer ergänzt');
}

// --- Maschinen fräsen den Boden unter einem Haufen weg: der Haufen sinkt mit (echtes Gelände) ---
{
  Math.random = () => 0.5;
  const gen = makeGenerator(2), g = new VoxelGrid(gen), top = g.heightAt(0, 0);
  const floorY = (x, y, z) => { const r = g.raycast(x, y + 0.5, z, 0, -1, 0, 80, 0.1); return r ? (r.t > 0 ? r.y : null) : y; };
  const mkw = () => ({ insideProperty: () => true, materialAt: (x, y, z) => gen.materialAt(x, y, z, g.heightAt(x, z)), dig: (x, y, z, R, a) => !!g.dig(x, y, z, R, a), depthAt: (x, y, z) => g.heightAt(x, z) - y, floorY });
  const s = newState(2); s.money = 0; s.items.tbm = 1; s.items.bagger = 1;
  const game = new Game(s, mkw());
  s.placed.push({ t: 'generator', x: 4, y: top, z: 0, fuel: 50 }, { t: 'generator', x: 5, y: top, z: 0, fuel: 50 }, { t: 'generator', x: 6, y: top, z: 0, fuel: 50 });
  game.dispatch({ type: 'place', item: 'tbm', x: 0, y: top, z: 0, yaw: 0 });
  const tb = s.placed.find((p) => p.t === 'tbm'); game.dispatch({ type: 'tbmToggle', index: s.placed.indexOf(tb) });
  const gy = floorY(0.6, top + 2, 0);
  addHeap(s, 0.6, gy, 0, { erde: 30 }); addHeap(s, 30, floorY(30, top + 2, 0), 0, { erde: 30 });
  const y0 = s.heaps[0].y, far0 = s.heaps[1].y;
  for (let t = 0; t < 20; t += 0.25) { game.powerTick(0.25); game.tbmTick(0.25); tb.load = {}; }
  check(s.digs.length > 5, 'die Tunnelbohrmaschine hat gebohrt (' + s.digs.length + ' Bohrschritte)');
  check(s.heaps[0].y < y0 - 0.5, 'Haufen neben dem Bohrloch sinkt mit (y ' + y0.toFixed(2) + ' → ' + s.heaps[0].y.toFixed(2) + ')');
  check(s.heaps[1].y === far0, 'ein Haufen 30 m weiter bleibt liegen');
  check(Math.abs(s.heaps[0].load.erde - 30) < 1e-9, 'beim Sinken geht nichts verloren');
}
{
  Math.random = () => 0.5;
  const gen = makeGenerator(3), g = new VoxelGrid(gen), X = -5, Z = 0, top = g.heightAt(X, Z);
  const floorY = (x, y, z) => { const r = g.raycast(x, y + 0.5, z, 0, -1, 0, 80, 0.1); return r ? (r.t > 0 ? r.y : null) : y; };
  const s = newState(3); s.money = 1e5; s.items.bagger = 1;
  const game = new Game(s, { insideProperty: () => true, materialAt: (x, y, z) => gen.materialAt(x, y, z, g.heightAt(x, z)), dig: (x, y, z, R, a) => !!g.dig(x, y, z, R, a), depthAt: () => 5, floorY });
  game.dispatch({ type: 'place', item: 'bagger', x: X, y: top - 10, z: Z, yaw: 0 });
  const b = s.placed.find((p) => p.t === 'bagger'); game.dispatch({ type: 'baggerSet', index: s.placed.indexOf(b), len: 8, slope: 0, band: false });
  const pass = (dy) => { b.u = 0; b.x = X; b.z = Z; b.y = top - 10 - dy; b.ox = X; b.oy = top - 10 - dy; b.oz = Z; let r = 'ok', n = 0; while (r === 'ok' && b.u < b.len - 1e-6 && n++ < 300) r = game.baggerStep(b); };
  pass(0);
  const fl = floorY(X, top - 10, Z + 4); check(fl !== null && fl < top - 8, 'der erste Durchgang hat einen Stollen gegraben (Boden bei y ' + (fl === null ? '–' : fl.toFixed(2)) + ')');
  addHeap(s, X, fl, Z + 4, { erde: 20 }); const y0 = s.heaps[0].y;
  pass(1.5);
  check(s.heaps[0].y < y0 - 0.3, 'Bagger: Haufen im Stollen sinkt mit (y ' + y0.toFixed(2) + ' → ' + s.heaps[0].y.toFixed(2) + ')');
}
done();
