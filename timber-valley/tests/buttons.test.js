// Every button leads somewhere: what a button says it does (data-a on panels,
// data-ctx on cards, data-m on bars) is looked for in the handler that hears it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const ui = readFileSync(new URL('../src/ui/ui.js', import.meta.url), 'utf8'), main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');

const cards = ui.indexOf("closest('[data-ctx]')"), panels = ui.indexOf("closest('[data-a]')");
const heard = (part) => new Set([...part.matchAll(/\ba === '([\w-]+)'/g), ...[...part.matchAll(/\[([^\]]*)\]\.includes\(a\)/g)].flatMap((m) => [...m[1].matchAll(/'([\w-]+)'/g)])].map((m) => m[1]));
const asked = (src, attr) => new Set([...src.matchAll(new RegExp(`data-${attr}=["']?([\\w-]+)`, 'g'))].map((m) => m[1]));

test('every button on a card and in a panel has somebody listening', () => {
  assert.ok(cards > 0 && panels > cards);
  const onCards = heard(ui.slice(cards, panels)), inPanels = heard(ui.slice(panels));
  assert.ok(onCards.size > 20 && inPanels.size > 20);
  assert.deepEqual([...asked(ui, 'ctx')].filter((a) => !onCards.has(a)), [], 'on cards');
  assert.deepEqual([...asked(ui, 'a')].filter((a) => !inPanels.has(a)), [], 'in panels');
});
test('every button on a bar has somebody listening', () => {
  const m = new Set([...main.matchAll(/\bm === '([\w-]+)'/g), ...main.matchAll(/m\.startsWith\('([\w-]+):/g)].map((x) => x[1]));
  assert.deepEqual([...asked(main, 'm')].filter((a) => !m.has(a)), []);
});
