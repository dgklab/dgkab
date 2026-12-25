import { test } from 'node:test'; import assert from 'node:assert/strict'; import { FALL, lasts, lookOn, order } from '../src/systems/raising.js';
test('a building is put together from the ground up, and never keeps one waiting', () => {
  const list = [{ low: 2, x: 0, z: 0 }, { low: 0, x: 1, z: 0 }, { low: 0, x: 0, z: 0 }, { low: 1, x: 0, z: 0 }], at = order(list);
  assert.deepEqual(at, [1, 1 / 3, 0, 2 / 3]); assert.deepEqual(order([{ low: 0, x: 0, z: 0 }]), [0]);
  assert.ok(lasts(1) >= 1 && lasts(1) > FALL && lasts(2000) <= 5); assert.ok(lasts(20) < lasts(90));
});
test('those who are near look on until it stands, and nobody is taken from the fire or from a talk', () => {
  const v = (x, more = {}) => ({ x, z: 0, state: 'home', pause: 0, talk: 0, ...more }), near = v(3), far = v(30), sits = v(2, { state: 'sit' }), talks = v(2, { talk: 4 });
  assert.deepEqual(lookOn([near, far, sits, talks], { x: 0, z: 0 }, 3), [near]); assert.deepEqual(near.watch, { x: 0, z: 0 }); assert.ok(near.pause > 3 && near.pause < 6); assert.equal(sits.watch, undefined);
});
test('the one who has waited for a bridge is not held by its being built, and a talk ends a pause', async () => {
  const v = { x: 3, z: 0, state: 'home', pause: 0, talk: 0 }; assert.deepEqual(lookOn([v], { x: 0, z: 0 }, 3, v), []); assert.equal(v.pause, 0);
  for (const f of ['across', 'folk', 'visitors']) { const src = await (await import('node:fs/promises')).readFile(new URL(`../src/systems/${f}.js`, import.meta.url), 'utf8'); assert.match(src, /if \(v\.talk > 0\) \{ v\.pause = 0; v\.watch = null;/, f); }
});
