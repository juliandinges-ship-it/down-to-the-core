// 0.5.349: die angezeigte Abbaumenge ist genau das, was ein Schlag bringt
import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { TOOLS } from '../../src/data/catalog.js';
import { wareFacts } from '../../src/ui/steckbrief.js';
import { wareInfo } from '../../src/ui/ui.js';
const W = { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', depthAt: () => 0.2, dig: () => true, floorY: () => 0 };
const t = TOOLS.find((q) => q.id === 'schaufel');
const mk = (kraft, up = 0) => { const s = newState(1), g = new Game(s, W); s.tools.push(t.id); s.tool = t.id; s.skills.kraft = kraft; s.toolUp = { [t.id]: up }; return { s, g }; };
const eff = (g) => (q) => ({ ...q, kg: g.digKg(q), interval: g.digInterval(q) });
check(Math.abs(mk(0).g.digKg(t) - t.kg) < 1e-9, 'ohne Kraft: Grundwert');
check(Math.abs(mk(1).g.digKg(t) - t.kg * 1.15) < 1e-9, 'Kraft 1: +15 %');
check(mk(3, 2).g.digKg(t) > mk(3).g.digKg(t), 'Verbesserungen des Werkzeugs zählen mit');
for (const [k, u] of [[0, 0], [2, 0], [5, 3]]) { const { s, g } = mk(k, u);
  s.conts.push({ uid: 99, id: 'schubkarre', where: 'world', x: 0, y: 0, z: 0, load: {} }); g.digTarget = () => ({ cap: 1000, load: s.conts.at(-1).load });
  const r = g.dispatch({ type: 'dig', x: 0, y: 0, z: 0 }), got = Object.values(s.conts.at(-1).load).reduce((a, b) => a + b, 0);
  check(r.ok !== false && Math.abs(got - g.digKg(t)) < 0.01, `Kraft ${k}, Verbesserung ${u}: ein Schlag bringt ${got.toFixed(2)} kg, angezeigt ${g.digKg(t).toFixed(2)}`); }
{ const { s, g } = mk(5), a = wareFacts(s, { kind: 'tool', id: 'spaten' }), b = wareFacts(s, { kind: 'tool', id: 'spaten' }, eff(g)), sp = TOOLS.find((q) => q.id === 'spaten');
  check(a.rows[0].now !== b.rows[0].now && b.rows[0].now.startsWith((sp.kg * 1.5).toLocaleString('de-DE', { maximumFractionDigits: 2 })), 'Steckbrief wächst mit: ' + a.rows[0].now + ' → ' + b.rows[0].now);
  check(!/Grundwerte/.test(b.note), 'und sagt es dazu'); check(wareInfo(g, { kind: 'tool', id: 'spaten' }).eff.includes((sp.kg * 1.5).toLocaleString('de-DE', { maximumFractionDigits: 1 })), 'Karte im Laden auch'); }
done();
