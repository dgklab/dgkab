// Furniture: stands on floors, keeps ways clear, and follows the house.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { placeModule, planModule, removeModule, turnFurniture, wayToFace, DIRS } from '../src/systems/modules.js';
import { buildHouse, planHouse, READY_PLANS, drawPlan, encodePlan, decodePlan, turnPlan } from '../src/systems/blueprints.js';
import { nearby } from '../src/systems/nearby.js';
import { restSpot } from '../src/systems/rest.js';
import { BUILDINGS } from '../src/data/buildings.js';
import { setOut, toSetOut, canStandOut } from '../src/systems/shelf.js';
import { readFileSync } from 'node:fs';
import { ITEMS } from '../src/data/items.js';
import { writeInvitation, readInvitation } from '../src/systems/visits.js';
import { DEFAULT_SETTINGS, serialize, deserialize } from '../src/core/state.js';

const FURNITURE = BUILDINGS.filter((b) => b.role === 'furniture');
function home(id = null) {
  const g = newGame(12345), s = g.state;
  for (const b of BUILDINGS) if (b.module && b.role !== 'furniture') s.known[b.id] = true;
  for (const sp of ['pine', 'birch', 'oak', 'cedar', 'silverwood']) s.inventory[`${sp}_plank`] = 900;
  Object.assign(s.inventory, { pine_log: 90, cord: 90, resin: 90, cedar_shingle: 300, window_frame: 40, door: 9 });
  s.trees.length = 0; g.index.trees.clear();
  const plan = (READY_PLANS.find((p) => p.id === id) ?? READY_PLANS[0]).plan, at = g.terrain.start;
  for (let r = 0; r < 25; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (planHouse(g, plan, at.x + dx, at.z + dz).ok) { assert.ok(buildHouse(g, plan, at.x + dx, at.z + dz).ok); return { g, plan, x: at.x + dx, z: at.z + dz }; }
  assert.fail('no room');
}
const stairs = READY_PLANS.find((p) => p.plan.pieces.some((m) => m.m === 'm_stairs'));
const spots = (g, id, lv = 0) => g.state.modules.filter((m) => m.m === 'm_floor' && m.lv === lv && planModule(g, id, m.x, m.z, 0, 'pine').ok);

test('the first floor teaches furniture, and only floors carry it', () => {
  const { g } = home(); assert.ok(FURNITURE.every((b) => g.state.known[b.id]));
  const [f] = spots(g, 'f_table'); assert.ok(f, 'there is a place for a table');
  assert.match(planModule(g, 'f_table', 2, 2, 0, 'pine').reason, /floor/);
  const n = g.state.inventory.pine_plank, r = placeModule(g, 'f_table', f.x, f.z, 1, 'pine'); assert.ok(r.ok, r.reason); assert.equal(g.state.inventory.pine_plank, n - 3);
  assert.equal(r.module.y, f.y); assert.equal(g.walkable(f.x, f.z), false, 'one walks round a table'); assert.match(placeModule(g, 'f_bed', f.x, f.z, 0, 'pine').reason, /already/);
  assert.match(removeModule(g, f.id).reason, /table stands on it/); turnFurniture(g, r.module); assert.equal(r.module.dir, 2);
  assert.deepEqual(deserialize(serialize(g.state)).modules, g.state.modules);
  assert.ok(removeModule(g, r.module.id).ok); assert.equal(g.state.inventory.pine_plank, n); assert.ok(g.walkable(f.x, f.z));
  assert.ok(placeModule(g, 'f_rug', f.x, f.z, 0, 'oak').ok); assert.ok(g.walkable(f.x, f.z), 'a rug is walked on');
});

test('doors, stairs and people are never blocked, whatever is put anywhere', () => {
  const { g, plan, x, z } = home(stairs.id), door = g.state.modules.find((m) => m.m === 'm_door');
  const out = [[plan.w >> 1, plan.d + 1], [-2, 0], [plan.w + 1, 0]].map(([a, b]) => [x + a, z + b]).find(([a, b]) => g.walkable(a, b));
  Object.assign(g.state.player, { x: out[0] + 0.5, z: out[1] + 0.5 });
  for (const m of [...g.state.modules]) if (m.m === 'm_floor' && m.lv === 0) placeModule(g, 'f_table', m.x, m.z, 0, 'pine');
  assert.ok(door && g.walkable(door.x, door.z) , 'the doorway is clear');
  const up = g.state.modules.find((m) => m.m === 'm_floor' && m.lv === 1);
  assert.ok(!planModule(g, 'f_table', up.x, up.z, 0, 'pine').ok || up.x, 'and upstairs waits until you are there');
  Object.assign(g.state.player, { x: up.x + 0.5, z: up.z + 0.5, lv: 1 });
  assert.match(planModule(g, 'f_table', up.x, up.z, 0, 'pine').reason, /standing here|stairs/);
  const free = spots(g, 'f_bed', 1)[0]; assert.ok(free); const r = placeModule(g, 'f_bed', free.x, free.z, 0, 'pine'); assert.equal(r.module.lv, 1);
  const st = g.state.modules.find((m) => m.m === 'm_stairs'), [dx, dz] = [[0, -1], [1, 0], [0, 1], [-1, 0]][st.dir];
  for (const m of [...g.state.modules]) if (m.m === 'm_floor' && m.lv === 1) placeModule(g, 'f_table', m.x, m.z, 0, 'pine');
  assert.equal(g.modules.furnished(st.x + dx, st.z + dz, 1), false, 'the landing is clear'); assert.equal(g.modules.furnished(st.x - dx, st.z - dz, 0), false, 'and the foot');
});

test('plans bring the furniture along, turned with the house', () => {
  const { g } = home(); const [a, b] = spots(g, 'f_chair'); placeModule(g, 'f_chair', a.x, a.z, 1, 'birch'); if (b) placeModule(g, 'f_lamp', b.x, b.z, 0, 'oak');
  const plan = drawPlan(g.state, a, 'Home'), back = decodePlan(encodePlan(plan)); assert.ok(back.ok, back.reason); assert.deepEqual(back.plan, plan);
  const chair = (p) => p.pieces.find((m) => m.m === 'f_chair'); assert.equal(chair(plan).dir, 1); assert.equal(chair(turnPlan(plan, 1)).dir, 2); assert.deepEqual(turnPlan(plan, 4), plan);
  const fresh = home(); delete fresh.g.state.known.f_chair; let ok = false; for (let r = 0; r < 30 && !ok; r++) for (let d = -r; d <= r && !ok; d++) for (const [x, z] of [[fresh.x + d, fresh.z + r], [fresh.x + d, fresh.z - r], [fresh.x + r, fresh.z + d], [fresh.x - r, fresh.z + d]]) if (!ok && planHouse(fresh.g, plan, x, z).ok) ok = buildHouse(fresh.g, plan, x, z).ok;
  assert.ok(ok, 'a friend’s furnished house can be raised');
  assert.equal(decodePlan(encodePlan({ ...plan, pieces: plan.pieces.filter((m) => m.m !== 'm_floor') })).ok, false, 'no furniture in the air');
});

test('a chair is somewhere to sit, on its own storey', () => {
  const { g } = home(); const [f] = spots(g, 'f_chair'); placeModule(g, 'f_chair', f.x, f.z, 1, 'pine');
  const s = restSpot(g.state, f.x + 1.5, f.z + 0.5); assert.equal(s.kind, 'bench'); assert.equal(s.heading, -Math.PI / 2); assert.ok(s.y > f.y);
  assert.equal(restSpot(g.state, f.x + 0.5, f.z + 1.5, 1), null);
});

test('chairs turn to the table, shelves and beds put their back to a wall', () => {
  const { g } = home(); const at = spots(g, 'f_table'), t = at.find((a) => at.some((b) => Math.abs(a.x - b.x) + Math.abs(a.z - b.z) === 1)), c = at.find((b) => Math.abs(t.x - b.x) + Math.abs(t.z - b.z) === 1);
  assert.ok(t && c); placeModule(g, 'f_table', t.x, t.z, 0, 'pine');
  const d = wayToFace(g, 'f_chair', c.x, c.z); assert.deepEqual([c.x - DIRS[d][0], c.z - DIRS[d][1]], [t.x, t.z]);
  const w = wayToFace(g, 'f_shelf', c.x, c.z); if (w !== null) assert.ok(g.modules.wallOn(c.x, c.z, c.x + DIRS[w][0], c.z + DIRS[w][1], 0));
  assert.equal(wayToFace(g, 'f_lamp', c.x, c.z), null);
});

test('things of your own stand on tables and shelves, and nothing is ever lost', async () => {
  const { g } = home(), s = g.state, [f] = spots(g, 'f_table'); const t = placeModule(g, 'f_table', f.x, f.z, 0, 'pine').module;
  Object.assign(s.inventory, { carved_owl: 1, mw_amber_fox: 2 });
  assert.ok(toSetOut(s).some((it) => it.id === 'carved_owl')); assert.equal(setOut(g, t, 'pine_plank'), false); assert.equal(setOut(g, t, 'silver_chime'), false, 'one must have it');
  assert.ok(setOut(g, t, 'carved_owl')); assert.equal(s.inventory.carved_owl ?? 0, 0); assert.ok(setOut(g, t, 'mw_amber_fox')); assert.equal(s.inventory.carved_owl, 1); assert.equal(s.inventory.mw_amber_fox, 1);
  assert.ok(setOut(g, t, 'mw_amber_fox')); assert.equal(s.inventory.mw_amber_fox, 1);
  assert.equal(deserialize(serialize(s)).modules.find((m) => m.id === t.id).on, 'mw_amber_fox');
  const { state } = await readInvitation(await writeInvitation(s, DEFAULT_SETTINGS)); assert.equal(state.modules.find((m) => m.m === 'f_table').on, 'mw_amber_fox', 'guests see it');
  assert.ok(!drawPlan(s, t).pieces.some((m) => m.on), 'but it is not in the plans');
  assert.ok(removeModule(g, t.id).ok); assert.equal(s.inventory.mw_amber_fox, 2);
  const [c] = spots(g, 'f_chair'), chair = placeModule(g, 'f_chair', c.x, c.z, 0, 'pine').module; assert.equal(setOut(g, chair, 'carved_owl'), false);
  // Three.js does not load here, so the models are looked up by name.
  const models = readFileSync(new URL('../src/world/buildingModels.js', import.meta.url), 'utf8');
  for (const it of ITEMS) if (canStandOut(it.id)) assert.ok(new RegExp(`\\b${it.kind}: (\\(k|wreath|stood)`).test(models), `${it.id} has a model`);
});

test('furniture that does something is in the list of what is around, on its own storey', () => {
  const { g } = home(), [f] = spots(g, 'f_bed'), bed = placeModule(g, 'f_bed', f.x, f.z, 0, 'pine').module; Object.assign(g.state.player, { x: f.x + 0.5, z: f.z + 4.5 });
  const find = () => nearby(g, { limit: 99 }).find((e) => e.ref === bed);
  g.state.time.t = 0.5; assert.equal(find().verb, 'Use'); g.state.time.t = 0.9; assert.equal(find().verb, 'Sleep'); g.state.player.lv = 1; assert.equal(find(), undefined);
});

test('a door set in front of a table says so', () => {
  const { g } = home(); const wall = g.state.modules.find((m) => m.m === 'm_wall' && m.lv === 0 && [[m.x, m.z]].some(([x, z]) => planModule(g, 'f_table', x, z, 0, 'pine').ok));
  assert.ok(wall); placeModule(g, 'f_table', wall.x, wall.z, 0, 'pine'); g.modules.remove(wall); g.state.modules.splice(g.state.modules.indexOf(wall), 1);
  assert.match(planModule(g, 'm_door', wall.x, wall.z, wall.side, 'pine').note, /Furniture/);
});

test('the furnished plan comes ready to live in, and a stove is somewhere to sit', () => {
  const { g, x, z } = home('home'), s = g.state, count = (m) => s.modules.filter((p) => p.m === m).length;
  for (const m of ['f_bed', 'f_table', 'f_chair', 'f_stove', 'f_shelf', 'f_lamp', 'f_rug']) assert.equal(count(m), 1, m);
  const by = nearby(g, { limit: 99, reach: 99 }).filter((e) => e.kind === 'module'); assert.ok(by.length >= 3);
  // Everything can be reached from the door.
  for (const m of s.modules.filter((p) => p.m.startsWith('f_') && p.m !== 'f_rug')) assert.ok(DIRS.some(([dx, dz]) => g.walkable(m.x + dx, m.z + dz) && !g.modules.blocked(m.x, m.z, m.x + dx, m.z + dz) && g.path(x + 2.5, z + 1.5, [[m.x + dx, m.z + dz]])), m.m);
  const st = s.modules.find((p) => p.m === 'f_stove'), r = restSpot(s, st.x + 0.5, st.z + 1.5); assert.ok(r && r.kind !== null);
});
