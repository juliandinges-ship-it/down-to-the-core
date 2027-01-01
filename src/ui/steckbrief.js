// 0.5.290: the full profile of a good in the shop: every value, next to the one you have (pure data, drawn by UI.openWare)
import { TOOLS, CONTAINERS, MATERIALS, LOOSE, toolScoops, TOOL_UP, resaleTool, resaleCont } from '../data/catalog.js';
import { familyOf, countTool } from '../game/inventar.js';
import { fundChance } from '../game/funde.js';
import { tn, getLang } from './i18n.js';
// host rock by hardness, to say what a tool can break
const ROCK = ['erde', 'lehm', 'sand', 'kies', 'feldstein', 'sandstein', 'schiefer', 'kalkstein', 'erzgestein', 'quarzgestein', 'granit', 'basalt', 'mantelgestein', 'kernschlacke'];
export const hardestFor = (hard) => ROCK.filter((m) => MATERIALS[m] && MATERIALS[m].hardness <= hard).sort((a, b) => MATERIALS[b].hardness - MATERIALS[a].hardness)[0];
export const perMinute = (t) => (t.sucks ? LOOSE.scoopKg * t.kg / (t.interval * LOOSE.scoopInterval) : t.kg / t.interval) * 60;
// the tool you would compare it with: the best one of the same kind, otherwise the one in your hand
export function rival(s, id) {
  const fam = familyOf(id), own = TOOLS.filter((t) => t.id !== id && s.tools.includes(t.id));
  return own.filter((t) => familyOf(t.id) === fam && t.id !== 'haende').sort((a, b) => b.price - a.price)[0] || (own.find((t) => t.id === s.tool && !t.sucks === !(TOOLS.find((x) => x.id === id) || {}).sucks)) || null;
}
// → { rows: [{ name, now, mine, better }], mine: name of the compared one or null, note }
// eff(tool): the tool with the player's skills and upgrades in it (0.5.349); without it the basic values
export function wareFacts(s, w, eff = null) {
  const de = getLang() === 'de', L = (a, b) => (de ? a : b), nf = (v, d = 1) => v.toLocaleString(de ? 'de-DE' : 'en-US', { maximumFractionDigits: d }), eu = (v) => nf(v, 2) + ' €';
  const E = eff || ((q) => q), rows = [], add = (name, val, show, a, b, up = 1) => { const x = val(a), y = b ? val(b) : null; rows.push({ name, now: show(x, a), mine: b ? show(y, b) : null, better: b && typeof x === 'number' && typeof y === 'number' && Math.abs(x - y) > 1e-9 ? (x - y) * up > 0 : null }); };
  if (w.kind === 'tool') {
    const a = TOOLS.find((t) => t.id === w.id), b = rival(s, a.id), yes = (v) => (v ? L('ja', 'yes') : L('nein', 'no'));
    if (!a.sucks) add(L('Abbau pro Schlag', 'Yield per strike'), (t) => E(t).kg, (v) => nf(v, 2) + ' kg', a, b);
    if (!a.sucks) add(L('Schläge pro Minute', 'Strikes per minute'), (t) => 60 / E(t).interval, (v) => nf(v, 0), a, b);
    add(a.sucks ? L('Saugt pro Minute', 'Takes up per minute') : L('Abbau pro Minute', 'Yield per minute'), (t) => perMinute(E(t)), (v) => nf(v, 0) + ' kg', a, b);
    if (!a.sucks) add(L('Schafft Härte bis', 'Breaks hardness up to'), (t) => t.hard, (v) => `${v} (${tn(MATERIALS[hardestFor(v)].name)})`, a, b);
    if (!a.sucks) { add(L('Tiefe pro Schlag', 'Depth per strike'), (t) => t.depth, (v) => nf(v * 100, 0) + ' cm', a, b); add(L('Breite des Lochs', 'Width of the hole'), (t) => t.radius * 2, (v) => nf(v * 100, 0) + ' cm', a, b); }
    if (a.hard < 3 && !a.power && !a.sucks) add(L('Fundchance im ersten Meter', 'Chance of a find in the first metre'), (t) => (t.sucks ? 0 : fundChance(E(t).kg, 0, E(t).luck || 0)) * 100, (v) => L(`${nf(v)} % je Schlag`, `${nf(v)} % per strike`), a, b);
    add(L('Reichweite', 'Reach'), (t) => t.reach, (v) => nf(v) + ' m', a, b);
    add(L('Ausdauer pro Schlag', 'Stamina per strike'), (t) => t.stamina, (v) => (v ? nf(v, 0) : L('keine', 'none')), a, b, -1);
    add(L('Strom', 'Power'), (t) => (t.power ? t.kw || 5 : 0), (v) => (v ? `⚡ ${v} kW` : L('braucht keinen', 'needs none')), a, b, -1);
    add(L('Nimmt Haufen auf', 'Takes up heaps'), (t) => toolScoops(t), yes, a, b);
    add(L('Verbesserungen', 'Upgrades'), (t) => `${(s.toolUp && s.toolUp[t.id]) || 0} / ${TOOL_UP.max}`, (v) => v, a, b);
    add(L('In deinem Besitz', 'You own'), (t) => countTool(s, t.id), (v) => String(v), a, b); rows[rows.length - 1].better = null;
    add(L('Rückkauf am Computer', 'Sells back for'), (t) => resaleTool(s, t), eu, a, b); rows[rows.length - 1].better = null;
    return { rows, mine: b ? tn(b.name) : null, note: (eff ? (a.power ? L('Mit deinen Fähigkeiten und Verbesserungen. Braucht ein Stromnetz in der Nähe.', 'With your skills and upgrades. Needs a power grid nearby.') : L('Mit deinen Fähigkeiten und Verbesserungen gerechnet.', 'With your skills and upgrades.')) : a.power ? L('Grundwerte ohne deine Fähigkeiten. Braucht ein Stromnetz in der Nähe.', 'Basic values without your skills. Needs a power grid nearby.') : L('Grundwerte ohne deine Fähigkeiten und Verbesserungen.', 'Basic values without your skills and upgrades.')) + (s.tools.includes(a.id) ? L(' Verbesserungen gelten für alle deine Geräte dieser Sorte.', ' Upgrades count for all your tools of this kind.') : '') };
  }
  const a = CONTAINERS.find((c) => c.id === w.id), have = (s.conts || []).map((c) => CONTAINERS.find((x) => x.id === c.id)).filter((c) => c && c.id !== a.id && !c.barrow === !a.barrow).sort((x, y) => y.cap - x.cap)[0] || null;
  add(L('Fasst', 'Holds'), (c) => c.cap, (v) => nf(v, 0) + ' kg', a, have);
  add(L('Lauftempo damit', 'Walking speed with it'), (c) => c.speed || 1, (v) => nf(v * 100, 0) + ' %', a, have);
  add(L('Platz im Inventar', 'Place in the inventory'), (c) => (c.barrow ? 0 : 1), (v) => (v ? L('1 von 5', '1 of 5') : L('keiner, wird geschoben', 'none, it is pushed')), a, have); rows[rows.length - 1].better = null;
  rows.push({ name: L('In deinem Besitz', 'You own'), now: String((s.conts || []).filter((c) => c.id === a.id).length), mine: have ? String(s.conts.filter((c) => c.id === have.id).length) : null, better: null });
  rows.push({ name: L('Rückkauf am Computer', 'Sells back for'), now: eu(resaleCont(a)), mine: have ? eu(resaleCont(have)) : null, better: null });
  return { rows, mine: have ? tn(have.name) : null, note: a.barrow ? L('Steht nach dem Kauf vor dem Laden bereit. Abstellen und aufnehmen mit G.', 'Waits in front of the shop after buying. Put down and pick up with G.') : L('Du kannst so viele Eimer kaufen, wie du möchtest.', 'You can buy as many buckets as you like.') };
}
