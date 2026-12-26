// A scripted player works through every guided goal using only the public
// game API and real game time. If content changes break progression (an
// unobtainable item, an impossible placement), this test fails.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mend, nextMend, lightSeen } from '../src/systems/ember.js';
import { awaited, haveSupper, ready, supperCard, tableOf } from '../src/systems/supper.js';
import { Visitors } from '../src/systems/visitors.js';
import { newGame, fellOne, build, findSpot, run } from './helpers.js';
import { enqueue, stationCount } from '../src/systems/crafting.js';
import { invite } from '../src/systems/folk.js';
import { nearestSpot } from '../src/systems/spots.js';
import { canPlace, leadsAcross, place, moveBuilding } from '../src/systems/construction.js';
import { plant } from '../src/systems/forest.js';
import { RECIPES } from '../src/data/recipes.js';
import { BUILDING_BY_ID, buildingCost } from '../src/data/buildings.js';
import { Game } from '../src/core/game.js';
import { travelTo, canSail } from '../src/systems/travel.js';
import { GOALS } from '../src/data/goals.js';
import { isKnown } from '../src/systems/progress.js';
import { SITE_BY_ID } from '../src/data/restoration.js';
import { boardOf, canFulfil, gradedOk, fulfil, setAside } from '../src/systems/commissions.js';

function obtain(g, id, n) {
  const inv = g.state.inventory;
  let guard = 0;
  while ((inv[id] || 0) < n) {
    if (guard++ > 300) throw new Error(`stuck obtaining ${id}`);
    const m = id.match(/^(\w+)_log$/);
    if (m) { if (!fellOne(g, m[1])) run(g, 300, 5); continue; }
    if (id === 'bark' || id === 'branch') { fellOne(g, 'birch'); continue; }
    if (id === 'resin') { fellOne(g, 'pine'); continue; }
    const seed = id.match(/^(\w+)_seed$/);
    if (seed) { if (!fellOne(g, seed[1])) run(g, 300, 5); continue; }
    const recipes = RECIPES.filter((r) => r.out[id] && isKnown(g.state, r) && stationCount(g.state, r.station) > 0)
      .sort((a, b) => b.out[id] - a.out[id]);
    if (!recipes.length) {
      const hidden = RECIPES.find((r) => r.out[id] && r.unlock?.item && !g.state.seen[r.unlock.item]);
      if (hidden) { obtain(g, hidden.unlock.item, 1); continue; }
      throw new Error(`no way to make ${id}`);
    }
    const r = recipes[0];
    const times = Math.min(10, Math.ceil((n - (inv[id] || 0)) / r.out[id]));
    // Gathering one input can use up another (cord is made of bark), so loop.
    for (let pass = 0; pass < 6 && !Object.entries(r.in).every(([k, v]) => (g.state.inventory[k] || 0) >= v * times); pass++) {
      for (const [k, v] of Object.entries(r.in)) obtain(g, k, v * times);
    }
    const res = enqueue(g, r.id, times);
    if (!res.ok) throw new Error(`craft ${r.id}: ${res.reason}`);
    run(g, r.time * times + 2, 1);
  }
}

function construct(g, type, mat) {
  const cost = buildingCost(BUILDING_BY_ID[type], mat);
  // Gathering one item can consume another (chimes eat planks), so loop.
  for (let pass = 0; pass < 6 && !Object.entries(cost).every(([k, v]) => (g.state.inventory[k] || 0) >= v); pass++) {
    for (const [k, v] of Object.entries(cost)) obtain(g, k, v);
  }
  return build(g, type, mat);
}

