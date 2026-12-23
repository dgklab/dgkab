// What gathers by the brook follows from how the water was led.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { openSpring, dig, chime, wayToLake, canDig } from '../src/systems/brook.js';
import { GATHERS, AT_ONCE } from '../src/data/gathers.js';
import { gathering, likes, meet, metAll } from '../src/systems/gathers.js';
import { chronicle } from '../src/systems/chronicle.js';

function start(seed = 7) { const g = newGame(seed), s = g.state, p = s.player, W = g.terrain.W, o = { id: s.nextId++, type: 'cabin', x: Math.floor(p.x) - 4, z: Math.floor(p.z), rot: 0, mat: 'pine', day: 0 }; s.buildings.push(o); g.index.buildings.set(o.z * W + o.x, o); assert.ok(openSpring(g)); return g; }
const free = (g, i) => canDig(g, i % g.terrain.W, Math.floor(i / g.terrain.W)).ok;

test('the shape decides who comes, and not before the next day', () => {
  const g = start(), s = g.state, b = s.brook, W = g.terrain.W, q = b.spring; assert.ok([q + 1, q + 1 + W, q + W, q - 1].every((i) => free(g, i)));
  for (const w of new Set(GATHERS.map((o) => o.likes))) assert.equal(likes(g, w), null, `nothing for ${w} yet`);
  dig(g, [q, q + 1]); assert.equal(likes(g, 'pool'), null, 'not on the same day'); s.time.day++; assert.equal(likes(g, 'pool').at, q + 1);
  dig(g, [q + 1, q + 1 + W, q + W, q]); dig(g, [q, q - 1]); s.time.day++;
  assert.equal(likes(g, 'ring').path.length, 4); assert.ok(likes(g, 'fork')); assert.equal(likes(g, 'pool').at, q - 1); assert.equal(likes(g, 'fall'), null);
});
test('out in the lake there is a slide, and a quiet stretch until something hangs there', () => {
  let falls = 0, quiet = 0;
  for (const seed of [1, 2, 3, 7, 12, 77, 777, 2024]) { const g = start(seed), s = g.state, w = wayToLake(g); dig(g, w); s.time.day += 3; const f = likes(g, 'fall'); if (f) { falls++; assert.ok(f.path.length > 1 && new Set(f.path).size === f.path.length); }
    if (likes(g, 'quiet')) { quiet++; w.slice(1, -1).forEach((i, k) => k % 3 === 0 && chime(g, i, 2)); assert.equal(likes(g, 'quiet'), null); } assert.equal(likes(g, 'pool'), null); assert.equal(likes(g, 'ring'), null); }
  assert.ok(falls >= 7, `${falls}`); assert.ok(quiet >= 7, `${quiet}`);
});
test('at most two at a time, new ones first, the same if one looks again; all can be met within a year', () => {
  const g = start(), s = g.state, b = s.brook, W = g.terrain.W, q = b.spring; dig(g, [q, q + 1]); dig(g, [q + 1, q + 1 + W, q + W, q]); const w = wayToLake(g); dig(g, w ?? []); const side = [q - 1, q - W, q + 2 * W, q + 2].find((i) => free(g, i)), next = { [q - 1]: q, [q - W]: q, [q + 2 * W]: q + W, [q + 2]: q + 1 }[side]; assert.ok(dig(g, [next, side]));
  const seen = new Set();
  for (let d = 2; d < 26; d++) for (let t = 0; t < 1; t += 0.04) { s.time.day = d; s.time.t = t; const now = gathering(g); assert.ok(now.length <= AT_ONCE); assert.deepEqual(gathering(g), now); for (const o of now) { if (seen.size < 9) meet(g, o.id); seen.add(o.id); } }
  for (const o of ['frog', 'ducks', 'wagtail', 'deer', 'fox']) assert.ok(seen.has(o), o);
  assert.equal(metAll(s).length, seen.size); assert.ok(chronicle(s).some((c) => c.lines.some((l) => /came to the brook/.test(l))));
});
