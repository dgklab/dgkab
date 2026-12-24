import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// An animation that begins at translate(-50%, …) is made for something that is
// centred in that way. On anything else it throws the thing half its own width
// to the left: until 2.10.1 every letter came sliding in from outside the edge.
const css = readFileSync(new URL('../css/style.css', import.meta.url), 'utf8').replace(/\/\*[^]*?\*\//g, '');
test('nothing slides in from the side by mistake', () => {
  const centred = [...css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)/g)].filter((m) => /translate(X)?\(-50%/.test(m[2])).map((m) => m[1]);
  assert.ok(centred.includes('bannerIn'));
  const wrong = [];
  for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const names = centred.filter((n) => new RegExp(`animation(-name)?:[^;]*(^|[\\s:,])${n}([\\s,;]|$)`).test(body));
    if (names.length && !/transform:\s*translate(X)?\(-50%/.test(body)) wrong.push(`${sel.trim()} (${names})`);
  }
  assert.deepEqual(wrong, []);
});
