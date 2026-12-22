// Commissions: the notice board, its notes and the save migration (0.4).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, run } from './helpers.js';
import { place } from '../src/systems/construction.js';
import { boardOf, pinNote, canFulfil, fulfil, setAside, updateCommissions } from '../src/systems/commissions.js';
import { BOARD_SIZE, NOTE_EVERY, GIFT_EVERY, TEMPLATES } from '../src/data/commissions.js';
import { createNewState, deserialize, serialize, SAVE_VERSION } from '../src/core/state.js';
import { isKnown } from '../src/systems/progress.js';
import { RECIPE_BY_ID } from '../src/data/recipes.js';

// A game with a notice board standing (placed directly; cost is not the point here).
function withBoard(seed = 12345) {
  const g = newGame(seed);
  g.state.buildings.push({ id: 999, type: 'notice_board', x: 1, z: 1, rot: 0, day: 0 });
  return g;
}
const give = (g, wants) => { for (const [k, v] of Object.entries(wants)) g.state.inventory[k] = (g.state.inventory[k] || 0) + v; };

test('no notes arrive without a notice board', () => {
  const g = newGame();
  run(g, NOTE_EVERY * 3, 5);
  assert.equal(boardOf(g.state).open.length, 0);
});

test('a new board starts with two notes and fills slowly to three', () => {
  const g = withBoard();
  updateCommissions(g, 0.1);
  assert.equal(boardOf(g.state).open.length, 2);
  updateCommissions(g, NOTE_EVERY - 1);
  assert.equal(boardOf(g.state).open.length, 2);
  updateCommissions(g, 2);
  assert.equal(boardOf(g.state).open.length, BOARD_SIZE);
  updateCommissions(g, NOTE_EVERY * 5);
  assert.equal(boardOf(g.state).open.length, BOARD_SIZE, 'never more than the board holds');
});

test('notes are deterministic per seed and every template can be made', () => {
  const a = withBoard(7), b = withBoard(7);
  for (const g of [a, b]) { g.state.seen.oak_log = g.state.seen.pine_log = true; pinNote(g); pinNote(g); }
  assert.deepEqual(boardOf(a.state).open, boardOf(b.state).open);
  const g = withBoard();
  Object.assign(g.state.seen, { pine_log: true, birch_log: true, oak_log: true, cedar_log: true, spruce_log: true, willow_log: true, anemone: true });
  g.state.poi.mountain_hut = { day: 0 }; // where Ylva lives
  g.state.poi.weaver_hut = { day: 0 }; // where Linnea lives
  for (const type of ['workbench', 'sawmill', 'carving', 'carpentry']) g.state.buildings.push({ id: 900 + type.length, type, x: 0, z: 0, rot: 0, day: 0 });
  for (const t of TEMPLATES) {
    assert.ok(t.needs(g.state), `${t.id} available`);
    const req = t.make(g.rnd, g.state);
    assert.ok(Object.keys(req.wants).length > 0 && req.xp > 0 && req.text, t.id);
  }
});

test('delivering takes the items, gives thanks, and every third brings rare timber', () => {
  const g = withBoard();
  g.state.seen.pine_log = true;
  let rare = 0;
  g.on('commission', (e) => { if (e.rare) rare++; });
  for (let i = 0; i < GIFT_EVERY; i++) {
    if (!boardOf(g.state).open.length) pinNote(g);
    const c = boardOf(g.state).open[0];
    if (c.graded) g.state.graded[c.graded[0]] = [1, 0];
    give(g, c.wants);
    const xpBefore = g.state.mastery[c.skill];
    const res = fulfil(g, c.id);
    assert.ok(res.ok);
    assert.ok(g.state.mastery[c.skill] > xpBefore);
    for (const k of Object.keys(c.wants)) if (!(k in (c.gift || {}))) assert.ok(!(g.state.inventory[k] > 0), `${k} taken`);
  }
  assert.equal(rare, 1);
  assert.equal(g.state.stats.commissions, GIFT_EVERY);
  assert.equal(fulfil(g, 12345).ok, false);
});

test('graded requests use the humblest timber that will do', () => {
  const g = withBoard();
  const b = boardOf(g.state);
  b.open.push({ id: 50, t: 'heartwood', patron: 'halvard', wants: { oak_beam: 1 }, graded: ['oak', 1], text: 'x', skill: 'architecture', xp: 30, gift: {} });
  g.state.inventory.oak_beam = 1;
  assert.equal(canFulfil(g.state, b.open[0]), false, 'needs graded oak');
  g.state.graded.oak = [1, 1];
  assert.ok(fulfil(g, 50).ok);
  assert.deepEqual(g.state.graded.oak, [0, 1], 'Fine used, Exquisite kept');
});

test('setting a note aside costs nothing and another comes along', () => {
  const g = withBoard();
  updateCommissions(g, 0.1);
  const inv = JSON.stringify(g.state.inventory);
  const id = boardOf(g.state).open[0].id;
  assert.ok(setAside(g, id));
  assert.equal(JSON.stringify(g.state.inventory), inv);
  updateCommissions(g, NOTE_EVERY + 1);
  assert.equal(boardOf(g.state).open.length, 2);
  assert.ok(!boardOf(g.state).open.some((c) => c.id === id));
});

test('building the board reveals the kindling and basket recipes', () => {
  const g = newGame();
  assert.ok(!isKnown(g.state, RECIPE_BY_ID.kindling));
  g.state.inventory.pine_plank = 4; g.state.inventory.cord = 1;
  g.state.known.notice_board = true; // normally revealed by building the cabin
  let r = null;
  for (let z = 0; z < 60 && !r?.ok; z++) for (let x = 0; x < 60 && !r?.ok; x++) r = place(g, 'notice_board', x, z, 0, null);
  assert.ok(r.ok);
  assert.ok(isKnown(g.state, RECIPE_BY_ID.kindling));
  assert.ok(isKnown(g.state, RECIPE_BY_ID.bark_basket));
});

test('v4 saves migrate to an empty board, and notes survive a save', () => {
  const old = createNewState({ seed: 3 });
  delete old.commissions; old.version = 4;
  const m = deserialize(JSON.stringify(old));
  assert.equal(m.version, SAVE_VERSION);
  assert.deepEqual(m.commissions.open, []);
  const g = withBoard();
  updateCommissions(g, 0.1);
  const back = deserialize(serialize(g.state));
  assert.deepEqual(back.commissions.open, g.state.commissions.open);
  // A damaged board is repaired rather than rejected.
  const bad = JSON.parse(serialize(g.state)); bad.commissions = { open: [null, 5] };
  assert.deepEqual(deserialize(JSON.stringify(bad)).commissions.open, []);
});

test('forests saved under the old default name take the new name', () => {
  const s = createNewState({ seed: 4, forestName: 'Everwood' });
  assert.equal(deserialize(serialize(s)).forestName, 'Timber Valley');
  const mine = createNewState({ seed: 4, forestName: 'Mossy Hollow' });
  assert.equal(deserialize(serialize(mine)).forestName, 'Mossy Hollow');
});
