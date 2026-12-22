// Playing without a network needs every file, and all from the same build.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { filesFor, buildOf } from '../tools/offline.mjs';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('the list of files kept for offline play is complete and up to date', () => {
  const sw = read('sw.js'), list = [...sw.match(/const FILES = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(list, filesFor(), 'run node tools/offline.mjs');
  assert.equal(+sw.match(/const BUILD = (\d+)/)[1], buildOf(), 'run node tools/offline.mjs');
});

test('everything the page and its modules ask for is on the list', () => {
  const list = new Set(filesFor()), bare = (p) => p.replace(/\?.*/, '');
  for (const [, u] of read('index.html').matchAll(/(?:href|src)="([^"#:]+)"/g)) assert.ok(list.has(bare(u)), u);
  for (const f of list) if (f.startsWith('src/') && f.endsWith('.js')) for (const [, u] of read(f).matchAll(/(?:from|import\()\s*'(\.[^']+)'/g)) assert.ok(list.has(new URL(bare(u), `x://h/${f}`).pathname.slice(1)), `${f} asks for ${u}`);
  for (const i of JSON.parse(read('manifest.webmanifest')).icons) assert.ok(existsSync(new URL(`../${i.src}`, import.meta.url)), i.src);
});
