// Asking friends over for an evening.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { Visitors, askOver, mayAsk } from '../src/systems/visitors.js';
import { PATRONS } from '../src/data/commissions.js';
import { YES } from '../src/data/people.js';
import { serialize, deserialize } from '../src/core/state.js';

function yard(by, withFire = true) {
  const g = newGame(12345), s = g.terrain.start, fire = { id: 999, type: 'campfire', x: s.x + 2, z: s.z + 1, rot: 0, day: 0 };
  for (const t of [...g.state.trees]) if (Math.abs(t.x - fire.x) < 4 && Math.abs(t.z - fire.z) < 4) { g.state.trees.splice(g.state.trees.indexOf(t), 1); g.index.trees.delete(t.z * g.terrain.W + t.x); }
  if (withFire) { g.state.buildings.push(fire); g.indexBuilding(fire); }
  g.state.commissions.by = by; g.state.time.t = 0.5; g.rnd = Object.assign(() => 0.99, { pick: (a) => a[0], int: (a) => a, chance: () => false }); // nobody comes by themselves
  g.across.on = false; // here Tobben comes by boat, as from a valley with no camp (tests/across.test.js has the bridge)
  g.visitors = new Visitors(g); return [g, fire];
}
const evening = (g) => { g.state.time.t = 0.71; g.visitors.update(0.1); };

test('nobody comes by themselves this evening, but whoever was asked does', () => {
  const [g] = yard({ maren: 3, isa: 4, solve: 1 }); evening(g); assert.equal(g.visitors.now, null);
  assert.equal(askOver(g, 'solve'), null, 'not a friend yet'); assert.equal(askOver(g, 'ylva'), null, 'she lives elsewhere');
  assert.equal(askOver(g, 'isa'), true); g.visitors.update(0.1); // the same evening
  assert.equal(g.visitors.now.patron, 'isa'); assert.equal(g.visitors.second, null); assert.deepEqual(g.state.asked, []);
});

test('two may be asked, not three; asking again takes it back', () => {
  const [g] = yard({ maren: 3, isa: 4, tobben: 3 });
  assert.ok(askOver(g, 'tobben')); assert.ok(askOver(g, 'maren')); assert.equal(askOver(g, 'isa'), null);
  assert.equal(askOver(g, 'maren'), false); assert.ok(askOver(g, 'isa')); evening(g);
  assert.deepEqual(g.visitors.people().map((v) => v.patron), ['tobben', 'isa']); assert.deepEqual(g.state.asked, []);
});

test('without anywhere to sit they wait until there is, also in a save', () => {
  const [g, fire] = yard({ maren: 3 }, false); askOver(g, 'maren'); evening(g);
  assert.equal(g.visitors.now, null); assert.deepEqual(g.state.asked, ['maren']); assert.deepEqual(deserialize(serialize(g.state)).asked, ['maren']);
  g.state.buildings.push(fire); g.indexBuilding(fire); g.state.time.day++; evening(g); assert.equal(g.visitors.now.patron, 'maren');
});

test('a spoiled list does no harm, and everybody who can be asked has an answer', () => {
  const [g] = yard({}); for (const bad of [null, 7, ['maren', 'maren', {}, 'nobody', 3], 'isa']) { const s = deserialize(JSON.stringify({ ...JSON.parse(serialize(g.state)), asked: bad })); assert.ok(s.asked.length <= 2); Object.assign(g.state, { asked: s.asked }); evening(g); g.visitors.asked = null; }
  for (const k of Object.keys(PATRONS)) assert.equal(!!YES[k], !PATRONS[k].place, k);
  assert.ok(!mayAsk(g.state, 'maren'));
});
