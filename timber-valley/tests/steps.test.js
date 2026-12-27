// The big goals as cards, and how far one is (systems/steps.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, noYard } from './helpers.js';
import { cardDue, readShown, stepNow } from '../src/systems/steps.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { GOALS } from '../src/data/goals.js';
import { MENDS, NIGHT_IN } from '../src/data/ember.js';
import { LEGEND } from '../src/data/legend.js';
import { mend, lightSeen, readMend } from '../src/systems/ember.js';
import { guideFor } from '../src/systems/guide.js';
import { ITEMS, countName, aName } from '../src/data/items.js';
import { BUILDINGS, BUILDING_BY_ID, buildingCost } from '../src/data/buildings.js';
import { RECIPES } from '../src/data/recipes.js';
import { RUINS } from '../src/data/oldyard.js';
import { cardOf, costOn, inWords, spared } from '../src/systems/oldyard.js';
import { aboutCabin, costOfGoal } from '../src/systems/guide.js';
import { fell } from '../src/systems/forest.js';
import { deserialize, serialize } from '../src/core/state.js';

const finish = (s, ...ids) => { for (const c of CHAPTERS.filter((q) => ids.includes(q.id))) for (const id of Object.keys(c.steps)) s.goalsDone[id] = 1; };
const words = (t) => t.split(/\s+/).length;

test('a new world begins with the cabin, and each big goal comes as a card once', () => {
  const g = newGame(), s = g.state; const c = cardDue(s); assert.deepEqual([c.id, c.first], ['start', true]); assert.equal(guideFor(g).tree, g.terrain.pois.old_cabin);
  s.shown.start = 1; assert.equal(cardDue(s), null); finish(s, 'start'); assert.deepEqual([cardDue(s).id, cardDue(s).first], ['light', false]); s.shown.light = 1; finish(s, 'light');
  assert.match(cardDue(s).line, /smoke/); s.mend = { lit: 0 }; assert.match(cardDue(s).line, /your light/); s.place = 'alpine'; assert.equal(cardDue(s), null);
  assert.deepEqual(deserialize(serialize(s)).shown, { start: 1, light: 1 });
});
test('the letter, the card and the first line are fewer words than the letter alone was', () => {
  const c = CHAPTERS[0], n = words(LEGEND[0].letter('Alma').join(' ')) + words(c.title) + words(c.card); assert.ok(n < 88, `${n}`);
  for (const q of CHAPTERS.filter((x) => x.card)) { assert.ok(q.title.length <= 26, q.title); assert.ok(words(q.card) <= 18, q.card); assert.ok(q.pic); }
  for (const q of Object.values(NIGHT_IN)) assert.ok(words(q.line) <= 12);
});
test('a world from before keeps its goals, and no card is shown for what one is in the middle of', () => {
  const old = (f) => { const g = newGame(), o = JSON.parse(serialize(g.state)); o.lay = 2; delete o.old; f(o); delete o.shown; return deserialize(JSON.stringify(o)); };
  const a = old((o) => { for (const id of ['g_fell_pine', 'g_workbench', 'g_planks', 'g_near', 'g_plant', 'g_cabin_ruin']) o.goalsDone[id] = 1; o.poi.old_cabin = { day: 0 }; });
  assert.equal(cardDue(a), null); assert.ok(!a.goalsDone.g_light, 'the lamp is still to come'); finish(a, 'start'); assert.equal(cardDue(a).id, 'light');
  const b = old((o) => { for (const id of ['g_fell_pine', 'g_workbench', 'g_planks', 'g_near', 'g_plant', 'g_cabin_ruin', 'g_roof', 'g_axe']) o.goalsDone[id] = 1; });
  assert.ok(b.goalsDone.g_light, 'past it already'); assert.equal(cardDue(b), null); assert.deepEqual(Object.keys(b.shown).sort(), ['dusk', 'light', 'night', 'smoke', 'start']);
  for (const bad of [[], 3, 'x', { start: 0, nonsense: 1, constructor: 1 }]) assert.ok(!('nonsense' in readShown(bad, a)));
});
test('it says how much there is of what is missing, and that one is ready', () => {
  const g = noYard(newGame()), s = g.state; assert.deepEqual(stepNow(g), { say: 'Go and see it', part: 0 });
  g.visitPoi('old_cabin'); s.stats.felled.pine = 1; s.inventory.pine_log = 3; g.checkGoals(); assert.equal(g.currentGoal().id, 'g_workbench'); assert.equal(stepNow(g).say, '3/4 Pine Logs');
  s.inventory.pine_log = 4; assert.equal(stepNow(g).say, 'Build a Workbench'); s.buildings.push({ id: 900, type: 'workbench', x: 3, z: 3, rot: 0, day: 0, mat: 'pine' }); s.stats.crafted.wb_pine_plank = 1; g.checkGoals();
  s.inventory.pine_log = 0; s.inventory.pine_plank = 2; const q = stepNow(g); assert.equal(q.id, 'pine_plank'); assert.equal(q.say, '2/4 Pine Planks'); assert.ok(q.part > 0.8 && q.part < 1);
  s.inventory.pine_plank = 4; assert.equal(stepNow(g).say, 'Ready: tap the cabin', 'the cord lay in the cabin');
  for (const x of GOALS) s.goalsDone[x.id] = 1; assert.equal(stepNow(g), null);
});
test('the first light: resin is never far away, and the lamp is seen across the stream', () => {
  for (const seed of [1, 7, 12, 777]) {
    const g = newGame(seed), s = g.state; g.visitPoi('old_cabin'); finish(s, 'start'); for (const [id, n] of Object.entries(MENDS[0].ways[0].cost)) s.inventory[id] = n; assert.ok(mend(g, 0)); delete s.inventory.resin; s.inventory.branch = 1;
    assert.equal(stepNow(g).say, '0/1 Resin'); const t = guideFor(g).tree; assert.equal(t.sp, 'pine'); fell(g, t); assert.ok(s.inventory.resin >= 1, `seed ${seed}: the first pine`);
    assert.equal(guideFor(g).tree, g.terrain.pois.old_cabin); assert.ok(mend(g, 0)); g.checkGoals(); assert.ok(s.goalsDone.g_light); s.time.t = 0.85; assert.equal(lightSeen(g).by, 'far');
  }
  // One that was mended before there was a lamp has a window, and wants none.
  assert.deepEqual(Object.keys(readMend({ x: 1, z: 2, roof: { w: 0 }, door: { w: 0 }, lit: 3 })), ['x', 'z', 'roof', 'door', 'lit']);
});

