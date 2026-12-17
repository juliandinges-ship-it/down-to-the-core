import { check, done } from './_helpers.mjs';
import { sunAt, sunAngle } from '../../src/game/power.js';
import { Game, newState } from '../../src/game/game.js';

check(sunAt(5 * 60) < 1e-9 && sunAt(22 * 60) < 1e-9, 'Sonnenaufgang 5 Uhr, Untergang 22 Uhr');
check(sunAt(6 * 60) > 0.1 && sunAt(21 * 60) > 0.1 && Math.abs(sunAt(13.5 * 60) - 1) < 1e-9, 'dazwischen hell, am höchsten 13:30');
check(sunAt(23 * 60) === 0 && sunAt(0) === 0 && sunAt(4 * 60) === 0, 'nachts keine Sonne');
let jump = 0; for (let m = 0; m < 1440; m++) jump = Math.max(jump, Math.abs(Math.sin(sunAngle(m + 1)) - Math.sin(sunAngle(m))));
check(jump < 0.01, 'kein Lichtsprung, auch nicht um Mitternacht');
{ const s = newState(1), g = new Game(s, { insideProperty: () => true }); let n = 0; const emit = g.emit.bind(g); g.emit = (e) => { if (e.type === 'closingSoon') n++; emit(e); };
  s.minute = 22 * 60 + 50; for (let i = 0; i < 200; i++) g.tick(0.25);
  check(n === 1 && s.minute > 23 * 60, 'Hinweis eine Stunde vor Ladenschluss, genau einmal'); }
done();
