// A player who only ever follows the in-world guidance (the light, the
// pulsing dock button, the highlighted recipe or card) must reach the cabin.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, findSpot, run, noYard } from './helpers.js';
import { guideFor, GUIDED_GOALS, canAsk, likelyMaterial } from '../src/systems/guide.js';
import { mend, nextMend } from '../src/systems/ember.js';
import { Visitors } from '../src/systems/visitors.js';
import { chapterOf, choose } from '../src/systems/chapters.js';
import { GOALS } from '../src/data/goals.js';
import { siteAt } from '../src/systems/restoration.js';
import { strike, plant, addTree } from '../src/systems/forest.js';
import { enqueue } from '../src/systems/crafting.js';
import { place, leadsAcross } from '../src/systems/construction.js';
import { BUILDING_BY_ID } from '../src/data/buildings.js';
import { RUIN_BY_ID } from '../src/data/oldyard.js';
import { workOld, lightFire } from '../src/systems/oldyard.js';

test('following only the guide leads from the first pine to the cabin', () => {
  const g = newGame(); g.visitors = new Visitors(g);
  const log = [];
  let steps = 0;
  while (!g.state.goalsDone.g_cabin) {
    assert.ok(steps++ < 600, `guide stalled at ${g.currentGoal()?.id} after ${log.slice(-6).join(' > ')}`);
    const h = guideFor(g);
    if (h.tree) {
      if (h.tree.patron) { // somebody: a word with them, and two marks
        for (const t of g.state.trees.filter((q) => q.sp === 'pine' && !q.stump && q.stage === 3).slice(0, 2)) t.mark = 1;
        run(g, 30, 1); log.push(`talk to ${h.tree.patron}`);
      } else if (h.tree.sp) { // a tree: walk over and fell it
        g.state.player.x = h.tree.x + 1.5; g.state.player.z = h.tree.z + 0.5;
        for (let i = 0; i < 200 && !strike(g, h.tree, i % 2 === 0).felled; i++);
        log.push(`fell ${h.tree.sp}`);
      } else if (h.tree.old) { // the old yard: clear it, take it down, or raise it on its stones
        const id = h.tree.id, r = RUIN_BY_ID[id], at = g.terrain.yard[id];
        if (id === 'fire') { assert.ok(lightFire(g)); log.push('light the fire'); } else if (h.tree.down) { assert.ok(place(g, r.type, at.x, at.z, 0, likelyMaterial(g.state, BUILDING_BY_ID[r.type])).ok, `raise ${r.type}`); log.push(`raise ${r.type}`); } else { assert.ok(workOld(g, id)); log.push(`work at ${id}`); }
      } else { // a landmark: walk there
        const id = Object.keys(g.terrain.pois).find((k) => g.terrain.pois[k] === h.tree);
        const m = g.state.poi[id] && nextMend(g.state); if (id === 'old_cabin' && m) { assert.ok(m.ways.some((_, i) => mend(g, i))); log.push(`mend ${m.id}`); } else { g.visitPoi(id); log.push(`visit ${id}`); }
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
      for (rot of [0, 1]) { spot = findSpot(g, type, rot); if (spot && type === 'bridge' && !leadsAcross(g, ...spot, rot)) spot = null; if (spot) break; }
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

test('without a seed, the light shows a pine that may have one', () => {
  const g = newGame(); for (const id of ['g_cabin_ruin', 'g_fell_pine', 'g_old', 'g_workbench', 'g_planks', 'g_roof', 'g_light', 'g_near']) g.state.goalsDone[id] = 1;
  for (const k of Object.keys(g.state.inventory)) if (k.endsWith('_seed')) delete g.state.inventory[k];
  assert.equal(g.currentGoal().id, 'g_plant'); assert.equal(guideFor(g).tree?.sp, 'pine');
});

test('the light never stands on a tree one cannot get to', () => {
  const g = newGame(), p = g.state.player; g.state.goalsDone.g_cabin_ruin = 1; const lit = guideFor(g).tree; assert.ok(g.canStandBy(lit.x, lit.z));
  // Wall that tree in with oaks, which a hatchet cannot fell.
  for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
    const x = lit.x + dx, z = lit.z + dz, old = g.treeAt(x, z); if ((!dx && !dz) || (Math.floor(p.x) === x && Math.floor(p.z) === z)) continue;
    if (old) Object.assign(old, { sp: 'oak', stage: 3, stump: false }); else if (g.walkable(x, z)) addTree(g, { id: 90000 + (dz + 2) * 5 + dx, sp: 'oak', x, z, stage: 3, g: 0, stump: false });
  }
  const next = guideFor(g, { prevTree: lit }).tree;
  if (!g.canStandBy(lit.x, lit.z)) assert.notEqual(next, lit); else assert.fail('the oaks should shut it in');
  assert.ok(g.canStandBy(next.x, next.z));
});

test('after the cabin the light comes only when asked for, and then it knows every goal', () => {
  const later = GOALS.filter((x) => !GUIDED_GOALS.includes(x.id)); assert.equal(later.length, 11);
  for (const goal of later) {
    const g = newGame(); for (const x of GOALS) { if (x === goal) break; g.state.goalsDone[x.id] = 1; }
    choose(g, chapterOf(goal.id).id);
    if (goal.id === 'g_yard') { g.state.inventory.pine_log = 4; const at = findSpot(g, 'workbench', 0); assert.ok(place(g, 'workbench', ...at).ok); }
    if (goal.id === 'g_settler') g.state.folk.next = 'isa';
    Object.assign(g.state.inventory, { felling_axe: 1, bow_saw: goal.id === 'g_saw' ? 0 : 1 }); for (const sp of ['pine', 'birch', 'oak', 'cedar', 'silverwood']) g.state.seen[`${sp}_log`] = 1;
    assert.ok(canAsk(goal.id), goal.id);
    assert.ok(!Object.values(guideFor(g)).some(Boolean), `${goal.id}: quiet until asked`);
    assert.ok(!Object.values(guideFor(g, { ask: 'g_other' })).some(Boolean));
    if (goal.id !== 'g_silverwood') assert.ok(Object.values(guideFor(g, { ask: goal.id })).some(Boolean), `${goal.id}: something to show`);
  }
  assert.ok(!canAsk('g_oak') && !canAsk('nonsense'));
});

test('a worn place: go there, then plant in it, a kind it lacks', () => {
  const g = newGame(), s = g.state; for (const x of GOALS) { if (x.id === 'g_restore') break; s.goalsDone[x.id] = 1; }
  s.inventory.birch_seed = 3; const at = guideFor(g, { ask: 'g_restore' }).tree, c = s.sites.find((q) => q.x === at.x && q.z === at.z); assert.ok(c);
  s.player.x = c.x + 0.5; s.player.z = c.z + 0.5;
  assert.equal(guideFor(g, { ask: 'g_restore' }).dock, 'plant'); assert.equal(guideFor(g, { ask: 'g_restore', panel: 'plant' }).seed, 'birch');
  const spot = guideFor(g, { ask: 'g_restore', mode: 'plant', seed: 'birch' }).tree; assert.ok(plant(g, 'birch', spot.x, spot.z).ok); assert.ok(siteAt(s, spot.x + 0.5, spot.z + 0.5));
  delete s.inventory.birch_seed; const next = guideFor(g, { ask: 'g_restore' }).tree; assert.ok(next.sp && next.sp !== 'birch', 'another kind than the one that stands there');
});

test('a landmark shut in by trees: the light shows the one to fell, then the landmark', () => {
  const g = newGame(); for (const x of GOALS) { if (x.id === 'g_cabin_ruin') break; g.state.goalsDone[x.id] = 1; }
  const c = g.terrain.pois.old_cabin, cx = Math.floor(c.x), cz = Math.floor(c.z), ring = (dx, dz) => Math.max(Math.abs(dx), Math.abs(dz)) === 4;
  assert.equal(guideFor(g).tree, c);
  for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) if (ring(dx, dz)) { const old = g.treeAt(cx + dx, cz + dz); if (old) Object.assign(old, { sp: 'pine', stage: 3, stump: false }); else if (g.walkable(cx + dx, cz + dz)) addTree(g, { id: 91000 + (dz + 4) * 9 + dx, sp: 'pine', x: cx + dx, z: cz + dz, stage: 3, g: 0, stump: false }); }
  assert.ok(!g.canStandBy(cx, cz)); const t = guideFor(g).tree; assert.equal(t.sp, 'pine'); assert.ok(g.canStandBy(t.x, t.z));
  t.stump = true; assert.equal(guideFor(g, { prevTree: t }).tree, c);
});
