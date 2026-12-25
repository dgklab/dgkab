import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { someOf } from '../src/systems/guide.js';

test('the trees that show what kind is meant are of that kind, grown, near, and the closest first', () => {
  const g = newGame(77), p = g.state.player;
  for (const sp of ['pine', 'oak', 'birch']) {
    const l = someOf(g, sp), far = l.map((t) => Math.hypot(t.x + 0.5 - p.x, t.z + 0.5 - p.z));
    assert.ok(l.length > 0 && l.length <= 7 && l.every((t) => t.sp === sp && t.stage >= 3 && !t.stump), sp);
    assert.deepEqual(far, [...far].sort((a, b) => a - b)); assert.ok(far.at(-1) <= 13);
  }
  const first = someOf(g, 'pine')[0]; first.stump = 100; assert.ok(!someOf(g, 'pine').includes(first));
  assert.deepEqual(someOf(g, 'willow'), []); // none here
});

test('a tree that is too hard says so once, on a slim card', async () => {
  const { treeCard } = await import('../src/ui/treeCard.js'), { newGame } = await import('./helpers.js'), g = newGame(5), t = g.state.trees.find((q) => q.sp === 'oak' && q.stage >= 2);
  const card = treeCard(g, t); assert.match(card, /Needs a felling axe/); assert.equal(card.match(/felling axe/g).length, 1); assert.doesNotMatch(card, /If left|Gives|data-ctx="fell"/); assert.match(card, /data-ctx="closer"/);
});
