// Yards that grow from being used (systems/yards.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, run } from './helpers.js';
import { Game } from '../src/core/game.js';
import { place, moveBuilding, demolish, canPlace } from '../src/systems/construction.js';
import { BUILDING_BY_ID, buildingCost } from '../src/data/buildings.js';
import { YARDS, YARD_IDS, REACH } from '../src/data/yards.js';
import { readYards, yardFor, askOf, answerYard, namesOf, nameOf, whyOf, callYard, yardTouches, yardGround, heartOf, membersOf, LONGEST, favourite, lanesOf, LANE } from '../src/systems/yards.js';
import { sow, pickBed } from '../src/systems/garden.js';
import { GROW } from '../src/data/garden.js';
import { travelTo } from '../src/systems/travel.js';
import { nearby } from '../src/systems/nearby.js';
import { serialize, deserialize } from '../src/core/state.js';

const work = (g, n) => { for (let i = 0; i < n; i++) g.emit('crafted', { recipe: { id: 'saw_pine_plank' }, times: 1 }); };
function put(g, type, near = null, min = 1, max = 5) {
  const def = BUILDING_BY_ID[type], mat = def.slot?.options[0] ?? null, s = g.state; s.known[type] = true;
  for (const [id, n] of Object.entries(buildingCost(def, mat))) { s.inventory[id] = (s.inventory[id] || 0) + n; s.seen[id] = true; }
  const c = near ?? { x: g.terrain.start.x, z: g.terrain.start.z }, spots = [];
  for (let dz = -20; dz <= 20; dz++) for (let dx = -20; dx <= 20; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dz)); if (!near || (d >= min && d <= max)) spots.push([d, c.x + dx, c.z + dz]); }
  for (const [, x, z] of spots.sort((a, b) => a[0] - b[0])) if (canPlace(g, type, x, z, 0).ok) { const r = place(g, type, x, z, 0, mat); assert.ok(r.ok); return r.building; }
  throw new Error(`no room for ${type}`);
}
const day = (g) => { g.state.time.t = 0.4; g.state.playTime += 200; run(g, 8); };
const over = (g) => { g.state.across.over = 1; g.state.across.met = 1; g.state.across.logs = 4; };

test('data: every yard asks, with at least two answers, and nothing has the same name', () => {
  const names = [];
  for (const k of YARD_IDS) { const Y = YARDS[k]; for (const t of [...Y.seed, ...Y.with]) assert.ok(BUILDING_BY_ID[t], t); for (const q of Y.asks) { assert.ok(q.ways.length >= 2); for (const w of q.ways) { assert.ok(w.say.length <= 24, w.say); assert.ok(w.name.length <= LONGEST); names.push(w.name); } } }
  assert.equal(new Set(names).size, names.length); assert.equal(YARD_IDS.reduce((n, k) => n + YARDS[k].asks.length, 0), 7); for (const k of YARD_IDS) assert.ok(YARDS[k].by && YARDS[k].seen);
});

