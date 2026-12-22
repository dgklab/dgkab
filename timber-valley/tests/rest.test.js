import { test } from 'node:test';
import assert from 'node:assert/strict';
import { restSpot, inYard } from '../src/systems/rest.js';

const state = (buildings) => ({ buildings });

test('rest: no seat nearby, no rest', () => {
  assert.equal(restSpot(state([]), 10, 10), null);
  assert.equal(restSpot(state([{ type: 'bench', x: 20, z: 20, rot: 0 }]), 10, 10), null);
});

test('rest: sits on a nearby bench, facing the way it faces', () => {
  const s = restSpot(state([{ type: 'bench', x: 10, z: 10, rot: 1 }]), 11, 12);
  assert.equal(s.kind, 'bench');
  assert.deepEqual([s.x, s.z], [10.5, 10.5]);
  assert.equal(s.heading, -Math.PI / 2);
});

test('rest: sits by a fire, facing it; a bench nearby is preferred', () => {
  const fire = { type: 'campfire', x: 10, z: 10, rot: 0 };
  const s = restSpot(state([fire]), 12.5, 10.5);
  assert.equal(s.kind, 'fire');
  assert.deepEqual([s.x, s.z], [12.5, 10.5]); // stays where they are
  assert.ok(Math.abs(s.heading - -Math.PI / 2) < 1e-9); // looks towards -x, at the fire
  assert.equal(restSpot(state([fire, { type: 'bench', x: 13, z: 11, rot: 0 }]), 12.5, 10.5).kind, 'bench');
});

test('carry: the yard is near a woodpile or workshop, not a planter', () => {
  assert.equal(inYard(state([{ type: 'planter', x: 10, z: 10, rot: 0 }]), 10, 11), false);
  assert.equal(inYard(state([{ type: 'woodpile', x: 10, z: 10, rot: 0 }]), 10, 12), true);
  assert.equal(inYard(state([{ type: 'woodpile', x: 10, z: 10, rot: 0 }]), 10, 16), false);
  // A 2×3 cabin reaches further than a 1×1 woodpile.
  assert.equal(inYard(state([{ type: 'cabin', x: 10, z: 10, rot: 0 }]), 11, 15.3), true);
  assert.equal(inYard(state([{ type: "woodpile", x: 10, z: 10, rot: 0 }]), 11, 15.3), false);
});
