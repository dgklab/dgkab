// Kitchen beds: sown once, ripe for as long as you like.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, build } from './helpers.js';
import { CROPS, GROW, PICK } from '../src/data/garden.js';
import { DISHES } from '../src/data/dishes.js';
import { sow, stageOf, pickBed, pickAround } from '../src/systems/garden.js';
import { serialize, deserialize } from '../src/core/state.js';
import { writeInvitation, readInvitation } from '../src/systems/visits.js';

function bed() { const g = newGame(9); g.state.known.garden_bed = true; Object.assign(g.state.inventory, { pine_plank: 9, bark: 9, branch: 9 }); return [g, build(g, 'garden_bed', 'pine')]; }

test('sown, grown, picked, and back again without being asked', () => {
  const [g, b] = bed(), stages = [];
  g.on('rebuilt', ({ building }) => stages.push(stageOf(building)));
  assert.equal(stageOf(b), -1); assert.ok(!sow(g, b, 'roses')); assert.ok(sow(g, b, 'peas')); assert.equal(pickBed(g, b), 0);
  for (let i = 0; i < GROW + 5; i++) g.update(1);
  assert.deepEqual(stages, [0, 1, 2, 3]);
  for (let i = 0; i < GROW * 3; i++) g.update(1);
  assert.equal(stageOf(b), 3, 'it waits, and does not wither');
  assert.equal(pickBed(g, b), PICK); assert.equal(g.state.inventory.peas, PICK); assert.equal(stageOf(b), 0);
  g.catchUp(GROW + 60); assert.equal(stageOf(b), 3, 'and grows while you are away');
});

test('one basket for the beds side by side', () => {
  const [g, b] = bed(), more = [[1, 0], [0, 1], [30, 0]].map(([dx, dz], i) => ({ ...b, id: 800 + i, x: b.x + dx, z: b.z + dz, crop: 'potatoes', grown: GROW }));
  g.state.buildings.push(...more); Object.assign(b, { crop: 'peas', grown: GROW });
  assert.equal(pickAround(g, b), PICK * 3); assert.equal(g.state.inventory.potatoes, PICK * 2); assert.equal(stageOf(more[2]), 3);
});

test('every crop goes into a dish', () => { for (const c of CROPS) assert.ok(DISHES.some((d) => d.in[c.id]), c.id); });

test('saves and invitations carry the bed as it stands', async () => {
  const [g, b] = bed(); sow(g, b, 'squash'); for (let i = 0; i < GROW * 0.7; i++) g.update(1);
  const same = (s) => s.buildings.find((q) => q.type === 'garden_bed');
  assert.equal(stageOf(same(deserialize(serialize(g.state)))), 2);
  const r = await readInvitation(await writeInvitation(g.state, {}));
  assert.equal(same(r.state).crop, 'squash'); assert.equal(stageOf(same(r.state)), 2);
  assert.equal(stageOf({ type: 'garden_bed', crop: 'constructor', grown: 5 }), -1);
});
