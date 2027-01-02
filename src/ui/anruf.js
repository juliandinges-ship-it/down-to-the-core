// The call on the tablet (0.5.364): who is calling on the left, what she says and your answers on the right. You say your answer aloud before she replies (0.5.371).
import { t, tn, getLang } from './i18n.js';
import { CALLER } from '../data/anrufe.js';
import { voice } from '../core/audio.js';
const SPEED = 42, PAUSE = 0.35, READ = 0.9, LATE = 3; // letters per second without a recording · seconds between your line and hers: after a recording, without one · longest wait for a recording to load
const esc = (x) => x.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

// the small card while it rings. key: label of the tablet key, null = gone
export function ringCard(ui, key) {
  let e = ui.root.querySelector('#ringcard'); const want = key ? key + getLang() : '';
  if (!e) { if (!key) return; e = document.createElement('div'); e.id = 'ringcard'; e.setAttribute('role', 'status'); ui.root.appendChild(e); }
  if (ui._ring === want) return; ui._ring = want; e.hidden = !key; if (!key) return;
  e.innerHTML = `<span class="rp"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.6 10.8a15 15 0 006.600 6.600l2.200-2.200a1 1 0 011-.25 11.400 11.400 0 003.600.6 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.500a1 1 0 011 1 11.400 11.400 0 00.6 3.600 1 1 0 01-.25 1z"/></svg></span><span><b>${t('callRings').replace('{n}', CALLER.name)}</b><small>${tn(CALLER.from)}</small></span><span class="rk"><kbd>${key}</kbd>${t('callTake')}</span>`;
}

