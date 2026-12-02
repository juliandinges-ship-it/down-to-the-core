// Hand-drawn SVG item icons (one per purchasable item, no generic placeholders).
const S = (body) => `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const wood = '#c79a6a', metal = '#c9ced3', dark = '#2a2f35';
export const ICONS = {
  haende: S(`<path d="M22 54c-6-6-9-14-9-20 0-3 4-4 6-1l4 6V14c0-3 5-3 5 0v16-20c0-3 5-3 5 0v20-17c0-3 5-3 5 0v18-13c0-3 5-3 5 0v24c0 9-4 13-8 17z" fill="#d9a07e" stroke="${dark}" stroke-width="2.5"/>`),
  loeffel: S(`<path d="M44 8c6 2 6 12-1 16l-21 30" stroke="${metal}" stroke-width="5"/><ellipse cx="45" cy="15" rx="7" ry="10" transform="rotate(30 45 15)" fill="${metal}" stroke="${dark}" stroke-width="2"/>`),
  kinderschaufel: S(`<path d="M16 50 40 22" stroke="#d23a33" stroke-width="6"/><path d="M38 12h16v16l-8 8-14-14z" fill="#2a6fd6" stroke="${dark}" stroke-width="2.5"/>`),
  gartenschaufel: S(`<path d="M12 54 26 40" stroke="${wood}" stroke-width="8"/><path d="M26 40l6-6" stroke="${metal}" stroke-width="4"/><path d="M32 34c2-12 10-22 22-24-2 12-12 20-22 24z" fill="${metal}" stroke="${dark}" stroke-width="2.5"/>`),
  schaufel: S(`<path d="M8 56 38 26" stroke="${wood}" stroke-width="5"/><path d="M4 60l8-8" stroke="${wood}" stroke-width="7"/><path d="M36 22l10-10c4-4 10 2 6 6L42 28z" fill="${metal}" stroke="${dark}" stroke-width="2.5"/><path d="M34 24l6 6" stroke="${dark}" stroke-width="3"/>`),
  spaten: S(`<path d="M32 6v36" stroke="${wood}" stroke-width="5"/><path d="M24 6h16" stroke="${wood}" stroke-width="5"/><rect x="24" y="40" width="16" height="18" rx="2" fill="${metal}" stroke="${dark}" stroke-width="2.5"/>`),
  spitzhacke: S(`<path d="M18 56 42 20" stroke="${wood}" stroke-width="5"/><path d="M10 22c10-10 30-12 46 0-14-4-30-4-46 0z" fill="${metal}" stroke="${dark}" stroke-width="2.5"/>`),
  eimer_klein: S(`<path d="M18 26h28l-4 28H22z" fill="#8d969c" stroke="${dark}" stroke-width="2.5"/><path d="M18 26c0-14 28-14 28 0" stroke="${dark}" stroke-width="2.5"/><path d="M20 34h24" stroke="#6b4a2f" stroke-width="4"/>`),
  eimer_gross: S(`<path d="M12 22h40l-5 34H17z" fill="#8d969c" stroke="${dark}" stroke-width="2.5"/><path d="M12 22c0-18 40-18 40 0" stroke="${dark}" stroke-width="2.5"/><path d="M14 30h36" stroke="#6b4a2f" stroke-width="5"/><path d="M17 44h30" stroke="${dark}" stroke-width="1.5" opacity=".5"/>`),
  schubkarre: S(`<path d="M10 22h34l-6 16H16z" fill="#3fa34a" stroke="${dark}" stroke-width="2.5"/><circle cx="44" cy="46" r="7" fill="${dark}"/><path d="M16 38 6 50M38 38l6 8M44 22l14-6" stroke="${dark}" stroke-width="3"/><path d="M14 30h24" stroke="#6b4a2f" stroke-width="4"/>`),
  taschenlampe: S(`<rect x="8" y="26" width="26" height="12" rx="3" fill="#3a3f46" stroke="${dark}" stroke-width="2.5"/><path d="M34 24h8l6-6v28l-6-6h-8z" fill="#e8b82a" stroke="${dark}" stroke-width="2.5"/><path d="M52 22l8-4M53 32h9M52 42l8 4" stroke="#ffe08a" stroke-width="3"/>`),
  leiter: S(`<path d="M20 58 26 6M44 58 38 6" stroke="${wood}" stroke-width="5"/><path d="M23 48h19M24 38h17M25 28h15M26 18h13" stroke="#8b6a48" stroke-width="3.5"/>`),
  stuetze: S(`<rect x="28" y="14" width="8" height="40" fill="${wood}" stroke="${dark}" stroke-width="2"/><rect x="12" y="8" width="40" height="8" rx="1" fill="#8b6a48" stroke="${dark}" stroke-width="2"/><rect x="22" y="54" width="20" height="4" fill="#8b6a48"/><path d="M6 6c8-4 44-4 52 0" stroke="#6b4a2f" stroke-width="3"/>`),
  baustrahler: S(`<path d="M32 30v14M32 44 20 58M32 44l12 14M32 44v14" stroke="#2b2f33" stroke-width="3"/><rect x="18" y="10" width="28" height="20" rx="3" fill="#e8b82a" stroke="${dark}" stroke-width="2.5"/><rect x="22" y="14" width="20" height="12" fill="#fff6cf"/>`),
  kraft: S(`<path d="M14 40c0-10 8-16 14-14l4-10c2-4 8-2 8 2l-2 10c8 0 14 6 14 14 0 8-8 12-20 12S14 48 14 40z" fill="#d9a07e" stroke="${dark}" stroke-width="2.5"/>`),
  ausdauer: S(`<path d="M32 54C14 42 8 32 8 22a12 12 0 0 1 24-4 12 12 0 0 1 24 4c0 10-6 20-24 32z" fill="#c9463d" stroke="${dark}" stroke-width="2.5"/><path d="M14 30h10l4-8 6 16 4-8h10" stroke="#fff" stroke-width="2.5"/>`),
  tragkraft: S(`<rect x="14" y="20" width="36" height="34" rx="6" fill="#7b5a3a" stroke="${dark}" stroke-width="2.5"/><path d="M24 20v-6h16v6M14 34h36" stroke="${dark}" stroke-width="2.5"/><path d="M28 40h8" stroke="#f2a541" stroke-width="4"/>`),
  laufen: S(`<path d="M12 44h22c6 0 10-2 14-6l6 4c-2 8-10 12-18 12H12z" fill="#4a3424" stroke="${dark}" stroke-width="2.5"/><path d="M8 26h16M4 34h14M14 18h12" stroke="#f2a541" stroke-width="3"/>`),
  handel: S(`<circle cx="26" cy="36" r="14" fill="#e8b82a" stroke="${dark}" stroke-width="2.5"/><circle cx="40" cy="26" r="14" fill="#f2c94c" stroke="${dark}" stroke-width="2.5"/><path d="M40 18v16M35 22h8a3 3 0 0 1 0 6h-6a3 3 0 0 0 0 6h8" stroke="${dark}" stroke-width="2.5"/>`),
  erde: S(`<path d="M8 50c6-14 14-20 24-20s18 6 24 20z" fill="#6b4a2f" stroke="${dark}" stroke-width="2.5"/><circle cx="24" cy="42" r="2" fill="#a88"/><circle cx="38" cy="44" r="2.5" fill="#987"/>`),
  lehm: S(`<path d="M8 50c6-14 14-20 24-20s18 6 24 20z" fill="#a0623a" stroke="${dark}" stroke-width="2.5"/><path d="M18 44c6-2 10 2 16 0s8-2 12 0" stroke="#c98a5a" stroke-width="2"/>`),
  feldstein: S(`<path d="M10 46l8-18 16-6 14 8 6 16-12 8H20z" fill="#8a8a86" stroke="${dark}" stroke-width="2.5"/><path d="M22 30l8 10 14-6" stroke="#b5b5b0" stroke-width="2"/>`),
};
export const icon = (id) => ICONS[id] || (id === 'spitzhacke_plus' ? ICONS.spitzhacke : id && id.startsWith('schubkarre') ? ICONS.schubkarre : ICONS.erde);
