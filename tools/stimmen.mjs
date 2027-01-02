// Lists the recordings of the calls (Hanne and you) for the game: node tools/stimmen.mjs   (writes assets/sound/anruf/stimmen.json, names what is missing or unknown)
// node tools/stimmen.mjs --text  prints every line to record with its file name
import { readdirSync, writeFileSync } from 'node:fs';
import { CALLS } from '../src/data/anrufe.js';
const D = new URL('../assets/sound/anruf/', import.meta.url), out = {}, nodes = CALLS.flatMap((c) => Object.keys(c.nodes).map((n) => [`${c.id}_${n}`, c.nodes[n]]));
const LINES = { '': nodes, 'spieler/': nodes.flatMap(([f, n]) => (n.ans || []).map((a, i) => [`${f}_${i + 1}`, a.say || a])) }; // folder → [file, { de, en }]
for (const who in LINES) for (const l of ['de', 'en']) {
  const want = LINES[who], dir = who + l;
  if (process.argv.includes('--text')) { console.log(`\n== ${dir} ==`); for (const [f, n] of want) console.log(`${f}.mp3\n${n[l]}\n`); continue; }
  const F = readdirSync(new URL(dir + '/', D)).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)).sort(), ok = new Set(want.map((w) => w[0]));
  out[dir] = F.filter((f) => ok.has(f)); const odd = F.filter((f) => !ok.has(f)); console.log(`${dir}: ${out[dir].length} von ${want.length} Aufnahmen${odd.length ? ', unbekannt: ' + odd.join(', ') : ''}`);
}
if (Object.keys(out).length) writeFileSync(new URL('stimmen.json', D), JSON.stringify(out) + '\n');
