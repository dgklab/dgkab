import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { place, canPlace, leadsAcross } from '../src/systems/construction.js';
import { nearestSpot } from '../src/systems/spots.js';
import { serialize, deserialize } from '../src/core/state.js';
import { Visitors } from '../src/systems/visitors.js';
import { BUILDING_BY_ID, buildingCost } from '../src/data/buildings.js';
import { EVERY, OLD_A_DAY, SEEDS_LEFT } from '../src/data/hands.js';
import { mayTake } from '../src/systems/hands.js';
import { atHome, isTimber, stackLine, stackOf, stackTouches } from '../src/systems/stack.js';
import { canMendHorse, legWoods, mendHorse } from '../src/systems/horse.js';
import { mayNotch, notch } from '../src/systems/ember.js';
import { growRings } from '../src/systems/rings.js';
import { DAYS_PER_SEASON } from '../src/data/world.js';

const tick = (g, sec) => { for (let i = 0; i < sec * 5; i++) { g.across.update(0.2); g.folk.update(0.2); } };
const over = (seed = 7) => {
  const g = newGame(seed), t = g.terrain.start, s = nearestSpot((x, z, r) => canPlace(g, 'bridge', x, z, r).ok && leadsAcross(g, x, z, r), t.x, t.z, [0, 1], 120); g.visitors = new Visitors(g); g.state.known.bridge = true;
  for (const [k, n] of Object.entries(buildingCost(BUILDING_BY_ID.bridge, 'pine'))) g.state.inventory[k] = (g.state.inventory[k] || 0) + n; assert.ok(place(g, 'bridge', s.x, s.z, s.rot, 'pine').ok);
  g.state.time.t = 0.3; for (let i = 0; i < 120 && !g.state.across.over; i++) tick(g, 1); assert.ok(g.state.across.over); return g;
};
const ages = (g, n) => { const s = g.state, st = g.terrain.start; s.inventory.felling_axe = 1; const l = s.trees.filter((t) => t.stage === 3 && !t.stump && mayTake(g, { ...t, stage: 4 })).sort((a, b) => Math.hypot(a.x - st.x, a.z - st.z) - Math.hypot(b.x - st.x, b.z - st.z)).slice(0, n); for (const t of l) t.stage = 4; return l; };

