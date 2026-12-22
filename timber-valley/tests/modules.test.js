// Free building: snapped floors, walls, windows, doors, roofs and rails.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, build } from './helpers.js';
import { planModule, placeModule, removeModule, canonEdge, LEVEL_H } from '../src/systems/modules.js';
import { removeTree, canPlant } from '../src/systems/forest.js';
import { canPlace } from '../src/systems/construction.js';
import { createNewState, serialize, deserialize } from '../src/core/state.js';
import { Game } from '../src/core/game.js';
import { isKnown } from '../src/systems/progress.js';
import { BUILDING_BY_ID } from '../src/data/buildings.js';

// A game with a carpenter's workshop, plenty of timber and a cleared, gentle
// 6×6 patch to build on. Returns [game, x0, z0] (the patch's corner).
function site() {
  const g = newGame();
  const inv = g.state.inventory;
  Object.assign(inv, { pine_plank: 400, pine_beam: 20, oak_beam: 20, cedar_shingle: 200, window_frame: 20, door: 10, birch_plank: 40, oak_plank: 40, cord: 20, branch: 20 });
  g.state.seen.pine_log = true;
  build(g, 'carpentry', 'pine');
  const t = g.terrain;
  for (let z = 4; z < t.H - 10; z++) for (let x = 4; x < t.W - 10; x++) {
    let ok = true;
    let lo = Infinity, hi = -Infinity;
    for (let dz = -1; dz <= 6 && ok; dz++) for (let dx = -1; dx <= 6 && ok; dx++) {
      const i = (z + dz) * t.W + x + dx;
      if (t.tiles[i] !== 0 || g.reserved.has(i) || g.index.buildings.has(i) || t.region[i] !== 0) ok = false;
      const h = g.heightAt(x + dx, z + dz); lo = Math.min(lo, h); hi = Math.max(hi, h);
    }
    if (!ok || hi - lo > 0.5) continue;
    for (const tr of [...g.state.trees]) if (tr.x >= x - 1 && tr.x <= x + 6 && tr.z >= z - 1 && tr.z <= z + 6) removeTree(g, tr);
    return [g, x, z];
  }
  throw new Error('no flat site');
}

// A 2×2 room with walls all round (a door on the south side at dx = 0).
function room(g, x, z, courses = 1) {
  for (let c = 0; c < courses; c++) {
    for (const dx of [0, 1]) { must(placeModule(g, 'm_wall', x + dx, z, 0)); must(placeModule(g, c === 0 && dx === 0 ? 'm_door' : 'm_wall', x + dx, z + 1, 2)); }
    for (const dz of [0, 1]) { must(placeModule(g, 'm_wall', x, z + dz, 3)); must(placeModule(g, c === 0 && dz === 1 ? 'm_window' : 'm_wall', x + 1, z + dz, 1)); }
  }
}
const must = (r) => { assert.ok(r.ok, r.reason); return r.module; };

test('free building unlocks with the carpenter’s workshop', () => {
  const g = newGame();
  assert.equal(isKnown(g.state, BUILDING_BY_ID.m_wall), false);
  const [g2] = site();
  assert.equal(isKnown(g2.state, BUILDING_BY_ID.m_wall), true);
  assert.equal(planModule(g, 'm_wall', 20, 20, 0).ok, false);
});

test('edges are canonical: the wall between two tiles has one slot', () => {
  assert.deepEqual(canonEdge(5, 5, 2), canonEdge(5, 6, 0));
  assert.deepEqual(canonEdge(5, 5, 1), canonEdge(6, 5, 3));
  const [g, x, z] = site();
  must(placeModule(g, 'm_wall', x, z, 2));
  // Pointing at the same edge from the other tile stacks on top instead.
  const second = must(placeModule(g, 'm_wall', x, z + 1, 0));
  assert.equal(second.lv, 1);
});

test('walls stack into storeys, floors and roofs need support', () => {
  const [g, x, z] = site();
  assert.equal(planModule(g, 'm_roof', x, z, 0).ok, false, 'no roof without walls');
  assert.equal(planModule(g, 'm_rail', x, z, 0).ok, false, 'no rail without a floor');
  for (const dx of [0, 1]) for (const dz of [0, 1]) must(placeModule(g, 'm_floor', x + dx, z + dz));
  room(g, x, z, 2);
  const upper = must(placeModule(g, 'm_floor', x, z));
  assert.equal(upper.lv, 1, 'an upper floor rests on the first course of walls');
  const roofN = must(placeModule(g, 'm_roof', x, z, 0));
  const roofS = must(placeModule(g, 'm_roof', x, z + 1, 2));
  assert.equal(roofN.lv, 2); assert.equal(roofS.lv, 2);
  // Every piece of the house shares one base height, so it stays level.
  assert.equal(new Set(g.state.modules.map((m) => m.y)).size, 1);
  assert.ok(LEVEL_H > 1);
  // A third course is the limit.
  must(placeModule(g, 'm_wall', x, z, 0));
  assert.equal(planModule(g, 'm_wall', x, z, 0).ok, false);
});

