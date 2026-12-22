// The photo album: kept beside the save, never in it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Album, ALBUM_SIZE, fitWithin, captionOf } from '../src/core/album.js';
import { cover } from '../src/ui/postcard.js';

const memory = () => { const m = new Map(); return { m, all: async () => [...m.values()], put: async (p) => { m.set(p.id, p); }, remove: async (id) => { m.delete(id); } }; };
const pic = (n = 'Stillwood Valley') => ({ src: 'data:image/jpeg;base64,AAAA', name: n, place: 'Stillwood Valley', season: 'Spring', day: 3, t: 0.8 });

test('pictures are kept, newest first, and can be let go', async () => {
  const store = memory(), a = await new Album(store).load();
  const one = a.add(pic('A'), 1000), two = a.add(pic('B'), 1000); await a.saving;
  assert.ok(two.id > one.id, 'two in the same moment'); assert.deepEqual((await new Album(store).load()).list.map((p) => p.name), ['B', 'A']);
  a.remove(two.id); await a.saving; assert.deepEqual((await new Album(store).load()).list.map((p) => p.name), ['A']);
});

test('a full album says no rather than losing a picture; damaged ones are left out', async () => {
  const store = memory(), a = await new Album(store).load(); assert.ok(ALBUM_SIZE >= 12);
  for (let i = 0; i < ALBUM_SIZE; i++) assert.ok(a.add(pic(), i + 1)); assert.equal(a.add(pic(), 99), null); assert.equal(a.list.length, ALBUM_SIZE);
  await new Promise((r) => setTimeout(r)); store.m.set(5, { id: 5, src: 'javascript:alert(1)', name: 'x' }); await a.saving; assert.equal((await new Album(store).load()).list.length, ALBUM_SIZE - 1);
});

test('without storage the pictures last as long as the page', async () => {
  const no = async () => { throw new Error('denied'); }, a = await new Album({ all: no, put: no, remove: no }).load();
  assert.equal(a.kept, false); assert.ok(a.add(pic(), 1)); await a.saving; assert.equal(a.list.length, 1);
});

test('sizes, captions and the postcard frame', () => {
  assert.deepEqual(fitWithin(1170, 2532, 1600), [739, 1600]); assert.deepEqual(fitWithin(800, 600, 1600), [800, 600]);
  assert.equal(captionOf(pic()), 'Spring, day 3 · evening'); assert.equal(captionOf({ ...pic(), place: 'The High Valley', t: 0.05 }), 'The High Valley · Spring, day 3 · night');
  const [x, y, w, h] = cover(1000, 2000, 400, 300); assert.ok(x === 0 && Math.abs(w / h - 4 / 3) < 1e-9 && y > 0 && y + h <= 2000);
});
