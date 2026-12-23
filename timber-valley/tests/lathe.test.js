// The lathe: what one takes away, what is left, and what others take it for.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { Folk } from '../src/systems/folk.js';
import { begin, cut, begun, finish, codeOf, shapeOf, shapeFrom, readTurned, updateTurned, turnedTouches, logsFor, wordOf } from '../src/systems/lathe.js';
import { PLACES, THIN, THICK, TAKERS, SHAPES, KEPT, EACH, toneOf } from '../src/data/lathe.js';
import { serialize, deserialize } from '../src/core/state.js';

const shaped = (f) => { const p = begin('birch'); p.r = p.r.map((_, i) => Math.max(THIN, Math.min(THICK, f(i / (PLACES - 1))))); p.off = 20; return p; };
const FORMS = { waist: (u) => 3 + Math.abs(u - 0.5) * 14, thin: () => 3, bowl: (u) => 4 + u * 6, bell: (u) => 10 - u * 6, block: () => 8 };

test('an edge only takes away, never breaks through, and leaves the rest alone', () => {
  const p = begin('oak'); assert.equal(begun(p), false); assert.equal(cut(p, 5, 12, 1), 0); let off = 0; for (let k = 0; k < 40; k++) off += cut(p, 5, 0, 0.1); assert.ok(off > 8); assert.equal(p.r[5], THIN); assert.ok(p.r[4] < THICK && p.r[4] > THIN); assert.equal(p.r[9], THICK); assert.ok(begun(p));
  assert.ok(cut(p, -9, 0, 1) === 0, 'beside the log'); assert.deepEqual(shapeFrom(codeOf(p.r)), p.r.map(Math.round)); assert.notEqual(toneOf('oak', 10), toneOf('oak', 8)); assert.notEqual(toneOf('oak', 8), toneOf('oak', 3));
});

test('every shape is seen for what it is, and everybody has a word for each', () => {
  for (const [k, f] of Object.entries(FORMS)) assert.equal(shapeOf(codeOf(shaped(f).r)), k); assert.deepEqual(Object.keys(FORMS).sort(), [...SHAPES].sort());
  const all = Object.values(TAKERS).flatMap((t) => SHAPES.map((k) => t.lines[k])); assert.equal(new Set(all).size, 25); for (const l of all) assert.ok(l.length > 40 && l.length < 170, l);
});

test('it takes a log; given away it is in use the next morning, and you are told once', () => {
  const g = newGame(7), s = g.state, told = []; s.folk.who = { solve: { day: 0, b: 0, n: 1, g: 0, spots: {} } }; g.folk = new Folk(g); g.on('turnedUsed', (e) => told.push(e));
  s.inventory.birch_log = 2; assert.deepEqual(logsFor(s), ['birch']); assert.equal(finish(g, begin('birch'), 'solve'), null, 'still a log'); assert.equal(finish(g, shaped(FORMS.waist), 'isa'), null, 'nobody by that name lives here');
  const q = finish(g, shaped(FORMS.waist), 'solve'); assert.ok(q); assert.equal(s.inventory.birch_log, 1); s.time.t = 0.5; updateTurned(g); assert.equal(told.length, 0); assert.equal(turnedTouches(s)[0].opts.as, null);
  s.time.day++; assert.ok(updateTurned(g)); assert.ok(!updateTurned(g)); assert.equal(told[0].line, TAKERS.solve.lines.waist); assert.equal(wordOf(q), told[0].line); assert.equal(turnedTouches(s)[0].opts.as, 'owl');
  assert.ok(finish(g, shaped(FORMS.bowl))); assert.equal(finish(g, shaped(FORMS.bowl)), null, 'no log left'); g.folk.layout(); assert.equal(g.folk.touches.filter((t) => t.turned).length, 2 - (g.folk.touches.some((t) => t.turned && t.with) ? 0 : 1));
  assert.deepEqual(deserialize(serialize(s)).turned, s.turned);
});

test('the newest stay out, and made-up ones are let go', () => {
  const one = (who, day) => ({ w: 'pine', p: '8'.repeat(PLACES), who, day, seen: true }), l = readTurned([...Array.from({ length: 9 }, (_, i) => one(null, i)), ...Array.from({ length: 5 }, (_, i) => one('isa', i)), { w: 'gold', p: '8'.repeat(PLACES) }, { w: 'pine', p: '1'.repeat(PLACES) }, null, { w: 'pine', p: 7 }]);
  assert.equal(l.filter((q) => !q.who).length, KEPT); assert.equal(l.filter((q) => q.who).length, EACH); assert.equal(l.at(-1).day, 4); assert.deepEqual(readTurned('x'), []); assert.equal(readTurned([one('constructor', 1)])[0].who, null);
});
