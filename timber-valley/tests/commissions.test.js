// Commissions: the notice board, its notes and the save migration (0.4).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, run } from './helpers.js';
import { place } from '../src/systems/construction.js';
import { boardOf, pinNote, canFulfil, fulfil, setAside, updateCommissions } from '../src/systems/commissions.js';
import { BOARD_SIZE, NOTE_EVERY, GIFT_EVERY, TEMPLATES } from '../src/data/commissions.js';
import { createNewState, deserialize, serialize, SAVE_VERSION } from '../src/core/state.js';
import { isKnown } from '../src/systems/progress.js';
import { BUILDING_BY_ID } from '../src/data/buildings.js';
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
  Object.assign(g.state.seen, { pine_log: true, birch_log: true, oak_log: true, cedar_log: true, spruce_log: true, willow_log: true, anemone: true, pine_nuts: true });
  boardOf(g.state).by = { tobben: 1, isa: 1, raskin: 1, maren: 1, halvard: 1, solve: 1 };
  g.state.poi.mountain_hut = { day: 0 }; // where Ylva lives
  g.state.poi.weaver_hut = { day: 0 }; // where Linnea lives
  for (const type of ['workbench', 'campfire', 'sawmill', 'carving', 'carpentry']) g.state.buildings.push({ id: 900 + type.length, type, x: 0, z: 0, rot: 0, day: 0 });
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
  g.state.inventory.pine_plank = 4; g.state.inventory.cord = 1; g.state.inventory.branch = 4;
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
  assert.equal(deserialize(serialize({ ...s, named: undefined })).forestName, 'Stillwood Valley');
  const mine = createNewState({ seed: 4, forestName: 'Mossy Hollow' });
  assert.equal(deserialize(serialize(mine)).forestName, 'Mossy Hollow');
});

test('notes vary, and only ever ask for what can be had', () => {
  let same = 0, all = 0; const errands = new Set();
  for (const seed of [1, 7, 42, 12345]) {
    const g = withBoard(seed), s = g.state;
    // The way a valley fills up: a little more to ask for every few notes.
    const later = [['seen', 'oak_log'], ['seen', 'birch_log'], ['b', 'sawmill'], ['seen', 'resin'], ['seen', 'cedar_log'], ['b', 'carpentry'], ['seen', 'silverwood_log'], ['b', 'carving'], ['seen', 'spruce_log'], ['seen', 'willow_log'], ['seen', 'cherry_log'], ['seen', 'withy']];
    s.seen.pine_log = true; s.buildings.push({ id: 600, type: 'workbench', x: 0, z: 0, rot: 0, day: 0 }); // the board itself takes planks
    for (let i = 0; i < 90; i++) {
      if (i % 4 === 3 && later.length) { const [k, id] = later.shift(); if (k === 'seen') { s.seen[id] = true; } else s.buildings.push({ id: 700 + i, type: id, x: 0, z: 0, rot: 0, day: 0 }); }
      const c = pinNote(g); assert.ok(c.text.length <= 150, c.text);
      const e = `${c.patron}:${Object.keys(c.wants)}`; all++; if (s.last === e) same++; s.last = e; errands.add(e);
      for (const id of Object.keys(c.wants)) {
        const wood = /^(pine|birch|oak|cedar|silverwood|spruce|willow|cherry)_/.exec(id)?.[1];
        if (wood && !['birch_chair', 'oak_table'].includes(id)) assert.ok(s.seen[`${wood}_log`], `${id} before the tree`);
        const makers = Object.values(RECIPE_BY_ID).filter((q) => q.out[id]);
        if (makers.length) assert.ok(makers.some((q) => q.station === 'hand' || s.buildings.some((b) => BUILDING_BY_ID[b.type]?.station === q.station)), `${id} before its workshop, from ${c.t}`);
      }
      give(g, c.wants); if (c.graded) s.graded[c.graded[0]] = [1, 0];
      assert.ok(fulfil(g, c.id).ok);
    }
  }
  assert.ok(same / all < 0.02, `${same} of ${all} the same as the one before`);
  assert.ok(errands.size >= 30, `${errands.size} different errands`);
  const s = newGame().state; s.commissions = { open: [], done: 1, seq: 1, wait: 0, recent: ['isa:cord'] };
  assert.deepEqual(deserialize(serialize(s)).commissions.recent, ['isa:cord']);
});
