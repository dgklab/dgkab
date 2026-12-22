// Sleeping until morning.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { sleep, bedtime, isBed, morningWords, MORNING } from '../src/systems/sleep.js';
import { Visitors } from '../src/systems/visitors.js';
import { boardOf } from '../src/systems/commissions.js';

test('from dusk to dawn one can sleep, and wakes in the morning', () => {
  for (const t of [0.8, 0.99, 0.05]) {
    const g = newGame(7), s = g.state; s.time.t = t; s.time.day = 3; const was = s.playTime;
    const r = sleep(g); assert.ok(r); assert.ok(Math.abs(s.time.t - MORNING) < 0.001, `${s.time.t}`); assert.equal(s.time.day, t > 0.5 ? 4 : 3); assert.equal(r.day, s.time.day);
    assert.ok(Math.abs(s.playTime - was - ((MORNING - t + 1) % 1) * 720) < 0.01, 'the night takes the time it takes'); assert.ok(!bedtime(s)); assert.equal(sleep(g), null, 'and not twice');
  }
  const g = newGame(7); g.state.time.t = 0.5; assert.equal(sleep(g), null); assert.ok(isBed('f_bed') && isBed('cabin') && !isBed('f_table'));
});

test('the workshops work on through the night, and seedlings grow', () => {
  const g = newGame(7), h = newGame(7);
  for (const x of [g, h]) x.state.time.t = 0.8;
  const t = g.state.trees.find((q) => q.stage < 3 && !q.stump), u = h.state.trees.find((q) => q.id === t.id); sleep(g);
  for (let i = 0; i < 0.46 * 720; i++) h.update(1);
  assert.ok(t.stage >= u.stage - 1 && t.stage <= u.stage + 1, 'as it would have without sleeping');
});

test('a note on its way is still pinned, and nobody is left standing', () => {
  const g = newGame(7), s = g.terrain.start, b = { id: 999, type: 'notice_board', x: s.x + 2, z: s.z + 1, rot: 0, day: 0 }; g.state.buildings.push(b); g.indexBuilding(b); g.visitors = new Visitors(g);
  boardOf(g.state); g.visitors.now = { patron: 'isa', note: { patron: 'isa', wants: { pine_log: 1 }, text: 'x' }, state: 'come', path: [], x: 1, z: 1 }; g.state.time.t = 0.9;
  assert.ok(sleep(g)); assert.equal(g.visitors.now, null); assert.ok(boardOf(g.state).open.some((n) => n.text === 'x'));
});

test('morning always has a word', () => { for (const n of [{ rain: 'snow' }, { rain: 'rain' }, { grown: 1 }, { grown: 4 }, { grown: 0 }]) assert.ok(morningWords(n).length > 10); });
