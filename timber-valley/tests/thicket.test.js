// Woods too thick to walk through: the tree in the way is pointed out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { firstObstacle } from '../src/core/path.js';
import { Game } from '../src/core/game.js';
import { makeTree } from '../src/core/worldgen.js';
import { travelTo } from '../src/systems/travel.js';
import { removeTree, addTree } from '../src/systems/forest.js';
import { nearestFellable, guideFor } from '../src/systems/guide.js';

test('the way with the fewest obstacles is chosen', () => {
  const map = ['.T.T.', '.T.#.', '.T.T.', '.#.T.'], cost = (x, z) => ({ '.': 0, T: 20, '#': Infinity })[map[z][x]];
  assert.deepEqual(firstObstacle(5, 4, cost, 0, 3, [[2, 3]]), [1, 2]);
  assert.ok(firstObstacle(5, 4, cost, 0, 0, [[4, 0]])[0] === 1, 'the first of two');
  assert.equal(firstObstacle(5, 4, cost, 0, 0, [[0, 3]]), null, 'nothing in the way');
  assert.equal(firstObstacle(5, 1, (x) => (x === 2 ? Infinity : 0), 0, 0, [[4, 0]]), null, 'no way at all');
});

test('felling what is pointed out leads to every landmark of a thickly grown valley', () => {
  for (const seed of [1675677, 2827696, 1256761]) {
    const g0 = newGame(seed); travelTo(g0.state, 'alpine'); const g = new Game(g0.state), p = g.state.player; let felled = 0, blocked = 0;
    g.state.inventory.felling_axe = 1; // what anyone who has built a dock carries
    for (const [id, q] of Object.entries(g.terrain.pois)) {
      const goals = [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([a, b]) => [q.x + a, q.z + b]), open = () => goals.filter(([x, z]) => g.walkable(x, z));
      const path = () => (open().length ? g.path(p.x, p.z, open()) : null);
      if (path()) { assert.equal(g.treeInTheWay(p.x, p.z, open()), null); continue; }
      blocked++;
      for (let i = 0; i < 12 && !path(); i++) { const t = g.treeInTheWay(p.x, p.z, goals); if (!t) break; removeTree(g, t); felled++; }
      assert.ok(path() || g.treeInTheWay(p.x, p.z, goals) === null);
      if (id !== 'glacier' && id !== 'high_cairn' && id !== 'heron_hide' && g.regionAt(q.x, q.z) === g.regionAt(p.x, p.z)) assert.ok(path(), `seed ${seed}: ${id}`);
    }
    assert.ok(blocked > 0 && felled < 15, `seed ${seed}: ${felled} trees for ${blocked} landmarks`);
  }
});

test('nobody is ever shut in by trees they cannot fell', () => {
  const g = newGame(7), p = g.state.player, X = Math.floor(p.x), Z = Math.floor(p.z);
  for (const t of [...g.state.trees]) if (Math.hypot(t.x - X, t.z - Z) < 5) removeTree(g, t);
  let id = g.state.nextId; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (Math.max(Math.abs(a), Math.abs(b)) === 2) addTree(g, makeTree(id++, 'silverwood', X + a, Z + b, 3, () => 0.5));
  g.state.nextId = id;
  const out = [[X + 4, Z]]; assert.ok(g.walkable(...out[0]));
  assert.equal(g.path(p.x, p.z, out), null); assert.equal(g.treeInTheWay(p.x, p.z, out), null, 'a hatchet is no use');
  assert.ok(g.squeeze(p.x, p.z, out).length > 2);
  const far = g.terrain.pois.workshop_ruin; assert.equal(g.squeeze(p.x, p.z, [[far.x + 1, far.z]]), null, 'water still stops you');
});

test('a place with trees on every side can still be reached', () => {
  const g = newGame(7), p = g.state.player, X = Math.floor(p.x), Z = Math.floor(p.z), at = [X + 5, Z];
  for (const t of [...g.state.trees]) if (Math.hypot(t.x - at[0], t.z - at[1]) < 3) removeTree(g, t);
  assert.equal(g.roundabout(...at).length, 8);
  // Young ones: too thick to walk through, too thin to fell.
  let id = g.state.nextId; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) addTree(g, makeTree(id++, 'pine', at[0] + a, at[1] + b, 2, () => 0.5)); g.state.nextId = id;
  const goals = g.roundabout(...at); assert.ok(goals.length >= 6); assert.ok(goals.every((q) => !g.walkable(...q)));
  assert.ok(g.squeeze(p.x, p.z, goals)?.length > 2);
});

