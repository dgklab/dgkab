// Copying where there is no clipboard (src/ui/copy.js).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { copyText } from '../src/ui/copy.js';

let did, was; const box = (value = 'a report') => ({ value, focus() { did.push('focus'); }, select() { did.push('select'); }, setSelectionRange(a, b) { did.push([a, b]); }, style: {}, remove() { did.push('gone'); } });
const page = (ok) => { globalThis.document = { activeElement: null, body: { append() {} }, createElement: () => box(''), execCommand(c) { did.push(c); if (ok === null) throw new Error('no'); return ok; } }; };
const clipboard = (c) => Object.defineProperty(globalThis, 'navigator', { value: { clipboard: c }, configurable: true });
beforeEach(() => { did = []; was = Object.getOwnPropertyDescriptor(globalThis, 'navigator'); });
afterEach(() => { delete globalThis.document; if (was) Object.defineProperty(globalThis, 'navigator', was); });

test('the clipboard is used where there is one', async () => {
  let got; page(false); clipboard({ writeText: async (t) => { got = t; } }); assert.equal(await copyText('hello'), true); assert.equal(got, 'hello'); assert.deepEqual(did, []);
});
test('without one, or when it says no, the old way copies the whole box', async () => {
  for (const c of [undefined, { writeText: async () => { throw new Error('denied'); } }]) { did = []; page(true); clipboard(c); assert.equal(await copyText('a report', box()), true); assert.ok(did.includes('copy')); assert.deepEqual(did.find(Array.isArray), [0, 8]); }
});
test('when nothing works it says so, and leaves the text selected', async () => {
  for (const ok of [false, null]) { did = []; page(ok); clipboard(undefined); assert.equal(await copyText('a report', box()), false); assert.ok(!did.includes('gone')); assert.equal(await copyText('no box to show'), false); assert.ok(did.includes('gone')); }
});
