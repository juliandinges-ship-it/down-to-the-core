// Direction plan of splitter and sorters: what leaves at which outlet. p.sel = { L: [...], R: [...] }, everything not named there goes straight on.
import { tn, getLang } from './i18n.js';
import { icon } from './icons.js';
import { MATERIALS, GEMS, PLACEABLES } from '../data/catalog.js';

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const ARROW = { L: '◀', G: '▲', R: '▶' };
export const MAT_GROUPS = [
  { id: 'kohle', name: { de: 'Kohle', en: 'Coal' } },
  { id: 'erz', name: { de: 'Erze und Metalle', en: 'Ores and metals' } }, { id: 'edel', name: { de: 'Edelsteine und Kristalle', en: 'Gems and crystals' } }, { id: 'barren', name: { de: 'Barren', en: 'Bars' } }, { id: 'boden', name: { de: 'Erde und Gestein', en: 'Soil and rock' } },
];
const CRYSTAL = new Set([...GEMS, 'quarz', 'magmakristall']);
export const groupOf = (m) => (m === 'kohle' ? 'kohle' : m.endsWith('barren') ? 'barren' : CRYSTAL.has(m) ? 'edel' : /erz$/.test(m) || ['platin', 'kernmetall'].includes(m) ? 'erz' : 'boden');
export const dirOf = (p, m) => (p.t === 'sortierer3' && p.sel.L.includes(m) ? 'L' : p.sel.R.includes(m) ? 'R' : 'G');
export function setDir(p, mats, dir) {
  for (const k of ['L', 'R']) p.sel[k] = p.sel[k].filter((x) => !mats.includes(x));
  if (dir !== 'G') p.sel[dir].push(...mats);
}

// fills the panel body; done = close, redraw = build it again
export function buildRichtung(b, game, p, redraw, done) {
  const de = getLang() === 'de', L = (a, c) => (de ? a : c), split = p.t === 'teiler', outs = p.t === 'sortierer3' ? ['L', 'G', 'R'] : ['G', 'R'];
  const NAME = { L: L('Links', 'Left'), G: L('Geradeaus', 'Straight'), R: L('Rechts', 'Right') };
  const mode = split ? p.mode || 0 : 3, found = game.s.stats.found || {};
  const mats = Object.keys(MATERIALS).filter((m) => MATERIALS[m].price > 0 && (found[m] || ['erde', 'lehm', 'kohle', 'schotter'].includes(m)));
  if (split) {
    const row = el('div', 'rpmodes');
    [L('50 / 50', '50 / 50'), L('Nur geradeaus', 'Straight only'), L('Nur rechts', 'Right only'), L('Nach Material', 'By material'), L('Überlauf', 'Overflow')].forEach((n, i) => {
      const x = el('button', 'buy' + (i === mode ? '' : ' ghost'), n); x.setAttribute('aria-pressed', i === mode); x.onclick = () => { p.mode = i; redraw(); }; row.appendChild(x);
    });
    b.appendChild(row);
  }
  // the plan: machine in the middle, each outlet says what comes out
  const says = { 0: { G: L('die Hälfte', 'one half'), R: L('die Hälfte', 'one half') }, 1: { G: L('alles', 'everything'), R: null }, 2: { G: null, R: L('alles', 'everything') }, 4: { G: L('alles, was passt', 'all that fits'), R: L('nur der Rest, wenn geradeaus voll ist', 'only the rest when straight is full') } };
  const plan = el('div', 'rpplan' + (outs.length === 3 ? ' three' : ''));
  for (const k of outs) {
    const mine = mats.filter((m) => dirOf(p, m) === k), side = k === 'L' ? 0 : 1, cut = k !== 'G' && p.sides && !p.sides[side];
    const txt = mode === 3 ? (mine.length ? '' : L('nichts', 'nothing')) : says[mode][k], off = mode === 3 ? !mine.length : !txt;
    const box = el('div', `rpout o${k}${off ? ' off' : ''}`, `<b>${ARROW[k]} ${NAME[k]}</b>`);
    if (mode === 3 && mine.length) box.appendChild(el('div', 'rpics', mine.slice(0, 8).map((m) => `<span title="${tn(MATERIALS[m].name)}">${icon(m)}</span>`).join('') + (mine.length > 8 ? `<em>+${mine.length - 8}</em>` : '')));
    else box.appendChild(el('small', '', txt || L('geschlossen', 'closed')));
    if (cut && !off) box.appendChild(el('small', 'rpbad', L('Kein Band angeschlossen', 'No belt connected')));
    plan.appendChild(box);
  }
  plan.appendChild(el('div', 'rpmid', `<img src="assets/teile/${p.t}.webp" alt="">`));
  plan.appendChild(el('div', 'rpin', `▲ ${L('Eingang', 'Inlet')}`));
  const wrap = el('div', 'rpwrap' + (mode === 3 ? '' : ' solo')); wrap.appendChild(plan); b.appendChild(wrap);
  if (mode === 3) {
    const list = el('div', 'rplist');
    const seg = (ms, label) => {
      const s = el('div', 'rpseg'), ds = new Set(ms.map((m) => dirOf(p, m)));
      for (const k of outs) { const on = ds.size === 1 && ds.has(k), x = el('button', on ? 'on' + (k === 'G' ? ' g' : '') : '', `${ARROW[k]}<span>${NAME[k]}</span>`); x.setAttribute('aria-pressed', on); x.setAttribute('aria-label', `${label}: ${NAME[k]}`); x.dataset.m = ms.length === 1 ? ms[0] : ''; x.dataset.d = k; x.onclick = () => { setDir(p, ms, k); redraw(); }; s.appendChild(x); }
      return s;
    };
    for (const g of MAT_GROUPS) {
      const ms = mats.filter((m) => groupOf(m) === g.id); if (!ms.length) continue;
      if (ms.length > 1) { const r = el('div', 'rprow rpg', `<b>${tn(g.name)}</b>`); r.appendChild(seg(ms, tn(g.name))); list.appendChild(r); }
      for (const m of ms) { const r = el('div', 'rprow', `<i>${icon(m)}</i><span>${tn(MATERIALS[m].name)}</span>`); r.appendChild(seg([m], tn(MATERIALS[m].name))); list.appendChild(r); }
    }
    wrap.appendChild(list);
  }
  const foot = el('div', 'rpfoot');
  if (mode === 3) { foot.appendChild(el('span', 'hint', L('Neu entdecktes Material läuft geradeaus.', 'Newly found material goes straight on.'))); const c = el('button', 'buy ghost', L('Alles geradeaus', 'All straight')); c.onclick = () => { p.sel = { L: [], R: [] }; redraw(); }; foot.appendChild(c); }
  const ok = el('button', 'buy', L('Fertig', 'Done')); ok.onclick = done; foot.appendChild(ok); b.appendChild(foot);
}
export const richtungTitle = (p) => tn(PLACEABLES.find((x) => x.id === p.t).name);
