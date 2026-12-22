// Friends who come at dusk to sit by the fire.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { Visitors } from '../src/systems/visitors.js';
import { PEOPLE } from '../src/data/people.js';
import { PATRONS } from '../src/data/commissions.js';
import { WISHES } from '../src/data/wishes.js';

function yard(seed = 12345, by = { maren: 3 }) {
  const g = newGame(seed), s = g.terrain.start, fire = { id: 999, type: 'campfire', x: s.x + 2, z: s.z + 1, rot: 0, day: 0 };
  for (const t of [...g.state.trees]) if (Math.abs(t.x - fire.x) < 4 && Math.abs(t.z - fire.z) < 4) { g.state.trees.splice(g.state.trees.indexOf(t), 1); g.index.trees.delete(t.z * g.terrain.W + t.x); }
  g.state.buildings.push(fire); g.indexBuilding(fire);
  g.state.commissions.by = by; g.state.time.t = 0.71; g.rnd = Object.assign(() => 0.1, { pick: (a) => a[0], int: (a) => a, chance: () => true });
  g.visitors = new Visitors(g); return [g, fire];
}
const until = (g, fn, max = 300) => { let t = 0; for (; t < max && !fn(g.visitors.now); t += 0.1) { const v = g.visitors.now, at = v && [v.x, v.z]; g.visitors.update(0.1); g.state.time.t += 0.1 / 720; if (v && g.visitors.now === v) assert.ok(Math.hypot(v.x - at[0], v.z - at[1]) < 0.2, 'walks, never jumps'); } return t; };

test('a friend comes at dusk, sits facing the fire, tells a story and rows home', () => {
  for (const seed of [12345, 1, 77]) {
    const [g, fire] = yard(seed); assert.ok(until(g, (v) => v?.state === 'sit') < 100, `seed ${seed}`);
    const v = g.visitors.now, d = Math.hypot(v.x - fire.x - 0.5, v.z - fire.z - 0.5); assert.ok(v.patron === 'maren' && d >= 0.9 && d <= 2.4);
    g.visitors.update(0.1); assert.ok(Math.abs(Math.sin(v.heading - Math.atan2(fire.x + 0.5 - v.x, fire.z + 0.5 - v.z))) < 1e-6);
    Object.assign(g.state.player, { x: v.x + 1, z: v.z });
    const said = [0, 1, 2].map(() => g.visitors.greet()); assert.equal(new Set(said).size, 3); assert.ok(said.every((l) => PEOPLE.maren.evenings.includes(l)));
    assert.equal(g.state.stats.evenings, 1, 'one evening, however long you talk');
    g.visitors.farewell(); until(g, (x) => !x); assert.equal(g.visitors.now, null); assert.ok(g.state.time.t > 0.93 && g.state.time.t < 1.05);
  }
});

test('nobody comes without a friend, a fire, or at another hour; and once an evening at most', () => {
  const calm = (g) => { for (let i = 0; i < 20; i++) g.visitors.update(0.1); return g.visitors.now; };
  assert.equal(calm(yard(1, { maren: 2, ylva: 6 })[0]), null, 'Ylva stays at the refuge');
  const [g] = yard(); g.state.buildings.pop(); assert.equal(calm(g), null);
  const [h] = yard(); h.state.time.t = 0.4; assert.equal(calm(h), null);
  const [i] = yard(); i.rnd = () => 0.9; calm(i); i.rnd = () => 0.1; assert.equal(calm(i), null, 'not this evening'); i.state.time.day++; assert.ok(calm(i));
});

test('if the fire is taken away the guest gets up and goes', () => {
  const [g, fire] = yard(); until(g, (v) => v?.state === 'sit'); g.state.buildings.splice(g.state.buildings.indexOf(fire), 1);
  g.visitors.update(0.1); assert.equal(g.visitors.now.state, 'leave');
});

test('everyone who can come has stories, short enough to read', () => {
  for (const [id, p] of Object.entries(PATRONS)) if (!p.place) { assert.ok(PEOPLE[id].evenings.length >= 3); for (const l of PEOPLE[id].evenings) assert.ok(l.length < 125, `${id}: ${l.length}`); }
  assert.ok(WISHES.some((w) => w.id === 'evening'));
});
