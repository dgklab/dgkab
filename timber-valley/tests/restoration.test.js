// Worn places: chosen fairly, healed by planting, never undone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, build, run } from './helpers.js';
import { siteStatus, isWorn, siteAt, updateRestoration } from '../src/systems/restoration.js';
import { SITES, SITE_BY_ID, SITE_R } from '../src/data/restoration.js';
import { WILDLIFE_BY_ID } from '../src/data/world.js';
import { addTree, removeTree } from '../src/systems/forest.js';
import { makeTree } from '../src/core/worldgen.js';
import { serialize, deserialize, SAVE_VERSION } from '../src/core/state.js';
import { Game } from '../src/core/game.js';

const put = (g, sp, x, z, stage = 3) => { const t = makeTree(g.state.nextId++, sp, x, z, stage, g.rnd); addTree(g, t); return t; };
const inner = [[0, 0], [1, 0], [2, 0], [-1, 0], [-2, 0], [0, 1], [0, 2], [0, -1], [0, -2], [1, 1], [-1, -1]];

test('every world has bare worn places in sensible spots', () => {
  for (const seed of [12345, 1, 2, 777, 2024, 99999, 4242]) {
    const g = newGame(seed), t = g.terrain, sites = g.state.sites;
    assert.ok(sites.filter((c) => SITE_BY_ID[c.id].region === 0).length >= 2, `seed ${seed}: ${sites.map((c) => c.id)}`);
    for (const c of sites) {
      assert.ok(Math.hypot(c.x - t.start.x, c.z - t.start.z) >= 9);
      for (const p of Object.values(t.pois)) assert.ok(Math.hypot(c.x - p.x, c.z - p.z) >= 6);
      assert.equal(siteStatus(g, c).trees, 0, 'bare in a new world');
      assert.equal(t.region[c.z * t.W + c.x], SITE_BY_ID[c.id].region);
    }
    assert.deepEqual(newGame(seed).state.sites, sites, 'the same seed gives the same places');
  }
  for (const d of SITES) assert.ok(WILDLIFE_BY_ID[d.brings]);
});

test('planting several kinds heals a place for good', () => {
  const g = newGame(), c = g.state.sites[0], def = SITE_BY_ID[c.id];
  const events = []; g.on('restored', (e) => events.push(e.def.id));
  const tick = () => { g.siteTimer = 0; updateRestoration(g, 1); };
  // One kind alone falls short, however many there are.
  const trees = inner.slice(0, def.trees).map(([dx, dz]) => put(g, 'pine', c.x + dx, c.z + dz));
  tick(); assert.ok(c.heal < 1 && !c.done); assert.equal(events.length, 0);
  removeTree(g, trees[0]);
  put(g, 'birch', trees[0].x, trees[0].z, 0); // a sprout: the last kind, still small
  tick(); assert.ok(!c.done);
  const birch = g.treeAt(trees[0].x, trees[0].z); birch.stage = 3;
  tick(); assert.ok(c.done); assert.deepEqual(events, [c.id]); assert.equal(g.state.stats.restored, 1);
  // Felling it all afterwards takes nothing back, and it is not celebrated twice.
  for (const t of [...g.state.trees]) if (siteAt(g.state, t.x + 0.5, t.z + 0.5) === c) removeTree(g, t);
  tick(); assert.ok(c.done && c.heal === 1); assert.equal(events.length, 1);
  const back = deserialize(serialize(g.state));
  assert.deepEqual(back.sites, g.state.sites);
});

test('wild seeds stay away until a place has healed', () => {
  const g = newGame(), c = g.state.sites[0];
  assert.ok(isWorn(g.state, c.x, c.z)); assert.ok(!isWorn(g.state, c.x + 6, c.z));
  run(g, 4000, 5);
  for (const s of g.state.sites) assert.equal(siteStatus(g, s).trees, 0);
  c.done = true; assert.ok(!isWorn(g.state, c.x, c.z));
});

test('older saves get their places around what is already built', () => {
  const g = newGame(); g.state.playTime = 500;
  g.state.inventory.pine_log = 4; build(g, 'workbench');
  const old = JSON.parse(serialize(g.state)); old.version = 5; delete old.sites;
  // A building where the first site would have been.
  const c = g.state.sites[0]; old.buildings.push({ id: 5000, type: 'bench', x: c.x, z: c.z, rot: 0, mat: 'pine', day: 0 });
  const trees = old.trees.length, g2 = new Game(deserialize(JSON.stringify(old)));
  assert.equal(g2.state.version, SAVE_VERSION);
  assert.ok(g2.state.sites.length >= 2);
  assert.equal(g2.state.trees.length, trees, 'no tree is taken away');
  for (const s of g2.state.sites) assert.ok(Math.hypot(s.x - c.x, s.z - c.z) > SITE_R, 'not where the bench stands');
});