// Worn by this yard; Ember's own old paths (systems/oldyard.js) are there from the start.
const trodden = (g) => [...yardGround(g)].filter(([, [, kind]]) => kind !== 'old').map(([k]) => k);
test('one bench is enough: it grows by work, by an answer, and by somebody coming', () => {
  const g = newGame(), s = g.state, told = []; g.on('yardGrew', (e) => told.push(e.step)); g.on('yardAsks', (e) => told.push(e.ask.id));
  assert.deepEqual(s.yards, {}); const b = put(g, 'workbench'); assert.equal(s.yards.timber.step, 0); assert.equal(yardTouches(s).length, 0); assert.equal(trodden(g).length, 0);
  work(g, 3); assert.equal(s.yards.timber.step, 1); assert.ok(trodden(g).length > 4);
  work(g, 9); assert.equal(s.yards.timber.step, 1, 'alone and unanswered it stays a spot');
  day(g); assert.equal(askOf(s, 'timber').id, 'logs'); assert.ok(g.folk.touches.some((t) => t.yard && t.ask)); assert.ok(nearby(g, { reach: 60 }).some((q) => q.kind === 'yard'));
  assert.equal(answerYard(g, 'timber', 9), null); assert.ok(answerYard(g, 'timber', 0)); assert.equal(s.yards.timber.step, 2); assert.equal(askOf(s, 'timber'), null);
  day(g); assert.equal(askOf(s, 'timber'), null, 'one question a day'); s.time.day++; day(g); assert.equal(askOf(s, 'timber'), null, 'nobody has come by yet');
  over(g); day(g); assert.equal(askOf(s, 'timber').id, 'hat'); answerYard(g, 'timber', 1);
  assert.equal(s.yards.timber.step, 3); assert.deepEqual(told, [1, 'logs', 2, 'hat', 3]);
  run(g, 1); assert.ok(g.folk.touches.some((t) => t.sign)); assert.ok(whyOf(g, 'timber')); assert.equal(heartOf(s, 'timber').id, b.id);
});

test('what belongs there joins it, and nothing is lost by moving', () => {
  const g = newGame(7), s = g.state, b = put(g, 'workbench'); work(g, 6); assert.equal(s.yards.timber.step, 1);
  const rack = put(g, 'log_rack', b, 2, REACH - 1); assert.equal(s.yards.timber.step, 2); assert.equal(yardFor(s, rack).kind, 'timber'); assert.equal(membersOf(s, 'timber').length, 1);
  assert.equal(yardFor(s, { type: 'log_rack', x: b.x + REACH + 4, z: b.z, rot: 0 }), null); assert.equal(yardFor(s, { type: 'beehive', x: b.x + 2, z: b.z, rot: 0 }), null);
  const before = trodden(g); let to = null; for (let x = 4; x < g.terrain.W - 4 && !to; x++) for (let z = 4; z < g.terrain.H - 4 && !to; z++) if (Math.hypot(x - b.x, z - b.z) > 14 && canPlace(g, 'workbench', x, z, 0, b.id).ok) to = [x, z];
  assert.ok(moveBuilding(g, b.id, to[0], to[1], 0).ok); run(g, 2); assert.equal(s.yards.timber.step, 2);
  for (const t of g.folk.touches.filter((q) => q.yard)) assert.ok(Math.hypot(t.x - to[0], t.z - to[1]) < 8, `${t.key} came along`);
  assert.ok(!before.some((k) => trodden(g).includes(k)));
  demolish(g, b.id); assert.equal(yardTouches(s).length, 0); assert.equal(yardFor(s, rack), null); run(g, 5); const c = put(g, 'workbench'); assert.equal(s.yards.timber.b, c.id); assert.equal(s.yards.timber.step, 2, 'it remembers');
});

test('the homestead: mornings, a flat place in the grass, and somebody who comes', () => {
  const g = newGame(3), s = g.state; put(g, 'cabin'); assert.equal(s.yards.home.step, 0); g.emit('newDay', {}); assert.equal(s.yards.home.step, 1); g.emit('newDay', {}); day(g); day(g); // the letters come first
  assert.equal(askOf(s, 'home').id, 'flat'); answerYard(g, 'home', 1); assert.equal(s.yards.home.step, 2); s.stats.evenings = 1; g.yards.look(); assert.equal(s.yards.home.step, 3); assert.ok(nameOf(g, 'home').length > 3);
});

