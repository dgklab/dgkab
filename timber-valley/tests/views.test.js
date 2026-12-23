import test from 'node:test';
import assert from 'node:assert/strict';
import { Album } from '../src/core/album.js';
import { Views, viewDue, viewName, viewKey, VIEWS } from '../src/core/views.js';
import { newGame } from './helpers.js';

const memory = () => { const m = new Map(); return { all: async () => [...m.values()], put: async (p) => m.set(p.id, p), remove: async (id) => m.delete(id) }; };
const SRC = 'data:image/jpeg;base64,AAAA';

test('the first when there is a cabin, then one for every season, from the same spot', async () => {
  const s = newGame(7).state, v = new Views(new Album(memory(), 90)); await v.ready; s.weather.type = 'clear';
  assert.equal(viewDue(s, []), null); s.buildings.length = 0; assert.equal(viewDue(s, []), null); s.buildings.push({ id: 9e5, type: 'cabin', x: 20, z: 20, rot: 0 });
  const at = viewDue(s, []); assert.deepEqual(at, { x: 21, z: 21 }); v.add(s, at, SRC); assert.equal(viewDue(s, v.of(s)), null);
  s.buildings.at(-1).x = 40; s.time.day = 3; s.time.t = 0.2; assert.equal(viewDue(s, v.of(s)), null, 'not until the season has its colours');
  s.time.day = 4; s.time.t = 0.5; assert.deepEqual(viewDue(s, v.of(s)), at); s.weather.type = 'rain'; assert.equal(viewDue(s, v.of(s)), null); s.weather.type = 'clear';
  s.place = 'alpine'; assert.equal(viewDue(s, v.of(s)), null); s.place = 'vale'; v.add(s, at, SRC); assert.equal(viewDue(s, v.of(s)), null); assert.equal(viewName(v.of(s)[0]), 'Summer, day 5');
});

test('the first one stays, other valleys keep theirs, and a copy does not see the future', async () => {
  const s = newGame(7).state, t = newGame(8).state, v = new Views(new Album(memory(), 90)); await v.ready; assert.notEqual(viewKey(s), viewKey(t)); v.add(t, { x: 1, z: 1 }, SRC);
  for (let i = 0; i < 20; i++) { s.time.day = i * 3 + 1; v.add(s, { x: 1, z: 1 }, SRC); }
  const l = v.of(s); assert.equal(l.length, VIEWS); assert.equal(l.at(-1).day, 1); assert.equal(l[0].day, 58); assert.equal(v.of(t).length, 1); s.time.day = 1; assert.equal(v.of(s).length, 1);
});
