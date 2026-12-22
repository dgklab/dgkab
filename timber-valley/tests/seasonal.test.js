// Plants and trees of the season: where they are, picking, and coming back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { updateSeasonal, gather, seasonalNow } from '../src/systems/seasonal.js';
import { SEASONAL } from '../src/data/seasonal.js';
import { SEASONS, DAYS_PER_SEASON } from '../src/data/world.js';
import { ITEM_BY_ID } from '../src/data/items.js';
import { RECIPES } from '../src/data/recipes.js';
import { BUILDING_BY_ID } from '../src/data/buildings.js';
import { removeTree } from '../src/systems/forest.js';
import { serialize, deserialize } from '../src/core/state.js';
import { Game } from '../src/core/game.js';

const tick = (g) => { g.seasonalTimer = 0; updateSeasonal(g, 0); };

test('every season has a plant, a wreath of it and a place on the pole', () => {
  assert.deepEqual(SEASONAL.map((d) => d.season), SEASONS.map((s) => s.id));
  for (const d of SEASONAL) {
    assert.ok(ITEM_BY_ID[d.plant] && ITEM_BY_ID[d.wreath]);
    assert.ok(RECIPES.find((r) => r.out[d.wreath]).in[d.plant]);
    assert.equal(BUILDING_BY_ID.year_pole.cost[d.wreath], 1);
  }
});

test('plants grow in reach, can be picked once a day and change with the season', () => {
  for (const seed of [12345, 1, 77]) {
    const g = newGame(seed);
    for (let n = 0; n < 5; n++) {
      g.state.time.day = n * DAYS_PER_SEASON; tick(g);
      assert.equal(seasonalNow(g.state), SEASONAL[n % 4]);
      assert.ok(g.openPatches.length >= 6, `seed ${seed}, season ${n}: ${g.openPatches.length}`);
      const p = g.state.player, reach = g.openPatches.filter((q) => g.regionAt(q.x, q.z) === 0 && g.path(p.x, p.z, [[q.x, q.z]]));
      assert.ok(reach.length >= 3);
      const before = g.state.inventory[SEASONAL[n % 4].plant] || 0, one = reach[0], many = g.openPatches.length;
      assert.ok(gather(g, one)); assert.equal(gather(g, one), false, 'not twice');
      assert.equal(g.state.inventory[SEASONAL[n % 4].plant], before + one.n);
      assert.equal(g.openPatches.length, many - 1);
      g.state.time.day++; tick(g);
      assert.equal(g.openPatches.length, many, 'back the next day');
    }
  }
});

test('one tree is in its glory, gives one rare piece a year, and may be felled', () => {
  const g = newGame(); let met = 0; g.on('gloryMet', () => met++);
  for (let n = 0; n < 5; n++) {
    Object.assign(g.state.player, { x: 1, z: 1 }); g.state.time.day = n * DAYS_PER_SEASON; tick(g);
    const { tree, def } = g.glory, id = `${def.sp}_figured`, had = g.state.inventory[id] || 0;
    assert.equal(tree.sp, SEASONAL[n % 4].sp);
    Object.assign(g.state.player, { x: tree.x + 1.5, z: tree.z + 0.5 }); tick(g); tick(g);
    assert.equal(met, n + 1); assert.equal(g.state.inventory[id], had + 1);
  }
  // Loading the world again keeps the same tree and does not give twice.
  const g2 = new Game(deserialize(serialize(g.state)));
  assert.equal(g2.glory.tree.id, g.glory.tree.id);
  tick(g2); assert.equal(g2.state.inventory.birch_figured, g.state.inventory.birch_figured);
  removeTree(g, g.glory.tree); tick(g); assert.equal(g.glory, null);
  const old = JSON.parse(serialize(g.state)); old.version = 7; delete old.forage;
  assert.ok(new Game(deserialize(JSON.stringify(old))).openPatches.length);
});
