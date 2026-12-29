// News on the first evening: one thing at a time, and nothing lost.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { News, GAP, LATELY, firstEvening, toolsReady, quietStart } from '../src/systems/news.js';
import { serialize, deserialize } from '../src/core/state.js';

const item = (kind, t, extra) => ({ kind, k: kind, t, s: '', ...extra });

test('the first evening: loud one by one, soft if there is room, quiet only in the list', () => {
  const s = newGame().state, n = new News(s); assert.ok(firstEvening(s));
  n.offer(item('species', 'Pine'), 0); n.offer(item('goal', 'Fell a pine', { fold: { group: 'goal', k: 'Done' } }), 0.4); n.offer(item('recipe', 'Varnish', { go: ['craft', 'workbench'] }), 0.5); n.offer(item('build', 'Free building'), 0.6);
  assert.equal(n.take(1).t, 'Fell a pine', 'the goal, not the species');
  n.offer(item('goal', 'Build a workbench', { fold: { group: 'goal', k: 'Done' } }), 3); n.offer(item('goal', 'Saw', { fold: { group: 'goal', k: 'Done' } }), 4);
  assert.equal(n.take(5), null); n.offer(item('answer', 'Too hard for your hatchet'), 5.1); assert.equal(n.take(5.2).t, 'Too hard for your hatchet', 'a reply never waits');
  n.offer(item('poi', 'Abandoned Cabin'), 7.5); assert.equal(n.take(8).t, 'Abandoned Cabin', 'a landmark hardly does');
  assert.equal(n.take(8 + GAP - 1), null); assert.equal(n.take(8 + GAP).t, 'Free building'); assert.equal(n.take(9 + 2 * GAP).t, 'Build a workbench · Saw');
  assert.equal(n.take(500), null); assert.equal(n.queue.length, 0);
  assert.deepEqual(s.lately.map((x) => x.t), ['Abandoned Cabin', 'Free building', 'Varnish', 'Pine']);
});

test('once the cabin stands, recipes are told too, a little apart', () => {
  const s = newGame().state, n = new News(s); s.goalsDone.g_cabin = 1;
  n.offer(item('recipe', 'A', { fold: { group: 'u', k: 'New' } }), 0); assert.equal(n.offer(item('plans', 'B', { fold: { group: 'u', k: 'New' } }), 0), false); n.offer(item('species', 'Oak'), 0);
  assert.equal(n.take(2).t, 'A · B'); assert.equal(n.take(5), null); assert.equal(n.take(60).t, 'Oak', 'nothing is dropped any more');
});

test('the list is kept in the save, short and tidy', () => {
  const s = newGame().state, n = new News(s); for (let i = 0; i < 40; i++) n.offer(item('species', `S${i}`), i); assert.equal(s.lately.length, LATELY);
  s.lately[1] = { k: 5, t: null }; const b = deserialize(serialize(s)); assert.equal(b.lately.length, LATELY - 1); assert.equal(b.lately[0].t, 'S39');
  const old = JSON.parse(serialize(newGame().state)); delete (old.state ?? old).lately; assert.deepEqual(deserialize(JSON.stringify(old)).lately, []);
});

test('tools come to the dock as there is a use for them, and none is held back for long', () => {
  const s = newGame().state, on = () => Object.keys(toolsReady(s)).filter((k) => toolsReady(s)[k]);
  assert.deepEqual(on(), []); s.seen.pine_log = s.seen.pine_seed = true; assert.deepEqual(on(), ['bag', 'build']);
  s.buildings.push({ type: 'workbench' }); assert.deepEqual(on(), ['bag', 'build', 'craft']);
  s.stats.craftedTotal = 1; assert.ok(on().includes('plant')); s.stats.planted = 1; s.poi.old_cabin = { day: 0 }; assert.equal(on().length, 4, 'Photo waits in the menu until the roof is up'); s.goalsDone.g_roof = 1; assert.equal(on().length, 5);
  const idle = newGame().state; idle.playTime = 8 * 60 + 1; assert.equal(Object.values(toolsReady(idle)).filter(Boolean).length, 5);
});

test('only the next thing is marked until the roof is up, eight minutes or a cabin', () => {
  const s = newGame().state; assert.ok(quietStart(s)); s.playTime = 8 * 60 + 1; assert.ok(!quietStart(s)); s.playTime = 60;
  s.goalsDone.g_roof = 1; assert.ok(!quietStart(s)); delete s.goalsDone.g_roof; s.buildings.push({ type: 'cabin' }); assert.ok(!quietStart(s), 'nor in a valley from before that has a cabin');
});
