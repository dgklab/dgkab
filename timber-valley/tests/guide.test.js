// A player who only ever follows the in-world guidance (the light, the
// pulsing dock button, the highlighted recipe or card) must reach the cabin.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, findSpot, run } from './helpers.js';
import { guideFor, GUIDED_GOALS, likelyMaterial } from '../src/systems/guide.js';
import { strike, plant } from '../src/systems/forest.js';
import { enqueue } from '../src/systems/crafting.js';
import { place } from '../src/systems/construction.js';
import { BUILDING_BY_ID } from '../src/data/buildings.js';

test('following only the guide leads from the first pine to the cabin', () => {
  const g = newGame();
  const log = [];
  let steps = 0;
  while (!g.state.goalsDone.g_cabin) {
    assert.ok(steps++ < 600, `guide stalled at ${g.currentGoal()?.id} after ${log.slice(-6).join(' > ')}`);
    const h = guideFor(g);
    if (h.tree) {
      if (h.tree.sp) { // a tree: walk over and fell it
        g.state.player.x = h.tree.x + 1.5; g.state.player.z = h.tree.z + 0.5;
        for (let i = 0; i < 200 && !strike(g, h.tree, i % 2 === 0).felled; i++);
        log.push(`fell ${h.tree.sp}`);
      } else { // a landmark: walk there
        const id = Object.keys(g.terrain.pois).find((k) => g.terrain.pois[k] === h.tree);
        g.visitPoi(id); log.push(`visit ${id}`);
      }
    } else if (h.dock === 'craft') {
      const r = guideFor(g, { panel: 'craft' }).recipe;
      assert.ok(r, 'craft panel highlights a recipe');
      assert.ok(enqueue(g, r, 1).ok, `can make ${r}`);
      log.push(`make ${r}`);
      run(g, 15, 1);
    } else if (h.dock === 'build') {
      const type = guideFor(g, { panel: 'build' }).card;
      assert.ok(type, 'build panel highlights a card');
      const mat = likelyMaterial(g.state, BUILDING_BY_ID[type]);
      let spot = null, rot = 0;
      for (rot of [0, 1]) { spot = findSpot(g, type, rot); if (spot) break; }
      assert.ok(place(g, type, spot[0], spot[1], rot, mat).ok, `can build ${type}`);
      log.push(`build ${type}`);
    } else if (h.dock === 'plant') {
      const sp = guideFor(g, { panel: 'plant' }).seed;
      const { x, z } = g.terrain.start;
      let ok = false;
      for (let d = 2; d < 12 && !ok; d++) ok = plant(g, sp, x + d, z + 2).ok;
      assert.ok(ok, 'can plant'); log.push(`plant ${sp}`);
    } else {
      run(g, 30, 5); // nothing to do: let jobs finish and trees grow
      log.push('wait');
    }
    run(g, 1, 1);
  }
  const done = GUIDED_GOALS.filter((id) => g.state.goalsDone[id]);
  assert.deepEqual(done, GUIDED_GOALS);
  console.log(`# guide: cabin reached in ${steps} guided steps (${log.filter((l) => l === 'wait').length} waits)`);
});
