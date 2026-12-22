// Local persistence with a rolling backup. If the main slot is ever unreadable
// the backup is used instead, so a crash mid-write cannot lose a world.
//
// Behind those sit three snapshots: the world as it was left on each of the
// last days it was played, and before it was replaced by another world. They
// are the last resort when loading, and can be restored from Settings.
//
// There can be several worlds. The one being played lives in the main slot, as
// it always has; the others rest on a shelf, each under a key of its own.
import { serialize, deserialize, upgradeSettings, DEFAULT_SETTINGS } from './state.js';
import { summaryOf } from './summary.js';

const KEY = 'timbervalley.save';
const BACKUP = 'timbervalley.save.backup';
const SETTINGS = 'timbervalley.settings';
const TURN = 'timbervalley.turn';
export const MAX_WORLDS = 6;
const SHELF = Array.from({ length: MAX_WORLDS }, (_, i) => `timbervalley.world.${i}`);
const SNAPSHOTS = [0, 1, 2].map((i) => `timbervalley.snapshot.${i}`);
// The keys keep the name the game had when they were made (Timber Valley), so
// that nobody's world is left behind. It was called Everwood until 0.4.1. Saves under the old keys still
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

// The same page can be open twice. The one that opened a world last is the one
// that saves; the other would write its own world over it.
let turn = null;
export function claim() { turn = `${Date.now()}.${Math.random()}`; try { store.setItem(TURN, turn); } catch { turn = null; } }
export const isElsewhere = () => !!turn && (store.getItem(TURN) ?? turn) !== turn;

// True when it was written.
export function saveGame(state, now = Date.now()) {
  if (isElsewhere()) return false;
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
  const cur = currentText();
  // A copy of another world: the one being played goes to the shelf instead.
  if (cur && !(deserialize(cur).seed !== deserialize(text).seed && shelve(cur))) takeSnapshot(cur);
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

// ---------- Several worlds
const MAIN = [KEY, BACKUP, LEGACY.save, LEGACY.backup];
const currentText = () => { for (const k of MAIN) { const text = store.getItem(k); if (text) try { deserialize(text); return text; } catch { /* the next one */ } } return null; };
const emptyMain = () => { last = null; for (const k of MAIN) store.removeItem(k); };
// Write, and if storage is full let the oldest copies go, but never a world.
function put(key, text) {
  try { store.setItem(key, text); return true; } catch { /* full */ }
  for (const x of listSnapshots().reverse()) { store.removeItem(x.key); try { store.setItem(key, text); return true; } catch { /* still full */ } }
  return false;
}
const used = () => SHELF.filter((k) => store.getItem(k)).length;
function shelve(text) {
  const free = SHELF.find((k) => !store.getItem(k));
  return !!free && used() < MAX_WORLDS - 1 && put(free, text);
}

// Every world: the one last played first, then the others, newest first.
// One that cannot be read is listed too, so that it does not vanish unseen.
export function listWorlds() {
  const cur = currentText(), list = cur ? [{ key: KEY, current: true, ...summaryOf(deserialize(cur)) }] : [];
  const rest = SHELF.filter((k) => store.getItem(k)).map((key) => { const s = read(key); return s ? { key, ...summaryOf(s) } : { key, broken: true, savedAt: 0 }; });
  return [...list, ...rest.sort((a, b) => b.savedAt - a.savedAt)];
}
export const roomForWorld = () => used() + (currentText() ? 1 : 0) < MAX_WORLDS;

// Play another world. The present one is put on the shelf before anything is
// written over, so a crash half-way leaves one too many, never one too few.
export function openWorld(key) {
  if (key === KEY) return hasSave();
  const text = SHELF.includes(key) ? store.getItem(key) : null, cur = currentText();
  if (!text) return false;
  try { deserialize(text); } catch { return false; }
  if (cur) {
    const free = SHELF.find((k) => !store.getItem(k));
    if (!free || !put(free, cur)) return false;
  }
  emptyMain();
  if (!put(KEY, text)) return false; // both are on the shelf still
  store.removeItem(key);
  return true;
}
// Make way for a new world: the present one goes to the shelf. False, with
// nothing changed, when there is no room for it.
export function makeWay() {
  const cur = currentText();
  if (cur && !shelve(cur)) return false;
  emptyMain();
  return true;
}
// Another world just like this one, as it is now.
export function copyWorld(key) {
  const text = key === KEY ? currentText() : SHELF.includes(key) ? store.getItem(key) : null;
  if (!text || !roomForWorld()) return false;
  try { const s = deserialize(text); s.forestName = `${s.forestName.replace(/ \(copy\)$/, '').slice(0, 33)} (copy)`; return shelve(serialize(s, s.savedAt)); } catch { return false; }
}
// Put a world from a save string on the shelf. Returns its name, or null when full.
export function bringWorld(state) { return roomForWorld() && shelve(serialize(state)) ? state.forestName : null; }
// Take a world away. A copy stays among the earlier copies, for as long as
// there is room for it there.
export function removeWorld(key) {
  const text = key === KEY ? currentText() : SHELF.includes(key) ? store.getItem(key) : null;
  if (text) takeSnapshot(text);
  if (key === KEY) emptyMain(); else if (SHELF.includes(key)) store.removeItem(key);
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
