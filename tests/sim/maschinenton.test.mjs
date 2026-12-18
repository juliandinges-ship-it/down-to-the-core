import { check, done } from './_helpers.mjs';
import { voiceOf, loudness, mix } from '../../src/core/maschinenton.js';
// welche Maschine macht wann Lärm
check(voiceOf({ t: 'bagger', on: true, state: 'run' }) === 'bagger', 'laufender Bagger ist zu hören');
check(voiceOf({ t: 'bagger', on: false, state: 'off' }) === null, 'ausgeschalteter Bagger ist still');
check(voiceOf({ t: 'bagger', on: true, state: 'noPower' }) === null, 'Bagger ohne Strom ist still');
check(voiceOf({ t: 'tbm', on: true, state: 'run' }) === 'tbm', 'laufende Bohrmaschine ist zu hören');
check(voiceOf({ t: 'band', load: {} }) === null && voiceOf({ t: 'band', load: { erde: 5 } }) === 'band', 'Band rauscht nur mit Material');
check(voiceOf({ t: 'band', heavy: true, st: 'noPower', load: { erde: 50 } }) === null, 'Schwerlastband ohne Strom ist still');
check(voiceOf({ t: 'pumpe', pw: true }) === 'pumpe' && voiceOf({ t: 'pumpe', pw: false }) === null, 'Pumpe nur mit Strom');
check(voiceOf({ t: 'ofen1', melt: { left: 5 }, st: 'run' }) === 'ofen' && voiceOf({ t: 'ofen1', st: undefined }) === null, 'Ofen nur beim Schmelzen');
check(voiceOf({ t: 'brecher', st: 'lowPower', load: { stein: 10 } }) === null, 'Brecher bei Unterspannung still');
// Entfernung
check(loudness('bagger', 0) === 1 && loudness('bagger', 100) === 0, 'nah laut, weit weg still');
check(loudness('bagger', 10) > loudness('bagger', 30), 'mit Abstand leiser');
const bag = (x) => ({ t: 'bagger', on: true, state: 'run', x, y: 0, z: 0 });
check(mix([bag(5)], 0, 0, 0).bagger > mix([bag(5), bag(5)], 0, 0, 0).bagger - 1 && mix([bag(5), bag(5)], 0, 0, 0).bagger > mix([bag(5)], 0, 0, 0).bagger, 'zwei Bagger etwas lauter als einer');
check(Object.keys(mix([bag(200)], 0, 0, 0)).length === 0, 'weit entfernte Maschinen kosten nichts');
done();
