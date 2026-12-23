import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewState } from '../src/core/state.js';
import { Game } from '../src/core/game.js';
import { CLEAR } from '../src/data/clearing.js';
import { clearDue, nextTrees, setClear, treeToday, thin, keepsOff, clearTouches, clearWord, readClear, SHARED, THIN_LOGS } from '../src/systems/clearing.js';
import { updateMoments, question, answer } from '../src/systems/moments.js';
import { invite } from '../src/systems/folk.js';
import { canPlace, place } from '../src/systems/construction.js';
import { makeTree, TILE } from '../src/core/worldgen.js';
import { addTree } from '../src/systems/forest.js';
import { Visitors } from '../src/systems/visitors.js';

// A neighbour's house with forest all round it.
function valley(seed = 5) {
  const g = new Game(createNewState({ seed }), { dayLength: 720 }), s = g.state, st = g.terrain.start; g.visitors = new Visitors(g);
  Object.assign(s.inventory, { oak_beam: 99, cedar_shingle: 99, pine_plank: 99 });
  s.folk.offer = ['solve']; s.folk.next = null; invite(g, 'solve'); let at = null;
  for (let z = 6; z < g.terrain.H - 9; z++) for (let x = 6; x < g.terrain.W - 9; x++) { const d = Math.hypot(x - st.x, z - st.z); if ((!at || d < at[0]) && canPlace(g, 'home_solve', x, z, 0).ok) at = [d, x, z]; }
  assert.ok(place(g, 'home_solve', at[1], at[2], 0, 'pine').ok); const b = s.buildings.at(-1);
  for (let dz = -7; dz <= 9; dz++) for (let dx = -7; dx <= 9; dx++) { if ((dx + dz) % 2) continue; const x = b.x + dx, z = b.z + dz; if (g.tileAt(x, z) === TILE.GRASS && !g.isOccupied(x, z)) { const t = makeTree(s.nextId++, 'birch', x, z, 3, g.rnd); t.g = 1; addTree(g, t); } }
  s.folk.offer = []; s.folk.ask = null; s.folk.done = { a: [0, 0] }; s.folk.mw = 0; s.time.day = 1; s.time.t = 0.3; return { g, s, b };
}

test('when the forest has grown in over the houses they ask, and what you answer is what is done', () => {
  const { g, s } = valley(); assert.ok(clearDue(g)); updateMoments(g, 1); assert.equal(s.folk.ask, 'clear');
  assert.equal(question(s).ways.length, 3); const r = answer(g, 0); assert.ok(r.reply); assert.equal(s.folk.clear.way, 'light'); assert.equal(s.folk.ask, null); assert.ok(!clearDue(g));
  s.time.day += 12; assert.ok(clearDue(g)); updateMoments(g, 1e4); assert.equal(question(s).ask, CLEAR.again);
});

test('nothing that you planted is touched, and no golden tree', () => {
  const { g, s } = valley(); setClear(s, 'light'); const [a, b, c] = nextTrees(g, 'light'); a.planted = true; b.golden = true;
  assert.equal(treeToday(g), c); assert.ok(!thin(g, a) && !thin(g, b)); assert.ok(!nextTrees(g, 'light').some((t) => t.planted || t.golden));
});

test('a few trees a day, some logs for you, and no more than was asked for', () => {
  const { g, s } = valley(); setClear(s, 'few'); const had = s.inventory.birch_log ?? 0, n = CLEAR.ways[1].each; let k = 0;
  for (let t = treeToday(g); t; t = treeToday(g)) { assert.ok(thin(g, t)); k++; }
  assert.ok(k > SHARED && k <= n); assert.equal((s.inventory.birch_log ?? 0) - had, SHARED * THIN_LOGS);
  const around = nextTrees(g, 'light').length; setClear(s, 'wild'); assert.equal(treeToday(g), null); assert.ok(around > 0);
});

test('the neighbours do it themselves, and after some days one sees the house', () => {
  const { g, s } = valley(); setClear(s, 'few'); const before = nextTrees(g, 'few').length; let hand = 0; g.on('thinned', (e) => { if (e.by) hand++; });
  for (let i = 0; i < 720 * 2; i++) g.update(0.5);
  assert.ok(hand > 3, `${hand} by hand`); assert.ok(nextTrees(g, 'few').length < before / 3);
});

test('wild seeds keep off the open ground, unless it was to grow', () => {
  const { g, s, b } = valley(); setClear(s, 'light'); assert.ok(keepsOff(g, b.x + 4, b.z + 2)); assert.ok(!keepsOff(g, b.x + 30, b.z)); setClear(s, 'wild'); assert.ok(!keepsOff(g, b.x + 4, b.z + 2));
});

test('something stands there the day after, they talk about it, and all of it is kept', () => {
  const { g, s } = valley();
  for (const w of CLEAR.ways) { setClear(s, w.id); assert.equal(clearTouches(s).length, 0); assert.equal(clearWord(s, 0), null); s.time.day++; assert.ok(clearTouches(s).length >= 5); assert.ok(clearWord(s, 0)); g.folk.layout(); assert.ok(g.folk.touches.some((t) => t.clear), w.id); }
  assert.deepEqual(readClear({ clear: s.folk.clear }).clear, s.folk.clear);
  for (const v of [null, 1, 'x', { way: 'constructor' }, {}]) assert.equal(readClear({ clear: v }).clear, null);
  assert.deepEqual(readClear({ clear: { way: 'few', day: -3, n: 'x' } }).clear, { way: 'few', day: 0, on: 0, n: 0, sum: 0 });
});
