// Run before each commit: node tools/bump-version.mjs
// Writes the next build number and the current time (Berlin) into src/version.js – shown bottom-left in the game.
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const n = Number(execSync('git rev-list --count HEAD').toString().trim()) + 1;
const t = new Date().toLocaleString('de-DE', { timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
writeFileSync(new URL('../src/version.js', import.meta.url),
  `// Updated before every commit with: node tools/bump-version.mjs\nexport const VERSION = '0.5.${n}';\nexport const BUILD_TIME = '${t.replace(',', '')}';\n`);
console.log('version 0.5.' + n, t);
