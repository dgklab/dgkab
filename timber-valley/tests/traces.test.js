// Who was it? What is said is true, and it can always be found out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { TRACES, SEEN, BESIDE, DENY, STAYS, AGAIN, LEAST } from '../src/data/traces.js';
import { PEOPLE } from '../src/data/people.js';
import { HAT_COLORS, HAIR_COLORS, JACKET_COLORS } from '../src/data/look.js';
import { leaveTrace, traceNow, lookAtTrace, mayAccuse, accuse, cluesOf, traceTouches, traceDue, readTrace } from '../src/systems/traces.js';
import { serialize, deserialize } from '../src/core/state.js';

const FIVE = ['tobben', 'isa', 'raskin', 'halvard', 'solve'];
function valley(n = 5, cat = false) {
  const g = newGame(7), s = g.state, home = (type, i) => { const b = { id: s.nextId++, type, x: 10 + i * 4, z: 10, rot: 0, mat: 'pine', day: 0 }; s.buildings.push(b); return b; };
  home('cabin', 0); FIVE.slice(0, n).forEach((id, i) => { s.folk.who[id] = { day: 0, b: home(`home_${id}`, i + 1).id, n: 1, g: 0, spots: {} }; }); if (cat) s.cat = { coat: 'black', day: 0, name: 'Miso' };
  s.time.day = 8; s.time.t = 0.4; return g;
}
test('somebody has been here, once there are enough of them to wonder about', () => {
  assert.ok(!leaveTrace(valley(LEAST - 1), true)); const g = valley(), s = g.state; assert.ok(!traceDue(s), 'not before the play, on an ordinary day'); assert.ok(leaveTrace(g, true)); assert.ok(!leaveTrace(g, true), 'one at a time');
  const q = traceNow(s); assert.ok(FIVE.includes(q.by)); assert.equal(traceTouches(s).length, 1); assert.ok(!mayAccuse(g, 'isa'), 'one has to have seen it'); lookAtTrace(g); assert.ok(mayAccuse(g, 'isa')); assert.ok(!mayAccuse(g, 'cat')); assert.ok(!mayAccuse(g, 'maren'));
  assert.deepEqual(deserialize(serialize(s)).folk.trace, q); s.time.day += STAYS; assert.equal(traceNow(s), null); assert.equal(accuse(g, q.by), null); assert.ok(!traceDue(s)); s.time.day += 2; assert.ok(traceDue(s)); assert.ok(AGAIN > 1);
});
test('whoever it was says so; the others have seen a little more each time', () => {
  const g = valley(), s = g.state; leaveTrace(g, true); lookAtTrace(g); const q = s.folk.trace, others = FIVE.filter((w) => w !== q.by), told = [];
  for (const [i, w] of others.entries()) { const r = accuse(g, w); assert.equal(r.yes, false); assert.equal(r.line, DENY[w]); assert.equal(r.saw, SEEN[q.by][i]); told.push([w, r.saw]); assert.equal(accuse(g, w), null, 'one does not nag'); }
  assert.deepEqual(cluesOf(q), told); const r = accuse(g, q.by); assert.ok(r.yes); assert.ok(r.line.length > 20); assert.ok(q.done); assert.ok(traceNow(s)); s.time.day++; assert.equal(traceNow(s), null, 'tidied away the day after');
});
test('it can be the cat, though never the first time', () => {
  const g = valley(3, true), s = g.state, seen = new Set(), by = []; for (let i = 0; i < 40; i++) { assert.ok(leaveTrace(g, true)); by.push(s.folk.trace.by); seen.add(s.folk.trace.id); lookAtTrace(g); const r = accuse(g, 'cat'); assert.ok(!/\{|undefined/.test(r.line)); if (!r.yes) { assert.equal(r.saw, null); assert.equal(accuse(g, FIVE.find((w) => mayAccuse(g, w) && w !== s.folk.trace.by)).saw, SEEN[s.folk.trace.by][0]); accuse(g, s.folk.trace.by); } s.time.day += 2; }
  assert.notEqual(by[0], 'cat'); assert.ok(by.includes('cat')); assert.ok(by.every((w, i) => !i || w !== by[i - 1])); assert.equal(seen.size, TRACES.length); assert.ok(s.journal.catdidit !== undefined);
});
test('what they have seen can be seen on them', () => {
  const hat = (id) => (PEOPLE[id].look.hatStyle === 'none' ? 'none' : HAT_COLORS.indexOf(PEOPLE[id].look.hat));
  for (const [id, l] of Object.entries(SEEN)) { assert.equal(l.length, 4, id); if (l.some((t) => /no hat/.test(t)) && id !== 'cat') assert.equal(hat(id), 'none', id); if (l.some((t) => /grey beard/.test(t))) { assert.equal(PEOPLE[id].look.beard, 'full'); assert.equal(PEOPLE[id].look.hairColor, HAIR_COLORS[4]); } }
  assert.equal(hat('tobben'), 0); assert.equal(hat('halvard'), 1); assert.equal(hat('isa'), 4); assert.equal(PEOPLE.solve.look.face, 'glasses'); assert.equal(PEOPLE.raskin.look.hair, 'bun'); assert.equal(PEOPLE.raskin.look.jacket, JACKET_COLORS[3]); for (const id of ['isa', 'raskin']) assert.equal(PEOPLE[id].look.pack, 'basket'); assert.deepEqual(BESIDE.flatMap((b) => b.of).sort(), Object.keys(SEEN).sort());
  const last = Object.values(SEEN).map((l) => l[2]); assert.equal(new Set(last).size, last.length, 'the third one settles it');
});
test('nonsense in a save is left out', () => { for (const q of [null, 7, { id: 'dragon', by: 'isa' }, { id: 'page', by: 'toString' }, { id: '__proto__', by: 'isa' }]) assert.equal(readTrace({ trace: q }).trace, null); assert.deepEqual(readTrace({ trace: { id: 'page', by: 'isa', heard: ['isa', 'cat', 'x', 'cat'], day: -4 } }).trace, { id: 'page', by: 'isa', day: 0, seen: false, heard: ['cat'], done: false, had: [], n: 0 }); });
