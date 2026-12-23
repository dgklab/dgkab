import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, findSpot } from './helpers.js';
import { SETTLERS, SETTLER_IDS, ROOM, GROW_EVERY, NEXT_LETTERS, LAST, touchesOf, CARVABLE } from '../src/data/settlers.js';
import { invite, livesHere, neighbours, homeOf, placeKind, readFolk, besides } from '../src/systems/folk.js';
import { tread, overgrow, readWorn, WORN_SEEN, WORN_FULL } from '../src/systems/trodden.js';
import { place, demolish, moveBuilding, canPlace } from '../src/systems/construction.js';
import { isKnown, addItem } from '../src/systems/progress.js';
import { BUILDING_BY_ID } from '../src/data/buildings.js';
import { PEOPLE } from '../src/data/people.js';
import { Visitors, askOver, mayAsk } from '../src/systems/visitors.js';
import { serialize, deserialize } from '../src/core/state.js';
import { Game } from '../src/core/game.js';

const written = (seed = 12345) => { const g = newGame(seed); g.state.goalsDone.g_cabin = 1; g.visitors = new Visitors(g); g.update(0.1); return g; };
const rich = (g) => { for (const [k, n] of [['oak_beam', 40], ['cedar_shingle', 60], ['pine_plank', 90]]) addItem(g, k, n, 'gift'); };
function settle(g, id) {
  rich(g); g.state.folk.offer = [id]; assert.ok(invite(g, id));
  const at = findSpot(g, `home_${id}`, 0), r = place(g, `home_${id}`, at[0], at[1], 0, 'pine'); assert.ok(r.ok, r.reason);
  return r.building;
}

test('everybody who may move in is somebody we know, with a home, lines and things of their own', () => {
  for (const id of SETTLER_IDS) {
    const d = SETTLERS[id], def = BUILDING_BY_ID[d.house];
    assert.ok(PEOPLE[id], id); assert.equal(def.settler, id);
    assert.equal(d.lines.length, 3); assert.deepEqual(Object.keys(d.near).sort(), ['folk', 'open', 'water', 'woods']);
    // Something new every time, until they have what they need.
    for (let n = 1; n <= LAST[id]; n++) { const now = touchesOf(id, { n }, CARVABLE); assert.equal(new Set(now.map((t) => t.key)).size, now.length); assert.ok(now.some((t) => t.from === n) || (id === 'raskin' && n >= 2) || id === 'isa', `${id} ${n}`); }
  }
});

test('letters come when there is a home, from three people, and you may think again', () => {
  const quiet = newGame(); quiet.update(1); assert.equal(quiet.state.folk.offer.length, 0);
  const g = written(), f = g.state.folk; assert.equal(f.offer.length, 3); assert.equal(new Set(f.offer).size, 3);
  assert.ok(!invite(g, SETTLER_IDS.find((k) => !f.offer.includes(k))), 'only whoever has written');
  const [a, b] = f.offer; assert.ok(invite(g, a)); assert.ok(isKnown(g.state, BUILDING_BY_ID[`home_${a}`])); assert.ok(!isKnown(g.state, BUILDING_BY_ID[`home_${b}`]));
  invite(g, null); assert.ok(!isKnown(g.state, BUILDING_BY_ID[`home_${a}`])); assert.ok(invite(g, b));
});

test('there is room for three, and which three is up to you', () => {
  const g = written(), f = g.state.folk;
  for (let i = 0; i < ROOM; i++) {
    const id = f.offer.at(-1); settle(g, id); assert.ok(livesHere(g.state, id)); assert.equal(f.offer.length, 0);
    g.update(1); assert.equal(f.offer.length, 0, 'a while between'); f.wait = 0.5; g.update(1);
  }
  assert.equal(neighbours(g.state).length, 3); assert.equal(f.offer.length, 0, 'no more letters'); assert.equal(g.folk.list.length, 3);
  const first = new Set(); for (let seed = 1; seed < 12; seed++) first.add(written(seed).state.folk.offer.join()); assert.ok(first.size > 3, 'different people write in different valleys');
  assert.ok(NEXT_LETTERS > 0);
});

test('a home is lived in: it can be moved, never taken down', () => {
  const g = written(), b = settle(g, 'halvard');
  assert.equal(demolish(g, b.id), false); assert.ok(homeOf(g.state, 'halvard'));
  let to = null; for (let d = 1; d < 9 && !to; d++) if (canPlace(g, b.type, b.x + d, b.z, 0, b.id).ok) to = [b.x + d, b.z];
  if (to) { assert.ok(moveBuilding(g, b.id, ...to, 0).ok); g.update(0.1); assert.ok(g.folk.touches.length); }
});

