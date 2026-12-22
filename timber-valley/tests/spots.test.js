// "Find a place": the nearest spot where a building can stand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { nearestSpot } from '../src/systems/spots.js';
import { canPlace, place, rotateBuilding } from '../src/systems/construction.js';
import { Game } from '../src/core/game.js';
import { travelTo } from '../src/systems/travel.js';

test('the nearest spot is found, as turned if possible', () => {
  assert.deepEqual(nearestSpot(() => true, 5, 6, [2, 3]), { x: 5, z: 6, rot: 2 });
  assert.equal(nearestSpot(() => false, 5, 6, [0], 5), null);
  // Against a plain search over every place, for random sets of free spots.
  for (let n = 1; n < 60; n++) {
    const free = [0, 1, 2].map((i) => [((n * 37 + i * 91) % 31) - 15, ((n * 53 + i * 17) % 29) - 14]);
    const s = nearestSpot((x, z) => free.some(([a, b]) => a === x && b === z), 0, 0, [0], 20);
    assert.equal(Math.hypot(s.x, s.z), Math.min(...free.map(([a, b]) => Math.hypot(a, b))));
  }
});

test('there is a place for every kind of building in both valleys, even from a mountainside', () => {
  const g = newGame(7); let game = g;
  for (const valley of ['vale', 'alpine']) {
    if (valley !== 'vale') { travelTo(g.state, valley); game = new Game(g.state); }
    const { W, H } = game.terrain;
    let steep = null; for (let z = 2; z < H - 6; z++) for (let x = 2; x < W - 6; x++) if (/steep|rocky/.test(canPlace(game, 'cabin', x, z).reason ?? '')) steep ??= [x, z];
    for (const type of ['cabin', 'workbench', 'dock', 'watermill', 'mountain_lodge']) {
      const s = nearestSpot((x, z, r) => canPlace(game, type, x, z, r).ok, ...(steep ?? [5, 5]), [1, 2, 3, 0], 120);
      assert.ok(s && canPlace(game, type, s.x, s.z, s.rot).ok, `${type} in the ${valley}`);
    }
  }
});

test('a watermill cannot be turned away from its water', () => {
  const g = newGame(7);
  Object.assign(g.state.known, { watermill: true }); for (const k of ['oak_beam', 'oak_plank', 'pine_plank', 'pine_beam', 'spruce_plank', 'spruce_beam', 'shingle', 'cedar_shingle', 'cord', 'resin']) g.state.inventory[k] = 200;
  const s = nearestSpot((x, z, r) => canPlace(g, 'watermill', x, z, r).ok, 40, 40, [0, 1, 2, 3], 120), r = place(g, 'watermill', s.x, s.z, s.rot);
  assert.ok(r.ok, r.reason);
  for (let i = 0; i < 4; i++) { rotateBuilding(g, r.building.id); assert.ok(canPlace(g, 'watermill', s.x, s.z, r.building.rot, r.building.id).ok); }
});
