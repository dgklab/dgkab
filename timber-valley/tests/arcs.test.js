import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewState } from '../src/core/state.js';
import { Game } from '../src/core/game.js';
import { ARCS, ARC_BY_ID } from '../src/data/arcs.js';
import { updateArcs, arcNow, goOn, part, arcTouches, readArcs, running, ended, endOf, cliff, ARC_PARTS } from '../src/systems/arcs.js';
import { invite } from '../src/systems/folk.js';
import { canPlace, place } from '../src/systems/construction.js';
import { underway } from '../src/systems/underway.js';
import { chronicle } from '../src/systems/chronicle.js';

function valley(who = ['solve', 'raskin'], seed = 5) {
  const g = new Game(createNewState({ seed }), { dayLength: 720 }), s = g.state, st = g.terrain.start; Object.assign(s.inventory, { oak_beam: 99, cedar_shingle: 99, pine_plank: 99 });
  for (const id of who) { s.folk.offer = [id]; s.folk.next = null; invite(g, id); let at = null;
    for (let z = 2; z < g.terrain.H - 3; z++) for (let x = 2; x < g.terrain.W - 3; x++) { const d = Math.hypot(x - st.x, z - st.z); if ((!at || d < at[0]) && canPlace(g, `home_${id}`, x, z, 0).ok) at = [d, x, z]; }
    assert.ok(place(g, `home_${id}`, at[1], at[2], 0, 'pine').ok); s.folk.who[id].n = 5; }
  s.folk.offer = []; s.folk.ask = null; s.folk.feast = null; s.time.day = 1; s.time.t = 0.4; return g;
}

test('every story has four parts, a line for every answer, and an end that can be seen', () => {
  assert.ok(ARCS.length >= 9);
  for (const a of ARCS) {
    assert.equal(a.tell.length, ARC_PARTS, a.id); assert.equal(typeof a.tell[0], 'string'); assert.equal(a.ways.length, 3); assert.equal(a.end.length, 2); assert.equal(a.now.length, 3);
    for (let k = 1; k < 4; k++) assert.equal(a.tell[k].length, a.ways[k - 1].length, `${a.id} ${k}`);
    for (const e of a.end) assert.ok(e.says && e.put.model && e.put.where, a.id);
    const all = [...a.tell.flat(), ...a.ways.flat().flatMap((w) => [w.say, w.reply])]; for (const l of all) { assert.ok(l.length > 2 && l.length <= 260, `${a.id}: ${l.length}`); assert.doesNotMatch(l, /\b(he|she|him|his) (said|says) \{b\}|’s’/); }
  }
});

test('one part a day; it goes on where it stopped, with what you said', () => {
  const g = valley(), s = g.state; assert.ok(updateArcs(g)); const q = arcNow(s); assert.equal(q.k, 0); assert.ok(!updateArcs(g));
  const r = goOn(g, 1); assert.ok(r.reply && !r.done); assert.equal(arcNow(s), null); assert.ok(!updateArcs(g), 'not twice in a day'); assert.match(cliff(s), /^To be continued/);
  const rec = s.folk.arcs[q.id]; assert.notEqual(part(q.id, rec, 1), part(q.id, { ...rec, said: [0] }, 1));
  for (let i = 0; i < 90 && ended(s).length < 1; i++) { s.time.day++; updateArcs(g); assert.ok(running(s).length <= 2); if (arcNow(s)) { assert.doesNotMatch(arcNow(s).line, /\{|undefined/); goOn(g, i % 2); } }
  assert.equal(ended(s).length, 1); const id = ended(s)[0].id; assert.ok(endOf(s, id)); assert.ok(`arc:${id}` in s.journal);
  assert.ok(chronicle(s).some((c) => c.lines.some((l) => l.includes(ARC_BY_ID[id].title))));
});

test('all of them come to an end in time, and nobody tells one who is not there', () => {
  const g = valley(), s = g.state; let n = 0;
  for (let i = 0; i < 80; i++) { s.time.day++; if (updateArcs(g)) { n++; assert.ok(s.folk.who[arcNow(s).by]); goOn(g, i % 2); } }
  const mine = ARCS.filter((a) => !a.by || s.folk.who[a.by]); assert.equal(ended(s).length, mine.length); assert.equal(n, mine.length * ARC_PARTS); assert.equal(cliff(s), null);
  g.folk.layout(); const seen = new Set(g.folk.touches.filter((t) => t.arc).map((t) => t.arc)); assert.ok(seen.size >= mine.length - 1, `${[...seen]}`);
});

test('it waits: no story while somebody asks something, none for one alone, and it is mentioned when you come back', () => {
  const g = valley(['solve']), s = g.state; assert.ok(!updateArcs(g)); const h = valley(), t = h.state; t.folk.ask = 'signpost'; assert.ok(!updateArcs(h)); t.folk.ask = null; updateArcs(h);
  assert.match(underway(t), /has happened/); t.time.day += 40; assert.ok(arcNow(t)); assert.equal(s.folk.arc, null);
});

test('stories are kept, and nonsense is not', () => {
  const who = { solve: {}, raskin: {} }, ok = { arcs: { pies: { who: ['solve', 'raskin'], said: [1, 0], day: 4 } }, arc: 'pies' }; assert.deepEqual(readArcs(ok, who), ok);
  for (const v of [null, 3, [], { constructor: {} }, { pies: null }, { pies: { who: ['maren', 'solve'], said: [] } }, { pies: { who: ['solve'], said: [] } }]) assert.deepEqual(readArcs({ arcs: v, arc: 'pies' }, who), { arcs: {}, arc: null });
  assert.equal(readArcs({ arcs: { pies: { who: ['solve', 'raskin'], said: [0, 0, 1, 0], day: 1 } }, arc: 'pies' }, who).arc, null);
  assert.deepEqual(arcTouches({ folk: {} }), []);
});
