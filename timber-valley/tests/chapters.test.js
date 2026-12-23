import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { GOALS } from '../src/data/goals.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { PATRONS } from '../src/data/commissions.js';
import { choices, choose, currentChapter, openChapters, progress } from '../src/systems/chapters.js';
import { deserialize, serialize } from '../src/core/state.js';
import { canAsk, guideFor, GUIDED_GOALS } from '../src/systems/guide.js';

const finish = (g, ...ids) => { for (const c of CHAPTERS.filter((q) => ids.includes(q.id))) for (const id of Object.keys(c.steps)) g.state.goalsDone[id] = 1; return g; };

test('every goal is a step in exactly one chapter, in the same order', () => {
  assert.deepEqual(CHAPTERS.flatMap((c) => Object.keys(c.steps)), GOALS.map((g) => g.id));
  for (const c of CHAPTERS) { assert.ok(c.title && c.why); if (c.by) assert.ok(PATRONS[c.by] && c.says); if (c.free) assert.ok(c.ask.endsWith('?')); assert.ok(Object.keys(c.steps).length <= 7); }
  const trunk = CHAPTERS.filter((c) => !c.free).flatMap((c) => Object.keys(c.steps)); assert.deepEqual(trunk, GUIDED_GOALS, 'the light leads through the first three by itself');
});
test('one is told what the step is for, and how far one has come', () => {
  const g = newGame(), s = g.state; assert.equal(currentChapter(s).id, 'start'); assert.equal(g.currentGoal().id, 'g_fell_pine'); assert.equal(choices(s), null);
  s.goalsDone.g_fell_pine = 1; const p = progress(s); assert.deepEqual([p.n, p.of], [1, 5]); assert.equal(p.steps.find((q) => q.now).id, 'g_workbench'); finish(g, 'start'); assert.equal(currentChapter(s).id, 'smoke');
});
test('with a cabin there are two ways, then three; each waits, and one can change', () => {
  const g = finish(newGame(), 'start', 'smoke', 'roof'), s = g.state; assert.deepEqual(choices(s).map((c) => c.id), ['people', 'grove']); assert.equal(g.aim().id, 'choose'); assert.ok(!canAsk('choose')); assert.ok(!Object.values(guideFor(g, { ask: 'choose' })).some(Boolean));
  assert.equal(choose(g, 'beyond'), false, 'not yet'); assert.equal(choose(g, 'nonsense'), false); assert.ok(choose(g, 'grove')); assert.equal(g.aim().id, 'g_saw'); assert.equal(choices(s), null);
  s.goalsDone.g_saw = 1; choose(g, null); choose(g, 'people'); assert.equal(g.aim().id, 'g_yard'); s.goalsDone.g_silverwood = 1; choose(g, 'grove'); assert.equal(g.aim().id, 'g_carving', 'what was done elsewhere counts');
  finish(g, 'grove'); assert.deepEqual(choices(s).map((c) => c.id), ['people', 'beyond']); finish(g, 'people'); assert.equal(choices(s), null, 'one way left is no choice'); assert.equal(g.aim().id, 'g_sail'); finish(g, 'beyond'); assert.equal(currentChapter(s), null); assert.equal(g.currentGoal(), null); assert.ok(g.aim().of, 'then the wishes'); assert.equal(progress(s), null);
});
test('the end of a chapter opens the next, once', () => {
  const g = newGame(), s = g.state, told = []; g.on('goal', (e) => told.push([e.goal.id, e.ends?.id ?? null, e.opens?.id ?? null, e.ways]));
  finish(g, 'start'); delete s.goalsDone.g_plant; s.stats.planted = 1; g.checkGoals(); assert.deepEqual(told.at(-1), ['g_plant', 'start', 'smoke', false]); finish(g, 'smoke', 'roof'); delete s.goalsDone.g_cabin; delete s.goalsDone.g_furniture; s.buildings.push({ id: 900, type: 'cabin', x: 3, z: 3, rot: 0, day: 0, mat: 'pine' }); told.length = 0; g.checkGoals();
  assert.deepEqual(told.map((t) => t[0]), ['g_furniture', 'g_cabin']); assert.equal(told[0][1], null); assert.deepEqual(told[1], ['g_cabin', 'roof', null, true]); told.length = 0; g.checkGoals(); assert.equal(told.length, 0);
});
test('what one has chosen is kept, and a strange or old save is no trouble', () => {
  const g = finish(newGame(), 'start', 'smoke', 'roof'); choose(g, 'grove'); assert.equal(deserialize(serialize(g.state)).focus, 'grove');
  for (const bad of ['x', 3, {}, undefined, '__proto__', 'constructor']) { const o = JSON.parse(serialize(g.state)); o.focus = bad; const s = deserialize(JSON.stringify(o)); assert.equal(s.focus, null); assert.equal(openChapters(s).length, 2); }
  // From before the chapters, with steps taken here and there.
  const old = newGame(); for (const id of ['g_fell_pine', 'g_workbench', 'g_planks', 'g_plant', 'g_saw', 'g_silverwood', 'g_board']) old.state.goalsDone[id] = 1; assert.equal(old.aim().id, 'g_near');
});
