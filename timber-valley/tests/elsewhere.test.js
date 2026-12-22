// Timber from the other valley: say where it grows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { travelTo } from '../src/systems/travel.js';
import { growsElsewhere } from '../src/systems/nearby.js';

const names = (s, needs) => growsElsewhere(s, needs).map((f) => `${f.species.id}@${f.place.id}`);

test('spruce is pointed to the High Valley, once you have been there', () => {
  const g = newGame(), s = g.state, want = { spruce_plank: 6, spruce_beam: 1, pine_plank: 4, cord: 2 };
  assert.deepEqual(names(s, want), [], 'no spoilers');
  travelTo(s, 'alpine'); assert.deepEqual(names(s, { spruce_plank: 6 }), [], 'it grows all around');
  travelTo(s, 'vale'); assert.deepEqual(names(s, want), ['spruce@alpine'], 'said once, and pine grows here');
  s.inventory.spruce_plank = 6; assert.deepEqual(names(s, { spruce_plank: 6 }), []);
  delete s.inventory.spruce_plank; s.inventory.spruce_log = 1; assert.deepEqual(names(s, want), [], 'there are logs to saw');
  assert.deepEqual(names(s, { spruce_log: 3 }), ['spruce@alpine'], 'but not enough of them'); delete s.inventory.spruce_log; s.trees.push({ id: 1e6, sp: 'spruce', stage: 0 }); assert.deepEqual(names(s, want), [], 'some is growing here already');
});

test('what grows only at home is pointed home from the mountains', () => {
  const s = newGame().state; travelTo(s, 'alpine'); const here = new Set(s.trees.map((t) => t.sp));
  for (const sp of ['oak', 'cedar', 'silverwood']) assert.deepEqual(names(s, { [`${sp}_log`]: 1 }), here.has(sp) ? [] : [`${sp}@vale`]);
});

test('logs in the bag do not hide where the seeds are', () => {
  const s = newGame(12345).state; s.elsewhere = { alpine: {} }; s.inventory.spruce_log = 4;
  assert.deepEqual(names(s, { spruce_seed: 6 }), ['spruce@alpine']); assert.deepEqual(names(s, { spruce_plank: 6 }), []);
  s.inventory.spruce_seed = 6; assert.deepEqual(names(s, { spruce_seed: 6 }), []);
});
