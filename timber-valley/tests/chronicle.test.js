// The story so far: made of what is already in the save, whatever its age.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { newGame } from './helpers.js';
import { chronicle, asText } from '../src/systems/chronicle.js';
import { deserialize } from '../src/core/state.js';
import { SPECIES } from '../src/data/species.js';
import { POIS, WILDLIFE } from '../src/data/world.js';
import { BUILDINGS } from '../src/data/buildings.js';
import { FISH } from '../src/data/fish.js';
import { PATRONS } from '../src/data/commissions.js';

const sound = (text) => { assert.ok(!/undefined|null|NaN|\[object|\{|  |\.\.|and and| a [aeio]/.test(text.replace(/\n/g, ' ').replace(/ {2,}/g, ' ')), text); };

test('a new valley has a first page, and saves of every age have a story', () => {
  const c = chronicle(newGame(1).state); assert.equal(c.length, 1); assert.equal(c[0].title, 'The first spring'); assert.ok(c[0].now);
  const dir = new URL('./fixtures/', import.meta.url);
  for (const f of readdirSync(dir).filter((n) => n.startsWith('save-'))) { const t = asText(deserialize(readFileSync(new URL(f, dir), 'utf8'))); sound(t); assert.match(t, /You got to know the pine/, f); }
});

test('everything there is to remember makes a sentence', () => {
  const s = newGame(1).state, all = [...SPECIES.flatMap((x) => [`species:${x.id}`, `figured:${x.id}`, `ancient:${x.id}`, `exquisite:${x.id}`]), ...POIS.map((x) => `poi:${x.id}`), ...WILDLIFE.map((x) => `wildlife:${x.id}`),
    ...BUILDINGS.map((x) => `building:${x.id}`), ...FISH.map((x) => `fish:${x.id}`), ...Object.keys(PATRONS).map((k) => `favourite:${k}`), ...Object.keys(PATRONS).map((k) => `keeps:${k}`), 'letter:1', 'letter:2', 'glory:spring', 'freebuild', 'cat', 'season:summer', 'plant:anemone', 'site:burnt', 'nonsense:x', 'odd'];
  all.forEach((k, i) => { s.journal[k] = i % 60; }); s.time.day = 70; s.cat = { coat: 'calico', day: 5, name: null }; sound(asText(s));
  s.journal = Object.fromEntries(all.map((k) => [k, 0])); sound(asText(s));
  s.journal = { 'species:pine': -4, 'poi:old_cabin': 'x', 'wildlife:robin': null }; assert.doesNotThrow(() => asText(s));
});

test('quiet seasons are nobody’s fault', () => {
  const s = newGame(1).state; s.journal = { 'species:pine': 0 }; s.time.day = 100;
  const c = chronicle(s); assert.deepEqual(c.map((x) => x.lines[0]), ['You got to know the pine.', 'Then came a long quiet time, and the trees grew.', 'It has only just begun.']);
});
