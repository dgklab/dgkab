// Cooking: at a fire or a stove, for the taste of it and for company.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { DISHES, FAVOURITE } from '../src/data/dishes.js';
import { ITEM_BY_ID } from '../src/data/items.js';
import { RECIPE_BY_ID } from '../src/data/recipes.js';
import { PATRONS } from '../src/data/commissions.js';
import { stationCount, enqueue, updateCrafting } from '../src/systems/crafting.js';
import { checkUnlocks, addItem } from '../src/systems/progress.js';
import { dishesIn, canOffer, offer, eat } from '../src/systems/table.js';
import { canStandOut } from '../src/systems/shelf.js';
import { serialize, deserialize } from '../src/core/state.js';

const lit = () => { const g = newGame(3); g.state.buildings.push({ id: 900, type: 'campfire', x: 1, z: 1, rot: 0, day: 0 }); return g; };

test('every patron has one favourite, and every dish one fan', () => {
  assert.deepEqual(DISHES.map((d) => d.fan).filter(Boolean).sort(), Object.keys(PATRONS).sort());
  for (const d of DISHES) {
    if (d.fan) assert.ok(FAVOURITE[d.fan], d.id); assert.ok(ITEM_BY_ID[d.id].tags.includes('food')); assert.ok(canStandOut(d.id));
    assert.equal(RECIPE_BY_ID[d.id].station, 'cooking');
    for (const i of Object.keys(d.in)) assert.ok(ITEM_BY_ID[i], i);
  }
});

test('a recipe comes with both a fire and something to put in the pot', () => {
  const g = newGame(3);
  addItem(g, 'pine_seed', 9, 'x'); checkUnlocks(g);
  assert.ok(!g.state.known.pine_nuts, 'no fire yet');
  assert.equal(stationCount(g.state, 'cooking'), 0);
  g.state.modules.push({ id: 5, m: 'f_stove', x: 1, z: 1, lv: 0, mat: 'pine' }); checkUnlocks(g);
  assert.ok(g.state.known.pine_nuts); assert.ok(!g.state.known.cherry_jam);
  assert.equal(stationCount(g.state, 'cooking'), 1);
  const xp = g.state.mastery?.carpentry;
  assert.ok(enqueue(g, 'pine_nuts', 2).ok);
  for (let i = 0; i < 400; i++) updateCrafting(g, 0.1);
  assert.equal(g.state.inventory.pine_nuts, 2);
  assert.deepEqual(g.state.mastery?.carpentry, xp, 'soup is not carpentry');
});

test('one thing a day, a favourite is remembered, and the save keeps it', () => {
  const g = lit(), v = { patron: 'maren', state: 'sit' };
  assert.ok(!canOffer(g, v), 'an empty bag');
  addItem(g, 'blueberry_pie', 2, 'x'); addItem(g, 'juniper_tea', 1, 'x');
  assert.equal(dishesIn(g.state).length, 2);
  assert.equal(offer(g, v, 'cherry_jam'), null, 'not in the bag');
  assert.equal(offer(g, v, 'blueberry_pie'), FAVOURITE.maren);
  assert.equal(g.state.inventory.blueberry_pie, 1);
  assert.equal(offer(g, v, 'juniper_tea'), null, 'full for today');
  g.state.time.day++;
  assert.ok(offer(g, v, 'juniper_tea') && g.state.journal['favourite:maren'] !== undefined);
  assert.deepEqual(deserialize(serialize(g.state)).tasted, { maren: ['blueberry_pie', 'juniper_tea'] });
  g.state.tasted = { maren: ['nope', 7, 'juniper_tea'], nobody: ['x'], constructor: [] };
  assert.deepEqual(deserialize(serialize(g.state)).tasted, { maren: ['juniper_tea'] });
});

test('eating uses one up and says what it tastes of', () => {
  const g = lit(); addItem(g, 'acorn_coffee', 1, 'x');
  assert.ok(eat(g, 'acorn_coffee')); assert.equal(eat(g, 'acorn_coffee'), null); assert.equal(eat(g, 'pine_log'), null);
});
