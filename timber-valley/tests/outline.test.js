// A house marked out first and filled in as the timber comes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, run } from './helpers.js';
import { Game } from '../src/core/game.js';
import { serialize, deserialize } from '../src/core/state.js';
import { READY_PLANS, planCost, planHouse } from '../src/systems/blueprints.js';
import { markOut, unmark, buildOn, piecesLeft, frameStatus, inFrame } from '../src/systems/outline.js';
import { checkUnlocks } from '../src/systems/progress.js';
import { removeModule, placeModule } from '../src/systems/modules.js';
import { addTree, removeTree } from '../src/systems/forest.js';
import { makeTree } from '../src/core/worldgen.js';
import { nearby } from '../src/systems/nearby.js';
import { travelTo } from '../src/systems/travel.js';

function marked(which = 2) {
  const g = newGame();
  g.state.buildings.push({ id: 9001, type: 'carpentry', x: 1, z: 1, rot: 0, mat: 'pine', day: 0 }); checkUnlocks(g);
  const plan = READY_PLANS[which].plan, { start, W, H } = g.terrain; let best = null;
  for (let z = 1; z < H - 6; z++) for (let x = 1; x < W - 8; x++) { const d = Math.hypot(x - start.x, z - start.z); if ((!best || d < best.d) && planHouse(g, plan, x, z).ok) best = { x, z, d }; }
  assert.ok(markOut(g, plan, best.x, best.z).ok);
  return { g, plan, at: best };
}

test('a house fills in a few boards at a time and costs what it would have cost', () => {
  for (const which of [0, 1, 2]) {
    const { g, plan } = marked(which), total = planCost(g.state, plan);
    assert.deepEqual(frameStatus(g).cost, total);
    assert.equal(buildOn(g).ok, false, 'nothing without timber'); assert.equal(g.state.modules.length, 0);
    let done = 0; g.on('houseDone', () => done++);
    const paid = {}; let rounds = 0;
    while (g.state.frame) {
      assert.ok(rounds++ < 300);
      for (const [k, n] of Object.entries(total)) { const give = Math.min(3, n - (paid[k] || 0)); if (give > 0) { g.state.inventory[k] = (g.state.inventory[k] || 0) + give; paid[k] = (paid[k] || 0) + give; } }
      const before = g.state.modules.length, r = buildOn(g);
      assert.equal(g.state.modules.length - before, r.built);
    }
    assert.ok(rounds > 3, 'it took several goes'); assert.equal(done, 1);
    assert.equal(g.state.modules.length, plan.pieces.length);
    assert.deepEqual(paid, total); for (const k of Object.keys(total)) assert.equal(g.state.inventory[k] || 0, 0, k);
    // And every piece can be taken down again, so nothing was left floating.
    while (g.state.modules.length) assert.ok([...g.state.modules].some((m) => removeModule(g, m.id).ok));
  }
});

test('the marks survive saving and sailing, and rubbing them out costs nothing', () => {
  const { g, plan } = marked(0);
  g.state.inventory.pine_plank = 9; buildOn(g);
  const n = g.state.modules.length; assert.ok(n > 0 && n < plan.pieces.length);
  let s = deserialize(serialize(g.state)); assert.equal(piecesLeft(new Game(s)).length, plan.pieces.length - n);
  travelTo(s, 'alpine'); assert.equal(s.frame, null); s = deserialize(serialize(s)); travelTo(s, 'vale');
  const back = new Game(s); assert.equal(piecesLeft(back).length, plan.pieces.length - n);
  assert.ok(nearby(back, { reach: 99, limit: 99 }).some((e) => e.kind === 'frame'));
  unmark(back); assert.equal(back.state.modules.length, n); assert.equal(piecesLeft(back).length, 0);
  s.frame = { code: 'nonsense', x: 3, z: 3, y: 1 }; assert.equal(piecesLeft(new Game(s)).length, 0, 'a damaged plan is nothing at all');
  s.frame = { code: 4 }; assert.equal(deserialize(serialize(s)).frame, null);
});

test('trees keep off the marks, and one in the way is only waited for', () => {
  const { g, plan, at } = marked(1);
  assert.ok(inFrame(g, at.x, at.z)); assert.ok(!inFrame(g, at.x + 20, at.z));
  run(g, 3000, 5);
  for (const t of g.state.trees) assert.ok(!inFrame(g, t.x, t.z) || t.x === undefined, 'no seedling on the marks');
  const tree = makeTree(g.state.nextId++, 'pine', at.x, at.z, 3, g.rnd); addTree(g, tree);
  for (const [k, n] of Object.entries(planCost(g.state, plan))) g.state.inventory[k] = n;
  const r = buildOn(g); assert.ok(r.built > 0 && !r.done); assert.match(r.reason, /tree/);
  removeTree(g, tree); assert.ok(buildOn(g).done);
});

test('pieces set by hand count towards the house', () => {
  const { g, plan, at } = marked(0), floor = plan.pieces.find((m) => m.m === 'm_floor');
  g.state.inventory.birch_plank = 9; g.state.seen.birch_log = true;
  assert.ok(placeModule(g, 'm_floor', at.x + floor.x, at.z + floor.z, 0, 'birch').ok);
  assert.equal(frameStatus(g).left, plan.pieces.length - 1);
});
