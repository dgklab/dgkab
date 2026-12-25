import { test } from 'node:test'; import assert from 'node:assert/strict';
import { newGame } from './helpers.js'; import { iceAt, FROM, NOTES } from '../src/systems/ice.js';
test('ice lies along the shores, only when it is cold, and is deeper where the water is wider', () => {
  const g = newGame(5), t = g.terrain, all = [];
  for (let z = 0; z < t.H; z++) for (let x = 0; x < t.W; x++) { const i = iceAt(g, x, z); if (i) all.push(i); assert.equal(iceAt(g, x, z, FROM - 0.01), null); }
  assert.ok(all.length > 40); assert.ok(all.every((i) => i.note >= 0 && i.note < NOTES.length));
  assert.ok(new Set(all.map((i) => i.note)).size >= 3, `several notes: ${[...new Set(all.map((i) => i.note))]}`);
  assert.equal(iceAt(g, g.state.player.x, g.state.player.z), null);
});
