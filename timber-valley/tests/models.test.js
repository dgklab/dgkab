// Everything the rules ask for has a shape. A missing one stops the picture,
// and node cannot load the shapes themselves (they need the 3D library).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const all = (dir) => readdirSync(new URL(`../src/${dir}/`, import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => [f, readFileSync(new URL(`../src/${dir}/${f}`, import.meta.url), 'utf8')]);
test('every model that is asked for exists', () => {
  const made = new Map();
  for (const [f, text] of all('world')) for (const [, name] of text.matchAll(/(?:^|[\s{,;])([thoy]_[a-z0-9]+)\s*(?:\(\w|:)/gm)) made.set(name, f);
  assert.ok(made.size > 80, `${made.size} found`); let asked = 0;
  for (const [f, text] of [...all('systems'), ...all('data')]) for (const [, name] of text.matchAll(/['`"]([thoy]_[a-z0-9]+)['`"]/g)) { asked++; assert.ok(made.has(name), `${name}, asked for in ${f}`); }
  assert.ok(asked > 80, `${asked} asked for`);
});
