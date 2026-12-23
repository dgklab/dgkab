import test from 'node:test';
import assert from 'node:assert/strict';
import { readNote, write, answerNote, lookNote, noteTouches, noteNews, mayWrite } from '../src/systems/note.js';
import { NOTES, DID_BY_ID, STAYS } from '../src/data/note.js';
import { ITEM_BY_ID } from '../src/data/items.js';
import { LONG_AWAY } from '../src/data/away.js';
import { place } from '../src/systems/construction.js';
import { invite } from '../src/systems/folk.js';
import { addItem } from '../src/systems/progress.js';
import { findSpot, newGame } from './helpers.js';

function valley(ids = ['isa', 'tobben']) {
  const g = newGame(12345), s = g.state; s.goalsDone.g_cabin = 1; for (const [k, n] of [['oak_beam', 40], ['cedar_shingle', 60], ['pine_plank', 90], ['pine_log', 40], ['branch', 60]]) addItem(g, k, n, 'gift');
  for (const id of ids) { s.folk.offer = [id]; invite(g, id); const at = findSpot(g, `home_${id}`, 0); assert.ok(place(g, `home_${id}`, at[0], at[1], 0, 'pine').ok); } return g;
}

test('the words are there, and none of them speaks of how long you were gone', () => {
  assert.equal(NOTES.length, 4);
  for (const n of NOTES) { assert.equal(n.did.length, 3); for (const d of n.did) { assert.match(d.home, /\{who\}|somebody/i); assert.doesNotMatch(d.home + d.line, /miss(ed)? you|long time|finally|where have you|\b(he|she|his|her)\b/i); for (const id of Object.keys(d.gift ?? {})) assert.ok(ITEM_BY_ID[id], id); } }
});

test('somebody must be here to read it, and you may change your mind', () => {
  const g = newGame(5); assert.equal(mayWrite(g.state), false); assert.equal(write(g, 'look'), false);
  const h = valley(); assert.ok(write(h, 'look')); assert.ok(write(h, 'take')); assert.equal(h.state.folk.note, 'take'); assert.ok(write(h, null)); assert.equal(write(h, 'constructor'), false); assert.equal(h.state.folk.note, null);
});

test('after some hours something stands there; a short while changes nothing; without a note all is as before', () => {
  const g = valley(), s = g.state; write(g, 'take'); assert.equal(g.catchUp(600).did, null); assert.equal(s.folk.note, 'take');
  const r = g.catchUp(LONG_AWAY); assert.equal(r.did.wrote, 'Take what you like'); assert.doesNotMatch(r.did.line, /\{/); assert.equal(s.folk.note, null); g.folk.layout();
  const t = g.folk.touches.find((q) => q.note); assert.ok(t); assert.ok(noteNews(s)); const had = { ...s.inventory }, d = DID_BY_ID[s.folk.did.id], a = lookNote(g); assert.ok(a.fresh); for (const [id, n] of Object.entries(d.gift ?? {})) assert.equal(s.inventory[id] - (had[id] ?? 0), n);
  const again = lookNote(g); assert.equal(again.fresh, false); assert.equal(again.gift, null); assert.equal(noteNews(s), false);
  s.time.day += STAYS; assert.deepEqual(noteTouches(s), []); assert.equal(lookNote(g), null);
  const without = g.catchUp(LONG_AWAY).did; assert.ok(without.line); assert.equal(without.wrote, undefined);
});

test('everything that can come of a note finds a place by the cabin, new things first', () => {
  const g = valley(), s = g.state;
  for (const n of NOTES) { const seen = []; for (let i = 0; i < 3; i++) { write(g, n.id); answerNote(g); seen.push(s.folk.did.id); g.folk.layout(); assert.ok(g.folk.touches.some((t) => t.note), s.folk.did.id); s.time.day += 3; } assert.equal(new Set(seen).size, 3); }
});

test('it is saved, and rubbish is not let in', () => {
  const g = valley(), s = g.state; write(g, 'surprise'); answerNote(g); write(g, 'back'); assert.deepEqual(readNote(JSON.parse(JSON.stringify(s.folk))), { note: 'back', did: s.folk.did, noted: s.folk.noted });
  assert.deepEqual(readNote({ note: '__proto__', did: { id: 'toString', by: 'isa' }, noted: { x: 1 } }), { note: null, did: null, noted: {} }); assert.deepEqual(readNote({}), { note: null, did: null, noted: {} });
});
