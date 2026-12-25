import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, findSpot } from './helpers.js';
import { guideFor } from '../src/systems/guide.js';
import { draftNote } from '../src/systems/commissions.js';
import { addTree } from '../src/systems/forest.js';
import { place, canPlace, leadsAcross, tilesOf } from '../src/systems/construction.js';
import { nearestSpot } from '../src/systems/spots.js';
import { serialize, deserialize } from '../src/core/state.js';
import { Game } from '../src/core/game.js';
import { Visitors } from '../src/systems/visitors.js';
import { campTouches, readAcross } from '../src/systems/across.js';
import { canMark } from '../src/systems/reading.js';
import { toggleMark } from '../src/systems/marking.js';
import { A_DAY, CALL, LEAVE } from '../src/data/across.js';
import { BUILDING_BY_ID, buildingCost } from '../src/data/buildings.js';
import { PATRONS } from '../src/data/commissions.js';
import { GOALS } from '../src/data/goals.js';

const start = (seed = 7) => { const g = newGame(seed); g.visitors = new Visitors(g); return g; };
const run = (g, sec, fn) => { for (let i = 0; i < sec * 5; i++) { g.across.update(0.2); g.folk.update(0.2); if (fn?.()) return i / 5; } return null; };
const bridge = (g) => { const t = g.terrain.start, s = nearestSpot((x, z, r) => canPlace(g, 'bridge', x, z, r).ok && leadsAcross(g, x, z, r), t.x, t.z, [0, 1], 120); g.state.known.bridge = true; for (const [k, n] of Object.entries(buildingCost(BUILDING_BY_ID.bridge, 'pine'))) g.state.inventory[k] = (g.state.inventory[k] || 0) + n; const r = place(g, 'bridge', s.x, s.z, s.rot, 'pine'); assert.ok(r.ok, r.reason); return r.building; };
const over = (seed) => { const g = start(seed); bridge(g); g.state.time.t = 0.3; assert.notEqual(run(g, 120, () => g.state.across.over), null); return g; };
const mark = (g, n, sp = 'pine') => g.state.trees.filter((t) => t.sp === sp && !t.stump && t.stage === 3 && !t.kept).sort((a, b) => Math.hypot(a.x - g.state.player.x, a.z - g.state.player.z) - Math.hypot(b.x - g.state.player.x, b.z - g.state.player.z)).slice(0, n).map((t) => { t.mark = g.state.time.day + 1; return t; });

