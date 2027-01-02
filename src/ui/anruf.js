// The call on the tablet (0.5.364, new look after Julian's example in 0.5.371): her picture, the time and the red key on the tablet, your answers below it, the words as a subtitle under the tablet. You say your answer aloud before she replies (0.5.371).
import { t, tn, getLang } from './i18n.js';
import { CALLER } from '../data/anrufe.js';
import { voice } from '../core/audio.js';
const SPEED = 42, PAUSE = 0.35, READ = 0.9, LATE = 3; // letters per second without a recording · seconds between your line and hers: after a recording, without one · longest wait for a recording to load

const PIC = '<span class="cface" aria-hidden="true"></span>';
const HANG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 8.500c-3.700 0-7 1.100-9.300 3.100-.5.4-.6 1.100-.3 1.700l1.200 2.200c.3.6 1 .8 1.600.6l2.600-1a1.300 1.300 0 00.8-1.100l.1-1.700a13 13 0 016.600 0l.1 1.700c0 .5.300.9.800 1.100l2.600 1c.6.2 1.300 0 1.600-.6l1.200-2.200c.3-.6.2-1.300-.3-1.700-2.300-2-5.600-3.100-9.300-3.100z"/></svg>';
const SIGNAL = '<svg viewBox="0 0 74 18" fill="currentColor" aria-hidden="true"><rect x="0" y="12" width="3.500" height="5" rx="1"/><rect x="5" y="9" width="3.500" height="8" rx="1"/><rect x="10" y="5.500" width="3.500" height="11.500" rx="1"/><rect x="15" y="2" width="3.500" height="15" rx="1"/><path d="M33 16.500l2.700-3.300a4 4 0 00-5.400 0zM28.300 10.700l1.200 1.500a6 6 0 017 0l1.200-1.500a8 8 0 00-9.400 0zM25.800 7.700L27 9.200a10 10 0 0112 0l1.200-1.500a12 12 0 00-14.400 0z"/><rect x="47.500" y="3.500" width="22" height="11.500" rx="3.500" fill="none" stroke="currentColor" opacity=".6"/><rect x="49.500" y="5.500" width="15" height="7.500" rx="2"/><rect x="71" y="7" width="1.800" height="4.500" rx=".9" opacity=".6"/></svg>';

// while it rings: your tablet sticks out at the bottom right and shakes. key: label of the tablet key, null = gone
export function ringCard(ui, key) {
  let e = ui.root.querySelector('#ringcard'); const want = key ? key + getLang() : '';
  if (!e) { if (!key) return; e = document.createElement('div'); e.id = 'ringcard'; e.setAttribute('role', 'status'); ui.root.appendChild(e); }
  if (ui._ring === want) return; ui._ring = want; e.hidden = !key; if (!key) return;
  e.innerHTML = `<span class="rtab">${PIC}</span><span class="rkey"><kbd>${key}</kbd>${t('callPick')}</span>`;
}
// where the tablet of the open call is on the screen (the hands bring it there), null = no call
export function callFrame(ui) { const e = ui.panel && /^tablet call/.test(ui.panel.kind) && ui.panel.el.querySelector('.cdev'), r = e && e.getBoundingClientRect(); return r && r.width ? { x: r.left, y: r.top, w: r.width, h: r.height } : null; }