test('a place shut in by your own things, or by a bit of everything, can still be reached', () => {
  for (const mixed of [false, true]) {
    const g = newGame(7), s = g.state, p = s.player, X = Math.floor(p.x), Z = Math.floor(p.z), at = [X + 6, Z];
    for (const t of [...s.trees]) if (Math.hypot(t.x - at[0], t.z - at[1]) < 5) removeTree(g, t);
    // A ring of lanterns two steps out, or right up against it.
    const R = mixed ? 2 : 1; let id = s.nextId;
    for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) if (Math.max(Math.abs(a), Math.abs(b)) === R) {
      if (mixed && (a + b) % 2) addTree(g, makeTree(id++, 'silverwood', at[0] + a, at[1] + b, 3, () => 0.5));
      else { const o = { id: id++, type: 'lantern', x: at[0] + a, z: at[1] + b, rot: 0 }; s.buildings.push(o); g.index.buildings.set(o.z * g.terrain.W + o.x, o); }
    }
    s.nextId = id; const goals = g.roundabout(...at); assert.ok(goals.length, 'somewhere to stand');
    if (mixed) assert.equal(g.path(p.x, p.z, goals), null);
    const way = g.path(p.x, p.z, goals) ?? g.squeeze(p.x, p.z, goals) ?? g.climb(p.x, p.z, goals); assert.ok(way?.length > 2); const [x, z] = way.at(-1); assert.ok(Math.max(Math.abs(x - at[0]), Math.abs(z - at[1])) === 1, `${mixed}: ${way.join(' ')}`);
  }
});

test('a closed ring of lanterns round the goal, free ground inside: over it, and only then', () => {
  const g = newGame(7), s = g.state, p = s.player, at = [Math.floor(p.x) + 6, Math.floor(p.z)]; let id = s.nextId;
  for (const t of [...s.trees]) if (Math.hypot(t.x - at[0], t.z - at[1]) < 5) removeTree(g, t);
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (Math.max(Math.abs(a), Math.abs(b)) === 2) { const o = { id: id++, type: 'lantern', x: at[0] + a, z: at[1] + b, rot: 0 }; s.buildings.push(o); g.index.buildings.set(o.z * g.terrain.W + o.x, o); }
  s.nextId = id; const goals = g.roundabout(...at); assert.ok(goals.length && goals.every((q) => g.walkable(...q)));
  assert.equal(g.path(p.x, p.z, goals), null); assert.equal(g.treeInTheWay(p.x, p.z, goals), null, 'no tree to blame'); assert.equal(g.squeeze(p.x, p.z, goals), null); assert.ok(g.climb(p.x, p.z, goals)?.length > 2);
});

// Everything round the one who plays is taken, by one thing or by another.
function hem(g, kinds, R = 1) {
  const s = g.state, p = s.player, X = Math.floor(p.x), Z = Math.floor(p.z); let id = s.nextId, n = 0;
  for (const t of [...s.trees]) if (Math.max(Math.abs(t.x - X), Math.abs(t.z - Z)) <= R) removeTree(g, t);
  for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) if (Math.max(Math.abs(a), Math.abs(b)) === R) {
    const k = kinds[n++ % kinds.length];
    if (k === 'lantern') { const o = { id: id++, type: k, x: X + a, z: Z + b, rot: 0 }; s.buildings.push(o); g.index.buildings.set(o.z * g.terrain.W + o.x, o); }
    else addTree(g, makeTree(id++, k, X + a, Z + b, k === 'pine' ? 2 : 3, () => 0.5));
  }
  s.nextId = id;
}
test('the light never goes out because one stands hemmed in', () => {
  for (const kinds of [['pine'], ['silverwood'], ['lantern'], ['lantern', 'pine'], ['lantern', 'silverwood', 'pine']]) {
    const g = newGame(12345), s = g.state; hem(g, kinds);
    for (const sp of ['pine', 'oak']) { if (sp === 'oak') s.inventory.felling_axe = 1; const t = nearestFellable(g, sp, 80); assert.ok(t && t.sp && !t.stump, `${kinds}: ${sp}`); }
  }
});
test('hemmed in by trees, the light is on one that can be felled from here', () => {
  const g = newGame(12345), s = g.state, p = s.player; hem(g, ['birch']); assert.ok(g.hemmedIn);
  const lit = guideFor(g, {}).tree, near = [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([a, b]) => [lit.x + a, lit.z + b]);
  assert.ok(lit?.sp, 'a tree'); assert.ok(g.path(p.x, p.z, near), 'one can walk up to it');
});
test('a house moved is a new way to walk', () => {
  const g = newGame(7), s = g.state, p = s.player, X = Math.floor(p.x), Z = Math.floor(p.z); hem(g, ['lantern'], 7);
  const reach = () => g.ground().reduce((a, b) => a + b, 0), before = reach();
  const o = s.buildings.find((b) => b.x === X + 7 && b.z === Z) ; assert.ok(o); g.index.buildings.delete(o.z * g.terrain.W + o.x); o.x = X + 2; g.index.buildings.set(o.z * g.terrain.W + o.x, o);
  assert.ok(reach() > before + 100, `the old answer is not kept: ${before} ${reach()}`);
});
