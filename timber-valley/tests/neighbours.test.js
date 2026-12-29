// Good neighbours (data/neighbours.js), moving things, and timber you planted.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, run } from './helpers.js';
import { place, moveBuilding, canPlace } from '../src/systems/construction.js';
import { enqueue, jobSeconds, needs, cancelJob } from '../src/systems/crafting.js';
import { neighboursOf, wouldHelp, within, isFound, paired, apart, morningSeed } from '../src/systems/neighbours.js';
import { NEIGHBOURS } from '../src/data/neighbours.js';
import { BUILDING_BY_ID, buildingCost } from '../src/data/buildings.js';
import { RECIPE_BY_ID } from '../src/data/recipes.js';
import { nearestSpot } from '../src/systems/spots.js';
import { plant, fell } from '../src/systems/forest.js';
import { pickBed } from '../src/systems/garden.js';
import { GROW, PICK } from '../src/data/garden.js';
import { Game } from '../src/core/game.js';
import { GOALS } from '../src/data/goals.js';
import { serialize, deserialize } from '../src/core/state.js';

// Build `type` for nothing, `min` to `max` steps from `by`.
function put(g, type, by = null, min = 1, max = 2) {
  const def = BUILDING_BY_ID[type], mat = def.slot?.options[0] ?? null; g.state.known[type] = true;
  for (const [id, n] of Object.entries(buildingCost(def, mat))) { g.state.inventory[id] = (g.state.inventory[id] || 0) + n; g.state.seen[id] = true; }
  const from = by ?? { x: Math.floor(g.state.player.x), z: Math.floor(g.state.player.z) };
  const at = nearestSpot((x, z) => canPlace(g, type, x, z, 0).ok && (!by || (apart(by, { type, x, z, rot: 0 }) >= min && apart(by, { type, x, z, rot: 0 }) <= max)), from.x, from.z, [0], 30);
  const r = place(g, type, at.x, at.z, 0, mat); assert.ok(r.ok, r.reason); return r.building;
}
const clear = (g) => { for (const t of [...g.state.trees]) { const p = g.state.player; if (Math.hypot(t.x - p.x, t.z - p.z) < 16) { g.state.trees.splice(g.state.trees.indexOf(t), 1); g.index.trees.delete(t.z * g.terrain.W + t.x); } } return g; };

test('every pair is made of real buildings, asks a question and says what it does', () => {
  for (const n of NEIGHBOURS) {
    for (const t of [...n.a, ...n.b]) assert.ok(BUILDING_BY_ID[t], t);
    assert.ok(n.ask.endsWith('?') && n.says.length > 20); assert.ok(!n.a.some((t) => n.b.includes(t)));
  }
});

test('two steps apart they are neighbours, three steps they are not, and it is told once', () => {
  const g = clear(newGame()), told = []; g.on('neighbours', (e) => told.push(e.pair.id));
  const bench = put(g, 'workbench'), far = put(g, 'log_rack', bench, 3, 4);
  assert.equal(neighboursOf(g.state, bench).length, 0); assert.ok(!isFound(g.state, 'at_hand'));
  const plain = jobSeconds(g.state, RECIPE_BY_ID.wb_pine_plank, 2);
  const at = nearestSpot((x, z) => canPlace(g, 'log_rack', x, z, 0, far.id).ok && apart(bench, { ...far, x, z }) === 2, bench.x, bench.z, [0], 6);
  assert.ok(moveBuilding(g, far.id, at.x, at.z, 0).ok); assert.deepEqual(told, ['at_hand']);
  assert.ok(Math.abs(jobSeconds(g.state, RECIPE_BY_ID.wb_pine_plank, 2) - plain * 0.75) < 1e-9);
  put(g, 'log_rack', bench); assert.equal(told.length, 1);
  g.checkGoals(); assert.ok(g.state.goalsDone.g_near);
});

test('moving costs nothing, keeps the building as it is and frees the ground', () => {
  const g = clear(newGame()), b = put(g, 'workbench'), old = [b.x, b.z], bag = { ...g.state.inventory };
  const at = nearestSpot((x, z) => canPlace(g, 'workbench', x, z, 0, b.id).ok && Math.hypot(x - b.x, z - b.z) > 4, b.x, b.z, [0], 12);
  assert.ok(moveBuilding(g, b.id, at.x, at.z, 1).ok); assert.deepEqual(g.state.inventory, bag); assert.equal(g.state.buildings.length, 1);
  assert.equal(g.buildingAt(...old), null); assert.equal(g.buildingAt(at.x, at.z), b);
  const c = put(g, 'log_rack', b); assert.ok(!moveBuilding(g, b.id, c.x, c.z, 0).ok); assert.deepEqual([b.x, b.z], [at.x, at.z]);
  assert.ok(moveBuilding(g, b.id, b.x, b.z, 0).ok, 'it may be set down where it stood');
});

test('a joiner beside the saw makes do with logs, and nothing is lost on the way', () => {
  const g = clear(newGame()), s = g.state, saw = put(g, 'sawmill'), r = RECIPE_BY_ID.door;
  const shop = put(g, 'carpentry', saw); s.inventory = { oak_log: 2, cord: 2, oak_plank: 1 };
  assert.ok(paired(s, 'from_the_saw'));
  assert.deepEqual(needs(s, r).cost, { oak_plank: 1, cord: 1, oak_log: 1 });
  const { ok, job } = enqueue(g, 'door', 1); assert.ok(ok);
  assert.deepEqual(s.inventory, { oak_log: 1, cord: 1, oak_plank: 2 }); // three of four boards are used, one is kept, one was there: 1 + 4 - 3
  cancelJob(g, job.id); assert.equal(s.inventory.oak_plank, 5); // the log is boards now, all of them there
  const away = nearestSpot((x, z) => canPlace(g, 'carpentry', x, z, 0, shop.id).ok && apart(saw, { ...shop, x, z }) > 3, saw.x, saw.z, [0], 14);
  moveBuilding(g, shop.id, away.x, away.z, 0); s.inventory = { oak_log: 5, cord: 2 };
  assert.ok(!enqueue(g, 'door', 1).ok, 'too far to carry boards');
});