test('a player can complete every guided goal', { timeout: 120000 }, () => {
  const g = newGame(12345);
  const order = [];
  g.on('goal', ({ goal }) => order.push(goal.id));

  obtain(g, 'pine_log', 4);
  construct(g, 'workbench');
  obtain(g, 'pine_plank', 2);
  const seed = Object.keys(g.state.inventory).find((k) => k.endsWith('_seed'));
  const { x, z } = g.terrain.start;
  for (const [dx, dz] of [[2, 2], [-2, 2], [2, -2], [3, 0]]) if (plant(g, seed.replace('_seed', ''), x + dx, z + dz).ok) break;
  g.visitPoi('old_cabin'); obtain(g, 'pine_plank', 4); assert.ok(mend(g, 0), 'the roof of Ember’s cabin is raised');
  obtain(g, 'resin', 1); obtain(g, 'branch', 1); assert.ok(mend(g, 0), 'and there is a lamp in it');
  obtain(g, 'felling_axe', 1);
  obtain(g, 'oak_log', 1);
  construct(g, 'sawmill');
  obtain(g, 'oak_beam', 1);
  construct(g, 'carpentry', 'birch');
  obtain(g, 'furniture_set', 1);
  construct(g, 'cabin', 'oak');
  { const b = g.state.buildings[0]; assert.ok([[1, 0], [0, 1], [-1, 0], [0, -1], [2, 0], [0, 2], [-2, 0], [0, -2]].some(([dx, dz]) => moveBuilding(g, b.id, b.x + dx, b.z + dz, b.rot).ok), 'something can be moved'); }

  run(g, 2, 1); assert.equal(g.state.folk.offer.length, 3, 'three have written'); invite(g, g.state.folk.offer[0]); construct(g, `home_${g.state.folk.next}`, 'birch');
  const mat = 'pine';
  for (const [k, v] of Object.entries(buildingCost(BUILDING_BY_ID.bridge, mat))) obtain(g, k, v);
  let spot = null, rot = 0;
  spot = nearestSpot((x, z, r) => canPlace(g, 'bridge', x, z, r).ok && leadsAcross(g, x, z, r), g.state.across.end[0], g.state.across.end[1], [0, 1], 60); rot = spot.rot; spot = [spot.x, spot.z];
  assert.ok(place(g, 'bridge', spot[0], spot[1], rot, mat).ok);

  g.visitPoi('workshop_ruin');
  obtain(g, 'bow_saw', 1);
  obtain(g, 'silverwood_log', 1);
  construct(g, 'carving', 'cedar');
  construct(g, 'pavilion');
  run(g, 2, 1);
  // Endgame: the notice board and its commissions.
  construct(g, 'notice_board', 'pine');
  run(g, 2, 1);
  let rounds = 0, asides = 0;
  while ((g.state.stats.commissions || 0) < 6) {
    assert.ok(rounds++ < 40, 'commissions keep coming');
    for (const c of [...boardOf(g.state).open]) {
      if (!gradedOk(g.state, c)) { setAside(g, c.id); asides++; continue; }
      for (const [k, v] of Object.entries(c.wants)) obtain(g, k, v);
      assert.ok(canFulfil(g.state, c), `can fulfil ${c.t}`);
      assert.ok(fulfil(g, c.id).ok);
    }
    // A tidy forester turns spare branches into woodpiles and torches.
    const has = (c) => Object.entries(c).every(([k, v]) => (g.state.inventory[k] || 0) >= v);
    while (has({ branch: 16, bark: 3 })) assert.ok(build(g, 'woodpile'));
    while (g.state.buildings.filter((b) => b.type === 'torch').length < 6 && has(BUILDING_BY_ID.torch.cost)) assert.ok(build(g, 'torch'));
    run(g, 50, 5);
  }
  // And one worn place, brought back to life.
  // An evening with two others, at the table by Ember's cabin.
  g.visitors = new Visitors(g); g.state.time.t = 0.85; assert.ok(lightSeen(g));
  for (let m; (m = nextMend(g.state));) { for (let i = 0; i < 3; i++) for (const [k, v] of Object.entries(m.ways[0].cost)) obtain(g, k, v); g.state.mend.lit ??= 0; assert.ok(mend(g, 0), m.id); }
  { const c = g.terrain.pois.old_cabin, [px, pz] = [[2, 3], [3, 2], [-2, 3], [3, 4], [0, 4]].map(([dx, dz]) => [c.x + dx, c.z + dz]).find(([qx, qz]) => g.walkable(qx, qz)); Object.assign(g.state.player, { x: px + 0.5, z: pz + 0.5 }); } // it has stood still all this time, under a cabin
  g.state.time.t = 0.05; for (let i = 0; i < 1300 && !g.state.across.over; i++) g.update(0.5); assert.ok(awaited(g.state), 'Tobben has come over'); assert.equal(tableOf(g.state), null, 'not by day');
  g.state.time.t = 0.721; for (let i = 0; i < 280 && !ready(g); i++) g.update(0.5); assert.ok(ready(g), 'both of them are there'); assert.ok(supperCard(g).do); assert.ok(haveSupper(g)); g.visitors = null; run(g, 2, 1);
  const site = g.state.sites[0], def = SITE_BY_ID[site.id];
  for (const sp of ['pine', 'birch']) obtain(g, `${sp}_seed`, def.trees / 2);
  let planted = 0;
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2 && planted < def.trees; dz++) if (plant(g, planted % 2 ? 'pine' : 'birch', site.x + dx, site.z + dz).ok) planted++;
  assert.equal(planted, def.trees);
  const began = g.state.playTime;
  while (!site.done) { run(g, 60, 5); assert.ok(g.state.playTime - began < 3600, 'the site heals within an hour of play'); }
  run(g, 2, 1);
  console.log(`# ${def.name} healed ${Math.round((g.state.playTime - began) / 60)} game-minutes after planting`);
  const yard = ['woodpile', 'torch'].map((t) => `${g.state.buildings.filter((b) => b.type === t).length} ${t}`).join(', ');
  console.log(`# yard: ${yard}`);
  console.log(`# commissions: ${g.state.stats.commissions} done, ${asides} set aside, leftovers ${JSON.stringify(Object.fromEntries(['branch', 'bark', 'oak_seed', 'pine_seed'].map((k) => [k, g.state.inventory[k] || 0])))}`);

  // Then across the water, by a dock of one's own.
  for (const [k, v] of Object.entries(BUILDING_BY_ID.dock.cost)) obtain(g, k, v);
  for (rot of [0, 1, 2, 3]) { spot = findSpot(g, 'dock', rot); if (spot) break; }
  assert.ok(place(g, 'dock', spot[0], spot[1], rot).ok);
  assert.ok(canSail(g.state));
  travelTo(g.state, 'alpine');
  const north = new Game(g.state, g.settings);
  north.on('goal', ({ goal }) => order.push(goal.id));
  const land = north.terrain.pois.alpine_landing;
  Object.assign(north.state.player, { x: land.x + 0.5, z: land.z - 0.5 });
  run(north, 2, 1);
  travelTo(g.state, 'vale');

  const missing = GOALS.filter((x) => !g.state.goalsDone[x.id]).map((x) => x.id);
  assert.deepEqual(missing, [], `unfinished goals: ${missing}`);
  assert.ok(g.state.trees.length > 150, 'the forest is still standing');
  const felled = Object.values(g.state.stats.felled).reduce((a, b) => a + b, 0);
  console.log(`# playthrough: ${felled} trees felled, ${Math.round(g.state.playTime / 60)} game-minutes, goals in order: ${order.length}`);
  console.log('# mastery', JSON.stringify(g.state.mastery));
});
