// A restless player: thousands of random but legal and illegal actions, in both
// valleys, with saving in between. After each batch the world must still add up.
import { workOld, lightFire, feedFire } from '../src/systems/oldyard.js';
import { openSpring, bedOf, fill, chime, dig, wayTo, wayToLake } from '../src/systems/brook.js';
import { tunesOf, hangTune } from '../src/systems/hums.js';
import { mend, nextMend, lightSeen } from '../src/systems/ember.js';
import { haveSupper, ready, waitsForEvening } from '../src/systems/supper.js';
import { Visitors } from '../src/systems/visitors.js';
import { invite } from '../src/systems/folk.js';
import { partNow, lendHand, workDue, workQuestion, startWork } from '../src/systems/works.js';
import { taleNow, replyTo } from '../src/systems/tales.js';
import { question, answer } from '../src/systems/moments.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, findSpot } from './helpers.js';
import { mulberry32 } from '../src/core/rng.js';
import { Game } from '../src/core/game.js';
import { serialize, deserialize } from '../src/core/state.js';
import { SPECIES } from '../src/data/species.js';
import { ITEMS } from '../src/data/items.js';
import { BUILDINGS, BUILDING_BY_ID, buildingCost } from '../src/data/buildings.js';
import { RECIPES } from '../src/data/recipes.js';
import { strike, clearStump, plant } from '../src/systems/forest.js';
import { place, demolish, rotateBuilding, canPlace } from '../src/systems/construction.js';
import { placeModule, removeModule, supported } from '../src/systems/modules.js';
import { enqueue, cancelJob } from '../src/systems/crafting.js';
import { boardOf, fulfil, setAside } from '../src/systems/commissions.js';
import { READY_PLANS, buildHouse, planHouse, turnPlan } from '../src/systems/blueprints.js';
import { markOut, unmark, buildOn } from '../src/systems/outline.js';
import { travelTo, otherPlaces } from '../src/systems/travel.js';
import { gather } from '../src/systems/seasonal.js';
import { nearby } from '../src/systems/nearby.js';
import { addItem, checkUnlocks } from '../src/systems/progress.js';

const items = Array.isArray(ITEMS) ? ITEMS.map((i) => i.id) : Object.keys(ITEMS);

function check(g, what) {
  const s = g.state, W = g.terrain.W;
  for (const [k, n] of Object.entries(s.inventory)) assert.ok(Number.isInteger(n) && n >= 0, `${what}: ${k} = ${n}`);
  for (const [k, n] of Object.entries(s.graded)) assert.ok(n.every((v) => Number.isInteger(v) && v >= 0), `${what}: graded ${k}`);
  const ids = [...s.trees, ...s.buildings, ...s.modules].map((o) => o.id);
  assert.equal(new Set(ids).size, ids.length, `${what}: one id each`); assert.ok(Math.max(...ids) < s.nextId, `${what}: nextId`);
  assert.equal(g.index.trees.size, s.trees.length, `${what}: one tree a tile`);
  for (const t of s.trees) { const i = t.z * W + t.x; assert.equal(g.index.trees.get(i), t, `${what}: tree index`); assert.ok(!g.index.buildings.has(i), `${what}: tree ${t.sp} in a building`); }
  for (const m of s.modules) assert.ok(supported(g.modules, m), `${what}: ${m.m} floats`);
  for (const b of s.buildings) if (b.type !== 'little_wheel') assert.ok(canPlace(g, b.type, b.x, b.z, b.rot, b.id).ok, `${what}: ${b.type} stands where it could not be built`);
  assert.ok(!/null,"z"|NaN/.test(serialize(s)), what);
}

