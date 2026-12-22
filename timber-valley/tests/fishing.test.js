// Fishing: patience, and nothing to lose.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { Game } from '../src/core/game.js';
import { serialize, deserialize } from '../src/core/state.js';
import { travelTo } from '../src/systems/travel.js';
import { Fishing, canFish, fishingSpot, waterAt, fishHere, readFishing, BITE, SHOW, LETTER_EVERY } from '../src/systems/fishing.js';
import { FISH, LETTERS } from '../src/data/fish.js';
import { addItem } from '../src/systems/progress.js';
import { nearby } from '../src/systems/nearby.js';
import { mulberry32 } from '../src/core/rng.js';

const at = (place, seed = 12345) => { const g = newGame(seed); if (place !== 'vale') { g.state.poi.alpine_landing = 1; travelTo(g.state, place); } const h = place === 'vale' ? g : new Game(g.state, g.settings); addItem(h, 'fishing_rod', 1); return h; };
const waters = (g) => { const t = g.terrain, out = {}; for (let z = 0; z < t.H; z++) for (let x = 0; x < t.W; x++) { const w = waterAt(g, x, z); if (w) (out[w] ??= []).push([x, z]); } return out; };

test('every fish can be met somewhere, and every water has fish all year round', () => {
  const met = new Set();
  for (const place of ['vale', 'alpine', 'meadow']) {
    const g = at(place), here = waters(g);
    for (const w of ['river', 'mere', 'sea']) assert.ok(here[w]?.length > 10, `${place}: ${w}`);
    for (const w of Object.keys(here)) for (let day = 0; day < 12; day += 3) for (const t of [0.5, 0.95]) {
      Object.assign(g.state.time, { day, t });
      const pool = fishHere(g, w);
      assert.ok(pool.length >= 1, `${place}, ${w}, day ${day}, ${t}`);
      if (here[w].some(([x, z]) => fishingSpot(g, x, z))) pool.forEach((f) => met.add(f.id));
    }
  }
  assert.deepEqual(FISH.map((f) => f.id).filter((id) => !met.has(id)), []);
});

test('there is a place to sit by the water, and the float lands in it', () => {
  for (const place of ['vale', 'alpine', 'meadow']) for (const seed of [1, 7, 12345]) {
    const g = at(place, seed); let found = 0;
    for (const list of Object.values(waters(g))) for (const [x, z] of list.filter((_, i) => i % 97 === 0)) {
      const s = fishingSpot(g, x, z); if (!s) continue; found++;
      assert.ok(g.walkable(...s.stand)); assert.deepEqual(s.path.at(-1).slice(0, 2), s.stand);
      assert.ok(waterAt(g, Math.floor(s.float[0]), Math.floor(s.float[1])), 'the float is on water');
    }
    assert.ok(found >= 3, `${place} ${seed}: ${found}`);
  }
});

test('with or without a tap a fish comes up, and a tap in time gives the longer one', () => {
  const mean = {};
  for (const tap of [true, false]) {
    const g = at('vale'), w = waters(g).mere[5], f = new Fishing(g, [w[0] + 0.5, w[1] + 0.5], mulberry32(4)); let sum = 0, n = 0, bites = 0;
    g.on('bite', () => bites++); g.on('caught', ({ catch: c }) => { if (c.fish) { const [lo, hi] = c.fish.cm; assert.ok(c.cm >= lo && c.cm <= hi); sum += (c.cm - lo) / (hi - lo); n++; } });
    assert.equal(f.lift(), false, 'nothing to lift yet');
    for (let t = 0; t < 4000; t += 0.1) { f.update(0.1); if (tap && f.phase === 'bite' && f.t < BITE - 0.5) assert.ok(f.lift()); }
    assert.equal(bites - (f.phase === 'bite' ? 1 : 0), n + g.state.fishing.letters); assert.ok(n > 150); mean[tap] = sum / n;
    assert.equal(g.state.fishing.letters, LETTERS.length, 'all the letters, in the end');
    assert.equal(g.state.inventory.fishing_rod, 1); assert.ok(!Object.keys(g.state.inventory).some((k) => FISH.some((q) => q.id === k)), 'all of them were let go');
    assert.ok(Object.values(g.state.fishing.kinds).every(([c, cm]) => c > 0 && cm > 0));
  }
  assert.ok(mean.true > mean.false + 0.2, JSON.stringify(mean));
});

test('letters come in order and not close together', () => {
  const g = at('vale'), w = waters(g).river[5], f = new Fishing(g, [w[0] + 0.5, w[1] + 0.5], mulberry32(9)), seen = []; let since = 0;
  g.on('caught', ({ catch: c }) => { if (c.letter) { seen.push(c.letter); assert.ok(since >= LETTER_EVERY); since = 0; } else since++; });
  for (let t = 0; t < 3000; t += 0.2) f.update(0.2);
  assert.deepEqual(seen, LETTERS.map((_, i) => i + 1)); assert.ok(SHOW > 2);
});

test('what you have met is kept, and nonsense in a save is not', () => {
  const g = at('vale'); g.state.fishing = { n: 3, kinds: { perch: [3, 31] }, letters: 2, since: 1 };
  assert.deepEqual(deserialize(serialize(g.state)).fishing, g.state.fishing);
  assert.deepEqual(readFishing('x'), { n: 0, kinds: {}, letters: 0, since: 0 });
  assert.deepEqual(readFishing({ n: -4, kinds: { perch: [1, 9999], shark: [1, 1], pike: 3 }, letters: 99 }), { n: 0, kinds: { perch: [1, 38] }, letters: 8, since: 0 });
});

test('the list around you knows the water, once you have a rod', () => {
  const g = at('vale'); const [x, z] = waters(g).river[20], s = fishingSpot(g, x, z);
  if (s) Object.assign(g.state.player, { x: s.stand[0] + 0.5, z: s.stand[1] + 0.5 });
  assert.ok(nearby(g, { limit: 99 }).some((e) => e.kind === 'water' && e.verb === 'Fish'));
  delete g.state.inventory.fishing_rod; assert.equal(canFish(g), false);
  assert.ok(!nearby(g, { limit: 99 }).some((e) => e.kind === 'water'));
});
