// What is it for? The answer, and what comes of it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { Folk } from '../src/systems/folk.js';
import { openSpring, wayToLake, dig, bedOf } from '../src/systems/brook.js';
import { updateTurning, frontOf, facing } from '../src/systems/turning.js';
import { canPlace } from '../src/systems/construction.js';
import { question, answer, updateMoments, asker } from '../src/systems/moments.js';
import { PURPOSES, DAYS } from '../src/data/purposes.js';
import { TURNED } from '../src/data/turning.js';
import { whatDue, whatQuestion, stageOf, updateWhat } from '../src/systems/purposes.js';
import { serialize, deserialize } from '../src/core/state.js';
import { BUILDING_BY_ID } from '../src/data/buildings.js';

const put = (g, type, x, z, rot = 0) => { const b = { id: g.state.nextId++, type, x, z, rot, mat: 'pine', day: 0 }; g.state.buildings.push(b); g.indexBuilding(b); return b; };
function made(kinds, seed = 7) {
  const g = newGame(seed), s = g.state, p = s.player, W = g.terrain.W; put(g, 'cabin', Math.floor(p.x) - 4, Math.floor(p.z)); assert.ok(openSpring(g)); dig(g, wayToLake(g));
  s.folk.who = { isa: { day: 0, b: 0, n: 1, g: 0, spots: {} }, tobben: { day: 0, b: 0, n: 1, g: 0, spots: {} } };
  for (const i of bedOf(s.brook).keys()) for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = i % W + a, z = Math.floor(i / W) + c, rot = facing(BUILDING_BY_ID.little_wheel, x, z, 0, (...q) => canPlace(g, 'little_wheel', ...q).ok); if (rot === null) continue;
    const [fx, fz] = frontOf(rot), spots = [1, 2, 3].flatMap((k) => [-1, 1].map((d) => [x - fx * k + fz * d, z - fz * k + fx * d])), cogs = [1, 2, 3].map((k) => [x - fx * k, z - fz * k]);
    if (![...spots, ...cogs].every((q) => canPlace(g, 'cog', ...q).ok)) continue;
    put(g, 'little_wheel', x, z, rot); for (const q of cogs) put(g, 'cog', ...q); kinds.forEach((k, n) => put(g, k, ...spots[n])); g.spare = spots.slice(kinds.length); updateTurning(g); g.folk ??= new Folk(g); g.folk.layout(); return g;
  }
  throw new Error('nowhere');
}

test('every purpose can be read, and belongs to something that turns', () => {
  for (const p of PURPOSES) { for (const k of p.of ?? []) assert.ok(TURNED[k], `${p.id}: ${k}`); assert.equal(p.then.length, DAYS.length); for (const w of [p.reply, ...p.then.map((t) => t.line)]) assert.ok(w.length > 40 && w.length < 230, `${p.id}: ${w.length}`); assert.ok(p.say.length < 34 && p.name.length < 34); }
  for (const k of Object.keys(TURNED)) if (!['workbench'].includes(k)) assert.ok(PURPOSES.some((p) => p.of?.includes(k)), `nothing to say of ${k}`);
});

test('three different things, and somebody asks; the guesses suit what is there', () => {
  const few = made(['birdhouse', 'birdhouse', 'bench']); assert.equal(whatDue(few.state), false);
  const g = made(['wicker_goose', 'torch', 'log_rack']), s = g.state; assert.ok(whatDue(s)); s.folk.mw = 400; updateMoments(g, 1); assert.ok(s.folk.mw <= 45, 'they do not wait long'); updateMoments(g, 60); assert.equal(s.folk.ask, 'what');
  const q = question(s); assert.equal(q.by, asker(s)); assert.equal(q.ways.length, 3); assert.equal(new Set(q.ways.map((w) => w.id)).size, 3); assert.deepEqual(question(s), q, 'the same if one asks again');
  for (const w of q.ways.slice(0, 2)) assert.ok(PURPOSES.find((p) => p.id === w.id).of.some((k) => ['wicker_goose', 'torch', 'log_rack'].includes(k)));
});

test('the sign goes up, they take you at your word, and it goes further still', () => {
  const g = made(['wicker_goose', 'torch', 'log_rack']), s = g.state, told = []; g.on('whatNext', (e) => told.push(e.k)); s.folk.mw = 0; updateMoments(g, 1); const name = question(s).ways[0].says, r = answer(g, 0); assert.equal(r.says, name); assert.ok(r.at, 'one can look over there');
  const signs = () => g.folk.touches.filter((t) => t.what); assert.equal(signs().length, 1); assert.equal(signs()[0].says, name); assert.equal(whatDue(s), false);
  s.time.t = 0.3; updateWhat(g); assert.deepEqual(told, []); s.time.day += 1; assert.equal(stageOf(s), 1); assert.ok(updateWhat(g)); assert.ok(!updateWhat(g)); g.folk.layout(); assert.ok(signs().length > 1); const first = signs()[0].line;
  s.time.day += 2; updateWhat(g); g.folk.layout(); assert.deepEqual(told, [1, 2]); assert.notEqual(signs()[0].line, first);
  const back = deserialize(serialize(s)); assert.deepEqual(back.folk.what, s.folk.what);
  assert.equal(whatDue(s), false); g.spare.slice(0, 2).forEach((q, i) => put(g, ['planter', 'bench'][i], ...q)); updateTurning(g); assert.ok(whatDue(s), 'it has changed'); const again = whatQuestion(s); assert.ok(again.ask.includes(name)); assert.equal(again.ways.at(-1).says, name);
  s.folk.ask = 'what'; const day = s.folk.what.day; answer(g, 2); assert.equal(s.folk.what.day, day, 'still that: nothing begins again');
  s.buildings = s.buildings.filter((b) => b.type !== 'little_wheel'); g.folk.layout(); assert.equal(signs().length, 0, 'no wheel, no sign');
});

test('made-up answers in a save are let go', () => {
  const g = made(['wicker_goose']), o = JSON.parse(serialize(g.state)); const st = o.state ?? o; st.folk.what = { id: 'constructor', day: -3 }; assert.equal(deserialize(JSON.stringify(o)).folk.what, null);
});
