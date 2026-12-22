// House plans: turning, sharing as text, and raising a whole house at once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './helpers.js';
import { READY_PLANS, MAX_PLANS, turnPlan, inWood, encodePlan, decodePlan, drawPlan, planHouse, planCost, buildHouse, keepPlan, houseOf } from '../src/systems/blueprints.js';
import { removeModule } from '../src/systems/modules.js';
import { checkUnlocks } from '../src/systems/progress.js';
import { serialize, deserialize } from '../src/core/state.js';

function ready() {
  const g = newGame();
  g.state.buildings.push({ id: 9001, type: 'carpentry', x: 1, z: 1, rot: 0, mat: 'pine', day: 0 });
  checkUnlocks(g);
  return g;
}
const give = (g, cost) => { for (const [k, n] of Object.entries(cost)) g.state.inventory[k] = (g.state.inventory[k] || 0) + n; };
function spot(g, plan) {
  const { start, W, H } = g.terrain; let best = null;
  for (let z = 1; z < H - 6; z++) for (let x = 1; x < W - 8; x++) { const d = Math.hypot(x - start.x, z - start.z); if ((!best || d < best.d) && planHouse(g, plan, x, z).ok) best = { x, z, d }; }
  return best;
}

test('four quarter turns bring a plan home, and every turn stands', () => {
  for (const { plan } of READY_PLANS) {
    assert.deepEqual(turnPlan(plan, 4), plan);
    for (let r = 0; r < 4; r++) { const t = turnPlan(plan, r); assert.equal(t.w, r % 2 ? plan.d : plan.w); assert.ok(decodePlan(encodePlan(t)).ok, `${plan.name} turned ${r}`); }
  }
});

test('plans survive as text, and broken or impossible text is refused', () => {
  const plan = { ...READY_PLANS[2].plan, name: 'Solvägen 3. 🌲 <b>' };
  const code = encodePlan(plan);
  assert.deepEqual(decodePlan(code).plan, plan);
  assert.deepEqual(decodePlan(`  ${code.slice(0, 40)}\n${code.slice(40)} `).plan, plan, 'wrapped over two lines');
  for (const bad of ['', null, 'hello', code.slice(0, -4), code.replace('TV1', 'TV9'), code.replace(/\.(\w)/, '.%')]) assert.equal(decodePlan(bad).ok, false);
  const fly = { name: 'Fly', w: 1, d: 1, pieces: [{ m: 'm_roof', x: 0, z: 0, lv: 3, dir: 0, mat: 'pine' }] };
  assert.match(decodePlan(encodePlan(fly)).reason, /stand/);
  const twice = { ...plan, pieces: [plan.pieces[0], plan.pieces[0]] };
  assert.equal(decodePlan(encodePlan(twice)).ok, false);
});

test('a house goes up at once, costs what its pieces cost, and can be drawn again', () => {
  for (const { plan: p } of READY_PLANS) for (const turn of [0, 1]) {
    const g = ready(), plan = inWood(turnPlan(p, turn), 'oak');
    const at = spot(g, plan); assert.ok(at, `${p.name} fits somewhere`);
    assert.equal(buildHouse(g, plan, at.x, at.z).ok, false, 'not without materials');
    assert.equal(g.state.modules.length, 0);
    const cost = planCost(g.state, plan); give(g, cost);
    let events = 0; g.on('houseBuilt', () => events++);
    const r = buildHouse(g, plan, at.x, at.z);
    assert.ok(r.ok, r.reason); assert.equal(events, 1);
    for (const k of Object.keys(cost)) assert.equal(g.state.inventory[k] || 0, 0);
    assert.equal(houseOf(g.state, r.modules[0]).length, plan.pieces.length, 'one house');
    assert.deepEqual(drawPlan(g.state, r.modules.at(-1), plan.name), plan);
    assert.equal(planHouse(g, plan, at.x, at.z).ok, false, 'not on top of itself');
    // The door can be walked through and, in the cottage, the bedroom reached.
    const inside = r.modules.find((m) => m.m === 'm_floor' && m.lv === Math.max(...r.modules.filter((o) => o.m === 'm_floor').map((o) => o.lv)));
    const path = g.path(g.terrain.start.x + 0.5, g.terrain.start.z + 0.5, [[inside.x, inside.z, inside.lv]]);
    assert.ok(path?.length, `${p.name}: the ${inside.lv ? 'bedroom' : 'room'} can be reached`);
    // Everything can be taken down again for what was paid.
    while (g.state.modules.length) assert.ok([...g.state.modules].some((m) => removeModule(g, m.id).ok));
    for (const [k, n] of Object.entries(cost)) assert.equal(g.state.inventory[k], n, k);
  }
});

test('plans are kept with the world, up to a limit and never twice', () => {
  const g = ready(), base = READY_PLANS[0].plan;
  for (let i = 0; i < MAX_PLANS; i++) assert.ok(keepPlan(g, { ...base, name: `Hut ${i}` }).ok);
  assert.match(keepPlan(g, { ...base, name: 'One more' }).reason, /12/);
  g.state.plans.length = 1; assert.match(keepPlan(g, { ...base, name: 'Hut 0' }).reason, /already/);
  const old = JSON.parse(serialize(g.state)); assert.equal(deserialize(JSON.stringify(old)).plans.length, 1);
  old.version = 6; delete old.plans; assert.deepEqual(deserialize(JSON.stringify(old)).plans, []);
});
