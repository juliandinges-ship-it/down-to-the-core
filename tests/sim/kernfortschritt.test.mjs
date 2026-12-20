// 0.5.202: Fortschrittsanzeige bis zum Erdkern
import { check, done } from './_helpers.mjs';
import { CORE_DEPTH, REGIONS, coreProgress } from '../../src/data/catalog.js';
check(CORE_DEPTH === 3000, 'Erdkern liegt bei 3.000 m (' + CORE_DEPTH + ')');
let P = coreProgress(0); check(P.pct === 0 && P.left === 3000 && P.region.id === 'oberboden', 'Start: 0 %, 3.000 m offen, Oberboden');
P = coreProgress(1500); check(Math.abs(P.pct - 50) < 1e-9 && P.region.id === 'mantel' && P.next.left === 500, 'Mitte: 50 %, Erdmantel, 500 m bis zur nächsten Schicht');
P = coreProgress(10); check(P.region.id === 'lehm' && P.next.left === 25, 'Schichtgrenze bei 10 m: ab hier Lehmregion (' + P.region.id + ')');
P = coreProgress(2999.9); check(!P.reached && P.region.id === 'innenkern' && P.pct < 100, 'kurz vor dem Kern: noch nicht erreicht');
P = coreProgress(3000); check(P.reached && P.pct === 100 && P.left === 0 && P.next === null, 'bei 3.000 m: Kern erreicht, 100 %');
P = coreProgress(99999); check(P.pct === 100 && P.left === 0, 'zu tief gemeldet: bleibt bei 100 %');
P = coreProgress(undefined); check(P.pct === 0 && !P.reached, 'ohne Wert: 0 %');
check(REGIONS.every((r, i) => i === 0 || r.to > REGIONS[i - 1].to), 'Schichtgrenzen steigen');
done();
