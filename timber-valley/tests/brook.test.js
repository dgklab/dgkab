// A spring, a brook, boats of bark and the tune they play.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { TILE } from '../src/core/worldgen.js';
import { openSpring, readBrook, wayTo, dig, fill, chime, bedOf, canDig, hasBrook, reachesLake, snapshot, restore, Fleet } from '../src/systems/brook.js';

const withCabin = (seed) => { const g = newGame(seed), s = g.state, p = s.player; const b = { id: s.nextId++, type: 'cabin', x: Math.floor(p.x) - 4, z: Math.floor(p.z), rot: 0, mat: 'pine' }; s.buildings.push(b); g.indexBuilding(b); return g; };
const lakes = (g, i) => { const W = g.terrain.W, x = i % W, z = Math.floor(i / W), out = []; g.terrain.tiles.forEach((t, q) => { if (t === TILE.WATER) out.push([Math.hypot(q % W - x, Math.floor(q / W) - z), q]); }); return out.sort((a, b) => a[0] - b[0]).map((e) => e[1]); };
const toLake = (g) => { const W = g.terrain.W; for (const q of lakes(g, g.state.brook.spring).filter((_, k) => k % 5 === 0).slice(0, 30)) { const w = wayTo(g, q % W, Math.floor(q / W)); if (w) return w; } return null; };

test('a spring opens near the cabin and can be led to the lake, in many valleys', () => {
  for (const seed of [1, 2, 3, 7, 12, 77, 777, 2024, 12345, 31337]) {
    const g = withCabin(seed); assert.ok(openSpring(g), `seed ${seed}`); assert.ok(!openSpring(g), 'only one');
    const w = toLake(g); assert.ok(w, `seed ${seed}: to the lake`); assert.equal(dig(g, w), w.length - 1); assert.ok(reachesLake(g));
    const W = g.terrain.W, x = w[1] % W, z = Math.floor(w[1] / W);
    assert.ok(hasBrook(g, x, z) && g.walkable(x, z) && g.isOccupied(x, z), 'one steps across it, and nothing is put there');
    assert.deepEqual(readBrook(JSON.parse(JSON.stringify(g.state.brook))), g.state.brook);
  }
});
test('no cabin, no spring', () => { assert.ok(!openSpring(newGame(7))); });
test('a boat plays the chimes in the order they hang, one tile to a beat', () => {
  const g = withCabin(7); openSpring(g); dig(g, toLake(g)); const b = g.state.brook, way = b.links.map((l) => l[1]);
  assert.equal(chime(g, way[0], 4), 4); chime(g, way[1], 2); chime(g, way[3], 7); assert.equal(chime(g, way[1], 2), null, 'the same again takes it down'); chime(g, way[1], 0);
  assert.equal(chime(g, b.spring, 1), null);
  const f = new Fleet(g), heard = []; let t = 0, away = 0; g.on('chime', ({ n }) => heard.push([n, t])); g.on('boatAway', () => away++);
  assert.ok(f.launch()); for (; t < 60; t += 0.05) f.update(0.05, { beat: 0.4 });
  assert.deepEqual(heard.map((e) => e[0]), [4, 0, 7]); assert.ok(Math.abs(heard[1][1] - heard[0][1] - 0.4) < 0.11); assert.ok(Math.abs(heard[2][1] - heard[1][1] - 0.8) < 0.11);
  assert.equal(away, 1); assert.equal(b.away, 1); assert.equal(f.list.length, 0, 'out on the lake and gone');
});
test('a ring goes round and round until the boat has had enough; a fork takes turns', () => {
  const g = withCabin(7); openSpring(g); const b = g.state.brook, W = g.terrain.W, s = b.spring;
  const free = (i) => canDig(g, i % W, Math.floor(i / W)).ok; assert.ok([s + 1, s + 1 + W, s + W, s - 1].every(free));
  assert.equal(dig(g, [s, s + 1, s + 1 + W, s + W, s]), 4); assert.equal(dig(g, [s, s - 1]), 1);
  const f = new Fleet(g); let rests = 0, tired = 0; g.on('boatRest', (e) => { rests++; if (e.tired) tired++; });
  f.launch(); f.launch(); for (let i = 0; i < 4000; i++) f.update(0.05); assert.equal(rests, 2); assert.ok(bedOf(b).get(s).outs.length === 2);
  assert.ok(f.turn.get(s) > 2);
});
test('filling in closes what loses its water, and can be taken back', () => {
  const g = withCabin(12); openSpring(g); dig(g, toLake(g)); const b = g.state.brook, n = b.links.length, way = b.links.map((l) => l[1]); assert.ok(n > 4);
  chime(g, way[n - 2], 3); const was = snapshot(b);
  assert.equal(fill(g, way[2]), n - 2); assert.equal(b.links.length, 2); assert.deepEqual(b.bells, {});
  restore(g, was); assert.equal(b.links.length, n); assert.equal(b.bells[way[n - 2]], 3);
  assert.equal(readBrook({ spring: 'x' }), null); assert.equal(readBrook(null), null); assert.deepEqual(readBrook({ spring: 5, links: [[1], [2, 'a'], [5, 6]], bells: { 6: 99, x: 1 } }).links, [[5, 6]]);
});
