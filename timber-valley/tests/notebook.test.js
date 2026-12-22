// The notebook of whoever lived here before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { PAGES, pagesFound, wholeNotebook, everyLandmarkHasOne } from '../src/data/notebook.js';
import { BUILDING_BY_ID } from '../src/data/buildings.js';
import { checkUnlocks } from '../src/systems/progress.js';
import { restSpot } from '../src/systems/rest.js';

test('a page at every landmark, none too long for the card', () => {
  assert.ok(everyLandmarkHasOne()); assert.equal(new Set(PAGES.map((p) => p.poi)).size, PAGES.length);
  for (const p of PAGES) assert.ok(p.text.length < 205, `${p.poi}: ${p.text.length}`);
});

test('pages come with the landmarks, and the whole notebook brings the bench for two', () => {
  const g = newGame(5), got = []; g.on('unlock', (e) => got.push(e.id));
  assert.equal(pagesFound(g.state), 0);
  for (const [i, p] of PAGES.entries()) { assert.ok(!got.includes('bench_two')); g.visitPoi(p.poi); assert.equal(pagesFound(g.state), i + 1); }
  checkUnlocks(g);
  assert.ok(wholeNotebook(g.state)); assert.equal(got.filter((id) => id === 'bench_two').length, 1);
  assert.equal(BUILDING_BY_ID.bench_two.seat, true);
  const s = { buildings: [{ type: 'bench_two', x: 4, z: 4, rot: 0 }], modules: [] };
  assert.equal(restSpot(s, 5, 6).kind, 'bench');
});
