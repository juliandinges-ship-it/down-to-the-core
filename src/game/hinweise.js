// 0.5.252: what a machine needs right now, said directly at the machine. Pure logic (no Babylon, no i18n import): de = true → German.
import { DEMAND } from './power.js';
import { LOGI, OFEN, SMELT, BARS, BAGGER } from './logistics.js';
import { isSrad, sradSpec, sradStage } from './srad.js';
import { MATERIALS, GEAR } from '../data/catalog.js';

const num = (v, de, d = 0) => v.toLocaleString(de ? 'de-DE' : 'en-US', { maximumFractionDigits: d });
const matName = (m, de) => { const q = MATERIALS[m]; return q ? (de ? q.name.de : q.name.en) : m; };

// ---- power: why is there none? ----
export function powerWhy(game, p, kw, de) {
  const mode = isSrad(p.t) ? 'rim' : p.t === 'lok' ? 'tool' : 'cable', P = game.power, g = P.gridAt(p.ox ?? p.x, p.oy ?? p.y, p.oz ?? p.z, mode, true);
  if (!g) return isSrad(p.t) ? (de ? 'kein Strom – Strommast in max. 30 m nötig' : 'no power – a power pole within 30 m is needed') : de ? 'kein Strom – Bodenverteiler in max. 5 m nötig (unter Tage 30 m)' : 'no power – a ground junction within 5 m is needed (underground 30 m)';
  if (g.cap <= 0) { const gens = g.nodes.filter((n) => n.t === 'generator'); return gens.length && gens.every((n) => !(n.fuel > 0)) ? (de ? 'kein Strom – Generator ist leer' : 'no power – the generator is empty') : de ? 'kein Strom – Das Netz hat keinen Erzeuger, der läuft' : 'no power – nothing in this grid is producing'; }
  return de ? `zu wenig Strom – braucht ${kw} kW, das Netz schafft ${num(g.cap, de)} kW` : `not enough power – needs ${kw} kW, the grid delivers ${num(g.cap, de)} kW`;
}

// ---- the way out of a digging machine: how much does it carry? ----
export const digRate = (p) => (p.t === 'tbm' ? 63 : p.t === 'bagger' ? BAGGER.kgStep / BAGGER.step * BAGGER.speed : isSrad(p.t) ? sradSpec(p).rate || 0 : 0);
const rateOf = (q) => ({ zusammen: LOGI.junctionRate, teiler: LOGI.junctionRate, lager: LOGI.junctionRate, sieb: LOGI.sieveRate, becherwerk: LOGI.becherRate, brecher: LOGI.crushRate, kiespresse: LOGI.pressRate }[q.t] || (q.steil ? LOGI.steilRate : LOGI.beltRate));
// → { none: true } (nothing connected) or { rate (kg/s of the slowest part, Infinity when unknown), by }
export function outWay(logi, p) {
  const nodes = logi.nodes(), mul = logi.beltMul(), keys = p.two ? ['out', 'R'] : ['out']; let total = 0, by = null, any = false;
  for (const key of keys) {
    let t = logi.targetOf(p, nodes, key), rate = Infinity; if (!t) continue; any = true;
    const seen = new Set([p]);
    while (t && t.node && !seen.has(t.node) && t.node.t !== 'abwurf' && t.node.t !== 'lore' && seen.size < 300) { const q = t.node; seen.add(q); const r = rateOf(q) * (logi.mulOf ? logi.mulOf(q) : mul); if (r < rate) { rate = r; by = q; } if (q.t === 'teiler' || /^sortierer/.test(q.t)) break; t = logi.targetOf(q, nodes); }
    total += rate;
  }
  return any ? { rate: total, by } : { none: true };
}
// a running machine whose belts are too slow → text or ''
export function slowWay(logi, p, de) {
  const need = digRate(p); if (!p.on || !need) return '';
  const W = outWay(logi, p); if (W.none) return '';
  if (W.rate < need * 0.95 && W.by && logi.mulOf && logi.mulOf(W.by) < logi.beltMul() * 0.99) { const no = !(logi.mulOf(W.by) > 0); return de ? (no ? 'das Förderband hat keinen Strom und steht – Bodenverteiler ans Band stellen, Generator braucht Kohle' : `zu wenig Strom fürs Förderband: schafft nur ${num(W.rate, de)} von ${num(need, de)} kg/s`) : no ? 'the belt has no power and stands still – put a ground junction next to it, the generator needs coal' : `too little power for the belt: carries only ${num(W.rate, de)} of ${num(need, de)} kg/s`; }
  if (W.rate < need * 0.95) return de ? `Band zu langsam: schafft ${num(W.rate, de)} von ${num(need, de)} kg/s` : `belt too slow: carries ${num(W.rate, de)} of ${num(need, de)} kg/s`;
  return p.state === 'full' ? (de ? 'Förderweg staut sich' : 'the way out is jammed') : '';
}