test('walls block walking; the door lets you in', () => {
  const [g, x, z] = site();
  room(g, x, z);
  g.state.player.x = x + 0.5; g.state.player.z = z + 4.5; // outside, to the south
  const viaDoor = g.path(g.state.player.x, g.state.player.z, [[x + 1, z]]);
  assert.ok(viaDoor, 'reachable through the door');
  assert.ok(viaDoor.some(([px, pz]) => px === x && pz === z + 1), 'the path goes through the door tile');
  // Replace the door with a wall: the inside is sealed.
  const door = g.state.modules.find((m) => m.m === 'm_door');
  must(removeModule(g, door.id));
  must(placeModule(g, 'm_wall', x, z + 1, 2));
  assert.equal(g.path(g.state.player.x, g.state.player.z, [[x + 1, z]]), null);
});

test('pieces holding others up cannot be removed; removal refunds everything', () => {
  const [g, x, z] = site();
  const low = must(placeModule(g, 'm_wall', x, z, 0));
  const high = must(placeModule(g, 'm_wall', x, z, 0));
  assert.equal(removeModule(g, low.id).ok, false);
  const before = g.state.inventory.pine_plank;
  must(removeModule(g, high.id));
  assert.equal(g.state.inventory.pine_plank, before + 3);
  must(removeModule(g, low.id));
  assert.equal(g.state.modules.length, 0);
});

test('free-built tiles are kept clear of trees and prefab buildings', () => {
  const [g, x, z] = site();
  must(placeModule(g, 'm_floor', x, z));
  assert.equal(canPlant(g, x, z).ok, false);
  assert.equal(canPlace(g, 'bench', x, z, 0).ok, false);
  // And a tree in the way stops a piece.
  g.state.inventory.pine_seed = 1;
  assert.ok(canPlant(g, x + 3, z + 3).ok);
});

test('free building survives a save and load, and v3 saves migrate', () => {
  const [g, x, z] = site();
  room(g, x, z);
  const loaded = new Game(deserialize(serialize(g.state)));
  assert.equal(loaded.state.modules.length, g.state.modules.length);
  assert.ok(loaded.modules.blocked(x, z, x, z - 1), 'walls still block after loading');
  const v3 = createNewState({ seed: 3 }); v3.version = 3; delete v3.modules;
  assert.deepEqual(deserialize(JSON.stringify(v3)).modules, []);
});

test('stairs lead up to a floor on the next storey and back down', async () => {
  const { standHeight, makeLevels } = await import('../src/systems/modules.js');
  const [g, x, z] = site();
  room(g, x + 1, z + 1); // door on the south side of tile (x+1, z+2)
  const stairs = must(placeModule(g, 'm_stairs', x + 1, z + 2, 0, 'pine')); // climbs north
  assert.equal(stairs.lv, 0);
  assert.equal(stairs.dir, 0);
  for (const [tx, tz] of [[x + 1, z + 1], [x + 2, z + 1], [x + 2, z + 2]]) {
    assert.equal(must(placeModule(g, 'm_floor', tx, tz, 0)).lv, 0);
    assert.equal(must(placeModule(g, 'm_floor', tx, tz, 0)).lv, 1);
  }
  // The stairwell stays open: no floor straight above the stairs.
  const above = planModule(g, 'm_floor', x + 1, z + 2, 0);
  assert.ok(!above.ok || above.piece.lv !== 1, 'no floor over the stairs');

  // From outside, through the door, up the stairs, to the far corner upstairs.
  const up = g.path(x + 1.5, z + 5.5, [[x + 2, z + 2, 1]], 0);
  assert.ok(up, 'a way up');
  const at = (tx, tz, l) => up.some(([a, b, c]) => a === tx && b === tz && c === l);
  assert.ok(at(x + 1, z + 2, 0) && at(x + 1, z + 1, 1), 'climbs the stairs to the landing');
  assert.equal(up[up.length - 1][2], 1);
  // And back down to the ground outside.
  const down = g.path(x + 2.5, z + 2.5, [[x + 1, z + 5]], 1);
  assert.ok(down && down[down.length - 1][2] === 0, 'a way down');

  // Stairs are entered from behind only, not from the side.
  const lv = makeLevels(g);
  assert.equal(lv.step(x + 2, z + 2, x + 1, z + 2, 0), false);
  assert.equal(lv.step(x + 1, z + 3, x + 1, z + 2, 0), true);

  // Height climbs smoothly along the run.
  const base = stairs.y + 0.1;
  assert.ok(Math.abs(standHeight(g, x + 1.5, z + 2.99, 0) - base) < 0.05);
  assert.ok(Math.abs(standHeight(g, x + 1.5, z + 2.5, 0) - (base + LEVEL_H / 2)) < 0.01);
  assert.ok(Math.abs(standHeight(g, x + 1.5, z + 1.5, 1) - (base + LEVEL_H)) < 0.01);

  // Without stairs there is no way up.
  const g2 = site()[0];
  assert.equal(g2.path(x + 1.5, z + 5.5, [[x + 2, z + 2, 1]], 0), null);
});

