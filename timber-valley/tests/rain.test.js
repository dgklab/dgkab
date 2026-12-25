// Rain that stops: whoever draws it is told what the weather was before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newGame } from './helpers.js';
import { SITES } from '../src/data/restoration.js';
import { WILDLIFE } from '../src/data/world.js';
import { about } from '../src/systems/clues.js';

test('a change of weather says what it was', () => {
  const g = newGame(1), seen = []; g.on('weather', (e) => seen.push(e));
  g.rnd = Object.assign(() => 0.1, g.rnd); g.state.weather = { type: 'rain', left: 0.1 }; g.update(0.2);
  assert.deepEqual(seen, [{ type: 'clear', was: 'rain' }]);
});

test('every animal in the journal is one the world can show, and there is an hour when it is about', () => {
  const view = readFileSync(new URL('../src/world/wildlife.js', import.meta.url), 'utf8'), main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  for (const w of WILDLIFE) { assert.ok((view + main).includes(`'${w.id}'`) || SITES.some((c) => c.brings === w.id), w.id); if (w.when !== 'healed') assert.ok([0.1, 0.5, 0.75].some((t) => ['clear', 'rain'].some((type) => about({ time: { t }, weather: { type } }, w))), `${w.id}: nobody knows when ${w.when} is`); }
  // One name for one thing: `near` is how far off animals are noticed.
  assert.equal(view.split('const near =').length, 2);
});
