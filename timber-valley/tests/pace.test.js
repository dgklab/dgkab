// Sharpness that gives way when the device cannot keep up, and the frame meter.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Sharpness, FrameMeter, SCALES } from '../src/core/pace.js';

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
