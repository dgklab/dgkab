import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { newGame } from './helpers.js'; import { clueFor, since } from '../src/systems/clues.js'; import { CLUES } from '../src/data/clues.js';
import { WILDLIFE } from '../src/data/world.js'; import { SPECIES } from '../src/data/species.js'; import { FISH } from '../src/data/fish.js';

test('there is a clue for everything one can meet, and none gives the name away', () => {
  for (const [page, all] of [['wildlife', WILDLIFE.filter((w) => w.when !== 'healed')], ['species', SPECIES.filter((q) => q.inSlice)], ['fish', FISH]]) for (const q of all) {
    const c = CLUES[page][q.id]; assert.ok(c, `${page} ${q.id}`); assert.ok(!c.toLowerCase().includes((q.short ?? q.name).toLowerCase()), `${q.id} is named`); assert.doesNotMatch(c, /\d|!/);
  }
});
test('when an animal is about, the clue is about it and not about one that sleeps', () => {
  const s = newGame(5).state; s.journal = {}; for (const w of WILDLIFE) if (!['owl', 'robin', 'snail'].includes(w.id)) s.journal[`wildlife:${w.id}`] = 1;
  for (const [t, type, id] of [[0.95, 'clear', 'owl'], [0.5, 'clear', 'robin']]) { s.time.t = t; s.weather.type = type; assert.equal(clueFor(s, 'wildlife'), CLUES.wildlife[id]); }
  s.time.t = 0.95; s.weather.type = 'rain'; s.journal['wildlife:owl'] = 1; assert.equal(clueFor(s, 'wildlife'), CLUES.wildlife.snail);
});
test('one clue at a time: about who is about just now, the same all day, and none when all are met', () => {
  const g = newGame(5), s = g.state; s.time.t = 0.95; s.time.day = 4;
  const at = clueFor(s, 'wildlife'); assert.ok([CLUES.wildlife.owl, CLUES.wildlife.firefly, CLUES.wildlife.deer].includes(at), at); assert.equal(clueFor(s, 'wildlife'), at);
  assert.equal(clueFor(s, 'species'), CLUES.species[SPECIES.find((q) => s.journal[`species:${q.id}`] === undefined).id]);
  for (const w of WILDLIFE) if (w.when !== 'healed') s.journal[`wildlife:${w.id}`] = 1; assert.equal(clueFor(s, 'wildlife'), CLUES.wildlife.healed);
  for (const w of WILDLIFE) s.journal[`wildlife:${w.id}`] = 1; for (const q of SPECIES) s.journal[`species:${q.id}`] = 1; s.fishing = { kinds: Object.fromEntries(FISH.map((f) => [f.id, [1, 9]])), letters: 0 };
  for (const p of ['wildlife', 'species', 'fish']) assert.equal(clueFor(s, p), null);
  assert.equal(since(0), 'the first spring'); assert.equal(since(22), 'the second winter');
});
// The lasting rule: do not list or count what is to come.
test('the notebook has no rows of question marks and does not count what is left', () => {
  const src = ['ui', 'materialsView'].map((f) => readFileSync(new URL(`../src/ui/${f}.js`, import.meta.url), 'utf8')).join('');
  assert.doesNotMatch(src, /'\?\?\?'|Undiscovered|<h4>Not found|(LEGEND|NEIGHBOURS|PAGES|WILDLIFE|FISH|POIS)\.length\}/);
});
