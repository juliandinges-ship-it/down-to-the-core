// 0.5.274: Elektrowerkzeuge machen nicht müde, die Fähigkeit Ausdauer beschleunigt die Erholung, Ziel „verbesserte Spitzhacke“
import { check, done, openGoals } from './_helpers.mjs';
import { Game, newState, normalizeState } from '../../src/game/game.js';
import { GOALS, TOOLS, SKILLS } from '../../src/data/catalog.js';
const world = { insideProperty: () => true, materialAt: () => 'erzgestein', dig: () => true, depthAt: () => 300, floorY: () => 0, undermines: () => null };
check(TOOLS.filter((t) => t.power).every((t) => t.stamina === 0) && TOOLS.filter((t) => !t.power).every((t) => t.stamina > 0), 'nur Handwerkzeuge kosten Ausdauer');
{ const s = newState(1), g = new Game(s, world); g.powerUse = () => ({}); s.tools.push('presslufthammer', 'sauger'); s.tool = 'presslufthammer'; s.stamina = 0; let ok = 0;
  for (let i = 0; i < 50; i++) { g.digCooldown = 0; if (g.dispatch({ type: 'dig', x: 0, y: -1, z: 1, px: 0, py: 0, pz: 0 }).ok) ok++; } check(ok === 50 && s.stamina === 0, 'Presslufthammer arbeitet auch erschöpft weiter');
  s.tool = 'sauger'; s.placed.push({ t: 'trichter', x: 1, y: 0, z: 0, load: {} }); g.digCooldown = 0; const h = s.heaps[0]; check(g.dispatch({ type: 'dig', heap: h.id, px: 0, py: 0, pz: 0 }).ok, 'Sauger ebenso');
  g.powerUse = () => null; g.power.fail = 'noPower'; s.tool = 'presslufthammer'; g.digCooldown = 0; check(g.dispatch({ type: 'dig', x: 0, y: -1, z: 1 }).reason === 'noPower', 'ohne Strom geht nichts'); }
{ const s = newState(1), g = new Game(s, world); s.tools.push('spitzhacke_plus'); s.tool = 'spitzhacke_plus'; s.stamina = 3; world.materialAt = () => 'schiefer'; { const r = g.dispatch({ type: 'dig', x: 0, y: -1, z: 1 }); check(r.ok && r.tired && s.stamina === 0 && g.digCooldown > 1.2, 'Spitzhacke macht weiter müde (seit 0.5.284: langsamer statt gar nicht)'); }
  const r0 = g.staminaRegen(); s.skills.ausdauer = 8; check(r0 === 16 && Math.abs(g.staminaRegen() - 16 * 1.64) < 1e-9 && g.maxStamina() === 220 && /8 %/.test(SKILLS.find((k) => k.id === 'ausdauer').desc.de), 'Ausdauer Stufe 8: Erholung +64 %, Vorrat 220'); }
{ const ids = GOALS.map((x) => x.id), i = ids.indexOf('pickplus'); check(ids[i - 1] === 'depth80' && ids[i + 1] === 'hammer', 'neues Ziel direkt nach 80 m'); check(!GOALS[i].check({ tools: ['spitzhacke'] }) && GOALS[i].check({ tools: ['spitzhacke_plus'] }) && GOALS[i].check({ tools: ['presslufthammer'] }), 'verbesserte Spitzhacke oder Besseres'); }
const V5 = (goal, f = () => {}) => { const o = newState(2); o.goalVer = 5; o.goal = goal; o.money = 5; f(o); normalizeState(o); return o; };
{ const o = V5(10, (q) => { q.stats.soldKg = 900; q.stats.build = 1; q.items.band = 5; q.conts = [{ uid: 1, id: 'schubkarre', where: 'world', load: {} }]; }); check(openGoals(o) === 'cart,belt,power,pick' && o.items.band === 0 && o.money === 205 && o.goalVer === 12, 'Spielstand aus 0.5.273 vor dem Band: alle vier Wege offen, seine 5 m Band werden ausgezahlt (0.5.320)'); }
{ const o = V5(17, (q) => { q.stats.beltPit = 1; q.tools.push('spitzhacke'); q.stats.maxDepth = 90; }); check(openGoals(o) === 'cart,hopper,mast,hammer' && o.money === 5, 'wer den Strom schon hat, bekommt als Nächstes den Trichter (seit 0.5.284)'); }
{ const o = V5(16, (q) => { q.stats.beltPit = 1; q.tools.push('spitzhacke'); q.stats.maxDepth = 82; }); check(openGoals(o) === 'cart,hopper,power,pickplus' && !o.goalDone.includes('pickplus') && o.goalDone.includes('depth80'), 'wer gerade 80 m erreicht hat: erst der Strom, den das Band jetzt braucht (0.5.318), die Spitzhacke bleibt offen'); }
done();
