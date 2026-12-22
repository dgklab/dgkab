import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateTerrain, generateTrees, TILE } from '../src/core/worldgen.js';
import { newGame, findSpot } from './helpers.js';
import { place } from '../src/systems/construction.js';

for (const seed of [1, 12345, 777, 2024, 99999]) {
  test(`world ${seed}: deterministic, playable layout`, () => {
    const gg = newGame(seed);
    assert.ok(findSpot(gg, 'bridge', 0) || findSpot(gg, 'bridge', 1), 'somewhere to bridge the stream');
    const a = generateTerrain(seed), b = generateTerrain(seed);
    assert.deepEqual(Array.from(a.tiles), Array.from(b.tiles));
    const ta = generateTrees(a, seed).trees, tb = generateTrees(b, seed).trees;
    assert.equal(ta.length, tb.length);
    const { W, tiles, region, start, pois } = a;
    assert.notEqual(tiles[start.z * W + start.x], TILE.WATER, 'start on land');
    for (const [id, p] of Object.entries(pois)) assert.notEqual(tiles[p.z * W + p.x], TILE.WATER, `${id} on land`);
    assert.equal(region[pois.old_cabin.z * W + pois.old_cabin.x], 0, 'abandoned cabin reachable on foot');
    assert.equal(region[pois.workshop_ruin.z * W + pois.workshop_ruin.x], 1, 'workshop ruin is across the stream');
    for (const sp of ['pine', 'birch', 'oak', 'cedar']) assert.ok(ta.filter((t) => t.sp === sp && region[t.z * W + t.x] === 0).length >= 6, `${sp} in vale`);
    assert.ok(ta.filter((t) => t.sp === 'silverwood').every((t) => region[t.z * W + t.x] === 1), 'silverwood only in the grove');
    assert.ok(ta.length > 200 && ta.length < 520, `tree count ${ta.length}`);
  });
}

test('the grove is reachable once a bridge is built', () => {
  const g = newGame(12345);
  const ruin = g.terrain.pois.workshop_ruin;
  const goal = [[ruin.x + 2, ruin.z]];
  assert.equal(g.path(g.state.player.x, g.state.player.z, goal), null, 'no path before bridge');
  Object.assign(g.state.inventory, { oak_beam: 4, cord: 2, pine_plank: 6, branch: 10 });
  let spot = null, rot = 0;
  for (rot of [1, 0]) { spot = findSpot(g, 'bridge', rot); if (spot) break; }
  assert.ok(spot, 'a bridge spot exists');
  assert.ok(place(g, 'bridge', spot[0], spot[1], rot, 'pine').ok);
  // Remove trees blocking the grove path so we test connectivity, not forest density.
  const p = g.path(g.state.player.x, g.state.player.z, goal);
  assert.ok(p && p.length > 2, 'path exists after bridge');
});

test('paths go straight across open ground but never through a wall, a trunk or a corner', async () => {
  const { straighten, clearWay } = await import('../src/core/path.js');
  const { findPath } = await import('../src/core/path.js');
  // An open field: one straight line, whatever the angle.
  const all = () => true;
  const p = findPath(20, 20, all, 1, 1, [[17, 7]]);
  const s = straighten(p, [1.5, 1.5], (...a) => clearWay(all, null, ...a));
  assert.deepEqual(s, [[1, 1], [17, 7]]);
  // A block in the middle: shoulders keep clear of its corners.
  const block = (x, z) => !(x >= 8 && x <= 10 && z >= 2 && z <= 5);
  const q = straighten(findPath(20, 20, block, 1, 3, [[17, 4]]), [1.5, 3.5], (...a) => clearWay(block, null, ...a));
  assert.ok(q.length >= 3 && q.length <= 5);
  for (let i = 1; i < q.length; i++) for (let k = 0; k <= 100; k++) {
    const x = q[i - 1][0] + 0.5 + (q[i][0] - q[i - 1][0]) * k / 100, z = q[i - 1][1] + 0.5 + (q[i][1] - q[i - 1][1]) * k / 100;
    assert.ok(block(Math.floor(x), Math.floor(z)), `through the block at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
  // A wall on an edge stops a straight line; a gap in it does not.
  const wall = (ax, az, bx, bz) => az === bz && Math.min(ax, bx) === 4 && az !== 9;
  assert.equal(clearWay(all, wall, 2.5, 3.5, 7.5, 3.5), false);
  assert.equal(clearWay(all, wall, 2.5, 9.5, 7.5, 9.5), true);
  assert.equal(clearWay(all, wall, 2.5, 7.5, 7.5, 11), false, 'brushes the edge of the gap');
  // In the real vale, from the start to every landmark on this side.
  const g = newGame();
  for (const id of ['elder_oak', 'old_cabin', 'lookout']) {
    const poi = g.terrain.pois[id], goals = [[0, 2], [2, 0], [-2, 0], [0, -2]].map(([dx, dz]) => [poi.x + dx, poi.z + dz]).filter(([x, z]) => g.walkable(x, z));
    const w = g.path(g.state.player.x, g.state.player.z, goals);
    assert.ok(w, id);
    let at = [g.state.player.x, g.state.player.z];
    for (const [x, z] of w.slice(1)) {
      for (let k = 0; k <= 200; k++) { const tx = Math.floor(at[0] + (x + 0.5 - at[0]) * k / 200), tz = Math.floor(at[1] + (z + 0.5 - at[1]) * k / 200); assert.ok(g.walkable(tx, tz), `${id}: ${tx}, ${tz}`); }
      at = [x + 0.5, z + 0.5];
    }
  }
});
