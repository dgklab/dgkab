import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewState, validate } from '../src/core/state.js';
import { Game } from '../src/core/game.js';
import { TILE } from '../src/core/worldgen.js';
import { WORKS, PARTS } from '../src/data/works.js';
import { workDue, workQuestion, startWork, partNow, lendHand, updateWorks, useWork, workWord, readWorks, REST } from '../src/systems/works.js';
import { updateMoments, question, answer } from '../src/systems/moments.js';
import { underway } from '../src/systems/underway.js';
import { invite } from '../src/systems/folk.js';
import { canPlace, place } from '../src/systems/construction.js';

function valley(seed = 5, who = ['solve', 'raskin']) {
  const g = new Game(createNewState({ seed }), { dayLength: 720 }), s = g.state, st = g.terrain.start;
  Object.assign(s.inventory, { oak_beam: 99, cedar_shingle: 99, pine_plank: 99 });
  for (const id of who) {
    s.folk.offer = [id]; s.folk.next = null; invite(g, id); let at = null;
    for (let z = 2; z < g.terrain.H - 3; z++) for (let x = 2; x < g.terrain.W - 3; x++) { const d = Math.hypot(x - st.x, z - st.z); if ((!at || d < at[0]) && canPlace(g, `home_${id}`, x, z, 0).ok) at = [d, x, z]; }
    assert.ok(place(g, `home_${id}`, at[1], at[2], 0, 'pine').ok);
  }
  s.folk.offer = []; s.folk.ask = null; s.folk.done = { a: [0, 0], b: [0, 0], c: [0, 0] }; s.folk.feast = { kind: 'dance', day: 0, n: 1, held: true }; s.time.day = 1; s.time.t = 0.4; return g;
}
const big = (g, id) => g.folk.touches.find((t) => t.work === id);
function build(g, id, way = 1) { const s = g.state, lines = []; startWork(g, id); for (let i = 0; i < PARTS; i++) { s.time.day++; s.time.t = 0.4; assert.ok(partNow(s), `${id} ${i}`); const r = lendHand(g, way); lines.push(r.line); } return lines; }

