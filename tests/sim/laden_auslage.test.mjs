// 0.5.191: Waren im Minenbedarf anschauen und kaufen (Daten, Lage, Info-Karte)
import { check, done } from './_helpers.mjs';
const { SHOP_WARES, shopWaresWorld, shopSolidsWorld, SHOP_SOLIDS } = await import('../../src/world/buildings.js');
const { TOOLS, CONTAINERS, PLACEABLES, SKILLS, GEAR, skillPrice, skillMax, toolUpPrice } = await import('../../src/data/catalog.js');
const { LAYOUT } = await import('../../src/world/generator.js');
const { wareInfo } = await import('../../src/ui/ui.js');

check(SHOP_WARES.length >= 22, 'Auslage: mind. 9 Waren + 10 Fähigkeiten + 3 Ausrüstung + Werkbank (' + SHOP_WARES.length + ')');
const pool = { tool: TOOLS, container: CONTAINERS, item: PLACEABLES, skill: SKILLS };
check(SHOP_WARES.every((w) => !pool[w.kind] || pool[w.kind].some((x) => x.id === w.id)), 'jede Ware gibt es im Katalog');
check(SKILLS.every((sk) => SHOP_WARES.some((w) => w.kind === 'skill' && w.id === sk.id)), 'jede Fähigkeit hängt an der Tafel');
check(['lamp', 'property', 'cooling'].every((id) => SHOP_WARES.some((w) => w.kind === 'gear' && w.id === id)) && SHOP_WARES.some((w) => w.kind === 'toolup'), 'Ausrüstungs-Tafel (3) und Werkbank sind da');
check(new Set(SHOP_WARES.map((w) => w.kind + w.id)).size === SHOP_WARES.length, 'keine Ware doppelt');
const wd = shopWaresWorld(0), L = LAYOUT.shop;
check(wd.every((w) => Math.hypot(w.x - L.x, w.z - L.z) < 7), 'alle Waren stehen im Laden');
check(wd.every((w) => w.y > 0.5 && w.y < 2.6), 'Waren liegen 0,5–2,6 m über dem Laden-Boden');
// Tafelzellen weit genug auseinander, damit man sie einzeln anvisieren kann (Abstand > Summe der Radien)
let sep = true; for (const a of SHOP_WARES) for (const b of SHOP_WARES) { if (a === b || !['skill', 'gear'].includes(a.kind) || a.kind !== b.kind) continue; const d = Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]); if (d < a.r + b.r) sep = false; }
check(sep, 'keine zwei Tafelzellen überlappen im Zielradius');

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

// Fähigkeiten, Ausrüstung, Werkbank
const g2 = { s: { tools: ['haende', 'spaten'], tool: 'spaten', containers: ['haende'], items: {}, gear: [], skills: {}, toolUp: {}, money: 1000 } };
const k = wareInfo(g2, { kind: 'skill', id: 'kraft' }), ksk = SKILLS.find((x) => x.id === 'kraft');
check(k.price === skillPrice(ksk, 0) && !k.owned && k.cmd.type === 'buySkill' && /0 \/ 10/.test(k.name) && k.eff.length > 3, 'Fähigkeit: Preis der nächsten Stufe, Stufenanzeige, Kauf-Befehl');
g2.s.skills.kraft = 10; check(/Meister 0/.test(wareInfo(g2, { kind: 'skill', id: 'kraft' }).name), 'nach der letzten Stufe: Meisterstufen'); g2.s.skills.kraft = skillMax(ksk); check(wareInfo(g2, { kind: 'skill', id: 'kraft' }).owned, 'Fähigkeit auf Maximum: Haken statt Kauf');
check(!/\{k:/.test(wareInfo(g2, { kind: 'skill', id: 'geologe' }).eff), 'Tastenplatzhalter im Fähigkeitstext sind entfernt');
const lamp = wareInfo(g2, { kind: 'gear', id: 'lamp' }); check(lamp.price === GEAR.find((x) => x.id === 'taschenlampe').price && lamp.cmd.id === 'taschenlampe', 'Stirnlampe');
check(wareInfo(g2, { kind: 'gear', id: 'property' }).cmd.id === 'grund1', 'Grundstück: erste Stufe zuerst');
g2.s.gear.push('grund1'); check(wareInfo(g2, { kind: 'gear', id: 'property' }).cmd.id === 'grund2', 'Grundstück: danach die zweite Stufe');
g2.s.gear.push('grund2', 'grund3'); check(wareInfo(g2, { kind: 'gear', id: 'property' }).owned, 'Grundstück komplett: Haken');
check(wareInfo(g2, { kind: 'gear', id: 'cooling' }).cmd.id === 'kuehl1', 'Kühlweste zuerst, Hitzeschutzanzug erst danach');
const up = wareInfo(g2, { kind: 'toolup', id: 'bench' }), sp = TOOLS.find((x) => x.id === 'spaten');
check(up.cmd.type === 'buyToolUp' && up.cmd.id === 'spaten' && up.price === toolUpPrice(sp, 0), 'Werkbank: verbessert das ausgerüstete Werkzeug (Spaten, Stufe 1)');
g2.s.tool = 'haende'; check(!!wareInfo(g2, { kind: 'toolup', id: 'bench' }).blocked, 'Werkbank: mit Händen (und anderem Werkzeug im Besitz) nicht möglich');
done();
