// Best times of all runs on this computer (0.5.283). Kept apart from the save slots, so a deleted or restarted run stays in the list.
// Later a Steam leaderboard can be fed from the same entries.
import { cleanBest } from '../game/zeit.js';
const KEY = 'dttc_bestzeiten';
export function loadBest() { try { return cleanBest(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return cleanBest(null); } }
export function saveBest(B) { try { localStorage.setItem(KEY, JSON.stringify(B)); return true; } catch (e) { return false; } }