for (const id of SETTLER_IDS) test(`what grows round ${id} never closes a way, and gives way itself`, () => {
  const g = written(3); settle(g, id); const W = g.terrain.W, door = besides(g, homeOf(g.state, id))[0];
  const reach = () => { const on = g.ground(); let n = 0; for (const v of on) n += v; return n; };
  g.state.player.x = door[0] + 0.5; g.state.player.z = door[1] + 0.5; const before = reach(), solid0 = g.folkTiles.size;
  for (let i = 1; i < LAST[id]; i++) g.folk.grow(id);
  assert.equal(g.state.folk.who[id].n, LAST[id]); assert.equal(g.folk.grow(id), null, 'then they have what they need');
  g.groundSeen = null; const trees = g.state.trees.filter((t) => !t.stump && t.stage >= 2).length;
  assert.ok(reach() >= before - (g.folkTiles.size - solid0) - trees * 0, 'only the tiles themselves are taken');
  assert.ok(g.folk.touches.length >= 4, `${g.folk.touches.length} things`);
  // Build where one of them stands: it finds another spot, or waits.
  const t = g.folk.touches.find((q) => q.kind === 'solid'); g.state.inventory.pine_log = 9; g.state.inventory.branch = 20;
  if (canPlace(g, 'campfire', t.x, t.z, 0).ok) { assert.ok(place(g, 'campfire', t.x, t.z, 0).ok); g.update(0.1); assert.ok(!g.folkTiles.has(t.z * W + t.x)); }
});

test('their days: at work in the morning, by the fire at dusk, in bed at night, and always somewhere one can stand', () => {
  const g = written(8); settle(g, 'isa'); settle(g, 'tobben');
  g.state.inventory.pine_log = 9; g.state.inventory.branch = 20; const h = homeOf(g.state, 'isa'); let fire = null;
  for (let r = 3; r < 9 && !fire; r++) for (let a = 0; a < 16 && !fire; a++) { const x = h.x + Math.round(Math.cos(a) * r), z = h.z + Math.round(Math.sin(a) * r); if (canPlace(g, 'campfire', x, z, 0).ok) fire = place(g, 'campfire', x, z, 0).building; }
  const seen = new Set(); g.state.time.t = 0.25; g.visitors.now = null;
  for (let i = 0; i < 9000; i++) {
    g.update(0.1);
    for (const v of g.folk.list) { seen.add(v.state); assert.ok(g.walkable(Math.floor(v.x), Math.floor(v.z)) || v.state === 'in' || v.path.length, `${v.patron} stands in something`); }
  }
  for (const k of ['home', 'work', 'in']) assert.ok(seen.has(k), k);
  if (fire) assert.ok(seen.has('sit'), 'somebody sat by the fire');
  const v = g.folk.list[0]; v.state = 'home'; const said = new Set(); for (let i = 0; i < 4; i++) said.add(g.visitors.greet(v)); assert.ok(said.size >= 3); assert.ok(said.has(SETTLERS[v.patron].near[placeKind(g, v.patron)]));
});

test('who lives here does not come by boat, and is not asked over', () => {
  const g = written(); settle(g, 'halvard'); g.state.commissions.by = { halvard: 6, isa: 6 };
  assert.ok(mayAsk(g.state, 'halvard')); assert.equal(askOver(g, 'halvard'), null); assert.ok(!g.visitors.friends().includes('halvard')); assert.ok(g.visitors.friends().includes('isa'));
});

test('while you are away a little happens, and never more than a little', () => {
  const g = written(); settle(g, 'isa'); const n = g.state.folk.who.isa.n;
  const back = g.catchUp(6 * 3600); assert.equal(g.state.folk.who.isa.n, n + 2); assert.equal(back.settled.length, 1); assert.match(back.settled[0].says, /\w/);
  assert.equal(g.catchUp(60).settled.length, 0);
  g.state.folk.who.isa.g = 0; for (let t = 0; t < GROW_EVERY + 2; t++) g.folk.update(1); assert.equal(g.state.folk.who.isa.n, n + 3);
});

