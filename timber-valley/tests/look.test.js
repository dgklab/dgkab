import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lookOf, DEFAULT_LOOK, LOOK_KEYS, JACKET_COLORS, HAT_COLORS } from '../src/data/look.js';
import { upgradeSettings, DEFAULT_SETTINGS } from '../src/core/state.js';
import { CHORDS, MELODY, LOOP, BAR, STEP, notesAt } from '../src/data/music.js';

const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

test('look: settings of any age give a complete look', () => {
  assert.deepEqual(lookOf({}), DEFAULT_LOOK);
  const old = lookOf({ hat: '#4f6b8a', jacket: '#4f6b4a' });
  assert.ok(HAT_COLORS.includes(old.hat) && old.hat !== DEFAULT_LOOK.hat, 'a hat chosen before 0.9 stays blue');
  assert.equal(old.jacket, DEFAULT_LOOK.jacket, 'the old dark green gives way to the new coat');
  const chosen = { ...DEFAULT_LOOK, hair: 'curly', beard: 'full', hatStyle: 'none' };
  assert.deepEqual(lookOf(chosen), chosen);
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

test('music: a minute-long loop, in key, that does not repeat every minute', () => {
  assert.equal(LOOP, 128);
  assert.ok(LOOP * STEP > 50 && LOOP * STEP < 75);
  const major = new Set([0, 2, 4, 5, 7, 9, 11]);
  for (const n of [...CHORDS.flat(), ...MELODY.map((m) => m[1])]) assert.ok(major.has(((n % 12) + 12) % 12), `${n} is in the scale`);
  for (const [t, , len] of MELODY) assert.ok(t % BAR + len <= BAR, 'notes stay inside their bar');
  const tune = (round, o) => Array.from({ length: LOOP }, (_, i) => notesAt(round * LOOP + i, o)).flat();
  const count = (list, v) => list.filter((n) => n.voice === v).length;
  assert.equal(count(tune(0), 'kalimba'), MELODY.length);
  assert.ok(count(tune(2), 'kalimba') < MELODY.length, 'the melody rests every third round');
  assert.ok(tune(0, { night: true }).length < tune(0).length, 'nights are sparser');
  assert.ok(count(tune(0), 'tap') && count(tune(0), 'brush') && count(tune(0), 'drop'));
});
