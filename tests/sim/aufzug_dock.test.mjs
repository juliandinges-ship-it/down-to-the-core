import { check, done } from './_helpers.mjs';
import { liftDockDir } from '../../src/game/logistics.js';
const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-9;
check(near(liftDockDir(0, 0, -1), [0, -1]) && near(liftDockDir(0, 1, 0), [1, 0]), 'vorne und seitlich wie gezielt');
check(near(liftDockDir(0, 0.3, 0.954), [1, 0]) && near(liftDockDir(0, -0.3, 0.954), [-1, 0]), 'hinten (Winde) weicht zur näheren Seite aus');
check(near(liftDockDir(Math.PI / 2, 1, 0), [0, -1]) || near(liftDockDir(Math.PI / 2, 1, 0), [0, 1]), 'gilt auch gedreht');
done();
