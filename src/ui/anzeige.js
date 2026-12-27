// 0.5.277: what the keys do (bottom left) and what the thing you look at is doing (card on the right) are kept apart. Pure logic.
// in: [[key or sign, text, card text?], …]; signs: ℹ ⇄ ⚡ = information, ⚠ ! = something is wrong. Card texts read "Name: part · part"; a part with ⚠ or ⚡ in front is a warning.
const SIGN = new Set(['ℹ', '⇄', '⚡', '⚠', '!']);
const toNum = (t) => { const c = t.replace(/\s/g, ''); return Number(/,\d{1,2}$/.test(c) ? c.replace(/\./g, '').replace(',', '.') : /\.\d{1,2}$/.test(c) ? c.replace(/,/g, '') : c.replace(/[.,]/g, '')); };
// "320 kg / 500 kg", "320 / 500 kg" → share 0…1, otherwise null
export function fillOf(txt) {
  const m = /([\d.,]+)\s*(?:kg)?\s*\/\s*([\d.,]+)\s*kg/.exec(txt); if (!m) return null;
  const a = toNum(m[1]), b = toNum(m[2]); return b > 0 && a >= 0 ? Math.min(1, a / b) : null;
}
export function splitPrompt(pr) {
  const keys = [], cards = [];
  const add = (sign, txt) => {
    const bad = sign === '⚠' || sign === '!', i = txt.indexOf(': '), named = i > 0 && i < 40 && !bad ? true : i > 0 && i < 40 && sign === '⚠';
    const name = named ? txt.slice(0, i) : '', lines = (named ? txt.slice(i + 2) : txt).split(' · ').filter(Boolean).map((l) => {
      const w = /^[⚠⚡]\s*/.test(l), t = l.replace(/^[⚠⚡]\s*/, ''); return { t, warn: bad || w, fill: fillOf(t) };
    });
    const old = cards.find((c) => c.name && c.name === name);
    if (old) old.lines.push(...lines.filter((l) => !old.lines.some((o) => o.t === l.t)));
    else if (!name && cards.length) cards[cards.length - 1].lines.push(...lines);
    else if (!name && lines.length === 1 && !bad && !lines[0].warn && lines[0].t.length < 34) cards.push({ name: lines[0].t, lines: [] });
    else cards.push({ name, lines });
  };
  for (const q of pr || []) { if (!q) continue; const [k, x, card] = q; if (SIGN.has(k)) add(k, x); else if (x) keys.push([k, x]); if (card) add('ℹ', card); }
  return { keys, cards };
}

// 0.5.307: size of the display. All texts and windows grow together (CSS zoom on #ui); on a small window only as far as everything still fits.
export const UI_SIZES = [0.9, 1, 1.15, 1.3, 1.5];
export const uiZoom = (want, w, h) => { const z = Number(want) || 1; return z <= 1 ? Math.max(0.8, z) : Math.max(1, Math.min(z, w / 960, h / 540)); };
export function applyZoom(want, doc = document, win = window) {
  const z = uiZoom(want, win.innerWidth, win.innerHeight); doc.documentElement.style.setProperty('--ui', String(z));
  // the rules for small windows count what is left after enlarging
  for (const s of doc.styleSheets) { let R; try { R = s.cssRules; } catch (e) { continue; } for (const r of R) if (r.media && /px/.test(r.dttc || r.media.mediaText)) { r.dttc = r.dttc || r.media.mediaText; const x = r.dttc.replace(/([\d.]+)px/g, (_, v) => `${Math.round(v * z)}px`); if (r.media.mediaText !== x) r.media.mediaText = x; } }
  return z;
}
