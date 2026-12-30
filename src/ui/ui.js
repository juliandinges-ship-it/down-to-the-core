// DOM user interface: HUD, panels (shop, buyer), menus, toasts.
import { slotView, countTool } from '../game/inventar.js';
import { SOHLEN, SCHACHT, stopsOf, cageY } from '../game/schacht.js';
import { t, tn, setLang, getLang } from './i18n.js';
import { icon } from './icons.js';
import { WERT, FINDS, RARITY } from '../data/fundstuecke.js';
import { ACHIEVEMENTS, ACH_SORTED, CATS, TIERS } from '../data/achievements.js';
import { VERSION } from '../version.js';
import { wareFacts } from './steckbrief.js';
import { matList, nightLine } from '../game/tafel.js';
import { resaleTool, resaleCont, itemPrice, rises, ownedCount, RISE, boreDepth, nextHead, COAL_SACK, afterOk, TOOLS, CONTAINERS, SKILLS, MATERIALS, GEAR, PLACEABLES, BUILD_GROUPS, START, WAYS, isUpgradeGear, skillPrice, skillMax, skillLabel, skillDesc, TOOL_UP, toolUpPrice, PERKS, PRESTIGE_DEPTH, REGIONS, CORE_DEPTH, coreProgress } from '../data/catalog.js';
import { sradSpec, sradRate, SR, planOf, pitDepth } from '../game/srad.js';
import { prestigeDraft, buyPerk, tbmUnlocked } from '../game/game.js';
import { catOf, BORDERS, hms, diffText } from '../game/zeit.js';
import { CLIENTS } from '../game/gross.js';
import { MECH } from '../game/mechaniker.js';
import { WORLDS, worldPlus } from '../data/welten.js';
import { STAGES, BAR_FROM, nextStage, barsLeft, stageNeeds, borderAt, headLeft, canFix, fixLeft, fixBars, fixRisk, WEAR, NICKEL, nickelIn, nickelLeft, nickelTo } from '../game/ausbau.js';
import { BINDING_ORDER, PAD_ORDER, PAD_BUTTONS } from '../core/input.js';
import { UI_SIZES, applyZoom } from './anzeige.js';

