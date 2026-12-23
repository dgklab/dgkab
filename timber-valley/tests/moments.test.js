import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, findSpot } from './helpers.js';
import { MOMENTS, MOMENT_BY_ID, FEAST, ASK_EVERY } from '../src/data/moments.js';
import { question, answer, open, asker, marksOf, looks, echo, feastDue, feastNow, YEAR, FEAST_FROM } from '../src/systems/moments.js';
import { invite, readFolk } from '../src/systems/folk.js';
import { SETTLER_IDS } from '../src/data/settlers.js';
import { place } from '../src/systems/construction.js';
import { addItem } from '../src/systems/progress.js';
import { Visitors } from '../src/systems/visitors.js';
import { serialize, deserialize } from '../src/core/state.js';
import { Game } from '../src/core/game.js';

function valley(ids, seed = 12345) {
  const g = newGame(seed), s = g.state; s.goalsDone.g_cabin = 1; g.visitors = new Visitors(g);
  for (const [k, n] of [['oak_beam', 40], ['cedar_shingle', 60], ['pine_plank', 90], ['pine_log', 40], ['branch', 60]]) addItem(g, k, n, 'gift');
  for (const id of ids) { s.folk.offer = [id]; invite(g, id); const at = findSpot(g, `home_${id}`, 0); assert.ok(place(g, `home_${id}`, at[0], at[1], 0, 'pine').ok); for (let i = 0; i < 5; i++) g.folk.grow(id, true); }
  return g;
}

test('every question has several answers, and every answer leaves something to see', () => {
  for (const m of MOMENTS) {
    assert.ok(SETTLER_IDS.includes(m.by), m.id); if (m.with) { assert.ok(SETTLER_IDS.includes(m.with) && m.with !== m.by); assert.ok(m.also); }
    assert.ok(m.ways.length >= 2 && m.ways.length <= 3);
    for (const w of m.ways) { assert.ok(w.reply && w.says && w.later, `${m.id}: ${w.say}`); assert.ok(w.put?.length || w.look || w.plant, `${m.id}: ${w.say}`); }
  }
  // Whoever lives here together has something to ask that nobody else would.
  for (const a of SETTLER_IDS) for (const b of SETTLER_IDS) if (a < b) assert.ok(MOMENTS.some((m) => m.with && [m.by, m.with].sort().join() === [a, b].sort().join()), `${a} and ${b}`);
});

test('one question at a time; it waits, and the next takes its time', () => {
  const g = valley(['isa', 'tobben']), f = g.state.folk; assert.equal(question(g.state), null);
  g.state.playTime = 1000; g.state.time.t = 0.2; f.mw = 1; g.folk.update(2); assert.equal(f.ask, null, 'not before it is light'); g.state.time.t = 0.8; g.folk.update(2); g.state.playTime += 100; g.folk.update(2); assert.ok(f.ask); const was = f.ask, q = question(g.state); assert.equal(q.by, asker(g.state));
  for (let i = 0; i < 2000; i++) g.folk.update(1); assert.equal(f.ask, was, 'and it still waits');
  assert.equal(answer(g, 9), null); const r = answer(g, 0); assert.ok(r.reply); assert.equal(f.ask, null); assert.equal(f.mw, ASK_EVERY); assert.deepEqual(f.done[was], [0, g.state.time.day]);
  assert.ok(!open(g.state).some((m) => m.id === was), 'never asked twice');
});

for (const m of MOMENTS) test(`${m.id}: all answers can be seen`, () => {
  for (const [i, w] of m.ways.entries()) {
    const g = valley([m.by, ...(m.with ? [m.with] : [])], 3), s = g.state, before = s.trees.length, ground = g.ground().reduce((n, v) => n + v, 0), solid = g.folkTiles.size;
    s.folk.ask = m.id; const r = answer(g, i); assert.ok(r, w.say);
    if (w.put) { const want = w.put.reduce((n, p) => n + p.n, 0), got = g.folk.touches.filter((t) => t.mark === m.id); assert.equal(marksOf(s).length, want); assert.ok(got.length >= Math.ceil(want * 0.6), `${w.say}: ${got.length} of ${want}`); assert.equal(new Set(got.map((t) => `${t.x},${t.z}`)).size, got.length); }
    if (w.plant) assert.ok(s.trees.length - before >= w.plant.n * 0.6, `${w.say}: ${s.trees.length - before} trees`);
    if (w.look) assert.ok(Object.keys(looks(s)).length);
    if (!w.look) assert.ok(r.at, 'and there is somewhere to look');
    // What was put up never closes a way.
    g.groundSeen = null; assert.ok(g.ground().reduce((n, v) => n + v, 0) >= ground - (g.folkTiles.size - solid) - (s.trees.length - before), w.say);
    s.time.day++; assert.equal(echo(s, m.by, 0), w.later);
    // And it is all still there tomorrow.
    const again = new Game(deserialize(serialize(s)), {}); assert.deepEqual(again.folk.touches.map((t) => [t.key, t.x, t.z]), g.folk.touches.map((t) => [t.key, t.x, t.z]));
  }
});