test('its name is true, can be another one, and two worlds seldom share it', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const g = newGame(seed), s = g.state; put(g, 'workbench'); work(g, 14); over(g); s.stats.felled = { pine: 8 }; s.yards.timber.out = true; answerYard(g, 'timber', seed % 3); s.yards.timber.out = true; answerYard(g, 'timber', seed % 2); seen.add(nameOf(g, 'timber'));
    const all = namesOf(g, 'timber'); assert.ok(Object.keys(all).length >= 4); for (const [n, why] of Object.values(all)) { assert.ok(n.length <= LONGEST, n); assert.match(why, /\.$/); }
    assert.ok(callYard(g, 'timber', { key: 'sp' })); assert.equal(nameOf(g, 'timber'), 'Pine Yard'); assert.ok(callYard(g, 'timber', { name: '  The   Old Place, and quite a lot more of it ' })); assert.ok(nameOf(g, 'timber').length <= LONGEST); assert.ok(!callYard(g, 'timber', { name: '  ' })); assert.ok(!callYard(g, 'timber', { key: 'constructor' }));
  }
  assert.ok(seen.size >= 4, [...seen].join());
});

test('kept in the save, mended when damaged, and nothing asked of older worlds', () => {
  const g = newGame(5), s = g.state; put(g, 'workbench'); work(g, 7); s.yards.timber.out = true; answerYard(g, 'timber', 2);
  const back = deserialize(serialize(s)); assert.deepEqual(back.yards, s.yards);
  assert.deepEqual(readYards(null), {}); assert.deepEqual(readYards([1]), {}); assert.deepEqual(readYards({ timber: 'x', other: { b: 1 } }), {}); assert.deepEqual(readYards({ timber: { b: 3, n: -4, step: 99, ways: [7], out: 1, name: 5, line: {} } }).timber, { b: 3, n: 0, step: 3, day: 0, ways: [], on: 0, out: true, name: null, line: null });
  const old = JSON.parse(serialize(s)); delete old.yards; old.stats.craftedTotal = 30; const h = new Game(deserialize(JSON.stringify(old)), { dayLength: 720 }); assert.equal(h.state.yards.timber.step, 1); assert.equal(h.state.yards.timber.n, 30);
});

test('a yard stays in the vale, and never shuts anybody in', () => {
  const g = newGame(9), s = g.state, b = put(g, 'workbench'); put(g, 'log_rack', b, 2, 5); work(g, 20); over(g); s.yards.timber.out = true; answerYard(g, 'timber', 1); s.yards.timber.out = true; answerYard(g, 'timber', 0); run(g, 2); assert.equal(s.yards.timber.step, 3);
  const around = [[b.x - 1, b.z], [b.x + 2, b.z], [b.x, b.z - 1], [b.x, b.z + 1]].filter(([x, z]) => g.walkable(x, z)); assert.ok(around.length); for (const [x, z] of around) assert.ok(g.path(g.terrain.start.x, g.terrain.start.z, [[x, z]]), 'to the bench');
  const was = JSON.stringify(s.yards); travelTo(s, 'alpine'); const h = new Game(s, { dayLength: 720 }); run(h, 5); assert.equal(yardTouches(s).length, 0); assert.equal(JSON.stringify(s.yards), was);
});

test('what stands there already never makes room for what comes later', () => {
  const g = newGame(12345), s = g.state, at = () => new Map(g.folk.touches.map((t) => [t.key, `${t.x},${t.z}`])); put(g, 'workbench'); work(g, 5); s.yards.timber.out = true; run(g, 1);
  let was = at(); const same = () => { g.folk.layout(); const now = at(); for (const [k, p] of was) if (now.has(k)) assert.equal(now.get(k), p, k); was = now; };
  answerYard(g, 'timber', 0); same(); over(g); s.yards.timber.out = true; same(); answerYard(g, 'timber', 0); same(); assert.equal(s.yards.timber.step, 3); assert.ok(was.has('yard:timber:sign') && was.has('yard:timber:light'));
});

test('among many houses the sign and the answers still find a place', () => {
  const g = newGame(77), s = g.state, b = put(g, 'workbench'); for (let i = 0; i < 12; i++) put(g, i % 3 ? 'log_rack' : 'bench', b, 2, 9); work(g, 20); over(g);
  s.yards.timber.out = true; answerYard(g, 'timber', 1); s.yards.timber.out = true; answerYard(g, 'timber', 1); g.folk.layout();
  const have = new Set(g.folk.touches.map((t) => t.key)); for (const t of yardTouches(s).filter((q) => q.main)) assert.ok(have.has(t.key), t.key);
});

