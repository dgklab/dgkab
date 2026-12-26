import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { GOALS } from '../src/data/goals.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { PATRONS } from '../src/data/commissions.js';
import { choices, choose, currentChapter, openChapters, progress } from '../src/systems/chapters.js';
import { WISH, WROTE_ALL } from '../src/data/chapters.js';
import { LEGEND } from '../src/data/legend.js';
import { letterHome } from '../src/systems/chapters.js';
import { aimAt, outlineFor } from '../src/systems/standing.js';
import { canPlace, leadsAcross } from '../src/systems/construction.js';
import { deserialize, serialize } from '../src/core/state.js';
import { canAsk, guideFor, GUIDED_GOALS } from '../src/systems/guide.js';

const finish = (g, ...ids) => { for (const c of CHAPTERS.filter((q) => ids.includes(q.id))) for (const id of Object.keys(c.steps)) g.state.goalsDone[id] = 1; return g; };

test('every goal is a step in exactly one chapter, in the same order', () => {
  assert.deepEqual(CHAPTERS.flatMap((c) => Object.keys(c.steps)), GOALS.map((g) => g.id));
  for (const c of CHAPTERS) { assert.ok(c.title && c.why); if (c.by) assert.ok(PATRONS[c.by] && c.says); if (c.free) assert.ok(c.ask.endsWith('?')); assert.ok(Object.keys(c.steps).length <= 7); }
  const trunk = CHAPTERS.filter((c) => !c.free).flatMap((c) => Object.keys(c.steps)); assert.deepEqual(trunk, GUIDED_GOALS, 'the light leads through the first three by itself');
});
test('one is told what the step is for, and how far one has come', () => {
  const g = newGame(), s = g.state; assert.equal(currentChapter(s).id, 'start'); assert.equal(g.currentGoal().id, 'g_cabin_ruin', 'the cabin comes first'); assert.equal(choices(s), null);
  s.goalsDone.g_cabin_ruin = 1; const p = progress(s); assert.deepEqual([p.n, p.of], [1, 6]); assert.equal(p.steps.find((q) => q.now).id, 'g_fell_pine'); finish(g, 'start'); assert.equal(currentChapter(s).id, 'light'); finish(g, 'light'); assert.equal(currentChapter(s).id, 'smoke');
});
test('with a cabin there are two ways, then three; each waits, and one can change', () => {
  const g = finish(newGame(), 'start', 'light', 'smoke', 'roof'), s = g.state; assert.deepEqual(choices(s).map((c) => c.id), ['people', 'grove']); assert.equal(g.aim().id, 'choose'); assert.ok(!canAsk('choose')); assert.ok(!Object.values(guideFor(g, { ask: 'choose' })).some(Boolean));
  assert.equal(choose(g, 'beyond'), false, 'not yet'); assert.equal(choose(g, 'nonsense'), false); assert.ok(choose(g, 'grove')); assert.equal(g.aim().id, 'g_saw'); assert.equal(choices(s), null);
  s.goalsDone.g_saw = 1; choose(g, null); choose(g, 'people'); assert.equal(g.aim().id, 'g_yard'); s.goalsDone.g_silverwood = 1; choose(g, 'grove'); assert.equal(g.aim().id, 'g_carving', 'what was done elsewhere counts');
  finish(g, 'grove'); assert.deepEqual(choices(s).map((c) => c.id), ['people', 'beyond']); finish(g, 'people'); assert.equal(choices(s), null, 'one way left is no choice'); assert.equal(g.aim().id, 'g_sail'); finish(g, 'beyond'); assert.equal(currentChapter(s), null); assert.equal(g.currentGoal(), null); assert.ok(g.aim().of, 'then the wishes'); assert.equal(progress(s), null);
});
test('the end of a chapter opens the next, once', () => {
  const g = newGame(), s = g.state, told = []; g.on('goal', (e) => told.push([e.goal.id, e.ends?.id ?? null, e.opens?.id ?? null, e.ways]));
  finish(g, 'start', 'light'); delete s.goalsDone.g_plant; s.stats.planted = 1; g.checkGoals(); assert.deepEqual(told.at(-1), ['g_plant', 'light', 'smoke', false]); finish(g, 'smoke', 'roof'); delete s.goalsDone.g_cabin; delete s.goalsDone.g_furniture; s.buildings.push({ id: 900, type: 'cabin', x: 3, z: 3, rot: 0, day: 0, mat: 'pine' }); told.length = 0; g.checkGoals();
  assert.deepEqual(told.map((t) => t[0]), ['g_furniture', 'g_cabin']); assert.equal(told[0][1], null); assert.deepEqual(told[1], ['g_cabin', 'roof', null, true]); told.length = 0; g.checkGoals(); assert.equal(told.length, 0);
});
test('what one has chosen is kept, and a strange or old save is no trouble', () => {
  const g = finish(newGame(), 'start', 'light', 'smoke', 'roof'); choose(g, 'grove'); assert.equal(deserialize(serialize(g.state)).focus, 'grove');
  for (const bad of ['x', 3, {}, undefined, '__proto__', 'constructor']) { const o = JSON.parse(serialize(g.state)); o.focus = bad; const s = deserialize(JSON.stringify(o)); assert.equal(s.focus, null); assert.equal(openChapters(s).length, 2); }
  // From before the chapters, with steps taken here and there.
  const old = newGame(); for (const id of ['g_fell_pine', 'g_workbench', 'g_planks', 'g_plant', 'g_saw', 'g_silverwood', 'g_board']) old.state.goalsDone[id] = 1; assert.equal(old.aim().id, 'g_cabin_ruin');
});
test('a title says what to do and fits on the small label', () => {
  for (const g of GOALS) assert.ok(g.title.length <= 32, `${g.title} (${g.title.length})`);
  assert.equal(new Set(GOALS.map((g) => g.title)).size, GOALS.length);
});
test('the letter wishes for something, and every chapter one finishes is a line in the answer', () => {
  assert.match(LEGEND[0].letter('').join(' '), /a place people come home to/); assert.match(WISH, /a place people come home to/);
  const g = newGame(), s = g.state; assert.deepEqual(letterHome(s), []); finish(g, 'start'); assert.deepEqual(letterHome(s), [CHAPTERS[0].before], 'nothing that has not been done'); s.mend = { roof: { w: 0 }, lamp: { w: 0 } }; assert.deepEqual(letterHome(s), [CHAPTERS[0].wrote]);
  // In the order they were finished, not the order they are listed in.
  finish(g, 'light', 'smoke', 'roof'); for (const id of Object.keys(CHAPTERS[5].steps)) s.goalsDone[id] = 5; for (const id of Object.keys(CHAPTERS[4].steps)) s.goalsDone[id] = 9;
  assert.deepEqual(letterHome(s).slice(4), [CHAPTERS[5].wrote, CHAPTERS[4].wrote]); finish(g, 'beyond'); assert.equal(letterHome(s).at(-1), WROTE_ALL); assert.equal(letterHome(s).length, CHAPTERS.length + 1);
  for (const c of CHAPTERS) assert.ok(c.wrote.length <= 66, c.wrote);
});
test('what one is working towards can be seen in the valley, and is only a suggestion', () => {
  for (const seed of [1, 7, 12, 777, 12345]) {
    const g = newGame(seed), s = g.state; assert.equal(outlineFor(g), null); assert.deepEqual(aimAt(g), { x: g.terrain.pois.old_cabin.x, z: g.terrain.pois.old_cabin.z }); finish(g, 'start', 'light');
    const q = outlineFor(g); assert.equal(q.type, 'bridge', `seed ${seed}`); assert.ok(canPlace(g, 'bridge', q.x, q.z, q.rot).ok && leadsAcross(g, q.x, q.z, q.rot)); assert.equal(outlineFor(g), q, 'it stays where it is');
    assert.deepEqual(aimAt(g), { x: s.across.at[0], z: s.across.at[1] }); assert.ok(Math.hypot(q.x - s.across.end[0], q.z - s.across.end[1]) < 8, 'by the smoke');
    s.buildings.push({ id: 901, type: 'bridge', x: q.x, z: q.z, rot: q.rot }); g.indexBuilding(s.buildings.at(-1)); assert.equal(outlineFor(g), null, 'the real one stands there');
    finish(g, 'smoke'); assert.ok(aimAt(g)); assert.equal(outlineFor(g), null, 'first a workshop'); s.buildings.push({ id: 902, type: 'carpentry', x: 2, z: 2, rot: 0 });
    const c = outlineFor(g); assert.equal(c.type, 'cabin'); assert.ok(canPlace(g, 'cabin', c.x, c.z, c.rot).ok);
    finish(g, 'roof', 'people', 'grove'); assert.equal(outlineFor(g).type, 'dock'); assert.ok(aimAt(g, 'beyond') && aimAt(g, 'grove')); s.place = 'alpine'; assert.equal(outlineFor(g), null); assert.equal(aimAt(g, 'grove'), null);
  }
});
