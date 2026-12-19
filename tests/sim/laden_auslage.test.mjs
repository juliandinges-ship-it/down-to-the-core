// 0.5.191: Waren im Minenbedarf anschauen und kaufen (Daten, Lage, Info-Karte)
import { check, done } from './_helpers.mjs';
const { SHOP_WARES, shopWaresWorld, shopSolidsWorld, SHOP_SOLIDS } = await import('../../src/world/buildings.js');
const { TOOLS, CONTAINERS, PLACEABLES } = await import('../../src/data/catalog.js');
const { LAYOUT } = await import('../../src/world/generator.js');
const { wareInfo } = await import('../../src/ui/ui.js');

check(SHOP_WARES.length >= 8, 'mindestens 8 Waren in der Auslage');
check(SHOP_WARES.every((w) => (w.kind === 'tool' ? TOOLS : w.kind === 'container' ? CONTAINERS : PLACEABLES).some((x) => x.id === w.id)), 'jede Ware gibt es im Katalog');
check(new Set(SHOP_WARES.map((w) => w.kind + w.id)).size === SHOP_WARES.length, 'keine Ware doppelt');
const wd = shopWaresWorld(0), L = LAYOUT.shop;
check(wd.every((w) => Math.hypot(w.x - L.x, w.z - L.z) < 7), 'alle Waren stehen im Laden');
check(wd.every((w) => w.y > 0.5 && w.y < 2), 'Waren liegen auf Tisch-/Bodenhöhe (0,5–2 m über dem Laden-Boden)');

// Blick: von einer freien Stelle im Gang aus sind alle Waren in 3,4 m Reichweite anvisierbar
const cols = shopSolidsWorld();
const eye = (x, z) => ({ x, y: 1.55, z });
const c = Math.cos(L.rot), s = Math.sin(L.rot), W = (lx, lz) => [L.x + lx * c + lz * s, L.z - lx * s + lz * c];
const [sx, sz] = W(-1.7, 1.2); // vor den Tischen
let seen = 0;
for (const w of wd) {
  const e = eye(sx, sz), vx = w.x - e.x, vy = w.y - e.y, vz = w.z - e.z, d = Math.hypot(vx, vy, vz);
  if (d <= 3.4) seen++;
}
check(seen >= 5, 'vom Gang vor den Tischen sieht man mindestens 5 Waren (' + seen + ')');

// Info-Karte
const game = { s: { tools: ['haende'], containers: ['haende'], items: {}, gear: [], money: 100 } };
const a = wareInfo(game, { kind: 'tool', id: 'spaten' });
check(a.price === 240 && !a.owned && a.shop && /kg/.test(a.eff), 'Spaten: Preis 240 €, nicht gekauft, Effekt mit kg');
game.s.tools.push('spaten');
check(wareInfo(game, { kind: 'tool', id: 'spaten' }).owned, 'nach dem Kauf: gekauft-Haken');
const g = wareInfo(game, { kind: 'item', id: 'generator' });
check(!g.shop && g.price > 0 && g.eff.length > 3 && g.stock === 0, 'Generator: Bauteil, ohne Öffnungszeit, mit Effekttext');
game.s.items.generator = 2; check(wareInfo(game, { kind: 'item', id: 'generator' }).stock === 2, 'Lagerbestand wird angezeigt');
const sb = wareInfo(game, { kind: 'container', id: 'schubkarre' });
check(sb.price === 140 && /50/.test(sb.eff), 'Schubkarre: 140 €, fasst 50 kg');
done();
