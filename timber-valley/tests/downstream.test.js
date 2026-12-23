// Somebody downstream: a tune that sails away, and comes back changed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { TILE } from '../src/core/worldgen.js';
import { openSpring, readBrook, wayTo, dig, chime, Fleet } from '../src/systems/brook.js';
import { LETTERS, QUIET, AGAIN, REST } from '../src/data/downstream.js';
import { arrive, mailNow, letterOf, readIt, hangTheirs, answerMail, sendOn, changed, lettersSoFar, knowsRound } from '../src/systems/downstream.js';

function brook(seed, notes = [4, 2, 5, 3]) {
  const g = newGame(seed), s = g.state, p = s.player, o = { id: s.nextId++, type: 'cabin', x: Math.floor(p.x) - 4, z: Math.floor(p.z), rot: 0, mat: 'pine', day: 0 }, W = g.terrain.W; s.buildings.push(o); g.index.buildings.set(o.z * W + o.x, o);
  assert.ok(openSpring(g)); const b = s.brook, x = b.spring % W, z = Math.floor(b.spring / W), lakes = [];
  g.terrain.tiles.forEach((t, q) => { if (t === TILE.WATER) lakes.push([Math.hypot(q % W - x, Math.floor(q / W) - z), q]); });
  for (const [, q] of lakes.sort((a, c) => a[0] - c[0]).filter((_, k) => k % 5 === 0).slice(0, 30)) { const w = wayTo(g, q % W, Math.floor(q / W)); if (w) { dig(g, w); break; } }
  const way = b.links.map((l) => l[1]); notes.forEach((n, k) => { if (way.length > k + 1) chime(g, way[k], n); }); return g;
}
const sail = (g) => { const f = new Fleet(g); assert.ok(f.launch()); for (let i = 0; i < 3000; i++) f.update(0.05); };
const morning = (g, days = 1) => { g.state.time.day += days; g.state.time.t = 0.3; return arrive(g); };

test('the whole correspondence, answered in both ways', () => {
  for (const told of ['tell', 'keep', null]) {
    const g = brook(7), s = g.state, b = s.brook; s.time.t = 0.3; sail(g); assert.ok(b.song.notes.length === 4); assert.ok(!arrive(g), 'not on the same day');
    for (let k = 0; k < LETTERS.length; k++) {
      assert.ok(morning(g), `letter ${k}`); const m = mailNow(s); assert.ok(!arrive(g), 'one at a time'); assert.notDeepEqual(m.theirs, m.mine, `${LETTERS[k].id} changes something`);
      assert.ok(!sendOn(g), 'not before it is read'); assert.ok(readIt(g)); assert.ok(letterOf(m, b.told).text.length > 40);
      if (LETTERS[k].ways && told) assert.ok(answerMail(g, told)); else assert.equal(answerMail(g, 'tell'), null === told && LETTERS[k].ways ? LETTERS[k].ways[0].line : null);
      const before = { ...b.bells }; assert.ok(hangTheirs(g)); for (const [, i, n] of m.theirs) assert.equal(b.bells[i], n);
      hangTheirs(g); assert.deepEqual(b.bells, before, 'and back'); hangTheirs(g);
      assert.deepEqual(readBrook(JSON.parse(JSON.stringify(b))), b, 'survives being saved'); assert.ok(sendOn(g)); assert.equal(mailNow(s), null); sail(g);
    }
    assert.ok(knowsRound(s)); assert.equal(lettersSoFar(s).length, LETTERS.length);
    assert.equal(morning(g, 1), REST <= 1); assert.ok(morning(g, REST), 'and now and then after that'); assert.ok(AGAIN.some((a) => a.text === letterOf(mailNow(s)).text));
  }
});
test('a boat without a tune gets three notes back', () => {
  const g = brook(12, []), s = g.state; sail(g); assert.ok(morning(g)); const m = mailNow(s); assert.equal(m.mine.length, 0); assert.ok(m.theirs.length >= 1 && m.theirs.length <= 3); assert.equal(letterOf(m).text, QUIET);
  hangTheirs(g); assert.equal(Object.keys(s.brook.bells).length, m.theirs.length); readIt(g); assert.equal(lettersSoFar(s)[0].text, QUIET);
});
test('every way of changing a tune gives another one, that can be played', () => {
  for (const how of ['last', 'less', 'back', 'more', 'mirror', 'up', 'home', 'swap']) for (const q of [[0], [7], [3, 3], [0, 7], [4, 2, 5, 3], [0, 0, 0], [1, 2, 3, 4, 5, 6, 7, 0, 1, 2]]) {
    const notes = q.map((n, k) => [2, 100 + k, n]), out = changed(notes, how, [[2, 300], [2, 302]]);
    assert.notDeepEqual(out, notes, `${how} ${q}`); assert.ok(out.length && out.every((o) => o[2] >= 0 && o[2] <= 7 && o[0] > 0));
  }
});
test('odd saves do no harm', () => {
  for (const o of [{ mail: 5 }, { mail: { theirs: [[1, 2]] } }, { song: 'x' }, { song: { notes: [[1, 2, 99], null] } }, { letters: -4, told: 'constructor' }]) { const b = readBrook({ spring: 500, ...o }); assert.equal(b.mail, null); assert.equal(b.letters, 0); assert.equal(b.told, null); }
});