test('offcuts by the woodpile, one more from a bed by the bees, a seed from the birds', () => {
  const g = clear(newGame()), s = g.state, saw = put(g, 'sawmill'); put(g, 'woodpile', saw);
  s.inventory = { pine_log: 3 }; enqueue(g, 'sm_pine_plank', 3); run(g, 30, 1); assert.equal(s.inventory.branch, 3);
  const bed = put(g, 'garden_bed'); bed.crop = 'potatoes'; bed.grown = GROW; assert.equal(pickBed(g, bed), PICK);
  put(g, 'planter', bed); bed.grown = GROW; assert.equal(pickBed(g, bed), PICK + 1);
  assert.equal(morningSeed(g), null); const n = put(g, 'nursery'); put(g, 'birdhouse', n); s.seen.pine_seed = true; s.inventory = {};
  const id = morningSeed(g); assert.match(id, /_seed$/); assert.equal(s.inventory[id], 1);
});

test('what is built of a tree you planted remembers it, and so does the save', () => {
  const g = clear(newGame()), s = g.state; s.inventory.pine_seed = 1; s.time.day = 3;
  const p = s.player, at = nearestSpot((x, z) => canPlace(g, 'workbench', x, z, 0).ok, Math.floor(p.x) + 2, Math.floor(p.z), [0], 8);
  const { tree } = plant(g, 'pine', at.x, at.z); tree.stage = 3; tree.g = 0; s.time.day = 9; fell(g, tree);
  assert.equal(s.grown.pine.day, 3);
  const back = new Game(deserialize(serialize(s))); assert.deepEqual(back.state.grown, s.grown);
  const said = []; back.on('ownTimber', (e) => said.push(e.building.sown));
  const rack = put(back, 'log_rack'); assert.equal(rack.sown, 3); assert.deepEqual(said, [3]);
  const more = { ...back.state }; more.grown = { pine: { day: 'x', n: 2 }, '<b>': { day: 1, n: 1 }, oak: { day: 1, n: 1e9 } };
  assert.deepEqual(deserialize(serialize(more)).grown, { oak: { day: 1, n: 99 } });
  // Wild trees leave no such mark.
  const wild = newGame(); fell(wild, wild.state.trees.find((t) => t.stage === 3 && !t.stump)); assert.deepEqual(wild.state.grown, {});
});

test('a world from before keeps its yard: pairs that stood there are found without a fuss', () => {
  const g = clear(newGame()), bench = put(g, 'workbench'); put(g, 'log_rack', bench);
  const old = JSON.parse(serialize(g.state)); delete old.grown; delete old.journal['near:at_hand']; for (const x of GOALS) if (x.id !== 'g_near') old.goalsDone[x.id] = 1;
  const again = new Game(deserialize(JSON.stringify(old))); assert.ok(isFound(again.state, 'at_hand')); assert.deepEqual(again.state.grown, {});
  again.checkGoals(); assert.equal(again.currentGoal(), null);
});

test('never more than three steps of making in a row among the goals', () => {
  const MAKING = new Set(['g_workbench', 'g_planks', 'g_axe', 'g_sawmill', 'g_beams', 'g_carpentry', 'g_furniture', 'g_cabin', 'g_saw', 'g_carving', 'g_pavilion', 'g_board']);
  let n = 0; for (const x of GOALS) { n = MAKING.has(x.id) ? n + 1 : 0; assert.ok(n <= 3, x.id); }
});
test('while one is placing: the first pair is shown, the others not before they are found', () => {
  const g = clear(newGame()), s = g.state, bench = put(g, 'workbench'), at = (type, d) => ({ type, x: bench.x + d, z: bench.z, rot: 0 });
  assert.deepEqual(wouldHelp(s, at('log_rack', 6)).map((n) => n.other), [bench]); assert.deepEqual(wouldHelp(s, at('log_rack', 2)), [], 'close enough already');
  assert.deepEqual(wouldHelp(s, at('log_rack', 20)), [], 'too far off to speak of'); assert.deepEqual(wouldHelp(s, at('campfire', 6)), []);
  const tiles = within(bench); assert.equal(tiles.length, 24); for (const [x, z] of tiles) assert.ok(neighboursOf(s, { type: 'log_rack', x, z, rot: 0 }).length, 'what is lit is what counts');
  const rack = put(g, 'log_rack', bench); assert.deepEqual(wouldHelp(s, at('log_rack', 6)), [], 'the bench has one'); assert.equal(wouldHelp(s, { ...rack, x: bench.x + 6 })[0].other, bench, 'but for the one being moved');
  const saw = put(g, 'sawmill', bench, 6, 12), pile = { type: 'woodpile', x: saw.x + 6, z: saw.z, rot: 0 };
  assert.deepEqual(wouldHelp(s, pile), [], 'a secret stays one'); s.journal['near:nothing_wasted'] = { day: 1 }; assert.equal(wouldHelp(s, pile)[0].other, saw);
});
