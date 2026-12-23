// The play about your valley: what is in it is true, and nothing is left unsaid.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { SCENE, END, TOUR, LEAST, SCENES, AGAIN } from '../src/data/play.js';
import { playDue, updatePlay, script, endPlay, playWord, playTouches, canPlayNow, readPlay, writePlay, openPlay, isPlay, curtainUp, setScene, act, moveBy, STICK } from '../src/systems/play.js';
import { serialize, deserialize } from '../src/core/state.js';

function valley(rich = true) {
  const g = newGame(7), s = g.state, home = (type, i) => { const b = { id: s.nextId++, type, x: 10 + i * 4, z: 10, rot: 0, mat: 'pine', day: 0 }; s.buildings.push(b); return b; };
  home('cabin', 0); ['solve', 'isa', 'tobben'].forEach((id, i) => { s.folk.who[id] = { day: 0, b: home(`home_${id}`, i + 1).id, n: 1, g: 0, spots: {} }; });
  if (rich) { s.stats.felled = { pine: 30, oak: 4 }; s.stats.planted = 12; s.cat = { coat: 'black', day: 1, name: 'Miso' }; s.brook = { spring: 900, day: 0, links: [[900, 901]], bells: { 901: 1, 902: 2, 903: 3 }, sent: 0, away: 0, met: true, letters: 1 }; s.folk.what = { id: 'owls', day: 1, n: 1, had: [], told: 0 }; s.turned = [{ w: 'birch', p: '8'.repeat(16), who: 'solve', day: 1, seen: true }]; s.paint.last = '#93352a'; s.paint.day = 2; s.fishing.n = 2; s.pairs = [{ parts: [{ w: 'oak', p: '8'.repeat(16), by: 'you' }, { w: 'oak', p: '8'.repeat(16), by: 'they' }], day: 1, first: 1, at: 'home', as: null, seen: false }]; }
  s.time.day = 4; s.time.t = 0.4; return g;
}
test('there is no play until there is something to play about', () => {
  const g = valley(false); assert.ok(canPlayNow(g.state).length < LEAST); assert.ok(!playDue(g.state)); assert.ok(!updatePlay(g)); assert.deepEqual(script(g.state), []); assert.deepEqual(playTouches(g.state), []);
});
test('it is about what has happened here, with everything filled in, and the next one is another', () => {
  const g = valley(), s = g.state, up = []; g.on('stageUp', (e) => up.push(e.again)); assert.ok(updatePlay(g)); assert.ok(!updatePlay(g)); assert.equal(playTouches(s).length, 1);
  const one = script(s); assert.equal(one.length, SCENES + 1); assert.equal(one[0].id, 'door'); for (const q of one) for (const t of [q.a, q.b]) assert.ok(!/[{}]|undefined|null|NaN/.test(t), t); assert.deepEqual(deserialize(serialize(s)).folk.play, s.folk.play);
  s.time.day += 9; assert.ok(!playDue(s), 'it waits until one has the time'); assert.equal(endPlay(g, 'nonsense'), null); assert.equal(endPlay(g, 'food'), END.ways[1].line); assert.equal(playWord(s), null); s.time.day++; assert.equal(playWord(s), END.ways[1].later); assert.equal(s.folk.play.n, 1);
  endPlay(g, 'quiet'); assert.equal(s.folk.play.n, 1, 'once more is not a new one'); s.time.day += AGAIN; assert.ok(updatePlay(g)); assert.deepEqual(up, [false, true]); const two = script(s); assert.equal(two.filter((q) => q.id !== 'door' && one.some((o) => o.id === q.id)).length, 0);
});
test('every scene can be played, and none is too long to read', () => {
  const g = valley(), s = g.state; s.folk.done = { boats: [0, 1] }; s.folk.play = { n: 0, day: 0, seen: [], end: null, up: true, on: SCENE.map((q) => q.id) }; const all = script(s); const missing = SCENE.filter((q) => !all.some((o) => o.id === q.id)).map((q) => q.id); assert.deepEqual(missing.filter((id) => id !== 'advice'), []);
  for (const q of all) for (const t of [q.a, q.b]) assert.ok(t.length < 190, t); assert.match(all.find((q) => q.id === 'cat').b, /Miso/); assert.match(all.find((q) => q.id === 'given').b, /^“An owl!” cried Sölve/); assert.match(all.find((q) => q.id === 'colour').b, /^Red!/); assert.match(all.find((q) => q.id === 'trees').b, /34/);
});
test('what is missing is left out rather than made up', () => {
  const g = valley(), s = g.state; updatePlay(g); s.cat = null; s.brook = null; s.turned = []; s.pairs = []; s.folk.what = null; for (const q of script(s)) assert.ok(!/[{}]|undefined/.test(q.a + q.b)); assert.equal(readPlay({ play: 'x' }).play, null); assert.deepEqual(readPlay({ play: { on: ['cat', 'dragon'], end: 'dragon', n: -1 } }).play, { n: 0, day: 0, seen: [], end: null, up: false, on: ['cat'] });
});
test('a play can be sent to somebody, and says the same there', () => {
  const g = valley(), s = g.state; s.forestName = 'Åsas <b>dal</b>'; s.folk.play = { n: 1, day: 0, seen: [], end: 'quiet', up: false, on: ['cat', 'tune', 'given', 'colour'] }; s.cat.name = 'Överste Ö';
  const code = writePlay(s, { me: s.turned[0], hat: '#b5563f', crowd: ['#112233', '#445566'] }); assert.ok(code.length < 700, `${code.length}`); const o = openPlay(`A very small play about it. https://example.org/#play=${code} `);
  assert.deepEqual(o.list, script(s)); assert.equal(o.name, 'Åsas <b>dal</b>'); assert.equal(o.end.id, 'quiet'); assert.deepEqual(o.me, { w: 'birch', p: '8'.repeat(16) }); assert.deepEqual(o.tune, [1, 2, 3]); assert.equal(o.crowd.length, 2);
  const inside = Buffer.from(code.slice(5), 'base64url').toString(); assert.deepEqual(Object.keys(JSON.parse(inside)).sort(), ['c', 'e', 'h', 'k', 'm', 'n', 's', 't'], 'no more than it needs');
});
test('nothing in a play from elsewhere is trusted', () => {
  const pack = (o) => 'TVP1.' + Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
  for (const bad of ['', null, 'hello', 'TVP1.', 'TVP1.%%%%%%%%%%', pack('not json at all'), pack([]), pack({}), pack({ s: 'x' }), pack({ s: [['dragon'], ['__proto__'], 7, null] }), pack('null'.repeat(3))]) assert.equal(openPlay(bad), null, String(bad)); assert.ok(!isPlay('TVV1z.abcdefghijk'));
  const o = openPlay(pack({ n: { a: 1 }, m: ['__proto__', 9], h: 'red;}', c: ['url(x)', '#aabbcc'], k: 'javascript:1', t: [1, -4, 9e9, 'x'], e: 'constructor', s: [['night'], ['night'], ['cat', { x: 1 }], ['wheel', '__proto__'], ['given', 'toString'], ['advice', 'constructor', 0], ['trees', 1e99, 2], ['colour', 'red']] }));
  assert.deepEqual(o.list.map((q) => q.id), ['door', 'night']); assert.equal(o.name, 'another valley'); assert.deepEqual(o.me, STICK); assert.equal(o.hat, '#b5563f'); assert.deepEqual(o.crowd, ['#aabbcc']); assert.equal(o.paint, null); assert.deepEqual(o.tune, [1]); assert.equal(o.end, null);
});
test('a scene answers when the forester gets there, with a finger or with keys', () => {
  const g = valley(); updatePlay(g); const l = curtainUp({ list: script(g.state), me: STICK }); assert.ok(!moveBy(l, 'ArrowRight'), 'the curtain is down');
  for (l.i = 0; l.i < l.list.length; l.i++) { setScene(l); for (let i = 0; i < 40; i++) assert.ok(!act(l, 0.03)); let n = 0; for (let k = 0; k < 8 && !l.done; k++) { moveBy(l, l.scene.x > l.x ? 'ArrowRight' : 'ArrowLeft'); for (let i = 0; i < 20; i++) n += act(l, 0.03); } assert.equal(n, 1, l.scene.id); }
  setScene(l); assert.equal(l.scene.id, 'end'); assert.ok(l.done);
});
test('the answer to whoever sent the play reads as something one would write', () => {
  assert.deepEqual(END.ways.map((w) => TOUR.reply('Mossy Hollow', w).split('At the end I said ')[1]), ['“It is not finished.”', '“Shall we eat?”', 'nothing at all.', '“Thank you for coming.”']);
});
