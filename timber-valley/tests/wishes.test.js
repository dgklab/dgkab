// Wishes: what one might like to do when the suggested goals are done.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, run } from './helpers.js';
import { Game } from '../src/core/game.js';
import { serialize, deserialize } from '../src/core/state.js';
import { GOALS } from '../src/data/goals.js';
import { WISHES, wishKey, wishDone } from '../src/data/wishes.js';
import { WILDLIFE } from '../src/data/world.js';
import { travelTo } from '../src/systems/travel.js';

const past = (g) => { for (const x of GOALS) g.state.goalsDone[x.id] = 1; return g; };

test('they wait until the goals are done, then come one at a time', () => {
  const g = newGame(); assert.equal(g.currentWish(), null);
  past(g); assert.equal(g.currentWish(), WISHES[0]);
  const seen = new Set(); for (let i = 0; i < WISHES.length; i++) seen.add(g.anotherWish().id);
  assert.equal(seen.size, WISHES.length, 'every idea comes round'); assert.equal(g.currentWish(), WISHES[0]);
  g.anotherWish(); const s = deserialize(serialize(g.state)); assert.equal(new Game(s).currentWish(), WISHES[1], 'the chosen one is kept');
});

test('one that comes true is celebrated once; earlier ones are ticked off quietly', () => {
  const g = newGame(), said = []; g.on('goal', (e) => said.push([e.goal.id, e.next?.id]));
  g.state.stats.planted = 100; g.state.commissions.by = { isa: 3, maren: 3, solve: 3 };
  run(g, 2, 0.5); assert.ok(g.state.goalsDone['wish:planter'] && g.state.goalsDone['wish:friends']); assert.ok(!said.some(([id]) => id === 'planter'));
  past(g); said.length = 0; g.state.commissions.by.isa = 6; run(g, 3, 0.5);
  assert.deepEqual(said, [['old_friend', g.currentWish().id]]);
  // A save from before there were wishes says nothing about the old days.
  const old = newGame(); past(old); old.state.stats.planted = 300; delete old.state.wish;
  const back = new Game(deserialize(serialize(old.state))), heard = []; back.on('goal', (e) => heard.push(e)); run(back, 3, 0.5); assert.equal(heard.length, 0);
});

test('every wish starts undone, can be granted, and never asks for more than there is', () => {
  const g = newGame(); for (const w of WISHES) { const [n, of] = w.of(g.state); assert.ok(n === 0 && of > 0, w.id); assert.ok(!wishDone(g.state, w)); assert.ok(w.hint.length < 130 && !g.state.goalsDone[wishKey(w)]); }
  assert.ok(WILDLIFE.length >= WISHES.find((w) => w.id === 'wildlife').of(g.state)[1]);
  for (const seed of [1, 7, 77, 2024, 12345]) {
    const h = newGame(seed), here = h.state.sites.length; travelTo(h.state, 'alpine'); new Game(h.state);
    assert.ok(here + h.state.sites.length >= 4, `seed ${seed}: ${here} + ${h.state.sites.length} worn places`);
  }
});