test('each of them has five parts, two of which are for you to decide, and somewhere to be afterwards', () => {
  assert.ok(WORKS.length >= 5);
  for (const w of WORKS) {
    assert.equal(w.parts.length, PARTS, w.id); assert.equal(w.parts.filter((p) => p.pick).length, 2, w.id); assert.ok(!w.parts[PARTS - 1].pick && !w.parts[0].pick, w.id);
    for (const [i, p] of w.parts.entries()) { assert.ok(p.title && p.hint, w.id); if (p.pick) { assert.equal(p.pick.length, 3); assert.ok(p.pick.every((q) => q.say && q.line)); } else assert.ok(p.does && p.alone, `${w.id} ${i}`); assert.equal(!!p.next, i < PARTS - 1, `${w.id} ${i}`); }
    assert.ok(w.use.label && w.use.lines.length >= 5 && w.reply && w.later, w.id);
    assert.doesNotMatch(JSON.stringify(w), /\b(he|she|his|hers|him)\b/i, w.id);
  }
});
test('it comes up once people live here and have had their evening, as a question like any other', () => {
  const g = valley(), s = g.state; assert.ok(workDue(s)); s.folk.mw = 0; updateMoments(g, 1); assert.equal(s.folk.ask, 'work');
  const q = question(s); assert.equal(q.ways.length, 3); assert.equal(new Set(q.ways.map((w) => w.id)).size, 3); assert.deepEqual(question(s), q, 'and it does not change while you think');
  const r = answer(g, 1); assert.ok(r.reply && r.at); assert.equal(s.folk.work.id, q.ways[1].id); assert.equal(s.folk.ask, null); assert.ok(!workDue(s)); assert.match(underway(s), /^Tomorrow you begin/);
  s.folk.done = {}; s.folk.work = null; assert.ok(!workDue(s));
});
test('every one of them can be built in five days, stands on open ground, and can be used', () => {
  for (const seed of [5, 8, 21]) for (const w of WORKS) {
    const g = valley(seed), s = g.state, done = []; g.on('workPart', (e) => done.push(e.done)); assert.ok(g.folk.room());
    const lines = build(g, w.id); assert.equal(new Set(lines).size, PARTS); assert.deepEqual(done, [false, false, false, false, true]);
    const t = big(g, w.id); assert.ok(t, `${w.id} stands (seed ${seed})`); assert.equal(s.folk.work, null); assert.deepEqual(s.folk.works[w.id].pick, [1, 1]);
    if (w.id === 'ship') assert.equal(g.tileAt(t.x, t.z), TILE.WATER); else for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) assert.ok(!g.walkable(t.x + a, t.z + b) && g.isOccupied(t.x + a, t.z + b), 'one walks round it');
    const heard = w.use.lines.map(() => useWork(s, w.id)); assert.deepEqual(heard, w.use.lines); assert.equal(useWork(s, w.id), w.use.lines[0]);
  }
});
test('what needs no deciding is done by evening without you, and what does need it waits', () => {
  const g = valley(), s = g.state, told = []; g.on('workPart', (e) => told.push(e.alone)); startWork(g, 'mill'); assert.equal(updateWorks(g), false, 'nothing on the first day');
  s.time.day++; s.time.t = 0.5; assert.equal(updateWorks(g), false, 'you have all day'); s.time.t = 0.73; assert.equal(updateWorks(g), true); s.time.day++; s.time.t = 0.73; assert.equal(updateWorks(g), true); assert.equal(s.folk.work.n, 2);
  s.time.day += 20; assert.equal(updateWorks(g), false); assert.equal(s.folk.work.n, 2, 'the colour is yours to choose'); assert.ok(partNow(s).pick); assert.ok(lendHand(g).ways, 'without an answer it only asks'); assert.equal(s.folk.work.n, 2);
  assert.ok(lendHand(g, 2).line); assert.equal(s.folk.work.pick[0], 2); assert.equal(partNow(s), null, 'one part a day'); assert.equal(lendHand(g, 0), null); assert.match(workWord(s), /^Tomorrow/); assert.deepEqual(told, [true, true, false]);
});
test('it stays where it stands, whatever is built beside it', () => {
  const g = valley(8), s = g.state; build(g, 'treehouse'); const t = big(g, 'treehouse'); let n = 0;
  for (let b = -3; b <= 3 && n < 4; b++) for (let a = -3; a <= 3 && n < 4; a++) if (canPlace(g, 'workbench', t.x + a, t.z + b, 0).ok) { s.inventory.pine_log = 99; if (place(g, 'workbench', t.x + a, t.z + b, 0, 'pine').ok) n++; }
  g.folk.layout(); const u = big(g, 'treehouse'); assert.ok(n > 0, 'something could be built close by'); assert.deepEqual([u.x, u.z], [t.x, t.z]);
  const h = new Game(validate(JSON.parse(JSON.stringify(s))), { dayLength: 720 }), v = big(h, 'treehouse'); assert.deepEqual([v.x, v.z], [t.x, t.z], 'nor does it move when the world is loaded');
});
test('after a few days there is another, until there are none left', () => {
  const g = valley(8), s = g.state, had = [];
  for (let i = 0; i < WORKS.length; i++) { assert.ok(workDue(s)); const q = workQuestion(s); assert.equal(q.ways.length, Math.min(3, WORKS.length - i)); assert.ok(q.ways.every((w) => !had.includes(w.id))); had.push(q.ways[0].id); build(g, q.ways[0].id, 0); assert.ok(!workDue(s)); s.time.day += REST; }
  assert.ok(!workDue(s)); assert.equal(g.folk.touches.filter((t) => t.work).length, WORKS.length, 'and there is room for all of them');
});
test('a work half done survives saving, and nonsense does not', () => {
  const g = valley(), s = g.state; startWork(g, 'ship'); s.time.day++; lendHand(g); const b = validate(JSON.parse(JSON.stringify(s))); assert.deepEqual(b.folk.work, s.folk.work);
  assert.deepEqual(readWorks({ work: { id: 'constructor' }, works: { x: {}, mill: { pick: [7, 'a'], used: -3 } } }), { work: null, works: { mill: { day: 0, pick: [0, 0], at: null, used: 0 } } });
  assert.equal(readWorks({ work: { id: 'mill', n: 99 } }).work.n, PARTS - 1);
});
