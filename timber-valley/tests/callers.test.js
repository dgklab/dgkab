import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, build } from './helpers.js';
import { Visitors } from '../src/systems/visitors.js';
import { serialize, deserialize } from '../src/core/state.js';
import { BUILDING_BY_ID, buildingCost } from '../src/data/buildings.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { answerAsk, askNow, callOf, DONE, readCallers, TRIES } from '../src/systems/callers.js';
import { choose, openChapters } from '../src/systems/chapters.js';
import { endAt } from '../src/systems/standing.js';

const finish = (s, id) => { for (const q of Object.keys(CHAPTERS.find((c) => c.id === id).steps)) s.goalsDone[q] = true; };
function home(seed = 12345) {
  const g = newGame(seed), s = g.state; s.known.cabin = true;
  s.inventory = { ...s.inventory, ...buildingCost(BUILDING_BY_ID.cabin, 'pine') }; const cabin = build(g, 'cabin', 'pine');
  g.visitors = new Visitors(g); s.time.t = 0.3; for (const c of ['start', 'light', 'smoke', 'roof']) finish(s, c); s.goalsDone.g_cabin = true;
  return [g, s, cabin];
}
const walk = (g, sec) => { for (let t = 0; t < sec; t += 0.1) g.visitors.update(0.1); };

test('Sölve comes ashore when the grove opens, and waits by the house until dusk', () => {
  for (const seed of [12345, 7, 77]) {
    const [g, s, cabin] = home(seed); let told = 0; g.on('caller', () => told++);
    walk(g, 1); const v = g.visitors.now; assert.equal(v?.patron, 'solve', `seed ${seed}`); assert.equal(told, 1);
    for (let t = 0; t < 120 && !v.home; t += 0.1) { g.visitors.update(0.1); assert.ok(g.walkable(Math.floor(v.x), Math.floor(v.z))); }
    assert.ok(v.home); assert.ok(Math.hypot(v.x - cabin.x - 1, v.z - cabin.z - 1) < 9);
    s.time.t = 0.76; walk(g, 120); assert.notEqual(g.visitors.now?.patron, 'solve', 'home before dark');
  }
});
test('nobody comes before there is a cabin, at night, or to a guest', () => {
  let [g, s] = home(); delete s.goalsDone.g_cabin; walk(g, 2); assert.equal(g.visitors.now, null);
  [g, s] = home(); s.time.t = 0.1; walk(g, 2); assert.equal(g.visitors.now, null);
  [g, s] = home(); g.guest = true; g.visitors.caller(); assert.notEqual(g.visitors.now?.patron, 'solve');
});
test('yes takes the chapter, another day does not, and neither is asked twice', () => {
  for (const i of [0, 1]) {
    const [g, s] = home(); walk(g, 1); const q = callOf(s, 'solve'); assert.equal(q.ways.length, 2);
    const r = answerAsk(g, i); assert.equal(r.by, 'solve'); assert.ok(r.reply); assert.equal(s.focus === 'grove', i === 0); assert.equal(r.id, i ? null : 'grove');
    assert.equal(s.callers.solve, DONE); assert.equal(callOf(s, 'solve'), null); assert.equal(answerAsk(g, 0), null);
    assert.ok(openChapters(s).some((c) => c.id === 'grove'), 'the way stays open');
  }
});
test('nobody talked to them: they try again another day, but not for ever', () => {
  const [g, s] = home(); let n = 0; g.on('caller', () => n++);
  for (let day = 1; day < 9; day++) { s.time.day = day; s.time.t = 0.3; g.visitors.clear(); walk(g, 1); }
  assert.equal(n, TRIES); assert.equal(askNow(s)?.by, 'solve', 'and would still say it');
});
test('somebody already on the way is only cheered on', () => {
  const [g, s] = home(); choose(g, 'grove'); const q = callOf(s, 'solve'); assert.ok(q.line); assert.equal(q.ways, undefined); assert.equal(askNow(s)?.by === 'solve', false);
});
test('Maren asks when one of the free chapters is done', () => {
  const [g, s] = home(); s.callers.solve = DONE; assert.equal(askNow(s), null);
  finish(s, 'people'); assert.equal(askNow(s)?.by, 'maren');
  walk(g, 1); assert.equal(g.visitors.now?.patron, 'maren');
});
test('who has asked is saved, and an old or a broken save is read', () => {
  const [, s] = home(); s.callers = { solve: DONE }; assert.deepEqual(deserialize(serialize(s)).callers, { solve: DONE });
  assert.deepEqual(readCallers(undefined), {}); assert.deepEqual(readCallers({ solve: 'x', maren: 2, evil: 3 }), { maren: 2 });
});
test('every chapter ends with something to look at', () => {
  const [g, s, cabin] = home(); assert.deepEqual(endAt(g, 'roof').x > cabin.x, true); assert.equal(endAt(g, 'nothing'), null);
  s.sites = [{ id: 'a', x: 5, z: 6, heal: 1, done: true, day: 2 }]; assert.deepEqual(endAt(g, 'beyond'), { x: 5.5, z: 6.5 });
  for (const c of CHAPTERS) assert.doesNotThrow(() => endAt(g, c.id)); g.guest = true; assert.equal(endAt(g, 'roof'), null);
});
