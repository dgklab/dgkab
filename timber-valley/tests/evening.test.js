// Friends who come at dusk to sit by the fire.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeModule, planModule, wayToFace } from '../src/systems/modules.js';
import { buildHouse, planHouse, READY_PLANS } from '../src/systems/blueprints.js';
import { restSpot } from '../src/systems/rest.js';
import { newGame } from './helpers.js';
import { Visitors } from '../src/systems/visitors.js';
import { PEOPLE, DUETS, duetOf } from '../src/data/people.js';
import { PATRONS } from '../src/data/commissions.js';
import { WISHES } from '../src/data/wishes.js';

function yard(seed = 12345, by = { maren: 3 }) {
  const g = newGame(seed), s = g.terrain.start, fire = { id: 999, type: 'campfire', x: s.x + 2, z: s.z + 1, rot: 0, day: 0 };
  for (const t of [...g.state.trees]) if (Math.abs(t.x - fire.x) < 4 && Math.abs(t.z - fire.z) < 4) { g.state.trees.splice(g.state.trees.indexOf(t), 1); g.index.trees.delete(t.z * g.terrain.W + t.x); }
  g.state.buildings.push(fire); g.indexBuilding(fire);
  g.state.commissions.by = by; g.state.time.t = 0.71; g.rnd = Object.assign(() => 0.1, { pick: (a) => a[0], int: (a) => a, chance: () => true });
  g.across.on = false; // here Tobben comes by boat, as from a valley with no camp (tests/across.test.js has the bridge)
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

test('a friend comes in, sits down at your table, and goes out by the door again', () => {
  const [g] = yard(), s = g.state, at = g.terrain.start; s.buildings.length = 0; g.index.buildings.clear(); s.trees.length = 0; g.index.trees.clear();
  for (const m of ['m_floor', 'm_wall', 'm_window', 'm_door', 'm_roof', 'm_stairs', 'm_rail']) s.known[m] = true;
  Object.assign(s.inventory, { pine_plank: 900, cedar_shingle: 300, window_frame: 40, door: 9, cord: 90 });
  const plan = READY_PLANS[0].plan; let ok = false;
  for (let r = 3; r < 20 && !ok; r++) for (let d = -r; d <= r && !ok; d++) if (planHouse(g, plan, at.x + d, at.z - r).ok) ok = buildHouse(g, plan, at.x + d, at.z - r).ok;
  assert.ok(ok); const free = s.modules.filter((m) => m.m === 'm_floor' && planModule(g, 'f_table', m.x, m.z, 0, 'pine').ok);
  // A table and a chair side by side, with a way in to the chair.
  let chair = null;
  for (const t of free) for (const c of free) { if (chair || Math.abs(t.x - c.x) + Math.abs(t.z - c.z) !== 1) continue; placeModule(g, 'f_table', t.x, t.z, 0, 'pine'); chair = placeModule(g, 'f_chair', c.x, c.z, wayToFace(g, 'f_chair', c.x, c.z), 'pine').module; }
  assert.ok(chair); Object.assign(s.player, { x: at.x + 0.5, z: at.z + 6.5 });
  assert.ok(until(g, (v) => v?.state === 'sit') < 200); const v = g.visitors.now; g.visitors.update(0.1);
  assert.deepEqual([v.seat.x, v.seat.z], [chair.x + 0.5, chair.z + 0.5]); assert.equal(v.heading, -chair.dir * Math.PI / 2); assert.ok(Math.hypot(v.x - v.seat.x, v.z - v.seat.z) <= 1.01);
  assert.equal(restSpot(s, chair.x + 1, chair.z + 1, 0, v.fire), null, 'the chair is taken'); assert.ok(PEOPLE.maren.evenings.includes(g.visitors.greet()));
  g.visitors.farewell(); until(g, (x) => !x || x.state === 'leave'); assert.equal(g.visitors.now.seat, null); until(g, (x) => !x); assert.equal(g.visitors.now, null);
});

test('two friends on the same evening: apart by the fire, a word for each other, both home at night', () => {
  for (const seed of [12345, 1, 77]) {
    const [g, fire] = yard(seed, { maren: 3, tobben: 5 }), seen = [];
    g.on('visitor', (e) => seen.push(e)); let t = 0;
    const both = () => g.visitors.people().length === 2 && g.visitors.people().every((v) => v.state === 'sit');
    for (; t < 200 && !both(); t += 0.1) { g.visitors.update(0.1); g.state.time.t += 0.1 / 720; }
    assert.ok(both(), `seed ${seed}`); assert.equal(seen.length, 1); assert.ok(seen[0].other && seen[0].other !== seen[0].patron);
    const [a, b] = g.visitors.people(); assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= 1.2, 'not in each other’s lap');
    for (const v of [a, b]) assert.ok(Math.hypot(v.x - fire.x - 0.5, v.z - fire.z - 0.5) <= 2.4);
    const duet = duetOf(a.patron, b.patron); assert.equal(g.visitors.greet(b), duet[1]); assert.equal(b.answer.line, duet[2]); assert.notEqual(b.answer.patron, b.answer.by);
    assert.ok(PEOPLE[b.patron].evenings.includes(g.visitors.greet(b))); assert.equal(b.answer, null); assert.ok(PEOPLE[a.patron].evenings.includes(g.visitors.greet(a)));
    assert.equal(g.state.stats.evenings, 1, 'one evening, however many you are');
    g.visitors.farewell(); for (t = 0; t < 300 && g.visitors.now; t += 0.1) { g.visitors.update(0.1); g.state.time.t += 0.1 / 720; }
    assert.deepEqual(g.visitors.people(), []); assert.ok(g.state.time.t > 0.93);
  }
});

test('every pair has a word for each other', () => {
  const ids = Object.keys(PATRONS).filter((k) => !PATRONS[k].place);
  for (const a of ids) for (const b of ids) if (a < b) { const d = duetOf(b, a); assert.ok(d && [a, b].includes(d[0]), `${a}+${b}`); assert.ok(d[1].length < 100 && d[2].length < 100); }
  assert.equal(Object.keys(DUETS).length, ids.length * (ids.length - 1) / 2);
});
