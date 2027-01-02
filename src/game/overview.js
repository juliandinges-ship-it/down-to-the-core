// Operations overview: what is earning money, how the power grids are doing and which machines are stuck.
import { beltCapOf, LOGI, ports, BARS } from './logistics.js';
import { slowWay, sieveWaste } from './hinweise.js';
import { POWER } from './power.js';
import { pointAt, pieceLen } from './rails.js';

const cap = { trichter: LOGI.hopperCap, band: LOGI.beltCap, sieb: LOGI.sieveCap, brecher: 150, kiespresse: 150, sortierer2: 100, sortierer3: 100, zusammen: 100, teiler: 100, lager: 5000, ofen1: 1000, ofen2: 2500, ofen3: 6000, becherwerk: LOGI.becherCap, raeumer: 150 };
const sum = (L) => { let s = 0; for (const k in L || {}) s += L[k]; return s; };

// does a track run under this silo? then carts are its way out, and an empty spot under it is nothing to report
export function overTrack(placed, x, y, z) {
  return placed.some((q) => { if (q.t !== 'gleis' && q.t !== 'gleis_kurve') return false; const L = pieceLen(q);
    for (let s = 0; s <= L + 0.01; s += 0.25) { const a = pointAt(q, Math.min(s, L)); if (Math.hypot(a.x - x, a.z - z) < 1 && a.y - y < 1 && y - a.y < 1.35) return true; }
    return false; });
}
// its way out are carts on a track (belt end, hopper, silo): with none there right now it only waits (0.5.304)
export const atRails = (logi, placed, p) => { if (p.t === 'band') return !!(logi.waitsForCart && logi.waitsForCart(p)); if (p.t !== 'trichter' && p.t !== 'lager') return false; const o = ports(p).out; return overTrack(placed, o.x, o.y, o.z) || (p.t === 'lager' && overTrack(placed, p.x, p.y, p.z)); };
// problems: [{ p, kind }] – kind is an i18n key suffix (issue_*)
export function collectIssues(game, logi, rails) {
  const s = game.s, out = [], add = (p, kind) => out.push({ p, kind }), fullWhy = (p) => (logi.beltMul && slowWay(logi, p, true) ? 'slowBelt' : 'tbmFull');
  const nodes = logi.nodes();
  for (const p of s.placed) {
    switch (p.t) {
      case 'generator': if ((p.fuel || 0) <= 0) add(p, 'genEmpty'); else if (p.fuel < 5) add(p, 'genLow'); break;
      case 'trichter': case 'band': case 'sieb': case 'brecher': case 'kiespresse': case 'sortierer2': case 'sortierer3': case 'zusammen': case 'teiler': case 'lager': case 'ofen1': case 'ofen2': case 'ofen3': case 'becherwerk': case 'raeumer': {
        // furnaces: a big ore store is no problem as long as it melts and its bars get away (0.5.252)
        if (/^ofen/.test(p.t) && p.st !== 'noPower' && p.st !== 'lowPower') { let bars = 0; for (const m in p.load || {}) if (BARS.has(m)) bars += p.load[m]; if (bars > 0.5) { if (!logi.targetOf(p, nodes)) add(p, 'noOutput'); else if (!logi.jammed || logi.jammed(p)) add(p, 'blocked'); } break; }
        if (p.t === 'sieb' && sieveWaste(p)) add(p, 'sieveWaste');
        const full = (!logi.jammed || logi.jammed(p)) && sum(p.load) >= (p.t === 'band' ? beltCapOf(p) : cap[p.t]) * 0.9;
        if ((p.t === 'trichter' || p.t === 'lager') && p.shut) { if (full) add(p, 'blocked'); break; } // gate closed on purpose: only collecting
        if (p.st === 'noPower') add(p, 'noPower'); else if (p.st === 'lowPower') add(p, 'lowPower');
        else if (ports(p).out && !logi.targetOf(p, nodes)) {
          if (atRails(logi, s.placed, p)) { if (full && p.t !== 'band') add(p, 'blocked'); } // waiting for a cart: only worth a word when full
          else if (p.t === 'teiler' && p.mode !== 1 && logi.targetOf(p, nodes, 'R')) { if (full) add(p, 'blocked'); } // only its side is connected: fine
          else if (sum(p.load) > 0) add(p, 'noOutput');
        }
        else if (full) add(p, 'blocked');
        break;
      }
      case 'pumpe': case 'luefter': if (p.pw === false) add(p, p.pf === 'lowPower' ? 'lowPower' : 'noPower'); break;
      case 'tbm': if (p.on && ['noPower', 'lowPower', 'full', 'stage', 'worn', 'blocked'].includes(p.state)) add(p, p.state === 'full' ? fullWhy(p) : p.state === 'blocked' ? 'tbmBlocked' : p.state); break;
      case 'bagger': if (p.on && ['noPower', 'lowPower', 'full', 'money', 'blocked'].includes(p.state)) add(p, p.state === 'full' ? fullWhy(p) : p.state === 'money' ? 'bgMoney' : p.state === 'blocked' ? 'bgBlocked' : p.state); break;
      case 'srad_a': case 'srad_b': if (p.on && ['noPower', 'lowPower', 'full', 'money', 'blocked'].includes(p.state)) add(p, p.state === 'full' ? fullWhy(p) : p.state === 'money' ? 'srMoney' : p.state === 'blocked' ? 'srBlocked' : p.state); break;
      case 'lok': if (p.on && ['noPower', 'lowPower', 'noTarget', 'targetFull', 'noCart', 'noTrack'].includes(p.st)) add(p, 'loco_' + p.st); break;
      default: break;
    }
  }
  if (logi.motors) for (const l of logi.motors.lines) if (l.why) { const p = l.belts.find((q) => sum(q.load) > 0.01); if (p) add(p, l.part > 0 ? 'beltLow' : 'beltPower'); }
  void rails;
  return out;
}
// grids for the overview: [{ used, cap, batt, gens, wind, geo, fuel }]
export function gridSummary(game) {
  return game.power.grids.map((g) => ({
    used: g.last || 0, cap: g.cap || 0, batt: g.batt, x: g.nodes[0].x, y: g.nodes[0].y, z: g.nodes[0].z,
    gens: g.nodes.filter((n) => n.t === 'generator').length, wind: g.nodes.filter((n) => n.t === 'windrad').length,
    geo: g.nodes.filter((n) => n.t === 'geothermie').length, batts: g.nodes.filter((n) => n.t === 'akku').length, leads: g.nodes.filter((n) => n.t === 'bleispeicher').length,
    fuel: g.nodes.filter((n) => n.t === 'generator').reduce((a, n) => a + (n.fuel || 0), 0),
    windPct: Math.round(game.power.wind * 100), max: POWER,
  }));
}
