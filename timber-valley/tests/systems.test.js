import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, fellOne, build, run } from './helpers.js';
import { strike, canFell, plant, clearStump, STUMP_SECONDS } from '../src/systems/forest.js';
import { enqueue, cancelJob } from '../src/systems/crafting.js';
import { place, demolish, canPlace } from '../src/systems/construction.js';
import { STAGE_MATURE } from '../src/data/species.js';
import { levelOf } from '../src/systems/progress.js';
import { xpForLevel } from '../src/data/world.js';

test('felling a pine gives logs, by-products, xp and a journal entry', () => {
  const g = newGame();
  const events = [];
  g.on('felled', (e) => events.push(e));
  const y = fellOne(g, 'pine');
  assert.ok(y.pine_log >= 2);
  assert.ok(g.state.inventory.pine_log >= 2);
  assert.deepEqual(Object.keys(y), ['pine_log'], 'the first tree gives logs, and nothing else to learn');
  for (let i = 0; i < 5; i++) fellOne(g, 'pine');
  assert.ok(g.state.inventory.branch >= 1 && g.state.inventory.bark >= 1 && g.state.inventory.pine_seed >= 1);
  assert.equal(events.length, 6);
  assert.ok(g.state.mastery.forestry > 0);
  assert.ok(g.state.journal['species:pine'] !== undefined);
});

test('oak needs a felling axe; clean strikes do double work', () => {
  const g = newGame();
  const oak = g.state.trees.find((t) => t.sp === 'oak' && t.stage === STAGE_MATURE);
  assert.equal(canFell(g.state, oak).reason, 'tool');
  g.state.inventory.felling_axe = 1;
  assert.ok(canFell(g.state, oak).ok);
  const a = strike(g, oak, false).progress;
  const b = strike(g, oak, true).progress - a;
  assert.ok(Math.abs(b - 2 * a) < 1e-9);
});

test('stumps rot away and the forest regenerates', () => {
  const g = newGame();
  fellOne(g, 'birch');
  const stump = g.state.trees.find((t) => t.stump);
  assert.ok(stump);
  const before = g.state.trees.length;
  run(g, STUMP_SECONDS + 30, 5);
  assert.ok(!g.state.trees.includes(stump), 'stump gone');
  assert.ok(g.state.trees.length >= before - 1 + 1, 'natural seeding added trees');
});

test('clearing a stump gives bark and frees the tile', () => {
  const g = newGame();
  fellOne(g, 'pine');
  const stump = g.state.trees.find((t) => t.stump);
  const bark = g.state.inventory.bark || 0;
  assert.ok(clearStump(g, stump));
  assert.equal(g.state.inventory.bark, bark + 1);
  assert.equal(g.treeAt(stump.x, stump.z), null);
});

test('planted seeds grow to maturity', () => {
  const g = newGame();
  g.state.inventory.birch_seed = 1;
  const { x, z } = g.terrain.start;
  const r = plant(g, 'birch', x + 1, z + 1);
  assert.ok(r.ok, r.reason);
  assert.equal(g.state.inventory.birch_seed, undefined);
  run(g, 200, 2);
  assert.ok(r.tree.stage >= STAGE_MATURE, `stage ${r.tree.stage}`);
  assert.ok(!plant(g, 'birch', x + 1, z + 1).ok, 'no seeds left / occupied');
});

test('crafting jobs consume, wait and deliver; cancelling refunds', () => {
  const g = newGame();
  g.state.inventory.pine_log = 10;
  assert.equal(enqueue(g, 'wb_pine_plank', 1).reason, 'needs-station');
  build(g, 'workbench');
  assert.equal(g.state.inventory.pine_log, 6);
  const r = enqueue(g, 'wb_pine_plank', 3);
  assert.ok(r.ok);
  assert.equal(g.state.inventory.pine_log, 3);
  run(g, 5, 1);
  assert.equal(g.state.inventory.pine_plank ?? 0, 0, 'not done yet');
  run(g, 10, 1);
  assert.equal(g.state.inventory.pine_plank, 6);
  const j = enqueue(g, 'wb_pine_plank', 2).job;
  assert.ok(cancelJob(g, j.id));
  assert.equal(g.state.inventory.pine_log, 3);
});

test('buildings cost what they say, refund fully, and respect placement rules', () => {
  const g = newGame();
  g.state.inventory.birch_plank = 3; g.state.inventory.cord = 1;
  const b = build(g, 'bench', 'birch');
  assert.equal(b.mat, 'birch');
  assert.equal(g.state.inventory.birch_plank, undefined);
  assert.ok(!canPlace(g, 'bench', b.x, b.z, 0).ok, 'cannot overlap');
  assert.ok(demolish(g, b.id));
  assert.equal(g.state.inventory.birch_plank, 3);
  const water = (() => { const t = g.terrain; for (let i = 0; i < t.W * t.H; i++) if (t.tiles[i] === 1 && t.region[i] === 2) return [i % t.W, (i / t.W) | 0]; })();
  assert.ok(!canPlace(g, 'bench', water[0], water[1], 0).ok, 'no benches on water');
  assert.ok(!place(g, 'cabin', 20, 20, 0, 'pine').ok, 'cannot afford a cabin');
});

test('mastery levels are gentle and monotonic', () => {
  let prev = -1;
  for (let n = 1; n < 30; n++) { const x = xpForLevel(n); assert.ok(x > prev); prev = x; }
  assert.equal(levelOf(0), 1);
  assert.equal(levelOf(xpForLevel(4)), 4);
  assert.ok(xpForLevel(10) < 2000, 'no exponential inflation');
});

test('offline catch-up grows trees and finishes jobs, never punishes', () => {
  const g = newGame();
  g.state.inventory.pine_log = 4; build(g, 'workbench');
  g.state.inventory.pine_log = 2; enqueue(g, 'wb_pine_plank', 2);
  const saplings = g.state.trees.filter((t) => t.stage < 3).length;
  const inv = { ...g.state.inventory };
  const r = g.catchUp(3600);
  assert.equal(r.jobsDone, 1);
  assert.equal(g.state.inventory.pine_plank, 4);
  assert.ok(r.matured >= saplings * 0.5);
  for (const [k, v] of Object.entries(inv)) assert.ok((g.state.inventory[k] || 0) >= v, `${k} not lost`);
});
