import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, fellOne } from './helpers.js';
import { ageOf, crowding, healthOf, ifLeft, isFigured, isSpecial, keepTree, knows, logsOf, lookClosely, rankOf, signOf, tapMeans, canMark, whatNextFor } from '../src/systems/reading.js';
import { cardFor, usesOf, oneNewThing } from '../src/systems/materials.js';
import { PAGES, FAMILIES } from '../src/data/materials.js';
import { BARKS } from '../src/data/barks.js';
import { SLICE_SPECIES, SPECIES_BY_ID } from '../src/data/species.js';
import { ITEM_BY_ID } from '../src/data/items.js';
import { fell, updateForest } from '../src/systems/forest.js';
import { nextTrees } from '../src/systems/clearing.js';
import { serialize, deserialize } from '../src/core/state.js';
import { helpWithMarks, markStand, marked, nextMarked, toggleMark, unmarkAll, MOST } from '../src/systems/marking.js';
import { enqueue } from '../src/systems/crafting.js';

const ripe = (g, sp = 'pine') => g.state.trees.filter((t) => t.sp === sp && t.stage === 3 && !t.stump);

test('what a close look says of the grain is what the axe finds', () => {
  const g = newGame(7), s = g.state; let sure = 0, plain = 0; s.seen.pine_log = s.seen.pine_figured = true; s.stats.felled.birch = 9;
  for (const t of ripe(g).slice(0, 60)) {
    const sign = lookClosely(g, t).sign, xp = s.mastery.forestry, y = fell(g, t, { hits: 4, clean: 0 }); s.mastery.forestry = xp; // the same hands all through
    assert.equal(!!y.pine_figured, sign === 'sure', sign); if (sign === 'sure') sure++; else plain++;
  }
  assert.ok(sure >= 1 && plain > sure * 4, 'rare, and there');
});
test('a tree left to grow gives more, and may turn into something else', () => {
  const g = newGame(3), s = g.state; s.stats.felled.birch = 9; const sp = SPECIES_BY_ID.pine, t = ripe(g)[0]; t.age = 1; const young = logsOf(t); assert.equal(ageOf(t).id, 'grown');
  t.age = sp.growSec * 3; assert.equal(ageOf(t).id, 'prime'); assert.equal(logsOf(t)[0], young[0] + 1);
  let n = 0; for (const q of s.trees.filter((o) => o.stage === 3)) { q.age = 0; const now = isFigured(s, q, 1), sign = signOf(s, q); q.age = SPECIES_BY_ID[q.sp].growSec * 8; if (!now && isFigured(s, q, 1)) { n++; assert.equal(sign, 'later'); } if (now) assert.ok(isFigured(s, q, 1), 'age never takes the grain away'); }
  assert.ok(n > 0, 'some trees are worth waiting for');
  t.age = sp.growSec; const w = whatNextFor(g, t); assert.equal(w.id, 'prime'); assert.match(ifLeft(g, t), /^One log more (very soon|later today|in about .+)\.$/);
  const before = ageOf(t).id; g.room = null; t.kept = true; let said = null; g.on('ripened', (e) => { said = e.age.id; }); for (let i = 0; i < w.sec + 30; i += 2) { t.stage = 3; updateForest(g, 2); } assert.notEqual(ageOf(t).id, before, 'it came when it was said to'); assert.equal(said, 'prime');
});
test('room to grow: felling a crowded tree is a kindness to the others', () => {
  const g = newGame(5), t = ripe(g).sort((a, b) => crowding(g, b) - crowding(g, a))[0], n = crowding(g, t); assert.ok(n >= 3); assert.equal(healthOf(0).id, 'thriving'); assert.equal(healthOf(9).id, 'crowded');
  const beside = g.state.trees.find((q) => q !== t && !q.stump && q.stage >= 2 && Math.abs(q.x - t.x) <= 2 && Math.abs(q.z - t.z) <= 2), was = crowding(g, beside); t.age = 0; fell(g, t); assert.equal(crowding(g, beside), was - 1);
});
test('a kind of tree is known by working with it, and only then a tap is enough', () => {
  const g = newGame(9), s = g.state, told = []; g.on('knows', (e) => told.push(e.sp)); const t = ripe(g)[0];
  assert.equal(tapMeans(g, t), 'card'); assert.equal(rankOf(s), 0);
  for (let i = 0; i < 4; i++) fellOne(g, 'pine'); assert.ok(!knows(s, 'pine')); lookClosely(g, ripe(g)[0]); assert.ok(knows(s, 'pine')); assert.deepEqual(told, ['pine']); assert.equal(rankOf(s), 1);
  const q = ripe(g).find((o) => !o.near && !isSpecial(g, o)); assert.equal(tapMeans(g, q), 'fell'); assert.equal(tapMeans(g, q, 'look'), 'card', 'whoever likes it slow keeps it slow');
  q.golden = true; assert.equal(tapMeans(g, q), 'card', 'a rare one is shown first'); delete q.golden; keepTree(g, q); assert.equal(tapMeans(g, q), 'card'); assert.ok(!nextTrees(g, 'wide').includes(q), 'and nobody else fells one with a ribbon');
  assert.equal(tapMeans(g, ripe(g, 'birch')[0]), 'card'); assert.equal(tapMeans(g, ripe(g).find((o) => !isSpecial(g, o)), 'mark'), 'fell', 'marking is not known yet');
  const old = JSON.parse(serialize(s)); delete old.looked; delete old.got; delete old.journal['knows:pine']; old.stats.felled.birch = 12; const back = deserialize(JSON.stringify(old)); assert.ok(knows(back, 'birch')); assert.ok(back.journal['knows:birch'] !== undefined, 'known already: no news'); assert.ok(back.got.birch_log >= 12);
});
test('one new thing at a time, and nothing that is needed stays away', () => {
  for (let seed = 1; seed < 9; seed++) { const g = newGame(seed); for (const t of g.state.trees) { delete t.golden; if (t.stage === 4) t.stage = 3; } for (let i = 0; i < 5; i++) { const y = fellOne(g, 'pine'); assert.ok(!y.pine_figured, 'nothing rare before the common'); } }
  for (const seed of [1, 7, 42]) {
    const g = newGame(seed), s = g.state, seen = []; g.on('item', (e) => { if (e.first) seen.push(e.id); });
    for (let i = 0; i < 6; i++) { const was = seen.length; fellOne(g, 'pine'); assert.ok(seen.length - was <= 1 + (seen.includes('pine_figured') ? 1 : 0), `tree ${i}: ${seen}`); }
    for (const id of ['pine_log', 'pine_seed', 'bark', 'branch', 'resin']) assert.ok(s.seen[id], id);
    const n = seen.length; fellOne(g, 'birch'); assert.ok(seen.slice(n).includes('birch_log'));
  }
  const y = { oak_log: 3, bark: 2, branch: 1 }; oneNewThing({ seen: { hatchet: true, pine_log: true } }, SPECIES_BY_ID.oak, y, () => 1); assert.deepEqual(Object.keys(y), ['oak_log']);
});
test('the card and the journal say what is true, of everything the valley gives', () => {
  const g = newGame(2), s = g.state; for (const sp of SLICE_SPECIES) assert.ok(BARKS[sp.id], sp.id);
  for (const p of PAGES) for (const id of p.items) { assert.ok(ITEM_BY_ID[id], id); assert.ok(usesOf(s, id).length || ITEM_BY_ID[id].kind === 'seed' || p.id === 'rare', `${id} is of some use`); }
  for (const f of Object.values(FAMILIES)) assert.ok(f.name && f.from && f.matters);
  s.seen.pine_log = true; const c = cardFor(g, 'pine_log'); assert.equal(c.k, 'Something new'); assert.ok(c.uses.includes('Workbench'));
  s.seen.birch_log = true; assert.equal(cardFor(g, 'birch_log').k, 'A new timber'); s.seen.pine_seed = true; assert.ok(cardFor(g, 'pine_seed')); s.seen.birch_seed = true; assert.equal(cardFor(g, 'birch_seed'), null, 'seeds are told of once'); assert.equal(cardFor(g, 'cord'), null);
  fellOne(g, 'pine'); const had = s.got.pine_log; enqueue; assert.ok(had >= 2); s.inventory.pine_log = 0; assert.equal(s.got.pine_log, had, 'what is used is still counted');
});
test('marks: by kind and by age, rare ones never by the way, and they keep', () => {
  const g = newGame(11), s = g.state, p = s.player; for (const k of ['pine', 'birch', 'oak']) s.stats.felled[k] = 9; assert.ok(!canMark(s)); s.stats.felled.cedar = 9; assert.ok(canMark(s));
  const gold = ripe(g)[0]; gold.golden = true; const kept = ripe(g)[1]; kept.kept = true;
  const n = markStand(g, p.x, p.z, { sp: 'pine', age: 0 }, 60, 99); assert.ok(n > 3 && n <= MOST); assert.ok(marked(g).every((t) => t.sp === 'pine' && !t.golden && !t.kept)); assert.equal(toggleMark(g, kept), null);
  assert.equal(marked({ ...g, state: deserialize(serialize(s)) }).length, n, 'they are still there tomorrow');
  const t = nextMarked(g); assert.ok(t?.mark); fell(g, t); assert.equal(marked(g).length, n - 1); unmarkAll(g); assert.equal(marked(g).length, 0);
  for (const q of ripe(g)) q.age = 0; assert.equal(markStand(g, p.x, p.z, { sp: 'pine', age: 1 }, 60), 0, 'none is old enough'); assert.ok(toggleMark(g, gold), 'a rare one on purpose');
});
test('somebody sees to two of them before breakfast, once a day, and you get the logs', () => {
  const g = newGame(12), s = g.state; s.folk.who.solve = { day: 0, b: 1, n: 1, g: 0, spots: {} }; s.time.day = 3; s.time.t = 0.3;
  markStand(g, s.player.x, s.player.z, { sp: 'pine', age: 0 }, 60, 5); assert.equal(helpWithMarks(g), false, 'not the day they were marked');
  s.time.day = 4; const logs = s.inventory.pine_log || 0; assert.ok(helpWithMarks(g)); assert.equal(marked(g).length, 3); assert.ok(s.inventory.pine_log >= logs + 4); assert.equal(helpWithMarks(g), false);
});