test('in every valley there is a camp across the water, near where the bridge is suggested, and it closes no way', () => {
  for (let i = 1; i <= 40; i++) {
    const g = newGame(i * 977), a = g.state.across; assert.ok(a, `seed ${i * 977}`); const t = g.terrain.start;
    assert.equal(g.path(t.x, t.z, [a.stand]), null, 'only a bridge leads there'); assert.ok(g.folkTiles.has(a.at[1] * g.terrain.W + a.at[0]));
    const s = nearestSpot((x, z, r) => canPlace(g, 'bridge', x, z, r).ok && leadsAcross(g, x, z, r), t.x, t.z, [0, 1], 120); assert.ok(Math.hypot(s.x - a.at[0], s.z - a.at[1]) < 16, `seed ${i * 977}: ${Math.hypot(s.x - a.at[0], s.z - a.at[1])}`);
    const W = g.terrain.W; let seen = false; for (let z = 0; z < g.terrain.H; z++) for (let x = 0; x < W; x++) seen ||= g.terrain.region[z * W + x] === 0 && g.walkable(x, z) && Math.hypot(x - a.stand[0], z - a.stand[1]) < CALL - 3; assert.ok(seen, 'one can call from the bank');
  }
});
test('they call before there is a bridge, cross it when there is one, and marking opens', () => {
  const g = start(), s = g.state; run(g, 3); const v = g.across.v, [x, z] = [v.x, v.z]; assert.match(g.visitors.greet(v), /two good hands/); assert.ok(s.across.met); assert.equal(canMark(s), false); run(g, 60); assert.ok(Math.hypot(g.across.v.x - x, g.across.v.z - z) < 7, 'they stay there'); assert.ok(!s.across.over);
  const said = []; g.on('crossed', (e) => said.push(e.line)); bridge(g); assert.notEqual(run(g, 120, () => s.across.over), null); assert.equal(said.length, 1); assert.ok(canMark(s)); assert.ok(Math.hypot(g.across.v.x - s.player.x, g.across.v.z - s.player.z) < 3, 'they come to you');
});
test('calling to them on the way does not hold them on the bridge', () => {
  const g = start(12345); run(g, 3); bridge(g); g.state.time.t = 0.3; const took = run(g, 90, () => { if (!g.state.across.over && g.across.v.path.length) { const l = g.across.line(g.across.v); assert.match(l, /Coming|holds/); g.across.v.talk = 9; } return g.state.across.over; }); assert.notEqual(took, null); assert.ok(took < 60);
});
test('the camp belongs to somebody there is a name for', () => { for (const t of campTouches(start().state)) assert.ok(PATRONS[t.id]?.name, t.key); });
test('the moment a bridge stands, the light is on Tobben, not on another bridge', () => {
  const g = start(12); run(g, 3); for (const q of GOALS) { if (q.id === 'g_tobben') break; g.state.goalsDone[q.id] = 1; } bridge(g); g.state.time.t = 0.3; run(g, 90, () => { const h = guideFor(g); assert.equal(h.tree?.patron, 'tobben'); assert.equal(h.dock, null); return g.state.across.over; }); assert.ok(g.state.across.over);
});
test('a few marked trees a day, carried home; nothing unmarked, and never the last of a kind', () => {
  for (const seed of [7, 977, 2024]) {
    const g = over(seed), s = g.state, standing = s.trees.filter((t) => !t.stump).length, list = mark(g, 5), had = s.inventory.pine_log || 0; let at = null; g.on('brought', () => { at ??= s.across.n; });
    run(g, 900, () => s.across.n >= A_DAY && !s.across.load); assert.equal(s.across.n, A_DAY, `seed ${seed}`); run(g, 60); assert.equal(s.across.n, A_DAY, 'and that is enough for a day'); assert.equal(list.filter((t) => t.stump).length, A_DAY); assert.equal(standing - s.trees.filter((t) => !t.stump).length, A_DAY); assert.ok((s.inventory.pine_log || 0) >= had + A_DAY * 2); assert.equal(at, 1);
  }
  const g = over(7), s = g.state; s.across.job = 'gather'; s.across.got = { bark: 10 }; const few = s.trees.filter((t) => t.sp === 'pine' && !t.stump && t.stage >= 3); few.slice(LEAVE).forEach((t) => { t.stump = 100; }); few.slice(0, LEAVE).forEach((t) => { t.mark = 1; }); run(g, 200); assert.equal(few.slice(0, LEAVE).filter((t) => t.stump).length, 0); assert.match(g.across.line(g.across.v), /hardly any/);
});
test('nobody is in two places: an errand starts at the camp and goes over the bridge', () => {
  const g = start(), s = g.state, note = { patron: 'tobben' }; s.buildings.push({ id: 991, type: 'notice_board', x: g.terrain.start.x + 2, z: g.terrain.start.z + 2, rot: 0, mat: 'pine' }); g.indexBuilding(s.buildings.at(-1)); run(g, 2);
  assert.equal(g.visitors.call(note), false, 'not before there is a bridge'); bridge(g); s.time.t = 0.3; run(g, 120, () => s.across.over); run(g, 40);
  if (g.visitors.call(note)) { run(g, 1); assert.equal(g.across.v, null); assert.equal(g.visitors.people().filter((v) => v.patron === 'tobben').length, 1); g.visitors.now = null; run(g, 1); assert.ok(g.across.v); } else assert.fail('there is a way');
});
test('a bridge back to your own side is not a way over: they say so, and the light leads to one that is', () => {
  const g = start(12345), s = g.state, at = findSpot(g, 'bridge', 0); assert.equal(leadsAcross(g, ...at, 0), false); s.known.bridge = true; for (const [k, n] of Object.entries(buildingCost(BUILDING_BY_ID.bridge, 'pine'))) s.inventory[k] = (s.inventory[k] || 0) + 2 * n;
  assert.ok(place(g, 'bridge', ...at, 0, 'pine').ok); run(g, 30); assert.ok(!s.across.over); g.across.line(g.across.v); assert.match(g.across.line(g.across.v), /your own side/);
  for (const q of GOALS) { if (q.id === 'g_tobben') break; s.goalsDone[q.id] = 1; } assert.equal(g.currentGoal().id, 'g_tobben'); assert.equal(guideFor(g).dock, 'build'); bridge(g); assert.notEqual(run(g, 120, () => s.across.over), null); assert.equal(guideFor(g).tree?.patron, 'tobben');
});
test('a tree before the landing is not a bridge that leads astray: the light is on the tree', () => {
  const g = start(12), s = g.state, b = bridge(g), W = g.terrain.W; s.time.t = 0.3; const own = new Set(tilesOf(BUILDING_BY_ID.bridge, b.x, b.z, b.rot).map(([x, z]) => z * W + x)); let id = 80000;
  // Oaks on every tile beside the bridge's far end.
  for (const i of own) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i % W + dx, z = Math.floor(i / W) + dz; if (!own.has(z * W + x) && g.walkable(x, z) && g.terrain.region[z * W + x] === 1) addTree(g, { id: id++, sp: 'pine', x, z, stage: 3, g: 0, stump: false }); }
  for (const q of GOALS) { if (q.id === 'g_tobben') break; s.goalsDone[q.id] = 1; } run(g, 10); assert.ok(!s.across.over); assert.ok(g.across.shut); assert.ok(!g.across.stray); g.across.line(g.across.v); assert.match(g.across.line(g.across.v), /a tree right in front/);
  s.player.x = b.x + 0.5; s.player.z = b.z + 0.5; assert.equal(guideFor(g).dock, null); const lit = guideFor(g).tree; assert.equal(lit.sp, 'pine'); assert.ok(lit.id >= 80000);
  // Even if nobody fells it, and however often one taps them, they come in the end.
  const again = new Game(deserialize(serialize(s)), { dayLength: 720 }); again.visitors = new Visitors(again); again.state.time.t = 0.3; again.state.player.x = g.terrain.start.x + 0.5; again.state.player.z = g.terrain.start.z + 0.5; assert.notEqual(run(again, 120, () => { again.across.v.talk = 9; return again.state.across.over; }), null);
  // And whoever stands beside them has met them, trunk or no trunk.
  s.player.x = g.across.v.x + 1; s.player.z = g.across.v.z; assert.notEqual(run(g, 5, () => s.across.over), null);
});
test('before the bridge, notes come from somebody who can get here', () => {
  const g = start(), s = g.state; for (const k of ['pine_plank', 'pine_log', 'cord']) s.seen[k] = 1; for (let i = 0; i < 30; i++) { s.commissions.seq = i; assert.notEqual(draftNote(g).patron, 'tobben'); }
});
test('a load is not lost, a bridge may be taken down, and old saves are met with a visit', () => {
  const g = over(7), s = g.state; s.across.load = ['oak', 3]; const back = new Game(deserialize(serialize(s)), { dayLength: 720 }), had = back.state.inventory.oak_log || 0; back.visitors = new Visitors(back); run(back, 2); assert.equal(back.state.inventory.oak_log, had + 3); assert.ok(!back.state.across.load);
  const b = s.buildings.find((q) => q.type === 'bridge'); g.unindexBuilding(b); s.buildings.splice(s.buildings.indexOf(b), 1); mark(g, 3); g.across.v.x = s.player.x; run(g, 200); assert.ok(g.across.v); assert.ok(s.across.over);
  const old = start(9); bridge(old); const o = JSON.parse(serialize(old.state)); delete o.across; const again = new Game(deserialize(JSON.stringify(o)), { dayLength: 720 }); again.visitors = new Visitors(again); assert.ok(again.state.across, 'a camp is found beside a bridge that is there'); assert.notEqual(run(again, 150, () => again.state.across.over), null);
});
test('the step for marking passes by itself when one has gone on, and strange saves are no trouble', () => {
  const goal = GOALS.find((q) => q.id === 'g_tobben'), g = start(), s = g.state, told = []; g.on('goal', (e) => told.push(e.goal.id)); s.poi.workshop_ruin = 1; g.checkGoals(); assert.ok(s.goalsDone.g_tobben); assert.ok(!told.includes('g_tobben')); assert.equal(goal.check({ trees: [] }), false);
  for (const bad of [null, 3, [], {}, { at: [1], stand: [2, 2], end: [1, 1] }]) assert.equal(readAcross(bad), null); const odd = readAcross({ at: [1, 2], stand: [2, 2], end: [3, 3], by: 'x', load: ['zip', 2], n: -4, over: 'yes' }); assert.deepEqual([odd.by, odd.load, odd.n, odd.over], [undefined, undefined, 0, 0]); assert.equal(campTouches({ folk: { who: {} } }).length, 0);
});
