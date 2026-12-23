import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewState, validate } from '../src/core/state.js';
import { Game } from '../src/core/game.js';
import { Folk } from '../src/systems/folk.js';
import { USES, partOf } from '../src/data/uses.js';
import { TEMPLATES, PATRONS } from '../src/data/commissions.js';
import { ITEMS } from '../src/data/items.js';
import { mulberry32 } from '../src/core/rng.js';
import { boardOf, fulfil, pinNote } from '../src/systems/commissions.js';
import { handOver, inUse, useTouches, updateUses, lookAtUse, unseen, readUses } from '../src/systems/uses.js';

const world = (seed = 5) => { const g = new Game(createNewState({ seed }), { dayLength: 720 }); g.state.time.day = 2; g.state.time.t = 0.4; g.folk ?? new Folk(g); return g; };

test('whatever the regulars ask for has a use, and every part can be asked for', () => {
  const s = createNewState({ seed: 1 }), hit = new Set(), r = mulberry32(3);
  for (const id of ITEMS.map((i) => i.id)) s.seen[id] = true;
  for (const type of ['workbench', 'sawmill', 'carpentry', 'carving', 'campfire']) s.buildings.push({ id: s.buildings.length + 1, type, x: 1, z: 1, rot: 0 });
  s.commissions.by = Object.fromEntries(Object.keys(PATRONS).map((k) => [k, 3]));
  for (const t of TEMPLATES.filter((q) => USES[q.patron])) for (let i = 0; i < 160; i++) { s.time.day = i % 12; if (!t.needs(s)) continue; const id = partOf(t.patron, Object.keys(t.make(r, s).wants)[0]); assert.ok(id, t.id); hit.add(`${t.patron}.${id}`); }
  for (const [who, u] of Object.entries(USES)) for (const p of u.parts) { assert.ok(hit.has(`${who}.${p.id}`), `${who}.${p.id} never comes`); assert.ok(p.says && p.line); assert.doesNotMatch(p.line, /\b(he|she|his|hers|him|her)\b(?! says| made| has| is a)/i, `${who}.${p.id}`); }
});
test('handed over today, in use tomorrow, and told of once', () => {
  const g = world(), s = g.state, said = []; g.on('inUse', (e) => said.push(e));
  s.buildings.push({ id: 9, type: 'notice_board', x: g.terrain.start.x + 1, z: g.terrain.start.z + 2, rot: 0 }); g.reindex?.();
  const note = pinNote(g, { t: 'kindling', patron: 'tobben', wants: { kindling: 3 }, text: '', skill: 'forestry', xp: 1, gift: {} }); s.inventory.kindling = 3;
  assert.ok(fulfil(g, note.id).ok); assert.deepEqual(s.folk.uses.tobben, { fire: { day: 2, seen: false } }); assert.equal(useTouches(s).length, 0); assert.equal(updateUses(g, g.folk), false);
  s.time.day++; assert.ok(updateUses(g, g.folk)); assert.equal(updateUses(g, g.folk), false); assert.equal(said.length, 1);
  const t = g.folk.touches.find((q) => q.use === 'tobben'); assert.ok(t, 'also when nobody lives here yet'); assert.ok(!g.walkable(t.x, t.z));
  const r = lookAtUse(g, 'tobben'); assert.ok(r.fresh); assert.ok('use:tobben.fire' in s.journal); assert.equal(unseen(s).length, 0); assert.ok(!lookAtUse(g, 'tobben').fresh);
  assert.ok(boardOf(s).done);
});
test('what comes new is shown first, and what is there stays there', () => {
  const g = world(8), s = g.state; handOver(s, 'maren', 'pine_plank', 0); handOver(s, 'maren', 'birch_chair', 1); handOver(s, 'maren', 'oak_plank', 2); g.folk.layout();
  assert.deepEqual(inUse(s, 'maren').map(([id]) => id), ['deck', 'chair']); const t = g.folk.touches.find((q) => q.use === 'maren'); assert.ok(t); assert.equal(t.kind, 'water');
  assert.equal(lookAtUse(g, 'maren').id, 'deck'); assert.equal(lookAtUse(g, 'maren').id, 'chair'); handOver(s, 'maren', 'cord', 1); g.folk.layout();
  const u = g.folk.touches.find((q) => q.use === 'maren'); assert.deepEqual([u.x, u.z], [t.x, t.z]); assert.match(u.says, /rope/); assert.equal(lookAtUse(g, 'maren').id, 'rope');
});
test('all six find their places in several worlds', () => {
  for (const seed of [3, 7, 12, 21, 77]) { const g = world(seed), s = g.state; for (const [who, u] of Object.entries(USES)) for (const p of u.parts) (s.folk.uses[who] ??= {})[p.id] = { day: 0, seen: false }; g.folk.layout(); assert.equal(g.folk.touches.filter((t) => t.use).length, 6, `seed ${seed}`); }
});
test('older games remember the last thing, and nonsense is left out', () => {
  const s = createNewState({ seed: 4 }); s.commissions.last = { isa: { item: 'bark_basket', day: 0 }, ylva: { item: 'kindling', day: 0 } }; s.time.day = 3; delete s.folk.uses;
  const v = validate(JSON.parse(JSON.stringify(s))); const g = new Game(v, { dayLength: 720 }); g.folk ?? new Folk(g); assert.deepEqual(g.state.folk.uses, { isa: { skep: { day: 0, seen: false } } });
  assert.deepEqual(readUses({ uses: { isa: { constructor: { day: 1 }, skep: { day: 'x' } }, toString: { a: 1 }, maren: 4 } }), { uses: {} });
});
