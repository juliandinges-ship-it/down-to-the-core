// Richtungsplan von Teiler und Sortieranlagen
import { check, done } from './_helpers.mjs';
import { MATERIALS } from '../../src/data/catalog.js';
import { MAT_GROUPS, groupOf, dirOf, setDir } from '../../src/ui/richtung.js';
const ids = new Set(MAT_GROUPS.map((g) => g.id)), by = (g) => Object.keys(MATERIALS).filter((m) => groupOf(m) === g);
check(Object.keys(MATERIALS).every((m) => ids.has(groupOf(m))) && by('kohle').length === 1 && by('barren').length === 9, 'jedes Material hat eine Gruppe');
check(['golderz', 'platin', 'kernmetall'].every((m) => groupOf(m) === 'erz') && ['quarz', 'diamant'].every((m) => groupOf(m) === 'edel') && ['erde', 'quarzgestein', 'erzgestein'].every((m) => groupOf(m) === 'boden'), 'Erze, Edelsteine und Gestein richtig zugeordnet');
{ const p = { t: 'sortierer3', sel: { L: ['kohle'], R: [] } }; setDir(p, ['kohle', 'eisenerz'], 'R'); const a = JSON.stringify(p.sel); setDir(p, ['kohle'], 'G'); check(a === '{"L":[],"R":["kohle","eisenerz"]}' && dirOf(p, 'kohle') === 'G' && dirOf(p, 'eisenerz') === 'R', 'ein Material hat immer genau eine Richtung'); }
done();
