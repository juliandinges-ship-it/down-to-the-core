// 0.5.209: Sauger – Elektrogerät, das nur Haufen aufnimmt (schnell), aber nichts gräbt
import { check, done, bareState as newState } from './_helpers.mjs';
import { Game } from '../../src/game/game.js';
import { TOOLS, LOOSE, toolScoops } from '../../src/data/catalog.js';
import { addHeap, heapKg } from '../../src/game/haufen.js';
const toolLoosens = (t) => t.hard >= LOOSE.from;   // Werkzeuge, die hartes Gestein lösen

const T = (id) => TOOLS.find((x) => x.id === id);
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const mk = (tool) => {
  const s = newState(1); s.tools.push(tool); s.tool = tool; s.stamina = 100; s.money = 1e7;
  const g = new Game(s, { insideProperty: () => true, materialAt: () => 'erde', dig: () => true, depthAt: () => 1, floorY: () => 0, undermines: () => null });
  g.powerUse = () => true;
  s.placed.push({ t: 'trichter', x: 0, y: 0, z: 0, yaw: 0, load: {} });
  return { s, g, hop: s.placed[0] };
};
const rate = (id, hopCap) => { // kg/s beim Aufnehmen eines großen Haufens in einen Trichter, der sofort leer läuft
  const { s, g, hop } = mk(id); const h = addHeap(s, 1, 0, 0, { erde: 20000 }); let t = 0, got = 0;
  while (t < 20) { t += 0.02; g.digCooldown = Math.max(0, g.digCooldown - 0.02); const d = sum(hop.load); if (d > 0) { got += d; hop.load = {}; }
    if (g.digCooldown > 0) continue; g.dispatch({ type: 'dig', heap: h.id, x: 1, y: 0.2, z: 0, px: 0, py: 0, pz: 0 }); }
  return got / t;
};

check(toolScoops(T('sauger')) && toolScoops(T('sauger_industrie')) && !toolLoosens(T('sauger')), 'Sauger nehmen auf, lösen aber nicht');
check(T('sauger').power && T('sauger').kw === 5 && T('sauger_industrie').kw === 12, 'Elektrogeräte (5 / 12 kW)');
check(T('sauger').price < T('bohrmaschine').price && T('sauger_industrie').price < T('bohrer_industrie').price, 'Preise: Sauger vor der Bohrmaschine, Industriesauger vor dem Industriebohrer');

{ // Terrain: er gräbt nichts
  const { s, g } = mk('sauger');
  const r = g.dispatch({ type: 'dig', x: 5, y: -1, z: 0, px: 0, py: 0, pz: 0 });
  check(!r.ok && r.reason === 'suckOnly' && s.digs.length === 0, 'in den Boden: Meldung „saugt nur Haufen“, nichts gegraben');
}
{ // ohne Strom nichts
  const { s, g, hop } = mk('sauger'); g.powerUse = () => null; g.power.fail = 'noPower';
  const h = addHeap(s, 1, 0, 0, { erde: 100 });
  const r = g.dispatch({ type: 'dig', heap: h.id, x: 1, y: 0.2, z: 0, px: 0, py: 0, pz: 0 });
  check(!r.ok && r.reason === 'noPower' && heapKg(h) === 100 && sum(hop.load) === 0, 'ohne Strom saugt er nicht (Haufen unberührt)');
}
{ // mit Strom: ein Zug, Mischung bleibt
  const { s, g, hop } = mk('sauger'); const h = addHeap(s, 1, 0, 0, { erde: 60, sand: 20 });
  const r = g.dispatch({ type: 'dig', heap: h.id, x: 1, y: 0.2, z: 0, px: 0, py: 0, pz: 0 });
  check(r.ok && Math.abs(r.kg - 7.5) < 0.01 && Math.abs(sum(hop.load) - 7.5) < 0.01 && hop.load.sand > 0 && Math.abs(heapKg(h) - 72.5) < 0.01, 'ein Saugzug: 7,5 kg mit Mischverhältnis in den Trichter');
  check(s.stats.dugKg === 0 || s.stats.dugKg === undefined, 'zählt nicht als gegrabene Menge');
}
const r1 = rate('sauger'), r2 = rate('sauger_industrie'), r0 = rate('spaten');
console.log('  kg/s: Spaten', r0.toFixed(1), '· Sauger', r1.toFixed(1), '· Industriesauger', r2.toFixed(1));
check(r1 > r0 * 1.3 && r1 > 50 && r1 < 70, 'Sauger ≈ 55 kg/s (rechnerisch 59, Bildtakt) und deutlich schneller als der Spaten');
check(r2 > 140 && r2 < 190 && r2 > r1 * 2.4, 'Industriesauger ≈ 150 kg/s (rechnerisch 164)');
check(LOOSE.scoopKg * T('sauger').kg / (T('sauger').interval * LOOSE.scoopInterval) > 55, 'Shop-Anzeige: kg/s aus den Werten berechnet');
done();
