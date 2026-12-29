// Sharpness that gives way when the device cannot keep up, and the frame meter.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Sharpness, FrameMeter, StartMeter, SCALES } from '../src/core/pace.js';

// A device whose frame time depends on how many pixels it draws.
const play = (s, ms, frames, goal) => { let changes = 0; for (let i = 0; i < frames; i++) if (s.frame(ms(s.scale, i), goal)) changes++; return changes; };

test('a quick device keeps the full picture', () => {
  const s = new Sharpness(); assert.equal(play(s, (k, i) => 16.7 + (i % 50 === 0 ? 40 : 0), 5000), 0); assert.equal(s.scale, 1);
});
test('a slow one steps down until it keeps up, and no further', () => {
  const s = new Sharpness(); play(s, (k) => Math.max(16.7, 6 + 22 * k * k), 5000);
  assert.ok(s.scale < 1 && 6 + 22 * s.scale ** 2 < 21, `${s.scale}`);
  const at = s.scale; assert.equal(play(s, (k) => Math.max(16.7, 6 + 22 * k * k), 5000), 0, 'and stays there'); assert.equal(s.scale, at);
  const weak = new Sharpness(); play(weak, (k) => 80 * k * k, 9000); assert.equal(weak.scale, SCALES.at(-1));
});
test('low power mode is not mistaken for a slow device', () => {
  const s = new Sharpness(); play(s, () => 33.3, 5000); assert.equal(s.scale, 1, 'the sharp picture comes back');
  assert.equal(play(s, () => 33.3, 5000), 0);
  const saver = new Sharpness(); assert.equal(play(saver, () => 33.3, 5000, 1000 / 30), 0, 'nor is the battery saver');
});
test('putting the game away is not a slow frame', () => {
  const s = new Sharpness(); assert.equal(play(s, () => 60000, 5000), 0);
  const m = new FrameMeter(); for (let i = 0; i < 200; i++) m.frame(60000, 'day'); assert.equal(m.of('day'), null);
});
test('the meter tells the usual speed and the slow moments apart', () => {
  const m = new FrameMeter(); for (let i = 0; i < 1000; i++) m.frame(i % 10 === 0 ? 50 : 16.6, 'day'); for (let i = 0; i < 300; i++) m.frame(16.6, 'night');
  const d = m.of('day'); assert.equal(d.fps, 50); assert.ok(d.low >= 19 && d.low <= 21, `${d.low}`);
  assert.equal(m.of('night').fps, 60); assert.ok(m.of('night').low >= 58);
  assert.match(m.report({ version: 1 }), /version: 1\nday: 50 frames a second, slowest 5% at 20 .*\nnight: 60/);
});
test('how a visit began: every stop counts, and a minute in the background does not', () => {
  const m = new StartMeter(); assert.deepEqual(m.lines(), []); m.took = { wait: 2512, land: 300, models: 1100, programs: 2300 };
  for (let i = 0; i < 100; i++) m.frame(20, i / 50); m.frame(430, 3); m.frame(60000, 4); for (let i = 0; i < 10; i++) m.frame(25, 12); m.frame(500, 61);
  const [wait, ready, ...spans] = m.lines(); assert.equal(wait, 'start: 2.5 s from the tap to the valley'); assert.match(ready, /land 0.3 s, models 1.1 s, drawing 2.3 s/);
  assert.equal(spans.length, 2); assert.match(spans[0], /^second 0–10: 42 frames a second, 1 stops over 0.1 s, longest 430 ms$/); assert.match(spans[1], /^second 10–30: 40 frames/);
  assert.ok(new FrameMeter().report({ version: '1' }, m.lines()).includes(wait));
});
