import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNewState, validate } from '../src/core/state.js';
import { Game } from '../src/core/game.js';
import { TALES, REPLIES, OPENERS } from '../src/data/tales.js';
import { AWAY, LONG_AWAY } from '../src/data/away.js';
import { SETTLER_IDS } from '../src/data/settlers.js';
import { updateTales, taleNow, replyTo, telling, truthOf, finished, posts } from '../src/systems/tales.js';
import { underway } from '../src/systems/underway.js';
import { summaryOf } from '../src/core/summary.js';

function valley(stats = {}) {
  const g = new Game(createNewState({ seed: 5 }), { dayLength: 720 }), s = g.state; Object.assign(s.stats, stats);
  s.folk.who = { solve: { day: 0, n: 5, t: 0 }, tobben: { day: 0, n: 5, t: 0 } }; s.time.t = 0.6; return g;
}
const rich = { felled: { pine: 63 }, planted: 40, cleanStrikes: 90, moved: 5, ancientFelled: 1, nights: 4, commissions: 9, feasts: 1, tunes: 3, figured: 3, days: 6 };

test('every tale is whole: told once plainly, then in two ways, twice', () => {
  assert.ok(TALES.length >= 14); assert.equal(new Set(TALES.map((t) => t.id)).size, TALES.length);
  const model = readFileSync(new URL('../src/world/folkModels.js', import.meta.url), 'utf8');
  const all = []; for (const t of TALES) {
    assert.ok(t.title && t.truth && typeof t.tell[0] === 'string', t.id); for (const k of [1, 2]) { assert.ok(t.tell[k].up && t.tell[k].down && t.tell[k].up !== t.tell[k].down, t.id); all.push(t.tell[k].up, t.tell[k].down); } all.push(t.tell[0]);
    assert.match(model, new RegExp(`^    ${t.sign}: \\(y\\)`, 'm'), `${t.id} can be carved`);
    assert.equal(t.check(createNewState({ seed: 1 })), 0, `${t.id} needs something to have happened`);
  }
  assert.equal(new Set(all).size, all.length); for (const l of all) assert.ok(l.length < 190, l);
  for (const id of SETTLER_IDS) { assert.equal(OPENERS[id].length, 3, id); assert.equal(AWAY[id].length, 3, id); }
  assert.ok(REPLIES.some((r) => r.up) && REPLIES.some((r) => !r.up));
});
test('nobody says anything before there is something to tell, or before anybody lives here', () => {
  const g = valley(); assert.equal(updateTales(g), false); g.state.stats.nights = 3; assert.equal(updateTales(g), true); assert.equal(g.state.folk.tale.id, 'sleep');
  const h = valley(rich); h.state.folk.who = {}; assert.equal(updateTales(h), false);
});
test('once a day at most, told by another each time, and it goes the way you answered', () => {
  for (const [i, way] of [[0, 'up'], [1, 'down'], [2, 'up']]) {
    const g = valley({ nights: 7 }), s = g.state, by = [];
    for (let day = 0; day < 9; day++) { s.time.day = day; if (!updateTales(g)) continue; assert.equal(updateTales(g), false); const q = taleNow(s); by.push(q.by); if (q.k) assert.ok(q.line.endsWith(TALES.find((t) => t.id === 'sleep').tell[q.k][way]), way); const r = replyTo(g, i); assert.ok(r.reply); assert.equal(r.done, q.k === 2); assert.equal(updateTales(g), false, 'one a day'); }
    assert.equal(by.length, 3); assert.notEqual(by[0], by[1]); assert.notEqual(by[1], by[2]); assert.equal(finished(s).length, 1); assert.equal(s.journal['tale:sleep'] !== undefined, true);
  }
});
test('the number in it is the number from when it began', () => {
  const g = valley({ felled: { pine: 63 } }), s = g.state; updateTales(g); assert.match(taleNow(s).line, /63 of them/); replyTo(g, 0); s.stats.felled.pine = 500; s.time.day = 3; updateTales(g); assert.match(taleNow(s).line, /63 trees in one morning/); assert.match(truthOf('trees', s.folk.tales.trees), /63/);
});
test('nobody has to listen: it waits, and nothing is lost', () => {
  const g = valley(rich), s = g.state; updateTales(g); const was = JSON.stringify(s.folk.tale); for (let d = 1; d < 30; d++) { s.time.day = d; updateTales(g); } assert.equal(JSON.stringify(s.folk.tale), was);
});
test('what is finished is carved: seven pictures to a post, and the older ones keep their place', () => {
  const g = valley(rich), s = g.state; s.poi.alpine_landing = 1; s.cat = { coat: 'grey', day: 1, name: 'Moss' }; s.folk.done = { swarm: [0, 0], kiln: [0, 0], a: [0, 0], b: [0, 0], c: [0, 0] };
  let last = []; for (let day = 0; day < 90 && finished(s).length < TALES.length; day++) { s.time.day = day; if (!updateTales(g)) continue; replyTo(g, day % 3); const now = posts(s).flatMap((p) => p.opts.signs); assert.deepEqual(now.slice(0, last.length), last); last = now; }
  assert.equal(finished(s).length, TALES.length, 'all of them are told in the end'); assert.deepEqual(posts(s).map((p) => p.opts.signs.length), [7, 7]); g.folk.layout(); assert.equal(g.folk.touches.filter((t) => t.post).length, 2);
});
test('a tale survives saving, and nonsense does not', () => {
  const g = valley(rich), s = g.state; updateTales(g); replyTo(g, 1); s.time.day = 1; updateTales(g); const b = validate(JSON.parse(JSON.stringify(s))); assert.deepEqual(b.folk.tales, s.folk.tales); assert.deepEqual(b.folk.tale, s.folk.tale);
  s.folk.tales = { x: 1, trees: { said: [0, 9], by: ['solve'] }, sleep: { said: 'a', by: [] }, constructor: { said: [0], by: ['solve'] } }; s.folk.tale = { id: 'trees', by: 'constructor' }; const c = validate(JSON.parse(JSON.stringify(s)));
  assert.equal(c.folk.tale, null); assert.ok(Object.keys(c.folk.tales).every((k) => k === 'trees')); 
});
test('after some hours it is morning when you come back, and somebody has done something; after a short while the light is as you left it', () => {
  for (const t of [0.1, 0.5, 0.9]) { const g = valley(rich), s = g.state; s.time.t = t; const r = g.catchUp(LONG_AWAY); assert.ok(s.time.t > 0.27 && s.time.t < 0.3, `${t} → ${s.time.t}`); assert.ok(AWAY[r.did.id].includes(r.did.line)); }
  const g = valley(rich), s = g.state; s.time.t = 0.5; const r = g.catchUp(1800); assert.ok(Math.abs(s.time.t - 0.5) < 0.2); assert.equal(r.did, null);
  const h = valley(rich); h.state.folk.who = {}; assert.equal(h.catchUp(LONG_AWAY * 9).did, null);
});
test('the front page mentions what is under way, and never that you are late', () => {
  const g = valley(rich), s = g.state; assert.match(underway(s), /are at home/); updateTales(g); assert.match(underway(s), /heard something about you/); s.folk.offer = ['isa']; s.folk.tale = null; assert.match(underway(s), /letters/);
  s.folk.feast = { kind: 'dance', day: s.time.day + 1, n: 1, held: false }; assert.match(underway(s), /Tomorrow evening/); s.time.day++; s.time.t = 0.4; assert.match(underway(s), /This evening/); assert.equal(summaryOf(s).next, underway(s));
  assert.equal(underway(createNewState({ seed: 3 })), null);
});
