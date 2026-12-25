// Performance budget: renders two scenes in headless Chromium and fails if
// either draws more than its budget of draw calls per frame. Draw calls are
// the cost that grows quietly as content is added, and they are measured the
// same on any machine (frame time is not, so it is reported but not judged).
//
//   npm run budget            (needs Playwright with Chromium)
//   SHOT=night.png npm run budget   also saves a picture of the night scene
//
// Scenes: the opening view of seed 12345 by day, and a built-up yard at
// night with a cabin, workshops, a free-built house, woodpiles, torches and a visitor.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

// Budgets for the built world: terrain, trees, buildings, lights. Animals and
// particles wander and spawn at random, and how far they get depends on the
// frame rate of the machine, so they are reported separately with a
// generous limit of their own instead of making the main number noisy.
const TRIANGLES = 380_000; // a frame, shadows included; what is out of the picture is not sent (world/sight.js)
const BUDGET = { start: 160, village: 200, town: 230, wide: 250, feast: 250, aloft: 250, valley: 160, meadow: 160 };
const LIVING_LIMIT = 60;
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };

async function loadPlaywright() {
  try { return await import('playwright'); } catch { /* not a local dependency */ }
  const { execSync } = await import('node:child_process');
  const globalRoot = execSync('npm root -g').toString().trim();
  return createRequire(join(globalRoot, 'noop.js'))('playwright');
}

const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  try {
    const file = path.endsWith('/') ? `${path}index.html` : path;
    const body = await readFile(join(ROOT, file));
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
}).listen(0);
const port = server.address().port;

// Wait a number of rendered frames, not seconds. In software GL every frame
// takes longer than the 0.1 s step cap, so frames, not wall time, decide how
// far fades and animations have got; this keeps scenes alike on any machine.
const settle = (page, n = 30) => page.evaluate((n) => new Promise((res) => { let i = 0; const f = () => { if (++i < n) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); }), n);