test('placing stairs says when a wall blocks their foot or no floor awaits them', () => {
  const [g, x, z] = site();
  room(g, x + 1, z + 1);
  // Inside the room, climbing north from the south-east tile: the south wall is behind.
  assert.match(planModule(g, 'm_stairs', x + 2, z + 2, 0).note, /wall blocks/);
  // Climbing north from the door tile: the door opens onto the first step.
  // Two tiles by two leave no better place, so it is only a word of advice.
  const p = planModule(g, 'm_stairs', x + 1, z + 2, 0);
  assert.match(p.note, /straight onto/); assert.ok(p.ok); assert.equal(p.better, null);
});

test('stairs in the way of a door are pointed out before building, with a better spot', () => {
  const [g, x, z] = site();
  // A room three by three, its door in the middle of the south wall.
  for (const d of [0, 1, 2]) {
    must(placeModule(g, 'm_wall', x + 1 + d, z + 1, 0));
    must(placeModule(g, d === 1 ? 'm_door' : 'm_wall', x + 1 + d, z + 3, 2));
    must(placeModule(g, 'm_wall', x + 1, z + 1 + d, 3));
    must(placeModule(g, 'm_wall', x + 3, z + 1 + d, 1));
  }
  const pieces = g.state.modules.length;
  const foot = planModule(g, 'm_stairs', x + 2, z + 3, 0);
  assert.match(foot.note, /straight onto/);
  assert.match(planModule(g, 'm_stairs', x + 2, z + 3, 1).note, /block a door/);
  assert.equal(g.state.modules.length, pieces, 'said before anything is built');
  const b = foot.better;
  assert.ok(b, 'a better spot is offered');
  const plan = planModule(g, 'm_stairs', b.x, b.z, b.dir);
  assert.ok(plan.ok && !/door|wall/.test(plan.note), plan.note);
  // Built there, the rest of the ground floor stays in reach from outside.
  must(placeModule(g, 'm_stairs', b.x, b.z, b.dir));
  let reached = 0;
  for (let dx = 1; dx <= 3; dx++) for (let dz = 1; dz <= 3; dz++) if (g.path(x + 2.5, z + 5.5, [[x + dx, z + dz]])) reached++;
  assert.equal(reached, 9);
  // The other way round: a door put in where stairs already stand.
  const [g2, x2, z2] = site();
  must(placeModule(g2, 'm_stairs', x2 + 2, z2 + 2, 0));
  assert.match(planModule(g2, 'm_door', x2 + 2, z2 + 2, 1).note, /block/);
});

test('a piece built with Architecture 4 refunds what was paid, no more', async () => {
  const { xpForLevel } = await import('../src/data/world.js');
  const [g, x, z] = site();
  g.state.mastery.architecture = xpForLevel(4);
  const before = g.state.inventory.pine_plank;
  const w = must(placeModule(g, 'm_wall', x + 1, z + 1, 0, 'pine'));
  assert.equal(g.state.inventory.pine_plank, before - 2);
  assert.ok(removeModule(g, w.id).ok);
  assert.equal(g.state.inventory.pine_plank, before);
});

test('a deep house has one roof, closed all round', async () => {
  const { roofShape } = await import('../src/systems/modules.js');
  const roof = (rows, w = 3) => {
    const list = rows.flatMap((dir, z) => (dir === null ? [] : Array.from({ length: w }, (_, x) => ({ m: 'm_roof', x, z, y: 1, lv: 1, dir }))));
    const at = (x, z, lv) => list.find((m) => m.x === x && m.z === z && m.lv === lv);
    return (x, z) => roofShape(at(x, z, 1), at);
  };
  const deep = roof([0, 0, 2, 2]);
  assert.deepEqual([0, 1, 2, 3].map((z) => deep(1, z).up), [0, 1, 1, 0]);
  assert.ok([0, 1, 2, 3].every((z) => !deep(1, z).back), 'the slopes meet at the ridge');
  assert.ok(deep(0, 1).left && !deep(0, 1).right && !deep(1, 1).left && deep(2, 1).right, 'only the ends are boarded up');
  assert.ok(deep(0, 2).right && !deep(0, 2).left, 'seen from the other slope, left is right');
  const three = roof([0, 0, 2]);
  assert.ok(three(1, 1).back, 'the higher slope is closed above the lower one');
  assert.ok(!three(1, 2).back);
  assert.ok(roof([0])(1, 0).back, 'a lean-to is closed at the back');
  assert.ok(roof([0, 0, 0, 0, 0, 0])(1, 5).up < 4, 'a roof does not climb for ever');
});
