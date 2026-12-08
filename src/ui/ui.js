// DOM user interface: HUD, panels (shop, buyer), menus, toasts.
import { t, tn, setLang, getLang } from './i18n.js';
import { icon } from './icons.js';
import { VERSION } from '../version.js';
import { TOOLS, CONTAINERS, SKILLS, MATERIALS, GEAR, PLACEABLES, skillPrice, PERKS, PRESTIGE_DEPTH } from '../data/catalog.js';
import { prestigeDraft, buyPerk } from '../game/game.js';
import { BINDING_ORDER } from '../core/input.js';

const $ = (sel, el = document) => el.querySelector(sel);
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
export const eur = (v) => (Math.round(v * 100) / 100).toLocaleString(getLang() === 'de' ? 'de-DE' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
export const kg = (v) => (Math.round(v * 100) / 100).toLocaleString(getLang() === 'de' ? 'de-DE' : 'en-US', { minimumFractionDigits: 1, maximumFractionDigits: 2 }) + ' kg';

const fmtKgUi = (v) => (v >= 1000 ? (v / 1000).toLocaleString(getLang() === 'de' ? 'de-DE' : 'en-US', { maximumFractionDigits: 2 }) + ' t' : Math.round(v).toLocaleString(getLang() === 'de' ? 'de-DE' : 'en-US') + ' kg');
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
      <div id="tipcard" class="hidden"></div>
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
  hideTip() { const e = $('#tipcard', this.root); if (e) e.classList.add('hidden'); this._tipUntil = 0; }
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
          if (it.hidden) continue;
          const n = s.items[it.id] || 0, pk = it.pack || 1, pr = it.price * pk;
          const stock = it.unit === 'm' ? `${n.toLocaleString(getLang() === 'de' ? 'de-DE' : 'en-US', { maximumFractionDigits: 1 })} m` : n;
          const label = it.unit === 'm' ? `${tn(it.name)} · ${pk} m <span class="lvl">${t('inStock')}: ${stock} · ${eur(it.price)}/m</span>` : `${tn(it.name)} <span class="lvl">${t('inStock')}: ${stock}</span>`;
          row(it.id, label, tn(it.desc), eur(pr), t('buy'), s.money >= pr && game.isOpen(), () => act({ type: 'buyItem', id: it.id }));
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
      const od = h('div', 'ovsec'); od.innerHTML = `<h3>${getLang() === 'de' ? 'Aufträge' : 'Orders'}</h3>${this.ordersHtml(game)}`; b.appendChild(od);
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
      if (!sl) return `<div class="saveslot empty" data-n="${n}"><div class="sn">${de ? 'Platz' : 'Slot'} ${n}</div><div class="si">${de ? 'leer' : 'empty'}</div><div class="sb"><button class="buy sm snew" data-n="${n}">${de ? 'Neues Spiel' : 'New game'}</button><button class="buy sm ghost simp" data-n="${n}">${de ? 'Importieren' : 'Import'}</button></div></div>`;
      return `<div class="saveslot" data-n="${n}"><div class="sn">${de ? 'Platz' : 'Slot'} ${n}: <b>${sl.name}</b></div>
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
    if (!s.orders.length) return `<p class="empty">${de ? (s.day < 2 ? 'Ab Tag 2 bieten die Händler jeden Morgen neue Aufträge an.' : 'Gerade keine Aufträge – morgen früh gibt es neue.') : (s.day < 2 ? 'From day 2 the traders offer new orders every morning.' : 'No orders right now – new ones tomorrow morning.')}</p>`;
    return `<div class="orders">${s.orders.map((o) => {
      const left = o.until - s.day, pct = Math.round(o.done / o.kg * 100);
      return `<div class="order"><div class="ico">${icon(o.mat)}</div><div class="info"><div class="nm">${fmtKgUi(o.kg)} ${tn(MATERIALS[o.mat].name)} <span class="lvl">${left <= 0 ? (de ? 'heute letzter Tag' : 'last day today') : (de ? `noch ${left} Tag${left > 1 ? 'e' : ''}` : `${left} day${left > 1 ? 's' : ''} left`)}</span></div>
        <div class="pbar"><i style="width:${pct}%"></i></div><div class="st">${fmtKgUi(o.done)} / ${fmtKgUi(o.kg)} · ${de ? 'Bonus' : 'bonus'} <b>${eur(o.reward)}</b> ${de ? 'zusätzlich zum Verkaufspreis' : 'on top of the sale price'}</div></div></div>`;
    }).join('')}</div>`;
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
      sec(de ? 'Aufträge' : 'Orders', this.ordersHtml(game));
      sec(de ? 'Stromnetze' : 'Power grids', data.grids.length ? data.grids.map((g, i) => {
        const pct = g.cap > 0 ? Math.min(100, Math.round(g.used / g.cap * 100)) : 100;
        const src = [g.gens && `${g.gens}× ${de ? 'Generator' : 'generator'} (${nf(g.fuel)} kg ${de ? 'Kohle' : 'coal'})`, g.wind && `${g.wind}× ${de ? 'Windrad' : 'turbine'} (Wind ${g.windPct} %)`, g.geo && `${g.geo}× ${de ? 'Erdwärme' : 'geothermal'}`, g.batts && `${g.batts}× Akku${g.batt !== null ? ` ${Math.round(g.batt * 100)} %` : ''}`].filter(Boolean).join(' · ');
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
        <label>${t('viewSetting')} <select data-k="view"><option value="fp" ${st.view !== 'tp' ? 'selected' : ''}>${t('viewFp')}</option><option value="tp" ${st.view === 'tp' ? 'selected' : ''}>${t('viewTp')}</option></select></label>
        <label>${t('fovSetting')} <span class="fovv">${Math.round(st.fov || 60)}°</span> <input type="range" min="45" max="85" step="1" value="${st.fov || 60}" data-k="fov"></label>
        <label class="chk"><input type="checkbox" ${st.invertY ? 'checked' : ''} data-k="invertY"> ${t('invertY')}</label>
        <label>${t('graphics')} <select data-k="quality">${['ultra', 'hoch', 'mittel', 'niedrig'].map((q) => `<option value="${q}" ${st.quality === q ? 'selected' : ''}>${t(q)}</option>`).join('')}</select></label>
        <label class="chk"><input type="checkbox" ${st.dynRes ? 'checked' : ''} data-k="dynRes"> ${t('dynRes')}</label>
        <label>${t('volume')} <input type="range" min="0" max="1" step="0.05" value="${st.volume}" data-k="volume"></label>
        <label class="chk"><input type="checkbox" ${st.showFps ? 'checked' : ''} data-k="showFps"> ${t('showFps')}</label>
        <label class="chk"><input type="checkbox" ${st.caveins ? 'checked' : ''} data-k="caveins"> ${t('caveinsSetting')}</label>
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
      f.querySelectorAll('[data-k]').forEach((inp) => {
        inp.onchange = inp.oninput = () => {
          const k = inp.dataset.k;
          st[k] = inp.type === 'checkbox' ? inp.checked : inp.type === 'range' ? parseFloat(inp.value) : inp.value;
          st.save(); cb.settingsChanged(k);
          if (k === 'fov') { const sp = inp.parentElement.querySelector('.fovv'); if (sp) sp.textContent = Math.round(st.fov) + '°'; }
          if (k === 'lang') { setLang(st.lang); this.refresh(); }
        };
      });
      b.appendChild(f);
      const mm = h('div', 'menubtns'); const x = h('button', 'buy ghost', t('mainMenu')); x.onclick = () => cb.mainMenu(); mm.appendChild(x); b.appendChild(mm);
    }, cb.onClose);
  }
}
