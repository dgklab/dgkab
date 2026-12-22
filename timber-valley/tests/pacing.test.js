// The simulated player of tools/pacing.mjs gets through, and is never left long
// without something new.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { play } from '../tools/pacing.mjs';

test('something new every few minutes, all the way', () => {
  for (const seed of [12345, 7, 31337]) {
    const r = play(seed);
    assert.deepEqual(r.missing, [], `seed ${seed}`);
    assert.ok(r.gaps[0].min < 4, `seed ${seed}: ${r.gaps[0].min.toFixed(1)} minutes without news from minute ${(r.gaps[0].from / 60).toFixed(0)}`);
  }
});
