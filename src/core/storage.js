// Save slots in IndexedDB (much more room than localStorage). The game state is JSON; the dug world
// (voxel pages, see VoxelGrid.exportPages) is stored deflate-compressed next to it.
// The old single localStorage save is moved into slot 1 automatically.
import { SAVE_KEY } from '../game/game.js';

export const SLOTS = 3;
const DB = 'dttc', STORE = 'saves', LAST = 'dttc_last_slot';

function db() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(STORE, mode), st = t.objectStore(STORE);
    let out; const r = fn(st); if (r) r.onsuccess = () => { out = r.result; };
    t.oncomplete = () => { d.close(); res(out); };
    t.onerror = t.onabort = () => { d.close(); rej(t.error); };
  });
}

// ---- compression (CompressionStream where available, otherwise stored plain) ----
async function pack(obj, fast) {
  const txt = JSON.stringify(obj);
  if (fast || typeof CompressionStream === 'undefined') return { z: 0, d: txt };
  try {
    const buf = await new Response(new Blob([txt]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();
    return { z: 1, d: buf };
  } catch (e) { return { z: 0, d: txt }; }
}
async function unpack(p) {
  if (!p) return null;
  if (!p.z) return JSON.parse(p.d);
  const txt = await new Response(new Blob([p.d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  return JSON.parse(txt);
}

const info = (s) => ({ id: s.seed, name: s.name, day: s.day, money: s.money, runs: (s.meta && s.meta.runs) || 1, depth: Math.round((s.stats && s.stats.maxDepth) || 0), updated: Date.now() });

export async function migrateLocal() {
  try {
    const raw = localStorage.getItem(SAVE_KEY); if (!raw) return;
    const s = JSON.parse(raw);
    if (s && s.v === 1 && !(await tx('readonly', (st) => st.get('slot1')))) await saveSlot(1, s, s.vox || null);
    localStorage.removeItem(SAVE_KEY);
  } catch (e) { /* keep the old save where it is */ }
}
export async function listSlots() {
  const out = [];
  for (let n = 1; n <= SLOTS; n++) { const r = await tx('readonly', (st) => st.get('slot' + n)), b = r && await tx('readonly', (st) => st.get('alt' + n)); out.push(r ? { ...r.info, old: b ? b.info : null } : null); }
  return out;
}
async function read(key) {
  const r = await tx('readonly', (st) => st.get(key)); if (!r) return null;
  const s = JSON.parse(r.state);
  s.vox = await unpack(r.vox);
  return s;
}
// a save that cannot be read any more: the copy next to it is taken (s.fromCopy)
export async function loadSlot(n) {
  try { return await read('slot' + n); } catch (e) {
    const s = await read('alt' + n); if (!s) throw e;
    const b = await tx('readonly', (st) => st.get('alt' + n)); await tx('readwrite', (st) => st.put(b, 'slot' + n)); // (so the damaged one never becomes the copy)
    s.fromCopy = 1; return s;
  }
}
// 0.5.306: next to every slot lies a copy of an earlier state. It is renewed when it is ten minutes older than the save that is about to be
// overwritten, so there is always one from 10 to about 20 minutes ago – and at once when another mine takes the slot.
export const COPY_AFTER = 10 * 60 * 1000;
const other = (a, b) => a.id !== undefined && b.id !== undefined && a.id !== b.id; // (saves from before have no id)
export const wantsCopy = (old, copy, next) => !!old && (!copy || other(old, copy) || (!!next && other(next, old)) || (old.updated || 0) - (copy.updated || 0) >= COPY_AFTER);
// put the copy back; what was there becomes the copy, so it can be undone
export async function restoreCopy(n) {
  const a = await tx('readonly', (st) => st.get('slot' + n)), b = await tx('readonly', (st) => st.get('alt' + n)); if (!b) return false;
  await tx('readwrite', (st) => { st.put(a, 'alt' + n); return st.put(b, 'slot' + n); }); return true;
}
// ask the browser not to clear the saves when the disk gets full
export async function keepSaves() { try { const S = navigator.storage; return !!(S && S.persist && (await S.persisted() || await S.persist())); } catch (e) { return false; } }
// vox: result of grid.exportPages() (or null)
// fast: skip compression (page is closing – the write has to start right away)
export async function saveSlot(n, s, vox, fast = false) {
  const copy = { ...s }; delete copy.vox; delete copy.fromCopy;
  const rec = { info: info(s), state: JSON.stringify(copy), vox: vox ? await pack(vox, fast) : null };
  await tx('readwrite', (st) => {
    const w = st.get('slot' + n); // read and written in one go: also safe while the page is closing
    w.onsuccess = () => { const old = w.result; if (!old) { st.put(rec, 'slot' + n); return; }
      const c = st.get('alt' + n); c.onsuccess = () => { if (wantsCopy(old.info, c.result && c.result.info, rec.info)) st.put(old, 'alt' + n); st.put(rec, 'slot' + n); }; };
  });
  try { localStorage.setItem(LAST, String(n)); } catch (e) { /* ignore */ }
  return true;
}
export async function deleteSlot(n) { await tx('readwrite', (st) => { st.delete('alt' + n); return st.delete('slot' + n); }); }
export function lastSlot() { try { return +localStorage.getItem(LAST) || 1; } catch (e) { return 1; } }

// ---- files: a save as one .json file (also how a Steam version will import browser saves) ----
export async function exportSlot(n) {
  const s = await loadSlot(n); if (!s) return false;
  const blob = new Blob([JSON.stringify({ dttc: 1, save: s })], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `down-to-the-core_${(s.name || 'mine').replace(/[^\wäöüÄÖÜß-]+/g, '_')}_tag${s.day}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return true;
}
export async function importFile(file, n) {
  const j = JSON.parse(await file.text());
  const s = j && j.dttc ? j.save : j;
  if (!s || s.v !== 1 || !s.seed) throw new Error('bad file');
  await saveSlot(n, s, s.vox || null);
  return s;
}
