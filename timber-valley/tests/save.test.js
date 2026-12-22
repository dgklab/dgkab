import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNewState, serialize, deserialize, migrate, exportSave, importSave, SAVE_VERSION } from '../src/core/state.js';
import { Game } from '../src/core/game.js';
import { fellOne } from './helpers.js';

test('save round-trip preserves the world', () => {
  const s = createNewState({ seed: 4242, forestName: 'Hollow Pines' });
  const g = new Game(s);
  fellOne(g, 'pine');
  const back = deserialize(serialize(g.state));
  assert.equal(back.forestName, 'Hollow Pines');
  assert.deepEqual(back.inventory, g.state.inventory);
  assert.equal(back.trees.length, g.state.trees.length);
  const g2 = new Game(back);
  assert.equal(g2.terrain.tiles.length, g.terrain.tiles.length, 'terrain regenerates from seed');
});

test('version 1 saves migrate forward', () => {
  const s = createNewState({ seed: 7 });
  const v1 = JSON.parse(serialize(s));
  v1.version = 1; v1.weather = 'rain'; delete v1.bookmarks; v1.stats = { felled: { pine: 3 } };
  const m = migrate(v1);
  assert.equal(m.version, SAVE_VERSION);
  assert.deepEqual(m.weather.type, 'rain');
  assert.deepEqual(m.bookmarks, []);
  assert.equal(m.stats.felled.pine, 3);
  assert.equal(m.stats.planted, 0);
});

test('damaged and future saves are rejected rather than half-loaded', () => {
  assert.throws(() => deserialize('{"version":2}'));
  assert.throws(() => deserialize('not json'));
  const s = JSON.parse(serialize(createNewState({ seed: 1 })));
  s.version = SAVE_VERSION + 1;
  assert.throws(() => deserialize(JSON.stringify(s)), /newer/);
});

test('export / import string round-trips (unicode names too)', () => {
  const s = createNewState({ seed: 99, forestName: 'Skogsgläntan 🌲' });
  const back = importSave(exportSave(s));
  assert.equal(back.forestName, 'Skogsgläntan 🌲');
});

test('version 8 saves wake up in Stillwood Valley, with nothing elsewhere', () => {
  const s = createNewState({ seed: 7 }); s.version = 8; delete s.place; delete s.elsewhere;
  const m = deserialize(JSON.stringify(s));
  assert.equal(m.version, SAVE_VERSION); assert.equal(m.place, 'vale'); assert.deepEqual(m.elsewhere, {});
  assert.equal(new Game(m).terrain.place, 'vale');
});

test('a forest that never had a name of its own follows the new name of the game, once', () => {
  const old = JSON.parse(serialize(createNewState({ seed: 3 }))); delete old.named;
  for (const [was, is] of [['Timber Valley', 'Stillwood Valley'], ['Everwood', 'Stillwood Valley'], ['Mossy Hollow', 'Mossy Hollow']]) assert.equal(deserialize(JSON.stringify({ ...old, forestName: was })).forestName, is);
  const s = deserialize(JSON.stringify(old)); s.forestName = 'Timber Valley'; // chosen, this time
  assert.equal(deserialize(serialize(s)).forestName, 'Timber Valley');
});