// api: { act(cmd) -> result, heard(), onClose(heard), icon(gift) }
export function openCall(ui, call, api) {
  const de = getLang() === 'de', calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  let id = 'a', said = '', done = false, timer = 0, heard = false, box = null, sound = null, got = '', run = 0, turn = 0, skip = null;
  const t0 = performance.now(), node = () => call.nodes[id], text = () => node()[de ? 'de' : 'en'];
  const $ = (q) => box.querySelector(q);
  const stop = () => { clearInterval(timer); timer = 0; if (sound) { sound.stop(); sound = null; } };
  const answers = () => {
    const L = node().ans || [{ de: 'Auflegen', en: 'Hang up', over: 1 }];
    $('.can').innerHTML = L.map((a, i) => `<button class="ca${a.over ? ' sback over' : ''}" data-i="${i}">${a.over ? '' : `<kbd>${i + 1}</kbd>`}${a.gift ? `<span class="im">${api.icon(a.gift)}</span>` : ''}<span>${a[de ? 'de' : 'en']}</span></button>`).join('');
    const f = $('.ca'); if (f) f.focus({ preventScroll: true });
  };
  // the whole line stands there at once (nothing jumps), the letters become visible one after the other
  const show = (n, x = text()) => { $('.csay').innerHTML = `${esc(x.slice(0, n))}<span class="off" aria-hidden="true">${esc(x.slice(n))}</span>`; };
  const finish = () => {
    if (done) return; done = true; clearInterval(timer); timer = 0; show(text().length); const nd = node();
    if (nd.hint) { $('.chint').innerHTML = tn(nd.hint); $('.chint').hidden = false; }
    if (!nd.ans) { heard = true; api.heard(); }
    answers(); if (!sound) box.classList.remove('talk');
  };
  const say = () => {
    stop(); done = false; skip = null; box.classList.remove('me'); const my = ++turn; let n = 0, last = performance.now(), v = SPEED;
    box.classList.add('talk'); $('.cme').innerHTML = said ? `<small>${t('callYou')}</small>${esc(said)}` : ''; $('.cgot').innerHTML = got; $('.cgot').hidden = !got; $('.chint').hidden = true; $('.can').innerHTML = ''; $('.live').textContent = text(); show(0);
    voice(de ? 'de' : 'en', `${call.id}_${id}`).then((q) => {
      if (!q) return; if (my !== turn || !box.isConnected) { q.stop(); return; }
      sound = q; v = Math.max(8, (text().length - n) / Math.max(0.5, q.dur)); q.ended.then(() => { if (sound === q) { sound = null; if (done) box.classList.remove('talk'); } });
    });
    if (calm) { finish(); return; }
    timer = setInterval(() => { const now = performance.now(); n += Math.min(0.25, (now - last) / 1000) * v; last = now; if (n >= text().length) finish(); else show(Math.floor(n)); }, 33);
  };
  // your own line, then `next`. A click or the space bar goes straight to her reply
  const tell = (line, file, next) => {
    stop(); done = false; const my = ++turn; let n = calm ? line.length : 0, last = performance.now(), v = SPEED, wait = 0, loading = true, rest = READ;
    skip = next; box.classList.remove('talk'); box.classList.add('me'); $('.cme').innerHTML = `<small>${t('callYou')}</small>`; $('.cgot').hidden = true; $('.chint').hidden = true; $('.can').innerHTML = ''; $('.live').textContent = line; show(n, line);
    voice(de ? 'spieler/de' : 'spieler/en', file).then((q) => {
      if (my !== turn || !box.isConnected) { if (q) q.stop(); return; } loading = false; if (!q) return;
      sound = q; rest = PAUSE; v = Math.max(8, (line.length - n) / Math.max(0.5, q.dur)); q.ended.then(() => { if (sound === q) sound = null; });
    });
    timer = setInterval(() => {
      const now = performance.now(), dt = Math.min(0.25, (now - last) / 1000); last = now; if (n < line.length) { n = Math.min(line.length, n + dt * v); show(Math.floor(n), line); return; }
      if (sound) return; wait += dt; if (wait >= (loading ? LATE : calm && rest === READ ? line.length / 16 : rest)) next();
    }, 33);
  };
  const go = () => { if (skip) skip(); else finish(); };
  const pick = (i) => {
    if (skip) { skip(); return; }
    if (!done) { finish(); return; } const L = node().ans; if (!L) { ui.close(); return; } const a = L[i]; if (!a) return; got = '';
    if (a.gift) { const r = api.act({ type: 'callGift', id: a.gift }); if (r && r.ok) { heard = true; got = `<span class="im">${api.icon(a.gift)}</span><span>${{ eimer: t('gift_eimer'), schaufel: t('gift_schaufel'), rat: t('gift_rat') }[a.gift]}</span>`; } }
    const from = id; said = (a.say || a)[de ? 'de' : 'en'];
    tell(said, `${call.id}_${from}_${i + 1}`, () => { id = a.to; say(); });
  };
  const key = (e) => {
    if (!ui.panel || ui.panel.kind !== 'tablet call' || e.__pad) return; const m = { ArrowUp: 'up', ArrowDown: 'down' }[e.code], d = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (m || d || e.code === 'Space' || e.code === 'Enter') e.stopPropagation(); // not for the game: hanging up with 1 would put the tool away
    if (m) { e.preventDefault(); ui.padNav(m); } else if (d) { e.preventDefault(); if (!e.repeat) pick(+d[1] - 1); } else if ((e.code === 'Space' || e.code === 'Enter') && !done) { e.preventDefault(); go(); }
  };
  const clock = () => { const x = box && box.querySelector('.ctime'); if (x) { const q = Math.floor((performance.now() - t0) / 1000); x.textContent = `${Math.floor(q / 60)}:${String(q % 60).padStart(2, '0')}`; } };
  addEventListener('keydown', key, true); run = setInterval(clock, 500);
  ui.openPanel('tablet call', CALLER.name, '', (b) => {
    box = b; b.className = 'body tb cl';
    b.innerHTML = `<div class="cw"><div class="cpic"></div><div><h2>${CALLER.name}</h2><span class="mu">${tn(CALLER.from)} · <span class="ctime">0:00</span></span></div><div class="cwave" aria-hidden="true">${'<i></i>'.repeat(17)}</div></div>
      <div class="ct"><div class="ctx"><p class="cme"></p><div class="cgot" hidden></div><p class="csay" aria-hidden="true"></p><p class="live" aria-live="polite"></p><p class="chint" hidden></p></div><div class="can"></div></div>`;
    b.onclick = (e) => { const c = e.target.closest('.ca'); if (c) pick(+c.dataset.i); else go(); };
    say();
  }, () => { removeEventListener('keydown', key, true); clearInterval(run); stop(); turn++; api.onClose(heard); });
  ui.panel.rebuild = () => {}; // a refresh of the interface must not start the line again
}
