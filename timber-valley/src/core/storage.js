// Local persistence with a rolling backup. If the main slot is ever unreadable
// the backup is used instead, so a crash mid-write cannot lose a world.
import { serialize, deserialize, DEFAULT_SETTINGS } from './state.js';

const KEY = 'timbervalley.save';
const BACKUP = 'timbervalley.save.backup';
const SETTINGS = 'timbervalley.settings';
// The game was called Everwood until 0.4.1. Saves under the old keys still
// load; the next save writes the new keys.
const LEGACY = { save: 'everwood.save', backup: 'everwood.save.backup', settings: 'everwood.settings' };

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
  for (const key of [KEY, BACKUP, LEGACY.save, LEGACY.backup]) {
    const text = store.getItem(key);
    if (!text) continue;
    try { return { state: deserialize(text), fromBackup: key === BACKUP || key === LEGACY.backup }; }
    catch (e) { console.warn(`Could not read ${key}`, e); }
  }
  return null;
}

export function clearGame() { for (const k of [KEY, BACKUP, LEGACY.save, LEGACY.backup]) store.removeItem(k); }
export function hasSave() { return [KEY, BACKUP, LEGACY.save, LEGACY.backup].some((k) => !!store.getItem(k)); }

export function loadSettings() {
  try { return { ...DEFAULT_SETTINGS, ...JSON.parse(store.getItem(SETTINGS) || store.getItem(LEGACY.settings) || '{}') }; }
  catch { return { ...DEFAULT_SETTINGS }; }
}
export function saveSettings(s) { try { store.setItem(SETTINGS, JSON.stringify(s)); } catch { /* ignore */ } }
