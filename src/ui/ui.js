// DOM user interface: HUD, panels (shop, buyer), menus, toasts.
import { t, tn, setLang, getLang } from './i18n.js';
import { icon } from './icons.js';
import { VERSION } from '../version.js';
import { TOOLS, CONTAINERS, SKILLS, MATERIALS, GEAR, PLACEABLES, skillPrice, PERKS, PRESTIGE_DEPTH } from '../data/catalog.js';
import { prestigeDraft, buyPerk } from '../game/game.js';

const $ = (sel, el = document) => el.querySelector(sel);
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
export const eur = (v) => (Math.round(v * 100) / 100).toLocaleString(getLang() === 'de' ? 'de-DE' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
export const kg = (v) => (Math.round(v * 100) / 100).toLocaleString(getLang() === 'de' ? 'de-DE' : 'en-US', { minimumFractionDigits: 1, maximumFractionDigits: 2 }) + ' kg';

export class UI {
  constructor(root, settings) {
    this.root = root; this.settings = settings; this.panel = null; this.onClose = null;
    root.innerHTML = `
      <div id="hud" class="hidden">
        <div class="hud-tl"><div class="mine-name"></div><div class="money"></div></div>
        <div class="hud-tr"><div class="clock"></div><div class="depth"></div></div>
        <div id="tutorial" class="hidden"></div>
        <div class="crosshair"><span></span></div>
        <div id="target"></div>
        <div id="prompt" class="hidden"></div>
        <div id="buildbar" class="hidden"></div>
        <div class="hud-bottom">
          <div class="toolcard"><div class="ticon"></div><div><div class="tname"></div><div class="tsub"></div></div></div>
          <div class="bars">
            <div class="bar carry"><label></label><div><i></i></div></div>
            <div class="bar stamina"><label></label><div><i></i></div></div>
            <div class="bar health"><label></label><div><i></i></div></div>
          </div>
        </div>
        <div id="fps" class="hidden"></div>
      </div>
      <div id="toasts"></div>
      <div id="overlay" class="hidden"></div>`;
    this.hud = $('#hud', root); this.overlay = $('#overlay', root);
  }

  showHUD(v) { this.hud.classList.toggle('hidden', !v); }

  updateHUD(d) {
    $('.mine-name', this.hud).textContent = d.name;
    $('.money', this.hud).textContent = eur(d.money);
    const hh = Math.floor(d.minute / 60), mm = Math.floor(d.minute % 60);
    $('.clock', this.hud).innerHTML = `<b>${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}</b> · ${t('day')} ${d.day}`;
    $('.depth', this.hud).textContent = `${t('depth')} ${d.depth.toFixed(1).replace('.', getLang() === 'de' ? ',' : '.')} m${d.region ? ' · ' + d.region : ''}`;
    if (this._tool !== d.tool.id) { this._tool = d.tool.id; $('.ticon', this.hud).innerHTML = icon(d.tool.id); $('.tname', this.hud).textContent = tn(d.tool.name); }
    $('.tsub', this.hud).textContent = `${tn(d.container.name)} · ${d.tool.kg.toLocaleString(getLang() === 'de' ? 'de-DE' : 'en-US')} ${t('perDig')}`;
    const bar = (cls, label, v, max, txt) => { const b = $('.bar.' + cls, this.hud); $('label', b).textContent = `${label} ${txt}`; $('i', b).style.width = Math.max(0, Math.min(100, v / max * 100)) + '%'; };
    bar('carry', t('carry'), d.carried, d.capacity, `${kg(d.carried)} / ${kg(d.capacity)}`);
    bar('stamina', t('stamina'), d.stamina, d.maxStamina, '');
    bar('health', t('health'), d.health, 100, '');
    $('.bar.carry', this.hud).classList.toggle('full', d.carried >= d.capacity - 0.001);
  }

  target(text, ok) { const e = $('#target', this.hud); e.textContent = text || ''; e.className = ok === false ? 'bad' : ''; $('.crosshair', this.hud).classList.toggle('active', ok === true); }
  // prompt(text) or prompt([[key, text], ...])
  prompt(p) {
    const e = $('#prompt', this.hud);
    const items = !p ? [] : Array.isArray(p) ? p.filter(Boolean) : [['E', p]];
    e.classList.toggle('hidden', !items.length);
    if (items.length) e.innerHTML = items.map(([k, x]) => `<span><kbd>${k}</kbd> ${x}</span>`).join('<span class="sep"></span>');
  }
  buildbar(html) { const e = $('#buildbar', this.hud); e.classList.toggle('hidden', !html); if (html) e.innerHTML = html; }
  tutorial(text) { const e = $('#tutorial', this.hud); e.classList.toggle('hidden', !text); if (text) e.textContent = text; }
  fps(v, show) { const e = $('#fps', this.hud); e.classList.toggle('hidden', !show); if (show) e.textContent = v; }

  toast(msg, kind = '') {
    if (!msg) return;
    const box = $('#toasts', this.root);
    if (this._lastToast === msg && performance.now() - this._lastToastT < 1200) return;
    this._lastToast = msg; this._lastToastT = performance.now();
    const e = h('div', 'toast ' + kind, msg); box.appendChild(e);
    setTimeout(() => e.classList.add('out'), 2600); setTimeout(() => e.remove(), 3100);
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

  openShop(game, act, onClose) {
    let tab = this._shopTab || 'tools';
    const s = game.s;
    this.openPanel('shop', t('shop'), game.isOpen() ? t('open') : t('closedNow'), (b) => {
      const tabs = h('div', 'tabs');
      for (const k of ['tools', 'transport', 'build', 'skills']) {
        const btn = h('button', k === tab ? 'on' : '', t(k));
        btn.onclick = () => { tab = this._shopTab = k; this.refresh(); };
        tabs.appendChild(btn);
      }
      b.appendChild(tabs);
      const money = h('div', 'wallet', `${t('money')}: <b>${eur(s.money)}</b>`); b.appendChild(money);
      const list = h('div', 'items'); b.appendChild(list);
      const row = (id, name, stats, priceTxt, btnTxt, enabled, onClick, owned) => {
        const r = h('div', 'item' + (owned ? ' owned' : ''));
        r.innerHTML = `<div class="ico">${icon(id)}</div><div class="info"><div class="nm">${name}</div><div class="st">${stats}</div></div><div class="pr">${priceTxt}</div>`;
        const bt = h('button', 'buy', btnTxt); bt.disabled = !enabled; bt.onclick = onClick; r.appendChild(bt);
        list.appendChild(r);
      };
      if (tab === 'tools') {
        for (const it of TOOLS) {
          const own = s.tools.includes(it.id);
          const found = s.stats.found || {};
          const hard = Object.entries(MATERIALS).filter(([k, m]) => m.hardness <= it.hard && m.hardness < 99 && (m.hardness === it.hard || ['erde', 'lehm', 'feldstein'].includes(k)) && (['erde', 'lehm', 'feldstein'].includes(k) || found[k] || m.hardness === it.hard)).map(([, m]) => tn(m.name)).slice(0, 5).join(', ');
          const stats = `${it.power ? '⚡ ' + (it.kw || 5) + ' kW · ' : ''}${it.kg.toLocaleString(getLang() === 'de' ? 'de-DE' : 'en-US')} ${t('perDig')} · ${t('hardness')} ${it.hard} (${hard}) · ${t('reach')} ${it.reach} m`;
          if (own) row(it.id, tn(it.name), stats, '', s.tool === it.id ? t('equipped') : t('equip'), s.tool !== it.id, () => act({ type: 'equip', id: it.id }), true);
          else row(it.id, tn(it.name), stats, eur(it.price), t('buy'), s.money >= it.price && game.isOpen(), () => act({ type: 'buyTool', id: it.id }));
        }
        for (const g of GEAR) {
          const own = s.gear.includes(g.id);
          const locked = g.requires && !s.gear.includes(g.requires);
          if (locked && !own && GEAR.find((x) => x.id === g.requires && x.requires && !s.gear.includes(x.requires))) continue; // show only the next step
          const desc = tn(g.desc) + (locked ? ` · ${t('requiresPrev')}` : '');
          row(g.id, tn(g.name), desc, own ? '' : eur(g.price), own ? t('owned') : t('buy'), !own && !locked && s.money >= g.price && game.isOpen(), () => act({ type: 'buyGear', id: g.id }), own);
        }
      } else if (tab === 'build') {
        for (const it of PLACEABLES) {
          const n = s.items[it.id] || 0;
          row(it.id, `${tn(it.name)} <span class="lvl">${t('inStock')}: ${n}</span>`, tn(it.desc), eur(it.price), t('buy'), s.money >= it.price && game.isOpen(), () => act({ type: 'buyItem', id: it.id }));
        }
        list.appendChild(h('div', 'hint', t('buildHelp')));
      } else if (tab === 'transport') {
        for (const it of CONTAINERS) {
          const own = s.containers.includes(it.id);
          row(it.id, tn(it.name), `${t('capacity')} ${kg(it.cap)}`, own ? '' : eur(it.price), own ? t('owned') : t('buy'), !own && s.money >= it.price && game.isOpen(), () => act({ type: 'buyContainer', id: it.id }), own);
        }
        list.appendChild(h('div', 'hint', getLang() === 'de' ? 'Größere Schubkarren tragen mehr, sind aber langsamer. Fahrzeuge und Förderbänder folgen später.' : 'Bigger wheelbarrows carry more but are slower. Vehicles and conveyors follow later.'));
      } else {
        for (const sk of SKILLS) {
          const lvl = s.skills[sk.id] || 0, maxed = lvl >= sk.max, p = skillPrice(sk, lvl);
          row(sk.id, `${tn(sk.name)} <span class="lvl">${t('level')} ${lvl}/${sk.max}</span>`, tn(sk.desc), maxed ? '' : eur(p), maxed ? t('max') : t('buy'), !maxed && s.money >= p && game.isOpen(), () => act({ type: 'buySkill', id: sk.id }));
        }
      }
    }, onClose);
  }

  openBuyer(game, act, onClose, nearFn) {
    this.openPanel('buyer', t('buyer'), game.isOpen() ? t('open') : t('closedNow'), (b) => {
      const sum = {};
      for (const L of game.sellLoads(nearFn ? nearFn() : [])) for (const m in L) sum[m] = (sum[m] || 0) + L[m];
      const mats = Object.keys(sum).filter((m) => sum[m] > 0);
      if (!mats.length) { b.appendChild(h('p', 'empty', t('nothingCarried'))); }
      let total = 0;
      const list = h('div', 'items'); b.appendChild(list);
      for (const m of mats) {
        const p = game.sellPrice(m), sub = sum[m] * p; total += sub;
        const r = h('div', 'item');
        r.innerHTML = `<div class="ico">${icon(m)}</div><div class="info"><div class="nm">${tn(MATERIALS[m].name)}</div><div class="st">${kg(sum[m])} × ${p.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 3 })} ${t('pricePerKg')}</div></div><div class="pr">${eur(sub)}</div>`;
        list.appendChild(r);
      }
      const prices = h('div', 'prices', Object.keys(MATERIALS).filter((m) => MATERIALS[m].price > 0 && (['erde', 'lehm', 'feldstein'].includes(m) || (game.s.stats.found || {})[m])).map((m) => `${tn(MATERIALS[m].name)} ${game.sellPrice(m).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 3 })} €/kg`).join(' · '));
      b.appendChild(prices);
      const foot = h('div', 'foot');
      foot.innerHTML = `<div>${t('total')}: <b>${eur(total)}</b></div>`;
      const bt = h('button', 'buy big', t('sellAll')); bt.disabled = !mats.length || !game.isOpen(); bt.onclick = () => act({ type: 'sell' });
      foot.appendChild(bt); b.appendChild(foot);
    }, onClose);
  }

  // ---------- menus ----------
  // start screen: 3 save slots (load / new / export / delete), import from file
  showStart(slots, last, cb) {
    const de = getLang() === 'de';
    this.overlay.innerHTML = '';
    const p = h('div', 'start');
    const lastOk = slots[last - 1] ? last : slots.findIndex(Boolean) + 1;
    const nf = (v) => Math.round(v).toLocaleString(de ? 'de-DE' : 'en-US');
    const row = (sl, i) => {
      const n = i + 1;
      if (!sl) return `<div class="slot empty" data-n="${n}"><div class="sn">${de ? 'Platz' : 'Slot'} ${n}</div><div class="si">${de ? 'leer' : 'empty'}</div><div class="sb"><button class="buy sm snew" data-n="${n}">${de ? 'Neues Spiel' : 'New game'}</button><button class="buy sm ghost simp" data-n="${n}">${de ? 'Importieren' : 'Import'}</button></div></div>`;
      return `<div class="slot" data-n="${n}"><div class="sn">${de ? 'Platz' : 'Slot'} ${n}: <b>${sl.name}</b></div>
        <div class="si">${t('day')} ${sl.day} · ${eur(sl.money)} · ${nf(sl.depth)} m${sl.runs > 1 ? ` · ${de ? 'Durchgang' : 'Run'} ${sl.runs}` : ''}</div>
        <div class="sb"><button class="buy sm sload" data-n="${n}">${de ? 'Laden' : 'Load'}</button><button class="buy sm ghost sexp" data-n="${n}">${de ? 'Exportieren' : 'Export'}</button><button class="buy sm ghost simp" data-n="${n}">${de ? 'Importieren' : 'Import'}</button><button class="buy sm ghost sdel" data-n="${n}">${de ? 'Löschen' : 'Delete'}</button></div></div>`;
    };
    p.innerHTML = `
      <div class="logo"><div class="l1">DOWN TO THE</div><div class="l2">CORE</div><div class="ver">${t('version')} ${VERSION}</div></div>
      <div class="startbox">
        ${lastOk ? `<button class="buy big cont">${t('continue')}</button><div class="saveinfo">${slots[lastOk - 1].name} · ${t('day')} ${slots[lastOk - 1].day} · ${eur(slots[lastOk - 1].money)}</div>` : ''}
        <label>${t('mineName')}<input class="mn" maxlength="28" value="" placeholder="${de ? 'Meine Mine' : 'My Mine'}"></label>
        <button class="buy big newg">${t('newGame')}</button>
        <div class="slots">${slots.map(row).join('')}</div>
        <input type="file" class="impfile" accept=".json,application/json" hidden>
        <div class="langs"><button data-l="de">Deutsch</button><button data-l="en">English</button></div>
        <p class="controls">${t('controls')}</p>
        <p class="note">${t('note')}</p>
      </div>`;
    this.overlay.appendChild(p); this.overlay.classList.remove('hidden');
    this.panel = { kind: 'start', el: p, rebuild() {} };
    const leave = () => { this.panel = null; this.overlay.classList.add('hidden'); };
    const name = () => $('.mn', p).value.trim() || (de ? 'Meine Mine' : 'My Mine');
    if (lastOk) $('.cont', p).onclick = () => { leave(); cb.load(lastOk); };
    // "new game": first free slot, otherwise overwrite the last used one after asking
    $('.newg', p).onclick = () => {
      let n = slots.findIndex((x) => !x) + 1;
      if (!n) { n = lastOk || 1; if (!confirm(t('overwrite'))) return; }
      leave(); cb.newGame(n, name());
    };
    p.querySelectorAll('.snew').forEach((b) => { b.onclick = () => { leave(); cb.newGame(+b.dataset.n, name()); }; });
    p.querySelectorAll('.sload').forEach((b) => { b.onclick = () => { leave(); cb.load(+b.dataset.n); }; });
    p.querySelectorAll('.sexp').forEach((b) => { b.onclick = () => cb.exp(+b.dataset.n); });
    p.querySelectorAll('.sdel').forEach((b) => { b.onclick = () => { if (confirm(de ? `Spielstand in Platz ${b.dataset.n} wirklich löschen?` : `Really delete the save in slot ${b.dataset.n}?`)) cb.del(+b.dataset.n); }; });
    const fi = $('.impfile', p); let impN = 1;
    p.querySelectorAll('.simp').forEach((b) => { b.onclick = () => { impN = +b.dataset.n; if (slots[impN - 1] && !confirm(t('overwrite'))) return; fi.value = ''; fi.click(); }; });
    fi.onchange = () => { if (fi.files[0]) cb.imp(fi.files[0], impN); };
    p.querySelectorAll('.langs button').forEach((b) => { b.classList.toggle('on', b.dataset.l === getLang()); b.onclick = () => { setLang(b.dataset.l); this.settings.lang = b.dataset.l; this.settings.save(); this.showStart(slots, last, cb); }; });
  }

  showClickToPlay(onClick) {
    this.overlay.innerHTML = '';
    const p = h('div', 'clickplay', `<div>${t('clickToPlay')}</div>`);
    p.onclick = onClick;
    this.overlay.appendChild(p); this.overlay.classList.remove('hidden');
    this.panel = { kind: 'click', el: p, rebuild() {} };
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

  // end of the game: stats + keep playing
  victory(s, onClose) {
    if (document.pointerLockElement) document.exitPointerLock();
    this.openPanel('victory', t('victoryTitle'), t('victoryText'), (b) => {
      const st = s.stats, nf = (v) => Math.round(v).toLocaleString(getLang() === 'de' ? 'de-DE' : 'en-US');
      b.appendChild(h('div', 'settings', `
        <h3>${s.name}</h3>
        <p>${t('day')}: <b>${s.day}</b> · ${t('depth')}: <b>${nf(st.maxDepth || 0)} m</b></p>
        <p>${getLang() === 'de' ? 'Gegraben' : 'Dug'}: <b>${nf(st.dugKg)} kg</b> · ${getLang() === 'de' ? 'Verkauft' : 'Sold'}: <b>${nf(st.soldKg)} kg</b></p>
        <p>${getLang() === 'de' ? 'Verdient' : 'Earned'}: <b>${eur(st.earned)}</b> · ${getLang() === 'de' ? 'Materialien entdeckt' : 'Materials found'}: <b>${Object.keys(st.found || {}).length}</b></p>`));
      const btns = h('div', 'menubtns'); const x = h('button', 'buy big', t('keepPlaying')); x.onclick = () => this.close(); btns.appendChild(x);
      if (this.onPrestige) { const y = h('button', 'buy big', getLang() === 'de' ? 'Neu beginnen mit Bonus …' : 'Start over with bonus …'); y.onclick = () => { this.onClose = null; this.onPrestige(); }; btns.appendChild(y); }
      b.appendChild(btns);
    }, onClose);
  }

  openMenu(cb) {
    const st = this.settings;
    this.openPanel('menu', t('paused'), '', (b) => {
      const btns = h('div', 'menubtns');
      const mk = (txt, fn, cls = '') => { const x = h('button', 'buy big ' + cls, txt); x.onclick = fn; btns.appendChild(x); };
      mk(t('resume'), () => this.close());
      mk(t('save'), () => cb.save());
      b.appendChild(btns);
      const f = h('div', 'settings');
      f.innerHTML = `
        <h3>${t('settings')}</h3>
        <label>${t('sensitivity')} <input type="range" min="0.3" max="3" step="0.05" value="${st.sens}" data-k="sens"></label>
        <label class="chk"><input type="checkbox" ${st.invertY ? 'checked' : ''} data-k="invertY"> ${t('invertY')}</label>
        <label>${t('graphics')} <select data-k="quality">${['ultra', 'hoch', 'mittel', 'niedrig'].map((q) => `<option value="${q}" ${st.quality === q ? 'selected' : ''}>${t(q)}</option>`).join('')}</select></label>
        <label class="chk"><input type="checkbox" ${st.dynRes ? 'checked' : ''} data-k="dynRes"> ${t('dynRes')}</label>
        <label>${t('volume')} <input type="range" min="0" max="1" step="0.05" value="${st.volume}" data-k="volume"></label>
        <label class="chk"><input type="checkbox" ${st.showFps ? 'checked' : ''} data-k="showFps"> ${t('showFps')}</label>
        <label class="chk"><input type="checkbox" ${st.tutorial ? 'checked' : ''} data-k="tutorial"> ${t('tutorial')}</label>
        <label>${t('language')} <select data-k="lang"><option value="de" ${getLang() === 'de' ? 'selected' : ''}>Deutsch</option><option value="en" ${getLang() === 'en' ? 'selected' : ''}>English</option></select></label>
        <p class="controls">${t('controls')}</p>`;
      f.querySelectorAll('[data-k]').forEach((inp) => {
        inp.onchange = inp.oninput = () => {
          const k = inp.dataset.k;
          st[k] = inp.type === 'checkbox' ? inp.checked : inp.type === 'range' ? parseFloat(inp.value) : inp.value;
          st.save(); cb.settingsChanged(k);
          if (k === 'lang') { setLang(st.lang); this.refresh(); }
        };
      });
      b.appendChild(f);
      const mm = h('div', 'menubtns'); const x = h('button', 'buy ghost', t('mainMenu')); x.onclick = () => cb.mainMenu(); mm.appendChild(x); b.appendChild(mm);
    }, cb.onClose);
  }
}
