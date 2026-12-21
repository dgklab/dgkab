// Local persistence with a rolling backup. If the main slot is ever unreadable
// the backup is used instead, so a crash mid-write cannot lose a world.
import { serialize, deserialize, DEFAULT_SETTINGS } from './state.js';

const KEY = 'everwood.save';
const BACKUP = 'everwood.save.backup';
const SETTINGS = 'everwood.settings';

const mem = new Map();
const store = (() => {
  try {
    const ls = globalThis.localStorage;
    const t = '__ew_test__'; ls.setItem(t, '1'); ls.removeItem(t);
    return ls;
  } catch {
    return { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  }
})();

export function saveGame(state) {
  const text = serialize(state);
  const prev = store.getItem(KEY);
  try {
    if (prev) store.setItem(BACKUP, prev);
    store.setItem(KEY, text);
    return true;
  } catch (e) {
    console.warn('Save failed', e);
    return false;
  }
}

export function loadGame() {
  for (const key of [KEY, BACKUP]) {
    const text = store.getItem(key);
    if (!text) continue;
    try { return { state: deserialize(text), fromBackup: key === BACKUP }; }
    catch (e) { console.warn(`Could not read ${key}`, e); }
  }
  return null;
}

export function clearGame() { store.removeItem(KEY); store.removeItem(BACKUP); }
export function hasSave() { return !!store.getItem(KEY) || !!store.getItem(BACKUP); }

export function loadSettings() {
  try { return { ...DEFAULT_SETTINGS, ...JSON.parse(store.getItem(SETTINGS) || '{}') }; }
  catch { return { ...DEFAULT_SETTINGS }; }
}
export function saveSettings(s) { try { store.setItem(SETTINGS, JSON.stringify(s)); } catch { /* ignore */ } }
