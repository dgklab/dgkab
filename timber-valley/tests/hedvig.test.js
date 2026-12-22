// Aunt Hedvig comes to see for herself.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, build } from './helpers.js';
import { Visitors } from '../src/systems/visitors.js';
import { hedvigSays, isDue, seenBy, whoIs, readHedvig, CUP } from '../src/data/hedvig.js';
import { canGive } from '../src/systems/gifts.js';
import { canOffer } from '../src/systems/table.js';
import { nearby } from '../src/systems/nearby.js';
import { chronicle } from '../src/systems/chronicle.js';
import { serialize, deserialize } from '../src/core/state.js';
import { BUILDING_BY_ID, buildingCost } from '../src/data/buildings.js';

function home(seed = 12345) {
  const g = newGame(seed), s = g.state; s.known.cabin = true; s.forester = 'Alma';
  s.inventory = { ...s.inventory, ...buildingCost(BUILDING_BY_ID.cabin, 'pine') }; const cabin = build(g, 'cabin', 'pine');
  g.visitors = new Visitors(g); s.legend.letter = 0; s.time.t = 0.3;
  return [g, s, cabin];
}
const walk = (g, sec) => { for (let t = 0; t < sec; t += 0.1) g.visitors.update(0.1); };

test('she comes the day after her last letter, walks to the cabin, stays a while and rows home', () => {
  for (const seed of [12345, 7, 77]) {
    const [g, s, cabin] = home(seed); let told = 0; g.on('family', () => told++);
    walk(g, 5); assert.equal(g.visitors.now, null); s.legend.you = 0; walk(g, 5); assert.equal(g.visitors.now, null, 'not the same day');
    s.time.day = 1; walk(g, 1); const v = g.visitors.now; assert.equal(v?.patron, 'hedvig', `seed ${seed}`); assert.equal(told, 1);
    for (let t = 0; t < 120 && !v.home; t += 0.1) { const [x, z] = [v.x, v.z]; g.visitors.update(0.1); assert.ok(Math.hypot(v.x - x, v.z - z) < 0.25); assert.ok(g.walkable(Math.floor(v.x), Math.floor(v.z))); }
    assert.ok(v.home, 'she is there'); walk(g, 60); assert.ok(Math.hypot(v.x - cabin.x - 1, v.z - cabin.z - 1) < 9);
    assert.ok(nearby(g, { reach: 99, limit: 99 }).some((e) => e.name === 'Aunt Hedvig'));
    s.time.t = 0.76; walk(g, 120); assert.equal(g.visitors.now, null, 'home before dark');
    // Nobody said hello: she comes again.
    s.time.day = 2; s.time.t = 0.3; walk(g, 1); assert.equal(g.visitors.now?.patron, 'hedvig');
  }
});
test('she greets you by name, gives you the cup once, and has seen what you built', () => {
  const [g, s] = home(); s.legend.you = 0; s.time.day = 1; walk(g, 1); const v = g.visitors.now;
  const said = [0, 1, 2].map(() => g.visitors.greet(v)); assert.match(said[0], /^Alma!/); assert.equal(s.inventory[CUP], 1); assert.deepEqual(s.hedvig, { n: 1, day: 1 });
  assert.equal(canGive(g, v), false); assert.equal(canOffer(g, v), false);
  assert.deepEqual(seenBy(s), []); s.stats.planted = 50; s.cat = { name: 'Moss', day: 0, coat: 0 }; s.commissions = { ...s.commissions, by: { maren: 9 } };
  const lines = Array.from({ length: 6 }, () => g.visitors.greet(v)).join(' '); assert.match(lines, /planted 50 trees.*say 200/); assert.match(lines, /Moss/); assert.match(lines, /Maren/);
  assert.equal(s.inventory[CUP], 1); assert.equal(isDue(s), false);
  assert.ok(chronicle(s).some((c) => c.lines.some((l) => /Hedvig/.test(l))));
  // And every spring, with something new to say.
  s.time.day = 5; assert.equal(isDue(s), false); s.time.day = 12; assert.equal(isDue(s), true); s.hedvig = { n: 2, day: 12 }; assert.match(hedvigSays(s, 0).line, /spring/); assert.equal(hedvigSays(s, 2).gift, false); assert.equal(isDue(s), false);
  s.place = 'alpine'; s.time.day = 24; assert.equal(isDue(s), false);
});
test('her visits are kept in the save, older saves have none, and all lines fit on a card', () => {
  const [, s] = home(); s.hedvig = { n: 2, day: 13 }; assert.deepEqual(deserialize(serialize(s)).hedvig, { n: 2, day: 13 });
  const o = JSON.parse(serialize(s)); delete o.hedvig; assert.deepEqual(deserialize(JSON.stringify(o)).hedvig, { n: 0, day: -1 }); assert.deepEqual(readHedvig({ n: 'x', day: 3 }), { n: 0, day: -1 });
  assert.equal(whoIs('constructor'), null);
  s.stats.planted = 999; s.stats.crafted = { mw_amber_fox: 1 }; s.cat = { name: 'x'.repeat(20) }; s.sites = [{ id: 'clearcut', done: true }]; s.commissions = { by: { halvard: 9 } }; for (const t of ['pavilion', 'bridge', 'mountain_lodge']) s.buildings.push({ type: t }); s.modules = Array(20).fill({});
  assert.equal(seenBy(s).length, 9); for (let n = 1; n < 4; n++) for (let i = 0; i < 16; i++) { s.hedvig.n = n; const { line } = hedvigSays(s, i); assert.ok(line.length < 175, `${line.length}: ${line}`); assert.ok(!/undefined|NaN/.test(line)); }
});
