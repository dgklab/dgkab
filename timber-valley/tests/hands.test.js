import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newGame } from './helpers.js';
import { place, canPlace, leadsAcross } from '../src/systems/construction.js';
import { nearestSpot } from '../src/systems/spots.js';
import { serialize, deserialize } from '../src/core/state.js';
import { Visitors } from '../src/systems/visitors.js';
import { campTouches, readAcross } from '../src/systems/across.js';
import { dayLine, handful, idle, mayTake, oldOnes, wantedNow } from '../src/systems/hands.js';
import { BUILDING_BY_ID, buildingCost } from '../src/data/buildings.js';
import { ASK, BASKET, EVERY, JOBS, LEAVE_OLD, OLD_A_DAY, POT, SEEDS_LEFT, SET_A_DAY } from '../src/data/hands.js';
import { GOALS } from '../src/data/goals.js';

const run = (g, sec, fn) => { for (let i = 0; i < sec * 5; i++) { g.across.update(0.2); g.folk.update(0.2); if (fn?.()) return i / 5; } return null; };
const over = (seed = 7) => {
  const g = newGame(seed), t = g.terrain.start, s = nearestSpot((x, z, r) => canPlace(g, 'bridge', x, z, r).ok && leadsAcross(g, x, z, r), t.x, t.z, [0, 1], 120); g.visitors = new Visitors(g); g.state.known.bridge = true;
  for (const [k, n] of Object.entries(buildingCost(BUILDING_BY_ID.bridge, 'pine'))) g.state.inventory[k] = (g.state.inventory[k] || 0) + n; assert.ok(place(g, 'bridge', s.x, s.z, s.rot, 'pine').ok);
  g.state.time.t = 0.3; assert.notEqual(run(g, 120, () => g.state.across.over), null); return g;
};
const old = (g) => g.state.trees.filter((t) => t.stage === 4 && !t.stump);
// So many ancient oaks and birches near where one starts, and an axe for them.
const ages = (g, n) => { g.state.inventory.felling_axe = 1; g.state.inventory.hatchet = 1; const st = g.terrain.start, l = g.state.trees.filter((t) => t.stage === 3 && !t.stump && mayTake(g, { ...t, stage: 4 })).sort((a, b) => Math.hypot(a.x - st.x, a.z - st.z) - Math.hypot(b.x - st.x, b.z - st.z)); return l.slice(0, n).map((t) => { t.stage = 4; return t; }); };

