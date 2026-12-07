// runs every test: `node tests/run.mjs` (or `npm test`)
import { spawnSync } from 'child_process';
import { readdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
const here = dirname(fileURLToPath(import.meta.url));
const files = [join(here, 'logic.test.js'), ...readdirSync(join(here, 'sim')).filter((f) => f.endsWith('.test.mjs')).sort().map((f) => join(here, 'sim', f))];
let bad = [];
for (const f of files) {
  const name = f.split(/[\\/]/).pop();
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [f], { encoding: 'utf8', cwd: join(here, '..') });
  const ok = r.status === 0 && !/FAIL|✗/.test(r.stdout);
  console.log(`${ok ? '✓' : '✗'} ${name.padEnd(24)} ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  if (!ok) { bad.push(name); console.log((r.stdout || '').split('\n').filter((l) => /FAIL|✗|Error/.test(l)).join('\n'), r.stderr ? r.stderr.split('\n').slice(0, 6).join('\n') : ''); }
}
console.log(bad.length ? `\n${bad.length} von ${files.length} Testdateien fehlgeschlagen: ${bad.join(', ')}` : `\nAlle ${files.length} Testdateien bestanden.`);
process.exitCode = bad.length ? 1 : 0;
