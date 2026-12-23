// The simulated player of tools/pacing.mjs gets through, and is never left long
// without something new.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { play } from '../tools/pacing.mjs';

test('something new every few minutes, all the way', () => {
  for (const seed of [12345, 7, 31337]) {
    const r = play(seed);
    assert.deepEqual(r.missing, [], `seed ${seed}`);
    // Until the cabin stands: one thing at a time, and never everything at once.
    const cabin = r.goals.find((q) => q.id === 'g_cabin').t, early = r.told.filter((b) => b.t < cabin), apart = early.slice(1).map((b, i) => b.t - early[i].t);
    assert.ok(early.length <= 20 && r.news.filter(([t]) => t < cabin).length > 30, `seed ${seed}: ${early.length} told`);
    assert.ok(Math.min(...apart) >= 6, `seed ${seed}: ${Math.min(...apart)} s apart`);
    const { bag, craft, plant, photo } = r.tools; assert.ok(bag < craft && craft < plant && plant <= photo && photo < 600);
    assert.ok(r.gaps[0].min < 4, `seed ${seed}: ${r.gaps[0].min.toFixed(1)} minutes without news from minute ${(r.gaps[0].from / 60).toFixed(0)}`);
    // Little time is spent only waiting, and few branches are left lying (over
    // eight seeds the number swings between 2 and 24 with 15 as the mean).
    const all = Object.values(r.spent).reduce((a, b) => a + b, 0); assert.ok(r.spent.waiting / all <= 0.25, `seed ${seed}: waiting ${Math.round(r.spent.waiting / all * 100)} %`);
    assert.ok((r.left.branch || 0) <= 25, `seed ${seed}: ${r.left.branch} branches left`);
  }
});
