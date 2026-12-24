import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GOALS } from '../src/data/goals.js';
import { THREADS, NIGHT, MINE, WHEN_ALL_IS_DONE } from '../src/data/threads.js';
import { LONG_AWAY } from '../src/data/away.js';
import { threadOf, homecoming } from '../src/systems/homecoming.js';
import { summaryOf } from '../src/core/summary.js';
import { createNewState } from '../src/core/state.js';
import { Game } from '../src/core/game.js';

const upTo = (id) => { const s = createNewState({ seed: 12345 }); for (const g of GOALS) { if (g.id === id) break; s.goalsDone[g.id] = 1; } return s; };
const settings = { dayLength: 720 };

test('there is one thread to pick up at every step of the way, and none is said twice', () => {
  assert.deepEqual(Object.keys(THREADS).sort(), GOALS.map((g) => g.id).sort());
  const said = GOALS.map((g) => threadOf(upTo(g.id)));
  said.forEach((t, i) => assert.ok(t && t.length > 12, GOALS[i].id)); assert.equal(new Set(said).size, said.length);
  assert.equal(threadOf(upTo(null)), WHEN_ALL_IS_DONE);
  assert.equal(summaryOf(upTo('g_oak')).next, THREADS.g_oak, 'the front page says it too');
});
test('a thread is an invitation: short, and never a debt or a number', () => {
  for (const t of [...Object.values(THREADS), ...NIGHT, ...MINE, WHEN_ALL_IS_DONE]) {
    assert.ok(t.split(' ').length <= 17, t); assert.doesNotMatch(t, /\d|\bmust\b|\bshould\b|\blate\b|hurry|\bwaiting\b|missed|reward|streak|hours?\b/i, t);
  }
});
test('your own tree is what you hear of first, and where the view goes', () => {
  const s = upTo('g_cabin_ruin'), g = new Game(s, settings), tree = s.trees.find((t) => t.sp === 'pine' && !t.stump);
  Object.assign(tree, { planted: true, day: 0, stage: 0, g: 0.1 });
  const r = homecoming(s, g.catchUp(LONG_AWAY)); assert.match(r.lines[0].says, /^The pine you planted/);
  assert.deepEqual(r.at, { x: tree.x + 0.5, z: tree.z + 0.5 }); assert.equal(r.lines.length, 2); assert.ok(NIGHT.includes(r.lines[1].says));
});
test('a tree that stands as it stood is not spoken of, and what was made is said by name', () => {
  const s = upTo('g_near'), g = new Game(s, settings), tree = s.trees.find((t) => t.stage === 3 && !t.stump); tree.planted = true;
  s.buildings.push({ id: 900, type: 'workbench', x: 30, z: 30, rot: 0 }); s.jobs.push({ id: 7, recipe: 'wb_pine_plank', times: 1, left: 3, total: 3 });
  const id = s.jobs[0].recipe, sum = g.catchUp(1200); if (sum.made) assert.equal(sum.made, id);
  const r = homecoming(s, sum); assert.ok(!r.lines.some((l) => /you planted/.test(l.says))); assert.ok(r.lines.some((l) => /left in the making (is|are) done/.test(l.says))); assert.deepEqual(r.at, { x: 30.5, z: 30.5 });
});
test('never more than two things, and no count of anything', () => {
  for (const goal of [GOALS[0], GOALS[12], GOALS[26]]) for (const secs of [1000, LONG_AWAY, 9 * LONG_AWAY]) {
    const s = upTo(goal.id), g = new Game(s, settings); for (const t of s.trees.slice(0, 5)) { t.planted = true; t.stage = 0; t.g = 0; }
    const r = homecoming(s, g.catchUp(secs)); assert.ok(r.lines.length <= 2); assert.doesNotMatch(r.lines.map((l) => l.says).join(' ') + r.thread, /\d/);
    if (secs > LONG_AWAY) break;
  }
});
test('a game that has only been put away has had its time, too', () => {
  const m = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(m, /this\.put = Date\.now\(\)/); assert.match(m, /this\.comeBack\(\(Date\.now\(\) - this\.put\) \/ 1000\)/);
});
