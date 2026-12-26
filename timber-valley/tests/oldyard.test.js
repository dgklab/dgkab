// Ember’s old yard: only in new worlds, found one at a time, and a fire of the rest.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { Game } from '../src/core/game.js';
import { serialize, deserialize } from '../src/core/state.js';
import { generateTerrain } from '../src/core/worldgen.js';
import { RUINS, PILE, OVERGROWN, STONES } from '../src/data/oldyard.js';
import { workOld, lightFire, feedFire, mayLight, burning, stageOf, costOn, oldTouches, cardOf, less, fireAt, oldOf } from '../src/systems/oldyard.js';
import { plant, plantFor, removeTree } from '../src/systems/forest.js';
import { place, canPlace } from '../src/systems/construction.js';
import { BUILDING_BY_ID, buildingCost } from '../src/data/buildings.js';
import { addItem, count } from '../src/systems/progress.js';
import { restSpot } from '../src/systems/rest.js';

const down = (g, id) => { workOld(g, id); return workOld(g, id); };
const at = (g, id) => g.terrain.yard[id];

test('there is room for the old yard in every valley, and one can walk up to all of it', () => {
  for (let seed = 1; seed <= 160; seed++) assert.ok(generateTerrain(seed * 7919, 'vale', 3).yard, `seed ${seed}`);
  for (const seed of [1, 77, 12345, 4242]) {
    const g = newGame(seed), p = g.state.player, c = g.terrain.pois.old_cabin; let last = 0;
    for (const id of ['bench', 'rack', 'saw', 'house']) { const q = at(g, id), way = g.roundabout(q.x, q.z); assert.ok(way.length, id); assert.ok(g.path(p.x, p.z, way) || g.treeInTheWay(p.x, p.z, way), `${id} in ${seed}`); last = Math.max(last, Math.hypot(q.x - c.x, q.z - c.z)); }
    assert.ok(Math.hypot(at(g, 'bench').x - c.x, at(g, 'bench').z - c.z) < 8, 'the bench lies by the cabin'); assert.ok(last < 30);
    assert.deepEqual(generateTerrain(seed, 'vale', 3).yard, g.terrain.yard, 'the same every time');
  }
});
test('a world from before stays exactly as it is', () => {
  const o = JSON.parse(serialize(newGame().state)); o.lay = 2; delete o.old; const s = deserialize(JSON.stringify(o)), g = new Game(s);
  assert.equal(s.lay, 2); assert.equal(s.old, null); assert.equal(g.terrain.yard, undefined); assert.equal(oldTouches(g).length, 0); assert.equal(s.goalsDone.g_old, 1); assert.equal(workOld(g, 'bench'), null); assert.equal(lightFire(g), null);
  const c = { x: 5, z: 5 }; assert.deepEqual(costOn(g, BUILDING_BY_ID.workbench, null, c.x, c.z, 0), buildingCost(BUILDING_BY_ID.workbench)); assert.equal(oldOf(g, 'workbench'), null);
});
test('brambles, then a ruin, then its stones: what is sound is kept and the rest is for the fire', () => {
  const g = newGame(), s = g.state, q = at(g, 'bench'); assert.equal(g.walkable(q.x, q.z), false); assert.equal(canPlace(g, 'workbench', q.x, q.z).ok, false);
  assert.ok(!cardOf(g, 'bench').line.includes('tool'), 'one does not know what it is'); const f = workOld(g, 'bench'); assert.equal(f.told, RUINS[0].found); assert.equal(g.walkable(q.x, q.z), false);
  const pine = count(s, 'pine_log'); workOld(g, 'bench'); assert.equal(count(s, 'pine_log'), pine + 2); assert.equal(s.old.pile, 3); assert.equal(workOld(g, 'bench'), null); assert.ok(g.walkable(q.x, q.z)); assert.ok(canPlace(g, 'workbench', q.x, q.z).ok);
  addItem(g, 'pine_log', 1); assert.equal(place(g, 'workbench', q.x, q.z).ok, true, 'three logs are enough on the old stones'); assert.equal(count(s, 'pine_log'), pine); assert.ok(!oldTouches(g).some((t) => t.old === 'bench'));
  assert.equal(place(g, 'workbench', q.x + 3, q.z).ok, false, 'and not elsewhere');
});
test('nobody else plants on the old stones, and a tree there takes the offer away', () => {
  const g = newGame(), s = g.state, q = at(g, 'house'); workOld(g, 'house'); workOld(g, 'house'); assert.ok(oldOf(g, 'cabin').down);
  assert.equal(plantFor(g, 'pine', q.x, q.z), null); addItem(g, 'pine_seed', 1); assert.ok(plant(g, 'pine', q.x, q.z).ok, 'but one may oneself');
  assert.equal(canPlace(g, 'cabin', q.x, q.z).ok, false); assert.equal(oldOf(g, 'cabin'), null); assert.ok(!oldTouches(g).some((t) => t.old === 'house'));
  removeTree(g, g.index.trees.get(q.z * g.terrain.W + q.x)); assert.ok(oldOf(g, 'cabin').down);
});
test('in every valley what lay there can be raised where it stood', () => {
  for (let seed = 1; seed <= 25; seed++) { const g = newGame(seed); for (const r of RUINS) { workOld(g, r.id); workOld(g, r.id); } for (const r of RUINS) assert.ok(canPlace(g, r.type, at(g, r.id).x, at(g, r.id).z).ok, `${seed} ${r.id}`); }
});
test('every ruin can be raised again as what it was, for less', () => {
  for (const r of RUINS) { const def = BUILDING_BY_ID[r.type]; assert.deepEqual(def.size, r.size, r.id); const c = buildingCost(def, def.slot?.options[0]); assert.ok(Object.entries(less(c)).every(([k, n]) => n <= c[k] && n > 0)); assert.ok(Object.values(less(c)).reduce((a, b) => a + b) < Object.values(c).reduce((a, b) => a + b)); }
});
test('the fire: only when it is dark, larger when there is more, and out in the morning', () => {
  const g = newGame(), s = g.state; down(g, 'bench'); s.time.t = 0.5; assert.equal(mayLight(s), false); assert.equal(lightFire(g), null);
  s.time.t = 0.76; assert.equal(lightFire(g), PILE.first); assert.equal(s.old.fire.n, 1); assert.equal(s.old.pile, 0); assert.ok(burning(s)); const p = s.old;
  assert.equal(restSpot(s, p.x + 1.5, p.z + 0.5)?.kind, 'fire', 'one can sit by it'); assert.deepEqual(g.visitors ? g.visitors.fires()[0] : fireAt(s), { x: p.x, z: p.z, old: true });
  s.time.day++; s.time.t = 0.1; assert.ok(burning(s), 'all night'); s.time.t = 0.3; assert.ok(!burning(s)); s.time.t = 0.8; assert.ok(!burning(s), 'and not again by itself');
  down(g, 'house'); down(g, 'saw'); lightFire(g); assert.equal(s.old.fire.n, 4); s.time.day++; s.time.t = 0.8; assert.equal(feedFire(g), null); addItem(g, 'branch', 4); assert.ok(feedFire(g)); assert.ok(lightFire(g), 'there can be a fire any evening');
});
test('it is all there again after saving', () => {
  const g = newGame(), s = g.state; down(g, 'bench'); workOld(g, 'rack'); s.time.t = 0.8; lightFire(g); const b = deserialize(serialize(s)); assert.deepEqual(b.old, s.old); assert.equal(stageOf(b, 'rack'), 1);
  assert.deepEqual(deserialize(JSON.stringify({ ...JSON.parse(serialize(s)), old: { at: { bench: 'x', house: 99 }, pile: -4, fire: 7 } })).old, { at: { house: 2 }, x: s.old.x, z: s.old.z, pile: 0, fire: null, fires: 0 });
});
test('nothing says how many there are, and every find is short', () => {
  for (const t of [...RUINS.flatMap((r) => [r.name, r.found, r.told]), ...Object.values(OVERGROWN).filter((x) => typeof x === 'string'), STONES.line, ...PILE.burns, PILE.first.told]) { assert.ok(!/\b(one|two|three|four|five|all|another|last) (more|of them|ruins?|left)\b|\d/i.test(t), t); assert.ok(t.length < 130, t); }
});