test('timber lies in a stack at home that grows and shrinks, and the inventory is what it was', () => {
  const g = newGame(7), s = g.state; s.inventory = { pine_seed: 3, bark: 9, hatchet: 1 }; assert.equal(stackOf(s), null); assert.deepEqual(stackTouches(g), []);
  const sizes = []; for (const n of [1, 6, 7, 18, 45, 110, 5000]) { s.inventory.pine_log = n; sizes.push(stackOf(s).n); } assert.deepEqual(sizes, [1, 1, 2, 3, 4, 5, 5]);
  s.inventory = { pine_log: 2, oak_plank: 6, oak_beam: 1, bark: 40 }; assert.deepEqual(stackOf(s), { n: 2, sp: 'oak', sawn: 1 }); assert.equal(stackLine(s), '2 logs, 6 planks and 1 beam'); assert.equal(atHome(s).length, 3);
  assert.ok(isTimber('pine_log') && isTimber('birch_figured') && !isTimber('pine_seed') && !isTimber('resin') && !isTimber('toString'));
  g.folk.update(0.2); const t = g.folk.touches.find((q) => q.stack); assert.ok(t); assert.ok(!g.walkable(t.x, t.z)); assert.deepEqual(deserialize(serialize(s)).inventory, s.inventory);
  g.folk.stale = true; g.folk.update(0.2); const u = g.folk.touches.find((q) => q.stack); assert.deepEqual([u.x, u.z], [t.x, t.z], 'it stays where it lies');
  for (const k of ['pine_log', 'oak_plank', 'oak_beam']) delete s.inventory[k]; g.folk.update(0.2); assert.ok(!g.folk.touches.some((q) => q.stack));
});
test('the stack finds room in every valley, and closes no way', () => {
  for (const seed of [1, 2, 3, 12, 977, 2024]) { const g = newGame(seed); g.state.inventory.pine_log = 60; g.folk.update(0.2); const t = g.folk.touches.find((q) => q.stack); assert.ok(t, `${seed}`); assert.ok(Math.hypot(t.x - g.terrain.start.x, t.z - g.terrain.start.z) < 9); }
});
test('Tobben goes on while you are in another valley: by the same rules, and only while you play', () => {
  const g = over(), s = g.state, a = s.across; ages(g, 14); g.across.choose('fell'); const logs = () => atHome(s).reduce((n, e) => n + e[1], 0), was = logs(); s.time.t = 0.7;
  a.away = 600; let n = 0; g.on('thinned', () => { n++; }); g.growFor(620);
  assert.ok(n >= 1 && n <= Math.ceil(600 / EVERY), `${n} in ten minutes`); assert.ok(logs() > was); assert.match(g.across.awayLine(), /^Tobben went on: .* felled\. \d+ logs lie on your stack\.$/); assert.equal(g.across.awayLine(), null); assert.equal(s.across.away, undefined);
  ages(g, 8); const before = logs(); g.growFor(620); assert.equal(logs(), before, 'the time the game was closed is no working time');
  const h = over(12), q = h.state; ages(h, 30); h.across.choose('fell'); q.across.away = 20000; q.time.day = 40; const cut = {}; h.on('thinned', () => { cut[q.across.day] = (cut[q.across.day] || 0) + 1; }); h.growFor(20000); assert.ok(Object.keys(cut).length > 1); for (const n of Object.values(cut)) assert.ok(n <= OLD_A_DAY, JSON.stringify(cut));
});
test('the same goes for his basket and the seedlings, and a new job is not begun for him', () => {
  const g = over(), s = g.state; s.time.t = 0.7; s.inventory = { pine_seed: 6 }; g.across.choose('plant'); s.across.away = 500; g.growFor(500); assert.equal(s.inventory.pine_seed, SEEDS_LEFT); assert.match(g.across.awayLine(), /planted/);
  g.across.choose('gather'); s.across.away = 500; g.growFor(500); assert.ok(s.inventory.bark > 0); assert.match(g.across.awayLine(), /bark/);
  s.across.job = null; s.across.away = 500; g.growFor(500); assert.equal(g.across.awayLine(), null);
  const back = deserialize(serialize({ ...s, across: { ...s.across, away: 90 } })); assert.equal(back.across.away, 90);
});
test('the horse gets its fourth leg in a wood one chooses, once', () => {
  const g = newGame(7), s = g.state; s.inventory = {}; assert.ok(!canMendHorse(s)); s.poi.workshop_ruin = 1; assert.ok(canMendHorse(s)); assert.deepEqual(legWoods(s), []); assert.equal(mendHorse(g, 'birch'), null);
  s.inventory = { birch_plank: 1, pine_plank: 3 }; assert.deepEqual(legWoods(s), ['pine', 'birch']); growRings(s); assert.ok(mendHorse(g, 'birch')); assert.ok(!s.inventory.birch_plank); assert.deepEqual(growRings(s).map((r) => r.id), ['leg']); assert.equal(mendHorse(g, 'pine'), null);
  g.folk.update(0.2); const t = g.folk.touches.find((q) => q.horse); assert.equal(t.opts.sp, 'birch'); assert.deepEqual(deserialize(serialize(s)).horse, s.horse); assert.equal(deserialize(serialize({ ...s, horse: { sp: 'nope' } })).horse, null);
});
test('one notch below the forty, and then one every spring', () => {
  const g = newGame(7), s = g.state, at = g.terrain.pois.old_cabin; s.poi.old_cabin = 1; assert.ok(!mayNotch(s)); s.mend = { x: at.x, z: at.z, roof: { w: 0, day: 0 }, door: { w: 0, day: 1 } }; s.time.day = 5; assert.ok(mayNotch(s)); assert.equal(notch(g).title, 'Forty-one'); assert.equal(notch(g), null);
  s.time.day = DAYS_PER_SEASON * 4 - 1; assert.ok(!mayNotch(s)); s.time.day++; assert.equal(notch(g).title, '42 springs'); assert.ok(!mayNotch(s)); s.time.day++; assert.ok(!mayNotch(s)); assert.deepEqual(deserialize(serialize(s)).mend.notch, s.mend.notch);
});