test('an evening for everybody: tomorrow, whenever you are there, and again next year', () => {
  const g = valley(['isa', 'halvard'], 8), s = g.state, f = s.folk; assert.ok(feastDue(s));
  f.ask = 'feast'; s.time.day = 4; s.time.t = 0.5; const r = answer(g, 1); assert.ok(r.reply); assert.equal(feastNow(s), null);
  s.time.day = 5; s.time.t = 0.4; assert.equal(feastNow(s), 'ready'); g.folk.update(0.1); assert.ok(g.folk.touches.some((t) => t.feast), 'things are being hung up');
  // Slept through it? They wait.
  s.time.day = 7; s.time.t = 0.4; g.folk.update(0.1); assert.equal(feastNow(s), 'ready');
  s.time.t = FEAST_FROM + 0.001; let told = 0; g.on('feast', () => told++); const seen = new Set(), who = new Set();
  for (let i = 0; i < 1500; i++) { g.folk.update(0.1); for (const v of g.folk.list) { seen.add(v.state); who.add(v.patron); assert.ok(Number.isFinite(v.x)); } }
  assert.equal(told, 1); assert.ok(who.size >= 4, `${[...who]} came`); assert.ok(seen.has('sit') || seen.has('dance')); assert.ok(FEAST.lines.includes(g.visitors.greet(g.folk.list[0])));
  s.time.t = 0.97; for (let i = 0; i < 1500; i++) g.folk.update(0.1); assert.equal(g.folk.list.length, 2, 'the others have rowed home');
  s.time.day++; s.time.t = 0.5; g.folk.update(0.1); assert.ok(!g.folk.touches.some((t) => t.feast), 'and everything has been taken down'); assert.ok(!feastDue(s));
  s.time.day = 7 + YEAR - 1; assert.ok(feastDue(s), 'the same time next year');
});

test('dancing: a ring that has room for you', () => {
  const g = valley(['isa', 'halvard'], 8), s = g.state; s.folk.feast = { kind: 'dance', day: 0, n: 1, held: false }; s.time.t = 0.73; g.folk.update(0.1);
  g.folk.list.forEach((v) => { v.state = 'dance'; v.t = 99; v.path = []; v.later = 0; }); g.folk.joined = true; for (let i = 0; i < 200; i++) g.folk.update(0.1);
  const [x, z] = g.folk.hearth(); for (const v of [...g.folk.dancers(), s.player]) assert.ok(Math.abs(Math.hypot(v.x - x, v.z - z) - 1.75) < 0.4); assert.ok(Number.isFinite(g.folk.facing));
  s.time.t = 0.97; g.folk.update(0.1); assert.equal(g.folk.joined, false);
});

test('a save that has been tampered with asks nothing impossible', () => {
  const f = readFolk({ ask: 'mast', done: { nope: [0, 1], swarm: [7, 1], seeds: [1, 'x'] }, marks: { a: [1, 2], b: 'c' }, feast: { kind: 'war' }, who: { halvard: { n: 5 } } });
  assert.equal(f.ask, null, 'Raskin does not live here'); assert.deepEqual(f.done, { seeds: [1, 0] }); assert.deepEqual(f.marks, { a: [1, 2] }); assert.equal(f.feast, null);
  assert.equal(readFolk({ ask: 'boat_name', who: { halvard: { n: 5 } } }).ask, 'boat_name'); assert.ok(MOMENT_BY_ID.boat_name);
});
