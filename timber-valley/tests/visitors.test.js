// Visitors: patrons walk to the board with their notes, and remember you.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { Visitors, lineFor, tierOf } from '../src/systems/visitors.js';
import { boardOf, updateCommissions, fulfil } from '../src/systems/commissions.js';
import { NOTE_EVERY, PATRONS } from '../src/data/commissions.js';
import { PEOPLE } from '../src/data/people.js';
import { lookOf } from '../src/data/look.js';
import { serialize, deserialize } from '../src/core/state.js';

function village(seed = 12345) {
  const g = newGame(seed), s = g.terrain.start;
  const b = { id: 999, type: 'notice_board', x: s.x + 2, z: s.z + 1, rot: 0, day: 0 };
  for (const t of [...g.state.trees]) if (Math.abs(t.x - b.x) < 3 && Math.abs(t.z - b.z) < 3) { g.state.trees.splice(g.state.trees.indexOf(t), 1); g.index.trees.delete(t.z * g.terrain.W + t.x); }
  g.state.buildings.push(b); g.indexBuilding(b);
  g.visitors = new Visitors(g);
  updateCommissions(g, 0.1); // the two first notes
  return [g, b];
}
const step = (g, dt = 0.1) => { updateCommissions(g, dt); g.visitors.update(dt); };

test('a patron comes ashore, walks to the board, pins the note and goes home', () => {
  for (const seed of [12345, 1, 77]) {
    const [g, b] = village(seed);
    g.state.player.x = b.x + 9; g.state.player.z = b.z + 0.5; // not in the way
    updateCommissions(g, NOTE_EVERY + 1);
    const v = g.visitors.now;
    assert.ok(v, `seed ${seed}: someone is on the way`);
    assert.ok(Math.hypot(v.x - g.state.player.x, v.z - g.state.player.z) >= 9.5, 'never appears beside you');
    assert.equal(boardOf(g.state).open.length, 2, 'the note is not there before they are');
    let t = 0, pinnedAt = null;
    for (; t < 200 && g.visitors.now; t += 0.1) {
      const [x, z] = [v.x, v.z];
      step(g);
      assert.ok(Math.hypot(v.x - x, v.z - z) < 0.2, 'walks, never jumps');
      assert.ok(g.walkable(Math.floor(v.x), Math.floor(v.z)));
      if (pinnedAt === null && boardOf(g.state).open.length === 3) pinnedAt = Math.hypot(v.x - b.x - 0.5, v.z - b.z - 0.5);
    }
    assert.ok(pinnedAt !== null && pinnedAt < 1.6, 'pins it standing at the board');
    assert.equal(g.visitors.now, null, 'and leaves');
    assert.ok(t < 120);
  }
});

test('the note arrives even when the patron cannot', () => {
  // The way is cut off half-way: walls of water, as far as they can tell.
  const [g] = village();
  updateCommissions(g, NOTE_EVERY + 1);
  for (let i = 0; i < 30; i++) step(g);
  const v = g.visitors.now, here = [Math.floor(v.x), Math.floor(v.z)], real = g.walkable.bind(g);
  g.walkable = (x, z) => (x === here[0] && z === here[1]) && real(x, z);
  for (let i = 0; i < 80; i++) step(g);
  assert.equal(boardOf(g.state).open.length, 3);
  assert.equal(g.visitors.now, null);
  // Nobody can reach the board at all: the note is simply there.
  const [g2] = village();
  g2.visitors.shore = [];
  updateCommissions(g2, NOTE_EVERY + 1);
  assert.equal(boardOf(g2.state).open.length, 3);
  // The same while you are away.
  const [g3] = village();
  g3.catchUp(120);
  assert.equal(boardOf(g3.state).open.length, 3); assert.equal(g3.visitors.now, null);
});

test('taking the board down sends the visitor home without a fuss', () => {
  const [g, b] = village();
  updateCommissions(g, NOTE_EVERY + 1);
  for (let i = 0; i < 20; i++) step(g);
  g.unindexBuilding(b); g.state.buildings.splice(g.state.buildings.indexOf(b), 1);
  for (let i = 0; i < 900 && g.visitors.now; i++) step(g);
  assert.equal(g.visitors.now, null);
  assert.equal(boardOf(g.state).open.length, 2);
});

test('patrons remember what you did for them', () => {
  const [g] = village();
  assert.deepEqual(Object.keys(PEOPLE).sort(), Object.keys(PATRONS).sort());
  const note = boardOf(g.state).open[0], who = note.patron;
  const stranger = lineFor(g.state, who);
  assert.ok(PEOPLE[who].lines[0].includes(stranger));
  for (const [k, n] of Object.entries(note.wants)) g.state.inventory[k] = n;
  if (note.graded) g.state.graded[note.graded[0]] = [1, 1];
  assert.ok(fulfil(g, note.id).ok);
  const first = lineFor(g.state, who);
  assert.ok(!first.includes('{item}') && !PEOPLE[who].lines.flat().includes(first), 'speaks of what you made');
  assert.ok(PEOPLE[who].lines[1].includes(lineFor(g.state, who, 1)), 'then of other things');
  // Still so after a save and load.
  assert.equal(lineFor(deserialize(serialize(g.state)), who), first);
  g.state.commissions.by[who] = 6;
  assert.equal(tierOf(g.state, who), 3);
  // Saves from before remember the count but not the item.
  delete g.state.commissions.last;
  assert.ok(PEOPLE[who].lines[3].includes(lineFor(g.state, who)));
});

test('every patron is written and dressed', () => {
  for (const [id, p] of Object.entries(PEOPLE)) {
    assert.deepEqual(lookOf(p.look), p.look, `${id}: a look the model knows`);
    assert.equal(p.lines.length, 4);
    for (const l of [...p.lines.flat(), ...p.thanks]) assert.ok(l.length <= 90, `${id}: "${l}" fits the card`);
    for (const l of p.thanks) assert.match(l, /\{item\}/);
  }
});
