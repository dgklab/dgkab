import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createNewState, serialize, deserialize } from '../src/core/state.js';
import { summaryOf, wordsOf, since } from '../src/core/summary.js';
import { worldPicture } from '../src/ui/worldPicture.js';

const data = new Map();
let limit = Infinity, dieAfter = Infinity;
globalThis.localStorage = {
  getItem: (k) => data.get(k) ?? null,
  setItem: (k, v) => {
    let n = String(v).length; for (const [q, w] of data) if (q !== k) n += w.length;
    if (n > limit) throw new Error('QuotaExceededError');
    if (dieAfter-- <= 0) throw new Error('the page went away');
    data.set(k, String(v));
  },
  removeItem: (k) => { if (dieAfter-- <= 0) throw new Error('the page went away'); data.delete(k); },
};
const S = await import('../src/core/storage.js');
const made = {};
const world = (seed, forestName) => { const s = structuredClone(made[seed] ??= createNewState({ seed })); s.forestName = forestName; return s; };
const names = () => S.listWorlds().map((w) => w.name).sort();
const key = (name) => S.listWorlds().find((w) => w.name === name).key;
beforeEach(() => { limit = Infinity; dieAfter = Infinity; S.clearGame(); data.clear(); });
const start = (seed, name) => { assert.ok(S.makeWay()); const s = world(seed, name); assert.ok(S.saveGame(s)); return s; };

test('worlds: a new world puts the present one on the shelf, and either can be opened', () => {
  const a = start(1, 'A'); a.inventory.pine_log = 41; S.saveGame(a);
  start(2, 'B');
  assert.deepEqual(names(), ['A', 'B']);
  assert.equal(S.loadGame().state.forestName, 'B');
  assert.ok(S.openWorld(key('A')));
  const back = S.loadGame();
  assert.equal(back.state.forestName, 'A'); assert.equal(back.state.inventory.pine_log, 41); assert.equal(back.fromBackup, false);
  assert.deepEqual(names(), ['A', 'B'], 'both are still there, once each');
  assert.equal(S.listWorlds()[0].name, 'A', 'the one being played comes first');
});

test('worlds: going to and fro for a long time loses and doubles nothing', () => {
  for (let i = 1; i <= S.MAX_WORLDS; i++) start(i, `W${i}`);
  const all = names(); assert.equal(all.length, S.MAX_WORLDS);
  for (let i = 0; i < 60; i++) {
    const list = S.listWorlds(), w = list[1 + (i * 7) % (list.length - 1)];
    assert.ok(S.openWorld(w.key), `turn ${i}`); const s = S.loadGame().state; assert.equal(s.forestName, w.name);
    s.playTime++; S.saveGame(s); assert.deepEqual(names(), all);
  }
});

test('worlds: a full shelf says so and changes nothing', () => {
  for (let i = 1; i <= S.MAX_WORLDS; i++) start(i, `W${i}`);
  const before = new Map(data);
  assert.equal(S.roomForWorld(), false); assert.equal(S.makeWay(), false); assert.equal(S.copyWorld(key('W1')), false); assert.equal(S.bringWorld(world(9, 'New')), null);
  assert.deepEqual(new Map(data), before);
});

test('worlds: if the page goes away in the middle of a change, no world is lost', () => {
  for (let n = 0; n < 14; n++) {
    dieAfter = Infinity; S.clearGame(); data.clear();
    start(1, 'A'); start(2, 'B'); start(3, 'C');
    const to = key('A'); dieAfter = n;
    try { S.openWorld(to); } catch { /* that is the point */ }
    dieAfter = Infinity;
    assert.deepEqual([...new Set(names())], ['A', 'B', 'C'], `after ${n} writes`);
  }
});

