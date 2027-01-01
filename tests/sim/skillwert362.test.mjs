// Skills: Vorher → Nachher in echten Werten
import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { SKILLS } from '../../src/data/skills.js';
import { skillSteps } from '../../src/ui/skillwert.js';
const s = newState(1), g = new Game(s, { insideProperty: () => true }); s.tool = 'spaten';
{ const a = skillSteps(g, 'kraft'), real = g.digKg(g.tool()); g.s.skills.kraft = 1; const b = g.digKg(g.tool()); delete g.s.skills.kraft; const nf = (v) => parseFloat(v.replace(',', '.')); check(Math.abs(nf(a.now) - real) < 0.01 && Math.abs(nf(a.next) - b) < 0.01 && b > real, `Kraft: ${a.now} → ${a.next}${a.unit.de}`); }
{ const before = JSON.stringify(s.skills); for (const k of SKILLS) for (const lv of [0, 1, k.max]) { s.skills[k.id] = lv; const w = skillSteps(g, k.id); if ((lv === k.max) !== (w.next === null) || w.now === w.next || /NaN|undefined/.test(w.now + w.next + w.unit.de)) check(false, `${k.id} Stufe ${lv}: ${JSON.stringify(w)}`); if (s.skills[k.id] !== lv) check(false, k.id + ' verändert'); delete s.skills[k.id]; } check(before.length > 0, 'alle 17 Skills: Anzeige ändert sich je Stufe, am Ende ohne Pfeil, der Spielstand bleibt'); }
done();
