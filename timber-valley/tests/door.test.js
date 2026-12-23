import test from 'node:test';
import assert from 'node:assert/strict';
import { DOOR, KNOCKS, KNOCK_SKY, SWAPS, AGAIN_NOTES, AGAIN_GIFTS, OPEN, STAR, INSIDE, CALLERS } from '../src/data/door.js';
import { SKIES } from '../src/data/skies.js';
import { ITEM_BY_ID } from '../src/data/items.js';
import { readDoor, updateDoor, doorTouches, couldLeave, leave, takeBack, knock, mayKnock, onStep, callNow, answerCall, OPEN_AFTER } from '../src/systems/door.js';
import { underway } from '../src/systems/underway.js';
import { newGame } from './helpers.js';

const valley = (seed = 5) => { const g = newGame(seed), s = g.state; s.folk.who = { isa: { n: 3, g: 0, spots: {} }, tobben: { n: 3, g: 0, spots: {} } }; return g; };
const arrived = (seed) => { const g = valley(seed), s = g.state; s.folk.skies = { stars: 0, moon: 5 }; s.folk.sky = { id: 'moon', day: 5, omen: true, on: true }; s.time.day = 6; s.time.t = 0.4; assert.ok(updateDoor(g)); return g; };
const morning = (s) => { s.time.day++; s.time.t = 0.4; };

test('the words are there, are not repeated, and give away nobody', () => {
  const all = [...Object.values(DOOR), ...KNOCKS, ...Object.values(KNOCK_SKY), ...SWAPS.map((w) => w.note), ...AGAIN_NOTES, ...Object.values(OPEN), ...INSIDE, ...CALLERS.flatMap((c) => [c.left, ...c.ways.flatMap((w) => [w.say, w.line])])];
  assert.equal(new Set(all).size, all.length); for (const w of all) assert.doesNotMatch(w, /\b(he|she|his|her|him)\b/i);
  assert.deepEqual(Object.keys(KNOCK_SKY).sort(), SKIES.map((k) => k.id).sort());
  for (const w of [...SWAPS, ...CALLERS, ...AGAIN_GIFTS.map((gift) => ({ gift }))]) for (const [id, n] of Object.entries(w.gift)) assert.ok(ITEM_BY_ID[id] && n > 0, id);
  for (const w of SWAPS) for (const k of w.of) assert.ok(Object.values(ITEM_BY_ID).some((i) => (k.startsWith('kind:') ? i.kind === k.slice(5) : k.startsWith('tag:') ? i.tags?.includes(k.slice(4)) : i.id === k)), k);
});

test('it comes the morning after the second day unlike the others, and lies on the water', () => {
  const g = valley(), s = g.state; s.folk.skies = { fog: 1 }; s.folk.sky = { id: 'fog', day: 1, omen: true, on: true }; s.time.day = 2; s.time.t = 0.4; assert.equal(updateDoor(g), false);
  for (const seed of [5, 7, 8, 77, 12345]) { const h = arrived(seed), t = h.folk.touches.find((q) => q.door); assert.ok(t, `seed ${seed}`); assert.equal(t.kind, 'water'); assert.equal(updateDoor(h), false); }
});

test('what is left is answered the day after, once in its own way and then in another', () => {
  const g = arrived(), s = g.state; s.inventory = { branch: 5, hatchet: 1, second_cup: 1, oak_log: 2, mw_amber_fox: 1 }; assert.deepEqual(couldLeave(s).map((o) => o.id).sort(), ['branch', 'oak_log'], 'no tools, nothing that there is only one of');
  assert.equal(leave(g, 'hatchet'), false); assert.ok(leave(g, 'branch')); assert.equal(s.inventory.branch, 4); assert.equal(onStep(s), null); assert.equal(takeBack(g), null); assert.deepEqual(couldLeave(s), []);
  morning(s); assert.equal(onStep(s), 'back'); assert.match(underway(s), /green door/); const r = takeBack(g); assert.equal(r.note, SWAPS.find((w) => w.id === 'branch').note); assert.equal(s.inventory.resin, 3); assert.equal(onStep(s), null);
  assert.equal(couldLeave(s).at(-1).id, 'branch', 'new things first'); leave(g, 'branch'); morning(s); assert.ok(AGAIN_NOTES.includes(takeBack(g).note));
});

