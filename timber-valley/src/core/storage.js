// Local persistence with a rolling backup. If the main slot is ever unreadable
// the backup is used instead, so a crash mid-write cannot lose a world.
//
// Behind those sit three snapshots: the world as it was left on each of the
// last days it was played, and before it was replaced by another world. They
// are the last resort when loading, and can be restored from Settings.
import { serialize, deserialize, upgradeSettings, DEFAULT_SETTINGS } from './state.js';

const KEY = 'timbervalley.save';
const BACKUP = 'timbervalley.save.backup';
const SETTINGS = 'timbervalley.settings';
const SNAPSHOTS = [0, 1, 2].map((i) => `timbervalley.snapshot.${i}`);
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

const dayOf = (ms) => { const d = new Date(ms || 0); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const read = (key) => { try { return deserialize(store.getItem(key)); } catch { return null; } };

// The readable snapshots, newest first.
export function listSnapshots() {
  return SNAPSHOTS.map((key) => ({ key, s: store.getItem(key) ? read(key) : null })).filter((x) => x.s)
    .map(({ key, s }) => ({ key, name: s.forestName, seed: s.seed, savedAt: s.savedAt || 0, day: s.time.day, buildings: [s, ...Object.values(s.elsewhere)].reduce((n, p) => n + p.buildings.length + p.modules.length, 0) }))
    .sort((x, y) => y.savedAt - x.savedAt);
}

// Keep a copy of a saved world. The same world on the same day keeps one
// copy; otherwise an empty or damaged slot is used, then the oldest.
function takeSnapshot(text) {
  let s;
  try { s = deserialize(text); } catch { return false; } // never rotate a damaged save in
  const list = listSnapshots();
  const same = list.find((x) => x.seed === s.seed && dayOf(x.savedAt) === dayOf(s.savedAt));
  const free = SNAPSHOTS.find((k) => !list.some((x) => x.key === k));
  try { store.setItem(same?.key ?? free ?? list[list.length - 1].key, text); return true; }
  catch (e) { console.warn('Snapshot failed', e); return false; }
}

// The day and world last written, so that the previous save only has to be
// read when either changes, not at every autosave.
let last = null;

export function saveGame(state, now = Date.now()) {
  const text = serialize(state, now);
  const prev = store.getItem(KEY);
  const mark = `${dayOf(now)}/${state.seed}`;
  if (prev && last !== mark) {
    const key = read(KEY) ? KEY : BACKUP;
    const old = read(key);
    if (old && `${dayOf(old.savedAt)}/${old.seed}` !== mark) takeSnapshot(store.getItem(key));
  }
  const write = () => { if (prev) store.setItem(BACKUP, prev); store.setItem(KEY, text); last = mark; };
  try { write(); return true; }
  catch {
    // Storage is full: today's world matters more than the oldest copy.
    for (const x of listSnapshots().reverse()) {
      store.removeItem(x.key);
      try { write(); return true; } catch { /* still full: drop the next */ }
    }
    console.warn('Save failed: storage is full');
    return false;
  }
}

export function loadGame() {
  for (const key of [KEY, BACKUP, LEGACY.save, LEGACY.backup, ...listSnapshots().map((x) => x.key)]) {
    const text = store.getItem(key);
    if (!text) continue;
    try { return { state: deserialize(text), fromBackup: key !== KEY && key !== LEGACY.save }; }
    catch (e) { console.warn(`Could not read ${key}`, e); }
  }
  return null;
}

// Make a snapshot the current world. The current one is kept as a snapshot,
// so a restore can itself be undone.
export function restoreSnapshot(key) {
  const text = SNAPSHOTS.includes(key) ? store.getItem(key) : null;
  if (!text) return false;
  try { deserialize(text); } catch { return false; }
  const cur = store.getItem(KEY);
  if (cur) takeSnapshot(cur);
  store.setItem(KEY, text);
  store.removeItem(BACKUP);
  last = null;
  return true;
}

// A copy of the world as it was last saved, before something takes its place.
export function keepCopy() {
  const cur = store.getItem(KEY);
  return !!cur && takeSnapshot(cur);
}

// Start over. The world being left is kept as a snapshot.
export function clearGame() {
  keepCopy();
  last = null;
  for (const k of [KEY, BACKUP, LEGACY.save, LEGACY.backup]) store.removeItem(k);
}
export function hasSave() { return [KEY, BACKUP, LEGACY.save, LEGACY.backup].some((k) => !!store.getItem(k)); }

export function loadSettings() {
  try { return upgradeSettings(JSON.parse(store.getItem(SETTINGS) || store.getItem(LEGACY.settings) || '{}')); }
  catch { return { ...DEFAULT_SETTINGS }; }
}
export function saveSettings(s) { try { store.setItem(SETTINGS, JSON.stringify(s)); } catch { /* ignore */ } }
