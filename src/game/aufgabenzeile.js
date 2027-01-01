// 0.5.360 (Julian, variant B): the box on the left shows one short line and a bar per task; how it is done is explained in the tablet. Pure logic.
// q: a row from taskRow in main.js. have: [have, need, unit] or null for a task that is simply done or not
export function boxRow(q, have, de = true) {
  if (q.done) return { row: true, done: true, head: `✓ ${q.name}`, side: de ? 'abholen' : 'collect', part: 1 };
  if (!have) return { row: true, head: q.name, side: de ? 'offen' : 'open', part: 0 };
  const [h, need, unit] = have, v = Math.min(need, Math.max(0, h)), f = (x) => (unit === 'm' && need < 100 ? Math.floor(x * 10) / 10 : Math.floor(x)).toLocaleString(de ? 'de-DE' : 'en-US');
  return { row: true, head: q.name, side: `${f(v)} / ${f(need)}${unit ? ' ' + unit : ''}`, part: v / need };
}
