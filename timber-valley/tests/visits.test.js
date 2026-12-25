// Invitations: a valley as text, seen by a guest who can change nothing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, build, run } from './helpers.js';
import { Game } from '../src/core/game.js';
import { serialize, deserialize } from '../src/core/state.js';
import { writeInvitation, readInvitation, pictureOf, stateFrom } from '../src/systems/visits.js';
import { READY_PLANS, buildHouse, planCost, planHouse } from '../src/systems/blueprints.js';
import { Visitors } from '../src/systems/visitors.js';
import { nearby } from '../src/systems/nearby.js';
import { DEFAULT_LOOK } from '../src/data/look.js';
import { travelTo } from '../src/systems/travel.js';

function home(seed = 12345) {
  const g = newGame(seed), s = g.state;
  for (const k of ['pine_plank', 'pine_log', 'branch', 'bark', 'cord', 'cedar_shingle', 'shingle', 'window_frame', 'door', 'resin', 'oak_door']) s.inventory[k] = 400;
  for (const k of ['workbench', 'campfire', 'm_floor', 'm_wall', 'm_window', 'm_door', 'm_roof', 'm_stairs', 'm_rail']) s.known[k] = true;
  build(g, 'workbench', 'pine');
  const plan = READY_PLANS[0].plan; for (const [k, n] of Object.entries(planCost(s, plan))) s.inventory[k] = n;
  search: for (let z = 2; z < 58; z++) for (let x = 2; x < 58; x++) if (planHouse(g, plan, x, z).ok) { buildHouse(g, plan, x, z); break search; }
  assert.ok(s.modules.length); s.trees[3].golden = true; s.forestName = 'Solvägen 🌲 <b>';
  run(g, 600, 5);
  return g;
}
const seen = (s) => ({
  trees: s.trees.map((t) => [t.sp, t.x, t.z, t.stage, !!t.stump, !!t.golden]).sort().join('|'),
  buildings: s.buildings.map((b) => [b.type, b.x, b.z, b.rot, b.mat]), sites: s.sites.map((c) => [c.id, c.x, c.z, c.done]),
  modules: s.modules.map((m) => [m.m, m.x, m.z, m.lv, m.side ?? m.dir ?? 0, m.mat, m.y]),
});

test('a guest sees the valley as it stands, in both valleys', async () => {
  const g = home();
  for (const place of ['vale', 'alpine']) {
    if (place === 'alpine') { travelTo(g.state, 'alpine'); new Game(g.state); }
    const code = await writeInvitation(g.state, { hair: 'braids', textSize: 1.3 });
    assert.ok(code.length < 9000, `${code.length} characters`);
    const r = await readInvitation(`  ${code.slice(0, 70)}\n${code.slice(70)}\n`); assert.ok(r.ok, r.reason);
    assert.deepEqual(seen(r.state), seen(g.state)); assert.equal(r.state.forestName, g.state.forestName);
    assert.deepEqual(r.state.host.look, { ...DEFAULT_LOOK, hair: 'braids' });
    const there = new Game(r.state, {}, { guest: true }); there.visitors = new Visitors(there);
    assert.equal(there.terrain.place, place); assert.ok(there.visitors.now, 'the host is home');
    const p = r.state.player; assert.ok(there.walkable(Math.floor(p.x), Math.floor(p.z)));
    assert.ok(there.path(p.x, p.z, [there.visitors.now.from]), 'and can be walked up to');
    assert.match(there.visitors.greet(), /came/);
    // Time passes, but nothing grows, is found or is made.
    const before = seen(r.state), inv = JSON.stringify(r.state.inventory), journal = JSON.stringify(r.state.journal);
    for (let t = 0; t < 900; t += 0.5) there.update(0.5);
    there.seeWildlife('owl');
    assert.deepEqual(seen(r.state), before); assert.equal(JSON.stringify(r.state.inventory), inv); assert.equal(JSON.stringify(r.state.journal), journal);
    assert.ok(nearby(there, { reach: 99, limit: 99 }).every((e) => ['Go', 'Talk'].includes(e.verb)));
  }
});

test('an invitation tells nothing about the player', () => {
  const g = home(); g.state.bookmarks.push({ name: 'secret', x: 1, z: 1 });
  const pic = pictureOf(g.state, { ...DEFAULT_LOOK, master: 0.3 });
  assert.deepEqual(Object.keys(pic).sort(), ['at', 'b', 'd', 'look', 'ly', 'm', 'mw', 'n', 'p', 's', 'si', 'sp', 't', 'tr', 'w']);
  assert.ok(!/secret|savedAt|createdAt|pine_plank/.test(JSON.stringify(pic)));
});

test('damaged, foreign and hostile invitations do no harm', async () => {
  const g = home(), code = await writeInvitation(g.state, {});
  for (const bad of ['', null, 'hello', code.slice(0, -30), code.replace('TVV1', 'TVV3'), 'TVV1z.AAAA', 'TVV1p.e30', `TVV1p.${'A'.repeat(300000)}`]) assert.equal((await readInvitation(bad)).ok, false);
  // A small text that unpacks to something enormous.
  const huge = new Uint8Array(await new Response(new Blob([new Uint8Array(3e7)]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  assert.equal((await readInvitation(`TVV1z.${Buffer.from(huge).toString('base64url')}`)).ok, false);
  const pic = JSON.parse(JSON.stringify(pictureOf(g.state, {})));
  const odd = [null, -1, 1e9, 0.5, 'x', '__proto__', 'constructor', [], {}, NaN, true];
  for (const k of Object.keys(pic)) for (const v of odd) {
    const s = stateFrom({ ...pic, [k]: v }); if (s) { const there = new Game(s, {}, { guest: true }); there.visitors = new Visitors(there); there.update(1); }
  }
  for (const k of ['b', 'm', 'si', 'mw']) for (let i = 0; i < 7; i++) for (const v of odd) {
    const rows = structuredClone(pic[k]); if (Array.isArray(rows[0])) rows[0][i] = v; else rows[0] = v;
    const s = stateFrom({ ...pic, [k]: rows }); assert.ok(s); new Game(s, {}, { guest: true });
  }
});

test('home is as it was, and a guest state never counts as a save of ours', async () => {
  const g = home(), before = serialize(g.state, 1);
  const { state } = await readInvitation(await writeInvitation(g.state, {}));
  const there = new Game(state, {}, { guest: true }); there.visitors = new Visitors(there); run(there, 60);
  assert.equal(serialize(g.state, 1), before);
  assert.equal(deserialize(before).host, undefined);
});
