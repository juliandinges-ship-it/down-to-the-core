// 0.5.308: hält den Code sauber – keine Importe, Exporte oder Texte, die niemand benutzt
import { check, done } from './_helpers.mjs';
import fs from 'node:fs';
import path from 'node:path';
const SRC = new URL('../../src', import.meta.url).pathname, ROOT = path.join(SRC, '..');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.js$/.test(e.name) ? [path.join(d, e.name)] : []));
const files = walk(SRC), text = new Map(files.map((f) => [f, fs.readFileSync(f, 'utf8')]));
const count = (t, n) => (t.match(new RegExp('(?<![\\w$])' + n.replace(/\$/g, '\\$') + '(?![\\w$])', 'g')) || []).length;

const badImp = [];
for (const [f, t] of text) for (const m of t.matchAll(/^import\s*\{([^}]+)\}\s*from/gm)) for (const q of m[1].split(',')) {
  const n = q.trim().split(/\s+as\s+/).pop(); if (n && count(t, n) < 2) badImp.push(path.basename(f) + ': ' + n);
}
check(!badImp.length, 'kein Import ohne Verwendung ' + badImp.join(', '));

const outside = ['tests/sim', 'tests/browser', 'tests/langzeit', 'tests/echt', '.'].flatMap((d) => (fs.existsSync(path.join(ROOT, d)) ? fs.readdirSync(path.join(ROOT, d)).filter((n) => /\.(mjs|js|py|html)$/.test(n)).map((n) => fs.readFileSync(path.join(ROOT, d, n), 'utf8')) : [])).join('\n');
const all = [...text.values()].join('\n'), dead = [];
for (const [f, t] of text) for (const m of t.matchAll(/^export (?:async )?(?:function|class|const|let) ([\w$]+)/gm)) if (count(all, m[1]) + count(outside, m[1]) < 2) dead.push(path.basename(f) + ': ' + m[1]);
check(!dead.length, 'keine Funktion ohne Verwendung ' + dead.join(', '));

globalThis.localStorage ||= { getItem: () => null, setItem() {} };
const { STR } = await import('../../src/ui/i18n.js'), de = Object.keys(STR.de), en = Object.keys(STR.en);
check(de.filter((k) => !(k in STR.en)).concat(en.filter((k) => !(k in STR.de))).length === 0, `jeder Text auf Deutsch und Englisch (${de.length})`);
const rest = [...text].filter(([f]) => !f.endsWith('i18n.js')).map(([, t]) => t).join('\n');
const dyn = /^(fail|issue|grp|act|loco|bg|sr|tbm|eimer)/; // put together in the code ('fail_' + reason …)
const idle = de.filter((k) => !dyn.test(k) && !count(rest, k)); check(!idle.length, 'kein Text ohne Verwendung ' + idle.join(', '));
const src = text.get(path.join(SRC, 'ui/i18n.js')), twice = []; for (const part of src.split(/^  en: \{/m)) { const seen = new Set(); for (const m of part.replace(/'(?:\\.|[^'\\])*'|`[^`]*`|"(?:\\.|[^"\\])*"/g, "''").matchAll(/([\w$]+):\s*''/g)) { if (seen.has(m[1])) twice.push(m[1]); seen.add(m[1]); } }
check(!twice.length, 'kein Text doppelt ' + twice.join(', '));
done();
