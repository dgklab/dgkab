// The "Around you" list: what it holds, where things are, and that it can be
// used for everything a tap in the world can.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, build } from './helpers.js';
import { nearby, windOf, whereIs, plantingSpot } from '../src/systems/nearby.js';
import { canPlant } from '../src/systems/forest.js';

test('directions read as on a map', () => {
  assert.equal(windOf(0, -1), 'north'); assert.equal(windOf(1, 0), 'east'); assert.equal(windOf(0, 1), 'south'); assert.equal(windOf(-1, 0), 'west'); assert.equal(windOf(-1, -1), 'north-west');
  assert.equal(whereIs({ dist: 1, dir: 'north' }), 'right beside you'); assert.equal(whereIs({ dist: 6.4, dir: 'south' }), '6 steps south');
});

test('the list starts with something to do, nearest first, and never spoils a landmark', () => {
  for (const seed of [12345, 3, 99]) {
    const g = newGame(seed), list = nearby(g);
    assert.ok(list.some((e) => e.kind === 'tree' && e.verb === 'Look'), 'a tree to look at');
    g.state.stats.felled = { pine: 9, birch: 9 }; assert.ok(nearby(g).some((e) => e.kind === 'tree' && e.verb === 'Fell'), 'one you know, to fell'); g.state.stats.felled = {};
    for (let i = 1; i < list.length; i++) assert.ok(list[i].dist >= list[i - 1].dist);
    assert.ok(list.length <= 24);
    for (const e of list) assert.ok(e.name && e.verb && e.dir);
    g.state.player.x = g.terrain.pois.old_cabin.x + 3; g.state.player.z = g.terrain.pois.old_cabin.z;
    assert.ok(nearby(g).some((e) => e.ref === 'old_cabin' && /not seen/.test(e.name)));
    g.visitPoi('old_cabin');
    assert.ok(nearby(g).some((e) => e.ref === 'old_cabin' && /cabin/i.test(e.name)));
  }
});

test('buildings can be used from the list, and there is a place to plant', () => {
  const g = newGame(); g.state.inventory.pine_log = 4;
  const b = build(g, 'workbench');
  assert.equal(nearby(g).find((e) => e.ref === b).verb, 'Use');
  const at = plantingSpot(g, canPlant);
  assert.ok(at && canPlant(g, ...at).ok);
});