test('Raskin plants trees that are yours, of kinds that grow here', () => {
  const g = written(5); settle(g, 'raskin'); const before = g.state.trees.length, kinds = new Set(g.state.trees.map((t) => t.sp));
  for (let i = 0; i < 6; i++) g.folk.grow('raskin'); const more = g.state.trees.slice(before); assert.ok(more.length >= 2); assert.ok(more.every((t) => t.planted && kinds.has(t.sp)));
});

const none = { ask: null, mw: 200, done: {}, marks: {}, feast: null, today: null, days: {}, kept: {}, tales: {}, tale: null, told: -1, work: null, works: {}, uses: {}, clear: null, what: null, play: null, trace: null, arcs: {}, arc: null, sky: null, skies: {}, door: null, note: null, did: null, noted: {} };
test('the save keeps them, and mends what it cannot read', () => {
  const g = written(); settle(g, 'solve'); for (let i = 0; i < 4; i++) g.folk.grow('solve');
  const s = deserialize(serialize(g.state)), again = new Game(s, {}); assert.deepEqual(s.folk, JSON.parse(JSON.stringify(g.state.folk)));
  assert.deepEqual(again.folk.touches.map((t) => [t.key, t.x, t.z]), g.folk.touches.map((t) => [t.key, t.x, t.z]), 'everything stands where it stood');
  assert.deepEqual(readFolk('nonsense'), { next: null, offer: [], wait: 0, who: {}, ...none });
  assert.deepEqual(readFolk({ next: 'nobody', offer: ['isa', 'x'], wait: -1, who: { x: {}, isa: { n: 'a' } } }), { next: null, offer: [], wait: 0, who: { isa: { day: 0, b: 0, n: 0, g: 0, spots: {} } }, ...none });
});

test('a path wears where people walk, and closes again', () => {
  const g = newGame(), { x, z } = g.terrain.start; let last;
  for (let i = 0; i < 40; i++) { last = tread(g, x, z, last); last = tread(g, x + 1, z, last); }
  const v = Object.values(g.state.worn); assert.equal(v.length, 2); assert.ok(v.every((n) => n > WORN_SEEN && n <= WORN_FULL));
  for (let i = 0; i < 400; i++) overgrow(g.state); assert.equal(Object.keys(g.state.worn).length, 0);
  assert.deepEqual(readWorn({ 5: 3, a: 2, 7: -1, 9: 999 }), { 5: 3, 9: WORN_FULL });
});
test('a morning brings three things at the most, with time between them, and the others keep until tomorrow', async () => {
  const { BETWEEN, A_DAY, Folk } = await import('../src/systems/folk.js'); assert.ok(BETWEEN >= 60 && A_DAY <= 3);
  const g = newGame(7), s = g.state, at = []; const home = (type, i) => { const b = { id: s.nextId++, type, x: 10 + i * 4, z: 10, rot: 0, mat: 'pine', day: 0 }; s.buildings.push(b); return b; };
  home('cabin', 0); ['solve', 'isa', 'tobben'].forEach((id, i) => { s.folk.who[id] = { day: 0, b: home(`home_${id}`, i + 1).id, n: 1, g: 0, spots: {} }; });
  s.stats.felled = { pine: 30 }; s.stats.planted = 12; s.cat = { coat: 'black', day: 1, name: 'Miso' }; s.fishing.n = 1; s.paint.last = '#93352a'; s.paint.day = 2; s.turned = [{ w: 'birch', p: '8'.repeat(16), who: 'solve', day: 1, seen: false }];
  s.pairs = [{ parts: [{ w: 'oak', p: '8'.repeat(16), by: 'you' }], day: 1, first: 1, at: 'away', as: null, seen: false }]; s.folk.done = { boats: [0, 1] };
  let t = 0; for (const k of ['stageUp', 'pairBack', 'paintedToo', 'turnedUsed', 'whatNext', 'traceUp']) g.on(k, () => at.push([s.time.day, t]));
  s.time.day = 5; g.folk ??= new Folk(g); for (; t < 720; t += 1) { s.time.t = 0.2 + t / 720 * 0.5; g.folk.update(1); }
  assert.equal(at.length, A_DAY); for (let i = 1; i < at.length; i++) assert.ok(at[i][1] - at[i - 1][1] >= BETWEEN - 1);
  s.time.day = 6; for (t = 0; t < 720; t += 1) { s.time.t = 0.2 + t / 720 * 0.5; g.folk.update(1); } assert.ok(at.length > A_DAY, 'the next morning has what was left');
});
