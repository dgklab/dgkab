// Saves written by earlier versions of the game (tests/fixtures, each made by
// that version's own code and cut down to forty trees) must open today with
// everything in them, and the valley they stand in must not have moved.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { deserialize, serialize, createNewState } from '../src/core/state.js';
import { Game } from '../src/core/game.js';

const dir = new URL('./fixtures/', import.meta.url);
for (const f of fs.readdirSync(dir).filter((n) => n.startsWith('save-'))) test(`${f} opens with nothing lost`, () => {
  const text = fs.readFileSync(new URL(f, dir), 'utf8'), old = JSON.parse(text), s = deserialize(text), g = new Game(s, { dayLength: 720 });
  assert.equal(s.trees.length, 40);
  assert.deepEqual(s.buildings.map((b) => [b.type, b.x, b.z]), old.buildings.map((b) => [b.type, b.x, b.z]));
  assert.deepEqual(s.inventory, old.inventory);
  for (const k of Object.keys(old.journal)) assert.ok(s.journal[k] !== undefined, k);
  for (const t of s.trees) assert.notEqual(g.terrain.tiles[t.z * g.terrain.W + t.x], 1, 'a tree in the water');
  g.catchUp(4000); for (let i = 0; i < 400; i++) g.update(0.5);
  assert.ok(deserialize(serialize(g.state)));
});

// Whoever has a home on the bank wants the bank to stay. A deliberate change
// to the shape of the land needs new sums here, and a plan for old worlds.
test('the land has not moved', () => {
  const sum = (seed) => { const g = new Game(createNewState({ seed }), {}); return createHash('sha1').update(Buffer.from(g.terrain.tiles)).digest('hex').slice(0, 12); };
  assert.deepEqual([12345, 7, 41].map(sum), ['00627cf1768b', '29c5ea04df54', '6dc9b1ea3f5a']);
});
