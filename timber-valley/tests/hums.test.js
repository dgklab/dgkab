// The tune of the brook, hummed by others, each in their own way.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, run } from './helpers.js';
import { Game } from '../src/core/game.js';
import { serialize, deserialize } from '../src/core/state.js';
import { writeInvitation, readInvitation, pictureOf, stateFrom } from '../src/systems/visits.js';
import { writeGreeting, layGreeting } from '../src/systems/greetings.js';
import { TILE } from '../src/core/worldgen.js';
import { openSpring, readBrook, wayToLake, dig, chime } from '../src/systems/brook.js';
import { HUMMERS, LEAST, LONGEST } from '../src/data/hums.js';
import { STRINGS } from '../src/data/strings.js';
import { tuneOf, runOf, twist, hears, pass, curious, humWord, hum, tunesOf, hangTune, readHums, sameTune, keepTune, MAX_TUNES } from '../src/systems/hums.js';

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

test('a brook and its tune go along with an invitation, and a tune comes back with the greeting', async () => {
  const host = brook(7, [4, 2, 5, 3]), b = host.state.brook, code = await writeInvitation(host.state, {}), { state: there } = await readInvitation(code);
  const pairs = (q) => q.links.map(([a, c]) => `${a}-${c}`).sort(); assert.deepEqual(pairs(there.brook), pairs(b)); assert.deepEqual(there.brook.bells, b.bells); assert.equal(there.brook.spring, b.spring);
  const visit = new Game(there, {}, { guest: true }); assert.deepEqual(tuneOf(visit), tuneOf(host));
  let rung = 0; visit.on('chime', ({ soft }) => { if (!soft) rung++; }); assert.ok(visit.fleet.launch()); for (let i = 0; i < 1500; i++) visit.update(0.05); assert.equal(rung, 4, 'a guest hears it from a boat'); assert.deepEqual(there.hums, {}); assert.equal(there.brook.mail, null);
  // Home with it, and once is enough.
  const home = newGame(77); assert.ok(keepTune(home.state, there.forestName, tuneOf(visit))); assert.ok(!keepTune(home.state, there.forestName, tuneOf(visit))); assert.ok(!keepTune(home.state, 'X', [[0, 1]]));
  assert.equal(tunesOf(home)[0].id, 'far0'); assert.deepEqual(deserialize(serialize(home.state)).tunes, home.state.tunes);
  for (let k = 0; k < 20; k++) keepTune(home.state, `V${k}`, [[0, k % 8], [1, 2], [2, 3]]); assert.equal(home.state.tunes.length, MAX_TUNES);
  Object.assign(there.player, { x: 30.5, z: 40.5 }); const r = layGreeting(host, writeGreeting(there, 1, 'Ängby', {}, [[0, 1], [2, 3], [1, 7]])); assert.ok(r.ok, r.reason);
  assert.deepEqual(r.stone.tune, [[0, 1], [2, 3], [1, 7]]); assert.equal(tunesOf(host).at(-1).name, 'Ängby'); assert.deepEqual(deserialize(serialize(host.state)).greetings, host.state.greetings);
  assert.ok(hangTune(host, tunesOf(host).at(-1).id)); assert.deepEqual(tuneOf(host).map((q) => q[1]), [1, 3, 7]);
});

test('a made-up brook in an invitation is left out, or as much of it as cannot be', () => {
  const g = brook(7), pic = JSON.parse(JSON.stringify(pictureOf(g.state, {}))), at = (br) => stateFrom({ ...pic, br }).brook, [sp, links, bells] = pic.br;
  for (const br of [5, [], ['a'], [-4, [], []], [1e9, [], []], [sp + 0.5, [], []], [0, links, bells]]) assert.equal(at(br), null, JSON.stringify(br).slice(0, 40));
  assert.deepEqual(at([sp, 'x', {}]).links, []); assert.deepEqual(at([sp, [NaN, -1, 1e12, 'q', links[3]], [sp, 2, 7, 99]]), { ...at([sp, [], []]) }, 'nothing hangs loose');
  assert.equal(at([sp, [...links, ...links, ...links], bells]).links.length, links.length, 'and nothing twice'); const more = Array.from({ length: 4000 }, (_, k) => k); assert.equal(at([sp, more, more]).links.length, 0);
});
