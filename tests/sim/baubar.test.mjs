// 0.5.185: die Baumenü-Leiste schreibt ihren HTML-Text nur bei Änderung neu
import { check, done } from './_helpers.mjs';
globalThis.document ||= { querySelector: () => null, createElement: () => ({ style: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {} }) };
const { UI } = await import('../../src/ui/ui.js');
let writes = 0, hidden = true;
const el = { classList: { toggle: (_c, on) => { hidden = on; } }, set innerHTML(v) { writes++; this._v = v; }, get innerHTML() { return this._v; } };
const fake = { hud: { querySelector: () => el }, buildbar: UI.prototype.buildbar };
const origQ = globalThis.document.querySelector; globalThis.document.querySelector = () => el;
fake.buildbar('<b>a</b>'); fake.buildbar('<b>a</b>'); fake.buildbar('<b>a</b>');
check(writes === 1, 'gleicher Text 3 Mal: nur 1 Mal geschrieben');
fake.buildbar('<b>b</b>'); check(writes === 2 && el.innerHTML === '<b>b</b>', 'geänderter Text wird geschrieben');
fake.buildbar(null); check(hidden === true, 'null versteckt die Leiste');
fake.buildbar('<b>b</b>'); check(writes === 3, 'nach dem Verstecken wird derselbe Text wieder geschrieben');
done();
