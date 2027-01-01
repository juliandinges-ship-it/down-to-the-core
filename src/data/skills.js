// The skill tree (0.5.353, Julian): skills are learned with points instead of money, in the tablet. No way back during a run; a restart begins at zero.
// cost = points of each level, val = what each level adds (per cent; stamina in points; geologist: the range in metres, not added up)
const k = (id, group, de, en, tde, ten, cost, val, unit = '%') => ({ id, group, name: { de, en }, desc: { de: tde, en: ten }, cost, val, unit, max: cost.length });
export const SKILL_GROUPS = [
  { id: 'koerper', name: { de: 'Körper', en: 'Body' } }, { id: 'graben', name: { de: 'Graben', en: 'Digging' } },
  { id: 'handel', name: { de: 'Transport und Handel', en: 'Transport and trade' } }, { id: 'technik', name: { de: 'Technik und Schutz', en: 'Engineering and protection' } },
];
export const SKILLS = [
  k('kraft', 'koerper', 'Kraft', 'Strength', 'mehr kg je Schlag, mit jedem Werkzeug', 'more kg per strike, with every tool', [1, 2, 4, 5, 7, 10], [15, 5, 10, 15, 5, 20]),
  k('ausdauer', 'koerper', 'Ausdauer', 'Stamina', 'mehr Ausdauer, du erholst dich auch schneller', 'more stamina, you also recover faster', [1, 2, 4, 5, 7, 10], [30, 10, 15, 20, 15, 30], ''),
  k('laufen', 'koerper', 'Laufen', 'Running', 'höheres Lauftempo', 'higher walking speed', [1, 3, 5, 7, 10], [8, 2, 4, 5, 6]),
  k('tragkraft', 'koerper', 'Tragen', 'Carrying', 'volle Behälter bremsen weniger, ein Platz mehr für Funde in den Händen', 'full containers slow you less, one more place for finds in your hands', [1, 2, 3, 5, 8], [20, 5, 10, 15, 15]),
  k('grabtempo', 'graben', 'Grabtempo', 'Dig speed', 'kürzere Pause zwischen zwei Schlägen', 'shorter pause between two strikes', [1, 2, 3, 4, 5, 6], [8, 6, 5, 4, 3, 2]),
  k('erzgespuer', 'graben', 'Erzgespür', 'Ore sense', 'mehr Erz und Edelsteine je Schlag', 'more ore and gems per strike', [1, 2, 3, 4, 5], [6, 5, 4, 3, 2]),
  k('geologe', 'graben', 'Geologe', 'Geologist', 'Taste {k:geologist} zeigt Erz im Fels, so weit reicht der Blick', 'key {k:geologist} shows ore in the rock, this is how far you see', [2, 5, 10], [5, 9, 12], 'm'),
  k('fund', 'graben', 'Fundglück', 'Lucky finds', 'mehr Fundstücke und Wertsachen beim Graben', 'more finds and valuables while digging', [1, 2, 3, 4], [30, 20, 12, 8]),
  k('karre', 'handel', 'Schubkarre', 'Wheelbarrow', 'schneller mit der Schubkarre', 'faster with the wheelbarrow', [1, 2, 3, 5, 8], [3, 5, 7, 9, 11]),
  k('loren', 'handel', 'Loren schieben', 'Pushing carts', 'schneller beim Schieben von Loren', 'faster while pushing mine carts', [1, 3, 5, 8], [4, 8, 12, 16]),
  k('handel', 'handel', 'Verhandeln', 'Trading', 'höherer Verkaufserlös', 'higher sale price', [1, 3, 5, 7, 10], [3, 4, 6, 8, 10]),
  k('auftraege', 'handel', 'Aufträge', 'Orders', 'höherer Bonus für alle Aufträge', 'higher bonus for all orders', [2, 4, 6, 9], [5, 10, 15, 20]),
  k('technik', 'technik', 'Strom', 'Power', 'mehr Leistung aus allen Stromerzeugern', 'more output from all power sources', [1, 3, 5, 7, 10], [6, 2, 4, 6, 7]),
  k('sparen', 'technik', 'Kohle sparen', 'Saving coal', 'Kohle im Generator hält länger', 'coal lasts longer in the generator', [1, 2, 4, 6], [15, 5, 10, 20]),
  k('wartung', 'technik', 'Wartung', 'Maintenance', 'der Bohrkopf der Bohrmaschine nutzt sich langsamer ab', 'the boring machine’s head wears more slowly', [2, 4, 6, 9], [12, 4, 8, 16]),
  k('zaehigkeit', 'technik', 'Zähigkeit', 'Toughness', 'weniger Schaden durch Stürze, Wasser, Gas und Hitze', 'less damage from falls, water, gas and heat', [1, 2, 3, 5, 8], [12, 4, 8, 10, 16]),
  k('lunge', 'technik', 'Lunge', 'Lungs', 'die Luft in der Tiefe reicht länger', 'the air in the deep lasts longer', [2, 4, 7], [40, 10, 50]),
];
// what a skill is worth at a level: the sum of its steps (geologist: the last one)
export function skillSum(id, lvl) { const q = SKILLS.find((x) => x.id === id), n = Math.min(lvl || 0, q ? q.max : 0); if (!n) return 0; return q.unit === 'm' ? q.val[n - 1] : q.val.slice(0, n).reduce((a, b) => a + b, 0); }
export const skillText = (q, v, de = true) => `${q.unit === 'm' ? '' : '+'}${v}${q.unit ? ' ' + q.unit : de ? ' Punkte' : ' points'}`.replace(/^\+(?=.*)/, ['grabtempo', 'tragkraft', 'wartung', 'zaehigkeit'].includes(q.id) ? '−' : '+');

// ---- where the points come from: tasks (see p in catalog.js), depth and tonnes sold. 296 in one run, all skills together cost 341
export const DEPTH_MARKS = [[10, 1], [35, 1], [80, 2], [150, 2], [250, 3], [450, 3], [700, 4], [1000, 5], [2000, 6], [3000, 8]];   // [m, points]
export const TON_MARKS = [[1, 1], [3, 1], [10, 2], [30, 2], [100, 3], [300, 4], [1000, 5], [3000, 8], [10000, 10]];              // [t, points]
export const marksOf = (s) => ({ d: DEPTH_MARKS.filter((q) => (s.stats.maxDepth || 0) >= q[0] - 5 * (q[0] >= 1000)).length, t: TON_MARKS.filter((q) => (s.stats.soldKg || 0) >= q[0] * 1000).length });   // (1,000 m and more: 5 m of grace, as with the tasks)
export const marksWorth = (m) => DEPTH_MARKS.slice(0, m.d).reduce((a, q) => a + q[1], 0) + TON_MARKS.slice(0, m.t).reduce((a, q) => a + q[1], 0);
