// Handarbeit in hartem Fels: kg pro Sekunde, die über einen Trichter mit Band (15 kg/s) abfließen – nach dem Werkzeug.
// Läuft mit dem alten Modell (Lösen und Laden in einem Schlag) und dem neuen (lösen -> Haufen -> aufnehmen); erkennt es selbst.
// Aufruf: node tests/langzeit/handrate.mjs        Umgebung: SECS (600), SWITCH (0.8 s je Werkzeugwechsel), BATCH (40 kg), BELT (15 kg/s)
import '../sim/_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import * as cat from '../../src/data/catalog.js';
const { TOOLS } = cat, NEW = !!cat.toolScoops, E = process.env;
const SECS = +E.SECS || 600, SWITCH = +(E.SWITCH ?? 0.8), BATCH = +E.BATCH || 40, BELT = +(E.BELT ?? 15), DT = 0.02;
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
function run(toolId, mat, scoopId = E.SCOOP || 'spaten') {
  const s = newState(1); for (const t of [toolId, scoopId]) if (!s.tools.includes(t)) s.tools.push(t);
  s.tool = toolId; s.stamina = 100;
  const w = { insideProperty: () => true, materialAt: () => mat, dig: () => true, depthAt: () => 100, floorY: () => 0, undermines: () => null };
  const g = new Game(s, w); g.powerUse = () => ({});
  s.placed.push({ t: 'trichter', x: 0, y: 0, z: 0, yaw: 0, load: {} });
  const hop = s.placed[0]; let out = 0, t = 0, regen = 0, wait = 0, scoop = false, sw = 0, hits = 0, scoops = 0;
  const tool = () => TOOLS.find((q) => q.id === s.tool);
  while (t < SECS) {
    t += DT; g.digCooldown = Math.max(0, g.digCooldown - DT); regen -= DT; wait -= DT;
    if (regen <= 0) s.stamina = Math.min(g.maxStamina(), s.stamina + g.staminaRegen() * DT);
    const drain = Math.min(sum(hop.load), BELT * DT); if (drain > 0) { const f = drain / sum(hop.load); for (const m in hop.load) hop.load[m] -= hop.load[m] * f; out += drain; }
    if (wait > 0 || g.digCooldown > 0) continue;
    if (!NEW) { const r = g.dispatch({ type: 'dig', x: 5, y: -1, z: 0, px: 0, py: 0, pz: 0 }); if (r.ok) { hits++; regen = g.tool().stamina > 0 ? 0.8 : regen; } continue; }
    const heapKg = s.heaps.reduce((a, h) => a + sum(h.load), 0);
    if (!scoop && heapKg >= BATCH) { scoop = true; s.tool = scoopId; wait = SWITCH; sw++; continue; }
    if (scoop && heapKg < 0.01) { scoop = false; s.tool = toolId; wait = SWITCH; sw++; continue; }
    const r = scoop ? g.dispatch({ type: 'dig', heap: s.heaps[0].id, x: 0, y: 0.2, z: 0, px: 0, py: 0, pz: 0 }) : g.dispatch({ type: 'dig', x: 5, y: -1, z: 0, px: 0, py: 0, pz: 0 });
    if (r.ok) { regen = g.tool().stamina > 0 ? 0.8 : regen; if (scoop) scoops++; else hits++; }
  }
  return { rate: out / SECS, hits, scoops, sw, left: s.heaps.reduce((a, h) => a + sum(h.load), 0) + sum(hop.load) };
}
const cases = [['spitzhacke', 'feldstein'], ['spitzhacke_plus', 'sandstein'], ['presslufthammer', 'kalkstein'], ['bohrmaschine', 'erzgestein'], ['bohrer_profi', 'granit'], ['bohrer_industrie', 'basalt'], ['thermobohrer', 'mantelgestein']];
console.log(`Modell: ${NEW ? 'NEU (lösen + aufnehmen, Spaten, Wechsel ' + SWITCH + ' s, Haufen ab ' + BATCH + ' kg)' : 'ALT (lösen und laden in einem Schlag)'} · Trichter + Band ${BELT} kg/s · ${SECS} s`);
console.log('Werkzeug          Material       kg/s am Band   Schläge  Aufnahmen');
for (const [t, m] of cases) { const r = run(t, m); console.log(`${t.padEnd(17)} ${m.padEnd(14)} ${r.rate.toFixed(1).padStart(8)}      ${String(r.hits).padStart(7)}  ${String(r.scoops).padStart(8)}`); }