test('worlds: storage filling up takes old copies, never a world', () => {
  start(1, 'A'); start(2, 'B');
  const size = () => [...data.values()].reduce((n, v) => n + v.length, 0);
  limit = size() + 10;
  assert.equal(S.makeWay() && S.saveGame(world(3, 'C')), S.listWorlds().some((w) => w.name === 'C'));
  assert.ok(names().includes('A') && names().includes('B'));
  assert.equal(S.openWorld(key('A')), S.loadGame().state.forestName === 'A');
  assert.ok(names().includes('A') && names().includes('B'));
});

test('worlds: copy, bring and remove', () => {
  const a = start(1, 'A');
  assert.ok(S.copyWorld(key('A'))); assert.deepEqual(names(), ['A', 'A (copy)']);
  a.inventory.pine_log = 9; S.saveGame(a); S.openWorld(key('A (copy)'));
  assert.notEqual(S.loadGame().state.inventory.pine_log, 9, 'the copy is as it was');
  assert.equal(S.bringWorld(deserialize(serialize(world(4, 'From a friend')))), 'From a friend');
  S.removeWorld(key('A')); assert.deepEqual(names(), ['A (copy)', 'From a friend']);
  assert.ok(S.listSnapshots().some((x) => x.name === 'A'), 'a copy is kept');
  S.restoreSnapshot(S.listSnapshots().find((x) => x.name === 'A').key);
  assert.deepEqual(names().filter((n) => n !== 'A'), ['A (copy)', 'From a friend'].filter((n) => names().includes(n)));
  assert.ok(names().includes('A') && names().includes('From a friend'));
});

test('worlds: removing the one being played leaves the others to be opened', () => {
  start(1, 'A'); start(2, 'B'); S.removeWorld(key('B'));
  assert.equal(S.hasSave(), false); const [w] = S.listWorlds(); assert.equal(w.name, 'A');
  assert.ok(S.openWorld(w.key)); assert.equal(S.loadGame().state.forestName, 'A'); assert.deepEqual(names(), ['A']);
});

test('worlds: a damaged one is shown, and never written over', () => {
  start(1, 'A'); data.set('timbervalley.world.0', '{"nope'); start(2, 'B');
  assert.equal(data.get('timbervalley.world.0'), '{"nope'); assert.equal(S.listWorlds().filter((w) => w.broken).length, 1);
  assert.equal(S.openWorld('timbervalley.world.0'), false); assert.equal(S.loadGame().state.forestName, 'B');
  assert.equal(S.openWorld('timbervalley.settings'), false, 'only worlds can be opened');
});

test('worlds: a game open in two windows is saved by the one opened last', () => {
  start(1, 'A'); S.claim(); assert.equal(S.isElsewhere(), false);
  data.set('timbervalley.turn', 'another window'); const before = data.get('timbervalley.save');
  assert.equal(S.isElsewhere(), true); assert.equal(S.saveGame(world(5, 'Mine')), false); assert.equal(data.get('timbervalley.save'), before);
  S.claim(); assert.equal(S.saveGame(world(1, 'A')), true);
});

test('worlds: put into words and a picture', () => {
  const s = world(1, '<b>A'); s.time.day = 10; const w = summaryOf(s);
  assert.equal(wordsOf(w), 'Day 11 · Winter · just begun');
  for (const l of ['night', 'dawn', 'day', 'dusk']) { const p = worldPicture({ ...w, buildings: 50, place: l === 'day' ? 'alpine' : 'meadow' }, l); assert.ok(!/NaN|undefined|<b>/.test(p)); assert.equal(p, worldPicture({ ...w, buildings: 50, place: l === 'day' ? 'alpine' : 'meadow' }, l)); }
  const now = new Date(2026, 5, 20, 12).getTime();
  assert.deepEqual([1e4, 6e5, 36e5, 1.8e7, 864e5, 2.6e8, 9e8].map((d) => since(now - d, now)), ['just now', '10 minutes ago', 'an hour ago', '5 hours ago', 'yesterday', '3 days ago', '10 June']);
});
