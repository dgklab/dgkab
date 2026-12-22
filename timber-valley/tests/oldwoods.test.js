// A forest left alone for a long time stays varied, and keeps what you planted.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { updateForest, WILD_ANCIENTS } from '../src/systems/forest.js';

const wildOld = (s) => s.trees.filter((t) => t.stage === 4 && !t.planted).length;
const young = (s) => s.trees.filter((t) => t.stage < 3).length;

test('after thirty hours there are still young trees, and ancient ones are still rare', () => {
  const g = newGame(7), s = g.state, kinds = new Set(s.trees.map((t) => t.sp));
  const mine = s.trees.filter((t) => t.stage === 3).slice(0, 20); for (const t of mine) t.planted = true;
  const p = s.player;
  for (let i = 0; i < 30 * 720; i++) { if (i % 720 === 0) { p.x = 12 + (i / 720 * 17) % 40; p.z = 12 + (i / 720 * 11) % 40; } updateForest(g, 5); }
  assert.ok(young(s) >= 20, `${young(s)} young`); assert.ok(wildOld(s) <= WILD_ANCIENTS && wildOld(s) > 10, `${wildOld(s)} ancient`);
  assert.deepEqual(new Set(s.trees.map((t) => t.sp)), kinds);
  for (const t of mine) assert.ok(s.trees.includes(t), 'what you planted stays');
  assert.equal(g.index.trees.size, s.trees.length);
});

test('a world where everything had grown ancient finds its way back, out of sight', () => {
  const g = newGame(12345), s = g.state, p = s.player;
  for (let i = 0; i < 720; i++) updateForest(g, 5);
  for (const t of s.trees) t.stage = 4;
  s.trees[0].golden = true; const gold = s.trees[0], before = new Set(s.trees);
  g.on('treeRemoved', ({ tree }) => assert.ok(Math.hypot(tree.x - p.x, tree.z - p.z) > 26, 'nothing vanishes before your eyes'));
  for (let i = 0; i < 12 * 720; i++) { if (i % 720 === 0) { p.x = i % 1440 ? 10 : 54; p.z = i % 2160 ? 12 : 50; } updateForest(g, 5); }
  assert.ok(wildOld(s) < before.size * 0.6 && young(s) > 0); assert.ok(s.trees.includes(gold));
});