for (const seed of [3, 77, 404]) test(`a restless player leaves a world that adds up (seed ${seed})`, () => {
  let g = newGame(seed); const rnd = mulberry32(seed * 37), pick = (a) => a[Math.floor(rnd() * a.length)], done = {};
  for (const b of BUILDINGS) g.state.known[b.id] = true;
  for (const r of RECIPES) g.state.known[r.id] = true;
  const near = (r) => [Math.floor(g.state.player.x + (rnd() - 0.5) * r), Math.floor(g.state.player.z + (rnd() - 0.5) * r)];
  // Somewhere near a house already begun, or anywhere the plan fits.
  const fit = (p) => { for (let i = 0; i < 60; i++) { const [x, z] = [Math.floor(rnd() * g.terrain.W), Math.floor(rnd() * g.terrain.H)]; if (planHouse(g, p, x, z).ok) return [x, z]; } return near(30); };
  const acts = {
    fell() { const t = pick(g.state.trees); if (!t || t.stump) return; for (let i = 0; i < 40; i++) if (strike(g, t, rnd() < 0.5).felled) return true; },
    clear() { const t = g.state.trees.find((o) => o.stump); if (t) { clearStump(g, t); return true; } },
    plant() { const sp = pick(SPECIES).id, [x, z] = near(16); return plant(g, sp, x, z)?.ok; },
    build() { const d = pick(BUILDINGS.filter((b) => !b.module)), rot = Math.floor(rnd() * 4), [x, z] = rnd() < 0.3 ? findSpot(g, d.id, rot) ?? near(20) : near(20); return place(g, d.id, x, z, rot, d.slot ? pick(d.slot.options) : null).ok; },
    say() { const f = g.state.folk, q = question(g.state); if (q) return !!answer(g, Math.floor(rnd() * q.ways.length)); f.mw = 0; return false; },
    large() { const f = g.state.folk; if (partNow(g.state)) return !!lendHand(g, Math.floor(rnd() * 3)); if (!f.work && workDue(g.state)) done.due = 1; if (!f.work && workDue(g.state) && g.folk.room()) { startWork(g, workQuestion(g.state).ways[0].id); return true; } return false; },
    tale() { const t = g.state.folk; if (taleNow(g.state)) return !!replyTo(g, Math.floor(rnd() * 3)); t.told = -1; return false; },
    today() { const t = g.folk.touches.filter((q) => q.today && !g.state.folk.today.got.includes(q.i)), q = t.find((o) => o.end) ?? t.at(-1); if (!q) return false; g.state.player.x = q.x + 0.5; g.state.player.z = q.z + 0.5; return !!g.folk.tapToday(q, 1); },
    settle() { const f = g.state.folk; if (f.offer.length && !f.next && rnd() < 0.5) return invite(g, pick(f.offer)); if (!f.next) { f.wait = 0; g.state.goalsDone.g_cabin = 1; return; } for (const [id, n] of Object.entries(buildingCost(BUILDING_BY_ID[`home_${f.next}`], 'pine'))) addItem(g, id, n, 'gift'); const at = findSpot(g, `home_${f.next}`, 0); return at && place(g, `home_${f.next}`, at[0], at[1], 0, 'pine').ok; },
    turn() { const b = pick(g.state.buildings); return b && rotateBuilding(g, b.id); },
    demolish() { const b = pick(g.state.buildings); return b && b.type !== 'notice_board' && demolish(g, b.id); },
    module() { const d = pick(BUILDINGS.filter((b) => b.module)), m = rnd() < 0.7 && pick(g.state.modules), [x, z] = m ? [m.x + Math.floor(rnd() * 3) - 1, m.z + Math.floor(rnd() * 3) - 1] : near(12); return placeModule(g, d.id, x, z, Math.floor(rnd() * 4), pick(d.slot.options)).ok; },
    unmodule() { const m = pick(g.state.modules); return m && removeModule(g, m.id).ok; },
    house() { const p = turnPlan(pick(READY_PLANS).plan, Math.floor(rnd() * 4)), [x, z] = fit(p); return (rnd() < 0.5 ? markOut : buildHouse)(g, p, x, z).ok; },
    buildOn() { return !!g.state.frame && buildOn(g).ok; },
    unmark() { if (rnd() < 0.2 && g.state.frame) { unmark(g); return true; } },
    craft() { return enqueue(g, pick(RECIPES).id, 1 + Math.floor(rnd() * 5))?.ok; },
    cancel() { const j = pick(g.state.jobs); if (j) { cancelJob(g, j.id); return true; } },
    note() { const c = pick(boardOf(g.state).open); if (!c) return; if (rnd() < 0.3) { setAside(g, c.id); return true; } return fulfil(g, c.id)?.ok; },
    gift() { for (let i = 0; i < 6; i++) addItem(g, pick(items), 1 + Math.floor(rnd() * 60), 'gift'); for (const c of boardOf(g.state).open) if (rnd() < 0.2) for (const [k, n] of Object.entries(c.wants)) addItem(g, k, n, 'gift'); return true; },
    gather() { const p = g.patches ? pick([...g.patches]) : null; if (p) { gather(g, p); return true; } },
    walk() { const [x, z] = near(40); if (g.walkable(x, z)) { g.state.player.x = x + 0.5; g.state.player.z = z + 0.5; return true; } },
    list() { nearby(g, { reach: 30, limit: 40 }); return true; },
    wait() { const n = 5 + rnd() * 200; for (let t = 0; t < n; t += 1) g.update(1); return true; },
    sail() { if (rnd() > 0.15) return; travelTo(g.state, pick(otherPlaces(g.state)).id); g = new Game(g.state, { dayLength: 720 }); g.rnd = rnd; return true; },
    water() {
      const s = g.state, W = g.terrain.W; if (!s.brook) return openSpring(g); const bed = [...bedOf(s.brook).keys()], i = pick(bed), k = rnd();
      if (k < 0.1) return !!fill(g, i); if (k < 0.45) return chime(g, i, Math.floor(rnd() * 8)) !== null; if (k < 0.55) { const t = tunesOf(g); return t.length > 0 && hangTune(g, pick(t).id) > 0; }
      if (k < 0.7) return !!g.fleet.launch(); const [x, z] = [i % W + Math.floor(rnd() * 13) - 6, Math.floor(i / W) + Math.floor(rnd() * 13) - 6]; return dig(g, rnd() < 0.3 ? wayToLake(g) : wayTo(g, x, z)) > 0;
    },
    wheel() { const at = findSpot(g, 'little_wheel', Math.floor(rnd() * 4)); return at && place(g, 'little_wheel', at[0], at[1], 0).ok; },
    old() { const id = pick(['bench', 'rack', 'saw', 'house', 'fire']); return id === 'fire' ? !!(lightFire(g) || feedFire(g)) : !!workOld(g, id); },
    mend() { g.visitPoi?.('old_cabin'); lightSeen(g); const m = nextMend(g.state); if (!m) return false; for (const [id, n] of Object.entries(m.ways[0].cost)) addItem(g, id, n, 'gift'); return !!mend(g, Math.floor(rnd() * m.ways.length)); },
    supper() { const s = g.state; if (!waitsForEvening(s) || (s.place ?? 'vale') !== 'vale') return false; g.visitors ??= new Visitors(g); s.time.t = 0.73; for (let t = 0; t < 110; t += 0.5) { g.update(0.5); if (ready(g)) return haveSupper(g); } return false; },
    // What has just been done is noticed twice a second: then it is saved.
    save() { if (rnd() > 0.3) return; g.checkGoals(); if (g.state.across) delete g.state.across.pot; const before = serialize(g.state, 1); const s = deserialize(before); assert.deepEqual(JSON.parse(serialize(s, 1)), JSON.parse(before), 'a save comes back as it was'); g = new Game(s, { dayLength: 720 }); g.rnd = rnd; return true; },
  };
  addItem(g, 'pine_log', 99, 'gift'); addItem(g, 'pine_plank', 99, 'gift'); addItem(g, 'branch', 99, 'gift'); addItem(g, 'cord', 99, 'gift');
  assert.ok(place(g, 'notice_board', ...findSpot(g, 'notice_board'), 0, 'pine').ok);
  for (const [id, n] of Object.entries(buildingCost(BUILDING_BY_ID.cabin, 'pine'))) addItem(g, id, n, 'gift');
  assert.ok([0, 1, 2, 3].some((rot) => { const at = findSpot(g, 'cabin', rot); return at && place(g, 'cabin', at[0], at[1], rot, 'pine').ok; })); assert.ok(openSpring(g), 'a spring by the cabin'); dig(g, wayToLake(g));
  const names = Object.keys(acts);
  let last = '';
  for (let i = 0; i < 4000; i++) {
    const a = pick(names);
    let ok; try { ok = acts[a](); } catch (e) { e.message = `${a} (step ${i}, after ${last}): ${e.message}`; throw e; }
    if (ok) { done[a] = (done[a] || 0) + 1; last = a; check(g, `${a}, step ${i}`); }
  }
  for (const a of names) assert.ok(done[a] || (a === 'large' && !done.due) /* nobody came to ask within these throws */ || ['gather', 'wheel', 'supper'].includes(a), `${a} was never possible`);
});