// before a digging machine is placed: do your belts carry what it digs? → text or ''. need: kg/s, gear: the belt upgrades that are there
export function beltShort(game, t, de) {
  const need = digRate({ t, g: sradStage(t, game.s.gear) }) / (t === 'srad_b' && game.s.gear.includes('srx2') ? 2 : 1), now = LOGI.beltRate * [1, 2, 4, 8][game.beltLevel()]; if (!need || now >= need * 0.95) return '';
  const up = GEAR.find((g) => g.belt > game.beltLevel() && LOGI.beltRate * [1, 2, 4, 8][g.belt] >= need * 0.95), nm = up ? (de ? up.name.de : up.name.en).split(': ')[1] : '';
  return de ? `⚠ Gräbt ${num(need, de)} kg/s, deine Förderbänder schaffen ${num(now, de)} kg/s. Ohne Band-Upgrade${nm ? ` „${nm}“` : ''} (Computer im Laden) steht die Maschine oft still.` : `⚠ Digs ${num(need, de)} kg/s, your belts carry ${num(now, de)} kg/s. Without the belt upgrade${nm ? ` “${nm}”` : ''} (computer in the shop) it will often stand still.`;
}

// ---- sieve: nothing at the chute, the rock (most of the money) is thrown away (0.5.273) ----
export const sieveWaste = (p) => p.side === null && (p.sieved || 0) > 1;

// ---- pump, fan, furnace: one line → { txt, bad } or null ----
export function hintFor(game, logi, p, de) {
  const kw = DEMAND[p.t];
  if (p.t === 'pumpe' || p.t === 'luefter') {
    if (p.pw === false) return { txt: powerWhy(game, p, kw, de), bad: true };
    if (p.t === 'luefter') return { txt: de ? 'läuft, frische Luft im Umkreis von 40 m' : 'running, fresh air within 40 m', bad: false };
    const deep = (game.s.stats.maxDepth || 0) > (game.cond && game.cond('wasser') ? 100 : 250);
    return { txt: deep ? (de ? `läuft, pumpt 0,8 m pro Minute ab · Wasserstand ${num((game.s.haz || {}).water || 0, de, 1)} m` : `running, pumps 0.8 m a minute · water level ${num((game.s.haz || {}).water || 0, de, 1)} m`) : de ? 'läuft, gebraucht wird sie erst ab 250 m Tiefe' : 'running, only needed from 250 m depth', bad: false };
  }
  const M = OFEN[p.t]; if (!M) return null;
  const load = p.load || {}; let bars = 0; for (const m in load) if (BARS.has(m)) bars += load[m];
  const out = !!logi.targetOf(p, logi.nodes()), noOut = bars > 0.5 && !out ? (de ? ' · Barren: kein Band am Ausgang' : ' · bars: no belt at the output') : bars > 0.5 && logi.jammed(p) ? (de ? ' · Barren stauen sich' : ' · bars are jammed') : '';
  if (p.melt) {
    if (p.st === 'noPower' || p.st === 'lowPower') return { txt: powerWhy(game, p, kw, de) + noOut, bad: true };
    const left = Math.max(0, Math.ceil(p.melt.left)); return { txt: `${de ? 'schmilzt' : 'melting'} ${matName(p.melt.m, de)} · ${de ? 'noch' : ''} ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} min${de ? '' : ' left'}`.replace('  ', ' ') + noOut, bad: !!noOut };
  }
  let best = null; for (const m in load) if (SMELT[m] && (!best || load[m] > load[best])) best = m;
  return { txt: (best ? (de ? `wartet auf Erz: ${num(load[best], de)} / ${M.charge} kg ${matName(best, de)}${p.ruht > 5 ? `, sonst geht es in ${Math.max(1, Math.ceil(LOGI.ofenWait - p.ruht))} s los` : ''}` : `waiting for ore: ${num(load[best], de)} / ${M.charge} kg ${matName(best, de)}${p.ruht > 5 ? `, else it starts in ${Math.max(1, Math.ceil(LOGI.ofenWait - p.ruht))} s` : ''}`) : de ? `wartet auf Erz: braucht ${M.charge} kg von einer Sorte` : `waiting for ore: needs ${M.charge} kg of one kind`) + noOut, bad: !!noOut };
}

// ---- lift menu: is this level dangerous as things are? ----
export function soleWarn(game, sh, d, de) {
  const s = game.s, out = [], y = sh.top - d;
  if (d > 450 && !s.placed.some((p) => p.t === 'luefter' && p.pw && Math.hypot(p.x - sh.x, p.y - y, p.z - sh.z) < 38)) out.push(de ? 'Grubenlüfter nötig' : 'mine fan needed');
  if (15 + d * (((s.meta || {}).cond || []).includes('hitze') ? 0.0525 : 0.035) > (s.gear.includes('kuehl2') ? 999 : s.gear.includes('kuehl1') ? 75 : 45)) out.push(s.gear.includes('kuehl1') ? (de ? 'Hitzeschutzanzug nötig' : 'heat suit needed') : de ? 'Kühlweste nötig' : 'cooling vest needed');
  if ((s.haz || {}).water > 0.05 && (s.stats.minY ?? -1e9) + s.haz.water > y + 0.5) out.push(de ? 'steht unter Wasser' : 'flooded');
  return out.join(', ');
}
