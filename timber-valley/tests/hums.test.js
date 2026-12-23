// The tune of the brook, hummed by others, each in their own way.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, run } from './helpers.js';
import { TILE } from '../src/core/worldgen.js';
import { openSpring, readBrook, wayToLake, dig, chime } from '../src/systems/brook.js';
import { HUMMERS, LEAST, LONGEST } from '../src/data/hums.js';
import { STRINGS } from '../src/data/strings.js';
import { tuneOf, runOf, twist, hears, pass, curious, humWord, hum, tunesOf, hangTune, readHums, sameTune } from '../src/systems/hums.js';

function brook(seed = 7, notes = [4, 2, 5, 3]) {
  const g = newGame(seed), s = g.state, p = s.player, o = { id: s.nextId++, type: 'cabin', x: Math.floor(p.x) - 4, z: Math.floor(p.z), rot: 0, mat: 'pine', day: 0 }; s.buildings.push(o); g.index.buildings.set(o.z * g.terrain.W + o.x, o);
  assert.ok(openSpring(g)); dig(g, wayToLake(g)); const way = runOf(g); assert.ok(way.length > notes.length, `${way.length} tiles`);
  notes.forEach((n, k) => chime(g, way[k], n)); return g;
}
const ids = Object.keys(HUMMERS);

test('everybody changes a tune in a way of their own, and always the same way', () => {
  const tune = [[0, 4], [1, 2], [2, 5], [1, 3], [1, 0]], all = ids.map((id) => twist(id, tune));
  all.forEach((t, k) => {
    assert.ok(!sameTune(t, tune), ids[k]); assert.deepEqual(t, twist(ids[k], tune)); assert.equal(t[0][0], 0); assert.ok(t.length >= 2 && t.length <= LONGEST + 2);
    for (const [g, n] of t) assert.ok(Number.isInteger(g) && n >= 0 && n < STRINGS.length);
    for (let j = 0; j < k; j++) assert.ok(!sameTune(t, all[j]), `${ids[k]} and ${ids[j]}`);
  });
  // However often it goes round, it stays a tune.
  let t = tune; for (let k = 0; k < 60; k++) t = twist(ids[k * 7 % ids.length], t);
  assert.ok(t.length >= 2 && t.length <= LONGEST + 2);
});

test('whoever stops by the brook takes it home, and others have it from them', () => {
  const g = brook(), s = g.state; assert.equal(tuneOf(g).length, 4); assert.equal(curious(g, 'isa'), 1);
  assert.equal(hears(g, 'isa'), 'new'); assert.equal(hears(g, 'isa'), null, 'the same again is nothing new'); assert.ok(curious(g, 'isa') < 1);
  assert.equal(pass(g, ids), 0, 'not on the same day'); let n = 0; for (let k = 0; k < 40 && Object.keys(s.hums).length < ids.length; k++) { s.time.day++; n += pass(g, ids); }
  assert.equal(Object.keys(s.hums).length, ids.length); assert.ok(n >= 4);
  for (const id of ids) if (s.hums[id].from) assert.notEqual(s.hums[id].from, id);
  for (const id of ids) { const w = humWord(g, id); assert.ok(w.length > 20 && !w.includes('{')); assert.equal(humWord(g, id), null, 'said once'); }
  assert.deepEqual(readHums(JSON.parse(JSON.stringify(s.hums))), s.hums, 'survives being saved'); assert.deepEqual(readHums({ isa: { notes: 'x' }, nobody: s.hums.isa, __proto__: null }), {});
});

test('their way of it can be hung, and they hear that it is theirs', () => {
  const g = brook(), s = g.state, mine = tuneOf(g); hears(g, 'solve'); assert.deepEqual(tunesOf(g), [], 'not before you have heard it');
  hum(g, { patron: 'solve' }); s.hums.solve.heard = true; const [t] = tunesOf(g); assert.equal(t.id, 'solve');
  const fit = hangTune(g, 'solve'); assert.ok(fit >= LEAST); assert.deepEqual(readBrook(JSON.parse(JSON.stringify(s.brook))), s.brook);
  if (fit === t.notes.length && t.notes.reduce((a, [d]) => a + d, 0) < runOf(g).length) { assert.deepEqual(tuneOf(g), t.notes); assert.equal(hears(g, 'solve'), 'mine'); assert.equal(humWord(g, 'solve'), HUMMERS.solve.mine); assert.equal(hears(g, 'solve'), null); }
  assert.equal(tunesOf(g)[0].id, 'own'); assert.ok(hangTune(g, 'own')); assert.deepEqual(tuneOf(g).map((q) => q[1]), mine.map((q) => q[1]), 'and yours is back');
  for (const i of Object.keys(s.brook.bells)) assert.notEqual(g.terrain.tiles[i], TILE.WATER);
});

test('two notes are not a tune, and without a brook nobody hums', () => {
  const g = brook(7, [1, 2]); assert.equal(hears(g, 'isa'), null); assert.equal(curious(g, 'isa'), 0);
  const h = newGame(77); assert.deepEqual(tuneOf(h), []); run(h, 60, 1); assert.deepEqual(h.state.hums, {});
});