test('the first thing Tobben does is ask, and he waits for the answer', () => {
  const said = [], g = newGame(12); assert.ok(GOALS.some((q) => q.id === 'g_tobben')); const h = over(12), a = h.state.across; h.on('crossed', (e) => said.push(e.line)); assert.equal(a.job, null); assert.equal(h.across.word(), ASK);
  const back = deserialize(serialize(h.state)).across; assert.equal(back.job, null, 'and still does after a night'); assert.ok(!GOALS.find((q) => q.id === 'g_tobben').check(h.state));
  ages(h, 6); const n = old(h).length; run(h, 120); assert.equal(old(h).length, n, 'nothing is felled that nobody asked for');
  for (const j of JOBS) { assert.equal(h.across.choose(j.id), j.yes); assert.equal(a.job, j.id); } assert.equal(h.across.choose('sing'), null); assert.ok(GOALS.find((q) => q.id === 'g_tobben').check(h.state)); assert.ok(g);
});
test('one ancient tree in five minutes, five a day at the most, and the logs come home', () => {
  const g = over(), a = g.state.across, at = []; ages(g, 14); let now = 0; g.on('thinned', () => at.push(now)); g.across.choose('fell');
  run(g, 2600, () => { now += 0.2; }); assert.equal(at.length, OLD_A_DAY, `${at}`); for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] >= EVERY, `${at}`); assert.ok(at[0] < 90); assert.ok(a.logs > 0); assert.ok(Object.keys(g.state.inventory).some((k) => k.endsWith('_log')));
  assert.match(dayLine(g.state), /five old trees felled/);
});
test('what he leaves alone: ribbons, what you planted or wait for, the last two of a kind, the last two old ones', () => {
  const g = over(), s = g.state, l = ages(g, 9); g.across.choose('fell'); [l[0].kept, l[1].planted, l[2].wait, l[3].golden] = [true, true, 'ancient', true];
  assert.ok(oldOnes(g).length > 0); for (const t of l.slice(0, 4)) assert.ok(!oldOnes(g).includes(t));
  const sp = oldOnes(g)[0].sp, kind = s.trees.filter((t) => t.sp === sp && !t.stump && t.stage >= 3); kind.slice(2).forEach((t) => { t.stump = 99; }); assert.ok(!oldOnes(g).some((t) => t.sp === sp));
  const h = over(977); let left = old(h).filter((t) => !mayTake(h, t)); for (const t of left) t.stage = 3; ages(h, 6); while (oldOnes(h).length) oldOnes(h)[0].stump = 99; assert.equal(old(h).length, LEAVE_OLD); h.across.choose('fell'); assert.ok(idle(h)); assert.match(h.across.word(), /No old ones left/);
});
test('a marked tree goes before the job, whatever the job is', () => {
  const g = over(), s = g.state; g.across.choose('gather'); const t = s.trees.filter((q) => q.sp === 'pine' && q.stage === 3 && !q.stump).sort((a, b) => Math.hypot(a.x - s.player.x, a.z - s.player.z) - Math.hypot(b.x - s.player.x, b.z - s.player.z))[0]; t.mark = 1; assert.notEqual(run(g, 200, () => t.stump), null);
});
test('a basket is ten things in a day, and first what the goal wants', () => {
  const g = over(), s = g.state; s.inventory = {}; g.across.choose('gather'); run(g, 420); const got = s.across.got, sum = Object.values(got).reduce((a, b) => a + b, 0); assert.equal(sum, BASKET, JSON.stringify(got)); assert.deepEqual(got, { bark: 4, branch: 4, resin: 2 }); assert.equal(s.inventory.bark, 4); run(g, 60); assert.equal(s.inventory.bark, 4);
  const h = over(12), q = h.state; q.inventory = {}; for (const k of GOALS) { if (k.id === 'g_light') break; q.goalsDone[k.id] = 1; } q.poi.old_cabin = 1; q.mend = { x: 1, z: 1, roof: { w: 0, day: 0 } }; h.across.choose('gather'); const want = wantedNow(h), has = handful(h); assert.ok(want.resin && want.branch, JSON.stringify(want)); assert.ok(has.resin >= 1 && has.branch >= 1);
});
test('he plants your seeds, by the stumps first, and never the last ones', () => {
  const g = over(), s = g.state; s.inventory.pine_seed = 5; s.inventory.birch_seed = SEEDS_LEFT; const n = s.trees.length; g.across.choose('plant'); run(g, 420); assert.equal(s.inventory.pine_seed, SEEDS_LEFT); assert.equal(s.inventory.birch_seed, SEEDS_LEFT); assert.equal(s.across.set, 3); assert.equal(s.trees.length, n + 3); assert.ok(s.trees.slice(-3).every((t) => !t.planted && t.sp === 'pine'));
  s.inventory.oak_seed = 40; run(g, 600); assert.equal(s.across.set, SET_A_DAY);
  const h = over(977), q = h.state; q.inventory.pine_seed = 9; const near = q.trees.filter((t) => t.stage === 3 && !t.stump && Math.hypot(t.x - q.player.x, t.z - q.player.z) < 9).slice(0, 5); near.forEach((t) => { t.stump = 9999; }); const was = q.trees.length; h.across.choose('plant'); run(h, 200); assert.ok(q.trees.length > was); const t = q.trees[was]; assert.ok(q.trees.some((c) => c.stump && Math.hypot(c.x - t.x, c.z - t.z) < 1.6));
  delete q.inventory.pine_seed; q.across.set = 0; for (const k of Object.keys(q.inventory)) if (k.endsWith('_seed')) delete q.inventory[k]; assert.ok(idle(h));
});
test('in the evening there is a pot over the fire, one bowl for you, and in the morning it is gone', () => {
  for (const fire of [true, false]) {
    const g = over(), s = g.state, st = g.terrain.start; if (fire) { s.known.campfire = true; Object.assign(s.inventory, { pine_log: 20, branch: 20, bark: 20 }); const q = nearestSpot((x, z, r) => canPlace(g, 'campfire', x, z, r).ok, st.x, st.z, [0], 60); assert.ok(place(g, 'campfire', q.x, q.z, 0, 'pine').ok); }
    ages(g, 8); g.across.choose('fell'); let told = 0; g.on('pot', () => { told++; }); s.time.t = 0.77; assert.notEqual(run(g, 150, () => s.across.pot), null, `fire ${fire}`); assert.equal(!!s.across.pot.b, fire); assert.equal(campTouches(s).some((t) => t.model === 't_pot'), !fire); assert.equal(told, 1);
    const n = old(g).length; run(g, 60); assert.equal(old(g).length, n, 'the axe is put away'); assert.ok(s.across.pot); assert.equal(g.across.line(g.across.v), POT.fell.line); assert.ok(g.across.bowl()); assert.equal(g.across.bowl(), null); assert.notEqual(g.across.line(g.across.v), POT.fell.line);
    assert.ok(!deserialize(serialize(s)).across.pot); s.time.t = 0.95; run(g, 1); assert.ok(!s.across.pot); assert.ok(!campTouches(s).some((t) => t.model === 't_pot'));
  }
});
test('worlds from before go on as they were: he fells; and strange saves are no trouble', () => {
  const at = { at: [1, 2], stand: [2, 2], end: [3, 3] }; assert.equal(readAcross({ ...at, over: 3 }).job, 'fell'); assert.equal(readAcross({ ...at }).job, null); assert.equal(readAcross({ ...at, over: 3, job: null }).job, null); assert.equal(readAcross({ ...at, over: 3, job: 'constructor' }).job, null);
  const odd = readAcross({ ...at, over: 3, job: 'plant', clock: 1e9, got: { bark: 99, gold: 4 }, basket: { resin: 2, x: 1 }, set: 'a' }); assert.equal(odd.clock, EVERY); assert.deepEqual(odd.got, { bark: 10 }); assert.deepEqual(odd.basket, { resin: 2 }); assert.equal(odd.set, 0);
  const g = over(), s = g.state; s.across.basket = { resin: 2 }; const had = s.inventory.resin || 0; g.across.v = null; run(g, 1); assert.equal(s.inventory.resin, had + 2, 'a basket is not lost');
});
test('nobody is cut short: finds, news and the next thing to look at wait while somebody is talking', () => {
  const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), main = read('main.js');
  assert.match(read('ui/ui.js'), /get talking\(\)/); assert.match(read('ui/materialsView.js'), /next\(\) \{[^}]*?\n[^\n]*this\.ui\.talking/); assert.equal(main.match(/this\.ui\.talking/g).length, 2, 'the end of a chapter, and what to look at next');
});
