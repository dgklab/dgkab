// Waiting less: batches, the mill, and an empty notice board.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { jobSeconds, enqueue } from '../src/systems/crafting.js';
import { RECIPE_BY_ID } from '../src/data/recipes.js';
import { updateCommissions, boardOf } from '../src/systems/commissions.js';
import { NOTE_EVERY } from '../src/data/commissions.js';

test('the rest of a batch takes half as long each, and the mill beats the hand saw', () => {
  const g = newGame(), r = RECIPE_BY_ID.cord, one = jobSeconds(g.state, r);
  assert.equal(jobSeconds(g.state, r, 5), one * 3);
  g.state.inventory.bark = 10; assert.equal(enqueue(g, 'cord', 5).job.total, one * 3);
  for (const sp of ['pine', 'oak', 'birch']) { const wb = RECIPE_BY_ID[`wb_${sp}_plank`], sm = RECIPE_BY_ID[`sm_${sp}_plank`]; assert.ok(sm.time < wb.time && sm.out[`${sp}_plank`] > wb.out[`${sp}_plank`]); }
});

test('an empty board is not empty for long', () => {
  const g = newGame(); g.state.buildings.push({ id: 999, type: 'notice_board', x: 1, z: 1, rot: 0 });
  updateCommissions(g, 1); const b = boardOf(g.state); assert.equal(b.open.length, 2);
  updateCommissions(g, NOTE_EVERY / 2); assert.equal(b.open.length, 2);
  b.open.length = 0; b.wait = 0; updateCommissions(g, NOTE_EVERY / 4); assert.equal(b.open.length, 1);
});
