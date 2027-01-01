// What the next level of a skill changes for you right now, in real numbers: the game's own formulas are asked with the level of today and with the next one.
import { SKILLS, skillSum } from '../data/skills.js';
import { TOOLS } from '../data/catalog.js';
import { getLang } from './i18n.js';

const nf = (v, d) => v.toLocaleString(getLang() === 'de' ? 'de-DE' : 'en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const kg = (v) => nf(v, v < 1 ? 3 : v < 10 ? 2 : v < 100 ? 1 : 0), U = (de, en) => ({ de, en });
const toolOf = (g) => TOOLS.find((q) => q.id === g.s.tool) || TOOLS[0];
// label · unit · value with the skill level that is set at that moment. 14.4 km/h = running in main.js (4 m/s)
const REAL = {
  kraft: (g) => { const T = toolOf(g); return { label: T.name, unit: T.sucks ? U(' kg je Takt', ' kg per pull') : U(' kg je Schlag', ' kg per strike'), f: () => kg(g.digKg(T)) }; },
  grabtempo: (g) => { const T = toolOf(g); return { label: T.name, unit: T.sucks ? U(' Takte je Minute', ' pulls per minute') : U(' Schläge je Minute', ' strikes per minute'), f: () => nf(60 / g.digInterval(T), 0) }; },
  ausdauer: (g) => ({ label: null, unit: U(' Ausdauer', ' stamina'), f: () => nf(g.maxStamina(), 0) }),
  laufen: (g) => ({ label: U('Rennen', 'Running'), unit: U(' km/h', ' km/h'), f: () => nf(14.4 * g.speedMul(), 1) }),
  tragkraft: (g) => ({ label: U('Hände', 'Hands'), unit: U(' Plätze für Funde', ' places for finds'), f: () => String(g.handSlots()) }),
};
export function skillSteps(game, id) {
  const q = SKILLS.find((x) => x.id === id), S = game.s.skills, had = S[id], lv = had || 0, full = lv >= q.max;
  if (REAL[id]) {
    const R = REAL[id](game), at = (n) => { S[id] = n; try { return R.f(); } finally { if (had === undefined) delete S[id]; else S[id] = had; } };
    return { label: R.label, unit: R.unit, now: at(lv), next: full ? null : at(lv + 1) };
  }
  const sign = ['wartung', 'zaehigkeit'].includes(id) ? '−' : q.unit === 'm' ? '' : '+', u = q.unit === 'm' ? ' m' : ' %', tx = (v) => (v ? sign : '') + v;
  return { label: q.unit === 'm' ? U('Reichweite', 'Range') : U('Zusammen', 'In total'), unit: U(u, u), now: tx(skillSum(id, lv)), next: full ? null : tx(skillSum(id, lv + 1)) };
}
