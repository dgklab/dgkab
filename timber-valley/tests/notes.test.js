import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { Notes, readNotes, ASKS } from '../src/systems/notes.js';
import { createNewState } from '../src/core/state.js';
import { Game } from '../src/core/game.js';

const box = (v = null) => ({ v, getItem() { return this.v; }, setItem(_, t) { this.v = t; } });
test('a tester’s notes say how long, where one stopped and where one stood still', () => {
  const store = box(), n = new Notes(store); let at = 1e12;
  for (let i = 0; i < 300; i++) n.tick(1, i < 200 ? 'g_oak' : 'g_sawmill', i < 210 || i > 290, false, at += 1000);
  n.put(); const m = new Notes(store); at += 86400e3; for (let i = 0; i < 90; i++) m.tick(1, 'g_beams', true, false, at += 1000);
  const text = m.lines().join('\n'); assert.match(text, /5 min, stopped at “Raise a sawmill/); assert.match(text, /2 min, stopped at “Square beams/); assert.match(text, /Longest without a touch: 81 s, at “Raise a sawmill/);
  assert.doesNotMatch(text + store.v.replace(/"end":\d+/g, ''), /name|\d{4}-/);
});
test('a short pause is the same sitting, a walk is not standing still, and nonsense is turned away', () => {
  const n = new Notes(box()); let at = 1e12; n.tick(1, null, true, false, at); n.put(); n.tick(1, null, true, false, at + 60e3); assert.equal(n.sittings.length, 1);
  for (let i = 0; i < 100; i++) n.tick(1, null, false, true, at + 61e3); assert.equal(n.still, null);
  for (const t of ['nonsense', '[]', '{"sittings":[1,{"goal":"nope"},null],"still":{"secs":"x"}}']) assert.deepEqual(new Notes(box(t)).sittings, []);
  assert.equal(readNotes({ sittings: Array(40).fill({ goal: null, secs: 1 }) }).sittings.length, 12); assert.ok(ASKS.some((q) => /rest of the game/.test(q)));
});
test('the notes are not part of a world: nothing of them is saved in it', () => {
  assert.equal(JSON.stringify(createNewState({ seed: 1 })).includes('sittings":['), false);
});
test('the forest grows as much in long steps as in short ones', () => {
  const grown = (parts) => { const s = createNewState({ seed: 12345 }), g = new Game(s, { dayLength: 720 }); s.trees.forEach((t) => { if (!t.stump) { t.stage = 0; t.g = 0; } }); if (parts) for (let i = 0; i < 300; i++) g.update(1); else g.catchUp(300); return s.trees.filter((t) => !t.stump).reduce((n, t) => n + t.stage + t.g, 0) / s.trees.length; };
  const a = grown(true), b = grown(false); assert.ok(Math.abs(a - b) / a < 0.08, `${a} and ${b}`);
});
test('what a phone has to read stays small', () => {
  const root = new URL('../', import.meta.url), size = (d) => readdirSync(new URL(d, root), { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(`${d}${e.name}/`) : statSync(new URL(d + e.name, root)).size), 0);
  assert.ok(size('vendor/') < 850e3, `the library is ${size('vendor/')}: it should be the compact one (docs/ARCHITECTURE.md)`);
  assert.match(readFileSync(new URL('vendor/three.core.js', root), 'utf8').slice(0, 200), /@license[^]*MIT/);
});
