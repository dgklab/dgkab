import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, build } from './helpers.js';
import { FOREST_NAMES, nameNext } from '../src/data/forestNames.js';
import { DREAM, LIGHTS, TURNS, clearTurn, restTurn, hides, lightFor, yardOf } from '../src/core/yard.js';
import { LESSONS, Lessons, STAYS, knowsAlready, readLearnt } from '../src/systems/lessons.js';
import { summaryOf } from '../src/core/summary.js';
import { upgradeSettings } from '../src/core/state.js';
import { BUILDING_BY_ID, buildingCost } from '../src/data/buildings.js';

test('at least a hundred names for a forest, each its own, and short enough for the field', () => {
  assert.ok(FOREST_NAMES.length >= 100, FOREST_NAMES.length); assert.equal(new Set(FOREST_NAMES).size, FOREST_NAMES.length);
  for (const n of FOREST_NAMES) assert.ok(n && n === n.trim() && n.length <= 22, n);
});
test('no name comes again within forty', () => {
  const seen = []; for (let i = 0; i < 200; i++) { const n = nameNext(seen); assert.ok(n && !seen.slice(-40).includes(n)); seen.push(n); }
});
test('every hour has its light', () => {
  for (let t = 0; t < 1; t += 0.01) assert.ok(LIGHTS.includes(lightFor(t))); assert.equal(lightFor(undefined), 'dusk'); assert.equal(new Set(Array.from({ length: 100 }, (_, i) => lightFor(i / 100))).size, 5);
});
test('the picture shows what one has built, and nothing one has not', () => {
  const g = newGame(7), s = g.state, bare = yardOf(s); assert.deepEqual(Object.keys(bare).sort(), Object.keys(DREAM).sort());
  assert.equal(bare.cabin, null); assert.ok(!bare.bench && !bare.dock && !bare.homes && !bare.work);
  s.known.cabin = true; s.inventory = { ...s.inventory, ...buildingCost(BUILDING_BY_ID.cabin, 'spruce') }; build(g, 'cabin', 'spruce'); assert.equal(yardOf(s).cabin, 'spruce');
  for (const type of ['workbench', 'carving', 'home_isa', 'home_tobben', 'dock']) s.buildings.push({ type }); const y = yardOf(s); assert.equal(y.homes, 2); assert.equal(y.work, 'carving'); assert.ok(y.dock);
  assert.deepEqual(summaryOf(s).yard, y); assert.deepEqual(yardOf({ ...s, place: 'heights', buildings: [], modules: [], elsewhere: { vale: s } }), y, 'home is home, wherever one is');
});
const run = (l, secs, c, free = true) => { let last = null; for (let t = 0; t < secs; t += 0.1) last = l.update(0.1, c, free) ?? last; return last; };
test('a lesson is said when it is of use, once, and never if one knew', () => {
  const start = { felled: 0, built: 0, light: true }, l = new Lessons({});
  assert.equal(l.update(0.1, start), null, 'not at once'); assert.match(run(l, 3, start), /tree/); l.did('tree'); assert.equal(l.update(0.1, start), null);
  assert.match(run(l, 8, { felled: 1, built: 0 }), /walk/); run(l, STAYS + 1, { felled: 1, built: 0 }); assert.ok(l.learnt.walk, 'said once');
  l.did('look'); l.did('bag'); assert.equal(run(l, 30, { felled: 1, built: 0 }), null); assert.match(run(l, 6, { felled: 5, built: 0, canBuild: true }), /Build/);
  const quiet = new Lessons({}); assert.equal(run(quiet, 60, start, false), null, 'waits while something else is to be read');
  assert.equal(run(new Lessons(Object.fromEntries(LESSONS.map((x) => [x.id, 1]))), 60, { ...start, placing: true }), null);
});
test('what one has learnt is kept on the device, and whoever has played knows it', () => {
  assert.deepEqual(readLearnt({ tree: 1, evil: 1 }), { tree: 1 }); assert.deepEqual(upgradeSettings({}).learnt, {}); assert.deepEqual(upgradeSettings({ learnt: 'x' }).learnt, {});
  const s = newGame(1).state; assert.equal(knowsAlready(s), false); s.stats.felled = { pine: 9 }; assert.equal(knowsAlready(s), true);
});
test('the way in begins from a side where no tree stands in front of the forester', () => {
  const me = { x: 10, z: 10 }, at = (turn, d = 3) => ({ x: 9.5 + Math.sin(0.7 + turn) * d, z: 9.5 + Math.cos(0.7 + turn) * d, stage: 3 });
  assert.equal(clearTurn([], me, 0.7), -0.3); assert.ok(clearTurn([at(-0.3)], me, 0.7) > 0, 'the other way round');
  assert.equal(clearTurn([{ ...at(-0.3), stage: 0 }], me, 0.7), -0.3, 'a sapling hides nobody'); assert.equal(clearTurn([at(-0.3, -3)], me, 0.7), -0.3, 'nor does what stands behind');
  assert.ok(TURNS.includes(clearTurn(TURNS.map((t) => at(t)), me, 0.7)), 'and in a thicket it still begins somewhere');
  // And where the picture stays: as always, unless you would stand behind a tree.
  assert.equal(restTurn([], me, 0.7), 0); const front = [at(0)], turn = restTurn(front, me, 0.7); assert.ok(turn !== 0 && hides(front, me, 0.7 + turn) < hides(front, me, 0.7));
});
