// Somebody who cannot sit still. Presses buttons and taps the forest at random
// in a real browser, for hours of play, with everything in the bag; fails if
// anything goes wrong on the way (the three buttons that swap the whole world
// for another reload the page, and are left alone), or if the world left behind does not load.
//
//   npm run restless [seed …]        (needs Playwright with Chromium)
//   npm run lived [seed …]           in valleys that have been lived in for some hours, reaching for
//                                    whatever is near; LONG=90 for the minutes after the goals
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execSync, spawn } from 'node:child_process';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  const file = path.endsWith('/') ? `${path}index.html` : path;
  try { const body = await readFile(join(ROOT, file)); res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
let pw;
try { pw = await import('playwright'); } catch { pw = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright'); }
const LIVED = !!process.env.LIVED, seeds = process.argv.slice(2).map(Number).filter(Boolean); if (!seeds.length) seeds.push(...(LIVED ? [7, 77, 2024] : [1, 2, 3, 4]));
const WHERE = LIVED ? ['lived', 'lived', 'lived', 'lived'] : ['vale', 'village', 'alpine', 'meadow'];
// The valley as it is after a long time with the simulated player, one process each.
const grown = (seed) => new Promise((ok, no) => { let out = ''; const c = spawn(process.execPath, ['--input-type=module', '-e', `import { play } from ${JSON.stringify(new URL('./pacing.mjs', import.meta.url).href)}; import { serialize } from ${JSON.stringify(new URL('../src/core/state.js', import.meta.url).href)}; process.stdout.write(serialize(play(${seed}, ${+(process.env.LONG ?? 60)}).state));`], { stdio: ['ignore', 'pipe', 'inherit'] }); c.stdout.on('data', (d) => { out += d; }); c.on('close', (k) => (k ? no(new Error('the simulated player stopped')) : ok(out))); });
const SIZES = [[375, 667], [667, 375], [820, 1180]], SECONDS = +(process.env.SECONDS ?? 40);

const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let bad = 0;
await Promise.all(seeds.map(async (seed, i) => {
  const [width, height] = SIZES[i % 3], page = await browser.newPage({ viewport: { width, height } }), wrong = new Map();
  const note = (t) => wrong.set(t, (wrong.get(t) || 0) + 1);
  page.on('pageerror', (e) => note(e.stack.split('\n').slice(0, 3).join(' | ').replace(/http:\/\/[^/]+\//g, '')));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) note(m.text().slice(0, 300)); });
  page.on('dialog', (d) => d.dismiss());
  if (LIVED) { const save = await grown(seed); await page.addInitScript((t) => { localStorage.setItem('timbervalley.save', t); }, save); }
  await page.goto(`http://localhost:${server.address().port}/?autostart${LIVED ? '' : `&fresh&seed=${seed}`}`);
  await page.waitForFunction(() => window.__timberValley?.world); await page.waitForTimeout(500);
  const r = await page.evaluate(async ({ seed, SECONDS, where }) => {
    const { ITEMS } = await import('/src/data/items.js'), { RECIPES } = await import('/src/data/recipes.js'), { BUILDINGS } = await import('/src/data/buildings.js'), { GOALS } = await import('/src/data/goals.js'), { WILDLIFE } = await import('/src/data/world.js');
    const a = window.__timberValley, loop = Object.getPrototypeOf(a).loop; let s = seed * 7919 + 1; const r = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    const st = a.game.state, count = {}; let presses = 0, played = 0;
    const lived = where === 'lived', { nearby } = await import('/src/systems/nearby.js'); if (lived) { a.settings.dayLength = 240; where = 'vale'; }
    for (const x of [...BUILDINGS, ...RECIPES]) st.known[x.id] = true;
    for (const it of ITEMS) { st.inventory[it.id] = 60; st.seen[it.id] = 1; }
    for (const w of WILDLIFE) st.journal[`wildlife:${w.id}`] = 0;
    if (seed % 2) for (const g of GOALS) st.goalsDone[g.id] = 1;
    const start = a.game.terrain.start, { place } = await import('/src/systems/construction.js'), { placeModule } = await import('/src/systems/modules.js'), { removeTree } = await import('/src/systems/forest.js');
    if (where !== 'vale') {
      await new Promise((ok) => setTimeout(ok, 300));
      if (where !== 'village') { a.game.state.buildings.push({ id: 9999999, type: 'dock', x: 1, z: 1, rot: 0, day: 0 }); a.game.state.poi.alpine_landing = { day: 0 }; a.settings.reducedMotion = true; await a.sail(where); }
      const g = a.game, S = g.terrain.start ?? start, c = { x: Math.round(S.x), z: Math.round(S.z) };
      for (const t of [...g.state.trees]) if (Math.abs(t.x - c.x) < 8 && Math.abs(t.z - c.z) < 8) removeTree(g, t);
      const hut = (x, z) => {
        for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (!placeModule(g, 'm_floor', x + dx, z + dz, 0, 'pine').ok) return false;
        for (const k of [0, 1]) { placeModule(g, 'm_wall', x + k, z, 0, 'pine'); placeModule(g, k ? 'm_door' : 'm_window', x + k, z + 1, 2, 'pine'); placeModule(g, 'm_wall', x, z + k, 3, 'pine'); placeModule(g, 'm_roof', x + k, z, 0, 'pine'); placeModule(g, 'm_roof', x + k, z + 1, 2, 'pine'); }
        ['f_bed', 'f_stove', 'f_table', 'f_shelf'].forEach((f, k) => placeModule(g, f, x + k % 2, z + (k >> 1), 0, 'oak'));
        return true;
      };
      for (let i = 0; i < 200; i++) if (hut(c.x + Math.floor(r() * 16 - 8), c.z + Math.floor(r() * 16 - 8))) break;
      for (const b of BUILDINGS.filter((x) => !x.module)) for (let i = 0; i < 40; i++) if (place(g, b.id, c.x + Math.floor(r() * 16 - 8), c.z + Math.floor(r() * 16 - 8), 0).ok) break;
      for (const m of ['m_floor', 'm_floor', 'm_floor', 'm_floor', ...BUILDINGS.filter((x) => x.module).map((x) => x.id)]) for (let i = 0; i < 60; i++) if (placeModule(g, m, c.x + Math.floor(r() * 18 - 9), c.z + Math.floor(r() * 18 - 9), 0, 'pine').ok) break;
    }
    const begins = a.game.terrain.place ?? 'vale', first = [a.game.state.buildings.length, a.game.state.modules.length];
    a.loop = () => {}; await new Promise((ok) => setTimeout(ok, 100));
    const still = () => { if (a.world.still) return; a.world.still = true; const draw = a.world.renderer.render.bind(a.world.renderer); let n = 0; a.world.renderer.render = (...x) => { if (n++ % 200 === 0) draw(...x); }; a.world.renderer.domElement.setPointerCapture = () => {}; };
    let now = a.last; const end = performance.now() + SECONDS * 1000;
    while (performance.now() < end) {
      still(); for (let i = 0, n = 2 + r() * 30; i < n; i++) { now += 50; played += 0.05; loop.call(a, now); }
      const all = [...document.querySelectorAll('button')].filter((b) => !b.disabled && b.offsetParent && !['newworld', 'worlds', 'totitle', 'import', 'restore'].includes(b.dataset.a));
      const near = lived && r() < 0.3 ? nearby(a.game, { reach: 40, limit: 60 }) : [], special = near.filter((e) => (e.kind === 'building' ? ['lathe', 'dye_pot', 'garden_bed'].includes(e.ref.type) : !['tree', 'plant', 'water', 'poi'].includes(e.kind))), one = special.length ? special[Math.floor(r() * special.length)] : null;
      if (one) { count[`near ${one.kind}`] = 1; sessionStorage.last = `near ${one.kind}: ${one.name}`; presses++; a.ui.close(); if (one.ref?.type === 'lathe') a.startLathe(one.ref); else if (one.ref?.type === 'dye_pot') a.startPot(one.ref); else a.goNear(one); if (r() < 0.8) { for (let i = 0; i < 160; i++) { now += 50; played += 0.05; loop.call(a, now); if (i > 4 && !a.path && !a.action) break; } } } else if (lived && r() < 0.12) { const keys = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Escape']; (a.ui.ctx?.querySelector('canvas') ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key: keys[Math.floor(r() * 5)], bubbles: true, cancelable: true })); }
      // A finger drawn over the lathe, the pot or the stage.
      else if (lived && a.ui.ctx?.querySelector('canvas') && r() < 0.6) { const c = a.ui.ctx.querySelector('canvas'), b = c.getBoundingClientRect(), at = (t) => c.dispatchEvent(new PointerEvent(t, { clientX: b.left + r() * b.width, clientY: b.top + r() * b.height, pointerId: 1, bubbles: true, cancelable: true, isPrimary: true, pointerType: 'touch' })); count[`draw ${c.className}`] = 1; at('pointerdown'); for (let i = 0; i < 14; i++) { at('pointermove'); now += 50; loop.call(a, now); } at('pointerup'); }
      else if (all.length && r() < 0.65) { const b = all[Math.floor(r() * all.length)], k = b.dataset.a || b.dataset.ctx || b.dataset.m || b.dataset.panel || b.dataset.tab || b.className; count[k] = 1; sessionStorage.last = `${k}: ${b.textContent.trim().slice(0, 40)}`; b.click(); presses++; } else {
        const x = 10 + r() * (innerWidth - 20), y = 60 + r() * (innerHeight - 140), el = document.elementFromPoint(x, y);
        for (const t of ['pointerdown', 'pointerup']) el?.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: y, pointerId: 1, bubbles: true, isPrimary: true, pointerType: 'touch' }));
      }
      if (presses % 5 === 0) await new Promise((ok) => setTimeout(ok, 0));
      if (r() < 0.02) { a.ui.close(); a.exitMode?.(); }
    }
    // What is left behind must load again, just as it was.
    const { deserialize, serialize } = await import('/src/core/state.js'), G = a.home ? null : a.game.state; let same = true;
    if (G) { const back = deserialize(serialize(G)); same = back.buildings.length === G.buildings.length && back.modules.length === G.modules.length && back.trees.length === G.trees.length; }
    return { begins, first, presses, kinds: Object.keys(count).length, list: Object.keys(count).sort().join(' '), hours: played / 3600, place: a.game.terrain.place ?? 'vale', built: a.game.state.buildings.length, pieces: a.game.state.modules.length, same };
  }, { seed, SECONDS, where: WHERE[i % 4] }).catch(async (e) => { note(`stopped: ${e.message.split('\n')[0]} After pressing ${await page.waitForTimeout(3000).then(() => page.evaluate(() => sessionStorage.last)).catch(() => "?")}`); return null; });
  if (r && (r.begins !== WHERE[i % 4].replace(/village|lived/, 'vale') || (!LIVED && i % 4 && !(r.first[0] > 9 && r.first[1] > 9)))) note('the scene was not set up as meant');
  const ok = r?.same && !wrong.size; if (!ok) bad++;
  console.log(`${ok ? 'ok   ' : 'FAIL '} seed ${seed}, ${width} × ${height}: ${r ? `${r.presses} presses of ${r.kinds} kinds of button, ${(r.hours * 60).toFixed(0)} min of play, begins in ${WHERE[i % 4] === 'village' ? 'a village in the ' : ''}${r.begins} (${r.first.join(' buildings, ')} pieces), ends in ${r.place} with ${r.built} buildings, ${r.pieces} pieces${r.same ? '' : ', AND DOES NOT LOAD AGAIN'}` : ''}`);
  if (r && process.env.LIST) console.log(`      ${r.list}`);
  for (const [k, n] of [...wrong].slice(0, 6)) console.log(`      ${n} × ${k}`);
  await page.close();
}));
await browser.close(); server.close();
process.exit(bad ? 1 : 0);