const who = async (page, name) => { if (process.env.WHO) console.log(name, await page.evaluate(async () => {
  const w = window.__timberValley.world, R = w.renderer, old = R.renderBufferDirect, n = {}, items = new Map(); for (const it of w.buildings.items.values()) items.set(it.group, it.building.type);
  R.renderBufferDirect = function (c, s, g, m, o, gr) { let k = o.name || o.type, p = o; for (; p; p = p.parent) { if (items.has(p)) { k = 'b:' + items.get(p); break; } if (p.name && p !== o && !o.name) { k = p.name + '>' + o.type; break; } } if (m.isMeshDepthMaterial || m.isMeshDistanceMaterial) k += ' S'; const t = Math.min(g.index?.count ?? g.attributes.position.count, g.drawRange.count) / 3 * (o.isInstancedMesh ? o.count : 1); (n[k] ??= [0, 0])[0]++; n[k][1] += Math.round(t); return old.apply(this, arguments); };
  R.render(w.scene, w.camera); R.renderBufferDirect = old; return Object.entries(n).sort((a, b) => b[1][1] - a[1][1]).slice(0, 40).map(([k, [c, t]]) => `${k} ${c}/${t}`).join(' | ');
})); };
const measure = (page) => page.evaluate(async () => {
  const a = window.__timberValley, w = a.world, R = w.renderer;
  const living = [...w.wildlife.animals.map((x) => x.model), ...Object.values(w.particles).filter((p) => p?.mesh?.isInstancedMesh).map((p) => p.mesh)];
  // `n` pictures drawn, not `n` ticks: after a heavy one a slow machine gets
  // several ticks in a bunch, and the game draws nothing in most of those.
  const frames = async (n) => {
    R.info.autoReset = false; R.info.reset();
    const t0 = performance.now(), from = R.info.render.frame;
    await new Promise((res) => { const f = () => { if (R.info.render.frame - from < n) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
    const i = R.info.render.frame - from;
    const out = { calls: Math.round(R.info.render.calls / i), tris: Math.round(R.info.render.triangles / i), ms: Math.round((performance.now() - t0) / i) };
    R.info.autoReset = true;
    return out;
  };
  window.__timberValley.world.buildings.settle(); await frames(4); // as it stands, not while it is being put together
  const all = await frames(12); // from afar the shadows are drawn every other or every fourth time
  // Hide the living things for a moment (the game keeps updating them; they
  // only skip being drawn) to measure the built world on its own.
  const was = living.map((o) => o.visible);
  living.forEach((o) => { o.visible = false; });
  const world = await frames(12);
  living.forEach((o, i) => { o.visible = was[i]; });
  return { tris: world.tris, calls: world.calls, living: Math.max(0, all.calls - world.calls), ms: all.ms };
});

const { chromium } = await loadPlaywright();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
let failed = false;
const report = (name, r) => {
  const over = r.calls > BUDGET[name] || r.tris > TRIANGLES, lover = r.living > LIVING_LIMIT;
  failed ||= over || lover;
  console.log(`${over ? 'OVER' : 'ok  '}  ${name.padEnd(8)} ${String(r.calls).padStart(4)} draw calls (budget ${BUDGET[name]}), ${Math.round(r.tris / 1000)}k triangles (${TRIANGLES / 1000}k), animals and particles +${r.living}${lover ? ` OVER ${LIVING_LIMIT}` : ''}  ~${r.ms} ms/frame in software GL`);
};

try {
  await page.goto(`http://localhost:${port}/?autostart&fresh&seed=12345`);
  await page.waitForFunction(() => window.__timberValley?.world, null, { timeout: 30000 });
  await page.evaluate(() => { const g = window.__timberValley.game; g.state.weather = { type: 'clear', left: 9999 }; });
  if (!process.env.SHOT) await page.evaluate(() => window.__timberValley.world.renderer.setPixelRatio(0.3)); // fewer pixels, the same draw calls
  await settle(page);
  report('start', await measure(page));

  const placed = await page.evaluate(async () => {
    const g = window.__timberValley.game;
    const { place } = await import('/src/systems/construction.js');
    const { placeModule } = await import('/src/systems/modules.js');
    const { removeTree } = await import('/src/systems/forest.js');
    const { checkUnlocks } = await import('/src/systems/progress.js');
    const inv = g.state.inventory;
    for (const sp of ['pine', 'birch', 'oak', 'cedar', 'silverwood']) { inv[`${sp}_log`] = 60; inv[`${sp}_plank`] = 300; inv[`${sp}_beam`] = 40; g.state.seen[`${sp}_log`] = true; }
    Object.assign(inv, { cord: 60, resin: 40, cedar_shingle: 160, furniture_set: 3, window_frame: 12, door: 5, silver_chime: 4, branch: 120, bark: 60 });
    checkUnlocks(g);
    const s = g.terrain.start;
    for (const t of [...g.state.trees]) if (Math.abs(t.x - s.x) < 8 && Math.abs(t.z - s.z) < 7) removeTree(g, t);
    let ok = 0;
    const at = (type, dx, dz, rot = 0, mat) => { if (place(g, type, s.x + dx, s.z + dz, rot, mat).ok) ok++; };
    at('cabin', 2, -4, 0, 'pine'); at('workbench', -2, -1); at('sawmill', -5, -3); at('carpentry', 5, -4, 0, 'birch');
    at('campfire', 2, 0); at('bench', 3, 1, 0, 'oak'); at('lantern', 1, -1); at('notice_board', 0, 1);
    for (let i = 0; i < 4; i++) at('plank_path', 2, 2 + i, 0, 'cedar');
    for (let i = 0; i < 4; i++) at('fence', -3 + i, 3, 0, 'birch');
    at('planter', 4, 2, 0, 'pine'); at('birdhouse', -1, 1); at('log_rack', -2, 2, 0, 'oak');
    at('carving', 5, 3, 0, 'cedar'); at('pavilion', -2, 5);
    for (const [dx, dz] of [[-1, -2], [4, -1], [6, 1], [-4, 1]]) at('woodpile', dx, dz);
    for (const [dx, dz] of [[1, 2], [3, 3], [-3, -1], [0, -2], [6, -1], [-1, 4]]) at('torch', dx, dz);
    const x = s.x - 7, z = s.z + 1;
    for (let dx = 0; dx < 2; dx++) for (let dz = 0; dz < 2; dz++) placeModule(g, 'm_floor', x + dx, z + dz, 0, 'pine');
    for (let dx = 0; dx < 2; dx++) { placeModule(g, 'm_wall', x + dx, z, 0, 'pine'); placeModule(g, dx ? 'm_door' : 'm_window', x + dx, z + 1, 2, 'pine'); }
    for (let dz = 0; dz < 2; dz++) { placeModule(g, 'm_wall', x, z + dz, 3, 'pine'); placeModule(g, 'm_window', x + 1, z + dz, 1, 'pine'); }
    for (let dx = 0; dx < 2; dx++) { placeModule(g, 'm_roof', x + dx, z, 0, 'pine'); placeModule(g, 'm_roof', x + dx, z + 1, 2, 'pine'); }
    placeModule(g, 'f_bed', x, z, 0, 'pine'); placeModule(g, 'f_lamp', x + 1, z, 0, 'oak'); placeModule(g, 'f_rug', x + 1, z + 1, 0, 'birch');
    // Someone at the notice board, standing still so the count is steady.
    g.visitors.call({ patron: 'isa' });
    const v = g.visitors.now;
    if (v) Object.assign(v, { x: s.x + 0.5, z: s.z + 2.5, state: 'look', path: [], note: null }), g.visitors.update = () => { v.fade = 1; v.moving = false; };
    g.state.time.t = 0.95; // night: every light is on
    return { buildings: ok, modules: g.state.modules.length, visitor: !!v };
  });
  await settle(page);
  const v = await measure(page);
  report('village', v);
  // A big village: rows of buildings of every kind. What it costs to draw must
  // not grow with every building (world/yard.js).
  const town = await page.evaluate(async () => {
    const g = window.__timberValley.game, s = g.state, st = g.terrain.start;
    const { place } = await import('/src/systems/construction.js');
    const { removeTree } = await import('/src/systems/forest.js');
    for (const t of [...s.trees]) if (Math.abs(t.x - st.x) < 14 && Math.abs(t.z - st.z) < 14) removeTree(g, t);
    const kinds = ['cabin', 'pavilion', 'workbench', 'lantern', 'woodpile', 'campfire', 'bench', 'planter', 'carving', 'torch', 'log_rack', 'fence'];
    let n = 0;
    // Three who have moved in, with everything they gather round them.
    Object.assign(s.inventory, { oak_beam: 99, cedar_shingle: 99, pine_plank: 99 });
    for (const [id, dx, dz] of [['halvard', -8, 6], ['isa', 7, 6], ['tobben', 0, -9]]) { s.folk.next = id; place(g, `home_${id}`, st.x + dx, st.z + dz, 0, 'pine'); for (let i = 0; i < 14 && s.folk.who[id]; i++) g.folk.grow(id, true); }
    for (let z = -11; z < 12; z += 2) for (let x = -11; x < 12; x += 2) for (let i = 0; i < kinds.length; i++) {
      for (const sp of ['pine', 'birch', 'oak', 'cedar', 'silverwood']) for (const k of ['log', 'plank', 'beam']) s.inventory[`${sp}_${k}`] = 900;
      for (const k of ['cord', 'resin', 'cedar_shingle', 'furniture_set', 'window_frame', 'door', 'silver_chime', 'branch', 'bark']) s.inventory[k] = 900;
      if (place(g, kinds[(n + i) % kinds.length], st.x + x, st.z + z, 0, ['pine', 'birch', 'oak', 'cedar'][n % 4]).ok) { n++; break; }
    }
    // And all that was ever made for others, in use.
    { const { USES } = await import('/src/data/uses.js'); for (const [who, u] of Object.entries(USES)) s.folk.uses[who] = Object.fromEntries(u.parts.map((p) => [p.id, { day: -1, seen: true }])); g.folk.layout(); }
    // And a brook through it all, with chimes and boats.
    { const { openSpring, wayTo, dig, chime } = await import('/src/systems/brook.js'); s.brook = null; if (openSpring(g)) { const W = g.terrain.W; for (let k = 0; k < 6; k++) { const lakes = [...g.terrain.tiles.keys()].filter((i) => g.terrain.tiles[i] === 1 && Math.hypot(i % W - st.x, Math.floor(i / W) - st.z) < 22), i = lakes[(k * 37) % lakes.length], w = wayTo(g, i % W, Math.floor(i / W)); if (w) dig(g, w); } s.brook.links.forEach((l, k) => { if (k % 2) chime(g, l[1], k % 8); }); for (let k = 0; k < 4; k++) g.fleet.launch(); s.brook.links = s.brook.links.map(([a, b]) => [a, b, -5]); g.emit('brook', {}); window.brookLength = s.brook.links.length;
      // And as many wheels, cogs and driven things as there is room for beside it.
      const { canPlace, place } = await import('/src/systems/construction.js'), { facing, frontOf } = await import('/src/systems/turning.js'), { bedOf } = await import('/src/systems/brook.js'), { BUILDING_BY_ID } = await import('/src/data/buildings.js'); let wheels = 0;
      const put = (type, x, z, rot = 0) => { if (!canPlace(g, type, x, z, rot).ok) return false; const b = { id: s.nextId++, type, x, z, rot, mat: 'pine', day: 0 }; s.buildings.push(b); g.indexBuilding(b); g.emit('built', { building: b, def: BUILDING_BY_ID[type] }); return true; };
      for (const i of bedOf(s.brook).keys()) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = i % W + dx, z = Math.floor(i / W) + dz, rot = facing(BUILDING_BY_ID.little_wheel, x, z, 0, (...q) => canPlace(g, 'little_wheel', ...q).ok); if (wheels >= 3 || rot === null || !put('little_wheel', x, z, rot)) continue;
        wheels++; const [fx, fz] = frontOf(rot); for (let k = 1; k < 4; k++) { put('cog', x - fx * k, z - fz * k); for (const d of [k % 2 ? 1 : -1]) put(['birdhouse', 'planter', 'wicker_goose', 'bench', 'owl_shelf'][(k + d + wheels + 5) % 5], x - fx * k + fz * d, z - fz * k + fx * d); }
      }
      window.wheels = `${wheels} wheels`; } }
    return s.buildings.length;
  });
  console.log(`      (${await page.evaluate(() => window.brookLength ?? 'no')} tiles of brook, ${await page.evaluate(() => window.wheels ?? 'no wheel')})`);
  await settle(page, 40);
  report('town', await measure(page)); await who(page, 'town');
  const again = await page.evaluate(() => { const v = window.__timberValley.world.buildings; for (const b of window.__timberValley.game.state.buildings) v.yard.touch(b); const t = performance.now(); v.yard.update(v.items.values()); return Math.round(performance.now() - t); });
  console.log(`      (${town} buildings; drawn together anew in ${again} ms)`);
  // As far off as one can get.
  await page.evaluate(() => { const w = window.__timberValley.world; w.was = w.zoomTarget; w.zoom = w.zoomTarget = 0.5; });
  await settle(page, 20);
  report('wide', await measure(page));
  await page.evaluate(() => { const w = window.__timberValley.world; w.zoom = w.zoomTarget = w.was; });
  // The evening everybody comes, in the middle of all that.
  await page.evaluate(() => { const g = window.__timberValley.game, s = g.state; s.folk.feast = { kind: 'dance', day: s.time.day, n: 1, held: false }; s.time.t = 0.76; for (let i = 0; i < 300; i++) g.folk.update(0.1); });
  await settle(page, 20);
  report('feast', await measure(page)); await who(page, 'feast');
  // And from the balloon, with everything in view.
  await page.evaluate(() => { const a = window.__timberValley, s = a.game.state; s.folk.feast = null; s.time.t = 0.4; s.folk.works = Object.fromEntries(['balloon', 'mill', 'ship'].map((id) => [id, { day: 0, pick: [0, 1], at: null, used: 0 }])); a.game.folk.layout(); a.useLarge('balloon'); a.world.zoom = a.world.zoomTarget; a.world.folk.up = 5.5; });
  await settle(page, 20);
  report('aloft', await measure(page));
  if (town < 60) { console.log('the big village did not build as expected'); failed = true; }
  // Over the water: the other valley, after a trip there, back and there again,
  // which must leave nothing of the worlds in between behind.
  const trips = await page.evaluate(async () => {
    const a = window.__timberValley;
    a.game.state.buildings.push({ id: 9999999, type: 'dock', x: 1, z: 1, rot: 0, day: 0 });
    a.settings.reducedMotion = true;
    for (const to of ['alpine', 'vale', 'alpine']) await a.sail(to);
    a.game.state.time.t = 0.4;
    return { place: a.game.terrain.place, canvases: document.querySelectorAll('#world canvas').length, home: a.game.state.elsewhere.vale.buildings.length };
  });
  if (trips.place !== 'alpine' || trips.canvases !== 1 || trips.home < 10) { failed = true; console.log('FAIL sailing', JSON.stringify(trips)); }
  if (!process.env.SHOT) await page.evaluate(() => window.__timberValley.world.renderer.setPixelRatio(0.3));
  await settle(page);
  report('valley', await measure(page));
  // And the third place, once somebody has told you of it.
  await page.evaluate(async () => { const a = window.__timberValley; a.game.state.poi.alpine_landing = { day: 0 }; await a.sail('meadow'); a.game.state.time.t = 0.4; });
  if (!process.env.SHOT) await page.evaluate(() => window.__timberValley.world.renderer.setPixelRatio(0.3));
  await settle(page);
  if (await page.evaluate(() => window.__timberValley.game.terrain.place) !== 'meadow') { failed = true; console.log('FAIL the meadows'); }
  report('meadow', await measure(page));
  if (process.env.SHOT) {
    await page.screenshot({ path: process.env.SHOT });
    if (process.env.CLOSE) { // a close look at a woodpile and torches at dusk
      await page.evaluate(() => { const a = window.__timberValley, g = a.game, s = g.terrain.start; a.world.follow = false; a.world.targetGoal.set(s.x + 0.5, 0, s.z - 0.5); a.world.zoomTarget = 3; g.state.time.t = 0.8; });
      await page.waitForTimeout(2500);
      await page.screenshot({ path: process.env.CLOSE });
    }
  }
  console.log(`      (${placed.buildings} buildings, ${placed.modules} free-build pieces)`);
  if (!placed.visitor) { console.log('nobody came to the notice board'); failed = true; }
  if (placed.buildings < 25) { console.log('village scene did not build as expected'); failed = true; }
  if (errors.length) { console.log('page errors:', errors.join(' | ')); failed = true; }
} finally {
  await browser.close();
  server.close();
}
process.exit(failed ? 1 : 0);
