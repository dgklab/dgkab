// Colour: what one boils, where one puts it, and what the others make of it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { ITEM_BY_ID } from '../src/data/items.js';
import { BUILDING_BY_ID } from '../src/data/buildings.js';
import { DYES, ANSWERS, THANKS, PAINTABLE, PAINTED_PARTS, POTS, HANDFULS, FULL, KNOWN } from '../src/data/paint.js';
import { isColour, labOf, hexOf, between, colourOf, newPot, putIn, stirred, keepPot, nameOf, paint, unpaint, reachOf, updatePaint, wordFor, matOf, readPaint } from '../src/systems/paint.js';
import { pictureOf, stateFrom } from '../src/systems/visits.js';
import { serialize, deserialize } from '../src/core/state.js';

function put(g, type, n = 0) { const s = g.state, b = { id: s.nextId++, type, x: 10 + n * 4, z: 10, rot: 0, mat: BUILDING_BY_ID[type].slot?.options[0] ?? null, day: 0 }; s.buildings.push(b); return b; }
function village() { const g = newGame(7), s = g.state; s.folk.who = {}; const homes = ['solve', 'isa', 'tobben'].map((id, i) => { const b = put(g, `home_${id}`, i + 1); s.folk.who[id] = { day: 0, b: b.id, n: 1, g: 0, spots: {} }; return b; }); return { g, s, homes, cabin: put(g, 'cabin') }; }
const far = (a, b) => Math.hypot(...labOf(a).map((v, i) => v - labOf(b)[i]));

test('everything that goes in the pot can be found, and gives its own colour', () => {
  for (const d of DYES) { assert.ok(ITEM_BY_ID[d.id], d.id); assert.ok(isColour(d.c)); assert.ok(far(hexOf(labOf(d.c)), d.c) < 0.005, d.id); }
  assert.equal(new Set(DYES.map((d) => d.c)).size, DYES.length); for (const id of [...PAINTABLE, ...PAINTED_PARTS]) assert.ok(BUILDING_BY_ID[id], id); assert.deepEqual(Object.keys(ANSWERS), Object.keys(THANKS));
});
test('it gets stronger as one stirs, and then darker, and two become something else', () => {
  const at = (of, turns) => labOf(colourOf({ of, turns })); assert.ok(at(['bark'], 1)[0] > at(['bark'], FULL)[0]); assert.ok(at(['bark'], FULL)[0] > at(['bark'], FULL * 3)[0]); assert.deepEqual(at(['bark'], FULL * 3), at(['bark'], FULL * 30), 'and there it stops');
  const red = colourOf({ of: ['bark'], turns: FULL }), blue = colourOf({ of: ['blueberry'], turns: FULL }), both = colourOf({ of: ['bark', 'blueberry'], turns: FULL }); assert.ok(far(both, red) > 0.06 && far(both, blue) > 0.06); assert.equal(nameOf({ of: ['bark', 'bark', 'blueberry'] }), 'bark and blueberries');
});
test('a handful costs a handful; a colour is kept and does for as much as you like', () => {
  const { g, s, cabin } = village(), pot = newPot(); s.inventory = { bark: 5 }; assert.ok(!putIn(g, pot, 'blueberry')); for (let i = 0; i < HANDFULS + 2; i++) putIn(g, pot, 'bark'); assert.equal(pot.of.length, HANDFULS); assert.equal(s.inventory.bark, 5 - HANDFULS); assert.ok(!stirred(pot)); assert.equal(keepPot(g, pot), null);
  pot.turns = 4; const q = keepPot(g, pot); assert.ok(isColour(q.c)); assert.ok(paint(g, cabin, false, q.c)); assert.equal(matOf(cabin), `~${q.c}`); assert.equal(paint(g, cabin, false, q.c), null, 'it has it already'); assert.ok(paint(g, cabin, false, null)); assert.equal(matOf(cabin), cabin.mat); assert.equal(paint(g, put(g, 'campfire', 9), false, q.c), null);
  for (let i = 0; i < 9; i++) keepPot(g, { of: ['resin'], turns: 1 + i * 0.6 }); assert.equal(s.paint.pots.length, POTS);
});
test('undo gives back exactly what was, and a fence is one row', () => {
  const { g, s, cabin } = village(); const a = [0, 1, 2].map((i) => { const b = put(g, 'fence'); b.x = 30 + i; b.z = 30; return b; }), lone = put(g, 'fence'); lone.x = 40; assert.equal(reachOf(s, a[1], false).length, 3);
  paint(g, a[0], false, '#93352a'); assert.equal(lone.paint, undefined); const before = JSON.stringify([s.buildings, s.paint]), was = paint(g, a[2], false, '#3f5f9e'); assert.equal(a[0].paint, '#3f5f9e'); unpaint(g, was); assert.equal(JSON.stringify([s.buildings, s.paint]), before); assert.equal(cabin.paint, undefined);
});
test('one of them answers each morning, between your colour and their own; what you painted for them stays', () => {
  const { g, s, homes, cabin } = village(), told = [], names = []; g.on('paintedToo', (e) => told.push(e.who)); g.on('knownBy', (e) => names.push(e.word)); s.time.t = 0.4; assert.ok(!updatePaint(g));
  paint(g, homes[1], false, '#93352a'); paint(g, cabin, false, '#3f5f9e'); assert.ok(!updatePaint(g), 'not the same day');
  s.time.day++; assert.ok(updatePaint(g)); assert.ok(!updatePaint(g), 'one a day'); s.time.day++; assert.ok(updatePaint(g)); assert.deepEqual(told, ['solve', 'tobben']); assert.equal(homes[1].paint, '#93352a'); assert.equal(homes[0].paint, between('#3f5f9e', ANSWERS.solve.c, 0.45)); assert.notEqual(homes[0].paint, homes[2].paint);
  s.time.day++; assert.ok(updatePaint(g)); assert.ok(Object.values(KNOWN.words).includes(names[0])); s.time.day++; assert.ok(!updatePaint(g)); assert.equal(names.length, 1);
  paint(g, cabin, false, '#ee9f33'); s.time.day++; assert.ok(updatePaint(g), 'a new colour, a new answer'); assert.deepEqual(deserialize(serialize(s)).paint, s.paint); assert.equal(deserialize(serialize(s)).buildings[0].paint, homes[0].paint);
});
test('the word for it is the colour one sees', () => {
  for (const [c, w] of [['#93352a', 'red'], ['#3f5f9e', 'blue'], ['#e2a02c', 'yellow'], ['#4f7a4b', 'green'], ['#d96a86', 'pink'], ['#f6f1e4', 'white'], ['#e8792b', 'orange'], ['#6f6455', 'grey']]) assert.equal(wordFor({ buildings: [{ paint: c }] }), w, c);
});
test('a painted valley can be visited, and nonsense does not come through', () => {
  const { g, s, cabin } = village(); s.trees = []; paint(g, cabin, false, '#3f5f9e'); const pic = JSON.parse(JSON.stringify(pictureOf(s, {}))), t = stateFrom(pic); assert.equal(t.buildings.find((b) => b.type === 'cabin').paint, '#3f5f9e'); assert.equal(t.buildings.filter((b) => b.paint).length, 1);
  assert.ok(stateFrom({ ...pic, pb: [0, 'red', -1, 5, 0, 1e9], pm: 'x' }).buildings.every((b) => !b.paint)); assert.deepEqual(readPaint({ pots: [{ c: 'red' }, { c: '#93352a', of: ['bark', 'gold'] }], last: 7 }), { pots: [{ c: '#93352a', of: ['bark'] }], last: null, day: 0, known: false, on: 0 });
});
