// 0.5.311: Laden nach „Neues Spiel“ vollständig, mehrere Eimer im Laden, Stirnlampen-Hinweis nur im Dunkeln, Schild und gelbe Ecken weg
import { readFileSync } from 'node:fs';
import { check, done } from './_helpers.mjs';
const made = [], real = globalThis.BABYLON;
globalThis.BABYLON = new Proxy({}, { get: (t, k) => (k === 'PBRMaterial' ? function (name, scene) { made.push([name, scene]); return real.PBRMaterial; } : real[k]) });
globalThis.document ||= { createElement: () => new real.X(), addEventListener() {} };
globalThis.localStorage ||= { getItem: () => null, setItem() {} };
const { wareInfo } = await import('../../src/ui/ui.js'), { Game, newState } = await import('../../src/game/game.js'), { gloveMaterials } = await import('../../src/render/glove.js');
const { needsLamp, underground } = await import('../../src/render/himmel.js');
const src = (f) => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8');

// Materialien: jede Szene bekommt eigene (hinter dem Hauptmenü läuft eine andere Welt)
{ const S1 = {}, S2 = {}, pbr = (n) => ({ n }), a = gloveMaterials(pbr, S1), b = gloveMaterials(pbr, S1), c = gloveMaterials(pbr, S2);
  check(a === b && a !== c, 'Handschuhe: je Szene eigenes Material, in einer Szene nur einmal'); }
{ const { buildSolar } = await import('../../src/render/anlagen.js'), S1 = new real.S(), S2 = new real.S(), n = () => made.filter(([k]) => k === 'solarCells').length;
  buildSolar(S1, null); buildSolar(S1, null); const one = n(); buildSolar(S2, null); check(one === 1 && n() === 2, `Solarmodul: neue Szene, neues Material (${one}, ${n()})`); }
check(/if \(mats && owner === scene\) return mats/.test(src('world/laden.js')) && !/\bP\(\)/.test(src('world/laden.js')), 'Laden: Material hängt an der Szene');

// Eimer: über die Auskunft des Ladens kaufen, so wie der Steckbrief es tut
{ const s = newState(1), g = new Game(s, { insideProperty: () => true }); s.minute = 600; s.money = 1000;
  const buy = (kind, id) => { const inf = wareInfo(g, { kind, id }); return !inf.owned && g.isOpen() && s.money >= inf.price && g.dispatch({ ...inf.cmd }).ok; };
  for (const id of ['eimer_klein', 'eimer_klein', 'eimer_gross', 'eimer_gross']) check(buy('container', id), 'Laden verkauft: ' + id);
  check(s.conts.filter((c) => c.id === 'eimer_klein').length === 2 && s.conts.filter((c) => c.id === 'eimer_gross').length === 2, 'vier Eimer im Besitz');
  check(buy('container', 'schubkarre') && !buy('container', 'schubkarre'), 'Schubkarre weiter nur einmal'); check(buy('tool', 'loeffel') && !buy('tool', 'loeffel'), 'Werkzeug weiter nur einmal'); }

// Stirnlampe
check(!needsLamp(underground(1, 1), 1) && !needsLamp(underground(1, 0.6), 1), 'offene Grube am Tag: kein Hinweis');
check(needsLamp(underground(1, 0), 1) && needsLamp(0, 0.1), 'Stollen und Nacht: Hinweis');

check(!/GRUNDSTÜCK'|propSign/.test(src('world/buildings.js')) && /stoneCap/.test(src('world/buildings.js')), 'Grundstücksschild weg, Grenzsteine bleiben');
check(!/hoverFrame|HoverFrame/.test(src('game/building.js') + src('render/markierung.js')), 'keine gelben Ecken mehr'); done();
