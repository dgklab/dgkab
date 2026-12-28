// The first supper at Ember's cabin (systems/supper.js), in new worlds only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { Game } from '../src/core/game.js';
import { serialize, deserialize } from '../src/core/state.js';
import { Visitors } from '../src/systems/visitors.js';
import { place, canPlace, leadsAcross } from '../src/systems/construction.js';
import { BUILDING_BY_ID, buildingCost } from '../src/data/buildings.js';
import { nearestSpot } from '../src/systems/spots.js';
import { placeText } from '../src/systems/ember.js';
import { chronicle } from '../src/systems/chronicle.js';
import { awaited, guestOf, haveSupper, ready, readSupper, seated, setTable, supperCard, supperNow, supperTouches, tableOf } from '../src/systems/supper.js';
import { SUPPER, NOTE } from '../src/data/supper.js';
import { makeTree } from '../src/core/worldgen.js';
import { LEGEND, truthOf } from '../src/data/legend.js';
import { HEDVIG, aboutHedvig, hedvigSays, isDue } from '../src/data/hedvig.js';
import { GOALS } from '../src/data/goals.js';

// The evening before it: a bridge, Tobben over it, a neighbour, a fire in the hearth.
function world(seed = 12345, who = 'isa') {
  const g = newGame(seed), s = g.state; g.visitPoi('old_cabin');
  s.known.bridge = s.known[`home_${who}`] = true; for (const b of ['bridge', `home_${who}`]) for (const [k, n] of Object.entries(buildingCost(BUILDING_BY_ID[b], 'pine'))) s.inventory[k] = (s.inventory[k] || 0) + n;
  const b = nearestSpot((x, z, r) => canPlace(g, 'bridge', x, z, r).ok && leadsAcross(g, x, z, r), ...s.across.end, [0, 1], 60); assert.ok(place(g, 'bridge', b.x, b.z, b.rot, 'pine').ok);
  { const c = g.terrain.pois.old_cabin, m = { w: 0, day: 0 }; s.mend = { x: c.x, z: c.z, roof: m, lamp: m, lit: 1, door: m, hearth: m }; } s.goalsDone.g_roof = 1; s.across.met = 1; s.across.over = 1;
  g.visitors = new Visitors(g); return g;
}
function neighbour(g, who = 'isa') { g.state.folk.next = who; const c = g.terrain.pois.old_cabin, q = nearestSpot((x, z, r) => canPlace(g, `home_${who}`, x, z, r).ok, c.x + 5, c.z + 5, [0, 1, 2, 3], 60); const r = place(g, `home_${who}`, q.x, q.z, q.rot, 'pine'); assert.ok(r.ok, r.reason);  assert.ok(g.state.folk.who[who]); }
const go = (g, sec, until = () => false) => { for (let i = 0; i < sec * 2 && !until(); i++) g.update(0.5); return until(); };

