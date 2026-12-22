import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createNewState } from '../src/core/state.js';

// A small localStorage with an optional size limit, in place before storage.js loads.
const data = new Map();
let limit = Infinity;
globalThis.localStorage = {
  getItem: (k) => data.get(k) ?? null,
  setItem: (k, v) => {
    let n = String(v).length; for (const [q, w] of data) if (q !== k) n += w.length;
    if (n > limit) throw new Error('QuotaExceededError');
    data.set(k, String(v));
  },
  removeItem: (k) => data.delete(k),
};
const { listWorlds, openWorld, saveGame, loadGame, clearGame, keepCopy, hasSave, listSnapshots, restoreSnapshot } = await import('../src/core/storage.js');
const at = (d, h = 12) => new Date(2026, 5, d, h).getTime();
const world = (seed = 7, forestName = 'Home') => createNewState({ seed, forestName });

beforeEach(() => { limit = Infinity; clearGame(); data.clear(); });

test('snapshots: one for each of the last three days played', () => {
  const s = world();
  for (let d = 1; d <= 6; d++) { s.time.day = d; saveGame(s, at(d, 9)); saveGame(s, at(d, 20)); }
  const list = listSnapshots();
  assert.deepEqual(list.map((x) => x.day), [5, 4, 3], 'as each earlier day was left; today is the live save');
  assert.equal(list[0].savedAt, at(5, 20));
});

test('snapshots: a world survives when both the save and the backup are damaged', () => {
  const s = world();
  s.inventory.pine_log = 42;
  saveGame(s, at(1)); saveGame(s, at(2)); saveGame(s, at(2, 13));
  data.set('timbervalley.save', '{"broken'); data.set('timbervalley.save.backup', 'nonsense');
  const r = loadGame();
  assert.equal(r.state.inventory.pine_log, 42);
  assert.equal(r.fromBackup, true);
});

test('snapshots: a damaged save is never rotated in', () => {
  const s = world();
  saveGame(s, at(1)); saveGame(s, at(1, 13));
  data.set('timbervalley.save', '{"broken');
  saveGame(s, at(2));
  assert.equal(listSnapshots().length, 1, 'the readable backup is kept instead');
  assert.equal(listSnapshots()[0].savedAt, at(1));
});

test('snapshots: starting over or importing another world keeps the old one', () => {
  saveGame(world(1, 'Old'), at(1));
  clearGame();
  assert.equal(hasSave(), false);
  assert.equal(listSnapshots()[0].name, 'Old');
  saveGame(world(2, 'Second'), at(1, 14));
  saveGame(world(3, 'Imported'), at(1, 15));
  assert.deepEqual(listSnapshots().map((x) => x.name), ['Second', 'Old']);
});

test('snapshots: importing an older save of the same forest on the same day keeps the newer one', () => {
  const s = world(1, 'Older'); assert.equal(keepCopy(), false, 'nothing to keep yet');
  s.inventory.pine_log = 9; saveGame(s, at(1, 9));
  keepCopy(); saveGame(world(1, 'Older'), at(1, 10)); saveGame(world(1, 'Older'), at(1, 11));
  const [copy] = listSnapshots(); assert.ok(copy); restoreSnapshot(copy.key);
  assert.equal(loadGame().state.inventory.pine_log, 9);
});

test('snapshots: a restore can be undone', () => {
  saveGame(world(1, 'Old'), at(1)); clearGame();
  saveGame(world(2, 'New'), at(1, 14));
  assert.equal(restoreSnapshot(listSnapshots()[0].key), true);
  assert.equal(loadGame().state.forestName, 'Old');
  assert.equal(openWorld(listWorlds().find((x) => x.name === 'New').key), true, 'the other world waits on the shelf');
  assert.equal(loadGame().state.forestName, 'New');
  // An earlier day of the same world takes its place, and leaves a copy.
  const s = world(2, 'New'); s.time.day = 5; saveGame(s, at(2)); s.time.day = 6; saveGame(s, at(3));
  assert.equal(restoreSnapshot(listSnapshots().find((x) => x.day === 5).key), true); assert.equal(loadGame().state.time.day, 5);
  assert.equal(restoreSnapshot(listSnapshots().find((x) => x.day === 6).key), true); assert.equal(loadGame().state.time.day, 6);
  assert.equal(restoreSnapshot('timbervalley.settings'), false);
});

test('snapshots: give way when storage is full', () => {
  const s = world();
  for (let d = 1; d <= 4; d++) saveGame(s, at(d));
  limit = [...data.values()].reduce((n, v) => n + v.length, 0);
  s.forestName = 'A considerably longer name than before';
  assert.equal(saveGame(s, at(4, 18)), true);
  assert.equal(loadGame().state.forestName, s.forestName);
  assert.equal(listSnapshots().length, 2);
});
