// The kantele: every string fits every tune, and nothing can go wrong.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { Playing, canPlay } from '../src/systems/playing.js';
import { STRINGS, TUNE_OF, LISTENING } from '../src/data/strings.js';
import { PATRONS } from '../src/data/commissions.js';
import { mulberry32 } from '../src/core/rng.js';
import { WISHES, wishDone } from '../src/data/wishes.js';

test('no two strings within reach of each other grate', () => {
  for (const a of STRINGS) for (const b of STRINGS) assert.ok(![1, 6, 11].includes(Math.abs(a - b) % 12), `${a} and ${b}`);
  assert.deepEqual([...STRINGS].sort((a, b) => a - b), STRINGS);
});

test('only whoever has one, at home, can play', () => {
  const g = newGame(1); assert.ok(!canPlay(g)); g.state.inventory.kantele = 1; assert.ok(canPlay(g)); g.guest = true; assert.ok(!canPlay(g));
});

test('twelve notes make a tune, once a sitting; a slip of the finger is nothing', () => {
  const g = newGame(1), y = new Playing(g), wish = WISHES.find((w) => w.id === 'tune'); let sounded = 0; g.on('string', () => sounded++);
  for (const i of [-1, 8, NaN, undefined, 2.5]) y.pluck(i); assert.ok(sounded <= 1);
  y.n = 0; for (let i = 0; i < TUNE_OF * 3; i++) y.pluck(i % 8);
  assert.equal(g.state.stats.tunes, 1); assert.ok(wishDone(g.state, wish));
});

test('left to itself it plays in phrases, on every string, for as long as you like', () => {
  const g = newGame(1); g.rnd = Object.assign(mulberry32(5), {}); const y = new Playing(g), at = []; let t = 0; g.on('string', ({ i, soft }) => { assert.ok(soft && Number.isInteger(i) && i >= 0 && i < 8); at.push([t, i]); });
  for (; t < 60; t += 0.05) y.update(0.05); assert.equal(at.length, 0, 'not before it is asked');
  y.toggle(); for (; t < 660; t += 0.05) y.update(0.05, 0.47);
  assert.equal(new Set(at.map((n) => n[1])).size, 8); const gaps = at.slice(1).map((n, i) => n[0] - at[i][0]);
  assert.ok(at.length > 400 && at.length < 1100, `${at.length} notes in ten minutes`); assert.ok(Math.max(...gaps) > 1.8 && Math.max(...gaps) < 5);
});

test('a friend by the fire says one thing, in a pause', () => {
  const g = newGame(1), y = new Playing(g), p = g.state.player, said = []; g.on('listened', (e) => said.push(e));
  g.visitors = { people: () => [{ patron: 'maren', state: 'sit', x: p.x + 2, z: p.z }] };
  for (let i = 0; i < 30; i++) { y.pluck(i % 8); y.update(0.3); } assert.equal(said.length, 0, 'nobody interrupts');
  for (let i = 0; i < 100; i++) y.update(0.1); assert.deepEqual(said, [{ patron: 'maren', line: LISTENING.maren }]);
  for (const [k, q] of Object.entries(PATRONS)) assert.equal(!!LISTENING[k], !q.place, k);
});

test('a bird sings the last three notes back in a pause, and leaves room in between', () => {
  const g = newGame(1), y = new Playing(g), back = []; g.on('answer', ({ notes }) => back.push(notes));
  y.pluck(2); y.pluck(4); for (let i = 0; i < 30; i++) y.update(0.1); assert.equal(back.length, 0, 'two notes are not a phrase');
  for (const i of [0, 3, 5, 7]) { y.pluck(i); y.update(0.3); } assert.equal(back.length, 0, 'never on top of the playing');
  for (let i = 0; i < 30; i++) y.update(0.1); assert.deepEqual(back, [[3, 5, 7]]);
  for (const i of [1, 2, 3]) y.pluck(i); for (let i = 0; i < 30; i++) y.update(0.1); assert.equal(back.length, 1, 'not every time');
  for (let i = 0; i < 90; i++) y.update(0.1); for (const i of [1, 2, 3]) y.pluck(i); for (let i = 0; i < 30; i++) y.update(0.1); assert.equal(back.length, 2);
});
