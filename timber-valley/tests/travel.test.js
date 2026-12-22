// Sailing to the High Valley and back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, build, run, findSpot, fellOne } from './helpers.js';
import { Game } from '../src/core/game.js';
import { serialize, deserialize } from '../src/core/state.js';
import { generateTerrain, TILE } from '../src/core/worldgen.js';
import { travelTo, canSail, OF_THE_PLACE } from '../src/systems/travel.js';
import { canPlace } from '../src/systems/construction.js';
import { stationCount, enqueue } from '../src/systems/crafting.js';
import { nearby } from '../src/systems/nearby.js';
import { addItem } from '../src/systems/progress.js';
import { Visitors } from '../src/systems/visitors.js';
import { PEOPLE } from '../src/data/people.js';
import { TEMPLATES } from '../src/data/commissions.js';
import { SITE_BY_ID } from '../src/data/restoration.js';
import { POIS } from '../src/data/world.js';
import { BUILDING_BY_ID } from '../src/data/buildings.js';

const north = (seed) => { const g = newGame(seed); travelTo(g.state, 'alpine'); return new Game(g.state, g.settings); };

test('the High Valley is whole in many worlds', () => {
  for (const seed of [1, 2, 3, 7, 42, 99, 12345, 777777]) {
    const g = north(seed), t = g.terrain;
    for (const def of POIS.filter((p) => p.place === 'alpine')) {
      const at = t.pois[def.id];
      assert.notEqual(t.tiles[at.z * t.W + at.x], TILE.WATER, `${seed}: ${def.id} is on land`);
      if (def.id === 'high_cairn') { assert.equal(g.regionAt(at.x, at.z), 1, `${seed}: the cairn lies beyond the river`); continue; }
      assert.ok(g.path(t.start.x, t.start.z, [[at.x + 1, at.z], [at.x - 1, at.z], [at.x, at.z + 1], [at.x, at.z - 1]].filter(([x, z]) => g.walkable(x, z))), `${seed}: ${def.id} can be reached`);
    }
    const l = t.pois.alpine_landing;
    assert.equal(t.tiles[(l.z + 1) * t.W + l.x], TILE.WATER, `${seed}: the landing is at the water`);
    const n = g.state.trees.length, spruce = g.state.trees.filter((q) => q.sp === 'spruce').length;
    assert.ok(n > 200 && n < 700 && spruce > n * 0.4, `${seed}: ${n} trees, ${spruce} spruce`);
    assert.ok(g.state.trees.every((q) => t.elevTile[q.z * t.W + q.x] <= t.treeLine), 'no tree above the tree line');
    assert.ok(findSpot(g, 'bridge', 0, 0) || findSpot(g, 'bridge', 1, 0), `${seed}: the river can be bridged`);
  }
});

test('home is as you left it, only older', () => {
  const g = newGame();
  fellOne(g, 'pine');
  assert.equal(canSail(g.state), false);
  g.state.place = 'vale'; addItem(g, 'pine_log', 7); addItem(g, 'branch', 9); addItem(g, 'cord', 3); build(g, 'workbench'); enqueue(g, 'wb_pine_plank', 3);
  const home = { b: g.state.buildings, trees: g.state.trees, jobs: g.state.jobs.length, sites: g.state.sites.map((c) => c.id), at: { ...g.state.player } };
  assert.equal(home.jobs, 1);
  assert.equal(travelTo(g.state, 'vale'), null, 'already here');
  assert.deepEqual(travelTo(g.state, 'alpine'), { first: true, since: 0 });
  const n = new Game(g.state, g.settings);
  assert.equal(n.state.buildings.length, 0); assert.equal(n.state.jobs.length, 0);
  assert.ok(n.state.sites.length >= 1); assert.ok(!n.state.sites.some((c) => home.sites.includes(c.id)));
  assert.equal(n.state.inventory.hatchet, 1, 'the bag comes along');
  const ids = new Set([...home.trees, ...home.b].map((x) => x.id));
  assert.ok(n.state.trees.every((t) => !ids.has(t.id)), 'no id is used twice');
  run(n, 100, 1);
  // Through a save and back, in the middle of the trip.
  const s = deserialize(serialize(n.state));
  assert.equal(s.place, 'alpine'); assert.equal(s.elsewhere.vale.trees.length, home.trees.length);
  const trip = travelTo(s, 'vale');
  assert.equal(trip.first, false); assert.ok(Math.abs(trip.since - 100) < 0.01);
  const back = new Game(s, g.settings);
  assert.equal(back.state.buildings.length, 1); assert.deepEqual({ x: s.player.x, z: s.player.z }, { x: home.at.x, z: home.at.z });
  back.growFor(trip.since);
  assert.equal(back.state.jobs.length, 0, 'the workbench finished meanwhile'); assert.ok(back.state.inventory.pine_plank >= 6);
  assert.equal(new Game(back.state).terrain.place, 'vale');
  for (const k of OF_THE_PLACE) assert.ok(k in s.elsewhere.alpine, k);
});

