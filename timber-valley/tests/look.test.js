import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FORESTERS, FIGURES, hasLook, lookOf, DEFAULT_LOOK, LOOK_KEYS, JACKET_COLORS, HAT_COLORS } from '../src/data/look.js';
import { upgradeSettings, DEFAULT_SETTINGS } from '../src/core/state.js';
import { TUNES, LOOP, BAR, PHRASE, stepOf, notesAt, tuneFor, Conductor } from '../src/data/music.js';

const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

test('look: settings of any age give a complete look', () => {
  assert.deepEqual(lookOf({}), DEFAULT_LOOK);
  const old = lookOf({ hat: '#4f6b8a', jacket: '#4f6b4a' });
  assert.ok(HAT_COLORS.includes(old.hat) && old.hat !== DEFAULT_LOOK.hat, 'a hat chosen before 0.9 stays blue');
  assert.equal(old.jacket, DEFAULT_LOOK.jacket, 'the old dark green gives way to the new coat');
  const chosen = { ...DEFAULT_LOOK, hair: 'curly', beard: 'full', hatStyle: 'none' };
  assert.deepEqual(lookOf(chosen), chosen);
  const more = { ...DEFAULT_LOOK, hair: 'braids', face: 'both', neck: 'scarf' };
  assert.deepEqual(lookOf(more), more);
  assert.equal(lookOf({ hair: 'bun' }).neck, 'collar', 'nobody changes clothes in an update');
  assert.deepEqual(lookOf({ hair: '<b>', skin: 7, jacket: null }), DEFAULT_LOOK);
  assert.deepEqual(Object.keys(DEFAULT_LOOK).sort(), [...LOOK_KEYS].sort());
});

test('look: every coat and hat stands out against dark woods', () => {
  for (const c of [...JACKET_COLORS, ...HAT_COLORS]) for (const green of ['#2f4a26', '#3f6b3a']) {
    const [a, b] = [lum(c), lum(green)];
    assert.ok((a + 0.05) / (b + 0.05) >= 1.35, `${c} on ${green}`);
  }
});

test('sound settings: music replaces the nature bed once, then choices are kept', () => {
  const s = upgradeSettings({ music: 0.2, ambience: 0.8, sfx: 0.4 });
  assert.equal(s.ambience, 0); assert.equal(s.music, DEFAULT_SETTINGS.music); assert.equal(s.sfx, 0.4);
  const again = upgradeSettings({ ...s, ambience: 0.5, music: 0 });
  assert.equal(again.ambience, 0.5); assert.equal(again.music, 0);
});

test('music: minute-long tunes, in key, that do not repeat every minute', () => {
  assert.deepEqual(Object.keys(TUNES), ['day', 'night', 'winter', 'high', 'meadow', 'company']);
  const major = new Set([0, 2, 4, 5, 7, 9, 11]), mountain = new Set([...major, 6]); // both fourths, but never in the same bar
  for (const [name, { chords, melody, lead }] of Object.entries(TUNES)) {
    assert.equal(chords.length * BAR, LOOP);
    assert.ok(LOOP * stepOf(name) > 50 && LOOP * stepOf(name) < 75, name);
    for (const n of [...chords.flat(), ...melody.map((m) => m[1])]) assert.ok((name === 'high' ? mountain : major).has(((n % 12) + 12) % 12), `${name}: ${n} is in the scale`);
    chords.forEach((c, b) => { const pcs = new Set([...c, ...melody.filter((m) => Math.floor(m[0] / BAR) === b).map((m) => m[1])].map((n) => ((n % 12) + 12) % 12)); assert.ok(!(pcs.has(5) && pcs.has(6)), `${name}, bar ${b + 1}`); });
    for (const [t, , len] of melody) assert.ok(t % BAR + len <= BAR, 'notes stay inside their bar');
    const tune = (round) => Array.from({ length: LOOP }, (_, i) => notesAt(round * LOOP + i, name)).flat();
    const count = (list, v) => list.filter((n) => n.voice === v).length;
    assert.equal(count(tune(0), lead), melody.length);
    assert.ok(count(tune(2), lead) < melody.length, 'the melody rests every third round');
    assert.ok(count(tune(0), 'tap') && count(tune(0), 'drop') && !count(tune(0), 'brush'));
  }
  const size = (n) => Array.from({ length: LOOP }, (_, i) => notesAt(i, n)).flat().length;
  assert.ok(size('night') < size('day'), 'nights are sparser');
});

