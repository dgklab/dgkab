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
  // The same where another rule, for a phone on its side say, takes the centring away.
  const own = new Set([...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, , b]) => centred.some((n) => new RegExp(`animation:[^;]*(^|[\\s:,])${n}([\\s,;]|$)`).test(b))).map((m) => m[1].trim()));
  for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (own.has(sel.trim()) && /transform:\s*none/.test(body) && !/animation/.test(body)) wrong.push(`${sel.trim()} takes the centring away and keeps the animation`);
  assert.deepEqual(wrong, []);
});
