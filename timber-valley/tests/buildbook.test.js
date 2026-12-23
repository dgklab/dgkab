import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, build } from './helpers.js';
import { howKnown, inBook, opensUp, standing, track, trackGoal, whereFrom } from '../src/systems/buildbook.js';
import { guideFor } from '../src/systems/guide.js';
import { BUILDINGS, BUILDING_BY_ID } from '../src/data/buildings.js';
import { addItem, isKnown } from '../src/systems/progress.js';
import { serialize, deserialize } from '../src/core/state.js';

test('every building is in the book from the first minute, with what it needs and how it is come by', () => {
  const g = newGame(4), s = g.state;
  for (const b of BUILDINGS.filter((q) => inBook(s, q))) {
    const st = standing(s, b); assert.ok(st.need > 0, b.id); assert.equal(st.ready, false);
    for (const r of st.rows) assert.ok(r.from.t && !/undefined/.test(r.from.t), `${b.id}: ${r.id}`);
    if (!isKnown(s, b)) assert.ok(howKnown(s, b).t && !/undefined/.test(howKnown(s, b).t), b.id); else assert.equal(howKnown(s, b), null);
  }
  assert.equal(howKnown(s, BUILDING_BY_ID.sawmill), null, 'the sawmill is there to be seen before there is a single plank'); assert.ok(howKnown(s, BUILDING_BY_ID.notice_board).t.includes('forest cabin'));
  assert.ok(!inBook(s, BUILDING_BY_ID.home_isa), 'nobody’s house before they are on their way'); assert.ok(howKnown(s, BUILDING_BY_ID.dye_pot).shy);
  assert.ok(opensUp(s, BUILDING_BY_ID.sawmill).things.includes('oak_beam')); assert.ok(opensUp(s, BUILDING_BY_ID.sawmill).next.some((b) => b.id === 'bridge' || b.id === 'carpentry'));
  assert.equal(whereFrom(s, 'oak_log').t, 'Fell an oak'); assert.equal(whereFrom(s, 'pine_beam').t, 'Made at a sawmill');
});
test('a building of your choosing goes before the goals, says when it is ready, and lets go when it stands', () => {
  const g = newGame(4), s = g.state, told = []; g.on('buildReady', (e) => told.push(e.id)); const before = g.aim().id;
  track(g, 'sawmill'); assert.equal(g.aim().build, 'sawmill'); assert.equal(trackGoal(s).title, 'Sawmill · 0 of 22'); assert.ok(guideFor(g).tree, 'the light goes towards it');
  addItem(g, 'pine_plank', 12); addItem(g, 'oak_log', 6); g.checkGoals(); assert.deepEqual(told, []); assert.equal(trackGoal(s).title, 'Sawmill · 18 of 22');
  addItem(g, 'cord', 4); g.checkGoals(); g.checkGoals(); assert.deepEqual(told, ['sawmill'], 'once'); assert.equal(guideFor(g).dock, 'build');
  const back = deserialize(serialize(s)); assert.deepEqual(back.track, { id: 'sawmill', mat: null, told: true });
  s.inventory.cord = 1; g.checkGoals(); s.inventory.cord = 4; g.checkGoals(); assert.equal(told.length, 2, 'and again if something was used in between');
  track(g, null); assert.equal(g.aim().id, before); assert.equal(deserialize(serialize({ ...s, track: { id: 'm_wall' } })).track, null); assert.equal(deserialize(serialize({ ...s, track: 'x' })).track, null);
  track(g, 'notice_board'); assert.ok(guideFor(g).tree || guideFor(g).dock, 'one that is not known yet: the way to knowing it');
});