// First it rings on the tablet: answer it or leave it for later. Who hangs up in the middle of the talk does not get this call again.
// api: { back: no ringing, she is there at once, hands: your hands lift the tablet first, key: code of the tablet key, ring(), click(), onClose(taken, heard), time() -> 'hh:mm' in the game, act(cmd) -> result, heard(), icon(gift) }
export function openCall(ui, call, api) {
  const de = getLang() === 'de', calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  let id = 'a', done = false, timer = 0, heard = false, box = null, sound = null, got = '', run = 0, turn = 0, skip = null, taken = !!api.back, bell = 0, t0 = performance.now();
  const node = () => call.nodes[id], text = () => node()[de ? 'de' : 'en'];
  const $ = (q) => box.querySelector(q);
  const stop = () => { clearInterval(timer); timer = 0; if (sound) { sound.stop(); sound = null; } };
  const answers = () => {
    const L = node().ans; box.classList.toggle('end', !L); if (!L) { $('.chang').focus({ preventScroll: true }); return; } // the talk is over: only hanging up is left
    $('.can').innerHTML = L.map((a, i) => `<button class="ca" data-i="${i}"><kbd>${i + 1}</kbd>${a.gift ? `<span class="im">${api.icon(a.gift)}</span>` : ''}<span>${a[de ? 'de' : 'en']}</span></button>`).join('');
    const f = $('.ca'); if (f) f.focus({ preventScroll: true });
  };
  // the subtitle: who speaks and the whole line; the space bar goes on
  const sub = (who, x) => { $('.cwho').textContent = who; $('.csay').textContent = x; $('.live').textContent = `${who}: ${x}`; $('.cskip').hidden = false; };
  const finish = () => {
    if (done) return; done = true; clearInterval(timer); timer = 0; $('.cskip').hidden = true; const nd = node();
    if (nd.hint) { $('.chint').innerHTML = tn(nd.hint); $('.chint').hidden = false; }
    if (!nd.ans) { heard = true; api.heard(); }
    answers(); if (!sound) box.classList.remove('talk');
  };
  const say = () => {
    stop(); done = false; skip = null; box.classList.remove('me'); const my = ++turn; let n = 0, last = performance.now(), v = SPEED;
    box.classList.add('talk'); $('.cgot').innerHTML = got; $('.cgot').hidden = !got; $('.chint').hidden = true; $('.can').innerHTML = ''; sub(CALLER.name, text());
    voice(de ? 'de' : 'en', `${call.id}_${id}`).then((q) => {
      if (!q) return; if (my !== turn || !box.isConnected) { q.stop(); return; }
      sound = q; v = Math.max(8, (text().length - n) / Math.max(0.5, q.dur)); q.ended.then(() => { if (sound === q) { sound = null; if (done) box.classList.remove('talk'); } });
    });
    if (calm) { finish(); return; }
    timer = setInterval(() => { const now = performance.now(); n += Math.min(0.25, (now - last) / 1000) * v; last = now; if (n >= text().length) finish(); }, 33);
  };
  // your own line, then `next`. A click or the space bar goes straight to her reply
  const tell = (line, file, next) => {
    stop(); done = false; const my = ++turn; let n = calm ? line.length : 0, last = performance.now(), v = SPEED, wait = 0, loading = true, rest = READ;
    skip = next; box.classList.remove('talk'); box.classList.add('me'); $('.cgot').hidden = true; $('.chint').hidden = true; $('.can').innerHTML = ''; sub(t('callYou'), line);
    voice(de ? 'spieler/de' : 'spieler/en', file).then((q) => {
      if (my !== turn || !box.isConnected) { if (q) q.stop(); return; } loading = false; if (!q) return;
      sound = q; rest = PAUSE; v = Math.max(8, (line.length - n) / Math.max(0.5, q.dur)); q.ended.then(() => { if (sound === q) sound = null; });
    });
    timer = setInterval(() => {
      const now = performance.now(), dt = Math.min(0.25, (now - last) / 1000); last = now; if (n < line.length) { n = Math.min(line.length, n + dt * v); return; }
      if (sound) return; wait += dt; if (wait >= (loading ? LATE : calm && rest === READ ? line.length / 16 : rest)) next();
    }, 33);
  };
  const go = () => { if (skip) skip(); else finish(); };
  const pick = (i) => {
    if (skip) { skip(); return; }
    if (!done) { finish(); return; } const L = node().ans; if (!L) { ui.close(); return; } const a = L[i]; if (!a) return; got = '';
    if (a.gift) { const r = api.act({ type: 'callGift', id: a.gift }); if (r && r.ok) { heard = true; got = `<span class="im">${api.icon(a.gift)}</span><span>${{ eimer: t('gift_eimer'), schaufel: t('gift_schaufel'), rat: t('gift_rat') }[a.gift]}</span>`; } }
    const from = id, line = (a.say || a)[de ? 'de' : 'en'];
    tell(line, `${call.id}_${from}_${i + 1}`, () => { id = a.to; say(); });
  };
  const take = () => { if (taken) return; taken = true; clearInterval(bell); api.click(); t0 = performance.now(); box.classList.remove('ring'); clock(); say(); };
  const key = (e) => {
    if (!ui.panel || !/^tablet call/.test(ui.panel.kind) || e.__pad) return;
    if (e.code === api.key) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) take(); return; } // (never hangs up by accident)
    if (!taken) { if (/^(Arrow(Left|Right)|Enter|Space)$/.test(e.code)) e.stopPropagation(); if (e.code.startsWith('Arrow')) { e.preventDefault(); ui.padNav(e.code === 'ArrowLeft' ? 'left' : 'right'); } return; } const m = { ArrowUp: 'up', ArrowDown: 'down' }[e.code], d = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (m || d || e.code === 'Space' || e.code === 'Enter') e.stopPropagation(); // not for the game: hanging up with 1 would put the tool away
    if (m) { e.preventDefault(); ui.padNav(m); } else if (d) { e.preventDefault(); if (!e.repeat) pick(+d[1] - 1); } else if ((e.code === 'Space' || e.code === 'Enter') && !done) { e.preventDefault(); go(); }
  };
  const clock = () => { const x = box && box.querySelector('.ctime'); if (x && !taken) $('.cclock').textContent = api.time(); else if (x) { const q = Math.floor((performance.now() - t0) / 1000); x.textContent = `${String(Math.floor(q / 60)).padStart(2, '0')}:${String(q % 60).padStart(2, '0')}`; $('.cclock').textContent = api.time(); } };
  addEventListener('keydown', key, true); run = setInterval(clock, 500);
  ui.openPanel('tablet call' + (api.hands && !calm ? ' lift' : ''), CALLER.name, '', (b) => {
    box = b; b.className = 'body tb cl' + (taken ? '' : ' ring');
    b.innerHTML = `<div class="cdev"><div class="cst"><b class="cclock">${api.time()}</b>${SIGNAL}</div>
        <div class="cwho1">${PIC}<h2>${CALLER.name}</h2><span class="ctime">${taken ? '00:00' : t('callRings')}</span><div class="cin"><button class="clater sback"><i>${HANG}</i><span>${t('callLater')}</span></button><button class="ctake"><i>${HANG}</i><span>${t('callTake')}</span></button></div><button class="chang sback"><i>${HANG}</i><span>${t('callHang')}</span></button></div>
        <div class="cans"><div class="cgot" hidden></div><p class="chint" hidden></p><div class="can"></div></div><i class="chome" aria-hidden="true"></i></div>
      <div class="csub"><b class="cwho" aria-hidden="true"></b><p class="csay" aria-hidden="true"></p><p class="live" aria-live="polite"></p><span class="cskip"><kbd>${t('callSpace')}</kbd>${t('callNext')}</span></div>`;
    b.onclick = (e) => { const c = e.target.closest('.ca'); if (e.target.closest('.chang, .clater')) ui.close(); else if (e.target.closest('.ctake')) take(); else if (!taken) return; else if (c) pick(+c.dataset.i); else go(); };
    if (taken) { say(); return; } $('.ctake').focus({ preventScroll: true }); api.ring(); bell = setInterval(api.ring, 3200);
  }, () => { removeEventListener('keydown', key, true); clearInterval(run); clearInterval(bell); stop(); turn++; api.onClose(taken, heard); });
  ui.panel.rebuild = () => {}; // a refresh of the interface must not start the line again
}
