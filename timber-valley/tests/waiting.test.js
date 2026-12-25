import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { ANCIENT_AT, comeOfAge, leaveToTobben, waysFor } from '../src/systems/waiting.js';
import { rawFor, sourceOf, treesGiving, fromTrees, MOST } from '../src/systems/sources.js';
import { helpWithMarks, marked } from '../src/systems/marking.js';
import { nearestFellable } from '../src/systems/guide.js';
import { tapMeans } from '../src/systems/reading.js';
import { ITEMS } from '../src/data/items.js';
import { SPECIES_BY_ID } from '../src/data/species.js';

const over = (g) => { g.state.across = { ...(g.state.across ?? { at: [5, 5], stand: [5, 6], end: [6, 6], day: 0, n: 0, logs: 0 }), met: 1, over: 1 }; return g; };
const pine = (g) => { const t = g.state.trees.find((q) => q.sp === 'pine' && q.stage === 3 && !q.stump && !q.golden); t.age = SPECIES_BY_ID.pine.growSec * 1.2; return t; };

test('a tree can be left to Tobben, but only once Tobben has come over', () => {
  const g = newGame(7), t = pine(g); if (g.state.across) g.state.across.over = 0; assert.equal(leaveToTobben(g, t, 'ancient'), false); assert.equal(t.wait, undefined);
  over(g); assert.deepEqual(waysFor(g, t).map((w) => w.id), ['prime', 'old', 'ancient']); assert.ok(waysFor(g, t).every((w) => w.when));
  t.kept = true; assert.equal(leaveToTobben(g, t, 'ancient'), true); assert.equal(t.wait, 'ancient'); assert.equal(t.kept, undefined); assert.equal(marked(g).length, 0);
  assert.equal(tapMeans(g, t, 'quick'), 'card', 'a tap never fells it by mistake');
  assert.notEqual(nearestFellable(g, 'pine', 99), t, 'and the guide does not point at it');
  assert.equal(leaveToTobben(g, t, null), true); assert.equal(t.wait, undefined);
});
test('waited for, it does become ancient, and then it is marked', () => {
  const g = over(newGame(7)), t = pine(g); let told = null; g.on('cameOfAge', (e) => { told = e; }); leaveToTobben(g, t, 'ancient');
  t.age = SPECIES_BY_ID.pine.growSec * 9; assert.equal(comeOfAge(g, t), false);
  t.age = SPECIES_BY_ID.pine.growSec * ANCIENT_AT + 1; g.across.on = false; for (let i = 0; i < 40 && !told; i++) g.update(0.1);
  assert.equal(t.stage, 4); assert.equal(told?.tree, t); assert.ok(t.mark); assert.equal(t.wait, undefined);
});
test('Tobben brings home what an ancient tree holds, whoever is out to help', () => {
  const g = over(newGame(7)), s = g.state, t = pine(g); t.stage = 4; t.mark = 1; s.folk.who = { isa: { d: 0 } }; s.time.t = 0.3; s.time.day = 3;
  assert.equal(helpWithMarks(g), false, 'the others leave it to Tobben');
  const n = g.across.cut(t, null), logs = s.inventory.pine_log || 0; assert.equal(n, (SPECIES_BY_ID.pine.logs[1] + 1) * 2); g.across.deliver();
  assert.equal((s.inventory.pine_log || 0) - logs, n); assert.equal(s.inventory.pine_figured, 1);
});
test('from anything needed, back to the trees that give it', () => {
  const g = newGame(7), s = g.state; s.inventory = {};
  assert.deepEqual(sourceOf(s, 'birch_veneer', 3).sp, ['birch']); assert.deepEqual(rawFor(s, 'birch_veneer', 4), { birch_log: 2 });
  assert.ok(sourceOf(s, 'furniture_set', 1).sp.includes('birch')); assert.equal(fromTrees('birch_veneer'), true); assert.equal(fromTrees('stone'), false);
  for (const it of ITEMS) assert.equal(typeof fromTrees(it.id), 'boolean', it.id);
  s.inventory.birch_log = 2; assert.deepEqual(sourceOf(s, 'birch_veneer', 3).sp, [], 'enough already'); assert.deepEqual(sourceOf(s, 'birch_veneer').sp, ['birch'], 'one may still wonder');
  const { near, first } = treesGiving(g, sourceOf(s, 'pine_log', 5)); assert.ok(near.length && near.length <= MOST && near.every((t) => t.sp === 'pine')); assert.equal(first, near[0]);
});
