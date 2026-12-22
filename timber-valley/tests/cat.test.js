// The cat: it comes once there is a roof, and then lives its own life nearby.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { Cat, COMES_AFTER, homeOf, readCat } from '../src/systems/cat.js';
import { COATS, CAT_LINES, CAT_NAMES } from '../src/data/cat.js';
import { serialize, deserialize } from '../src/core/state.js';

function home(seed = 12345) {
  const g = newGame(seed), s = g.terrain.start, near = (o, r) => Math.abs(o.x - s.x) < r && Math.abs(o.z - s.z) < r;
  for (const t of [...g.state.trees]) if (near(t, 6)) { g.state.trees.splice(g.state.trees.indexOf(t), 1); g.index.trees.delete(t.z * g.terrain.W + t.x); }
  let id = 900; const put = (type, dx, dz) => { const b = { id: id++, type, x: s.x + dx, z: s.z + dz, rot: 0, day: 0 }; g.state.buildings.push(b); g.indexBuilding(b); return b; };
  g.cat = new Cat(g);
  return [g, put];
}
const run = (g, secs, each) => { for (let i = 0; i < secs * 10; i++) { g.state.playTime += 0.1; g.cat.update(0.1); each?.(); } };

test('no cat without a roof, and none in the first minutes', () => {
  const [g, put] = home();
  g.state.playTime = COMES_AFTER + 1; run(g, 30); assert.equal(g.state.cat, null);
  put('cabin', 2, -4); g.state.playTime = 0; run(g, 30); assert.equal(g.state.cat, null);
  g.state.playTime = COMES_AFTER; let told = 0; g.on('catCame', () => told++); run(g, 30);
  assert.ok(g.state.cat && g.cat.here); assert.equal(told, 1); assert.equal(g.state.cat.name, null);
});

test('it stays near home, never in water or walls, for an hour', () => {
  for (const seed of [12345, 7, 41]) {
    const [g, put] = home(seed); put('cabin', 2, -4); put('campfire', 2, 1); put('bench', 0, 2);
    g.state.playTime = COMES_AFTER; run(g, 1);
    const h = homeOf(g.state), poses = new Set(); let far = 0;
    run(g, 3600, () => {
      poses.add(g.cat.pose); far = Math.max(far, Math.hypot(g.cat.x - h.x, g.cat.z - h.z));
      const x = Math.floor(g.cat.x), z = Math.floor(g.cat.z), off = g.cat.pose === 'walk' && g.state.buildings.some((b) => b.type === 'bench' && b.x === x && b.z === z); // jumping down again
      if (!g.cat.h && !off) assert.ok(g.walkable(x, z), `seed ${seed}: at ${g.cat.x},${g.cat.z}`);
    });
    assert.deepEqual([...poses].sort(), ['curl', 'sit', 'walk']); assert.ok(far < 16, `${far}`);
  }
});

test('it comes and sits by whoever sits down, and goes about its day afterwards', () => {
  const [g, put] = home(); put('cabin', 2, -4);
  g.state.playTime = COMES_AFTER; run(g, 1);
  const p = g.state.player;
  g.cat.company = { kind: 'fish', x: p.x, z: p.z }; run(g, 20);
  assert.ok(Math.hypot(g.cat.x - p.x, g.cat.z - p.z) < 2.6); assert.equal(g.cat.pose, 'sit');
  assert.ok(CAT_LINES.water.includes(g.cat.stroke()));
  const at = [g.cat.x, g.cat.z]; run(g, 60); assert.deepEqual([g.cat.x, g.cat.z], at, 'it stays as long as you do');
  g.cat.company = null; run(g, 400); assert.notDeepEqual([g.cat.x, g.cat.z], at);
});

test('a name is kept, and a strange save gives no strange cat', () => {
  const [g, put] = home(); put('cabin', 2, -4); g.state.playTime = COMES_AFTER; run(g, 1);
  assert.ok(g.cat.stroke()); assert.ok(g.state.journal.cat !== undefined);
  assert.ok(!g.cat.call('   ')); assert.ok(g.cat.call(CAT_NAMES[0]));
  const back = deserialize(serialize(g.state)); assert.equal(back.cat.name, CAT_NAMES[0]); assert.ok(COATS.some((c) => c.id === back.cat.coat));
  for (const bad of [7, [], { coat: 'zebra' }, 'cat']) assert.equal(readCat(bad), null);
  assert.equal(readCat({ coat: 'tabby', name: 'x'.repeat(99) }).name.length, 20);
});

test('guests and other valleys: the cat is at home', () => {
  const [g, put] = home(); put('cabin', 2, -4); g.state.playTime = COMES_AFTER; run(g, 1);
  g.state.place = 'alpine'; run(g, 1); assert.ok(!g.cat.here); assert.equal(g.cat.stroke(), null);
});

test('a named cat gets a basket, and prefers it', () => {
  const [g, put] = home(); put('cabin', 2, -4); put('bench', 0, 2); g.state.playTime = COMES_AFTER; run(g, 30);
  assert.ok(!g.state.known.cat_basket); g.cat.call('Moss'); assert.ok(g.state.known.cat_basket);
  const b = put('cat_basket', 3, 1); let own = 0, other = 0, was = null;
  run(g, 3600, () => { const c = g.cat, now = c.pose === 'curl' ? c.up ?? c.face ?? 0 : null; if (now !== null && was === null) { if (c.up && c.own) { own++; assert.ok(Math.hypot(c.x - b.x - 0.5, c.z - b.z - 0.5) < 0.01); assert.ok(CAT_LINES.basket.includes(c.line())); } else other++; } was = now; });
  assert.ok(own > other, `${own} in the basket, ${other} elsewhere`);
});

test('guests meet the cat too, and cannot rename it', async () => {
  const { writeInvitation, readInvitation, stateFrom, pictureOf } = await import('../src/systems/visits.js'), { Game } = await import('../src/core/game.js');
  const [g, put] = home(); put('cabin', 2, -4); g.state.cat = { coat: COATS[1].id, day: 3, name: 'Moss' };
  const r = await readInvitation(await writeInvitation(g.state, {})); assert.ok(r.ok); assert.equal(r.state.cat.name, 'Moss');
  const there = new Game(r.state, {}); there.guest = true; there.cat = new Cat(there); for (let i = 0; i < 300; i++) there.cat.update(0.1);
  assert.ok(there.cat.here); assert.ok(there.cat.stroke());
  // Nobody at home but the forester: no cat turns up for the visit.
  g.state.cat = null; const none = new Game((await readInvitation(await writeInvitation(g.state, {}))).state, {}); none.guest = true; none.state.playTime = 1e5; none.cat = new Cat(none); for (let i = 0; i < 300; i++) none.cat.update(0.1);
  assert.equal(none.state.cat, null); assert.ok(!none.cat.here);
  for (const c of [7, [], ['nope', 'x'], [COATS[0].id, { a: 1 }], 'cat']) assert.doesNotThrow(() => stateFrom({ ...pictureOf(g.state, {}), c }));
});
