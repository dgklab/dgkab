import { MENDS } from '../src/data/ember.js';
import { CROPS } from '../src/data/garden.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPECIES, SLICE_SPECIES } from '../src/data/species.js';
import { ITEM_BY_ID } from '../src/data/items.js';
import { SEASONAL } from '../src/data/seasonal.js';
import { RECIPES, STATIONS } from '../src/data/recipes.js';
import { BUILDINGS, buildingCost } from '../src/data/buildings.js';
import { POIS } from '../src/data/world.js';
import { GOALS } from '../src/data/goals.js';

test('content volume meets the vertical slice brief', () => {
  assert.ok(SPECIES.length >= 15, 'at least 15 species defined');
  assert.equal(SLICE_SPECIES.length, 8, 'five species grow in the vale, one in the High Valley and two in the Water Meadows');
  assert.ok(RECIPES.length >= 20, `20+ recipes (have ${RECIPES.length})`);
  assert.ok(BUILDINGS.length >= 10, `10+ buildings (have ${BUILDINGS.length})`);
});

test('every recipe references real items and stations', () => {
  const ids = new Set();
  for (const r of RECIPES) {
    assert.ok(!ids.has(r.id), `duplicate recipe ${r.id}`); ids.add(r.id);
    assert.ok(STATIONS[r.station], `${r.id}: station ${r.station}`);
    if (r.station !== 'hand') assert.ok(BUILDINGS.some((b) => b.station === r.station), `${r.id}: no building provides ${r.station}`);
    for (const id of [...Object.keys(r.in), ...Object.keys(r.out)]) assert.ok(ITEM_BY_ID[id], `${r.id}: item ${id}`);
  }
});

test('every building cost (for every material choice) uses real items', () => {
  for (const b of BUILDINGS) {
    const options = b.slot ? b.slot.options : [null];
    for (const sp of options) for (const id of Object.keys(buildingCost(b, sp))) assert.ok(ITEM_BY_ID[id], `${b.id}/${sp}: ${id}`);
  }
});

test('every required item is obtainable (closure over yields, loot and recipes)', () => {
  const have = new Set(['hatchet', 'branch', 'bark', 'resin', 'coin']); // coins come from the trade (tests/trade.test.js)
  for (const s of SLICE_SPECIES) { have.add(`${s.id}_log`); have.add(`${s.id}_seed`); have.add(`${s.id}_figured`); }
  for (const p of POIS) for (const id of Object.keys(p.loot ?? {})) have.add(id);
  for (const d of SEASONAL) have.add(d.plant); // gathered in the vale
  for (const c of CROPS) have.add(c.id); // grown in a kitchen bed
  if (Object.keys(MENDS[0].ways[1].cost).every((id) => id === 'pine_plank' || have.has(id))) have.add('old_axe_head'); // under the roof of Ember’s cabin
  let changed = true;
  while (changed) {
    changed = false;
    for (const r of RECIPES) {
      if (Object.keys(r.in).every((id) => have.has(id))) for (const id of Object.keys(r.out)) if (!have.has(id)) { have.add(id); changed = true; }
    }
  }
  for (const b of BUILDINGS) {
    const sp = b.slot ? b.slot.options[0] : null;
    for (const id of Object.keys(buildingCost(b, sp))) assert.ok(have.has(id), `${b.id} needs unobtainable ${id}`);
  }
  for (const r of RECIPES) for (const id of Object.keys(r.in)) assert.ok(have.has(id), `${r.id} needs unobtainable ${id}`);
});

test('rare species unlock genuinely different crafting, not just value', () => {
  const silverUses = RECIPES.filter((r) => Object.keys(r.in).some((k) => k.startsWith('silverwood')));
  assert.ok(silverUses.some((r) => r.station === 'carving'), 'silverwood used for carvings');
  assert.ok(BUILDINGS.some((b) => Object.keys(b.cost).some((k) => k.startsWith('silverwood'))), 'silverwood needed for a landmark');
});

test('goals have unique ids', () => {
  assert.equal(new Set(GOALS.map((g) => g.id)).size, GOALS.length);
});

test('each timber has its own voice', async () => {
  const { FOLEY } = await import('../src/data/foley.js');
  const SPECIES = SLICE_SPECIES; // the timbers growing in the playable vale
  for (const sp of SPECIES) assert.ok(FOLEY[sp.id], `${sp.id} has a voice`);
  const sig = (v) => `${v.thunk[0]}|${v.crack[0]}|${v.tone?.[0] ?? '-'}|${v.saw}`;
  assert.equal(new Set(SPECIES.map((sp) => sig(FOLEY[sp.id]))).size, SPECIES.length, 'no two sound alike');
  // Denser wood knocks deeper and longer.
  assert.ok(FOLEY.oak.thunk[0] < FOLEY.pine.thunk[0] && FOLEY.oak.thunk[2] > FOLEY.birch.thunk[2]);
});
