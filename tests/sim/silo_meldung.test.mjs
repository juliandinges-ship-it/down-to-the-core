// Silo über Gleisen: keine Störung, nur weil gerade keine Lore darunter steht
import { check, done } from './_helpers.mjs';
import { collectIssues } from '../../src/game/overview.js';
const silo = { t: 'lager', x: 0, y: 0, z: 0, yaw: 0, load: { erde: 100 } };
const logi = { nodes: () => [], targetOf: () => null };
const kinds = (placed) => collectIssues({ s: { placed } }, logi, null).map((x) => x.kind).join();
check(kinds([silo]) === 'noOutput', 'ohne Gleis und Band: Ausgang führt nirgendwohin');
const gleis = { t: 'gleis', x: 0, y: 0, z: 0, yaw: Math.PI / 2, len: 4, h: 0 };
check(kinds([silo, gleis]) === '', 'über Gleisen mit etwas Inhalt: keine Störung');
check(kinds([{ ...silo, load: { erde: 4900 } }, gleis]) === 'blocked', 'voll und keine Lore: Meldung');
check(kinds([silo, { ...gleis, z: 3 }]) === 'noOutput', 'Gleis 3 m daneben zählt nicht');
done();
