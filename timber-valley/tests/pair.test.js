// Something between two: a part from you, a part from downstream.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { TILE } from '../src/core/worldgen.js';
import { Folk } from '../src/systems/folk.js';
import { openSpring, wayToLake, dig } from '../src/systems/brook.js';
import { begin, shapeFrom, shapeOf } from '../src/systems/lathe.js';
import { PLACES, THIN, THICK, SHAPES } from '../src/data/lathe.js';
import { MOST_PARTS, NOTES, BECAME, STANDING } from '../src/data/pair.js';
import { readPairs, pairNow, maySend, sendPart, answerTo, noteOf, endsAs, letStand, updatePair, pairTouches, became } from '../src/systems/pair.js';
import { serialize, deserialize } from '../src/core/state.js';

function valley() {
  const g = newGame(7), s = g.state, p = s.player, W = g.terrain.W, o = { id: s.nextId++, type: 'cabin', x: Math.floor(p.x) - 4, z: Math.floor(p.z), rot: 0, mat: 'pine', day: 0 }; s.buildings.push(o); g.index.buildings.set(o.z * W + o.x, o);
  assert.ok(openSpring(g)); dig(g, wayToLake(g)); s.brook.letters = 1; s.inventory.birch_log = 9; g.folk = new Folk(g); return g;
}
const piece = (f) => { const p = begin('birch'); p.r = p.r.map((_, i) => Math.max(THIN, Math.min(THICK, f(i / (PLACES - 1))))); p.off = 20; return p; };
const FORMS = { waist: (u) => 3 + Math.abs(u - 0.5) * 14, thin: () => 3, bowl: (u) => 4 + u * 6, bell: (u) => 10 - u * 6, block: () => 8 };
const morning = (g) => { g.state.time.day++; g.state.time.t = 0.3; return updatePair(g); };

test('back and forth until it is full, and then something becomes of it', () => {
  const g = valley(), s = g.state, came = []; g.on('pairBack', (e) => came.push(e)); g.on('pairBecame', (e) => came.push(e)); s.time.t = 0.4;
  assert.equal(maySend(g), 'new'); assert.equal(letStand(g), null);
  for (let n = 2; n <= MOST_PARTS; n += 2) {
    assert.ok(sendPart(g, piece(Object.values(FORMS)[n % 5]))); assert.equal(maySend(g), null, 'it is away'); assert.equal(sendPart(g, piece(FORMS.bowl)), null); assert.equal(pairTouches(s).length, 0); assert.ok(!updatePair(g), 'not the same day');
    assert.ok(morning(g)); assert.equal(pairNow(s).parts.length, n); assert.equal(pairNow(s).parts.at(-1).by, 'they'); assert.equal(pairTouches(s).length, 1); assert.deepEqual(deserialize(serialize(s)).pairs, s.pairs);
  }
  assert.equal(maySend(g), null, 'full'); const q = letStand(g); assert.ok(q); assert.equal(became(s, q), null); assert.ok(morning(g)); assert.ok(became(s, q)); assert.ok(!morning(g), 'told once'); assert.equal(came.length, 4); assert.equal(maySend(g), 'new');
  g.folk.layout(); const t = g.folk.touches.find((o) => o.pair); assert.ok(t, 'it has found a place'); assert.notEqual(g.terrain.tiles[t.z * g.terrain.W + t.x], TILE.WATER); assert.deepEqual(deserialize(serialize(s)).pairs, s.pairs);
});
test('nobody to send it to: no letter yet, or no way out', () => {
  const g = valley(); g.state.brook.letters = 0; assert.equal(maySend(g), null); g.state.brook.letters = 1; g.state.brook.links = []; assert.equal(maySend(g), null); assert.equal(sendPart(g, piece(FORMS.bowl)), null); assert.equal(g.state.inventory.birch_log, 9);
});
test('the answer fits on yours, and is not the same as yours', () => {
  const ends = new Set();
  for (const f of Object.values(FORMS)) for (const before of [[], [{ w: 'oak', p: '8'.repeat(PLACES), by: 'you' }, { w: 'pine', p: '8'.repeat(PLACES), by: 'they' }]]) {
    const mine = { w: 'birch', p: piece(f).r.map((v) => '0123456789a'[Math.round(v)]).join(''), by: 'you' }, a = answerTo([...before, mine]);
    assert.ok(Math.abs(shapeFrom(a.p)[0] - shapeFrom(mine.p).at(-1)) <= 1, 'as wide as yours ended'); assert.notEqual(a.p, mine.p); assert.notEqual(a.w, 'birch'); assert.equal(a.by, 'they'); ends.add(endsAs([...before, mine, a]));
  }
  assert.deepEqual([...ends].sort(), Object.keys(BECAME).sort(), 'all three can happen');
});
test('three times the same from you, and three different ones from there', () => {
  for (const f of Object.values(FORMS)) { const parts = []; for (let k = 0; k < 3; k++) { parts.push({ w: 'birch', p: piece(f).r.map((v) => '0123456789a'[Math.round(v)]).join(''), by: 'you' }); parts.push(answerTo(parts)); } const they = parts.filter((q) => q.by === 'they'); assert.equal(new Set(they.map((q) => q.w)).size, 3); assert.equal(new Set(they.map((q) => q.p.slice(4))).size, 3); }
});
test('there is something to say about every shape, also the second time', () => {
  assert.deepEqual(Object.keys(NOTES).sort(), [...SHAPES].sort()); const m = (f) => ({ w: 'birch', p: piece(f).r.map((v) => '0123456789a'[Math.round(v)]).join(''), by: 'you' });
  for (const [k, f] of Object.entries(FORMS)) { assert.equal(shapeOf(m(f).p), k); assert.equal(noteOf({ parts: [m(f)] }), NOTES[k][0]); assert.equal(noteOf({ parts: [m(f), m(f)] }), NOTES[k][1]); }
});
test('what makes no sense is let go', () => {
  const p = '8'.repeat(PLACES), up = (first) => ({ parts: [{ w: 'oak', p, by: 'you' }], day: 1, first, at: 'up', as: 'gold', seen: true });
  assert.deepEqual(readPairs('x'), []); assert.deepEqual(readPairs([null, {}, { parts: [{ w: 'gold', p }] }]), []); const l = readPairs([up(1), up(2), up(3)]); assert.equal(l.length, STANDING); assert.equal(l[0].as, 'nest'); assert.equal(readPairs([{ parts: [{ w: 'oak', p, by: 'they' }], at: 'away' }])[0].at, 'home');
});