test('one knock a day; in the end it is open, and then others leave things for you', () => {
  const g = arrived(), s = g.state, said = []; for (const id of ['branch', 'bark', 'resin', 'cord', 'oak_log', 'pine_seed', 'anemone']) s.inventory[id] = 9;
  let open = null; for (let i = 0; i < 20 && !open; i++) { takeBack(g); const r = knock(g); said.push(r.line); if (r.open) open = r; assert.equal(knock(g), null); assert.ok(!mayKnock(s)); const o = couldLeave(s)[0]; if (o) leave(g, o.id); morning(s); if (open) break; }
  assert.ok(open, 'it opens'); assert.ok(s.folk.door.had.length >= OPEN_AFTER); assert.equal(open.note, OPEN.note); assert.equal(new Set(said).size, said.length); assert.ok(g.folk.touches.find((t) => t.door).opts.open);
  takeBack(g); const seen = new Set(); for (let i = 0; i < 50; i++) { const c = callNow(s); if (c) { assert.equal(onStep(s), 'call'); assert.deepEqual(couldLeave(s), []); seen.add(c.id); assert.equal(answerCall(g, i % 2).line, c.ways[i % 2].line); assert.equal(callNow(s), null); assert.ok(couldLeave(s).length, 'then it is your turn'); if (i % 3) { leave(g, couldLeave(s)[0].id); assert.deepEqual(couldLeave(s), []); } } else takeBack(g); morning(s); }
  assert.equal(seen.size, CALLERS.length); assert.ok(INSIDE.includes(knock(g).line));
});

test('nonsense in a save does no harm, and a real one survives', () => {
  assert.deepEqual(readDoor({}), { door: null }); assert.deepEqual(readDoor({ door: { day: 'x' } }), { door: null });
  const d = readDoor({ door: { day: 3, out: { id: 'constructor', day: 1 }, had: ['branch', 'branch', 'x'], n: -2 } }).door; assert.equal(d.out, null); assert.deepEqual(d.had, ['branch']); assert.equal(d.n, 0); assert.equal(d.open, null);
  const g = arrived(); g.state.inventory.bark = 1; leave(g, 'bark'); assert.deepEqual(readDoor(JSON.parse(JSON.stringify(g.state.folk))).door, g.state.folk.door);
});

test('the star from the first night: asked for once, given back or kept, and both are right', () => {
  const g = valley(), s = g.state; s.folk.door = { day: 1, n: 0, last: -1, out: null, had: [], more: 0, open: null, call: 0, called: 1, mine: false, star: 0 }; s.time.day = 3; s.journal['sky:stars'] = 0;
  s.folk.sky = null; knock(g); s.time.day++; assert.doesNotMatch(knock(g).line, /star/, 'not if you have none'); s.folk.kept.fallen_star = [20, 20]; assert.ok(!couldLeave(s).some((o) => o.id === 'star'), 'not before you have been asked');
  s.time.day++; assert.equal(knock(g).line, STAR.ask); assert.equal(couldLeave(s)[0].id, 'star'); const held = JSON.parse(JSON.stringify(s.folk));
  assert.ok(leave(g, 'star')); assert.equal(s.folk.kept.fallen_star, undefined); assert.deepEqual(readDoor(JSON.parse(JSON.stringify(s.folk))).door, s.folk.door); s.time.day++; const r = takeBack(g); assert.equal(r.note, STAR.first); assert.equal(s.folk.door.star, 3); assert.equal(doorTouches(s)[0].opts.star, true); assert.deepEqual(s.folk.door.had, []);
  s.folk.kept.fallen_star = [20, 20]; assert.ok(!couldLeave(s).some((o) => o.id === 'star'), 'the next star is yours');
  s.folk = held; Object.assign(s.folk.door, { n: 9, had: ['branch', 'bark', 'resin', 'cord', 'log', 'plank'] }); s.time.day++; const o = knock(g); assert.ok(o.open); assert.match(o.note, /Keep the star/); assert.ok(s.folk.kept.fallen_star);
});
