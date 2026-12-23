import test from 'node:test';
import assert from 'node:assert/strict';
import { SKIES, SKY_BY_ID } from '../src/data/skies.js';
import { DAY_BY_ID } from '../src/data/days.js';
import { readSkies, updateSkies, skyNow, skyWord, couldCome, omenNow, skyDay, SKY_REST } from '../src/systems/skies.js';
import { begin, touchToday, couldBe } from '../src/systems/days.js';
import { updateArcs } from '../src/systems/arcs.js';
import { chronicle } from '../src/systems/chronicle.js';
import { underway } from '../src/systems/underway.js';
import { newGame } from './helpers.js';

const valley = (seed = 5) => { const g = newGame(seed), s = g.state; s.folk.who = { isa: { n: 3, g: 0 }, tobben: { n: 3, g: 0 } }; return g; };

test('every one of them has its words, its hours and something to do', () => {
  const words = new Set();
  for (const k of SKIES) {
    assert.ok(k.from < k.to && k.to < 1, k.id); assert.equal(k.says.length, 3); assert.ok(DAY_BY_ID[k.day]?.sky, k.id); assert.ok(k.title.length < 42);
    for (const w of [k.omen, k.title, k.text, k.after, k.was, ...k.says]) { assert.ok(!words.has(w)); words.add(w); assert.doesNotMatch(w, /\b(he|she|his|her|him)\b/i); }
    assert.doesNotMatch(k.omen, new RegExp(`\\b${k.id}\\b`, 'i'), 'a sign, never an announcement');
  }
  for (const d of [0, 3, 6, 9]) assert.ok(SKIES.filter((k) => k.seasons.includes(['spring', 'summer', 'autumn', 'winter'][d / 3])).length >= 3);
});

test('over three years: a sign the evening before, days between, all of them seen, in their own season', () => {
  const g = valley(), s = g.state, omens = [], skies = []; g.on('omen', (e) => omens.push([s.time.day, e.id])); g.on('sky', (e) => skies.push([s.time.day, e.id]));
  for (let day = 0; day < 36; day++) for (let t = 0; t < 1; t += 0.01) { s.time.day = day; s.time.t = t; updateSkies(g); const n = skyNow(s); if (n) assert.equal(s.weather.type, SKY_BY_ID[n.id].weather); }
  assert.ok(skies.length >= 9 && skies.length <= 13, `${skies.length}`); assert.equal(new Set(skies.map((e) => e[1])).size, SKIES.length);
  assert.deepEqual(skies[0], [0, 'stars']); // the first night comes without a sign
  skies.forEach(([d, id], i) => { if (i) assert.deepEqual(omens[i - 1], [d - 1, id]); if (i) assert.ok(d - skies[i - 1][0] >= SKY_REST); if (i) assert.ok(SKY_BY_ID[id].seasons.includes(['spring', 'summer', 'autumn', 'winter'][Math.floor(d / 3) % 4])); });
  assert.match(chronicle(s).map((c) => c.lines.join(' ')).join(' '), /One day /);
});

test('the first night the stars come loose for whoever has just come, and one of them can be found', () => {
  const g = newGame(5), s = g.state; const had = []; g.on('sky', (e) => had.push(e.id)); for (let t = 0.3; t < 1; t += 0.01) { s.time.t = t; updateSkies(g); } assert.deepEqual(had, ['stars']);
  s.time.day = 1; s.time.t = 0.3; assert.ok(begin(g, g.folk)); assert.equal(s.folk.today.id, 'fallen_star'); const t = g.folk.touches.find((q) => q.today); assert.ok(t); touchToday(g, t); assert.ok(g.folk.touches.some((q) => q.keep));
  s.time.day = 2; s.folk.today = null; assert.equal(begin(g, g.folk), false, 'then nothing until somebody lives here');
});

test('nothing before anybody lives here, nor the day of the evening for everybody', () => {
  const g = newGame(5), s = g.state; s.time.day = 2; s.time.t = 0.8; updateSkies(g); assert.equal(s.folk.sky, null);
  const h = valley(); h.state.time.t = 0.8; h.state.folk.feast = { kind: 'dance', day: 1, n: 1, held: false }; updateSkies(h); assert.equal(h.state.folk.sky, null);
});

test('people have a feeling, then talk of it, then remember it; stories wait a day', () => {
  const g = valley(), s = g.state; s.folk.sky = { id: 'fog', day: 1, omen: true, on: false }; s.time.day = 0; s.time.t = 0.8;
  assert.ok(omenNow(s)); assert.equal(skyWord(s, 0), SKY_BY_ID.fog.omen); assert.equal(skyWord(s, 1), null); assert.equal(underway(s), SKY_BY_ID.fog.omen);
  s.time.day = 1; s.time.t = 0.4; updateSkies(g); assert.ok(SKY_BY_ID.fog.says.includes(skyWord(s, 0))); assert.equal(underway(s), SKY_BY_ID.fog.title); assert.ok(skyDay(s)); assert.equal(updateArcs(g), false);
  s.time.t = 0.6; assert.equal(skyNow(s), null); s.time.day = 2; assert.equal(skyWord(s, 0), SKY_BY_ID.fog.after); s.time.day = 3; assert.equal(skyWord(s, 0), null);
});

test('what there is to do is there while it lasts, a star the morning after, and never on a usual day', () => {
  const g = valley(8), s = g.state; const today = () => { begin(g, g.folk); return s.folk.today?.id ?? null; }; assert.ok(!couldBe(s).some((d) => d.sky));
  s.folk.sky = { id: 'fog', day: 1, omen: true, on: true }; s.time.day = 1; s.time.t = 0.25; assert.equal(today(), null); s.time.t = 0.3; assert.equal(today(), 'fog_bell');
  s.time.day = 6; s.folk.sky = { id: 'moon', day: 6, omen: true, on: true }; s.time.t = 0.4; const usual = today(); assert.ok(usual && !DAY_BY_ID[usual].sky, 'a day like any other before it'); s.time.t = 0.82; assert.equal(today(), 'moon_pail');
  s.time.day = 7; s.folk.sky = { id: 'stars', day: 7, omen: true, on: true }; s.time.t = 0.9; begin(g, g.folk); assert.notEqual(s.folk.today?.id, 'fallen_star');
  s.time.day = 8; s.time.t = 0.3; assert.equal(today(), 'fallen_star'); touchToday(g, g.folk.touches.find((t) => t.today)); assert.ok(s.folk.kept.fallen_star);
});

test('nonsense in a save does no harm', () => {
  assert.deepEqual(readSkies({ sky: { id: 'constructor', day: 1 }, skies: { fog: 'a', toString: 2, moon: 4 } }), { sky: null, skies: { moon: 4 } });
  assert.deepEqual(readSkies({ sky: { id: 'fog', day: 2.5 } }).sky, { id: 'fog', day: 2, omen: false, on: false }); assert.deepEqual(readSkies({}), { sky: null, skies: {} });
  const g = valley(); assert.ok(couldCome(g.state, 1).length >= 3);
});
