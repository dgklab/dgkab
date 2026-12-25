import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNewState, serialize, deserialize } from '../src/core/state.js';
import { Game } from '../src/core/game.js';
import { LEGEND, PART, VERSIONS, hearVersion, nextPart, cleanName } from '../src/data/legend.js';
import { PATRONS } from '../src/data/commissions.js';
import { PAGES } from '../src/data/notebook.js';
import { POIS } from '../src/data/world.js';

const fresh = (o = {}) => { const s = createNewState({ seed: 11, ...o }); s.legend.letter = 0; return s; };

test('legend: every part has something to tell, and says where to look for it', () => {
  assert.equal(new Set(LEGEND.map((c) => c.id)).size, LEGEND.length);
  for (const c of LEGEND.slice(1)) { assert.ok(c.hint, c.id); assert.ok(c.letter || (c.tale && c.truth.length < 330), c.id); }
  // Every landmark it speaks of exists, and has a page of Ember's notebook.
  const s = fresh(); for (const id of ['old_cabin', 'elder_oak', 'workshop_ruin', 'mist_pool', 'alpine_landing', 'weaver_hut', 'grandmother_willow']) { assert.ok(POIS.some((p) => p.id === id) && PAGES.some((p) => p.poi === id)); s.poi[id] = { day: 0 }; } s.mend = { x: 1, z: 1, roof: { w: 0, day: 0 } };
  const got = []; for (let c; (c = nextPart(s));) got.push(c.id);
  assert.deepEqual(got, ['axe', 'oak', 'workshop', 'moon', 'boat', 'child', 'door']);
});

test('legend: parts come one at a time while playing, and the last letter when the rest is known', () => {
  const g = new Game(fresh({ forester: 'Alma', forestName: 'Mossy Hollow' })), s = g.state, seen = [];
  g.on('legend', ({ part }) => seen.push(part.id));
  s.stats.felled = { pine: 9 }; for (let i = 0; i < 100; i++) g.update(0.1); assert.deepEqual(seen, []);
  s.stats.felled.birch = 1; s.poi.old_cabin = { day: 0 }; s.mend = { x: 1, z: 1, roof: { w: 0, day: 0 } };
  for (let i = 0; i < 65; i++) g.update(0.1); assert.equal(seen.length, 1);
  for (let i = 0; i < 65; i++) g.update(0.1); assert.deepEqual(seen, ['pines', 'axe']);
  for (const c of LEGEND) if (c.id !== 'you') s.legend[c.id] ??= 1;
  for (let i = 0; i < 65; i++) g.update(0.1); assert.equal(seen.at(-1), 'you');
  const text = PART.you.letter(s.forester, s).join(' '); assert.match(text, /Dear Alma/); assert.match(text, /Mossy Hollow/); assert.match(text, /felled 100 trees/);
  s.stats.felled.oak = 400; assert.match(PART.you.letter('', s).join(' '), /Dear forester.*felled 410 trees/);
});

test('legend: an older world has what you have seen in the journal at once, without any news', () => {
  const s = fresh(); delete s.legend.letter; s.poi.old_cabin = { day: 0 }; s.seen.old_axe_head = 1; s.poi.elder_oak = { day: 1 };
  const g = new Game(s); assert.deepEqual(Object.keys(s.legend).sort(), ['axe', 'oak']);
  const seen = []; g.on('legend', () => seen.push(1)); for (let i = 0; i < 200; i++) g.update(0.1); assert.deepEqual(seen, []);
});

test('the forester’s name and the legend are kept in the save, and cannot do harm', () => {
  const s = fresh({ forester: '  Alma\u202e\u0007  ' }); assert.equal(s.forester, 'Alma'); s.legend.axe = 3;
  const back = deserialize(serialize(s)); assert.equal(back.forester, 'Alma'); assert.deepEqual(back.legend, { letter: 0, axe: 3 });
  const odd = JSON.parse(serialize(s)); odd.forester = { a: 1 }; odd.legend = { axe: 'x', nonsense: 4, oak: 2 };
  const read = deserialize(JSON.stringify(odd)); assert.equal(typeof read.forester, 'string'); assert.deepEqual(read.legend, { oak: 2 });
  delete odd.forester; delete odd.legend; const old = deserialize(JSON.stringify(odd)); assert.equal(old.forester, ''); assert.deepEqual(old.legend, {});
  assert.equal(cleanName('x'.repeat(60)).length, 24);
});

test('legend: each neighbour has a version of one tale, told once when you know it', () => {
  const s = fresh(); assert.ok(Object.keys(VERSIONS).length >= 4);
  for (const [who, v] of Object.entries(VERSIONS)) {
    assert.ok(PATRONS[who] && !PATRONS[who].place && PART[v.of].tale, who); assert.ok(v.line.length < 125, `${who}: ${v.line.length}`);
    assert.equal(hearVersion(s, who), null, 'not before you know the tale'); s.legend[v.of] = 1;
    assert.equal(hearVersion(s, who), v.line); assert.equal(hearVersion(s, who), null, 'once');
  }
  assert.equal(hearVersion(s, 'constructor'), null);
  const o = JSON.parse(serialize(s)); assert.deepEqual(deserialize(JSON.stringify(o)).heard, Object.keys(VERSIONS));
  o.heard = ['isa', 'isa', 7, 'constructor']; assert.deepEqual(deserialize(JSON.stringify(o)).heard, ['isa']); delete o.heard; assert.deepEqual(deserialize(JSON.stringify(o)).heard, []);
});
