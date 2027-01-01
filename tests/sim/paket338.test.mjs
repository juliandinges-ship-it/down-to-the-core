// 0.5.338: neue Werte für den Spielanfang (Julian 30.12.): Schaufel, Eimer, Schubkarren, Löffel
import { check, done, bareState as newState } from './_helpers.mjs';
const { TOOLS, CONTAINERS, GOALS } = await import('../../src/data/catalog.js'), { Game } = await import('../../src/game/game.js');
const T = (id) => TOOLS.find((t) => t.id === id), C = (id) => CONTAINERS.find((c) => c.id === id).cap;
check(T('schaufel').kg === 10 && T('loeffel').soft === 1 && T('haende').soft === 0.5, 'Schaufel 10 kg, Löffel bis 1 m, Hände bis 0,5 m');
check([C('eimer_klein'), C('eimer_gross'), C('schubkarre'), C('schubkarre_m'), C('schubkarre_g')].join() === '10,20,100,175,250', 'Eimer 10/20 kg, Schubkarren 100/175/250 kg');
for (const [id, cap] of [['eimer_gross', 20], ['schubkarre', 100]]) check(GOALS.some((g) => new RegExp(`\\b${cap} kg`).test(g.text.de)), `Zieltext nennt die ${cap} kg`);
{ const s = newState(1), g = new Game(s, { insideProperty: () => true, materialAt: () => 'erde', depthAt: () => 2, dig: () => true }); s.tools.push('schaufel'); s.tool = 'schaufel'; s.conts = [{ uid: 1, id: 'schubkarre', where: 'world', x: 1, y: 0, z: 0, yaw: 0, load: {} }]; let n = 0;
  while (n < 40) { g.digCooldown = 0; s.stamina = 100; const r = g.dispatch({ type: 'dig', x: 0, y: -2, z: 1, px: 0, py: 0, pz: 0 }); if (!r.ok || g.loadOf(s.conts[0].load) > 99.9) break; n++; } check(n >= 9 && n <= 10, `Schubkarre voll nach rund zehn Schlägen (${n})`); }
// auf dem Weg zur Annahme schafft die Schubkarre mehr als vier volle Eimer
{ const s = newState(1), g = new Game(s, { insideProperty: () => true }); s.conts = [1, 2, 3, 4].map((uid) => ({ uid, id: 'eimer_gross', where: uid === 1 ? 'hand' : 'belt', load: { erde: 20 } })); s.held = 1; const e = 80 * g.loadSlow(); s.conts = [{ uid: 1, id: 'schubkarre', where: 'hand', load: { erde: 100 } }]; const k = 100 * 0.85 * g.loadSlow(); check(k > e * 1.2, `Schubkarre ${k.toFixed(0)} gegen vier Eimer ${e.toFixed(0)}`); }
done();
