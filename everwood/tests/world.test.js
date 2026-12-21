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
  Object.assign(g.state.inventory, { oak_beam: 4, cord: 2, pine_plank: 6 });
  let spot = null, rot = 0;
  for (rot of [1, 0]) { spot = findSpot(g, 'bridge', rot); if (spot) break; }
  assert.ok(spot, 'a bridge spot exists');
  assert.ok(place(g, 'bridge', spot[0], spot[1], rot, 'pine').ok);
  // Remove trees blocking the grove path so we test connectivity, not forest density.
  const p = g.path(g.state.player.x, g.state.player.z, goal);
  assert.ok(p && p.length > 2, 'path exists after bridge');
});
