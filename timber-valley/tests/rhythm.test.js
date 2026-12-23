import test from 'node:test';
import assert from 'node:assert/strict';
import { shapeOf, may, HOURS, ROOM, WANTS } from '../src/systems/rhythm.js';
import { newGame } from './helpers.js';

test('no two days have the same timetable for long, and nothing happens twice in the same hour', () => {
  for (const seed of [5, 7, 77]) {
    const days = Array.from({ length: 60 }, (_, d) => shapeOf(seed, d));
    for (const d of days) { const h = Object.values(d).filter((v) => v !== null); assert.equal(new Set(h).size, h.length); assert.ok(h.every((v) => HOURS.includes(v))); if (d.today !== null) assert.ok(d.today <= 0.6, 'in daylight'); }
    assert.ok(new Set(days.map((d) => JSON.stringify(d))).size > 25); assert.ok(days.some((d) => d.today === null) && days.some((d) => d.tale === null)); assert.ok(days.every((d) => d.arc !== null && d.asks !== null));
    for (let i = 1; i < days.length - 1; i++) assert.ok(new Set(days.slice(i - 1, i + 2).map((d) => JSON.stringify(d))).size > 1);
    assert.deepEqual(shapeOf(seed, 9), days[9], 'the same day is the same after a reload');
  }
});

test('one thing at a time: after something has been told there is room before the next', () => {
  const g = newGame(7), s = g.state; s.time.day = 3; s.time.t = 0.8; s.playTime = 1000; assert.ok(may(g, 'arc'));
  for (const e of WANTS) { s.playTime += 1000; g.folk.toldAt = -1e9; g.emit(e, { sky: {}, day: {}, id: 'x' }); assert.equal(may(g, 'arc'), false, e); s.playTime += ROOM; assert.ok(may(g, 'arc'), e); }
});

test('gifts lie on the step when it gets light, not at midnight', () => {
  const g = newGame(7), s = g.state; s.folk.who = { tobben: { n: 3, g: 0, spots: {} } }; const at = []; g.on('doorstep', () => at.push(s.time.t));
  s.time.day = 1; s.time.t = 0.999; for (let i = 0; i < 2600; i++) { g.updateTime(0.1); g.folk.update(0.1); } assert.equal(at.length, 1); assert.ok(at[0] > 0.24 && at[0] < 0.26);
});
