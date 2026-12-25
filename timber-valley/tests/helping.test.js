import { test } from 'node:test'; import assert from 'node:assert/strict';
import { MOST, NAILS, SAYS, awake, helpLine, lendHands, nailed, nailing, standRound } from '../src/systems/helping.js';
import { SETTLERS } from '../src/data/settlers.js'; import { MARGINS } from '../src/data/margins.js'; import { marginFor } from '../src/systems/margins.js';
import { SPECIES_BY_ID } from '../src/data/species.js'; import { POIS, WILDLIFE, SEASONS } from '../src/data/world.js'; import { adds, lasts, FALL } from '../src/systems/raising.js';

const who = Object.keys(SETTLERS), person = (patron, x, more = {}) => ({ patron, x, z: 0.5, state: 'home', path: [], talk: 0, pause: 0, t: 5, ...more });
const world = (list, t = 0.5) => { const g = { state: { time: { t, day: 3 }, player: { x: 50, z: 50 } }, walkable: () => true, went: [] }; g.folk = { list, party: null, go: (v, spots, goal) => { if (!spots.length) return false; v.path = spots.slice(0, 1).map(([x, z]) => [x + 0.5, z + 0.5]); v.goal = goal; g.went.push([v.patron, goal]); return true; } }; return g; };
const tiles = [[0, 0], [1, 0], [0, 1], [1, 1]], at = { x: 1, z: 1 };

test('those who are near and free lend a hand, each in a place of their own, and no more than a few', () => {
  const g = world([...who.map((id, i) => person(id, 3 + i)), person(who[0], 40)]), l = lendHands(g, at, tiles);
  assert.equal(l.length, Math.min(MOST, who.length)); assert.ok(l.every((v) => v.goal.help && v.goal.pose === 'raise' && v.hurry > 1)); assert.equal(new Set(l.map((v) => v.path.at(-1).join())).size, l.length);
  assert.ok(standRound(g, tiles).every(([x, z]) => !tiles.some(([a, b]) => a === x && b === z)));
});
test('nobody is taken from a fire, a talk, a tree, an errand, a feast or their bed', () => {
  for (const more of [{ state: 'sit' }, { state: 'in' }, { talk: 3 }, { told: true }, { carry: '#fff' }, { fells: {} }, { cuts: {} }, { goal: { kind: 'bed' } }, { goal: { kind: 'fire' } }, { guest: true }]) assert.deepEqual(lendHands(world([person(who[0], 3, more)]), at, tiles), [], JSON.stringify(more));
  assert.deepEqual(lendHands(world([person(who[0], 3)], 0.95), at, tiles), []); const g = world([person(who[0], 3)]); g.folk.party = 'on'; assert.deepEqual(lendHands(g, at, tiles), []); g.folk.party = null; g.guest = true; assert.deepEqual(lendHands(g, at, tiles), []);
  // Tobben, who still waits for a bridge, does not swim.
  const h = world([]); h.across = { a: { over: 0 }, people: () => [person('tobben', 3)], go: () => assert.fail() }; assert.deepEqual(lendHands(h, at, tiles), []); assert.ok(!awake(world([], 0.1).state));
});
test('a few nails, a wave, and one thing to say about it the same day', () => {
  const v = person(who[0], 3), s = { time: { day: 3 } }; v.helped = 3; nailing(v); assert.equal(v.state, 'work'); assert.equal(v.t, NAILS); assert.equal(helpLine(s, v), null); nailed(v); assert.ok(v.wave > 0);
  assert.equal(helpLine(s, v), SAYS[v.patron]); assert.equal(helpLine(s, v), null); v.helped = 2; assert.equal(helpLine(s, v), null); for (const id of who) assert.ok(SAYS[id], id);
});
test('something added is quick, a whole house takes its time, and neither keeps one waiting', () => { assert.ok(adds(1) >= FALL && adds(1) < 0.6 && adds(500) < 1.2 && lasts(5000) < 5); });
test('Ember writes in the margin only about what one has met, and only once a page is found', () => {
  const s = { time: { day: 0 }, poi: {}, journal: { 'species:oak': 0, 'wildlife:robin': 0 } };
  for (const p of Object.keys(MARGINS)) assert.equal(marginFor(s, p), null); s.poi.old_cabin = { day: 0 };
  for (let d = 0; d < 24; d++) { s.time.day = d; assert.equal(marginFor(s, 'species'), MARGINS.species.oak); assert.equal(marginFor(s, 'wildlife'), MARGINS.wildlife.robin); assert.equal(marginFor(s, 'places'), MARGINS.places.old_cabin); assert.ok(Object.values(MARGINS.seasons).includes(marginFor(s, 'seasons'))); }
  s.journal = {}; assert.equal(marginFor(s, 'species'), null); assert.equal(marginFor(s, 'nothing'), null);
  for (const id of Object.keys(MARGINS.species)) assert.ok(SPECIES_BY_ID[id], id); for (const id of Object.keys(MARGINS.wildlife)) assert.ok(WILDLIFE.some((w) => w.id === id), id); for (const id of Object.keys(MARGINS.places)) assert.ok(POIS.some((q) => q.id === id), id); assert.deepEqual(Object.keys(MARGINS.seasons), SEASONS.map((q) => q.name));
});
