// 0.2: first-steps guidance, timber quality and the v3 save format.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, fellOne, build, noYard } from './helpers.js';
import { guideFor, GUIDED_GOALS } from '../src/systems/guide.js';
import { gradeFor, addGraded, bestStock, takeBest } from '../src/systems/quality.js';
import { strike } from '../src/systems/forest.js';
import { place, demolish } from '../src/systems/construction.js';
import { createNewState, deserialize, SAVE_VERSION } from '../src/core/state.js';
import { STAGE_ANCIENT } from '../src/data/species.js';

test('guide points a new player at a nearby fellable pine', () => {
  const g = noYard(newGame()); g.state.goalsDone.g_cabin_ruin = 1; // it comes first: tests/steps.test.js
  const h = guideFor(g);
  assert.ok(h.tree, 'a tree is highlighted');
  assert.equal(h.tree.sp, 'pine');
  assert.ok(h.tree.stage >= 3 && !h.tree.stump);
  const p = g.state.player;
  assert.ok(Math.hypot(h.tree.x - p.x, h.tree.z - p.z) < 18, 'close enough to see');
  // Keeps the same tree while it stands, and steps back while you chop or browse.
  assert.equal(guideFor(g, { prevTree: h.tree }).tree, h.tree);
  assert.equal(guideFor(g, { choppingId: h.tree.id }).tree, null);
  assert.equal(guideFor(g, { panel: 'bag' }).tree, null);
});

test('guide walks through workbench, planks and planting, then lets go', () => {
  const g = noYard(newGame()); g.state.goalsDone.g_cabin_ruin = 1; // it comes first: tests/steps.test.js
  fellOne(g, 'pine');
  g.checkGoals();
  g.state.inventory.pine_log = 6;
  assert.equal(guideFor(g).dock, 'build');
  assert.equal(guideFor(g, { panel: 'build' }).card, 'workbench');
  build(g, 'workbench');
  g.checkGoals();
  assert.equal(guideFor(g).dock, 'craft');
  assert.equal(guideFor(g, { panel: 'craft' }).recipe, 'wb_pine_plank');
  Object.assign(g.state.stats, { craftedTotal: 1, crafted: { wb_pine_plank: 1 } }); // as real sawing does
  g.state.inventory.pine_seed = 2;
  g.checkGoals();
  g.state.goalsDone.g_roof = g.state.goalsDone.g_light = 1;
  g.state.goalsDone.g_near = 1; // the log rack beside the bench: tests/neighbours.test.js
  assert.equal(guideFor(g).dock, 'plant');
  assert.equal(guideFor(g, { panel: 'plant' }).seed, 'pine');
  for (const id of GUIDED_GOALS) g.state.goalsDone[id] = 1;
  const h = guideFor(g);
  assert.ok(!h.tree && !h.dock && !h.card && !h.recipe && !h.seed, 'later goals are left to discovery');
});

test('timber grade comes from clean strikes and the age of the tree', () => {
  const young = { sp: 'pine', stage: 3, age: 240 };
  const old = { sp: 'pine', stage: 3, age: 240 * 3 };
  assert.equal(gradeFor(young, { hits: 3, clean: 0 }), 0);
  assert.equal(gradeFor(young, { hits: 3, clean: 3 }), 1);
  assert.equal(gradeFor(old, { hits: 3, clean: 3 }), 2);
  assert.equal(gradeFor({ ...young, stage: STAGE_ANCIENT }, { hits: 1, clean: 0 }), 2);
});

test('graded timber is set aside, used by the next build of that wood and refunded', () => {
  const g = newGame();
  const tree = g.state.trees.find((t) => t.sp === 'pine' && t.stage === 3 && !t.stump);
  tree.age = 240 * 3;
  let ev;
  g.on('felled', (e) => { ev = e; });
  for (let i = 0; i < 50 && !ev; i++) strike(g, tree, true);
  assert.equal(ev.grade, 2);
  assert.equal(ev.firstExquisite, true);
  assert.equal(bestStock(g.state, 'pine'), 2);
  // Yields are unaffected by grade: quality never changes numbers.
  assert.ok(ev.yields.pine_log >= 2 && ev.yields.pine_log <= 4);

  // Build something with a pine slot: it takes the exquisite timber.
  g.state.inventory.pine_log = 50; g.state.inventory.pine_plank = 50; g.state.inventory.cord = 10;
  const b = build(g, 'bench', 'pine');
  assert.equal(b.grade, 2);
  assert.equal(bestStock(g.state, 'pine'), 0);
  demolish(g, b.id);
  assert.equal(bestStock(g.state, 'pine'), 2, 'taking a building down returns its timber');
});

test('takeBest prefers exquisite over fine', () => {
  const s = { graded: {} };
  addGraded(s, 'oak', 1); addGraded(s, 'oak', 2); addGraded(s, 'oak', 0);
  assert.deepEqual(s.graded.oak, [1, 1]);
  assert.equal(takeBest(s, 'oak'), 2);
  assert.equal(takeBest(s, 'oak'), 1);
  assert.equal(takeBest(s, 'oak'), 0);
});

test('version 2 saves migrate forward with an empty timber store', () => {
  const v2 = createNewState({ seed: 7 });
  v2.version = 2; delete v2.graded;
  v2.buildings.push({ id: 9999, type: 'bench', x: 1, z: 1, rot: 0, mat: 'oak', day: 0 });
  const m = deserialize(JSON.stringify(v2));
  assert.equal(m.version, SAVE_VERSION);
  assert.deepEqual(m.graded, {});
  assert.equal(m.buildings[0].grade, undefined, 'old buildings stay Common');
});
