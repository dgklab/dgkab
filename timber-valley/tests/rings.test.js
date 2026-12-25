import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newGame } from './helpers.js';
import { serialize, deserialize } from '../src/core/state.js';
import { RINGS } from '../src/data/rings.js';
import { GOALS } from '../src/data/goals.js';
import { growRings, readRings, trunk, trunkSvg } from '../src/systems/rings.js';

test('every ring gives something, leaves a question, and can be reached', () => {
  const ids = GOALS.map((g) => g.id); assert.equal(new Set(RINGS.map((r) => r.id)).size, RINGS.length);
  for (const r of RINGS) { assert.ok(!!r.of !== !!r.check, r.id); if (r.of) assert.ok(ids.includes(r.of), r.of); assert.ok(r.name && r.name.length <= 34, r.name); assert.match(r.gives, /\.$/); assert.ok(r.gives.length <= 80, r.gives); assert.match(r.asks, /\?$/); assert.ok(!/\d|level/i.test(r.name + r.gives), 'no numbers on it'); }
});
test('a ring comes once, on its day, and never goes away', () => {
  const g = newGame(7), s = g.state, seen = []; g.on('ring', (e) => seen.push(e.ring.id)); g.checkGoals(); assert.deepEqual(seen, []); assert.deepEqual(trunk(s), []);
  s.poi.old_cabin = { day: 0 }; g.checkGoals(); assert.deepEqual(seen, ['place']); s.time.day = 4; s.mend = { x: 1, z: 1, door: { w: 0, day: 4 } }; g.checkGoals(); g.checkGoals(); assert.equal(seen.filter((x) => x === 'door').length, 1); assert.equal(s.rings.door, 5);
  s.mend = null; const back = deserialize(serialize(s)); assert.equal(back.rings.door, 5); assert.equal(back.rings.place, 1); assert.equal(trunk(back).at(-1).day, 5); assert.deepEqual(growRings(back), []);
});
test('a visitor in somebody else’s world grows no rings there', () => { const g = newGame(7); g.guest = true; g.state.poi.old_cabin = { day: 0 }; g.checkGoals(); assert.deepEqual(g.state.rings, {}); });
test('old worlds have the rings of what they have done, in silence and on the right day', () => {
  const s = { time: { day: 30 }, goalsDone: { g_cabin_ruin: 1, g_cabin: 12, g_sail: 99 }, poi: { elder_oak: { day: 3 } }, seen: {}, folk: { who: { isa: {}, tobben: {} } } };
  assert.deepEqual(readRings(undefined, s), { place: 1, house: 12, second: 31, high: 31, oak: 31 });
  for (const odd of [null, 'x', [1], 7, { place: -4, house: 'a', nothing: 3, constructor: 1, __proto__: 1 }]) { const r = readRings(odd, s); assert.ok(Object.values(r).every((n) => Number.isInteger(n) && n >= 1 && n <= 31)); assert.ok(!Object.hasOwn(r, 'nothing') && !Object.hasOwn(r, 'constructor')); assert.ok(r.house); }
  const t = { ...s, rings: readRings({ place: 1 }, s) }; assert.deepEqual(t.rings, { place: 1 }, 'one just earned is left to be seen'); assert.ok(growRings(t).some((r) => r.id === 'house')); assert.equal(t.rings.house, 12);
});
test('the trunk grows with the rings and says nothing of what is to come', () => {
  const wide = (n) => Math.max(...trunkSvg(n).replace(/viewBox="[^"]*"/, '').match(/[\d.]+ [\d.]+/g).map((p) => +p.split(' ')[0]).filter((x) => x <= 132)); let was = 0;
  for (const n of [0, 1, 3, 6, 10]) { const w = wide(n); assert.ok(w > was, `${n}: ${w}`); was = w; } assert.ok(wide(40) <= 132);
  assert.equal(trunkSvg(5).match(/<path/g).length, 7); assert.equal(trunkSvg(5, 2).match(/#ffe28a/g).length, 1);
  const ui = readFileSync(new URL('../src/ui/ui.js', import.meta.url), 'utf8'); assert.ok(!/\bRINGS\b/.test(ui), 'the number of rings there are is told nowhere');
});
