// Painted stones: a guest's greeting, sent back as a short code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { GREETINGS, MAX_STONES, writeGreeting, layGreeting, stonesHere, stoneAt, letGo, isGreeting } from '../src/systems/greetings.js';
import { writeInvitation, readInvitation } from '../src/systems/visits.js';
import { DEFAULT_SETTINGS, serialize, deserialize } from '../src/core/state.js';
import { placeModule } from '../src/systems/modules.js';
import { travelTo } from '../src/systems/travel.js';

test('there and back: invitation, visit, greeting, stone', async () => {
  const host = newGame(77), { state: there } = await readInvitation(await writeInvitation(host.state, DEFAULT_SETTINGS));
  Object.assign(there.player, { x: 30.5, z: 40.5 });
  const code = writeGreeting(there, 3, 'Ängby <b>skog</b>', { ...DEFAULT_SETTINGS, hair: 'braids' }); assert.ok(isGreeting(code) && code.length < 400, `${code.length}`);
  const r = layGreeting(host, ` ${code.slice(0, 40)}\n${code.slice(40)} `); assert.ok(r.ok, r.reason);
  assert.equal(r.stone.name, 'Ängby <b>skog</b>'); assert.equal(r.stone.look.hair, 'braids'); assert.ok(Math.hypot(r.stone.x - 30, r.stone.z - 40) < 7 && host.walkable(r.stone.x, r.stone.z));
  assert.equal(stoneAt(host.state, r.stone.x + 0.5, r.stone.z + 0.5), r.stone);
  assert.match(layGreeting(host, code).reason, /already/); assert.match(layGreeting(newGame(5), code).reason, /another valley/);
  const back = deserialize(serialize(host.state)); assert.deepEqual(back.greetings, host.state.greetings);
  letGo(host, r.stone); assert.equal(stonesHere(host.state).length, 0);
});

test('a stone stays in the valley it was left in, and there is an end to them', () => {
  const g = newGame(77), at = { seed: 77, place: 'alpine', player: { x: 30, z: 30 } };
  assert.match(layGreeting(g, writeGreeting(at, 0, 'A', DEFAULT_SETTINGS)).reason, /High Valley/);
  for (let i = 0; i < MAX_STONES; i++) assert.ok(layGreeting(g, writeGreeting({ seed: 77, player: { x: 30, z: 40 } }, i % GREETINGS.length, `F${i}`, DEFAULT_SETTINGS)).ok);
  assert.equal(new Set(g.state.greetings.map((c) => `${c.x},${c.z}`)).size, MAX_STONES, 'side by side'); assert.match(layGreeting(g, writeGreeting({ seed: 77, player: { x: 30, z: 40 } }, 1, 'More', DEFAULT_SETTINGS)).reason, /room/);
  travelTo(g.state, 'alpine'); assert.equal(stonesHere(g.state).length, 0);
});

test('damaged and made-up codes are turned away', () => {
  const g = newGame(77), enc = (o) => `TVG1.${btoa(JSON.stringify(o)).replace(/=+$/, '')}`;
  for (const c of ['', 'TVG1.', 'TVG1.%%%%%%%%%%', 'TVG9.abcdefghij', enc({}), enc([77]), enc([77, 'constructor', 5, 5, 0, 'x', []]), enc([77, 'vale', 5, 5, 99, 'x', []]), enc([77, 'vale', 5.5, 5, 0, 'x', []]), enc([77, 'vale', -5, 5, 0, 'x', null]), enc([77, 'vale', 5, 5, 'length', 'x', []])]) assert.equal(layGreeting(g, c).ok, false, c);
  assert.equal(g.state.greetings.length, 0);
  const s = JSON.parse(serialize(g.state)); (s.state ?? s).greetings = [null, 5, { p: 'vale', x: 3, z: 3, line: 1 }, { p: 'moon', x: 3, z: 3, line: 1 }]; assert.equal(deserialize(JSON.stringify(s)).greetings.length, 1);
});

test('building on a stone sets it beside the house', () => {
  const g = newGame(77); g.state.known.m_floor = true; g.state.inventory.pine_plank = 40;
  const { stone } = layGreeting(g, writeGreeting({ seed: 77, player: { x: g.terrain.start.x, z: g.terrain.start.z } }, 1, 'A', DEFAULT_SETTINGS)), was = [stone.x, stone.z];
  const r = placeModule(g, 'm_floor', ...was, 0, 'pine'); assert.ok(r.ok, r.reason);
  assert.notDeepEqual([stone.x, stone.z], was); assert.ok(!g.isOccupied(stone.x, stone.z)); assert.ok(Math.hypot(stone.x - was[0], stone.z - was[1]) < 3);
});