const $ = (sel, el = document) => el.querySelector(sel);
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
// one-line effects for the shop cards (the full text shows on the selected card)
export const SHOP_SHORT = {
  taschenlampe: ['Licht für Nacht und Stollen', 'Light for night and tunnels'], grund1: ['Fläche 40 × 40 m (bisher 32 × 32)', 'Area 40 × 40 m (was 32 × 32)'], grund2: ['Fläche 44 × 44 m', 'Area 44 × 44 m'], grund3: ['Fläche 48 × 48 m (größte Stufe)', 'Area 48 × 48 m (largest)'],
  kuehl1: ['Hitzeschutz bis 75 °C (ca. 1.700 m)', 'Heat protection to 75 °C (about 1,700 m)'], kuehl2: ['Hitzeschutz bis zum Erdkern', 'Heat protection down to the core'],
  band2: ['Bänder & Siebe 30 kg/s (×2)', 'Belts & sieves 30 kg/s (×2)'], band3: ['Bänder & Siebe 60 kg/s (×4)', 'Belts & sieves 60 kg/s (×4)'], band4: ['Bänder & Siebe 120 kg/s (×8)', 'Belts & sieves 120 kg/s (×8)'],
  srx1: ['SR 100: 50 m Tiefe/h · 120 kg/s · halber Ertrag', 'SR 100: 50 m depth/h · 120 kg/s · half yield'], srx2: ['100 m/h · 240 kg/s · 2 Ausgänge · halber Ertrag', '100 m/h · 240 kg/s · 2 outlets · half yield'],
  tbm2: ['Bohrmaschine bis 1.000 m', 'boring machine to 1,000 m'], tbm3: ['Bohrmaschine bis 2.000 m', 'boring machine to 2,000 m'], tbm4: ['Bohrmaschine bis zum Erdkern', 'boring machine to the core'],
  winde2: ['Aufzug 3 m/s · 800 kg · 400 m', 'Lift 3 m/s · 800 kg · 400 m'], winde3: ['Aufzug 6 m/s · 2.000 kg · 1.200 m', 'Lift 6 m/s · 2,000 kg · 1,200 m'], winde4: ['Aufzug 12 m/s · 5.000 kg · bis zum Kern', 'Lift 12 m/s · 5,000 kg · to the core'], winde_e: ['Strom: +50 % Tempo & Ladung, 2 s Pause', 'Power: +50 % speed & load, 2 s pause'], korb2: ['+1 Korb · Dauerbetrieb', '+1 cage · continuous'],
  leiter: ['3 m zum Klettern', '3 m to climb'], baustrahler: ['leuchtet Gruben aus', 'lights up pits'], grubenlampe: ['Licht im Stollen, ca. 7 m', 'tunnel light, about 7 m'],
  trichter: ['Sammelpunkt · 400 kg', 'collection point · 400 kg'], gleis: ['für Loren und Lok', 'for carts and loco'], lore: ['fasst 500 kg', 'holds 500 kg'], lore_gross: ['fasst 2000 kg · nur mit Lok', 'holds 2000 kg · loco only'], lok: ['zieht Loren automatisch · ⚡ 8 kW', 'pulls carts automatically · ⚡ 8 kW'],
  band: ['15 kg/s · braucht Strom', '15 kg/s · needs power'], steilband: ['12 kg/s · 30–80° steil · braucht Strom', '12 kg/s · 30–80° steep · needs power'],
  raeumer: ['räumt Haufen auf · 25 kg/s · ⚡ 6 kW', 'clears heaps · 25 kg/s · ⚡ 6 kW'],
  sieb: ['trennt Wertvolles vom Gestein', 'separates valuables from rock'], brecher: ['holt Resterz aus Gestein · ⚡ 10 kW', 'gets ore out of rock · ⚡ 10 kW'], lager: ['Puffer 5.000 kg · 60 kg/s', 'buffer 5,000 kg · 60 kg/s'], ofen1: ['je 100 kg Erz → Barren · ⚡ 4 kW', '100 kg of ore at a time → bars · ⚡ 4 kW'], ofen2: ['250 kg Erz → 200 kg Barren · ⚡ 10 kW', '250 kg ore → 200 kg bars · ⚡ 10 kW'], ofen3: ['600 kg Erz → 480 kg Barren · ⚡ 25 kW', '600 kg ore → 480 kg bars · ⚡ 25 kW'], zusammen: ['mehrere Bänder zu einem · 60 kg/s', 'merges belts into one · 60 kg/s'], teiler: ['ein Band zu zwei · 50/50, Filter, Überlauf', 'one belt into two · 50/50, filter, overflow'], sortierer2: ['2 Ausgänge · ⚡ 3 kW', '2 outputs · ⚡ 3 kW'], sortierer3: ['3 Ausgänge · ⚡ 4 kW', '3 outputs · ⚡ 4 kW'],
  pumpe: ['pumpt Wasser ab (ab ~250 m) · ⚡ 6 kW', 'pumps water out (from ~250 m) · ⚡ 6 kW'], luefter: ['frische Luft 40 m (ab ~450 m) · ⚡ 4 kW', 'fresh air 40 m (from ~450 m) · ⚡ 4 kW'], bagger: ['gräbt Stollen · Band optional', 'digs tunnels · optional belt'], srad_a: ['45 kg/s · Feld 14 × 18 m · ⚡ 35 kW', '45 kg/s · field 14 × 18 m · ⚡ 35 kW'], srad_b: ['100 kg/s · Feld 20 × 26 m · ⚡ 60 kW', '100 kg/s · field 20 × 26 m · ⚡ 60 kW'], tbm: ['bohrt bis 450 m · 63 kg/s · ⚡ 40 kW', 'bores to 450 m · 63 kg/s · ⚡ 40 kW'],
  generator: ['⚡ 15 kW aus Kohle', '⚡ 15 kW from coal'], windrad: ['⚡ bis 20 kW, je nach Wind', '⚡ up to 20 kW, depending on wind'], solar: ['⚡ bis 8 kW, nur am Tag', '⚡ up to 8 kW, by day only'], akku: ['1 kWh · gibt bis 25 kW ab', '1 kWh · delivers up to 25 kW'], bleispeicher: ['10 kWh · gibt bis 60 kW ab', '10 kWh · delivers up to 60 kW'], geothermie: ['⚡ 300 kW, ab 1.000 m', '⚡ 300 kW, from 1,000 m'], verteiler: ['Bodenkabel bis 5 m', 'ground cables up to 5 m'], strommast: ['Freileitung bis 30 m', 'overhead line up to 30 m'],
  eimerzug: ['200-kg-Eimer · Seil bis 40 m', '200 kg bucket · rope to 40 m'], elektrokran: ['400-kg-Eimer · Motor · ⚡ 4 kW', '400 kg bucket · motor · ⚡ 4 kW'], becherwerk: ['22 kg/s senkrecht · ⚡ 6 kW', '22 kg/s vertical · ⚡ 6 kW'], aufzug: ['Seilwinde · Schacht hoch und runter', 'winch · up and down the shaft'],
};
// Info für die Karte, wenn man im Laden eine Ware ansieht (0.5.191, erweitert 0.5.192: Fähigkeiten, Ausrüstung, Werkbank)
// -> { name, label, price, eff, owned, ownedTxt, stock, need, blocked, shop (Öffnungszeiten), cmd (Kauf-Befehl) }
export function wareInfo(game, w) {
  const s = game.s, de = getLang() === 'de', L = (a, b) => (de ? a : b);
  const nf = (v, d = 1) => v.toLocaleString(de ? 'de-DE' : 'en-US', { maximumFractionDigits: d });
  if (w.kind === 'tool') {
    const it = TOOLS.find((x) => x.id === w.id), have = countTool(s, it.id); // everything as often as you like (0.5.312)
    return { name: tn(it.name), price: it.price, owned: false, have, eff: `${it.power ? '⚡ ' + (it.kw || 5) + ' kW · ' : ''}${nf(it.kg)} kg ${L('pro Schlag', 'per strike')} · ${L('Härte', 'hardness')} ${it.hard} · ${L('Reichweite', 'reach')} ${nf(it.reach)} m`, shop: true, cmd: { type: 'buyTool', id: it.id } };
  }
  if (w.kind === 'container') {
    const it = CONTAINERS.find((x) => x.id === w.id), have = (s.conts || []).filter((c) => c.id === it.id).length;
    return { name: tn(it.name), price: it.price, owned: false, have, eff: `${L('fasst', 'holds')} ${nf(it.cap, 0)} kg`, shop: true, cmd: { type: 'buyContainer', id: it.id } };
  }
  if (w.kind === 'toolup') {
    const it = TOOLS.find((x) => x.id === s.tool), solo = s.tools.length <= 1;
    if (!it || (it.id === 'haende' && !solo)) return { name: L('Werkbank', 'Workbench'), price: 0, eff: L('Verbessert das Werkzeug in deiner Hand: +10 % Abbaumenge, −5 % Pause, 3 Stufen', 'Improves the tool in your hand: +10 % yield, −5 % pause, 3 levels'), blocked: L('Nimm zuerst ein Werkzeug in die Hand', 'Equip a tool first'), shop: true };
    const lv = (s.toolUp && s.toolUp[it.id]) || 0, mx = lv >= TOOL_UP.max;
    return { name: `${tn(it.name)}: ${L('Verbesserung', 'Upgrade')} ${lv} / ${TOOL_UP.max}`, label: `${tn(it.name)} ${L('verbessert', 'upgraded')}`, price: mx ? 0 : toolUpPrice(it, lv), owned: mx, ownedTxt: `✓ ${t('max')}`, eff: L(`+${Math.round(TOOL_UP.kgPer * 100)} % Abbaumenge · −${Math.round(TOOL_UP.speedPer * 100)} % Pause`, `+${Math.round(TOOL_UP.kgPer * 100)} % yield · −${Math.round(TOOL_UP.speedPer * 100)} % pause`), shop: true, cmd: { type: 'buyToolUp', id: it.id } };
  }
  // a sack of coal (0.5.320)
  return { name: tn(CONTAINERS.find((x) => x.id === COAL_SACK.id).name), price: game.coalPrice(), owned: false, eff: L(`${COAL_SACK.kg} kg für den Generator. Tragen oder in die Schubkarre laden`, `${COAL_SACK.kg} kg for the generator. Carry it or load it into the wheelbarrow`), shop: true, cmd: { type: 'buyCoal' } };
}
export const eur = (v) => (Math.round(v * 100) / 100).toLocaleString(getLang() === 'de' ? 'de-DE' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
export const kg = (v) => (Math.round(v * 100) / 100).toLocaleString(getLang() === 'de' ? 'de-DE' : 'en-US', { minimumFractionDigits: 1, maximumFractionDigits: 2 }) + ' kg';

const fmtKgUi = (v) => (v >= 1000 ? (v / 1000).toLocaleString(getLang() === 'de' ? 'de-DE' : 'en-US', { maximumFractionDigits: 2 }) + ' t' : Math.round(v).toLocaleString(getLang() === 'de' ? 'de-DE' : 'en-US') + ' kg');
export class UI {
  constructor(root, settings) {
    this.root = root; this.settings = settings; this.panel = null; this.onClose = null;
    root.innerHTML = `
      <div id="hud" class="hidden">
        <div class="hud-tl"><div class="mine-name"></div><div class="money"></div></div>
        <div class="hud-tr"><div class="clock"></div><div class="depth"></div><div class="coreprog hidden"><div class="cp-txt"></div><div class="cp-bar"><i></i></div></div></div>
        <div id="tutorial" class="hidden"></div>
        <div class="crosshair"><span></span></div>
        <div id="target"></div>
        <div id="warecard" class="hidden"></div>
        <div id="infocard" class="hidden"></div>
        <div class="hud-low">
          <div id="prompt" class="hidden"></div>
          <div class="hud-mid">
            <div id="buildbar" class="hidden"></div>
            <div class="hud-bottom">
              <div class="toolcard"><div class="bag5"></div><div class="tline"><span class="tname"></span><span class="tsub"></span></div></div>
              <div class="bars">
                <div class="bar carry"><label></label><div><i></i></div></div>
                <div class="bar stamina"><label></label><div><i></i></div></div>
                <div class="bar health"><label></label><div><i></i></div></div>
              </div>
            </div>
          </div>
          <div id="fps" class="hidden"></div>
        </div>
      </div>
      <div id="stopline" hidden></div>
      <div id="toasts"></div>
      <div id="tipcard" class="hidden"></div>
      <div id="overlay" class="hidden"></div>`;
    this.hud = $('#hud', root); this.overlay = $('#overlay', root);
    // region borders as little ticks on the core progress bar
    const cb = $('.cp-bar', this.hud); if (cb) for (const r of REGIONS.slice(0, -1)) { const k = document.createElement('b'); k.style.left = (r.to / CORE_DEPTH * 100) + '%'; cb.appendChild(k); }
  }

  showHUD(v) { this.hud.classList.toggle('hidden', !v); }

  updateHUD(d) {
    $('.mine-name', this.hud).textContent = d.name;
    $('.money', this.hud).textContent = eur(d.money);
    const hh = Math.floor(d.minute / 60), mm = Math.floor(d.minute % 60);
    $('.clock', this.hud).innerHTML = `<b>${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}</b> · ${t('day')} ${d.day}`;
    $('.depth', this.hud).textContent = `${t('depth')} ${d.depth.toFixed(1).replace('.', getLang() === 'de' ? ',' : '.')} m${d.region ? ' · ' + d.region : ''}`;
    this.coreProgress(d.maxDepth);
    $('.tname', this.hud).textContent = tn(d.tool.name); this.slotBar(d.slots || []);
    $('.tsub', this.hud).textContent = `${tn(d.container.name)} · ${d.tool.kg.toLocaleString(getLang() === 'de' ? 'de-DE' : 'en-US')} ${t('perDig')}`;
    const bar = (cls, label, v, max, txt) => { const b = $('.bar.' + cls, this.hud); $('label', b).textContent = `${label} ${txt}`; $('i', b).style.width = Math.max(0, Math.min(100, v / max * 100)) + '%'; };
    bar('carry', t('carry'), d.carried, d.capacity, `${kg(d.carried)} / ${kg(d.capacity)}`);
    bar('stamina', t('stamina'), d.stamina, d.maxStamina, '');
    $('.bar.stamina', this.hud).classList.toggle('low', d.stamina < 9);
    bar('health', t('health'), d.health, 100, '');
    $('.bar.carry', this.hud).classList.toggle('full', d.carried >= d.capacity - 0.001);
  }

  // the five places at the bottom (0.5.277): number, picture, what is in your hands is framed, buckets show how full they are
  slotHtml(v, i) { return `<b>${i + 1}</b>${v ? icon(v.id) : ''}${v && v.bucket ? `<i><u style="width:${Math.round(Math.min(1, v.kg / v.cap) * 100)}%"></u></i>` : ''}`; }
  slotBar(L) {
    const key = L.map((v) => (v ? v.id + (v.on ? '!' : '') + (v.bucket ? Math.round(v.kg / v.cap * 20) : '') : '-')).join(); if (key === this._slots) return; this._slots = key;
    $('.bag5', this.hud).innerHTML = L.map((v, i) => `<div class="slot${v ? (v.on ? ' on' : '') : ' empty'}">${this.slotHtml(v, i)}</div>`).join('');
  }
  // inventory (0.5.277): swap places, put things down, the tool chest at the shop. api = { chest(): near it?, do(cmd), drop(slot) }
  openBag(game, api, onClose) {
    const de = getLang() === 'de', L = (a, b) => (de ? a : b), s = game.s, nm = (v) => tn((v.bucket ? CONTAINERS : TOOLS).find((x) => x.id === v.id).name); let sel = -1;
    const pick = (i) => { if (sel >= 0 && sel !== i) { const a = sel; sel = -1; api.do({ type: 'swapSlots', a, b: i }); } else { sel = sel === i ? -1 : s.slots[i] ? i : -1; this.refresh(); } };
    const keyH = (e) => { if (!this.panel || this.panel.kind !== 'bag') return; const d = /^(?:Digit|Numpad)([1-5])$/.exec(e.code); if (d) { e.preventDefault(); pick(+d[1] - 1); } };
    addEventListener('keydown', keyH, true);
    this.openPanel('bag', L('Inventar', 'Inventory'), L('Klick auf einen Platz und dann auf einen zweiten: Die beiden tauschen. Das geht auch mit den Tasten 1–5.', 'Click a place, then a second one: the two swap. Keys 1–5 work too.'), (b) => {
      const V = s.slots.map((_, i) => slotView(s, i)); if (sel >= 0 && !V[sel]) sel = -1;
      const row = h('div', 'bagrow');
      V.forEach((v, i) => {
        const el = h('button', 'slot big' + (v ? (v.on ? ' on' : '') : ' empty') + (i === sel ? ' sel' : ''), `${this.slotHtml(v, i)}<span>${v ? nm(v) : L('frei', 'free')}${v && v.bucket ? `<br>${kg(v.kg)} / ${kg(v.cap)}` : ''}</span>`);
        el.onclick = () => pick(i); row.appendChild(el);
      });
      b.appendChild(row);
      const near = api.chest(), v = V[sel], acts = h('div', 'bagacts');
      if (v) {
        const add = (txt, fn, cls = '') => { const x = h('button', 'buy' + cls, txt); x.onclick = fn; acts.appendChild(x); };
        if (!v.on) add(L('In die Hand nehmen', 'Take in hand'), () => api.do({ type: 'slot', i: sel, keep: true }));
        add(L('Ablegen', 'Put down'), () => { const q = s.slots[sel]; sel = -1; api.drop(q); }, ' ghost');
        if (near && !v.bucket) add(L('In die Werkzeugkiste', 'Into the tool chest'), () => { sel = -1; api.do({ type: 'storeTool', id: v.id }); }, ' ghost');
      } else acts.appendChild(h('div', 'hint', tn({ de: 'Abgelegtes bleibt in der Welt liegen, {k:container} hebt es wieder auf.', en: 'What you put down stays in the world, {k:container} picks it up again.' })));
      b.appendChild(acts);
      const chip = (id, txt, act, lying = false) => { const c = h('div', 'schip', `<span class="ico">${icon(id)}</span>${tn(TOOLS.find((x) => x.id === id).name)}${txt ? ` <span class="lvl">${txt}</span>` : ''}`); if (near) { const x = h('button', 'buy sm', act); x.onclick = () => { const i = sel >= 0 && !V[sel].bucket ? sel : undefined; sel = -1; api.do({ type: 'packTool', id, i, lying }); }; c.appendChild(x); } return c; };
      b.appendChild(h('div', 'shopsec', `<span>${L('Werkzeugkiste im Minenbedarf', 'Tool chest at the mining supply')}</span><i></i>`));
      const ow = h('div', 'shopowned');
      for (const id of s.chest) ow.appendChild(chip(id, '', L('Einpacken', 'Pack')));
      for (const l of s.lying) ow.appendChild(chip(l.id, L('liegt draußen', 'lying outside'), L('Zurückholen', 'Bring back'), true));
      if (!s.chest.length && !s.lying.length) ow.appendChild(h('div', 'shopnone', L('Die Kiste ist leer.', 'The chest is empty.')));
      b.appendChild(ow);
      b.appendChild(h('div', 'hint', near ? L('Sind alle Plätze voll, tauschst du mit dem ausgewählten Platz, sonst mit einem Werkzeug derselben Art.', 'If all places are taken, it swaps with the selected place, otherwise with a tool of the same kind.') : L('Einpacken und zurückholen kannst du am Minenbedarf, solange er offen ist (6 bis 24 Uhr).', 'You can pack and bring back tools at the mining supply while it is open (6 to 24 o’clock).')));
    }, () => { removeEventListener('keydown', keyH, true); onClose && onClose(); });
  }

  // progress bar towards the earth's core (shows after the first metres of depth; best depth reached counts)
  coreProgress(maxDepth) {
    const box = $('.coreprog', this.hud); if (!box) return;
    const show = (maxDepth || 0) >= 3; box.classList.toggle('hidden', !show); if (!show) return;
    const P = coreProgress(maxDepth), de = getLang() === 'de', f = (v) => Math.round(v).toLocaleString(de ? 'de-DE' : 'en-US');
    const key = Math.round(P.pct * 20) + (de ? 'd' : 'e') + (P.next ? P.next.name.de : '') + Math.round(P.depth);
    if (this._cp === key) return; this._cp = key;
    const pct = P.pct < 10 ? P.pct.toFixed(1).replace('.', de ? ',' : '.') : String(Math.round(P.pct));
    $('.cp-txt', box).textContent = P.reached ? (de ? 'Erdkern erreicht!' : 'Core reached!') : `${de ? 'Erdkern' : 'Core'} ${pct} % · ${f(P.depth)} / ${f(CORE_DEPTH)} m` + (P.next && P.index < REGIONS.length - 1 ? ` · ${de ? 'nächste Schicht in' : 'next layer in'} ${f(P.next.left)} m` : '');
    $('.cp-bar i', box).style.width = P.pct + '%';
  }
  // build mode crosshair (0.5.129): a square frame with corners instead of the dot; 'ok' green, 'bad' red, 'idle' grey, 'dock' cyan
  crossBuild(mode) {
    const c = $('.crosshair', this.hud); if (!c || c.dataset.bm === String(mode)) return; c.dataset.bm = String(mode);
    c.classList.toggle('build', !!mode); for (const k of ['ok', 'bad', 'idle', 'dock']) c.classList.toggle('bm-' + k, mode === k);
  }
  // Karte zur angesehenen Ware (null = ausblenden)
  wareCard(c) {
    const e = $('#warecard', this.hud); if (!e) return;
    if (!c) { if (this._wc) { e.classList.add('hidden'); this._wc = null; } return; }
    const key = JSON.stringify(c); if (key === this._wc) return; this._wc = key;
    e.className = c.cls || ''; e.innerHTML = `<div class="wn">${c.name}</div><div class="we">${c.eff}</div><div class="wp">${c.status}</div>`;
  }
  target(text, ok) { const e = $('#target', this.hud); e.textContent = text || ''; e.className = ok === false ? 'bad' : ''; $('.crosshair', this.hud).classList.toggle('active', ok === true); }
  // prompt(text) or prompt([[key, text], ...])
  prompt(p) {
    const e = $('#prompt', this.hud), items = !p ? [] : Array.isArray(p) ? p.filter(Boolean) : [['E', p]];
    const html = items.map(([k, x]) => `<div><kbd>${k}</kbd><span>${x}</span></div>`).join(''); if (html === this._prHtml) return; this._prHtml = html;
    e.classList.toggle('hidden', !items.length); if (items.length) e.innerHTML = html;
  }
  // card on the right: what the thing in front of you is doing (0.5.277), see anzeige.js
  infoCard(cards) {
    const e = $('#infocard', this.hud), html = (cards || []).map((c) => `<div class="ic">${c.name ? `<b>${c.name}</b>` : ''}${c.lines.map((l) => `<p${l.warn ? ' class="warn"' : ''}>${l.warn ? '⚠ ' : ''}${l.t}</p>${l.fill === null ? '' : `<i><u style="width:${Math.round(l.fill * 100)}%"></u></i>`}`).join('')}</div>`).join('');
    if (html === this._icHtml) return; this._icHtml = html; e.classList.toggle('hidden', !html); e.innerHTML = html;
  }
  // 0.5.185: the bar is rewritten only when its text changed (it used to be rebuilt, icons included, every frame)
  buildbar(html) { const e = $('#buildbar', this.hud); e.classList.toggle('hidden', !html); if (html && html !== this._bbHtml) { e.innerHTML = html; this._bbHtml = html; } else if (!html) this._bbHtml = null; }
  // the open goals (0.5.339): one box each. list: [{ head, text, prog, note }] or null
  tutorial(list) {
    const e = $('#tutorial', this.hud); e.classList.toggle('hidden', !list || !list.length); const k = list ? JSON.stringify(list.map((q) => [q.head, q.text, q.note, q.prog && q.prog.text])) : ''; if (!k || this.goalKey === k) return; this.goalKey = k;
    e.textContent = ''; e.classList.toggle('ways', list.length > 1); e.classList.toggle('tight', list.length > 4);
    for (const q of list) { const d = h('div', 'goal' + (q.night ? ' night' : '')); if (q.head) d.appendChild(h('b', 'ghead', q.head)); d.appendChild(h('span', '', q.text)); if (q.note) d.appendChild(h('div', 'gnote', q.note));
      if (q.prog) { const p = h('div', 'gprog', q.prog.text), b = h('div', 'gbar'), i = h('i'); i.style.width = Math.round(q.prog.part * 100) + '%'; b.appendChild(i); d.append(p, b); } e.appendChild(d); }
  }
  fps(v, show) { const e = $('#fps', this.hud); e.classList.toggle('hidden', !show); if (show) e.textContent = v; }

  // result of the performance test
  openPerf(res, base, onClose) {
    const de = getLang() === 'de';
    this.openPanel('perf', de ? 'Leistungstest' : 'Performance test', de ? 'So viele Bilder pro Sekunde schafft dein Rechner, wenn ein Teil ausgeschaltet ist. Je größer der Gewinn, desto mehr kostet dieser Teil.' : 'Frames per second your computer reaches with one part switched off. The bigger the gain, the more that part costs.', (b) => {
      const rows = res.map((r) => { const gain = base > 0 ? (r.fps / base - 1) * 100 : 0; return `<tr><td>${r.name}</td><td><b>${Math.round(r.fps)}</b> FPS</td><td>${r.id === 'normal' ? '' : (gain >= 0 ? '+' : '') + Math.round(gain) + ' %'}</td><td class="st">${r.dc !== null ? Math.round(r.dc) + ' DC' : ''}</td></tr>`; }).join('');
      b.appendChild(h('div', 'settings', `<table class="sorttbl">${rows}</table><p class="st">${de ? 'Das Ergebnis steht auch im Fehlerbericht (F9) – schick ihn mir, dann weiß ich, wo ich ansetzen muss.' : 'The result is also part of the bug report (F9).'}</p>`));
      const btns = h('div', 'menubtns'); const ok = h('button', 'buy big', 'OK'); ok.onclick = () => this.close(); btns.appendChild(ok); b.appendChild(btns);
    }, onClose);
  }
  // one-time tip card (does not block the game)
  tip(title, text, secs = 16) {
    const e = $('#tipcard', this.root); if (!e) return;
    e.innerHTML = `<div class="tt">💡 ${title}</div><div class="tx">${text}</div><div class="tf">${t('tipFoot')}</div>`;
    e.classList.remove('hidden', 'out');
    clearTimeout(this._tipT1); clearTimeout(this._tipT2);
    this._tipUntil = performance.now() + secs * 1000;
    this._tipT1 = setTimeout(() => e.classList.add('out'), secs * 1000 - 500);
    this._tipT2 = setTimeout(() => e.classList.add('hidden'), secs * 1000);
  }
  tipActive() { return performance.now() < (this._tipUntil || 0); }
  // handbook: every tip, the ones you have met first
  openHandbook(tips, seen, onReset, onClose) {
    const de = getLang() === 'de';
    this.openPanel('handbook', de ? 'Handbuch' : 'Handbook', de ? 'Alle Tipps zum Nachlesen. Tasten änderst du im Menü (ESC).' : 'All tips to read up. Change keys in the menu (ESC).', (b) => {
      const list = h('div', 'hbook');
      const sorted = tips.slice().sort((a, c) => (seen.has(c.id) ? 1 : 0) - (seen.has(a.id) ? 1 : 0));
      for (const tp of sorted) {
        const d = h('details', 'hitem' + (seen.has(tp.id) ? '' : ' new'));
        d.innerHTML = `<summary>${tn(tp.title)}${seen.has(tp.id) ? '' : ` <span class="lvl">${de ? 'noch nicht entdeckt' : 'not met yet'}</span>`}</summary><p>${tn(tp.text)}</p>`;
        list.appendChild(d);
      }
      b.appendChild(list);
      const btns = h('div', 'menubtns');
      const rs = h('button', 'buy big ghost', de ? 'Tipps erneut zeigen' : 'Show tips again'); rs.onclick = () => { onReset(); this.refresh(); };
      const ok = h('button', 'buy big', 'OK'); ok.onclick = () => this.close();
      btns.append(rs, ok); b.appendChild(btns);
    }, onClose);
  }
  // stays on screen as long as a machine is standing; toasts move down below it
  stopLines(lines) {
    const key = lines.join('\n'); if (key === this._stop) return; this._stop = key;
    const el = $('#stopline', this.root), box = $('#toasts', this.root);
    el.textContent = ''; for (const l of lines) el.appendChild(h('div', 'toast bad', l));
    el.hidden = !lines.length; box.style.top = lines.length ? `${el.offsetTop + el.offsetHeight + 8}px` : '';
  }

  toast(msg, kind = '', ms = 2600) {
    if (!msg) return;
    const box = $('#toasts', this.root);
    if (this._lastToast === msg && performance.now() - this._lastToastT < 1200) return;
    this._lastToast = msg; this._lastToastT = performance.now();
    const e = h('div', 'toast ' + kind, msg); box.appendChild(e);
    setTimeout(() => e.classList.add('out'), ms); setTimeout(() => e.remove(), ms + 500);
    while (box.children.length > 4) box.firstChild.remove();
  }

  // ---------- panels ----------
  isOpen() { return !!this.panel; }
  close() {
    if (!this.panel) return;
    this.overlay.classList.add('hidden'); this.overlay.innerHTML = ''; this.panel = null;
    const cb = this.onClose; this.onClose = null; cb && cb();
  }
  openPanel(kind, title, sub, build, onClose) {
    this.overlay.innerHTML = '';
    const p = h('div', 'panel ' + kind);
    p.innerHTML = `<header><div><h2>${title}</h2><div class="sub">${sub || ''}</div></div><button class="x" aria-label="${t('close')}">✕</button></header><div class="body"></div>`;
    $('.x', p).onclick = () => this.close();
    this.overlay.appendChild(p); this.overlay.classList.remove('hidden');
    this.panel = { kind, el: p, rebuild: () => { const b = $('.body', p); b.innerHTML = ''; build(b); } };
    this.openedAt = performance.now();
    this.panel.rebuild();
    this.onClose = onClose;
  }
  refresh() { if (this.panel) this.panel.rebuild(); }

  // Shop (0.5.108, after Julian's design): 5 full-width tabs (keys 1–5), sections "Zu kaufen" (card grid with a short
  // effect line, red price when too expensive, selected card shows the full text), "Noch gesperrt" (lock + requirement)
  // and "Im Besitz" (compact chips). Mouse works as before; arrows select, Enter buys, E/Esc close.
  // mode 'shop' = the computer on the counter of the mining supply (0.5.290: skills, equipment, tool upgrades, selling back; since 0.5.320 also the upgrades of machines; tools and containers are bought from the wall and the tables); mode 'catalog' = parts catalog of the build menu (0.5.190, opened with E in build mode; no opening hours)
  openShop(game, act, onClose, mode = 'shop', startId = null) {
    const de = getLang() === 'de', L = (a, b) => (de ? a : b);
    const cat = mode === 'catalog';
    const s = game.s, TABS = cat ? [...BUILD_GROUPS.map((g) => [g.id, t('grp_' + g.id)])]
      : [['skills', L('Fähigkeiten', 'Skills')], ['gear', L('Ausrüstung', 'Equipment')], ['maschinen', L('Maschinen', 'Machines')], ['tools', L('Verbessern', 'Upgrade')], ['sell', L('Verkaufen', 'Sell')]];
    const tk = cat ? '_catTab' : '_shopTab';
    this._tabKeys = TABS.map((x) => x[0]);
    if (cat && startId) { const g = BUILD_GROUPS.find((x) => x.items.includes(startId)); this._catTab = g ? g.id : 'ausbau'; this._shopSel = startId; }
    if (!TABS.some((x) => x[0] === this[tk])) this[tk] = TABS[0][0];
    const num = (v, d = 0) => v.toLocaleString(de ? 'de-DE' : 'en-US', { maximumFractionDigits: d });
    const money0 = (v) => (v >= 100 ? num(Math.round(v)) : num(v, 2)) + ' €';
    const gearName = (id) => { const g = GEAR.find((x) => x.id === id); return g ? tn(g.name) : id; };
    let cards = [], keyH = null;
    const build = (b) => {
      const tab = this[tk], open = cat || game.isOpen(); this._tabCur = tab;
      b.innerHTML = '';
      const head = h('div', 'shophead');
      head.innerHTML = `${cat ? `<div class="shopopen ok">${L('Katalog · jederzeit', 'Catalog · any time')}</div>` : `<div class="shopopen ${open ? 'ok' : 'bad'}">${open ? t('open') : t('closedNow')}</div>`}<div class="shopwallet"><span>${L('Kontostand', 'Balance')}</span><b>${eur(s.money)}</b></div>`;
      b.appendChild(head);
      const tabs = h('div', 'shoptabs');
      TABS.forEach(([k, nm], i) => {
        const btn = h('button', k === tab ? 'on' : '', `<span class="kn">${i + 1}</span>${nm}`);
        btn.onclick = () => { this[tk] = k; this._shopSel = null; this.refresh(); };
        tabs.appendChild(btn);
      });
      b.appendChild(tabs);
      const buy = [], locked = [], owned = [], back = [];
      // item: { id, name, eff, desc, price, can, onBuy, btn }
      if (tab === 'tools') {
        // upgrades of owned tools (0.5.109): +10 % yield and −5 % pause per level, 3 levels
        const solo = s.tools.length <= 1;
        for (const it of TOOLS) {
          if (!s.tools.includes(it.id) || (it.id === 'haende' && !solo)) continue;
          const lv = (s.toolUp && s.toolUp[it.id]) || 0;
          if (lv >= TOOL_UP.max) continue;
          const uef = L(`+${Math.round(TOOL_UP.kgPer * 100)} % Abbaumenge · −${Math.round(TOOL_UP.speedPer * 100)} % Pause`, `+${Math.round(TOOL_UP.kgPer * 100)} % yield · −${Math.round(TOOL_UP.speedPer * 100)} % pause`);
          buy.push({ id: 'up_' + it.id, ico: it.id, name: `${tn(it.name)}: ${L('Verbesserung', 'Upgrade')}`, lvl: `${lv} / ${TOOL_UP.max}`, eff: uef, desc: uef, price: toolUpPrice(it, lv), onBuy: () => act({ type: 'buyToolUp', id: it.id }) });
        }
      } else if (tab === 'sell') {
        for (const it of TOOLS) if (it.id !== 'haende' && s.tools.includes(it.id)) { const n = countTool(s, it.id), out = s.lying.filter((l) => l.id === it.id).length >= n, lv = (s.toolUp && s.toolUp[it.id]) || 0; back.push({ id: it.id, name: tn(it.name) + (n > 1 ? ` (${n}×)` : ''), eff: out ? L('liegt draußen – erst holen', 'lies outside – fetch it first') : lv ? L(`mit ${lv} Verbesserungen`, `with ${lv} upgrades`) : s.chest.includes(it.id) ? L('in der Werkzeugkiste', 'in the tool chest') : L('dabei', 'with you'), price: resaleTool(s, it), can: !out, on: () => act({ type: 'sellTool', id: it.id }) }); }
        for (const c of s.conts) { const it = CONTAINERS.find((x) => x.id === c.id); if (!it || it.id === 'haende' || it.sack) continue; const far = c.where === 'world' && !(game.shopNear && game.shopNear(c)), full = game.loadOf(c.load) > 0.01; back.push({ id: it.id, name: tn(it.name), eff: full ? L('erst ausleeren', 'empty it first') : far ? L('steht zu weit weg – vor den Laden bringen', 'too far away – bring it to the shop') : c.where === 'world' ? L('steht vor dem Laden', 'stands in front of the shop') : L('dabei', 'with you'), price: resaleCont(it), can: !far && !full, on: () => act({ type: 'sellCont', uid: c.uid }) }); }
      } else if (cat) {
        const grp = BUILD_GROUPS.find((g) => g.id === tab);
        for (const id of grp ? grp.items : []) {
          const it = PLACEABLES.find((x) => x.id === id); if (!it || it.hidden) continue;
          if (it.requires && !s.gear.includes(it.requires)) { locked.push({ id: it.id, name: tn(it.name), req: `${L('Benötigt', 'Requires')}: ${gearName(it.requires)}` }); continue; }
          if (id === 'tbm' && !tbmUnlocked(s)) { locked.push({ id: it.id, name: tn(it.name), req: `${L('Benötigt', 'Requires')}: ${L('Mine 150 m tief', 'mine 150 m deep')} (${L('jetzt', 'now')} ${num(Math.floor(s.stats.maxDepth || 0))} m)` }); continue; }
          if (!afterOk(it, s)) { locked.push({ id: it.id, name: tn(it.name), req: `${L('Benötigt', 'Requires')}: ${tn(PLACEABLES.find((x) => x.id === it.after).name)}` }); continue; }
          const up = rises(it.id), own = up ? ownedCount(s, it.id) : 0, sh = SHOP_SHORT[it.id];
          buy.push({ id: it.id, name: tn(it.name), eff: sh ? (de ? sh[0] : sh[1]) : '', stock: up ? `${L('Aufgebaut', 'Built')}: ${num(own)}` : '', desc: tn(it.desc) + (up ? `<br>${L(`Jedes weitere Stück kostet ${Math.round(RISE.mul * 100 - 100)} % mehr. Beim Abbauen (X) bekommst du den Preis des letzten Stücks zurück, und der Preis sinkt wieder.`, `Every further one costs ${Math.round(RISE.mul * 100 - 100)} % more. Taking one down (X) pays back the price of the last one and the price drops again.`)}` : ''), price: itemPrice(s, it), unit: it.unit === 'm' ? '/m' : '', go: L('Bauen', 'Build'), needs: it.needs ? Object.keys(it.needs).map((m) => { const miss = game.needsMiss({ [m]: it.needs[m] })[m] || 0; return { m, need: it.needs[m], miss }; }) : null, onGift: it.needs && this.dev ? () => act({ type: 'buyItem', id: it.id, gift: true }) : null, onBuy: () => act({ type: 'pickPart', id: it.id }) });
        }
      } else if (tab === 'maschinen') {
        for (const g of GEAR) {
          if (!isUpgradeGear(g)) continue;
          const sh = SHOP_SHORT[g.id], eff = sh ? (de ? sh[0] : sh[1]) : tn(g.desc);
          if (s.gear.includes(g.id)) owned.push({ id: g.id, name: tn(g.name) });
          else if (g.requires && !s.gear.includes(g.requires)) locked.push({ id: g.id, name: tn(g.name), req: `${L('Benötigt', 'Requires')}: ${gearName(g.requires)}` });
          else buy.push({ id: g.id, name: tn(g.name), eff, desc: tn(g.desc), price: g.price, onBuy: () => act({ type: 'buyGear', id: g.id }) });
        }
      } else if (tab === 'gear') {
        for (const g of GEAR) {
          if (isUpgradeGear(g)) continue;
          const sh = SHOP_SHORT[g.id], eff = sh ? (de ? sh[0] : sh[1]) : tn(g.desc);
          if (s.gear.includes(g.id)) owned.push({ id: g.id, name: tn(g.name) });
          else if (g.requires && !s.gear.includes(g.requires)) locked.push({ id: g.id, name: tn(g.name), req: `${L('Benötigt', 'Requires')}: ${gearName(g.requires)}` });
          else buy.push({ id: g.id, name: tn(g.name), eff, desc: tn(g.desc), price: g.price, onBuy: () => act({ type: 'buyGear', id: g.id }) });
        }
      } else {
        for (const sk of SKILLS) {
          const lvl = s.skills[sk.id] || 0, p = skillPrice(sk, lvl);
          if (lvl >= skillMax(sk)) owned.push({ id: sk.id, name: `${tn(sk.name)} · ${t('max')}` });
          else buy.push({ id: sk.id, name: tn(sk.name), lvl: skillLabel(sk, lvl, de), eff: tn(skillDesc(sk, lvl)), desc: tn(skillDesc(sk, lvl)), price: p, onBuy: () => act({ type: 'buySkill', id: sk.id }) });
        }
      }
      for (const c of buy) { c.metal = !c.needs || c.needs.every((q) => q.miss <= 0); c.can = open && s.money >= c.price && c.metal; }
      cards = buy;
      if (!buy.find((c) => c.id === this._shopSel)) this._shopSel = (buy.find((c) => c.can) || buy[0] || {}).id || null;
      const sec = (title) => b.appendChild(h('div', 'shopsec', `<span>${title}</span><i></i>`));
      sec(tab === 'sell' && !cat ? L('Rückkauf zum halben Preis', 'Sold back for half the price') : L('Zu kaufen', 'For sale'));
      const grid = h('div', 'shopgrid'); b.appendChild(grid);
      for (const c of back) {
        const el = h('div', 'scard back', `<div class="top"><div class="ico">${icon(c.id)}</div><div class="tx"><div class="nm">${c.name}</div><div class="ef">${c.eff}</div></div></div><div class="bot"><span class="pr">+${eur(c.price)}</span></div>`);
        const bt = h('button', 'buy', open ? L('Verkaufen', 'Sell') : L('Geschlossen', 'Closed')); bt.disabled = !open || !c.can; bt.onclick = (e) => { e.stopPropagation(); c.on(); }; $('.bot', el).appendChild(bt); grid.appendChild(el);
      }
      if (tab === 'sell' && !cat) { if (!back.length) grid.appendChild(h('div', 'shopnone', L('Du hast nichts zum Verkaufen. Rohstoffe verkaufst du nebenan beim Rohstoffankauf.', 'You have nothing to sell. Raw materials are sold next door at the buyer.'))); }
      else if (!buy.length) grid.appendChild(h('div', 'shopnone', L('Alles gekauft.', 'Everything bought.')));
      for (const c of buy) {
        const sel = c.id === this._shopSel;
        const el = h('div', 'scard' + (sel ? ' sel' : ''));
        el.innerHTML = `<div class="top"><div class="ico">${icon(c.ico || c.id)}</div><div class="tx"><div class="nm">${c.name}${c.lvl ? ` <span class="lvl">${/^M/.test(c.lvl) ? '' : t('level') + ' '}${c.lvl}</span>` : ''}</div><div class="ef">${c.eff || ''}</div>${c.stock ? `<div class="stk">${c.stock}</div>` : ''}${(c.needs || []).map((q) => `<div class="stk need ${q.miss > 0 ? 'no' : 'ok'}">${q.miss > 0 ? '✗' : '✓'} ${tn(MATERIALS[q.m].name)}: ${num(Math.floor(q.need - q.miss))} / ${num(q.need)} kg</div>`).join('')}</div></div><div class="bot"><span class="pr ${s.money >= c.price ? '' : 'no'}">${c.price > 0 ? eur(c.price) + (c.unit || '') : L('kostenlos', 'free')}</span></div>`;
        el.title = c.desc ? c.desc.replace(/\{k:[a-z0-9]+\}|<br>/gi, ' ') : '';
        const bt = h('button', 'buy', open ? (s.money < c.price ? L('Zu wenig Geld', 'Not enough money') : c.metal ? c.go || t('buy') : L('Barren fehlen', 'Bars missing')) : L('Geschlossen', 'Closed'));
        bt.disabled = !c.can; bt.onclick = (e) => { e.stopPropagation(); this._shopSel = c.id; c.onBuy(); };
        if (c.onGift && !c.metal) { const gb = h('button', 'buy ghost sell', 'DEV: Barren schenken'); gb.disabled = s.money < c.price; gb.onclick = (e) => { e.stopPropagation(); this._shopSel = c.id; c.onGift(); }; el.appendChild(gb); }
        $('.bot', el).appendChild(bt);
        el.onclick = () => { if (this._shopSel !== c.id) { this._shopSel = c.id; this.refresh(); } };
        grid.appendChild(el);
      }
      const cur = buy.find((c) => c.id === this._shopSel);
      if (cur && cur.desc && cur.desc !== cur.eff) b.appendChild(h('div', 'sdetail', `<b>${cur.name}</b>${cur.desc}`));
      if (locked.length) {
        sec(L('Noch gesperrt', 'Locked'));
        const lg = h('div', 'shopgrid'); b.appendChild(lg);
        for (const c of locked) lg.appendChild(h('div', 'scard lock', `<div class="top"><div class="ico">${icon(c.id)}</div><div class="tx"><div class="nm">${c.name}</div><div class="ef">${c.req}</div></div><svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></div>`));
      }
      if (owned.length) {
        sec(L('Im Besitz', 'Owned'));
        const ow = h('div', 'shopowned'); b.appendChild(ow);
        for (const c of owned) {
          const chip = h('div', 'schip', `<span class="ico">${icon(c.id)}</span>${c.name}`);
          if (c.actTxt) { const eb = h('button', 'buy sm' + (c.act ? '' : ' ghost'), c.actTxt); eb.disabled = !c.act; eb.onclick = () => c.act && c.act(); chip.appendChild(eb); }
          ow.appendChild(chip);
        }
      }
      if (cat) b.appendChild(h('div', 'hint', L('Bezahlt wird erst beim Aufstellen. Abbauen (X) bringt den vollen Preis zurück. Bessere Antriebe, Bandmotoren und Bohrköpfe gibt es am Computer im Laden.', 'You pay when you put a part up. Taking it down (X) pays back the full price. Better drives, belt motors and boring heads are sold at the shop’s computer.')));
      const kb = (k) => `<kbd>${k}</kbd>`;
      b.appendChild(h('div', 'shopkeys', `<span>${kb(L('Maus', 'Mouse'))}${cat ? L('anklicken &amp; bauen', 'click &amp; build') : L('anklicken &amp; kaufen', 'click &amp; buy')}</span><span>${kb('← → ↑ ↓')}${L('wählen', 'select')}</span><span>${kb('1–' + TABS.length)}${L('Reiter', 'tabs')}</span><span>${kb('Enter')}${cat ? L('bauen', 'build') : L('kaufen', 'buy')}</span><span>${kb('E')}${kb('Esc')}${L('schließen', 'close')}</span>`));
    };
    keyH = (e) => {
      if (!this.panel || this.panel.kind !== 'shop') return;
      const d = /^Digit([1-9])$/.exec(e.code) || /^Numpad([1-9])$/.exec(e.code);
      if (d && TABS[+d[1] - 1]) { e.preventDefault(); this[tk] = TABS[+d[1] - 1][0]; this._shopSel = null; this.refresh(); return; }
      const grid = $('.shopgrid', this.panel.el);
      const cols = grid ? Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length) : 1;
      const i = cards.findIndex((c) => c.id === this._shopSel);
      const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.code];
      if (mv && cards.length) { e.preventDefault(); const j = Math.max(0, Math.min(cards.length - 1, (i < 0 ? 0 : i) + mv)); this._shopSel = cards[j].id; this.refresh(); const se = $('.scard.sel', this.panel.el); se && se.scrollIntoView && se.scrollIntoView({ block: 'nearest' }); return; }
      if ((e.code === 'Enter' || e.code === 'NumpadEnter') && i >= 0) { e.preventDefault(); if (cards[i].can) cards[i].onBuy(); }
    };
    addEventListener('keydown', keyH, true);
    this.openPanel('shop', cat ? L('Baumenü · Katalog', 'Build menu · catalog') : t('shop'), '', build, () => { removeEventListener('keydown', keyH, true); onClose && onClose(); });
  }

  // 0.5.290: profile of a good in the shop: all values, next to what you have; Enter or the button buys
  openWare(game, act, w, onClose) {
    const de = getLang() === 'de', L = (a, b) => (de ? a : b), it = (w.kind === 'tool' ? TOOLS : CONTAINERS).find((x) => x.id === w.id), s = game.s; let go = null;
    const build = (b) => {
      const inf = wareInfo(game, w), F = wareFacts(s, w), open = game.isOpen(), can = open && !inf.owned && s.money >= inf.price;
      go = can ? () => { const m0 = s.money; this.close(); act({ ...inf.cmd }); if (s.money < m0) this.toast(`${tn(it.name)} ${L('gekauft', 'bought')}`, 'good'); } : null;
      const head = h('div', 'warehead', `<div class="ico">${icon(it.id)}</div><div class="tx"><div class="pr ${s.money >= inf.price || inf.owned ? '' : 'no'}">${eur(inf.price)}</div><div class="ef">${L('Kontostand', 'Balance')}: ${eur(s.money)}</div></div>`); b.appendChild(head);
      b.appendChild(h('table', 'warefacts', `<thead><tr><th></th><th>${tn(it.name)}</th>${F.mine ? `<th>${L('Dein', 'Your')}: ${F.mine}</th>` : ''}</tr></thead><tbody>${F.rows.map((r) => `<tr><td>${r.name}</td><td class="${r.better === null ? '' : r.better ? 'up' : 'down'}">${r.now}${r.better === null ? '' : r.better ? ' ▲' : ' ▼'}</td>${F.mine ? `<td>${r.mine || ''}</td>` : ''}</tr>`).join('')}</tbody>`));
      b.appendChild(h('div', 'hint', F.note));
      const bt = h('button', 'buy big', inf.owned ? L('✓ Gekauft', '✓ Owned') : !open ? L('Laden geschlossen (6–24 Uhr)', 'Shop closed (open 6–24)') : can ? (inf.have ? L('Noch einmal kaufen', 'Buy another one') : t('buy')) : L('Zu wenig Geld', 'Not enough money')); bt.disabled = !can; bt.onclick = () => go && go(); head.appendChild(bt);
      b.appendChild(h('div', 'shopkeys', `<span><kbd>Enter</kbd>${L('kaufen', 'buy')}</span><span><kbd>E</kbd><kbd>Esc</kbd>${L('zurücklegen', 'put back')}</span>`));
    };
    const keyH = (e) => { if (this.panel && this.panel.kind === 'ware' && (e.code === 'Enter' || e.code === 'NumpadEnter') && go) { e.preventDefault(); go(); } };
    addEventListener('keydown', keyH, true);
    this.openPanel('ware', tn(it.name), '', build, () => { removeEventListener('keydown', keyH, true); onClose && onClose(); });
  }

  // ---------- menus ----------
  // start screen: 3 save slots (load / new / export / delete), import from file
  // main menu (0.5.115): main view + sub views (saves, achievements, settings, credits); view = 'main' | 'slots' | 'ach' | 'settings' | 'credits'
  showStart(slots, last, cb, view = 'main') {
    const de = getLang() === 'de';
    this.overlay.innerHTML = '';
    const p = h('div', 'start');
    const lastOk = slots[last - 1] ? last : slots.findIndex(Boolean) + 1;
    const nf = (v) => Math.round(v).toLocaleString(de ? 'de-DE' : 'en-US');
    const row = (sl, i) => {
      const n = i + 1;
      if (!sl) return `<div class="saveslot empty" data-n="${n}"><div class="sn">${de ? 'Platz' : 'Slot'} ${n}</div><div class="si">${de ? 'leer' : 'empty'}</div><div class="sb"><button class="buy sm snew" data-n="${n}">${de ? 'Neues Spiel' : 'New game'}</button><button class="buy sm ghost simp" data-n="${n}">${de ? 'Importieren' : 'Import'}</button></div></div>`;
      return `<div class="saveslot" data-n="${n}"><div class="sn">${de ? 'Platz' : 'Slot'} ${n}: <b>${sl.name}</b></div>
        <div class="si">${t('day')} ${sl.day} · ${eur(sl.money)} · ${nf(sl.depth)} m${sl.runs > 1 ? ` · ${de ? 'Durchgang' : 'Run'} ${sl.runs}` : ''}</div>
        <div class="sb"><button class="buy sm sload" data-n="${n}">${de ? 'Laden' : 'Load'}</button><button class="buy sm ghost sexp" data-n="${n}">${de ? 'Exportieren' : 'Export'}</button><button class="buy sm ghost simp" data-n="${n}">${de ? 'Importieren' : 'Import'}</button><button class="buy sm ghost sdel" data-n="${n}">${de ? 'Löschen' : 'Delete'}</button></div>${sl.old ? `<div class="sold">${de ? 'Sicherung' : 'Backup'}: ${sl.old.name !== sl.name ? `<b>${sl.old.name}</b> · ` : ''}${new Date(sl.old.updated).toLocaleString(de ? 'de-DE' : 'en-GB', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · ${t('day')} ${sl.old.day} · ${eur(sl.old.money)} <button class="buy sm ghost scopy" data-n="${n}">${de ? 'Zurückholen' : 'Restore'}</button></div>` : ''}</div>`;
    };
    const again = (v) => this.showStart(slots, last, cb, v);
    const back = `<button class="buy big ghost sback">${t('back')}</button>`;
    const credits = [
      ['Babylon.js (Apache-2.0)', de ? 'Grafik-Engine' : 'Graphics engine'],
      ['Poly Haven (CC0)', de ? 'Bodentexturen, Gras, Baum-Texturen, Himmel' : 'Ground textures, grass, tree textures, sky'],
      ['Quaternius (CC0)', de ? 'Natur-Modelle, Spielfigur, Animationen' : 'Nature models, player character, animations'],
      [de ? 'Eigene Erstellung' : 'Original work', de ? 'Code, Modelle, Icons, Sounds – Schubkarren, Werkzeuge und Bauteile mit KI-Hilfe (ChatGPT/Blender) erstellt' : 'Code, models, icons, sounds – wheelbarrows, tools and parts made with AI assistance (ChatGPT/Blender)'],
    ];
    let inner = '';
    if (view === 'main') {
      inner = `${lastOk ? `<button class="buy big cont">${t('continue')}</button><div class="saveinfo">${slots[lastOk - 1].name} · ${t('day')} ${slots[lastOk - 1].day} · ${eur(slots[lastOk - 1].money)}</div>` : ''}
        <label>${t('mineName')}<input class="mn" maxlength="28" value="" placeholder="${de ? 'Meine Mine' : 'My Mine'}"></label>
        <button class="buy big newg">${t('newGame')}</button>
        <div class="mmrow"><button class="buy ghost go-slots">${t('mmSlots')}</button><button class="buy ghost go-ach"${lastOk ? '' : ' disabled'}>🏆 ${t('achTitle')}</button></div>
        <div class="mmrow"><button class="buy ghost go-settings">${t('settings')}</button><button class="buy ghost go-credits">${t('mmCredits')}</button></div>
        <button class="buy ghost quit">${t('mmQuit')}</button>
        <div class="langs"><button data-l="de">Deutsch</button><button data-l="en">English</button></div>
        <p class="note">${t('note')}</p>`;
    } else if (view === 'slots') {
      inner = `<h3>${t('mmSlots')}</h3><div class="slots">${slots.map(row).join('')}</div><input type="file" class="impfile" accept=".json,application/json" hidden>${back}`;
    } else if (view === 'ach') {
      inner = `<h3>🏆 ${t('achTitle')}</h3><div class="achlist ach-host"></div>${back}`;
    } else if (view === 'settings') {
      inner = `<div class="set-host"></div><p class="controls">${t('controls')}</p>${back}`;
    } else {
      inner = `<h3>${t('mmCredits')}</h3><div class="credits">${credits.map((c) => `<p><b>${c[0]}</b><br><span style="opacity:.75">${c[1]}</span></p>`).join('')}<p style="opacity:.7;font-size:12px">${de ? 'Alle Quellen und Lizenzen: docs/LIZENZEN.md im Projekt.' : 'All sources and licences: docs/LIZENZEN.md in the project.'}</p></div>${back}`;
    }
    p.innerHTML = `
      <div class="logo"><div class="l1">DOWN TO THE</div><div class="l2">CORE</div><div class="ver">${t('version')} ${VERSION}</div></div>
      <div class="startbox">${inner}</div>`;
    this.overlay.appendChild(p); this.overlay.classList.remove('hidden');
    this.panel = { kind: 'start', el: p, rebuild() { again(view); } };
    const leave = () => { this.panel = null; this.overlay.classList.add('hidden'); };
    const name = () => ($('.mn', p) && $('.mn', p).value.trim()) || (de ? 'Meine Mine' : 'My Mine');
    const bk = $('.sback', p); if (bk) bk.onclick = () => again('main');
    if (view === 'main') {
      if (lastOk) $('.cont', p).onclick = () => { leave(); cb.load(lastOk); };
      // "new game": first free slot, otherwise overwrite the last used one after asking
      $('.newg', p).onclick = () => {
        let n = slots.findIndex((x) => !x) + 1;
        if (!n) { n = lastOk || 1; if (!confirm(t('overwrite'))) return; }
        leave(); cb.newGame(n, name());
      };
      $('.go-slots', p).onclick = () => again('slots');
      $('.go-ach', p).onclick = () => again('ach');
      $('.go-settings', p).onclick = () => again('settings');
      $('.go-credits', p).onclick = () => again('credits');
      $('.quit', p).onclick = () => { if (cb.quit) cb.quit(); };
      p.querySelectorAll('.langs button').forEach((b) => { b.classList.toggle('on', b.dataset.l === getLang()); b.onclick = () => { setLang(b.dataset.l); this.settings.lang = b.dataset.l; this.settings.save(); again('main'); }; });
    } else if (view === 'slots') {
      p.querySelectorAll('.snew').forEach((b) => { b.onclick = () => { leave(); cb.newGame(+b.dataset.n, de ? 'Meine Mine' : 'My Mine'); }; });
      p.querySelectorAll('.sload').forEach((b) => { b.onclick = () => { leave(); cb.load(+b.dataset.n); }; });
      p.querySelectorAll('.sexp').forEach((b) => { b.onclick = () => cb.exp(+b.dataset.n); });
      p.querySelectorAll('.sdel').forEach((b) => { b.onclick = () => { if (confirm(de ? `Spielstand in Platz ${b.dataset.n} wirklich löschen?` : `Really delete the save in slot ${b.dataset.n}?`)) cb.del(+b.dataset.n); }; });
      p.querySelectorAll('.scopy').forEach((b) => { b.onclick = () => { if (confirm(de ? 'Die Sicherung laden? Der jetzige Stand wird dafür zur Sicherung, du kannst also zurück.' : 'Load the backup? The current save becomes the backup, so you can go back.')) cb.copy(+b.dataset.n); }; });
      const fi = $('.impfile', p); let impN = 1;
      p.querySelectorAll('.simp').forEach((b) => { b.onclick = () => { impN = +b.dataset.n; if (slots[impN - 1] && !confirm(t('overwrite'))) return; fi.value = ''; fi.click(); }; });
      fi.onchange = () => { if (fi.files[0]) cb.imp(fi.files[0], impN); };
    } else if (view === 'ach') {
      const host = $('.ach-host', p); host.textContent = '…';
      Promise.resolve(cb.achOf ? cb.achOf(lastOk) : {}).then((A) => { host.textContent = ''; host.appendChild(this.achList(A || {})); });
    } else if (view === 'settings') {
      $('.set-host', p).appendChild(this.settingsEl({ input: cb.input, settingsChanged: (k) => { if (cb.settingsChanged) cb.settingsChanged(k); if (k === 'lang') again('settings'); } }));
    }
  }

  showClickToPlay(onClick) {
    this.overlay.innerHTML = '';
    const p = h('div', 'clickplay', `<div>${t('clickToPlay')}</div>`);
    p.onclick = onClick;
    this.overlay.appendChild(p); this.overlay.classList.remove('hidden');
    this.panel = { kind: 'click', el: p, rebuild() {} };
  }

  // bug report: text to copy or save
  openReport(text, onClose) {
    const de = getLang() === 'de';
    this.openPanel('report', de ? 'Fehlerbericht' : 'Bug report', de ? 'Kopieren und an Claude schicken – gern mit einem Screenshot und ein paar Worten, was passiert ist.' : 'Copy and send it – ideally with a screenshot and a few words on what happened.', (b) => {
      const ta = h('textarea', 'reporttxt'); ta.value = text; ta.readOnly = true; b.appendChild(ta);
      const btns = h('div', 'menubtns');
      const cp = h('button', 'buy big', de ? 'Kopieren' : 'Copy');
      cp.onclick = async () => {
        let ok = false;
        try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { ta.select(); try { ok = document.execCommand('copy'); } catch (x) { ok = false; } }
        this.toast(ok ? (de ? 'Bericht kopiert' : 'Report copied') : (de ? 'Kopieren ging nicht – Text markieren und Strg+C' : 'Copy failed – select the text and press Ctrl+C'), ok ? 'good' : 'bad');
      };
      const sv = h('button', 'buy big ghost', de ? 'Als Datei speichern' : 'Save as file');
      sv.onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = `dttc-fehlerbericht-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.txt`; document.body.appendChild(a); a.click(); a.remove(); };
      const ok = h('button', 'buy big ghost', de ? 'Schließen' : 'Close'); ok.onclick = () => this.close();
      btns.append(cp, sv, ok); b.appendChild(btns);
    }, onClose);
  }
  // trader orders (shown in the overview and at the buyer)
  ordersHtml(game) {
    const de = getLang() === 'de', s = game.s;
    const N = s.night, night = N ? `<div class="order"><div class="ico">🌙</div><div class="info"><div class="nm">${de ? 'Nachtauftrag' : 'Night order'}</div><div class="pbar"><i style="width:${Math.round(N.done / N.kg * 100)}%"></i></div><div class="st">${fmtKgUi(N.done)} / ${fmtKgUi(N.kg)} · ${nightLine(N, de, (m) => tn(MATERIALS[m].name))}</div></div></div>` : '';
    if (!s.orders.length) return night ? `<div class="orders">${night}</div>` : `<p class="empty">${de ? (s.day < 2 ? 'Ab Tag 2 bieten die Händler jeden Morgen neue Aufträge an.' : 'Gerade keine Aufträge – morgen früh gibt es neue.') : (s.day < 2 ? 'From day 2 the traders offer new orders every morning.' : 'No orders right now – new ones tomorrow morning.')}</p>`;
    return `<div class="orders">${night}${s.orders.map((o) => {
      const left = o.until - s.day, pct = Math.round(o.done / o.kg * 100);
      return `<div class="order"><div class="ico">${icon(o.mat)}</div><div class="info"><div class="nm">${fmtKgUi(o.kg)} ${tn(MATERIALS[o.mat].name)} <span class="lvl">${left <= 0 ? (de ? 'heute letzter Tag' : 'last day today') : (de ? `noch ${left} Tag${left > 1 ? 'e' : ''}` : `${left} day${left > 1 ? 's' : ''} left`)}</span></div>
        <div class="pbar"><i style="width:${pct}%"></i></div><div class="st">${fmtKgUi(o.done)} / ${fmtKgUi(o.kg)} · ${de ? 'Bonus' : 'bonus'} <b>${eur(o.reward)}</b> ${de ? 'zusätzlich zum Verkaufspreis' : 'on top of the sale price'}</div></div></div>`;
    }).join('')}</div>`;
  }
  // big orders (0.5.282): two offers to choose from, or the one that is running
  bigBox(game) {
    const de = getLang() === 'de', B = game.s.big, d = h('div', 'ovsec bigsec'), day = (n) => (de ? `${n} Tag${n === 1 ? '' : 'e'}` : `${n} day${n === 1 ? '' : 's'}`), J = B.job;
    d.innerHTML = `<h3>${de ? 'Großaufträge' : 'Big orders'}</h3>`;
    const card = (o, run) => { const c = h('div', 'order bigo'), left = run ? o.until - game.s.day : 0;
      c.innerHTML = `<div class="info"><div class="nm">${CLIENTS[o.who][de ? 0 : 1]} <span class="lvl">${run ? (left <= 0 ? (de ? 'heute letzter Tag' : 'last day today') : (de ? 'noch ' : '') + day(left) + (de ? '' : ' left')) : `${de ? 'Zeit' : 'time'}: ${day(o.days)}`}</span></div>
        ${o.items.map((q) => `<div class="st">${run ? `${fmtKgUi(q.done)} / ` : ''}${fmtKgUi(q.kg)} ${tn(MATERIALS[q.m].name)}${run && q.done >= q.kg ? ' ✓' : ''}</div>${run ? `<div class="pbar"><i style="width:${Math.round(q.done / q.kg * 100)}%"></i></div>` : ''}`).join('')}
        <div class="st">${de ? 'Bonus' : 'Bonus'} <b>${eur(o.bonus)}</b> ${de ? 'zusätzlich zum Verkaufspreis' : 'on top of the sale price'} · +${o.shards} ◆ ${de ? 'beim nächsten Neustart' : 'at the next restart'}</div></div>`;
      return c; };
    const wrap = h('div', 'orders');
    if (J) { const c = card(J, true), x = h('button', 'buy ghost', this._bigDrop ? (de ? 'Wirklich abgeben?' : 'Really give it up?') : (de ? 'Auftrag abgeben' : 'Give it up')); x.onclick = () => { if (!this._bigDrop) this._bigDrop = true; else { this._bigDrop = false; game.dispatch({ type: 'bigDrop' }); } this.refresh(); }; c.firstElementChild.appendChild(x); wrap.appendChild(c); }
    else B.offers.forEach((o, i) => { const c = card(o, false), x = h('button', 'buy', de ? 'Annehmen' : 'Accept'); x.onclick = () => { this._bigDrop = false; game.dispatch({ type: 'bigTake', i }); this.refresh(); }; c.firstElementChild.appendChild(x); wrap.appendChild(c); });
    if (J || B.offers.length) { d.appendChild(wrap); d.appendChild(h('p', 'st', J ? (de ? 'Alles, was du jetzt verkaufst, zählt mit – an der Waage und in der Annahme.' : 'Everything you sell now counts – at the scale and in the drop pit.') : (de ? 'Such dir einen aus. Es zählt, was du nach dem Annehmen verkaufst.' : 'Choose one. What you sell after accepting counts.'))); }
    else d.appendChild(h('p', 'empty', (game.s.stats.maxDepth || 0) < 150 ? (de ? 'Ab 150 m Tiefe wollen große Kunden Barren von dir.' : 'From 150 m depth big customers want bars from you.') : (de ? 'Gerade keine – bald kommen neue.' : 'None right now – new ones soon.')));
    return d;
  }
  // operations overview (Tab)
  openOverview(game, data, onClose) {
    const de = getLang() === 'de';
    this.openPanel('overview', de ? 'Betriebsübersicht' : 'Operations overview', `${t('day')} ${game.s.day} · ${eur(game.s.money)}`, (b) => {
      const inc = game.incomeRate(), st = game.s.stats;
      const nf = (v) => Math.round(v).toLocaleString(de ? 'de-DE' : 'en-US');
      const sec = (title, html) => { const d = h('div', 'ovsec'); d.innerHTML = `<h3>${title}</h3>${html}`; b.appendChild(d); };
      sec(de ? 'Einnahmen' : 'Income', `<p><b>${eur(inc.perHour)}</b> ${de ? 'pro Stunde (letzte 10 Minuten)' : 'per hour (last 10 minutes)'} · ${de ? 'davon automatisch' : 'automatic'} ${Math.round(inc.autoShare * 100)} %</p>
        <p class="st">${de ? 'Insgesamt verdient' : 'Earned in total'} ${eur(st.earned)} · ${de ? 'verkauft' : 'sold'} ${nf(st.soldKg)} kg · ${de ? 'tiefster Punkt' : 'deepest point'} ${nf(st.maxDepth || 0)} m · ${de ? 'Aufträge erfüllt' : 'orders done'} ${st.orders || 0}</p>`);
      { const done = new Set(game.s.goalDone), first = START.some((g) => !done.has(g.id));
        sec(de ? 'Deine Wege' : 'Your ways', first ? `<p class="empty">${de ? 'Nach der ersten Schubkarre öffnen sich vier Wege: Schiene, Förderband, Strom und Tiefe.' : 'After your first wheelbarrow four ways open up: rails, belts, power and depth.'}</p>`
          : WAYS.map((w) => { const k = w.goals.findIndex((g) => !done.has(g.id)), n = w.goals.filter((g) => done.has(g.id)).length; return `<div class="way"><b>${tn(w.name)}</b> <span class="lvl">${n} / ${w.goals.length}</span><div class="steps">${w.goals.map((g, i) => `<span class="${done.has(g.id) ? 'ok' : i === k ? 'now' : ''}">${done.has(g.id) ? '✓ ' : i === k ? '▶ ' : ''}${tn(g.n)}</span>`).join('')}</div></div>`; }).join('')); }
      b.appendChild(this.bigBox(game));
      sec(de ? 'Aufträge' : 'Orders', this.ordersHtml(game));
      sec(de ? 'Stromnetze' : 'Power grids', data.grids.length ? data.grids.map((g, i) => {
        const pct = g.cap > 0 ? Math.min(100, Math.round(g.used / g.cap * 100)) : 100;
        const src = [g.gens && `${g.gens}× ${de ? 'Generator' : 'generator'} (${nf(g.fuel)} kg ${de ? 'Kohle' : 'coal'})`, g.wind && `${g.wind}× ${de ? 'Windrad' : 'turbine'} (Wind ${g.windPct} %)`, g.geo && `${g.geo}× ${de ? 'Erdwärme' : 'geothermal'}`, g.batts && `${g.batts}× ${de ? 'Akku' : 'battery'}`, g.leads && `${g.leads}× ${de ? 'Bleispeicher' : 'lead battery'}`, (g.batts || g.leads) && g.batt !== null && `${de ? 'geladen' : 'charged'} ${Math.round(g.batt * 100)} %`].filter(Boolean).join(' · ');
        return `<div class="grid"><div class="nm">${de ? 'Netz' : 'Grid'} ${i + 1} <span class="lvl">${nf(g.depth)} m</span></div><div class="pbar ${pct >= 95 ? 'hot' : ''}"><i style="width:${pct}%"></i></div><div class="st">${nf(g.used)} / ${nf(g.cap)} kW · ${src || (de ? 'kein Erzeuger' : 'no source')}</div></div>`;
      }).join('') : `<p class="empty">${de ? 'Noch kein Stromnetz.' : 'No power grid yet.'}</p>`);
      sec(de ? 'Störungen' : 'Problems', data.issues.length ? `<ul class="issues">${data.issues.map((x) => `<li><b>${x.name}</b> · ${nf(x.depth)} m – ${x.msg}</li>`).join('')}</ul>` : `<p class="empty">${de ? 'Alles läuft. 👍' : 'Everything is running. 👍'}</p>`);
      const btns = h('div', 'menubtns'); const ok = h('button', 'buy big', 'OK'); ok.onclick = () => this.close(); btns.appendChild(ok); b.appendChild(btns);
    }, onClose);
  }
  // side view of the mine (M): dug rock, lifts, tracks, machines, you
  openMap(data, onClose) {
    const de = getLang() === 'de';
    this.openPanel('minemap', de ? 'Karte der Mine (Seitenansicht)' : 'Mine map (side view)', de ? 'Tiefe logarithmisch: oben fein, unten gestaucht' : 'Depth is logarithmic: fine at the top, compressed below', (b) => {
      const W = 560, H = 900, cv = h('canvas'); cv.width = W; cv.height = H; cv.className = 'mapcv';
      const g = cv.getContext('2d'), X = (v) => 60 + (v + 25 + (data.axis === 'z' ? 0 : 0)) / 50 * (W - 80), Y = (d) => 20 + 300 * Math.log10(1 + Math.max(0, d) / 5);
      // regions
      let prev = 0;
      data.regions.forEach((r, i) => { const y0 = Y(prev), y1 = Y(r.to); g.fillStyle = i % 2 ? '#2a2f35' : '#23282d'; g.fillRect(60, y0, W - 80, y1 - y0); g.fillStyle = '#9aa3ad'; g.font = '11px sans-serif'; g.fillText(tn(r.name), 64, y0 + 12); prev = r.to; });
      // depth scale
      g.fillStyle = '#c9d1d9'; g.font = '11px sans-serif'; g.textAlign = 'right';
      for (const d of [0, 10, 25, 50, 100, 250, 500, 1000, 2000, 3000]) { g.fillText(d + ' m', 54, Y(d) + 4); g.fillRect(56, Y(d), 4, 1); }
      g.textAlign = 'left';
      // dug cells
      g.fillStyle = '#d9b26a';
      for (let i = 0; i < data.dug.length; i += 2) g.fillRect(X(data.dug[i]) - 1, Y(data.dug[i + 1]) - 1, 2.4, 2.4);
      // objects
      for (const o of data.objs) {
        if (o.t === 'aufzug') { g.strokeStyle = '#7fb3ff'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(o.a), Y(o.d)); g.lineTo(X(o.a), Y(o.d2)); g.stroke(); }
        else if (o.t === 'gleis') { g.fillStyle = '#ffcc33'; g.fillRect(X(o.a) - 2, Y(o.d) - 1, 4, 2); }
        else { g.fillStyle = o.c || '#e0a21a'; g.fillRect(X(o.a) - 2.5, Y(o.d) - 2.5, 5, 5); }
      }
      // player
      g.fillStyle = '#ff4d4d'; g.beginPath(); const px = X(data.player.a), py = Y(data.player.d); g.moveTo(px, py - 7); g.lineTo(px - 5, py + 3); g.lineTo(px + 5, py + 3); g.fill();
      b.appendChild(cv);
      const leg = h('p', 'st'); leg.innerHTML = `<span style="color:#ff4d4d">▲</span> ${de ? 'Du' : 'You'} · <span style="color:#d9b26a">■</span> ${de ? 'gegraben' : 'dug'} · <span style="color:#7fb3ff">│</span> ${de ? 'Aufzug' : 'lift'} · <span style="color:#ffcc33">▬</span> ${de ? 'Gleis' : 'track'} · <span style="color:#e0a21a">■</span> ${de ? 'Maschine' : 'machine'} · ${de ? 'Blick' : 'view'}: ${data.axis === 'z' ? (de ? 'von der Seite (Nord–Süd)' : 'from the side (north–south)') : (de ? 'von vorne (West–Ost)' : 'from the front (west–east)')}`;
      b.appendChild(leg);
      const btns = h('div', 'menubtns');
      const sw = h('button', 'buy big ghost', de ? 'Blickrichtung wechseln' : 'Switch view'); sw.onclick = () => { if (data.swap) { this.close(); data.swap(); } };
      const ok = h('button', 'buy big', 'OK'); ok.onclick = () => this.close();
      btns.append(sw, ok); b.appendChild(btns);
    }, onClose);
  }

  // splitter (0.5.109): mode buttons + (by material) the tick list for the side outlet
  openSplitter(game, p, onClose) {
    const de = getLang() === 'de';
    if (!p.sel) p.sel = { L: [], R: [] };
    const found = game.s.stats.found || {};
    const mats = Object.keys(MATERIALS).filter((m) => MATERIALS[m].price > 0 && (found[m] || ['erde', 'lehm', 'kohle', 'schotter'].includes(m)));
    const MODES = [[de ? '50 / 50' : '50 / 50', de ? 'Abwechselnd geradeaus und zur Seite' : 'Alternating straight and to the side'], [de ? 'Nur geradeaus' : 'Straight only', de ? 'Seitlicher Ausgang zu' : 'Side outlet closed'], [de ? 'Nur zur Seite' : 'Side only', de ? 'Geradeaus-Ausgang zu' : 'Straight outlet closed'], [de ? 'Nach Material' : 'By material', de ? 'Abgehakte Materialien gehen zur Seite, alles andere geradeaus' : 'Ticked materials go to the side, everything else straight on'], [de ? 'Überlauf' : 'Overflow', de ? 'Alles geht geradeaus; nur was dort nicht mehr hineinpasst (voll oder kein Ausgang), geht zur Seite' : 'Everything goes straight on; only what no longer fits there (full or no outlet) goes to the side']];
    this.openPanel('sorter', tn(PLACEABLES.find((x) => x.id === 'teiler').name), de ? 'Wie soll das Band geteilt werden?' : 'How should the belt be split?', (b) => {
      const cur = p.mode || 0, row = h('div', 'menubtns');
      MODES.forEach(([nm], i) => { const bt = h('button', 'buy' + (i === cur ? '' : ' ghost'), nm); bt.onclick = () => { p.mode = i; this.refresh(); }; row.appendChild(bt); });
      b.appendChild(row);
      b.appendChild(h('p', 'hint', MODES[cur][1]));
      if (cur === 3) {
        const tbl = h('table', 'sorttbl');
        tbl.innerHTML = `<tr><th></th><th>Material</th><th>${de ? 'Seite ▶' : 'Side ▶'}</th></tr>`;
        for (const m of mats) {
          const tr = h('tr'); tr.innerHTML = `<td class="ico">${icon(m)}</td><td>${tn(MATERIALS[m].name)}</td>`;
          const td = h('td'), cb = h('input'); cb.type = 'checkbox'; cb.checked = p.sel.R.includes(m);
          cb.onchange = () => { p.sel.R = p.sel.R.filter((x) => x !== m); if (cb.checked) p.sel.R.push(m); this.refresh(); };
          td.appendChild(cb); tr.appendChild(td); tbl.appendChild(tr);
        }
        b.appendChild(tbl);
      }
      const ok = h('button', 'buy big', 'OK'); ok.onclick = () => this.close();
      const btns = h('div', 'menubtns'); btns.appendChild(ok); b.appendChild(btns);
    }, onClose);
  }

  // tunnel excavator (0.5.111): length, slope, heading, belt on/off, start / stop
  openBagger(game, p, onClose) {
    const de = getLang() === 'de', idx = game.s.placed.indexOf(p);
    const SLOPES = [[0, de ? 'waagerecht' : 'level'], [-0.18, de ? 'abwärts 10°' : 'down 10°'], [-0.36, de ? 'abwärts 20°' : 'down 20°'], [0.18, de ? 'aufwärts 10°' : 'up 10°']];
    this.openPanel('sorter', tn(PLACEABLES.find((x) => x.id === 'bagger').name), de ? 'Richtung, Länge und Neigung festlegen – dann starten.' : 'Set heading, length and slope – then start.', (b) => {
      const started = (p.u || 0) > 0, set = (c) => { game.dispatch({ type: 'baggerSet', index: idx, ...c }); this.refresh(); };
      const row = (label, btns) => { const r = h('div', 'menubtns'); r.appendChild(h('p', 'hint', label)); for (const [txt, fn, on] of btns) { const bt = h('button', 'buy' + (on ? '' : ' ghost'), txt); bt.onclick = fn; r.appendChild(bt); } b.appendChild(r); };
      b.appendChild(h('p', 'hint', `${de ? 'Gegraben' : 'Dug'}: ${(p.u || 0).toFixed(1).replace('.', de ? ',' : '.')} / ${p.len} m · ${de ? 'Zustand' : 'State'}: ${t('bg_' + (p.on ? (p.state || 'run') : (p.state === 'done' ? 'done' : 'off')))}`));
      row(`${de ? 'Länge' : 'Length'}: ${p.len} m`, [[' −10 ', () => set({ len: p.len - 10 }), false], [' −5 ', () => set({ len: p.len - 5 }), false], [' +5 ', () => set({ len: p.len + 5 }), false], [' +10 ', () => set({ len: p.len + 10 }), false]]);
      if (!started) {
        row(de ? 'Neigung' : 'Slope', SLOPES.map(([v, n]) => [n, () => set({ slope: v }), Math.abs((p.slope || 0) - v) < 0.01]));
        row(`${de ? 'Richtung drehen' : 'Turn heading'}: ${Math.round(((p.yaw * 180 / Math.PI) % 360 + 360) % 360)}°`, [['◀ 15°', () => set({ yaw: p.yaw - Math.PI / 12 }), false], ['15° ▶', () => set({ yaw: p.yaw + Math.PI / 12 }), false]]);
      } else b.appendChild(h('p', 'hint', de ? 'Neigung und Richtung sind nach dem Start fest.' : 'Slope and heading are fixed once it has started.'));
      row(de ? 'Förderband dahinter legen (40 €/m)' : 'Lay belt behind it (40 €/m)', [[de ? 'Ja' : 'Yes', () => set({ band: true }), !!p.band], [de ? 'Nein' : 'No', () => set({ band: false }), !p.band]]);
      const left = Math.max(0, p.len - (p.u || 0)), belt = p.band ? Math.max(0, Math.ceil(left / 2) * 2 * 40) : 0;
      b.appendChild(h('p', 'hint', `${de ? 'Geschätzte Kosten bis zum Ende' : 'Estimated cost to the end'}: ${Math.round(belt).toLocaleString(de ? 'de-DE' : 'en-US')} € · ${de ? 'Strom: 30 kW am Startpunkt' : 'Power: 30 kW at the start point'}`));
      const btns = h('div', 'menubtns');
      const go = h('button', 'buy big', p.on ? t('bgStop') : t('bgStart')); go.onclick = () => { game.dispatch({ type: 'baggerToggle', index: idx }); this.refresh(); };
      const ok = h('button', 'buy big ghost', 'OK'); ok.onclick = () => this.close();
      btns.append(go, ok); b.appendChild(btns);
    }, onClose);
  }

  // boring machine (0.5.243): choose the soles, start / stop
  openLift(sh, onPick, onClose, warn = () => '') {
    const de = getLang() === 'de';
    this.openPanel('sorter', de ? 'Schachtaufzug' : 'Shaft lift', de ? 'Wohin?' : 'Where to?', (b) => {
      const r = h('div', 'menubtns wrap');
      for (const q of stopsOf(sh)) {
        const S = SOHLEN.find((x) => x.d === q.d), here = Math.abs(cageY(sh) - q.y) < 0.05;
        const name = q.kind === 'top' ? (de ? 'Oben' : 'Surface') : q.kind === 'bottom' ? `${q.d} m · ${de ? 'Bohrkopf' : 'boring head'}` : `${q.d} m${S ? ' · ' + (de ? S.de : S.en) : ''}`;
        const btn = h('button', 'buy' + (here ? ' ghost' : ''), `${name}${here ? (de ? ' (hier)' : ' (here)') : ''}`);
        const w = q.kind === 'top' ? '' : warn(q.d); if (w) btn.appendChild(h('small', 'lwarn', ' ⚠ ' + w)); // (what you need down there, 0.5.252)
        btn.disabled = here; btn.onclick = () => { this.close(); onPick(q.y); };
        r.appendChild(btn);
      }
      b.appendChild(r);
    }, onClose);
  }

  openTbm(game, p, onClose, slow = () => '') {
    const de = getLang() === 'de', idx = game.s.placed.indexOf(p);
    this.openPanel('sorter', tn(PLACEABLES.find((x) => x.id === 'tbm').name), de ? 'Hake die Sohlen an: Dort baut sie eine Kammer. Bei der tiefsten hält sie an. Ohne Haken bohrt sie, so tief Ausbau und Bohrkopf reichen.' : 'Tick the levels: it cuts a chamber there and stops at the deepest one. Without ticks it goes as deep as its extensions and head allow.', (b) => {
      const sh = game.shaftOf(p), deep = Math.max(0, Math.round(sh.top - p.y));
      b.appendChild(h('p', 'hint', `${de ? 'Tiefe' : 'Depth'}: <b>${deep} m</b> · ${slow() || t('tbm_' + (p.on ? (p.state || 'run') : (['done', 'head'].includes(p.state) ? p.state : 'off')))}`));
      const lim = boreDepth(game.s.gear), nh = nextHead(game.s.gear), m0 = (v) => v.toLocaleString(de ? 'de-DE' : 'en-US');
      b.appendChild(h('p', 'hint', `${de ? 'Bohrkopf reicht bis' : 'Head reaches'}: <b>${lim > 1e6 ? (de ? 'Erdkern' : 'the core') : m0(lim) + ' m'}</b>${nh ? ` · ${de ? 'Nächster' : 'Next'}: ${tn(nh.name).replace(/^.*: /, '')} (${eur(nh.price)}, ${de ? 'Katalog „Upgrades“' : 'catalog “Upgrades”'})` : ''}`));
      const btns = h('div', 'menubtns');
      const go = h('button', 'buy big', p.on ? t('tbmStop') : t('tbmStart')); go.onclick = () => { game.dispatch({ type: 'tbmToggle', index: idx }); this.refresh(); };
      const ok = h('button', 'buy big ghost', 'OK'); ok.onclick = () => this.close();
      btns.append(go, ok); b.appendChild(btns);
      const s = game.s, T = nextStage(s), S0 = borderAt(s, sh.top - p.y) || T;   // the border it stands at, else the next one (0.5.280)
      const dd = sh.top - p.y; // condition of the boring head (0.5.281)
      if (p.srv) {
        const c = headLeft(p, dd), box = h('div', 'bore'), nk = (v) => m0(Math.round(v * 10) / 10), W = p.srv;
        box.appendChild(h('p', c < WEAR.slow ? 'no' : 'bh', `${de ? 'Bohrkopf' : 'Boring head'}: <b>${Math.round(c * 100)} %</b>${W.at === null ? (p.ni !== undefined ? (nickelTo(p) > 1e6 ? (de ? ' · Nickelstahl, hält bis zum Erdkern' : ' · nickel steel, lasts to the core') : `${de ? ' · Nickelstahl, hält bis' : ' · nickel steel, lasts to'} ${m0(nickelTo(p))} m`) : de ? ' · hält bis zur nächsten Schicht' : ' · lasts to the next layer') : c <= 0.001 ? (de ? ' · steht' : ' · stopped') : c < WEAR.slow ? (de ? ' · halbes Tempo' : ' · half speed') : ''}`));
        if (W.at !== null) {
          const need = fixBars(p), ok = canFix(p, dd), left = fixLeft(p), kg = game.barsReady(left, p);
          box.appendChild(h('p', 'bh', `${de ? 'Reparatur' : 'Repair'}: ${Object.keys(need).map((m) => `${tn(MATERIALS[m].name)} ${nk((p.fix || {})[m] || 0)} / ${nk(need[m])} kg`).join(' · ')}`));
          box.appendChild(h('p', 'bh', `<small>${!ok ? (de ? 'Möglich ab 70 % oder weniger.' : 'Possible at 70 % or less.') : W.n ? '' : `${de ? 'Risiko für eine zweite Reparatur in dieser Schicht' : 'Risk of a second repair in this layer'}: ${Math.round(fixRisk(p, dd) * 100)} %${c > 0.001 ? (de ? ' (steigt, je länger du wartest)' : ' (grows the longer you wait)') : ''}`}</small>`));
          if (ok) { // nickel steel, voluntary (0.5.301)
            const inn = nickelIn(p), last = W.k >= STAGES.length - 1; box.appendChild(h('p', inn ? 'ok' : 'bh', `<small>${inn ? '✓ ' : ''}${de ? `Nickelstahl${inn ? ' ist dabei' : ' (freiwillig, 50 kg Nickelbarren dazu)'}: kein zweiter Schaden in dieser Schicht${last ? '' : ', in der nächsten keine Reparatur'}.${inn ? '' : ' Nickelerz gibt es in 250–450 m.'}` : `Nickel steel${inn ? ' is added' : ' (voluntary, 50 kg of nickel bars on top)'}: no second damage in this layer${last ? '' : ', no repair in the next one'}.${inn ? '' : ' Nickel ore is found at 250–450 m.'}`}</small>`));
          }
          if (ok) {
            const row = h('div', 'menubtns'), bt = h('button', 'buy', kg > 0.001 ? `${de ? 'Reparieren' : 'Repair'} (${nk(kg)} kg)` : de ? 'Barren herbringen (Karre oder Palette)' : 'Bring bars (barrow or pallet)'); bt.disabled = kg <= 0.001;
            bt.onclick = () => { game.dispatch({ type: 'boreFix', index: idx }); this.refresh(); }; row.appendChild(bt);
            const nl = nickelLeft(p), nn = nl[NICKEL.m]; if (nn && game.barsReady(nl, p) >= nn - 0.001) { const nb = h('button', 'buy', `${de ? 'Mit Nickelstahl' : 'With nickel steel'} (${nk(kg + nn)} kg)`); nb.onclick = () => { game.dispatch({ type: 'boreFix', index: idx, nickel: true }); this.refresh(); }; row.appendChild(nb); }
            if (this.dev) { const g = h('button', 'buy ghost', 'DEV: Barren schenken'); g.onclick = () => { game.dispatch({ type: 'boreFix', index: idx, gift: true }); this.refresh(); }; row.appendChild(g); const gn = h('button', 'buy ghost', 'DEV: mit Nickel'); gn.onclick = () => { game.dispatch({ type: 'boreFix', index: idx, gift: true, nickel: true }); this.refresh(); }; row.appendChild(gn); }
            box.appendChild(row);
          }
        }
        b.appendChild(box);
      }
      if (sh.top - p.y > 100 || s.mech) { // the mechanic (0.5.282)
        const box = h('div', 'bore'), on = !!s.mech; box.appendChild(h('p', 'bh', `${de ? 'Mechaniker' : 'Mechanic'}: <b>${on ? (de ? 'eingestellt' : 'hired') : (de ? 'keiner' : 'none')}</b> · <small>${de ? `repariert alle Bohrköpfe rechtzeitig, mit Barren von deinen Paletten und aus deinen Silos. Liegen 50 kg Nickel bereit, baut er Nickelstahl ein. ${m0(MECH.wage)} € je Tag` : `repairs all heads in time, with bars from your pallets and silos. If 50 kg of nickel is there, he uses nickel steel. ${m0(MECH.wage)} € a day`}</small>`));
        const row = h('div', 'menubtns'), bt = h('button', on ? 'buy ghost' : 'buy', on ? (de ? 'Entlassen' : 'Let go') : (de ? 'Einstellen' : 'Hire')); bt.disabled = !on && s.money < MECH.wage; bt.onclick = () => { game.dispatch({ type: 'mech' }); this.refresh(); }; row.appendChild(bt); box.appendChild(row); b.appendChild(box);
      }
      if (S0) {
        const nk = (v) => `${m0(Math.round(v * 10) / 10)}`, fitted = STAGES.indexOf(S0) < s.bore.stage, box = h('div', 'bore two');
        box.appendChild(h('p', 'bh', `${de ? 'Nächste Schichtgrenze' : 'Next layer'}: <b>${m0(S0.at)} m</b> · ${de ? 'Ausbau' : 'Extension'}: <b>${de ? S0.de : S0.en}</b>${fitted ? (de ? ' (eingebaut)' : ' (fitted)') : ''}`));
        for (const q of stageNeeds(s, sh, S0)) {
          const tx = q.k === 'bars' ? `${tn(MATERIALS[q.m].name)}: ${nk(q.have)} / ${nk(q.need)} kg${q.ok ? '' : ` <small>(${de ? 'Erz in' : 'ore at'} ${de ? BAR_FROM[q.m] : BAR_FROM[q.m].replace(/\./g, ',')})</small>`}`
            : q.k === 'pumps' ? `${de ? 'Laufende Wasserpumpen' : 'Running water pumps'}: ${q.have} / ${q.need}` : q.k === 'fans' ? `${de ? 'Laufende Grubenlüfter' : 'Running mine fans'}: ${q.have} / ${q.need}` : `${de ? 'Sohle bei' : 'Level at'} ${m0(q.need)} m`;
          box.appendChild(h('p', q.ok ? 'ok' : 'no', `${q.ok ? '✓' : '✗'} ${tx}`));
        }
        if (T) {
          const left = barsLeft(s), kg = game.barsReady(left, p);
          const row = h('div', 'menubtns'), bt = h('button', 'buy', kg > 0.001 ? `${de ? 'Barren einbauen' : 'Fit bars'} (${nk(kg)} kg)` : de ? 'Barren herbringen (Karre oder Palette)' : 'Bring bars (barrow or pallet)'); bt.disabled = kg <= 0.001;
          bt.onclick = () => { game.dispatch({ type: 'boreBars', index: idx }); this.refresh(); }; row.appendChild(bt);
          if (this.dev) { const g = h('button', 'buy ghost', 'DEV: Barren schenken'); g.onclick = () => { game.dispatch({ type: 'boreBars', index: idx, gift: true }); this.refresh(); }; row.appendChild(g); }
          box.appendChild(row);
        }
        b.appendChild(box);
      }
      const r = h('div', 'menubtns wrap');
      for (const S of SOHLEN) {
        const built = sh.soles.includes(S.d), on = built || p.soles.includes(S.d);
        const bt = h('button', 'buy' + (on ? '' : ' ghost'), `${built ? '✓ ' : ''}${S.d} m · ${de ? S.de : S.en}`);
        if (built || (S.d + SCHACHT.sump > lim && !on)) { bt.disabled = true; if (!built) bt.textContent = `🔒 ${S.d} m · ${de ? S.de : S.en}`; } else bt.onclick = () => { game.dispatch({ type: 'tbmSoles', index: idx, d: S.d }); this.refresh(); };
        r.appendChild(bt);
      }
      b.appendChild(r);
      const goal = p.soles.length ? Math.max(...p.soles) + SCHACHT.sump : lim > 1e6 ? null : lim;
      const min = goal === null ? null : Math.max(0, Math.round((goal - deep) / 0.35 / 60));
      if (deep < 10) b.appendChild(h('p', 'hint', de ? 'Sie braucht Strom und ein Förderband zur Annahme – ohne Band ist ihr Speicher nach wenigen Metern voll.' : 'It needs power and a belt to the drop pit – without a belt its buffer is full after a few metres.'));
      b.appendChild(h('p', 'hint', goal === null ? (de ? 'Ziel: Erdkern' : 'Goal: the core') : min ? `${de ? 'Noch etwa' : 'About'} ${min} ${de ? 'Minuten bis' : 'minutes to'} ${goal} m` : p.soles.length || p.state !== 'head' ? (de ? 'Ziel erreicht' : 'Goal reached') : (de ? 'Tiefer geht es mit dem nächsten Bohrkopf' : 'The next head goes deeper')));
    }, onClose);
  }

  // bucket-wheel excavator (0.5.130): target depth, progress, costs, start / stop
  openSrad(game, p, onClose, ride = null) {
    const de = getLang() === 'de', idx = game.s.placed.indexOf(p), n1 = (v) => v.toLocaleString(de ? 'de-DE' : 'en-US', { maximumFractionDigits: 1 }), n0 = (v) => Math.round(v).toLocaleString(de ? 'de-DE' : 'en-US');
    this.openPanel('sorter', tn(PLACEABLES.find((x) => x.id === p.t).name), de ? 'Er gräbt sein Feld Scheibe für Scheibe ab. Abgabe oben am Grubenrand: dort ein Band anschließen.' : 'It strips its field slice by slice. It unloads at the rim of the pit: connect a belt there.', (b) => {
      const S = sradSpec(p), P = planOf(p), state = p.on || p.state === 'done' || p.state === 'hard' ? p.state : 'off', dep = pitDepth(p), set = (c) => { game.dispatch({ type: 'sradSet', index: idx, ...c }); this.refresh(); };
      b.appendChild(h('p', 'hint', `${de ? 'Zustand' : 'State'}: <b>${t('sr_' + state)}</b>${state === 'blocked' && p.blk ? ` (${tn((PLACEABLES.find((q) => q.id === p.blk[0]) || { name: { de: p.blk[0], en: p.blk[0] } }).name)}, ${Math.round(Math.hypot(p.blk[1] - game.player.x, p.blk[2] - game.player.z))} m ${de ? 'von dir' : 'from you'})` : ''}`));
      b.appendChild(h('p', 'hint', `${de ? 'Tiefe' : 'Depth'}: ${n1(dep)} m · ${de ? 'Scheibe' : 'Slice'} ${p.lay + 1}: ${Math.floor(100 * p.q / P.T)} % · ${de ? 'bisher' : 'so far'} ${n0((p.kg || 0) / 1000)} t · ${de ? 'Puffer' : 'Buffer'} ${n0(game.loadOf(p.load || {}))} / ${n0(S.cap)} kg`));
      const r = h('div', 'menubtns'); r.appendChild(h('p', 'hint', `${de ? 'Graben bis' : 'Dig down to'}: ${p.goal} m`));
      for (const [txt, v] of [[' −10 ', p.goal - 10], [' +10 ', p.goal + 10], ['35 m', 35], ['80 m', 80], [de ? 'bis zum harten Fels' : 'to hard rock', SR.maxDepth]]) { const bt = h('button', 'buy' + (v === p.goal ? '' : ' ghost'), txt); bt.onclick = () => set({ goal: v }); r.appendChild(bt); }
      b.appendChild(r);
      b.appendChild(h('p', 'hint', de ? `Eine Scheibe ist ${n1(S.h)} m dick und dauert etwa ${n1(P.T / 60)} Minuten (${n0(S.h / P.T * 3600)} m Tiefe pro Stunde). Das Grubenband kostet dabei ${n0(S.h * SR.beltPer)} €. Strom: ${S.kw} kW am Grubenrand (Strommast aus deinem Netz bis 30 m entfernt).` : `One slice is ${n1(S.h)} m thick and takes about ${n1(P.T / 60)} minutes (${n0(S.h / P.T * 3600)} m of depth per hour). The pit conveyor costs ${n0(S.h * SR.beltPer)} € for it. Power: ${S.kw} kW at the rim (a power pole of your grid within 30 m).`));
      b.appendChild(h('p', 'hint', de ? `Band am Rand: er liefert ${sradRate(p)} kg/s. Dafür braucht das Förderband das Upgrade ${p.t === 'srad_a' ? '„Schneller Gurt“ (60 kg/s)' : '„Hochleistung“ (120 kg/s)'}.` : `Belt at the rim: it delivers ${sradRate(p)} kg/s. The belt needs the ${p.t === 'srad_a' ? '“fast belt” (60 kg/s)' : '“heavy duty” (120 kg/s)'} upgrade for that.`));
      if (p.two) b.appendChild(h('p', 'hint', de ? `Zwei Ausgänge am Grubenrand: ${p.out ? '✔' : '✖ kein Band'} / ${p.sides && p.sides[1] ? '✔' : '✖ kein Band'}. Erst mit zwei Bändern (je 120 kg/s) schafft er sein volles Tempo.` : `Two outlets at the rim: ${p.out ? '✔' : '✖ no belt'} / ${p.sides && p.sides[1] ? '✔' : '✖ no belt'}. It only reaches full speed with two belts (120 kg/s each).`));
      else if (p.t === 'srad_b') b.appendChild(h('p', 'hint', de ? 'Schneller graben: Computer im Laden → Maschinen → „SR 100“ (bis 100 m Tiefe pro Stunde).' : 'Dig faster: shop computer → Machines → “SR 100” (up to 100 m of depth per hour).'));
      const btns = h('div', 'menubtns'), go = h('button', 'buy big', p.on ? t('bgStop') : t('bgStart')); go.disabled = p.state === 'hard'; go.onclick = () => { game.dispatch({ type: 'sradToggle', index: idx }); this.refresh(); };
      const ok = h('button', 'buy big ghost', 'OK'); ok.onclick = () => this.close(); btns.append(go); if (ride && (ride.up || p.lay > 0 || p.si > 0)) { const r2 = h('button', 'buy big ghost', t(ride.up ? 'srUp' : 'srDown')); r2.onclick = () => { this.close(); ride.go(); }; btns.append(r2); } btns.append(ok); b.appendChild(btns);
    }, onClose);
  }

  // sorter: tick per material which side it leaves on (unticked = straight on)
  openSorter(game, p, onClose) {
    const three = p.t === 'sortierer3', de = getLang() === 'de';
    if (!p.sel) p.sel = { L: [], R: [] };
    const found = game.s.stats.found || {};
    const mats = Object.keys(MATERIALS).filter((m) => MATERIALS[m].price > 0 && (found[m] || ['erde', 'lehm', 'kohle', 'schotter'].includes(m)));
    const title = tn(PLACEABLES.find((x) => x.id === p.t).name);
    this.openPanel('sorter', title, de ? 'Abgehakte Materialien gehen zur Seite raus, alles andere geradeaus.' : 'Ticked materials leave at the side, everything else goes straight on.', (b) => {
      const tbl = h('table', 'sorttbl');
      const cols = three ? [['L', de ? '◀ Links' : '◀ Left'], ['R', de ? 'Rechts ▶' : 'Right ▶']] : [['R', de ? 'Seite ▶' : 'Side ▶']];
      tbl.innerHTML = `<tr><th></th><th>${de ? 'Material' : 'Material'}</th>${cols.map((c) => `<th>${c[1]}</th>`).join('')}</tr>`;
      for (const m of mats) {
        const tr = h('tr');
        tr.innerHTML = `<td class="ico">${icon(m)}</td><td>${tn(MATERIALS[m].name)}</td>`;
        for (const [k] of cols) {
          const td = h('td'), cb = h('input'); cb.type = 'checkbox'; cb.checked = p.sel[k].includes(m);
          cb.onchange = () => {
            for (const kk of ['L', 'R']) p.sel[kk] = p.sel[kk].filter((x) => x !== m);
            if (cb.checked) p.sel[k].push(m);
            this.refresh();
          };
          td.appendChild(cb); tr.appendChild(td);
        }
        tbl.appendChild(tr);
      }
      b.appendChild(tbl);
      const btns = h('div', 'menubtns');
      const clr = h('button', 'buy', de ? 'Alle abwählen' : 'Clear all'); clr.onclick = () => { p.sel = { L: [], R: [] }; this.refresh(); };
      const ok = h('button', 'buy big', 'OK'); ok.onclick = () => this.close();
      btns.append(clr, ok); b.appendChild(btns);
    }, onClose);
  }

  // restart with bonus: Kernsplitter, perks (bought on a draft), confirm → new world
  openPrestige(game, onConfirm, onClose) {
    const de = getLang() === 'de', s = game.s, depth = Math.round(s.stats.maxDepth || 0);
    const draft = prestigeDraft(s), can = depth >= PRESTIGE_DEPTH;
    let confirm = false;
    this.openPanel('prestige', de ? 'Neustart-Bonus' : 'Restart with bonus', de
      ? `Durchgang ${(s.meta && s.meta.runs) || 1} · Neu beginnen in einer neuen Welt – Kernsplitter und Freischaltungen bleiben für immer.`
      : `Run ${(s.meta && s.meta.runs) || 1} · Start over in a new world – Kernsplitter and unlocks stay forever.`, (b) => {
      const now = (s.meta && s.meta.cond) || [];
      if (now.length) b.appendChild(h('p', 'hint', `${de ? 'Bedingungen dieser Welt' : 'Conditions of this world'}: <b>${WORLDS.filter((w) => now.includes(w.id)).map((w) => tn(w.name)).join(', ')}</b> (+${Math.round(worldPlus(now) * 100)} %)`));
      const head = h('div', 'settings');
      head.innerHTML = can
        ? `<p>${de ? 'Für diesen Durchgang bekommst du' : 'This run gives you'} <b>+${draft.gained} ${de ? 'Kernsplitter' : 'Kernsplitter'}</b> · ${de ? 'verfügbar' : 'available'}: <b>${draft.shards}</b></p>
           <p style="opacity:.7">${de ? 'Mehr Splitter: mehr verdienen, tiefer graben, Kernmetall verkaufen.' : 'More shards: earn more, dig deeper, sell core metal.'}</p>`
        : `<p>${de ? `Möglich ab ${PRESTIGE_DEPTH.toLocaleString('de-DE')} m Tiefe – deine Bestmarke: <b>${depth} m</b>.` : `Possible from ${PRESTIGE_DEPTH.toLocaleString('en-US')} m depth – your record: <b>${depth} m</b>.`}</p>`;
      b.appendChild(head);
      // perks
      const list = h('div', 'items');
      for (const P of PERKS) {
        const lvl = draft.perks[P.id] || 0, max = lvl >= P.max, cost = max ? 0 : P.cost(lvl);
        const row = h('div', 'item');
        row.innerHTML = `<div class="ico">${icon(P.id)}</div><div class="info"><div class="nm">${tn(P.name)}<span class="lvl">${lvl} / ${P.max}</span></div><div class="st">${tn(P.desc)}</div></div><div></div>`;
        const btn = h('button', 'buy', max ? 'max' : `${cost} ◆`);
        btn.disabled = !can || max || draft.shards < cost;
        btn.onclick = () => { if (buyPerk(draft, P.id)) { confirm = false; this.refresh(); } };
        row.appendChild(btn); list.appendChild(row);
      }
      b.appendChild(list);
      if (can) { // conditions of the next world (0.5.282)
        draft.cond = draft.cond || [];
        b.appendChild(h('p', 'hint', `<b>${de ? 'Bedingungen der nächsten Welt' : 'Conditions of the next world'}</b> · ${de ? 'freiwillig, auch mehrere. Dafür gibt es am Ende des Durchgangs mehr Kernsplitter' : 'optional, several at once. They bring more Kernsplitter at the end of the run'}: <b>+${Math.round(worldPlus(draft.cond) * 100)} %</b>`));
        const wl = h('div', 'items');
        for (const W of WORLDS) { const on = draft.cond.includes(W.id), row = h('div', 'item'); row.innerHTML = `<div class="ico">${{ wasser: '💧', hitze: '🔥', gestein: '⛏️', markt: '📉' }[W.id]}</div><div class="info"><div class="nm">${tn(W.name)}<span class="lvl">+${Math.round(W.plus * 100)} %</span></div><div class="st">${tn(W.desc)}</div></div><div></div>`;
          const x = h('button', on ? 'buy' : 'buy ghost', on ? (de ? '✓ gewählt' : '✓ chosen') : (de ? 'Wählen' : 'Choose')); x.onclick = () => { draft.cond = on ? draft.cond.filter((q) => q !== W.id) : [...draft.cond, W.id]; confirm = false; this.refresh(); }; row.appendChild(x); wl.appendChild(row); }
        b.appendChild(wl);
      }
      const btns = h('div', 'menubtns');
      if (can) {
        const go = h('button', 'buy big' + (confirm ? ' danger' : ''), confirm ? (de ? 'Wirklich? Alles außer Splittern und Freischaltungen geht verloren' : 'Sure? Everything except shards and unlocks is lost') : (de ? 'Neu beginnen' : 'Start over'));
        go.onclick = () => { if (!confirm) { confirm = true; this.refresh(); } else { this.close(); onConfirm(draft); } };
        btns.appendChild(go);
      }
      const back = h('button', 'buy big ghost', de ? 'Zurück' : 'Back'); back.onclick = () => this.close(); btns.appendChild(back);
      b.appendChild(btns);
    }, onClose);
  }

  // resting until morning (0.5.286): a clock that races, then what the night brought
  openRest(rest, onClose) {
    const de = getLang() === 'de'; this._rest = null;
    this.openPanel('rest', de ? 'Feierabend' : 'Time to rest', de ? 'Du ruhst dich aus. Deine Maschinen arbeiten weiter.' : 'You are resting. Your machines keep working.', (b) => {
      const E = { clock: h('div', 'rclock'), bar: h('div', 'pbar', '<i></i>'), txt: h('p', 'st'), btn: h('button', 'buy big ghost') }; E.btn.onclick = () => this.close();
      const w = h('div', 'menubtns'); w.appendChild(E.btn); b.append(E.clock, E.bar, E.txt, w); this._rest = E; this.restUpdate(rest, []);
    }, () => { this._rest = null; onClose(); });
  }
  restUpdate(rest, stops) {
    const E = this._rest; if (!E) return; const de = getLang() === 'de', m = Math.floor(rest.s.minute), p2 = (v) => String(v).padStart(2, '0');
    E.clock.textContent = `${p2(Math.floor(m / 60))}:${p2(m % 60)}`; E.bar.firstElementChild.style.width = Math.round(rest.part * 100) + '%';
    E.txt.innerHTML = `${rest.done ? `<b>${de ? 'Guten Morgen! Der Laden hat auf.' : 'Good morning! The shop is open.'}</b><br>` : ''}${de ? 'Über Nacht verdient' : 'Earned overnight'}: <b>${eur(rest.income)}</b> · ${de ? 'verkauft' : 'sold'} ${fmtKgUi(rest.kg)}${rest.kg > 0.01 ? ` (${matList(rest.mats).map(([m, kg]) => `${fmtKgUi(kg)} ${m ? tn(MATERIALS[m].name) : de ? 'Übriges' : 'other'}`).join(', ')})` : ''}${stops.length ? '<br>' + stops.join('<br>') : ''}`;
    E.btn.textContent = rest.done ? (de ? 'Aufstehen' : 'Get up') : (de ? 'Jetzt schon aufstehen' : 'Get up now'); E.btn.className = 'buy big' + (rest.done ? '' : ' ghost');
  }
  // best times (0.5.283): this run against the best one, and the ten fastest runs to the core
  openTimes(s, best, drop, onClose) {
    const de = getLang() === 'de', L = (a, b) => (de ? a : b), c = catOf(s), R = s.run; let sure = null;
    this.openPanel('times', L('Bestzeiten', 'Best times'), L('Die Uhr läuft nur, während du spielst, nicht in Menüs. Ziel: 100 kg Kernmetall verkaufen.', 'The clock runs only while you play, not in menus. Finish: 100 kg of core metal sold.'), (b) => {
      b.appendChild(h('p', 'hint', R.bad ? L('Dieser Durchgang zählt nicht: Es wurden Tasten des Testmodus benutzt.', 'This run does not count: test mode keys were used.') : `${L('Dieser Durchgang', 'This run')}: <b>${R.est ? '≈ ' : ''}${hms(R.t)}</b> · ${c === 'bonus' ? L('mit Neustart-Bonus', 'with restart bonus') : L('ohne Neustart-Bonus', 'without restart bonus')}${R.est ? ` · ${L('geschätzt aus den Spieltagen, weil der Spielstand älter ist als die Uhr. Etappen zählen erst in einem neuen Spiel.', 'worked out from the game days, because this save is older than the clock. Layers count from a new game on.')}` : ''}`));
      const rows = BORDERS.map((d) => { const n = R.split[d], o = best[c].split[d]; return `<tr><td>${d.toLocaleString(de ? 'de-DE' : 'en-US')} m</td><td>${n ? hms(n) : '–'}</td><td>${o ? hms(o) : '–'}</td><td class="${n && o ? (n <= o ? 'ok' : 'no') : ''}">${n && o ? (n <= o ? L('Bestzeit', 'best') : diffText(n - o)) : ''}</td></tr>`; }).join('');
      b.appendChild(h('div', 'timesgrid', `<table class="times"><tr><th>${L('Schichtgrenze', 'Layer')}</th><th>${L('jetzt', 'now')}</th><th>${L('Bestzeit', 'best')}</th><th></th></tr>${rows}</table><div class="tl"></div>`));
      const tl = b.querySelector('.tl');
      for (const [k, title] of [['frei', L('Bis zum Erdkern · ohne Neustart-Bonus', 'To the core · without restart bonus')], ['bonus', L('Bis zum Erdkern · mit Neustart-Bonus', 'To the core · with restart bonus')]]) {
        tl.appendChild(h('h3', '', title)); if (!best[k].times.length) { tl.appendChild(h('p', 'empty', L('Noch niemand angekommen.', 'Nobody there yet.'))); continue; }
        best[k].times.forEach((e, i) => { const r = h('div', 'tr'), nm = h('span', 'n'); nm.textContent = e.name; r.append(h('b', '', `${i + 1}.`), nm, h('span', 'st', `${L('Tag', 'day')} ${e.day}${e.cond && e.cond.length ? ` · ${e.cond.length}× ${L('erschwert', 'harder')}` : ''}`), h('b', 't', `${e.est ? '≈ ' : ''}${hms(e.t)}`));
          const x = h('button', 'buy ghost', sure === e.id ? L('Löschen?', 'Delete?') : '✕'); x.title = L('Eintrag löschen', 'Delete entry'); x.onclick = () => { if (sure === e.id) { drop(e.id); sure = null; } else sure = e.id; this.refresh(); }; r.appendChild(x); tl.appendChild(r); });
      }
      const btns = h('div', 'menubtns'), ok = h('button', 'buy big', 'OK'); ok.onclick = () => this.close(); btns.appendChild(ok); b.appendChild(btns);
    }, onClose);
  }
  // end of the game: stats + keep playing
  victory(s, onClose, tm = null) {
    if (document.pointerLockElement) document.exitPointerLock();
    this.openPanel('victory', t('victoryTitle'), t('victoryText'), (b) => {
      const st = s.stats, nf = (v) => Math.round(v).toLocaleString(getLang() === 'de' ? 'de-DE' : 'en-US');
      b.appendChild(h('div', 'settings', `
        <h3>${s.name}</h3>
        <p>⏱ ${getLang() === 'de' ? 'Zeit' : 'Time'}: <b>${s.run.est ? '≈ ' : ''}${hms(s.run.t)}</b>${s.run.bad ? (getLang() === 'de' ? ' · zählt nicht (Testmodus)' : ' · does not count (test mode)') : tm && tm.rank ? ` · <b>${getLang() === 'de' ? `Platz ${tm.rank} deiner Bestzeiten` : `no. ${tm.rank} of your best times`}</b>` : ''}</p>
        <p>${t('day')}: <b>${s.day}</b> · ${t('depth')}: <b>${nf(st.maxDepth || 0)} m</b></p>
        <p>${getLang() === 'de' ? 'Gegraben' : 'Dug'}: <b>${nf(st.dugKg)} kg</b> · ${getLang() === 'de' ? 'Verkauft' : 'Sold'}: <b>${nf(st.soldKg)} kg</b></p>
        <p>${getLang() === 'de' ? 'Verdient' : 'Earned'}: <b>${eur(st.earned)}</b> · ${getLang() === 'de' ? 'Materialien entdeckt' : 'Materials found'}: <b>${Object.keys(st.found || {}).length}</b></p>`));
      const btns = h('div', 'menubtns'); const x = h('button', 'buy big', t('keepPlaying')); x.onclick = () => this.close(); btns.appendChild(x);
      if (this.onPrestige) { const y = h('button', 'buy big', getLang() === 'de' ? 'Neu beginnen mit Bonus …' : 'Start over with bonus …'); y.onclick = () => { this.onClose = null; this.onPrestige(); }; btns.appendChild(y); }
      b.appendChild(btns);
    }, onClose);
  }

  // settings form (pause menu and main menu): cb.settingsChanged(key), optional cb.input for key bindings, optional cb.refresh()
  settingsEl(cb) {
    const st = this.settings;
        const f = h('div', 'settings');
        f.innerHTML = `
          <h3>${t('settings')}</h3>
          <label>${t('sensitivity')} <input type="range" min="0.3" max="3" step="0.05" value="${st.sens}" data-k="sens"></label>
          <label>${t('viewSetting')} <select data-k="view"><option value="fp" ${st.view !== 'tp' ? 'selected' : ''}>${t('viewFp')}</option><option value="tp" ${st.view === 'tp' ? 'selected' : ''}>${t('viewTp')}</option></select></label>
          <label>${t('fovSetting')} <span class="fovv">${Math.round(st.fov || 60)}°</span> <input type="range" min="45" max="85" step="1" value="${st.fov || 60}" data-k="fov"></label>
          <label class="chk"><input type="checkbox" ${st.invertY ? 'checked' : ''} data-k="invertY"> ${t('invertY')}</label>
          <label class="chk"><input type="checkbox" ${st.shake !== false ? 'checked' : ''} data-k="shake"> ${t('shakeSetting')}</label>
          <label class="chk"><input type="checkbox" ${st.stones !== false ? 'checked' : ''} data-k="stones"> ${t('stonesSetting')}</label>
          <label>${t('graphics')} <select data-k="quality">${['ultra', 'hoch', 'mittel', 'niedrig'].map((q) => `<option value="${q}" ${st.quality === q ? 'selected' : ''}>${t(q)}</option>`).join('')}</select></label>
          <label class="chk"><input type="checkbox" ${st.meadow !== false ? 'checked' : ''} data-k="meadow"> ${t('meadowSetting')}</label>
          <label class="chk"><input type="checkbox" ${st.shadows !== false ? 'checked' : ''} data-k="shadows"> ${t('shadowSetting')}</label>
          <label class="chk"><input type="checkbox" ${st.weather !== false ? 'checked' : ''} data-k="weather"> ${t('weatherSetting')}</label>
          <label class="chk"><input type="checkbox" ${st.dynRes ? 'checked' : ''} data-k="dynRes"> ${t('dynRes')}</label>
          <label>${t('uiSize')} <select data-k="uiScale">${UI_SIZES.map((v) => `<option value="${v}" ${Math.abs((+st.uiScale || 1) - v) < 0.01 ? 'selected' : ''}>${Math.round(v * 100)} %</option>`).join('')}</select></label>
          <label>${t('volume')} <input type="range" min="0" max="1" step="0.05" value="${st.volume}" data-k="volume"></label>
          <label class="chk"><input type="checkbox" ${st.sfx !== false ? 'checked' : ''} data-k="sfx"> ${t('sfxSetting')}</label>
          <label class="chk"><input type="checkbox" ${st.music !== false ? 'checked' : ''} data-k="music"> ${t('musicSetting')}</label>
          <label class="chk"><input type="checkbox" ${st.menuWorld !== false ? 'checked' : ''} data-k="menuWorld"> ${t('menuWorld')}</label>
        <label class="chk"><input type="checkbox" ${st.showFps ? 'checked' : ''} data-k="showFps"> ${t('showFps')}</label>
          <label class="chk"><input type="checkbox" ${st.tips ? 'checked' : ''} data-k="tips"> ${t('tipsSetting')}</label>
          <label class="chk"><input type="checkbox" ${st.tutorial ? 'checked' : ''} data-k="tutorial"> ${t('tutorial')}</label>
          <label>${t('language')} <select data-k="lang"><option value="de" ${getLang() === 'de' ? 'selected' : ''}>Deutsch</option><option value="en" ${getLang() === 'en' ? 'selected' : ''}>English</option></select></label>
          <p class="controls">${t('controls')}</p>`;
        // key bindings: click a key, press the new one (a key used elsewhere is swapped)
        if (cb.input) {
          const kb = h('div', 'keybinds'); kb.innerHTML = `<h3>${t('keysTitle')}</h3>`;
          const grid = h('div', 'kbgrid');
          for (const a of BINDING_ORDER) {
            const row = h('div', 'kbrow'); row.innerHTML = `<span>${t('act_' + a)}</span>`;
            const b = h('button', 'buy sm ghost', cb.input.key(a));
            b.onclick = () => {
              b.textContent = t('pressKey'); b.classList.add('wait');
              cb.input.capture = (code) => { if (code !== 'Escape' && !/^F([1-9]|1[0-2])$/.test(code)) cb.input.rebind(a, code); this.refresh(); };
            };
            row.appendChild(b); grid.appendChild(row);
          }
          kb.appendChild(grid);
          const rs = h('button', 'buy sm ghost', t('keysReset')); rs.onclick = () => { cb.input.resetBindings(); this.refresh(); }; kb.appendChild(rs);
          f.appendChild(kb);
        }
        { // controller layout (0.5.117)
        const de = getLang() !== 'en';
        const cp = h('div', 'keybinds');
        const PN = { primary: ['Graben / Hauptaktion', 'Dig / main action'], action2: ['Zweite Aktion / abbrechen', 'Secondary / cancel'], jump: ['Springen', 'Jump'], crouch: ['Ducken', 'Crouch'], interact: ['Benutzen', 'Interact'], container: ['Eimer/Werkzeug nehmen, abstellen', 'Pick up / put down bucket or tool'], toolPrev: ['Voriges Werkzeug', 'Previous tool'], toolNext: ['Nächstes Werkzeug', 'Next tool'], sprint: ['Sprint (an/aus)', 'Sprint (toggle)'], map: ['Karte', 'Map'], lamp: ['Lampe', 'Lamp'], pickup: ['Aufheben', 'Pick up'], build: ['Baumodus', 'Build mode'], rotate: ['Schubkarre/Lore greifen, Drehen', 'Hold barrow/cart, rotate'] };
        const sl = (k, lo, hi, st, v, name) => `<label>${name} <span class="${k}v">${(+v).toFixed(2)}</span> <input type="range" min="${lo}" max="${hi}" step="${st}" value="${v}" data-k="${k}"></label>`;
        cp.innerHTML = `<h3>🎮 Controller</h3>
          ${sl('padSens', 0.3, 3, 0.05, st.padSens || 1, de ? 'Stick-Empfindlichkeit' : 'Stick sensitivity')}
          ${sl('padDead', 0.05, 0.4, 0.01, st.padDead || 0.18, de ? 'Totzone (Stick-Drift)' : 'Dead zone (stick drift)')}
          <div style="font-size:12px;opacity:.8;line-height:1.5;margin:4px 0">${de ? 'Wird automatisch erkannt (Xbox, PlayStation, Switch Pro). PlayStation: ✕ ○ □ △ = A B X Y. Fest: linker Stick gehen, rechter Stick umsehen, Start Pause, Back Übersicht, Back + Steuerkreuz ⮝ Geologe / ⮟ Handbuch / ⮜ Verschieben / ⮞ Ansicht. Menüs: Steuerkreuz bewegt, A bestätigt, B zurück, LB/RB Reiter im Laden.' : 'Detected automatically (Xbox, PlayStation, Switch Pro). PlayStation: ✕ ○ □ △ = A B X Y. Fixed: left stick move, right stick look, Start pause, Back overview, Back + D-pad ⮝ geologist / ⮟ handbook / ⮜ move / ⮞ view. Menus: D-pad moves, A confirms, B back, LB/RB shop tabs.'}</div>`;
        if (cb.input) {
          const pg = h('div', 'kbgrid');
          for (const a of PAD_ORDER) {
            const row = h('div', 'kbrow'); row.innerHTML = `<span>${PN[a][de ? 0 : 1]}</span>`;
            const bt = h('button', 'buy sm ghost', PAD_BUTTONS[cb.input.padBind[a]]);
            bt.onclick = () => {
              bt.textContent = de ? 'Taste drücken …' : 'press a button …'; bt.classList.add('wait');
              cb.input.padCapture = (i) => { if (i !== null) cb.input.padRebind(a, i); this.refresh(); };
            };
            row.appendChild(bt); pg.appendChild(row);
          }
          cp.appendChild(pg);
          const rs = h('button', 'buy sm ghost', de ? 'Controller zurücksetzen' : 'Reset controller'); rs.onclick = () => { cb.input.resetPad(); this.refresh(); }; cp.appendChild(rs);
        }
        f.appendChild(cp);
      }
      f.querySelectorAll('[data-k]').forEach((inp) => {
          inp.onchange = inp.oninput = () => {
            const k = inp.dataset.k;
            st[k] = inp.type === 'checkbox' ? inp.checked : inp.type === 'range' ? parseFloat(inp.value) : inp.value;
            st.save(); if (k === 'uiScale') applyZoom(st.uiScale); cb.settingsChanged(k);
            if (k === 'fov') { const sp = inp.parentElement.querySelector('.fovv'); if (sp) sp.textContent = Math.round(st.fov) + '°'; }
          if (k === 'padSens' || k === 'padDead') { const sp = inp.parentElement.querySelector('.' + k + 'v'); if (sp) sp.textContent = (+st[k]).toFixed(2); }
            if (k === 'lang') { setLang(st.lang); this.refresh(); }
          };
        });
    return f;
  }
  // controller navigation of the interface (0.5.117): a = up/down/left/right/ok/back/start/lb/rb
  padNav(a) {
    const pn = this.panel; if (!pn) return;
    if (pn.kind === 'click') { if (a === 'ok' || a === 'start') pn.el.click(); return; }
    const key = (code) => { const ev = new KeyboardEvent('keydown', { code, key: code, bubbles: true, cancelable: true }); ev.__pad = true; window.dispatchEvent(ev); };
    if (pn.kind === 'shop') {
      if (a === 'back' || a === 'start') { this.close(); return; }
      if (a === 'ok') return key('Enter');
      if (a === 'lb' || a === 'rb') {
        const order = this._tabKeys || [], i = Math.max(0, order.indexOf(this._tabCur));
        return key('Digit' + (((i + (a === 'rb' ? 1 : order.length - 1)) % order.length) + 1));
      }
      return key({ up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }[a]);
    }
    if (a === 'back' || a === 'start') {
      const bk = pn.el.querySelector('.sback'); if (bk) { bk.click(); return; }
      if (pn.kind !== 'start') this.close();
      return;
    }
    if (a === 'lb' || a === 'rb') return;
    const els = [...pn.el.querySelectorAll('button, input, select')].filter((e) => !e.disabled && e.type !== 'hidden' && e.type !== 'file' && e.getClientRects().length);
    if (!els.length) return;
    const cur = els.includes(document.activeElement) ? document.activeElement : null;
    if (!cur) { if (a !== 'ok') (els.find((e) => e.classList.contains('cont') || e.classList.contains('newg')) || els[0]).focus(); return; }
    if (a === 'ok') { if (cur.tagName === 'BUTTON' || cur.type === 'checkbox') cur.click(); return; }
    if ((a === 'left' || a === 'right') && (cur.type === 'range' || cur.tagName === 'SELECT')) {
      const d = a === 'right' ? 1 : -1;
      if (cur.type === 'range') { const st = parseFloat(cur.step) || 1; cur.value = Math.max(+cur.min, Math.min(+cur.max, +cur.value + d * st * Math.max(1, Math.round((cur.max - cur.min) / st / 20)))); }
      else cur.selectedIndex = Math.max(0, Math.min(cur.options.length - 1, cur.selectedIndex + d));
      cur.dispatchEvent(new Event('input', { bubbles: true })); cur.dispatchEvent(new Event('change', { bubbles: true })); return;
    }
    const r0 = cur.getBoundingClientRect(), cx = r0.left + r0.width / 2, cy = r0.top + r0.height / 2;
    let best = null, bs = Infinity;
    for (const e of els) {
      if (e === cur) continue;
      const r = e.getBoundingClientRect(), dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy;
      const along = a === 'up' ? -dy : a === 'down' ? dy : a === 'left' ? -dx : dx, perp = (a === 'up' || a === 'down') ? Math.abs(dx) : Math.abs(dy);
      if (along < 4) continue;
      const sc = along + perp * 2.2; if (sc < bs) { bs = sc; best = e; }
    }
    if (best) { best.focus(); best.scrollIntoView && best.scrollIntoView({ block: 'nearest' }); }
  }
  achList(A) {
    const de = getLang() !== 'en', L = de ? 'de' : 'en';
    const wrap = h('div', 'achwrap');
    const n = ACHIEVEMENTS.filter((a) => A[a.id]).length, pct = Math.round(100 * n / ACHIEVEMENTS.length);
    const top = h('div', 'achtop');
    top.innerHTML = `<div class="achsum"><b>${n} / ${ACHIEVEMENTS.length}</b> <span>${pct} %</span></div><div class="achbar"><i style="width:${pct}%"></i></div>`;
    wrap.appendChild(top);
    const list = h('div', 'achlist');
    for (const tier of TIERS) {
      const items = ACH_SORTED.filter((a) => a.tier === tier.id); if (!items.length) continue;
      const got = items.filter((a) => A[a.id]).length;
      list.appendChild(h('div', 'achhead t' + tier.id, `${tier.icon} ${tier[L]} <em>${got} / ${items.length}</em>`));
      for (const a of items) {
        const done = !!A[a.id], hid = a.hidden && !done;
        const row = h('div', 'achrow t' + a.tier + (done ? ' got' : ''));
        const rw = (a.money ? '+' + a.money.toLocaleString('de-DE') + ' €' : '') + (a.shards ? ' +' + a.shards + ' ' + t('shards') : '');
        const cat = CATS[a.cat];
        row.innerHTML = `<span class="achic" title="${cat ? cat[L] : ''}">${hid ? '❔' : cat ? cat.icon : '🏆'}</span>
          <span class="achtx"><b>${hid ? '???' : a.name[L]}</b><small>${hid ? t('achHidden') : a.desc[L]}</small></span>
          <span class="achrw">${done ? '✔' : '🔒'}<i>${hid ? '' : rw}</i></span>`;
        list.appendChild(row);
      }
    }
    wrap.appendChild(list); return wrap;
  }
  openFinds(game, back) {
    const de = getLang() !== 'en';
    this.openPanel('menu', '🏺 ' + t('fundTitle'), '', (b) => {
      const F = game.s.meta.finds || {};
      const render = () => {
        b.textContent = '';
        const seen = FINDS.filter((f) => F[f.id] && F[f.id].ever).length;
        b.appendChild(h('p', 'controls', `${seen} / ${FINDS.length} · ${t('fundHint')}`));
        const top = h('div', 'mmrow');
        const bd = h('button', 'buy ghost', t('fundDupes')); bd.onclick = () => { game.sellFinds('dupes'); render(); };
        const ba = h('button', 'buy ghost', t('fundAll')); ba.onclick = () => { game.sellFinds('all'); render(); };
        top.appendChild(bd); top.appendChild(ba); b.appendChild(top);
        const list = h('div', 'achlist');
        const eurs = (v) => v.toLocaleString('de-DE') + ' €';
        for (const f of [...FINDS].sort((a, c) => a.from - c.from)) {
          const e = F[f.id], got = !!(e && e.ever), R = RARITY[f.r], L = de ? 'de' : 'en';
          const row = h('div', 'achrow fnd' + (got ? ' got' : ''));
          const meta = `${R.name[L]} · ${t('fundDepth')} ${f.from}–${f.to} m`;
          row.innerHTML = got
            ? `<span class="achic">${f.ic}</span><span class="achtx"><b style="color:${R.color}">${f.name[L]}</b><small>${f.text[L]}</small><small class="fmeta">${meta} · ${e.n > 0 ? e.n + '× ' + t('fundOwned') : t('fundSoldOut')}</small></span><span class="achrw"><i>${eurs(f.v)}</i></span>`
            : `<span class="achic">❔</span><span class="achtx"><b>???</b><small class="fmeta">${meta} · ${t('fundNone')}</small></span><span class="achrw"></span>`;
          if (got && e.n > 0) { const sb = h('button', 'buy sm ghost', t('fundSell')); sb.onclick = () => { game.sellFinds(f.id); render(); }; row.querySelector('.achrw').appendChild(sb); }
          list.appendChild(row);
        }
        // valuables: paid out at once, only a counter
        const W = game.s.meta.wert || {}, wn = WERT.reduce((a, w) => a + (W[w.id] || 0), 0);
        list.appendChild(h('div', 'achhead t2', `💰 ${t('wertTitle')} <em>${wn}×</em>`));
        list.appendChild(h('p', 'controls', t('wertHint')));
        for (const w of [...WERT].sort((a, c) => a.v - c.v)) {
          const n = W[w.id] || 0, R = RARITY[w.r], L = de ? 'de' : 'en';
          const row = h('div', 'achrow fnd' + (n ? ' got' : ''));
          row.innerHTML = `<span class="achic">${n ? w.ic : '❔'}</span><span class="achtx"><b style="color:${n ? R.color : 'inherit'}">${n ? w.name[L] : '???'}</b><small class="fmeta">${R.name[L]} · ${t('fundDepth')} ${w.from}–${w.to} m${n ? ' · ' + n + '× ' + t('wertFound') : ''}</small></span><span class="achrw"><i>${n ? eurs(w.v) : ''}</i></span>`;
          list.appendChild(row);
        }
        b.appendChild(list);
        const x = h('button', 'buy big ghost', t('back') || 'Zurück'); x.onclick = () => back(); b.appendChild(x);
      };
      render();
    }, () => {});
  }
  openAchievements(game, back) {
    this.openPanel('menu', '🏆 ' + t('achTitle'), '', (b) => {
      b.appendChild(this.achList(game.s.meta.ach || {}));
      const x = h('button', 'buy big ghost', t('back') || 'Zurück'); x.onclick = () => back(); b.appendChild(x);
    }, () => {});
  }
  openMenu(cb) {
    this.openPanel('menu', t('paused'), '', (b) => {
      const btns = h('div', 'menubtns');
      const mk = (txt, fn, cls = '') => { const x = h('button', 'buy big ' + cls, txt); x.onclick = fn; btns.appendChild(x); };
      mk(t('resume'), () => this.close());
      mk(t('save'), () => cb.save());
      b.appendChild(btns);
      // 0.5.126: secondary buttons in a tidy grid instead of one long row (main.js adds house / restart bonus here)
      const grid = h('div', 'menugrid');
      const mg = (txt, fn) => { const x = h('button', 'buy big ghost', txt); x.onclick = fn; grid.appendChild(x); };
      if (cb.game) mg('🏺 ' + t('fundTitle'), () => this.openFinds(cb.game, () => this.openMenu(cb)));
      if (cb.game) mg('🏆 ' + t('achTitle'), () => this.openAchievements(cb.game, () => this.openMenu(cb)));
      b.appendChild(grid);
      b.appendChild(h('div', 'menugrid tools'));
      b.appendChild(this.settingsEl(cb));
      const mm = h('div', 'menubtns'); const x = h('button', 'buy ghost', t('mainMenu')); x.onclick = () => cb.mainMenu(); mm.appendChild(x); b.appendChild(mm);
    }, cb.onClose);
  }
}
