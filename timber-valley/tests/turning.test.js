// The little wheel, the cogs, and all that they turn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { openSpring, wayToLake, dig, fill, bedOf } from '../src/systems/brook.js';
import { machine, updateTurning, pushAt, frontOf, facing, paceOf, turned, craftHelp, waterHelp, turnedSoFar } from '../src/systems/turning.js';
import { canPlace, place } from '../src/systems/construction.js';
import { updateGarden } from '../src/systems/garden.js';
import { jobSeconds } from '../src/systems/crafting.js';
import { RECIPE_BY_ID } from '../src/data/recipes.js';
import { TURNED } from '../src/data/turning.js';
import { BUILDING_BY_ID } from '../src/data/buildings.js';

function brook(seed = 7) {
  const g = newGame(seed), s = g.state, p = s.player, o = { id: s.nextId++, type: 'cabin', x: Math.floor(p.x) - 4, z: Math.floor(p.z), rot: 0, mat: 'pine', day: 0 }; s.buildings.push(o); g.indexBuilding(o);
  assert.ok(openSpring(g)); dig(g, wayToLake(g)); return g;
}
const put = (g, type, x, z, rot = 0) => { const b = { id: g.state.nextId++, type, x, z, rot, mat: 'pine', day: 0 }; g.state.buildings.push(b); g.indexBuilding(b); return b; };
function withWheel(seed) {
  const g = brook(seed), def = BUILDING_BY_ID.little_wheel, W = g.terrain.W;
  for (const i of bedOf(g.state.brook).keys()) for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = i % W + a, z = Math.floor(i / W) + c, rot = facing(def, x, z, 0, (...q) => canPlace(g, 'little_wheel', ...q).ok); if (rot === null) continue;
    const [fx, fz] = frontOf(rot), away = [x - fx, z - fz]; if (canPlace(g, 'cog', ...away).ok && canPlace(g, 'cog', away[0] - fx, away[1] - fz).ok) return { g, w: put(g, 'little_wheel', x, z, rot), away, step: [-fx, -fz] };
  }
  throw new Error('nowhere');
}

test('a wheel stands by running water and faces it', () => {
  const { g, w } = withWheel(7), [fx, fz] = frontOf(w.rot); assert.ok(pushAt(g, (w.z + fz) * g.terrain.W + w.x + fx) > 0);
  assert.equal(canPlace(g, 'little_wheel', w.x, w.z, (w.rot + 2) % 4, w.id).ok, false); const m = machine(g); assert.equal(m.things.length, 0); assert.ok(paceOf(m.speed.get(w.id)) > 0);
  g.state.known.little_wheel = true; Object.assign(g.state.inventory, { pine_plank: 9, branch: 9, cord: 3 }); assert.equal(place(g, 'little_wheel', 2, 2).ok, false);
});

test('cogs carry it on, each the other way round, and the water decides how fast', () => {
  const { g, w, away: [x, z], step: [dx, dz] } = withWheel(7), a = put(g, 'cog', x, z), far = put(g, 'owl_shelf', x + dx, z + dz); let m = updateTurning(g);
  assert.ok(Math.sign(m.speed.get(w.id)) !== Math.sign(m.speed.get(a.id))); assert.equal(m.things.length, 1); assert.equal(m.things[0].b, far); assert.equal(m.things[0].by, a);
  assert.deepEqual(turnedSoFar(g.state).map((q) => q.id), ['owl_shelf']); const v = m.things[0].speed;
  const day = g.state.time.day; g.state.time.day = 9; assert.equal(g.season.id, 'winter'); assert.ok(machine(g).things[0].speed < v, 'slower under the ice'); g.state.time.day = day;
  fill(g, g.state.brook.spring); m = updateTurning(g); assert.equal(m.things.length, 0, 'no water, no turning'); assert.equal(paceOf(m.speed.get(w.id)), 0);
});

test('workshops and beds get something out of it, and only the one that is turned', () => {
  const { g, w, away: [x, z], step: [dx, dz] } = withWheel(7), s = g.state, r = RECIPE_BY_ID.sm_pine_plank ?? Object.values(RECIPE_BY_ID).find((q) => q.station === 'workbench'), was = jobSeconds(s, r);
  const bench = put(g, r.station === 'sawmill' ? 'sawmill' : 'workbench', x, z); updateTurning(g); assert.ok(craftHelp(s, r.station) < 1); assert.ok(jobSeconds(s, r) < was); s.buildings.splice(s.buildings.indexOf(bench), 1); g.unindexBuilding(bench); updateTurning(g); assert.equal(jobSeconds(s, r), was);
  const bed = put(g, 'garden_bed', x, z), dry = put(g, 'garden_bed', x + dx * 3, z + dz * 3); for (const b of [bed, dry]) Object.assign(b, { crop: 'pea', grown: 0 });
  if (!['pea'].every((c) => c)) return; updateTurning(g); assert.ok(waterHelp(s, bed) > 1 && waterHelp(s, dry) === 1); updateGarden(g, 10); assert.ok(bed.grown > dry.grown); void w;
});

test('everything has its own answer, and new ones come one at a time', () => {
  for (const [id, t] of Object.entries(TURNED)) { assert.ok(BUILDING_BY_ID[id], id); assert.ok(t.says.length > 30, id); if (t.beat) for (const k of t.beat) assert.ok(k >= 0 && k < 8); else assert.equal(t.move, null, id); }
  assert.ok(turned('something_new').says);
  const { g, away: [x, z], step: [dx, dz] } = withWheel(7), told = []; g.on('turns', ({ b }) => told.push(b.type)); put(g, 'cog', x, z); put(g, 'planter', x + dx, z + dz); put(g, 'torch', x + dz, z + dx);
  const n = machine(g).things.length; updateTurning(g); assert.equal(told.length, 1); for (let k = 0; k < 5; k++) updateTurning(g); assert.equal(told.length, new Set(machine(g).things.map((t) => t.b.type)).size); assert.ok(n >= 2);
});
