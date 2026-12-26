// "How it went", and being built in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, run } from './helpers.js';
import { readDiary, sitDown, summary } from '../src/systems/diary.js';
import { serialize, deserialize } from '../src/core/state.js';
import { GOALS } from '../src/data/goals.js';
import { wayOut } from '../src/systems/shutin.js';
import { place, demolish } from '../src/systems/construction.js';
import { placeModule, removeModule } from '../src/systems/modules.js';
import { removeTree } from '../src/systems/forest.js';

test('how it went: sittings, days, goals and no names', () => {
  const g = newGame(), s = g.state; s.forestName = 'Secret Woods'; s.forester = 'Alma';
  sitDown(s, 0, new Date(2026, 11, 1, 20)); sitDown(s, 60, new Date(2026, 11, 1, 21)); sitDown(s, 7200, new Date(2026, 11, 1, 23)); sitDown(s, 40000, new Date(2026, 11, 2, 9));
  assert.deepEqual([s.diary.sittings, s.diary.days], [3, 2]);
  g.visitPoi('old_cabin'); run(g, 90); s.stats.felled.pine = 1; run(g, 2); assert.ok(Math.abs(s.diary.at.g_fell_pine - 91) < 3);
  run(g, 600, 5); const t = summary(g, { version: '9.9', errors: 2 });
  assert.match(t, /Played 12 minutes in 3 sittings, on 2 days/); assert.match(t, new RegExp(`Goals: 2 of ${GOALS.length}. Now: See what the brambles hide`));
  assert.match(t, /Longest between goals: 10 min, and still at “See what the brambles hide”/); assert.match(t, /1 tree felled/); assert.match(t, /Fell a pine for a bench 1.5/); assert.match(t, /Errors: 2/);
  assert.ok(!/Secret|Alma|2026/.test(t), 'nothing personal');
  const back = deserialize(serialize(s)); assert.deepEqual(back.diary, s.diary);
  const old = JSON.parse(serialize(s)); delete old.diary; const o = deserialize(JSON.stringify(old)); assert.equal(o.diary.t, 0);
  assert.deepEqual(readDiary({ t: 'x', at: { constructor: 1, g_fell_pine: -1, g_oak: 4 } }).at, { g_oak: 4 });
});

function clearing() {
  const g = newGame(), s = g.state, { x, z } = g.terrain.start;
  for (const t of [...s.trees]) if (Math.hypot(t.x - x, t.z - z) < 7) removeTree(g, t);
  Object.assign(s.inventory, { branch: 400, bark: 200, resin: 100, pine_plank: 300, pine_beam: 50, cord: 20 }); s.player.x = x + 0.5; s.player.z = z + 0.5;
  for (const k of ['torch', 'woodpile', 'm_floor', 'm_wall']) s.known[k] = true;
  return [g, x, z];
}
test('a ring of torches: one of them is the way out, and the cheapest thing at that', () => {
  const [g, x, z] = clearing(); assert.equal(wayOut(g), null);
  const ring = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [dx, dz] of ring) assert.ok(place(g, dx === 1 ? 'woodpile' : 'torch', x + dx, z + dz, 0).ok);
  const o = wayOut(g); assert.equal(o.building.type, 'torch'); demolish(g, o.building.id); assert.equal(wayOut(g), null, 'and one is out');
});
test('one climbs over what stands in the yard, but not through walls', () => {
  const [g, x, z] = clearing(), out = [[x + 5, z]];
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) assert.ok(place(g, 'torch', x + dx, z + dz, 0).ok);
  assert.equal(g.path(x + 0.5, z + 0.5, out), null); assert.ok(g.climb(x + 0.5, z + 0.5, out).length > 2);
  const [h, a, b] = clearing(); assert.ok(placeModule(h, 'm_floor', a, b, 0, 'pine').ok);
  for (const side of [0, 1, 2, 3]) assert.ok(placeModule(h, 'm_wall', a, b, side, 'pine').ok);
  assert.equal(h.climb(a + 0.5, b + 0.5, [[a + 5, b]]), null, 'walls stay walls');
});
test('two rings: one thing at a time, until one is out', () => {
  const [g, x, z] = clearing(); let n = 0;
  for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (dx || dz) if (place(g, 'torch', x + dx, z + dz, 0).ok) n++;
  assert.equal(n, 24); let taken = 0; for (let o; (o = wayOut(g)); taken++) demolish(g, o.building.id); assert.equal(taken, 2);
});
test('a room without a door', () => {
  const [g, x, z] = clearing(), s = g.state;
  assert.ok(placeModule(g, 'm_floor', x, z, 0, 'pine').ok);
  for (const side of [0, 1, 2, 3]) { const r = placeModule(g, 'm_wall', x, z, side, 'pine'); assert.ok(r.ok, r.reason); }
  const o = wayOut(g); assert.ok(o?.module, 'a wall'); assert.ok(removeModule(g, o.module.id).ok); assert.equal(wayOut(g), null);
  s.player.lv = 1; assert.equal(wayOut(g), null, 'upstairs is another matter');
});
