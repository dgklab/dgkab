// The Water Meadows: the third place the boat goes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, build, run, findSpot } from './helpers.js';
import { Game } from '../src/core/game.js';
import { serialize, deserialize } from '../src/core/state.js';
import { TILE } from '../src/core/worldgen.js';
import { travelTo, canSail, otherPlaces } from '../src/systems/travel.js';
import { canPlace, leadsAcross } from '../src/systems/construction.js';
import { addItem } from '../src/systems/progress.js';
import { enqueue } from '../src/systems/crafting.js';
import { Visitors } from '../src/systems/visitors.js';
import { restSpot } from '../src/systems/rest.js';
import { TEMPLATES } from '../src/data/commissions.js';
import { SITE_BY_ID } from '../src/data/restoration.js';
import { POIS } from '../src/data/world.js';
import { stateFrom, pictureOf } from '../src/systems/visits.js';

const low = (seed) => { const g = newGame(seed); g.state.poi.alpine_landing = 1; travelTo(g.state, 'meadow'); return new Game(g.state, g.settings); };
const beside = (g, at) => [[at.x + 1, at.z], [at.x - 1, at.z], [at.x, at.z + 1], [at.x, at.z - 1]].filter(([x, z]) => g.walkable(x, z));

test('the Water Meadows are whole in many worlds', () => {
  let trodden = 0, dry = 0;
  const seeds = [1, 2, 3, 7, 13, 42, 99, 12345, 777777, 11101287];
  for (const seed of seeds) {
    const g = low(seed), t = g.terrain;
    for (const def of POIS.filter((p) => p.place === 'meadow')) {
      const at = t.pois[def.id];
      assert.notEqual(t.tiles[at.z * t.W + at.x], TILE.WATER, `${seed}: ${def.id} is on land`);
      if (def.id === 'heron_hide') { assert.equal(g.regionAt(at.x, at.z), 1, `${seed}: the hide lies beyond the river`); continue; }
      assert.ok(g.path(t.start.x, t.start.z, beside(g, at)), `${seed}: ${def.id} can be reached`);
    }
    const l = t.pois.meadow_landing;
    assert.equal(t.tiles[(l.z + 1) * t.W + l.x], TILE.WATER, `${seed}: the landing is at the water`);
    const n = g.state.trees.length, of = (sp) => g.state.trees.filter((q) => q.sp === sp).length;
    assert.ok(n > 180 && n < 600 && of('willow') > n * 0.3 && of('cherry') > 20, `${seed}: ${n} trees, ${of('willow')} willow, ${of('cherry')} cherry`);
    // A bridge, and only one that leads somewhere.
    let bridge = false;
    for (const rot of [0, 1]) for (let z = 2; z < t.H - 6 && !bridge; z++) for (let x = 2; x < t.W - 6 && !bridge; x++) bridge = canPlace(g, 'bridge', x, z, rot).ok && leadsAcross(g, x, z, rot);
    assert.ok(bridge, `${seed}: the river can be bridged`);
    for (const c of g.state.sites) { assert.equal(SITE_BY_ID[c.id].place, 'meadow'); if (c.id === 'trodden') trodden++; else dry++; }
  }
  assert.equal(dry, seeds.length); assert.ok(trodden >= seeds.length - 1, `the trodden island is there in most worlds (${trodden})`);
});

test('the boat speaks of the meadows once you have seen the High Valley', () => {
  const g = newGame();
  assert.deepEqual(otherPlaces(g.state).map((p) => p.id), ['alpine']);
  g.state.poi.alpine_landing = 1;
  assert.deepEqual(otherPlaces(g.state).map((p) => p.id), ['alpine', 'meadow']);
  const m = low(12345);
  assert.ok(canSail(m.state)); assert.deepEqual(otherPlaces(m.state).map((p) => p.id), ['vale', 'alpine']);
  // All three wait for you, through a save.
  run(m, 5, 0.5);
  const s = deserialize(serialize(m.state)); assert.equal(s.place, 'meadow');
  travelTo(s, 'alpine'); assert.deepEqual(Object.keys(s.elsewhere).sort(), ['meadow', 'vale']);
  const ids = [...s.trees, ...s.elsewhere.meadow.trees, ...s.elsewhere.vale.trees].map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length, 'no id is used twice');
  assert.equal(travelTo(s, 'meadow').first, false);
  assert.equal(new Game(s).terrain.place, 'meadow');
});

test('a withy, a basket, and a green room to sit in', () => {
  const g = low(12345);
  addItem(g, 'willow_log', 8); addItem(g, 'pine_log', 12); addItem(g, 'branch', 9); addItem(g, 'cord', 6);
  build(g, 'workbench');
  assert.ok(g.state.known['recipe:withy'] || g.state.known.withy, 'a willow log teaches withies');
  enqueue(g, 'withy', 5); run(g, 60, 0.5);
  assert.equal(g.state.inventory.withy, 20);
  enqueue(g, 'willow_basket', 1); run(g, 20, 0.5);
  assert.equal(g.state.inventory.willow_basket, 1);
  g.visitPoi('weaver_hut'); addItem(g, 'willow_plank', 4);
  const b = build(g, 'arbour');
  Object.assign(g.state.player, { x: b.x + 0.5, z: b.z + 1.5 });
  assert.equal(restSpot(g.state, b.x + 0.5, b.z + 1.5).kind, 'bench', 'the arbour has a seat');
  g.visitPoi('heron_hide');
  let spot = null; for (let rot = 0; rot < 4 && !spot; rot++) spot = findSpot(g, 'stilt_house', rot);
  assert.ok(spot, 'there is a bank for a house on stilts');
});

test('Linnea is at home, and writes once you have met', () => {
  const g = low(12345), hut = g.terrain.pois.weaver_hut;
  g.visitors = new Visitors(g);
  const v = g.visitors.now;
  assert.equal(v.patron, 'linnea');
  for (let i = 0; i < 2000; i++) { g.visitors.update(0.1); assert.ok(Math.hypot(v.x - hut.x, v.z - hut.z) < 8); assert.ok(g.walkable(Math.floor(v.x), Math.floor(v.z))); }
  const t = TEMPLATES.find((q) => q.patron === 'linnea');
  assert.ok(!t.needs(g.state)); g.visitPoi('weaver_hut'); addItem(g, 'willow_log', 1); assert.ok(t.needs(g.state));
});

test('an invitation to the meadows can be read', () => {
  const g = low(7), s = stateFrom(JSON.parse(JSON.stringify(pictureOf(g.state, g.settings))));
  assert.equal(s.place, 'meadow'); assert.equal(s.trees.length, g.state.trees.length);
});
