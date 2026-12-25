// Ember's cabin is mended one thing at a time (systems/ember.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { mend, nextMend, lightSeen, readMend, waitsForDark, placeText, EMBER } from '../src/systems/ember.js';
import { MENDS } from '../src/data/ember.js';
import { ITEM_BY_ID } from '../src/data/items.js';
import { heartOf, namesOf } from '../src/systems/yards.js';
import { generateTerrain, generateTrees } from '../src/core/worldgen.js';
import { serialize, deserialize } from '../src/core/state.js';
import { Game } from '../src/core/game.js';

const give = (g, cost) => { for (const [id, n] of Object.entries(cost)) g.state.inventory[id] = (g.state.inventory[id] || 0) + n; };
const all = (g, ways = [0, 0, 0]) => { g.visitPoi('old_cabin'); MENDS.filter((m) => m.id !== 'lamp').forEach((m, i) => { if (m.id === 'door') { give(g, MENDS[1].ways[0].cost); assert.ok(mend(g, 0)); assert.ok(g.state.mend.lamp); } give(g, m.ways[ways[i]].cost); assert.ok(mend(g, ways[i]), m.id); if (m.id === 'door') { g.state.time.t = 0.85; assert.ok(lightSeen(g)); } }); return g; };

test('nothing is asked before the cabin is found, and then one thing at a time', () => {
  const g = newGame(), s = g.state; assert.equal(nextMend(s), null);
  g.visitPoi('old_cabin'); assert.equal(nextMend(s).id, 'roof'); assert.ok(!s.inventory.old_axe_head, 'the axe head lies under the roof');
  assert.equal(mend(g, 0), null, 'not without planks'); assert.equal(s.mend, null);
  give(g, MENDS[0].ways[1].cost); const logs = s.inventory.pine_log; assert.ok(mend(g, 1)); assert.equal(s.inventory.pine_log || 0, logs - 2); assert.equal(s.inventory.old_axe_head, 1);
  assert.equal(nextMend(s).id, 'lamp'); assert.equal(mend(g, 7), null);
});
test('the light in the window is seen the first evening, by whoever is there; then the hearth is next', () => {
  const g = newGame(), s = g.state; g.visitPoi('old_cabin'); for (const i of [0, 1]) { give(g, MENDS[i].ways[0].cost); mend(g, 0); }
  s.time.t = 0.5; assert.ok(waitsForDark(s), 'a lamp will do'); assert.equal(nextMend(s).id, 'door'); assert.equal(lightSeen(g), null);
  s.time.t = 0.85; assert.equal(lightSeen(g).by, 'far'); assert.equal(lightSeen(g), null, 'once'); give(g, MENDS[2].ways[0].cost); assert.ok(mend(g, 0)); assert.equal(nextMend(s).id, 'hearth');
  const h = newGame(); h.visitPoi('old_cabin'); for (const i of [0, 1]) { give(h, MENDS[i].ways[0].cost); mend(h, 0); } h.state.across.over = true; h.state.time.t = 0.85; assert.equal(lightSeen(h).by, 'tobben');
});
test('with a fire in it the cabin is the heart of a homestead, and the first cabin one builds changes nothing about that', () => {
  const g = all(newGame()), s = g.state; assert.equal(s.yards.home.b, EMBER); const h = heartOf(s, 'home'); assert.ok(h.ember && h.type === 'cabin'); assert.ok(namesOf(g, 'home').ember);
  const back = deserialize(serialize(s)); assert.deepEqual(back.mend, s.mend); assert.equal(heartOf(back, 'home').id, EMBER); assert.equal(placeText(back, 'old_cabin').found.length, 4);
});
test('a world from before finds only what it has not got, and its cabin has not moved', () => {
  const now = newGame(), o = JSON.parse(serialize(now.state)); delete o.lay; delete o.mend; o.poi.old_cabin = { day: 0 }; o.seen.old_axe_head = 1; o.inventory.felling_axe = 1;
  const s = deserialize(JSON.stringify(o)), g = new Game(s); assert.equal(s.lay, 1); assert.equal(s.goalsDone.g_roof, 1, 'the tools are found');
  assert.deepEqual(g.terrain.pois.old_cabin, generateTerrain(s.seed).pois.old_cabin);
  assert.equal(nextMend(s).ask, MENDS[0].known.ask); give(g, MENDS[0].ways[0].cost); assert.ok(mend(g, 0)); assert.ok(!s.inventory.old_axe_head, 'no second axe head'); assert.equal(placeText(s, 'old_cabin').found[0], MENDS[0].known.told); assert.equal(deserialize(serialize(s)).mend.roof.had, 1);
});
test('in new worlds the cabin stands a short walk away, clear of the great oak and of the water', () => {
  for (let seed = 1; seed < 40; seed++) {
    const t = generateTerrain(seed * 7919, 'vale', 2), c = t.pois.old_cabin, d = Math.hypot(c.x - t.start.x, c.z - t.start.z), was = generateTerrain(seed * 7919).pois;
    assert.ok(d > 8.5 && d < 13, `${seed}: ${d}`); assert.ok(Math.hypot(c.x - 27, c.z - 31) > 9); assert.equal(t.region[c.z * t.W + c.x], 0, `${seed}: on this side`);
    for (const k of Object.keys(was)) if (k !== 'old_cabin') assert.deepEqual(t.pois[k], was[k], 'nothing else has moved');
  }
  const n = (lay) => generateTrees(generateTerrain(5, 'vale', lay), 5).trees.length; assert.ok(Math.abs(n(2) - n(1)) < 40, 'as much of a forest as before');
});
test('what cannot be read is a ruin again; the texts are short, and the costs are things there are', () => {
  for (const bad of [null, 3, 'x', [], {}, { x: 1 }, { x: 1, z: 2 }, { x: 1, z: 2, roof: { w: 9 } }, { x: 1, z: 2, door: { w: 0 } }]) assert.equal(readMend(bad), null);
  assert.deepEqual(readMend({ x: 1, z: 2, roof: { w: 1, day: 3 }, hearth: { w: 0 }, lit: 4 }), { x: 1, z: 2, roof: { w: 1, day: 3 } });
  for (const m of MENDS) { assert.equal(m.ways.length, m.id === 'lamp' ? 1 : 2); assert.ok(m.ask.length < 100 && m.told.length < 150, m.id); for (const w of m.ways) { assert.ok(w.say.length <= 28, w.say); for (const id of Object.keys(w.cost)) assert.ok(ITEM_BY_ID[id], id); } }
});
