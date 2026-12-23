// The play about your valley: what is in it is true, and nothing is left unsaid.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { SCENE, END, LEAST, SCENES, AGAIN } from '../src/data/play.js';
import { playDue, updatePlay, script, endPlay, playWord, playTouches, canPlayNow, readPlay } from '../src/systems/play.js';
import { serialize, deserialize } from '../src/core/state.js';

function valley(rich = true) {
  const g = newGame(7), s = g.state, home = (type, i) => { const b = { id: s.nextId++, type, x: 10 + i * 4, z: 10, rot: 0, mat: 'pine', day: 0 }; s.buildings.push(b); return b; };
  home('cabin', 0); ['solve', 'isa', 'tobben'].forEach((id, i) => { s.folk.who[id] = { day: 0, b: home(`home_${id}`, i + 1).id, n: 1, g: 0, spots: {} }; });
  if (rich) { s.stats.felled = { pine: 30, oak: 4 }; s.stats.planted = 12; s.cat = { coat: 'black', day: 1, name: 'Miso' }; s.brook = { spring: 900, day: 0, links: [[900, 901]], bells: { 901: 1, 902: 2, 903: 3 }, sent: 0, away: 0, met: true, letters: 1 }; s.folk.what = { id: 'owls', day: 1, n: 1, had: [], told: 0 }; s.turned = [{ w: 'birch', p: '8'.repeat(16), who: 'solve', day: 1, seen: true }]; s.paint.last = '#93352a'; s.paint.day = 2; s.fishing.n = 2; s.pairs = [{ parts: [{ w: 'oak', p: '8'.repeat(16), by: 'you' }, { w: 'oak', p: '8'.repeat(16), by: 'they' }], day: 1, first: 1, at: 'home', as: null, seen: false }]; }
  s.time.day = 4; s.time.t = 0.4; return g;
}
test('there is no play until there is something to play about', () => {
  const g = valley(false); assert.ok(canPlayNow(g.state).length < LEAST); assert.ok(!playDue(g.state)); assert.ok(!updatePlay(g)); assert.deepEqual(script(g.state), []); assert.deepEqual(playTouches(g.state), []);
});
test('it is about what has happened here, with everything filled in, and the next one is another', () => {
  const g = valley(), s = g.state, up = []; g.on('stageUp', (e) => up.push(e.again)); assert.ok(updatePlay(g)); assert.ok(!updatePlay(g)); assert.equal(playTouches(s).length, 1);
  const one = script(s); assert.equal(one.length, SCENES + 1); assert.equal(one[0].id, 'door'); for (const q of one) for (const t of [q.a, q.b]) assert.ok(!/[{}]|undefined|null|NaN/.test(t), t); assert.deepEqual(deserialize(serialize(s)).folk.play, s.folk.play);
  s.time.day += 9; assert.ok(!playDue(s), 'it waits until one has the time'); assert.equal(endPlay(g, 'nonsense'), null); assert.equal(endPlay(g, 'food'), END.ways[1].line); assert.equal(playWord(s), null); s.time.day++; assert.equal(playWord(s), END.ways[1].later); assert.equal(s.folk.play.n, 1);
  endPlay(g, 'quiet'); assert.equal(s.folk.play.n, 1, 'once more is not a new one'); s.time.day += AGAIN; assert.ok(updatePlay(g)); assert.deepEqual(up, [false, true]); const two = script(s); assert.equal(two.filter((q) => q.id !== 'door' && one.some((o) => o.id === q.id)).length, 0);
});
test('every scene can be played, and none is too long to read', () => {
  const g = valley(), s = g.state; s.folk.done = { boats: [0, 1] }; s.folk.play = { n: 0, day: 0, seen: [], end: null, up: true, on: SCENE.map((q) => q.id) }; const all = script(s); const missing = SCENE.filter((q) => !all.some((o) => o.id === q.id)).map((q) => q.id); assert.deepEqual(missing.filter((id) => id !== 'advice'), []);
  for (const q of all) for (const t of [q.a, q.b]) assert.ok(t.length < 190, t); assert.match(all.find((q) => q.id === 'cat').b, /Miso/); assert.match(all.find((q) => q.id === 'given').b, /^“An owl!” cried Sölve/); assert.match(all.find((q) => q.id === 'colour').b, /^Red!/); assert.match(all.find((q) => q.id === 'trees').b, /34/);
});
test('what is missing is left out rather than made up', () => {
  const g = valley(), s = g.state; updatePlay(g); s.cat = null; s.brook = null; s.turned = []; s.pairs = []; s.folk.what = null; for (const q of script(s)) assert.ok(!/[{}]|undefined/.test(q.a + q.b)); assert.equal(readPlay({ play: 'x' }).play, null); assert.deepEqual(readPlay({ play: { on: ['cat', 'dragon'], end: 'dragon', n: -1 } }).play, { n: 0, day: 0, seen: [], end: null, up: false, on: ['cat'] });
});