test('time with the game closed passes in both valleys', () => {
  const g = north(12345), before = g.state.elsewhere.vale.at;
  g.catchUp(600);
  assert.equal(before - g.state.elsewhere.vale.at, 600);
});

test('a damaged far valley never costs you the one you are in', () => {
  const g = north(3), raw = JSON.parse(serialize(g.state));
  raw.elsewhere.vale.trees = 'gone'; raw.elsewhere.atlantis = { trees: [] };
  const s = deserialize(JSON.stringify(raw));
  assert.equal(s.place, 'alpine'); assert.deepEqual(s.elsewhere, {});
});

test('a watermill stands with its wheel over water and saws twice as fast', () => {
  const g = north(12345);
  g.visitPoi('old_mill');
  assert.ok(g.state.known.watermill);
  let spot = null, rot = 0;
  for (rot = 0; rot < 4 && !spot; rot++) spot = findSpot(g, 'watermill', rot);
  rot--;
  assert.ok(spot, 'there is a bank for it');
  assert.equal(canPlace(g, 'watermill', g.terrain.start.x, g.terrain.start.z, 0).ok, false);
  const b = { id: 999999, type: 'watermill', x: spot[0], z: spot[1], rot, mat: 'spruce', day: 0 };
  g.state.buildings.push(b); g.indexBuilding(b);
  assert.equal(stationCount(g.state, 'sawmill'), 1);
  addItem(g, 'pine_log', 2); enqueue(g, 'sm_pine_plank', 1);
  assert.ok(g.state.jobs[0].total <= 2.5 * 1.01);
  assert.equal(BUILDING_BY_ID.watermill.station, 'sawmill');
});

test('the landing leads home, and the list knows the way', () => {
  const g = north(12345);
  assert.ok(canSail(g.state));
  assert.ok(nearby(g).some((e) => e.ref === 'alpine_landing'));
  assert.ok(!nearby(g, { reach: 99, limit: 99 }).some((e) => e.ref === 'elder_oak'));
});

test('worn places lie below the tree line, and planting them brings somebody back', () => {
  let far = 0;
  for (const seed of [1, 2, 3, 7, 42, 99, 12345]) {
    const g = north(seed), t = g.terrain;
    assert.ok(g.state.sites.some((c) => c.id === 'avalanche'), `${seed}: the snow track`);
    if (g.state.sites.some((c) => c.id === 'pasture')) far++;
    for (const c of g.state.sites) { assert.equal(SITE_BY_ID[c.id].place, 'alpine'); assert.ok(t.elevTile[c.z * t.W + c.x] <= t.treeLine); }
  }
  assert.ok(far >= 6, `the pasture is there in most worlds (${far} of 7)`);
});

test('Ylva is at home by the refuge, talks, and writes once you have met', () => {
  const g = north(12345), hut = g.terrain.pois.mountain_hut;
  g.visitors = new Visitors(g);
  const v = g.visitors.now;
  assert.equal(v.patron, 'ylva');
  let walked = 0;
  for (let i = 0; i < 3000; i++) { const x = v.x, z = v.z; g.visitors.update(0.1); walked += Math.hypot(v.x - x, v.z - z); assert.ok(Math.hypot(v.x - hut.x, v.z - hut.z) < 8); assert.ok(g.walkable(Math.floor(v.x), Math.floor(v.z))); }
  assert.ok(walked > 5, 'out and about'); assert.equal(g.visitors.now, v, 'and never leaves');
  Object.assign(g.state.player, { x: v.x + 1, z: v.z }); 
  assert.ok(PEOPLE.ylva.lines[0].includes(g.visitors.greet()));
  assert.equal(g.visitors.call({ patron: 'isa' }), false, 'notes are simply pinned here');
  const ylva = TEMPLATES.find((t) => t.patron === 'ylva');
  assert.ok(!ylva.needs(g.state)); g.visitPoi('mountain_hut'); addItem(g, 'spruce_log', 1); assert.ok(ylva.needs(g.state));
  // Nobody lives in Stillwood Valley but you.
  const h = newGame(); h.visitors = new Visitors(h); assert.equal(h.visitors.now, null);
});
