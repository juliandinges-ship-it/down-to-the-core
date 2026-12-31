// The tablet (0.5.350, Julian): home screen with apps and widgets, the lift at the side shows how deep you are. The app "Bauen" replaces the old build menu on B.
import { t, tn, getLang } from './i18n.js';
import { potential } from '../game/potenzial.js';
import { itemPrice, rises, ownedCount, RISE, afterOk, MATERIALS, GEAR, PLACEABLES, BUILD_GROUPS, REGIONS, SKILLS, skillLabel, skillMax } from '../data/catalog.js';
import { tbmUnlocked } from '../game/game.js';

const G = {
  bauen: '<g transform="rotate(42 12 12)"><path d="M5 3h11l3 3v4H5z"/><rect x="10" y="10" width="4" height="13" rx="1.6" opacity=".72"/></g>',
  aufgaben: '<rect x="4" y="4" width="16" height="18" rx="2.6"/><rect x="8.5" y="1.8" width="7" height="4.6" rx="1.5" opacity=".7"/><path d="M8 13.5l3 3 5.5-6" fill="none" stroke="#0008" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  skills: '<path d="M12 1.8l3.1 6.5 7.1.9-5.2 5 1.3 7.1L12 17.8l-6.3 3.5L7 14.2l-5.200-5 7.1-.9z"/>',
  betrieb: '<rect x="3" y="13" width="4.6" height="8" rx="1.2" opacity=".65"/><rect x="9.7" y="8.5" width="4.6" height="12.5" rx="1.2" opacity=".82"/><rect x="16.4" y="3" width="4.6" height="18" rx="1.2"/>',
  karte: '<path d="M2 5h8v3H2zM14 5h8v3h-8z"/><path d="M2 10h8v5H2zM14 10h8v5h-8z" opacity=".75"/><path d="M2 17h8v4H2zM14 17h8v4h-8z" opacity=".5"/><rect x="10.8" y="3" width="2.4" height="13"/>',
  auftraege: '<path d="M2 6.5A2.5 2.5 0 014.5 4h15A2.500 2.500 0 0122 6.5L12 13z"/><path d="M2 9l10 6.5L22 9v8.5a2.5 2.5 0 01-2.5 2.500h-15A2.5 2.5 0 012 17.5z" opacity=".78"/>',
  strom: '<path d="M14 1L4 13.5h6.5L9 23l11-13.500h-7z"/>',
  handbuch: '<path d="M11.2 5.5C8.5 3.5 5 3.2 2 4v14.5c3-.8 6.5-.5 9.2 1.5z"/><path d="M12.8 5.5C15.5 3.5 19 3.2 22 4v14.5c-3-.8-6.500-.5-9.2 1.5z" opacity=".75"/>',
};
const sv = (k) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${G[k]}</svg>`;
export const APPS = [
  ['bauen', 'Bauen', 'Build', '#ffb03a', '#d9630a'], ['aufgaben', 'Aufgaben', 'Goals', '#ef6a4c', '#b32d1b'], ['skills', 'Skills', 'Skills', '#8dbb50', '#467a22'], ['betrieb', 'Betrieb', 'Business', '#2f9d8f', '#0f5b58'],
  ['karte', 'Karte', 'Map', '#a87850', '#5e3b22'], ['auftraege', 'Aufträge', 'Orders', '#a8608f', '#5f2d52'], ['strom', 'Strom', 'Power', '#e9c02d', '#a37306'], ['handbuch', 'Handbuch', 'Handbook', '#7b8791', '#3f4a54'],
];
// colours and picture of the seven groups
export const GROUP_LOOK = { foerderung: ['#e58a2f', '#8f4310', 'trichter'], verarbeitung: ['#c4553d', '#6f2318', 'ofen2'], ausbau: ['#9a7350', '#523520', 'elektrokran'], bahn: ['#5f7f56', '#2f4a2b', 'lok'], strom: ['#d0a21e', '#7c5404', 'windrad'], graben: ['#c9702a', '#6a3208', 'srad_a'], licht: ['#67758a', '#343f50', 'baustrahler'] };
export const partImg = (id, alt = '') => `<img src="assets/teile/${id}.webp" alt="${alt}" draggable="false">`;

// what the app "Bauen" shows for one part; short = one-line effects of the shop
export function partInfo(game, id, short = {}) {
  const s = game.s, de = getLang() === 'de', L = (a, b) => (de ? a : b), it = PLACEABLES.find((x) => x.id === id); if (!it || it.hidden) return null;
  const nf = (v) => v.toLocaleString(de ? 'de-DE' : 'en-US', { maximumFractionDigits: 2 }), nm = (q) => tn(q.name), req = `${L('Benötigt', 'Requires')}: `;
  const locked = it.requires && !s.gear.includes(it.requires) ? req + nm(GEAR.find((x) => x.id === it.requires))
    : id === 'tbm' && !tbmUnlocked(s) ? `${req}${L('Mine 150 m tief', 'mine 150 m deep')} (${L('jetzt', 'now')} ${nf(Math.floor(s.stats.maxDepth || 0))} m)`
    : !afterOk(it, s) ? req + nm(PLACEABLES.find((x) => x.id === it.after)) : '';
  const price = itemPrice(s, it), up = rises(id), needs = it.needs ? Object.keys(it.needs).map((m) => ({ m, need: it.needs[m], miss: game.needsMiss({ [m]: it.needs[m] })[m] || 0 })) : [], sh = short[id];
  const metal = needs.every((q) => q.miss <= 0), poor = s.money < price;
  return { id, name: nm(it), short: sh ? (de ? sh[0] : sh[1]) : '', desc: tn(it.desc), price, priceTxt: price > 0 ? `${nf(price)} €${it.unit === 'm' ? L(' je m', ' per m') : ''}` : L('kostenlos', 'free'), locked, needs, metal, poor, can: !locked && !poor && metal, built: up ? ownedCount(s, id) : 0,
    rise: up ? L(`Jedes weitere Stück kostet ${Math.round(RISE.mul * 100 - 100)} % mehr.`, `Every further one costs ${Math.round(RISE.mul * 100 - 100)} % more.`) : '' };
}

// the lift at the side: how far down the picture goes and which borders are marked. now, rec in metres -> { bottom, marks: [{ d, name }] }
export function shaftScale(now, rec) {
  const top = Math.max(now, rec, 0), R = REGIONS.slice(0, -1), next = R.find((r) => r.to > top + 0.05), bottom = (next ? next.to : Math.max(top, REGIONS[REGIONS.length - 1].to || top)) * 1.1, marks = [];
  for (let i = R.length - 1; i >= 0; i--) { if (R[i].to > bottom) continue; if (marks.some((m) => Math.abs(m.d - R[i].to) < bottom * 0.13)) continue; marks.push({ d: R[i].to, name: REGIONS[i + 1].name }); }
  return { bottom, marks };
}

export function openTablet(ui, game, api, page = 'home', partId = null) {
  const s = game.s, de = getLang() === 'de', L = (a, b) => (de ? a : b), nf = (v, d = 0) => (v || 0).toLocaleString(de ? 'de-DE' : 'en-US', { maximumFractionDigits: d }), eu = (v) => `${nf(v, v < 100 ? 2 : 0)} €`, m1 = (v) => `${nf(Math.floor(v * 10) / 10, 1)} m`;
  const mass = (v) => (v >= 10000 ? `${nf(v / 1000, 1)} t` : `${nf(v)} kg`);
  let pg = page, grp = null, sel = partId;
  const D = api.data();
  if (partId) { const g = BUILD_GROUPS.find((x) => x.items.includes(partId)); grp = g ? g.id : null; }
  const row = (n, w, p) => `<div class="z"><div class="rw"><span>${n}</span><span class="nw">${w}</span></div>${p === null || p === undefined ? '' : `<div class="br"><i style="width:${Math.round(Math.max(0, Math.min(1, p)) * 100)}%"></i></div>`}</div>`;
  const curve = () => {
    const q = ((s.hours && s.hours.list) || []).slice(-24).map((x) => x[0]); if (q.length < 2) return `<div class="mu">${L('Die Kurve beginnt nach zwei Spielstunden.', 'The curve starts after two hours of the game.')}</div>`;
    const mx = Math.max(1, ...q), pts = q.map((v, i) => `${(i / (q.length - 1) * 200).toFixed(1)},${(49 - v / mx * 45).toFixed(1)}`).join(' ');
    return `<svg class="kv" viewBox="0 0 200 52" preserveAspectRatio="none" role="img" aria-label="${L('Einnahmen der letzten Spielstunden', 'Income of the last hours')}"><polygon points="0,52 ${pts} 200,52" fill="var(--ac)" opacity=".28"/><polyline points="${pts}" fill="none" stroke="var(--ac)" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>`;
  };
  const potTxt = (p) => (p.id === 'heaps' ? L(`${mass(p.kg)} liegen lose auf Haufen`, `${mass(p.kg)} lie loose in heaps`) : p.id === 'conts' ? L(`${mass(p.kg)} in abgestellten Behältern`, `${mass(p.kg)} in containers left standing`) : p.id === 'carts' ? L(`${mass(p.kg)} in Loren`, `${mass(p.kg)} in mine carts`)
    : p.id === 'silos' ? L(`${mass(p.kg)} in Silos und geschlossenen Trichtern`, `${mass(p.kg)} in silos and closed hoppers`) : L(`Auftrag: noch ${mass(p.left)} ${tn(MATERIALS[p.mat].name)}`, `Order: ${mass(p.left)} ${tn(MATERIALS[p.mat].name)} to go`));
  const inc = game.incomeRate(), pot = potential(game), goals = api.goals();
  const ten = L('je Stunde, letzte 10 Minuten', 'per hour, last 10 minutes');
  const W = [
    ['betrieb', L('Produktivität', 'Productivity'), () => `<div><b class="g">${mass(inc.kgPerHour)}</b><span class="mu">${L('je Stunde', 'per hour')}</span></div><div>${row(L('Automatisch', 'Automatic'), mass(inc.kgAuto), inc.kgPerHour ? inc.kgAuto / inc.kgPerHour : 0)}${row(L('Von Hand', 'By hand'), mass(inc.kgPerHour - inc.kgAuto), inc.kgPerHour ? 1 - inc.kgAuto / inc.kgPerHour : 0)}</div>`],
    ['betrieb', L('Einnahmen', 'Income'), () => `<div><b class="g">${eu(inc.perHour)}</b><span class="mu">${L('je Stunde', 'per hour')}</span></div>${curve()}`],
    ['aufgaben', L('Nächste Aufgaben', 'Next goals'), () => `<div class="fz">${goals.slice(0, 3).map((q) => `<div class="z"><div class="${goals.length > 1 ? 'ln' : 'l4'}">${q.short}</div>${q.prog ? `<div class="br"><i style="width:${Math.round(q.prog.part * 100)}%"></i></div>` : ''}</div>`).join('') || `<span class="mu">${L('Alles geschafft', 'All done')}</span>`}</div>`],
    ['betrieb', L('Hier liegt noch Geld', 'Money still lying here'), () => { const p = pot[0], lies = pot.filter((q) => q.id !== 'order'), sum = lies.reduce((a, q) => a + q.eur, 0); return p ? `<div><b class="g">${eu(sum || p.eur)}</b><span class="mu">${sum ? L('noch nicht verkauft', 'not sold yet') : L('Bonus wartet', 'bonus waiting')}</span></div><div class="z">${potTxt(p)}</div>` : `<div><b class="g">0 €</b><span class="mu">${L('Nichts liegen geblieben', 'Nothing left lying')}</span></div>`; }],
  ];
  const badge = (id) => { const n = id === 'betrieb' ? D.issues.length : id === 'auftraege' && s.big && !s.big.job ? s.big.offers.length : 0; return n ? `<span class="zl">${n}</span>` : ''; };
  const shaft = () => {
    const now = Math.max(0, api.depth()), rec = Math.max(now, s.stats.maxDepth || 0), S = shaftScale(now, rec), Y = (d) => 12 + d / S.bottom * 82, near = (d) => Math.abs(d - now) < S.bottom * 0.1;
    return `<button class="lift" data-a="karte" aria-label="${L('Tiefe', 'Depth')} ${m1(now)}, ${L('Karte öffnen', 'open map')}"><span class="sh"><i style="height:calc(${Y(now)}% - 24px)"></i><b style="top:${Y(now)}%"></b></span>${S.marks.filter((m) => !near(m.d)).map((m) => `<span class="mk" style="top:${Y(m.d)}%"><b>${nf(m.d)} m</b>${tn(m.name)}</span>`).join('')}${rec - now > S.bottom * 0.1 && !S.marks.some((m) => Math.abs(m.d - rec) < S.bottom * 0.1) ? `<span class="mk rc" style="top:${Y(rec)}%"><b>${m1(rec)}</b>${L('Rekord', 'Record')}</span>` : ''}<span class="mk me" style="top:${Y(now)}%"><b>${m1(now)}</b>${L('Du', 'You')}</span></button>`;
  };
  const app = (a) => `<button class="ap" data-a="${a[0]}"><span class="ic" style="--a:${a[3]};--b:${a[4]}">${sv(a[0])}${badge(a[0])}</span>${de ? a[1] : a[2]}</button>`;
  const head = (tx, r = '', back = 'home') => `<div class="kopf"><button class="zr sback" data-a="${back}" aria-label="${L('Zurück', 'Back')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2>${tx}</h2>${r}</div>`;
  const SH = api.short || {}, info = (id) => partInfo(game, id, SH);
  const PG = {
    home: () => `<div class="hm"><div class="ws">${W.map((w) => `<button class="wi" data-a="${w[0]}"><span class="tt">${w[1]}</span>${w[2]()}</button>`).join('')}</div>${shaft()}<div class="mm">${APPS.slice(4).map(app).join('')}</div><div class="dock">${APPS.slice(0, 4).map(app).join('')}</div></div>`,
    bauen: () => {
      if (!grp) return head(L('Bauen', 'Build')) + `<div class="ord">${BUILD_GROUPS.map((g) => { const k = GROUP_LOOK[g.id], n = g.items.filter((id) => { const p = info(id); return p && !p.locked; }).length; return `<button data-k="${g.id}" style="--a:${k[0]};--b:${k[1]}"><h3>${t('grp_' + g.id)}</h3><span>${n === g.items.length ? L(`${n} Teile`, `${n} parts`) : L(`${n} von ${g.items.length} Teilen`, `${n} of ${g.items.length} parts`)}</span>${partImg(k[2])}</button>`; }).join('')}</div>`;
      const g = BUILD_GROUPS.find((x) => x.id === grp), P = g.items.map(info).filter(Boolean); if (!P.some((p) => p.id === sel)) sel = (P.find((p) => p.can) || P[0]).id;
      const p = P.find((q) => q.id === sel);
      const why = p.locked || (p.poor ? L(`Es fehlen ${eu(Math.ceil(p.price - s.money))}`, `${eu(Math.ceil(p.price - s.money))} short`) : !p.metal ? L('Barren fehlen', 'Bars missing') : '');
      return head(t('grp_' + g.id), '', 'bauen0') + `<div class="b1"><div class="gi">${P.map((q) => `<button class="te${q.locked ? ' lk' : ''}" data-w="${q.id}" aria-pressed="${q.id === sel}"><span class="im">${partImg(q.id)}</span><span class="tx">${q.name}<b class="${q.poor && !q.locked ? 'no' : ''}">${q.locked ? L('Gesperrt', 'Locked') : q.priceTxt}</b></span></button>`).join('')}</div>
        <div class="de"><div class="im">${partImg(p.id, p.name)}</div><div class="tx"><h3>${p.name}</h3><span class="mu">${p.short}</span><p class="ds">${p.desc}${p.rise ? `${/[.!?]$/.test(p.desc) ? '' : '.'} ${p.rise}` : ''}</p>${p.needs.map((q) => `<div class="nd ${q.miss > 0 ? 'no' : ''}">${tn(MATERIALS[q.m].name)}: ${nf(Math.floor(q.need - q.miss))} ${L('von', 'of')} ${nf(q.need)} kg</div>`).join('')}<div class="rw"><b class="pr${p.poor ? ' no' : ''}">${p.priceTxt}</b>${p.built ? `<span class="mu">${L('Aufgebaut', 'Built')}: ${nf(p.built)}</span>` : ''}</div>${why ? `<div class="wy">${why}</div>` : ''}<button class="bt o" data-b="${p.id}"${p.can ? '' : ' disabled'}>${L('Aufstellen', 'Put up')}</button>${!p.metal && ui.dev ? `<button class="bt" data-gift="${p.id}">DEV: Barren schenken</button>` : ''}</div></div></div>`;
    },
    aufgaben: () => head(L('Aufgaben', 'Goals')) + `<div class="g2">${goals.map((q) => `<div class="kt"><div class="rw"><b>${q.head}</b></div><p>${q.text}</p>${q.note ? `<p class="mu">${q.note}</p>` : ''}${q.prog ? `<div class="br"><i style="width:${Math.round(q.prog.part * 100)}%"></i></div><div class="mu rt">${q.prog.text}</div>` : ''}</div>`).join('') || `<div class="kt">${L('Alles geschafft.', 'All done.')}</div>`}</div><h3 class="zw">${L('Deine Wege', 'Your ways')}</h3><div class="kt">${ui.waysHtml(game)}</div>`,
    skills: () => head('Skills') + `<p class="hinw">${L('Neue Stufen lernst du zurzeit am Computer im Minenbedarf.', 'For now you learn new levels at the computer in the mining supply.')}</p><div class="g2">${SKILLS.map((k) => { const lv = s.skills[k.id] || 0, mx = skillMax(k); return `<div class="kt"><div class="rw"><b>${tn(k.name)}</b><span>${skillLabel(k, lv, de)}</span></div><p class="mu">${tn(k.desc)}</p><div class="br"><i style="width:${Math.round(lv / mx * 100)}%"></i></div></div>`; }).join('')}</div>`,
    betrieb: () => { const st = s.stats; return head(L('Betrieb', 'Business')) + `<div class="g2"><div class="kt"><h3>${L('Einnahmen', 'Income')}</h3><b class="g">${eu(inc.perHour)}</b><span class="mu">${ten}</span><div class="gr">${curve()}</div>${((s.hours && s.hours.list) || []).length > 1 ? `<div class="rw mu"><span>${L('letzte 24 Spielstunden', 'last 24 hours of the game')}</span><span>${L('jetzt', 'now')}</span></div>` : ''}${row(L('Automatisch verkauft', 'Sold automatically'), `${Math.round(inc.autoShare * 100)} %`, inc.autoShare)}</div>
      <div class="kt og"><h3>${L('Hier liegt noch Geld', 'Money still lying here')}</h3>${pot.map((p) => `<div class="po"><span>${potTxt(p)}</span><b>${p.id === 'order' ? '+' : ''}${eu(p.eur)}</b></div>`).join('') || `<p>${L('Nichts liegen geblieben. Alles ist verkauft.', 'Nothing left lying. Everything is sold.')}</p>`}</div>
      <div class="kt"><h3>${L('Störungen', 'Problems')}</h3>${D.issues.map((x) => `<div class="po"><span><b>${x.name}</b><br>${x.msg}</span><span class="mu nw">${nf(x.depth)} m</span></div>`).join('') || `<p>${L('Alles läuft.', 'Everything is running.')}</p>`}</div>
      <div class="kt"><h3>${L('Insgesamt', 'In total')}</h3>${[[L('Verdient', 'Earned'), eu(st.earned)], [L('Verkauft', 'Sold'), mass(st.soldKg)], [L('Tiefster Punkt', 'Deepest point'), m1(st.maxDepth || 0)], [L('Aufträge erfüllt', 'Orders done'), nf(st.orders)]].map((q) => `<div class="po"><span>${q[0]}</span><b class="nw">${q[1]}</b></div>`).join('')}</div></div>`; },
    auftraege: () => head(L('Aufträge', 'Orders')) + `<div class="kt" data-big></div><h3 class="zw">${L('Händler', 'Traders')}</h3><div class="kt">${ui.ordersHtml(game)}</div>`,
    strom: () => head(L('Strom', 'Power')) + `<div class="kt">${ui.gridsHtml(D.grids)}</div>`,
  };
  const go = (a) => {
    if (a === 'karte' || a === 'handbuch') { removeEventListener('keydown', key, true); (a === 'karte' ? api.map : api.book)(); return; }   // (their own windows; closing them leads back here)
    if (a === 'bauen0') { pg = 'bauen'; grp = null; } else { pg = a; if (a === 'bauen') grp = null; }
    draw(true);
  };
  let box = null;
  const draw = (top) => {
    const was = box && box.querySelector('.pg'), y = was ? was.scrollTop : 0, f = document.activeElement, fk = f && box && box.contains(f) ? [...f.attributes].find((q) => q.name.startsWith('data-')) : null;
    const hh = Math.floor(s.minute / 60), mm = Math.floor(s.minute % 60);
    box.className = 'body tb ' + (pg === 'home' ? 'home' : 'app');
    box.innerHTML = `<div class="scr"><div class="sb"><b>${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}</b><span>${t('day')} ${s.day}</span><span class="sp"></span><b>${eu(s.money)}</b><button data-x="1"><kbd>${api.key}</kbd>${L('Schließen', 'Close')}</button></div><div class="pg">${PG[pg]()}</div><button class="hb" data-a="home" aria-label="${L('Zum Homescreen', 'To the home screen')}"><i></i></button></div>`;
    const big = box.querySelector('[data-big]'); if (big) big.replaceWith(ui.bigBox(game));
    const p = box.querySelector('.pg'); p.scrollTop = top ? 0 : y;
    if (fk) { const e = [...box.querySelectorAll(`[${fk.name}]`)].find((q) => q.getAttribute(fk.name) === fk.value); if (e) e.focus({ preventScroll: true }); }
    ui.tabletPage = pg;
  };
  const click = (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled || !box.contains(b)) return; const d = b.dataset;
    if (d.x) ui.close(); else if (d.a) go(d.a); else if (d.k) { grp = d.k; sel = null; draw(true); } else if (d.w) { sel = d.w; draw(); } else if (d.b) api.pick(d.b); else if (d.gift) api.act({ type: 'buyItem', id: d.gift, gift: true });
  };
  const key = (e) => {
    if (!ui.panel || ui.panel.kind !== 'tablet' || e.__pad) return; const m = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.code];
    if (m) { e.preventDefault(); ui.padNav(m); } else if (e.code === 'Backspace' && pg !== 'home') { e.preventDefault(); const b = box.querySelector('.sback'); if (b) b.click(); }
  };
  addEventListener('keydown', key, true);
  ui.openPanel('tablet', 'Tablet', '', (b) => { if (b !== box) { box = b; b.addEventListener('click', click); } draw(); }, () => { removeEventListener('keydown', key, true); api.onClose(); });
}
