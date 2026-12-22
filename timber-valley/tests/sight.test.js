// What is not drawn must not be missed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Sight } from '../src/world/sight.js';

const cam = { x: 30, y: 1, z: 30, az: 0.7, elev: 0.62, w: 5, h: 9.5 };
// Where a point lands in the picture, worked out the long way round.
const onScreen = (c, [x, y, z]) => {
  const eye = [Math.sin(c.az) * Math.cos(c.elev), Math.sin(c.elev), Math.cos(c.az) * Math.cos(c.elev)], right = [Math.cos(c.az), 0, -Math.sin(c.az)];
  const up = [eye[1] * right[2] - eye[2] * right[1], eye[2] * right[0] - eye[0] * right[2], eye[0] * right[1] - eye[1] * right[0]], d = [x - c.x, y - c.y, z - c.z], dot = (a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
  return [dot(right), dot(up)];
};

test('everything in the picture is sent, also after it has moved a little', () => {
  const s = new Sight(); assert.ok(s.sees(0, 0, 0, 1, 1), 'before the first look, all of it');
  assert.ok(s.look(cam));
  let sent = 0, all = 0;
  for (const moved of [cam, { ...cam, x: cam.x + 0.7, z: cam.z - 0.6 }]) {
    if (moved !== cam) assert.ok(!s.look(moved), 'not worth asking again');
    for (let x = 0; x < 64; x += 0.5) for (let z = 0; z < 64; z += 0.5) {
      const y = Math.sin(x * 0.3) * 2 + 1, tall = 4.5, seen = s.sees(x, y, z, tall, 1.6); all++; if (seen) sent++;
      for (const h of [0, tall / 2, tall]) { const [u, v] = onScreen(moved, [x, y + h, z]); if (Math.abs(u) <= cam.w && Math.abs(v) <= cam.h) assert.ok(seen, `${x},${z} at ${h}`); }
    }
  }
  assert.ok(sent / all < 0.25, `${sent} of ${all}`);
});

test('turning, zooming and walking on ask again; standing still does not', () => {
  const s = new Sight(); s.look(cam);
  assert.ok(!s.look({ ...cam })); assert.ok(s.look({ ...cam, az: 0.8 })); assert.ok(s.look({ ...cam, w: 6, h: 11 })); assert.ok(s.look({ ...cam, w: 6, h: 11, x: 32 }));
});
