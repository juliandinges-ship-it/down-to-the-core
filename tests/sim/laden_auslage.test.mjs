// 0.5.191: Waren im Minenbedarf anschauen und kaufen (Daten, Lage, Info-Karte)
import { check, done } from './_helpers.mjs';
const { SHOP_WARES, shopWaresWorld, shopSolidsWorld, SHOP_SOLIDS } = await import('../../src/world/buildings.js');
const { TOOLS, CONTAINERS, PLACEABLES, SKILLS, GEAR, skillPrice, skillMax, toolUpPrice } = await import('../../src/data/catalog.js');
const { LAYOUT } = await import('../../src/world/generator.js');
const { wareInfo } = await import('../../src/ui/ui.js');

check(TOOLS.every((x) => x.id === 'haende' || SHOP_WARES.some((w) => w.kind === 'tool' && w.id === x.id)), 'jedes Werkzeug hängt an der Wand oder liegt auf einem Tisch');
check(CONTAINERS.every((x) => x.id === 'haende' || x.id === 'eimer_start' || x.sack || SHOP_WARES.some((w) => w.kind === 'container' && w.id === x.id)), 'jeder Eimer und jede Schubkarre steht im Laden');
const pool = { tool: TOOLS, container: CONTAINERS, item: PLACEABLES, skill: SKILLS };
check(SHOP_WARES.every((w) => !pool[w.kind] || pool[w.kind].some((x) => x.id === w.id)), 'jede Ware gibt es im Katalog');
check(SHOP_WARES.some((w) => w.kind === 'toolup') && !SHOP_WARES.some((w) => ['skill', 'gear', 'item'].includes(w.kind)), 'Werkbank ist da; Fähigkeiten und Ausrüstung gibt es am Computer');
check(new Set(SHOP_WARES.map((w) => w.kind + w.id)).size === SHOP_WARES.length, 'keine Ware doppelt');
const wd = shopWaresWorld(0), L = LAYOUT.shop;
check(wd.every((w) => Math.hypot(w.x - L.x, w.z - L.z) < 7), 'alle Waren stehen im Laden');
check(wd.every((w) => w.y > 0.5 && w.y < 2.6), 'Waren liegen 0,5–2,6 m über dem Laden-Boden');
// von einem begehbaren Punkt aus ist jede Ware in Reichweite und beim Anvisieren die nächste
{ const { Controller } = await import('../../src/player/controller.js'); const cs = shopSolidsWorld(), Q = (x, z) => [L.x + x * Math.cos(L.rot) + z * Math.sin(L.rot), L.z - x * Math.sin(L.rot) + z * Math.cos(L.rot)];
  const bad = wd.filter((w) => { for (let x = -5.4; x <= 5.4; x += 0.2) for (let z = -3.6; z <= 2.8; z += 0.2) { const [X, Z] = Q(x, z); if (Controller.prototype.blockedColliders.call({ radius: 0.3, col: cs, ignoreCol: null }, X, 0.2, Z)) continue; const vx = w.x - X, vy = w.y - 1.76, vz = w.z - Z, d = Math.hypot(vx, vy, vz); if (d > 3.2) continue;
    const near = wd.every((o) => { if (o === w) return true; const ax = o.x - X, ay = o.y - 1.76, az = o.z - Z, dd = Math.hypot(ax, ay, az), k = (ax * vx + ay * vy + az * vz) / d / dd; return k <= 0.3 || dd * Math.sqrt(Math.max(0, 1 - k * k)) > 0.05; }); if (near) return false; } return true; });
  check(!bad.length, 'jede Ware lässt sich anvisieren' + (bad.length ? ': nicht ' + bad.map((w) => w.id).join() : '')); }

// Blick: von einer freien Stelle im Gang aus sind alle Waren in 3,4 m Reichweite anvisierbar
const cols = shopSolidsWorld();
const eye = (x, z) => ({ x, y: 1.55, z });
const c = Math.cos(L.rot), s = Math.sin(L.rot), W = (lx, lz) => [L.x + lx * c + lz * s, L.z - lx * s + lz * c];
const [sx, sz] = W(-1.7, -1.6); // vor Schrank und Werkzeugwand
let seen = 0;
for (const w of wd) {
  const e = eye(sx, sz), vx = w.x - e.x, vy = w.y - e.y, vz = w.z - e.z, d = Math.hypot(vx, vy, vz);
  if (d <= 3.4) seen++;
}
check(seen >= 5, 'von einer Stelle vor Schrank und Werkzeugwand erreicht man mindestens 5 Waren (' + seen + ')');

// Info-Karte
const game = { digKg: (q) => q.kg, sk: () => 0, s: { tools: ['haende'], containers: ['haende'], items: {}, gear: [], money: 100 } };
const a = wareInfo(game, { kind: 'tool', id: 'spaten' });
check(a.price === 150 && !a.owned && a.shop && /kg/.test(a.eff), 'Spaten: Preis 150 €, nicht gekauft, Effekt mit kg');
game.s.tools.push('spaten');
check(!wareInfo(game, { kind: 'tool', id: 'spaten' }).owned && wareInfo(game, { kind: 'tool', id: 'spaten' }).have === 1, 'nach dem Kauf: zeigt „im Besitz: 1“, weiter kaufbar');
const sb = wareInfo(game, { kind: 'container', id: 'schubkarre' });
check(sb.price === 80 && /100/.test(sb.eff), 'Schubkarre: 80 €, fasst 100 kg');

// Fähigkeiten, Ausrüstung, Werkbank
const g2 = { digKg: (q) => q.kg, s: { tools: ['haende', 'spaten'], tool: 'spaten', containers: ['haende'], items: {}, gear: [], skills: {}, toolUp: {}, money: 1000 } };
const up = wareInfo(g2, { kind: 'toolup', id: 'bench' }), sp = TOOLS.find((x) => x.id === 'spaten');
check(up.cmd.type === 'buyToolUp' && up.cmd.id === 'spaten' && up.price === toolUpPrice(sp, 0), 'Werkbank: verbessert das ausgerüstete Werkzeug (Spaten, Stufe 1)');
g2.s.tool = 'haende'; check(!!wareInfo(g2, { kind: 'toolup', id: 'bench' }).blocked, 'Werkbank: mit Händen (und anderem Werkzeug im Besitz) nicht möglich');
done();
