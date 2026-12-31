// 0.5.185: die Bauleiste schreibt ihren HTML-Text nur bei Änderung neu; 0.5.350: Bild und Zeilen getrennt, damit das Bild nicht flackert
import { check, done } from './_helpers.mjs';
const mk = () => ({ kids: [], writes: 0, classList: { add() {}, remove() {}, toggle: (_c, on) => { hidden = on; } }, set innerHTML(v) { this.writes++; this._v = v; }, get innerHTML() { return this._v; }, append(...k) { this.kids.push(...k); }, get firstElementChild() { return this.kids[0]; }, get lastElementChild() { return this.kids[this.kids.length - 1]; } });
let hidden = true;
globalThis.document = { querySelector: () => null, createElement: mk };
const { UI } = await import('../../src/ui/ui.js');
const el = mk(), fake = { hud: { querySelector: () => el }, buildbar: UI.prototype.buildbar };
fake.buildbar('<b>a</b>', 'x'); fake.buildbar('<b>a</b>', 'x'); fake.buildbar('<b>a</b>', 'x'); const [a, b] = el.kids;
check(a.writes === 1 && b.writes === 1 && !hidden, 'gleicher Text 3 Mal: nur 1 Mal geschrieben');
fake.buildbar('<b>a</b>', 'y'); check(a.writes === 1 && b.writes === 2 && b.innerHTML === 'y', 'nur die Zeilen ändern sich: das Bild bleibt stehen');
fake.buildbar('<b>b</b>', 'y'); check(a.writes === 2 && a.innerHTML === '<b>b</b>', 'anderes Teil: Bild wird neu geschrieben');
fake.buildbar(null); check(hidden === true, 'null versteckt die Leiste');
fake.buildbar('<b>b</b>', 'y'); check(!hidden && a.innerHTML === '<b>b</b>', 'danach wieder sichtbar'); done();
