// Whittled animals: known once met, made of branches, stood on a shelf.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, run } from './helpers.js';
import { WHITTLED, whittledId, KEEPS, KEPT } from '../src/data/whittling.js';
import { WILDLIFE_BY_ID } from '../src/data/world.js';
import { SPECIES_BY_ID } from '../src/data/species.js';
import { ITEM_BY_ID } from '../src/data/items.js';
import { RECIPE_BY_ID } from '../src/data/recipes.js';
import { checkUnlocks, isKnown } from '../src/systems/progress.js';
import { enqueue } from '../src/systems/crafting.js';
import { canStandOut } from '../src/systems/shelf.js';
import { WISHES, wishDone } from '../src/data/wishes.js';
import { give, canGive, giftsFor, keptBy, readGifts } from '../src/systems/gifts.js';
import { PATRONS } from '../src/data/commissions.js';
import { itemIcon } from '../src/ui/icons.js';

test('each is a real neighbour in a real wood, with a picture of its own', () => {
  const pics = new Set();
  for (const w of WHITTLED) { const id = whittledId(w.of); assert.ok(WILDLIFE_BY_ID[w.of], w.of); assert.ok(SPECIES_BY_ID[w.wood].wood); assert.ok(ITEM_BY_ID[id] && RECIPE_BY_ID[id] && canStandOut(id)); pics.add(itemIcon(id)); }
  assert.equal(pics.size, WHITTLED.length);
});

test('you can only whittle whom you have met, and only once you have a home', () => {
  const g = newGame(1), s = g.state, robin = RECIPE_BY_ID.w_robin; s.journal['wildlife:robin'] = 0; // met on the very first day
  checkUnlocks(g); assert.ok(!isKnown(s, robin), 'the first quarter of an hour has enough in it');
  s.goalsDone.g_cabin = 1; checkUnlocks(g); assert.ok(isKnown(s, robin)); assert.ok(!isKnown(s, RECIPE_BY_ID.w_otter));
  s.inventory.branch = 3; assert.ok(enqueue(g, 'w_robin', 1)); run(g, 12); assert.equal(s.inventory.w_robin, 1); assert.ok(!s.inventory.branch);
});

test('five different ones make a wish come true', () => {
  const s = newGame(1).state, w = WISHES.find((x) => x.id === 'whittle'); s.stats.crafted = { w_robin: 9 }; assert.ok(!wishDone(s, w));
  for (const a of WHITTLED.slice(0, 5)) s.stats.crafted[whittledId(a.of)] = 1; assert.ok(wishDone(s, w));
});

test('a gift is kept: one of each, one a day, and one of them is just right', () => {
  const g = newGame(1), s = g.state, v = { patron: 'maren', state: 'here' }; s.inventory.w_swan = 2; s.inventory.w_fox = 1;
  assert.deepEqual(giftsFor(s, 'maren').map((w) => w.of), ['fox', 'swan']); assert.equal(give(g, v, 'w_otter'), null); assert.equal(give(g, v, 'blueberry_pie'), null);
  assert.equal(give(g, v, 'w_swan'), KEEPS.maren.line); assert.equal(s.inventory.w_swan, 1); assert.ok('keeps:maren' in s.journal); assert.equal(give(g, v, 'w_fox'), null, 'one a day');
  s.time.day++; assert.ok(!giftsFor(s, 'maren').some((w) => w.of === 'swan')); assert.ok(KEPT.includes(give(g, v, 'w_fox'))); assert.deepEqual(keptBy(s, 'maren'), ['swan', 'fox']);
  g.guest = true; s.time.day++; s.inventory.w_hare = 1; assert.ok(!canGive(g, v));
  assert.deepEqual(readGifts({ maren: ['swan', 'swan', 'dragon', 4], nobody: ['fox'], isa: 'fox', __proto__: ['fox'] }), { maren: ['swan'] }); assert.deepEqual(readGifts([1]), {});
  for (const k of Object.keys(PATRONS)) { assert.ok(KEEPS[k] && ITEM_BY_ID[whittledId(KEEPS[k].of)], k); assert.ok(KEEPS[k].line.length < 160, k); }
});
