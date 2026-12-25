import { test } from 'node:test'; import assert from 'node:assert/strict'; import { FALL, lasts, order } from '../src/systems/raising.js';
test('a building is put together from the ground up, and never keeps one waiting', () => {
  const list = [{ low: 2, x: 0, z: 0 }, { low: 0, x: 1, z: 0 }, { low: 0, x: 0, z: 0 }, { low: 1, x: 0, z: 0 }], at = order(list);
  assert.deepEqual(at, [1, 1 / 3, 0, 2 / 3]); assert.deepEqual(order([{ low: 0, x: 0, z: 0 }]), [0]);
  assert.ok(lasts(1) >= 1 && lasts(1) > FALL && lasts(2000) <= 5); assert.ok(lasts(20) < lasts(90));
});
