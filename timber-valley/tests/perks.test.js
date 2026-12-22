// Every mastery perk does what it says (the ones added or fixed in 0.7).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, build, run, fellOne } from './helpers.js';
import { xpForLevel, SKILLS } from '../src/data/world.js';
import { shimmerSpots, walkMultiplier, noticeMultiplier, lightBoost, maxWallLevel, moduleCost } from '../src/systems/perks.js';
import { BUILDING_BY_ID } from '../src/data/buildings.js';
import { STAGE_ANCIENT, STAGE_MATURE } from '../src/data/species.js';
import { strike } from '../src/systems/forest.js';

const at = (g, skill, lvl) => { g.state.mastery[skill] = xpForLevel(lvl); };

test('every skill lists a perk for each level it can reach', () => {
  for (const s of SKILLS) assert.ok(s.perks.slice(1).every((p) => p.length > 8), `${s.id} has a perk for every level`);
});

test('architecture: offcuts, brighter lights, thriftier pieces, a fourth storey', () => {
  const g = newGame();
  Object.assign(g.state.inventory, { pine_log: 20, branch: 20, bark: 10, resin: 4 });
  build(g, 'workbench');
  assert.equal(g.state.inventory.kindling || 0, 0, 'no offcuts before level 2');
  at(g, 'architecture', 2);
  build(g, 'workbench');
  assert.equal(g.state.inventory.kindling, 1, 'a bundle of kindling from the offcuts');

  assert.equal(lightBoost(g.state), 1);
  at(g, 'architecture', 3);
  assert.ok(lightBoost(g.state) > 1.2);

  const wall = BUILDING_BY_ID.m_wall;
  assert.equal(moduleCost(g.state, wall, 'pine').cost.pine_plank, 3);
  at(g, 'architecture', 4);
  assert.equal(moduleCost(g.state, wall, 'pine').cost.pine_plank, 2);
  assert.equal(moduleCost(g.state, BUILDING_BY_ID.m_rail, 'pine').cost.pine_plank, 1, 'never below one board');

  assert.equal(maxWallLevel(g.state), 2);
  at(g, 'architecture', 5);
  assert.equal(maxWallLevel(g.state), 3);
});

test('exploration: landmarks shimmer until visited; sharper eyes; quicker feet', () => {
  const g = newGame();
  const near = () => shimmerSpots(g, 200).filter((s) => s.kind === 'landmark').length;
  assert.equal(near(), 0);
  at(g, 'exploration', 2);
  const before = near();
  assert.ok(before > 0, 'unvisited landmarks shimmer');
  g.visitPoi('old_cabin');
  assert.equal(near(), before - 1, 'a visited landmark stops shimmering');
  assert.equal(noticeMultiplier(g.state), 1);
  at(g, 'exploration', 4);
  assert.ok(noticeMultiplier(g.state) > 1.4);
  const w3 = walkMultiplier(g.state);
  at(g, 'exploration', 5);
  assert.ok(walkMultiplier(g.state) > w3 * 1.05);
});

test('forestry 7 senses ancient trees; cultivation 6 grows golden trees with figured timber', () => {
  const g = newGame();
  const p = g.state.player;
  const tree = g.state.trees.filter((t) => !t.stump && t.sp === 'pine' && t.stage === STAGE_MATURE).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
  tree.stage = STAGE_ANCIENT;
  assert.equal(shimmerSpots(g).filter((s) => s.kind === 'ancient').length, 0);
  at(g, 'forestry', 7);
  assert.ok(shimmerSpots(g).some((s) => s.kind === 'ancient'));

  // Golden trees: plant a grove at level 6 and let it grow.
  const g2 = newGame(7);
  at(g2, 'cultivation', 6);
  const planted = g2.state.trees.filter((t) => !t.stump && t.stage === STAGE_MATURE - 1).slice(0, 60);
  for (const t of planted) { t.planted = true; t.g = 0.99; }
  let golden = 0;
  g2.on('golden', () => golden++);
  run(g2, 30, 1);
  assert.ok(golden >= 1 && golden <= 20, `some, not all, grow golden (${golden} of ${planted.length})`);
  const gt = planted.find((t) => t.golden);
  g2.state.player.x = gt.x + 1.5; g2.state.player.z = gt.z + 0.5;
  g2.state.inventory.bow_saw = 1;
  const before = Object.keys(g2.state.inventory).filter((k) => k.endsWith('_figured')).reduce((n, k) => n + g2.state.inventory[k], 0);
  for (let i = 0; i < 100 && !strike(g2, gt, false).felled; i++);
  const after = Object.keys(g2.state.inventory).filter((k) => k.endsWith('_figured')).reduce((n, k) => n + g2.state.inventory[k], 0);
  assert.equal(after, before + 1, 'a golden tree always gives figured timber');
});
