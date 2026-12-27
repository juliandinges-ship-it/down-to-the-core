// 0.5.306: neben jedem Spielstand liegt eine Sicherung; Laden nur, was gebraucht wird; Engine liegt im Spiel
import { check, done } from './_helpers.mjs';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { wantsCopy, COPY_AFTER, saveSlot, loadSlot, listSlots, restoreCopy, deleteSlot } from '../../src/core/storage.js';
const M = 60000, at = (min, id = 1) => ({ id, updated: min * M });
check(!wantsCopy(undefined, undefined, at(0)), 'erster Stand: nichts zu sichern'); check(wantsCopy(at(0), undefined, at(2)), 'zweiter Stand: der erste wird die Sicherung');
{ let slot = null, alt = null, min = 1e9, max = 0; for (let m = 0; m <= 240; m += 2) { const n = at(m); if (wantsCopy(slot, alt, n)) alt = slot; slot = n; if (m >= 30) { const age = m - alt.updated / M; min = Math.min(min, age); max = Math.max(max, age); } } check(min >= 2 && max <= 14, `Sicherung ist ${min} bis ${max} min alt`); check(max >= COPY_AFTER / M, 'sie liegt weit genug zurück'); }
check(wantsCopy(at(5, 1), at(3, 1), at(6, 2)), 'neues Spiel auf dem Platz: das alte wird sofort gesichert'); check(!wantsCopy({ updated: 5 * M }, at(3), at(6)), 'alte Stände ohne Kennung stören nicht');
// ---- kleine Nachbildung der Browser-Datenbank
const store = new Map(), ask = (v) => { const r = {}; queueMicrotask(() => { r.result = v; r.onsuccess && r.onsuccess(); }); return r; };
globalThis.indexedDB = { open: () => { const r = {}; queueMicrotask(() => { r.result = { close() {}, transaction() { const t = {}; let n = 0; const st = { get: (k) => (n++, ask(structuredClone(store.get(k)))), put: (v, k) => { n++; store.set(k, structuredClone(v)); return ask(); }, delete: (k) => { n++; store.delete(k); return ask(); } }; t.objectStore = () => st; setTimeout(() => t.oncomplete && t.oncomplete(), 5); return t; } }; r.onsuccess(); }); return r; } };
globalThis.localStorage = { setItem() {}, getItem() {} };
const S = (day, seed = 7) => ({ v: 1, seed, name: 'Mine ' + seed, day, money: day * 10, stats: { maxDepth: day } }), now = Date.now; let T = 1e12; Date.now = () => T;
await saveSlot(1, S(1), { p: {} }); T += 2 * M; await saveSlot(1, S(2), null); T += 2 * M; await saveSlot(1, S(3), null); let L = await listSlots();
check(L[0].day === 3 && L[0].old.day === 1 && L[1] === null, 'Übersicht zeigt Stand und Sicherung'); T += 12 * M; await saveSlot(1, S(9), null); await saveSlot(1, S(10), null); L = await listSlots(); check(L[0].day === 10 && L[0].old.day === 9, 'nach zwölf Minuten rückt die Sicherung nach');
check(await restoreCopy(1) && (await loadSlot(1)).day === 9 && (await listSlots())[0].old.day === 10, 'zurückgeholt, und der andere Stand ist nicht weg'); await restoreCopy(1); check((await loadSlot(1)).day === 10, 'auch das geht zurück');
store.get('slot1').state = '{"kaputt'; const f = await loadSlot(1); check(f.day === 9 && f.fromCopy === 1, 'beschädigter Stand: die Sicherung wird geladen'); check((await loadSlot(1)).day === 9 && !(await loadSlot(1)).fromCopy, 'und ersetzt den beschädigten'); await saveSlot(1, f, null); check(!JSON.parse(store.get('slot1').state).fromCopy, 'der Hinweis wird nicht mitgespeichert');
await saveSlot(1, S(1, 99), null); check((await listSlots())[0].old.name === 'Mine 7', 'überschriebene Mine lässt sich zurückholen'); await deleteSlot(1); check(!store.size, 'Löschen entfernt beides'); check(!(await restoreCopy(2)), 'ohne Sicherung passiert nichts'); Date.now = now;
// ---- Start ohne Internet
const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8'); check(!/https?:\/\//.test(html), 'index.html lädt nichts aus dem Netz'); for (const m of html.matchAll(/(?:src|href)="(?!data:)([^"]+)"/g)) check(existsSync(new URL('../../' + m[1], import.meta.url)), m[1] + ' liegt im Spiel');
check(statSync(new URL('../../lib/babylon/babylon.js', import.meta.url)).size > 8e6 && existsSync(new URL('../../lib/babylon/LICENSE.md', import.meta.url)), 'Engine mit Lizenztext');
done();