test('a world from before has no supper to come, and nothing in it has changed', () => {
  const o = JSON.parse(serialize(newGame().state)); delete o.supper; const s = deserialize(JSON.stringify(o));
  assert.equal(s.supper, null); assert.equal(s.goalsDone.g_supper, 1); assert.ok(GOALS.find((q) => q.id === 'g_supper').check(s)); assert.ok(!awaited(s) && !supperNow(s)); assert.deepEqual(supperTouches(new Game(s)), []);
  for (const c of LEGEND) assert.equal(truthOf(s, c), c.truth); assert.equal(aboutHedvig(s), HEDVIG.about);
  s.hedvig = { n: 1, day: 3 }; assert.match(hedvigSays(s, 2).line, /You remember the second cup/); s.hedvig.n = 0; s.legend.you = 1; s.time.day = 4; assert.ok(isDue(s)); s.hedvig = { n: 1, day: 4 }; s.time.day = 5; assert.ok(!isDue(s));
  assert.deepEqual([readSupper(undefined), readSupper([]), readSupper('x'), readSupper({}), readSupper({ at: [3, 4], day: 2, told: true, junk: 1 }), readSupper({ at: [1.5, 2], day: -1 })], [null, null, null, {}, { at: [3, 4], day: 2, told: 1 }, {}]);
});
test('nobody else writes before the three have eaten, and Tobben is not among the first letters', () => {
  const g = world(), s = g.state; s.goalsDone.g_cabin = 1; s.folk.wait = 0; go(g, 12, () => s.folk.offer.length > 0); assert.equal(s.folk.offer.length, 3); assert.ok(!s.folk.offer.includes('tobben'));
  assert.ok(!awaited(s)); s.folk.offer = []; neighbour(g); assert.ok(awaited(s)); assert.equal(guestOf(s), 'isa'); s.time.t = 0.3; s.folk.wait = 0; go(g, 60); assert.equal(s.folk.offer.length, 0, 'the post waits');
});
for (const [seed, who] of [[12345, 'isa'], [777, 'solve'], [31337, 'raskin'], [12, 'halvard']]) test(`both come to the table, whoever it is (seed ${seed}, ${who})`, () => {
  const g = world(seed, who), s = g.state; neighbour(g, who); const heard = []; g.on('table', () => heard.push('table')); g.on('supper', (e) => heard.push(e.with));
  s.time.t = 0.6; go(g, 5); assert.equal(tableOf(s), null); assert.equal(s.supper.at, undefined, 'nothing by day');
  s.time.t = 0.721; assert.ok(go(g, 140, () => ready(g)), `only ${seated(g).map((v) => v.patron)}`); assert.deepEqual(heard, ['table']);
  assert.ok(g.path(g.terrain.start.x, g.terrain.start.z, [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([a, b]) => [s.supper.at[0] + a, s.supper.at[1] + b]).filter(([a, b]) => g.walkable(a, b))), 'and one can walk there');
  const [v, w] = seated(g); assert.ok(Math.hypot(v.x - w.x, v.z - w.z) > 0.7, 'not on top of each other');
  let step = 0, said = []; for (let c; (c = supperCard(g, step)).do;) { said.push(c.by ?? c.name); step = +c.do[0]; if (step === 4) break; }
  assert.deepEqual(said, [SUPPER.name, 'tobben', who, NOTE.title]);
  assert.ok(!/ribbon round the cup/.test(JSON.stringify(placeText(s, 'old_cabin'))), 'the note is not known before');
  assert.ok(haveSupper(g)); assert.ok(!haveSupper(g), 'once'); assert.deepEqual(heard, ['table', who]); assert.equal(s.supper.day, s.time.day + 1);
  assert.equal(supperCard(g).do, null); go(g, 6); assert.equal(seated(g).length, 2, 'nobody gets up because you are done');
  assert.ok(chronicle(s).some((c) => c.lines.some((l) => /three bowls/.test(l))));
  s.time.t = 0.94; go(g, 3); assert.equal(tableOf(s), null); assert.equal(seated(g).length, 0); assert.equal(supperTouches(g).length, 1, 'the table stays'); s.time.day++; s.time.t = 0.8; go(g, 4); assert.equal(tableOf(s), null, 'only that once');
});
test('an evening missed is no loss: they come again, also after saving', () => {
  const g = world(777), s = g.state; neighbour(g); s.time.t = 0.721; assert.ok(go(g, 140, () => ready(g))); s.time.t = 0.94; go(g, 2); assert.ok(awaited(s)); assert.equal(supperCard(g).do, null);
  const back = deserialize(serialize(s)); assert.deepEqual(back.supper, s.supper); const h = new Game(back); h.visitors = new Visitors(h); h.state.time.day++; h.state.time.t = 0.721; const told = []; h.on('table', () => told.push(1));
  assert.ok(go(h, 150, () => ready(h))); assert.equal(told.length, 0, 'said only once'); assert.deepEqual(h.state.supper.at, s.supper.at);
});
// The woods can grow up round a neighbour's own door (backlog 172). Trees on every
// tile next to the `room` tiles they can reach, once the table has been carried out.
function shutIn(g, room, who = 'isa') {
  const s = g.state, W = g.terrain.W, next = ([x, z]) => [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]]; s.time.t = 0.4;
  const v = g.folk.list.find((p) => p.patron === who); go(g, 600, () => v.state === 'work' && !v.path.length); assert.equal(v.path.length, 0);
  s.time.t = 0.721; v.t = 9; go(g, 2); assert.ok(s.supper.at && !v.path.length);
  const inside = [[Math.floor(v.x), Math.floor(v.z)]], has = (l, q) => l.some((p) => p[0] === q[0] && p[1] === q[1]);
  for (let i = 0; i < inside.length && inside.length < room; i++) for (const q of next(inside[i])) if (inside.length < room && g.walkable(...q) && !has(inside, q)) inside.push(q);
  const trees = []; for (const p of inside) for (const [x, z] of next(p)) if (!has(inside, [x, z]) && (g.walkable(x, z) || g.folkTiles?.has(z * W + x)) && !g.index.trees.has(z * W + x)) { const t = makeTree(900000 + trees.length, 'pine', x, z, 4, () => 0.5); s.trees.push(t); g.index.trees.set(z * W + x, t); trees.push(t); }
  assert.ok(trees.length); return { v, trees, inside };
}
for (const room of [1, 3]) test(`a neighbour the woods have shut in still comes to the table (${room} open tiles)`, () => {
  const g = world(12), s = g.state; neighbour(g); const { v, trees, inside } = shutIn(g, room), out = [[g.terrain.start.x, g.terrain.start.z]];
  assert.equal(g.path(v.x, v.z, out), null, 'no ordinary way out'); const n = s.buildings.length;
  const bad = []; let between = false;
  assert.ok(go(g, 150, () => { const x = Math.floor(v.x), z = Math.floor(v.z), tree = g.index.trees.has(z * g.terrain.W + x); between ||= tree; if (!tree && !g.walkable(x, z) && !inside.some((p) => p[0] === x && p[1] === z)) bad.push([x, z]); return ready(g); }), `only ${seated(g).map((p) => p.patron)}`);
  assert.ok(between, 'between the trunks'); assert.deepEqual(bad, [], 'and through nothing else'); assert.ok(trees.every((t) => s.trees.includes(t) && !t.stump), 'the trees stand'); assert.equal(s.buildings.length, n);
});
test('nobody squeezes who can walk round, and only trees let one through', () => {
  const g = world(12); neighbour(g); g.state.time.t = 0.721; const v = g.folk.list.find((p) => p.patron === 'isa'); let thin = false;
  assert.ok(go(g, 140, () => { thin ||= !!v.thin; return ready(g); })); assert.ok(!thin, 'the ordinary way');
  const h = world(12); neighbour(h); const { v: w, trees } = shutIn(h, 1), W = h.terrain.W, at = new Set(trees.map((t) => t.z * W + t.x));
  // The same ring of something else, such as walls or water.
  for (const t of trees) h.index.trees.delete(t.z * W + t.x); h.walkable = ((f) => (x, z) => !at.has(z * W + x) && f.call(h, x, z))(h.walkable);
  const from = [w.x, w.z]; assert.ok(!go(h, 60, () => ready(h))); assert.deepEqual([w.x, w.z], from, 'other things still stand in the way');
});
test('something built where the table stood: it finds another place', () => {
  const g = world(), s = g.state; neighbour(g); s.time.t = 0.721; go(g, 3); const at = s.supper.at; assert.ok(at); g.buildingAt = ((f) => (x, z) => (x === at[0] && z === at[1] ? { id: 1 } : f.call(g, x, z)))(g.buildingAt);
  assert.deepEqual(supperTouches(g), []); setTable(g); assert.notDeepEqual(s.supper.at, at);
});
test('the note asks, and nobody answers before Hedvig does', () => {
  const g = newGame(), s = g.state, last = LEGEND.filter((c) => c.hush); assert.ok(last.length); const mother = /mother|aunt hedvig’s|child at the weaver’s was/i;
  for (const c of last) assert.ok(!mother.test(truthOf(s, c)), truthOf(s, c)); assert.ok(!mother.test(aboutHedvig(s))); assert.ok(!mother.test(NOTE.told) && NOTE.told.endsWith('?')); assert.ok(NOTE.told.length < 130);
  s.legend.you = 1; s.time.day = 4; assert.ok(isDue(s)); s.hedvig = { n: 1, day: 4 }; assert.ok(!isDue(s), 'not twice the same day'); const third = hedvigSays(s, 2); assert.ok(third.gift && /My mother wove/.test(third.line) && third.line.length < 175);
  s.time.day = 5; assert.ok(isDue(s), 'walked away before she had said it? She comes again'); s.hedvig = { n: 2, day: 5 }; assert.deepEqual(hedvigSays(s, 0), third);
  s.seen.second_cup = 1; s.time.day = 6; assert.ok(!isDue(s)); assert.ok(!hedvigSays(s, 0).gift); assert.equal(aboutHedvig(s), HEDVIG.about); for (const c of last) assert.ok(/said Aunt/.test(truthOf(s, c)));
  for (const l of [SUPPER.host, ...Object.values(SUPPER.guest), SUPPER.anybody, SUPPER.calls]) assert.ok(l.length < 100, l);
});