test('a garden grows from being tended, and remembers what one likes to grow', () => {
  const g = newGame(4), s = g.state, b = put(g, 'garden_bed'); assert.equal(s.yards.garden.step, 0); assert.equal(favourite(s), null);
  sow(g, b, 'squash'); assert.equal(s.yards.garden.step, 1); assert.ok(!yardTouches(s).some((t) => t.model === 'y_self'), 'nothing sows itself before anything has been picked');
  b.grown = GROW; assert.ok(pickBed(g, b)); assert.equal(favourite(s).id, 'squash'); assert.equal(yardTouches(s).find((t) => t.model === 'y_self').opts.crop, 'squash');
  s.yards.garden.out = true; assert.ok(answerYard(g, 'garden', 0)); assert.equal(s.yards.garden.step, 2); s.yards.garden.out = true; assert.ok(answerYard(g, 'garden', 2)); assert.equal(s.yards.garden.step, 3);
  assert.ok(namesOf(g, 'garden').crop[0] === 'Squash Patch'); s.got.potatoes = 99; assert.equal(namesOf(g, 'garden').crop[0], 'Potato Patch'); assert.equal(yardFor(s, b).kind, 'garden');
  for (const [n, why] of Object.values(namesOf(g, 'garden'))) { assert.ok(n.length <= LONGEST, n); assert.match(why, /\.$/); }
});

test('the waterside: quiet mornings by the dock, a rope, and somebody’s feet', () => {
  const g = newGame(6), s = g.state, b = put(g, 'dock'); assert.equal(s.yards.shore.step, 0); g.emit('caught', { catch: {} }); assert.equal(s.yards.shore.step, 1);
  for (const w of [0, 2]) { s.yards.shore.out = true; assert.ok(answerYard(g, 'shore', w)); } assert.equal(s.yards.shore.step, 3); assert.ok(nameOf(g, 'shore')); g.folk.layout();
  const there = g.folk.touches.filter((t) => t.yard === 'shore'); assert.ok(there.some((t) => t.sign), 'its sign'); for (const t of there) assert.ok(g.walkable(t.x, t.z) || t.kind === 'solid', t.key);
  assert.ok(g.path(g.terrain.start.x, g.terrain.start.z, [[b.x, b.z], [b.x, b.z + 1], [b.x, b.z + 2]]), 'one still gets out on the dock');
  const old = JSON.parse(serialize(s)); delete old.yards; old.fishing = { n: 9, kinds: {}, letters: [], since: 0 }; const h = new Game(deserialize(JSON.stringify(old)), { dayLength: 720 }); assert.equal(h.state.yards.shore.n, 9); assert.equal(h.state.yards.shore.step, 1);
});

test('between two yards there comes a way, and it goes when one of them does', () => {
  const g = newGame(8), s = g.state, b = put(g, 'workbench'), c = put(g, 'garden_bed', b, 7, 10); assert.deepEqual(lanesOf(g), []);
  work(g, 8); sow(g, c, 'peas'); g.emit('sown', { building: c }); for (let i = 0; i < 4; i++) g.emit('sown', { building: c });
  for (const k of ['timber', 'garden']) { s.yards[k].out = true; answerYard(g, k, 0); } g.yards.look(); g.folk.layout(); const [l] = g.yards.lanes; assert.ok(l, 'a way'); assert.ok(l.tiles.every(([x, z]) => g.inside?.(x, z) ?? true));
  assert.ok([...yardGround(g).values()].some(([, k]) => k === 'lane')); assert.ok(g.folk.touches.some((t) => t.model === 'y_wayside')); assert.ok(LANE[0] < LANE[1]);
  demolish(g, c.id); assert.deepEqual(g.yards.lanes, []);
});