test('music: the tune follows the hour and the season, but only between phrases', () => {
  assert.equal(tuneFor({ night: 0, season: 'summer' }), 'day');
  assert.equal(tuneFor({ night: 0, season: 'winter' }), 'winter');
  assert.equal(tuneFor({ night: 1, season: 'winter' }), 'night');
  assert.equal(tuneFor({ place: 'meadow' }), 'meadow'); assert.equal(tuneFor({ place: 'alpine' }), 'high'); assert.equal(tuneFor({ place: 'alpine', season: 'winter' }), 'winter');
  assert.equal(tuneFor({ night: 1, company: true }), 'company');
  const c = new Conductor();
  for (let i = 0; i < 5; i++) assert.equal(c.step({ night: 0 }).tune, 'day');
  // Night falls in the middle of a phrase: the phrase is played out first.
  for (let i = 5; i < PHRASE; i++) assert.equal(c.step({ night: 1 }).tune, 'day');
  const link = Array.from({ length: BAR }, () => c.step({ night: 1 }));
  assert.ok(link.every((s) => s.linking && s.tune === 'night'));
  assert.ok(link[0].notes.some((n) => n.voice === 'pad'), 'the link carries the harmony over');
  const first = c.step({ night: 1 });
  assert.ok(!first.linking && first.notes.some((n) => n.voice === 'bass'));
  // Wavering light around dusk never causes a change inside a phrase.
  let changes = 0, last = 'night';
  for (let i = 1; i < PHRASE; i++) { const t = c.step({ night: i % 2 }).tune; if (t !== last) changes++; last = t; }
  assert.equal(changes, 0);
});

test('look: codes written before the new clothes still dress the same person', () => {
  // The order is part of every invitation and painted stone: add only at the end.
  assert.deepEqual(LOOK_KEYS, ['skin', 'hairColor', 'hat', 'jacket', 'trousers', 'scarf', 'face', 'neck', 'hair', 'beard', 'hatStyle', 'coat', 'pack', 'paint', 'figure']);
  const old = LOOK_KEYS.slice(0, 11).map((k) => DEFAULT_LOOK[k]);
  assert.deepEqual(lookOf(Object.fromEntries(LOOK_KEYS.map((k, i) => [k, old[i]]))), DEFAULT_LOOK);
});

test('two foresters: whole, equal in every choice, and nobody is changed by an update', () => {
  assert.deepEqual(FORESTERS.map((f) => f.id).sort(), ['man', 'woman']);
  for (const f of FORESTERS) { assert.deepEqual(lookOf(f.look), f.look, 'every part of it can be chosen in Settings'); assert.deepEqual(Object.keys(f.look).sort(), [...LOOK_KEYS].sort()); assert.ok(f.line); }
  const [a, b] = FORESTERS.map((f) => f.look); assert.ok(LOOK_KEYS.filter((k) => a[k] !== b[k]).length >= 9, 'two people, not one in two colours');
  assert.equal(lookOf({ hair: 'curly' }).figure, 'plain', 'whoever has played before looks as before'); assert.equal(FIGURES.length, 3);
  assert.ok(!hasLook({}) && !hasLook({ ...DEFAULT_LOOK }) && hasLook({ hair: 'curly' }));
  for (const [figure] of FIGURES) for (const beard of ['none', 'full']) assert.equal(lookOf({ figure, beard, hair: 'plait' }).beard, beard, 'nothing is kept from anybody');
});