test('what is wanted is called by its whole name, wood and all, one or many', () => {
  const want = { birch_plank: ['Birch Plank', 'Birch Planks'], oak_beam: ['Oak Beam', 'Oak Beams'], cedar_shingle: ['Cedar Shingle', 'Cedar Shingles'], cord: ['Bark Cord', 'Bark Cord'], branch: ['Branch', 'Branches'], resin: ['Resin', 'Resin'], window_frame: ['Window Frame', 'Window Frames'] };
  for (const [id, [one, many]] of Object.entries(want)) assert.deepEqual([countName(id, 1), countName(id, 3)], [one, many]);
  for (const it of ITEMS) if (it.species) assert.equal(countName(it.id, 2).split(' ')[0], it.name.split(' ')[0]);
  const used = new Set([...RECIPES.flatMap((r) => Object.keys(r.in)), ...BUILDINGS.flatMap((b) => Object.keys(buildingCost(b, b.slot?.options[0])))]); assert.ok(used.size > 20);
  for (const id of used) assert.doesNotMatch(countName(id, 2), /sss|ss$|[^aeious]ys$/, id); assert.equal(aName('Oak Beam'), 'an Oak Beam');
});
test('no goal is only “ready”: what is ready to be made or built is named', () => {
  const g = newGame(), s = g.state; for (const k of [...BUILDINGS, ...RECIPES]) s.known[k.id] = true; for (const [i, type] of ['workbench', 'sawmill', 'carpentry'].entries()) s.buildings.push({ id: 900 + i, type, x: 3 + 3 * i, z: 3, rot: 0, day: 0, mat: 'pine' });
  let n = 0; for (const q of GOALS) { const c = costOfGoal(g, q.id); if (!c) continue; n++; assert.match(c.ready, /^(Build|Make) an? [A-Z]|^Ready: tap the cabin$/, q.id); } assert.ok(n > 8, `${n}`);
});
test('the old stones say what will stand there, and what they save is counted, not written', () => {
  const g = newGame(), s = g.state;
  for (const r of RUINS) {
    s.old.at[r.id] = 2; const def = BUILDING_BY_ID[r.type], sp = def.slot?.options[0] ?? null, full = buildingCost(def, sp), at = g.terrain.yard[r.id], here = costOn(g, def, sp, at.x, at.z, 0), c = cardOf(g, r.id, full);
    assert.ok(c.act.includes(def.name)); const by = spared(full); for (const [id, k] of Object.entries(full)) assert.equal(k - here[id], by[id] ?? 0, `${r.id} ${id}`); assert.ok(c.line.includes(inWords(by)), c.line);
    assert.ok(cardOf(g, r.id).line.includes(def.name), 'and before one knows how to build it');
  }
  assert.equal(inWords({ oak_beam: 2, cedar_shingle: 4, door: 1 }), '2 Oak Beams, 4 Cedar Shingles and 1 Oak Door');
});
test('the cabin asks for something by itself only when the goal is about it', () => {
  assert.deepEqual(GOALS.filter((q) => aboutCabin(q.id)).map((q) => q.id), ['g_cabin_ruin', 'g_roof', 'g_light', 'g_supper']); assert.equal(aboutCabin('no such goal'), false);
});
