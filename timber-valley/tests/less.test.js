import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FAMILIES } from '../src/data/materials.js';
import { SLICE_SPECIES } from '../src/data/species.js';
import { cardFor } from '../src/systems/materials.js';
import { createNewState } from '../src/core/state.js';

const met = (...ids) => ({ state: { ...createNewState({ seed: 5 }), seen: Object.fromEntries(ids.map((id) => [id, true])) } });
test('an everyday thing is told in one short line, and only the rare ones ask to be closed', () => {
  for (const id of ['pine_log', 'pine_seed', 'bark', 'branch', 'resin']) {
    const c = cardFor(met(id), id); assert.ok(c.short, id); assert.ok(c.short.split(' ').length <= 11, c.short);
  }
  for (const sp of SLICE_SPECIES) {
    const c = cardFor(met('pine_log', 'x', `${sp.id}_log`), `${sp.id}_log`); assert.ok(c.short, sp.id);
    assert.doesNotMatch(c.from, /\ba [AEIOU]/, c.from);
    assert.equal(cardFor(met(`${sp.id}_figured`), `${sp.id}_figured`)?.short ?? '', '', `${sp.id}: a rare find has a card of its own`);
  }
  for (const [k, f] of Object.entries(FAMILIES)) if (f.short) assert.ok(f.text && f.matters, `${k}: the whole story is still in the journal`);
});
test('the newcomer counts what there is to read', () => {
  const t = readFileSync(new URL('../tools/newcomer.mjs', import.meta.url), 'utf8'), m = t.match(/MOST = \{ words: (\d+), wide: (\d+), early: (\d+), closed: (\d+) \}/);
  assert.ok(m && +m[1] <= 1100 && +m[2] <= 1300 && +m[3] <= 460 && +m[4] <= 4, 'the limits only go down');
});
