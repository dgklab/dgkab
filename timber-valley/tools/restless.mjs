// Somebody who cannot sit still. Presses buttons and taps the forest at random
// in a real browser, for hours of play, with everything in the bag; fails if
// anything goes wrong on the way (the three buttons that swap the whole world
// for another reload the page, and are left alone), or if the world left behind does not load.
//
//   npm run restless [seed …]        (needs Playwright with Chromium)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  const file = path.endsWith('/') ? `${path}index.html` : path;
  try { const body = await readFile(join(ROOT, file)); res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
let pw;
try { pw = await import('playwright'); } catch { pw = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright'); }
const seeds = process.argv.slice(2).map(Number).filter(Boolean); if (!seeds.length) seeds.push(1, 2, 3);
const SIZES = [[375, 667], [667, 375], [820, 1180]], SECONDS = +(process.env.SECONDS ?? 40);

const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let bad = 0;
await Promise.all(seeds.map(async (seed, i) => {
  const [width, height] = SIZES[i % 3], page = await browser.newPage({ viewport: { width, height } }), wrong = new Map();
  const note = (t) => wrong.set(t, (wrong.get(t) || 0) + 1);
  page.on('pageerror', (e) => note(e.stack.split('\n').slice(0, 3).join(' | ').replace(/http:\/\/[^/]+\//g, '')));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) note(m.text().slice(0, 300)); });
  page.on('dialog', (d) => d.dismiss());
  await page.goto(`http://localhost:${server.address().port}/?autostart&fresh&seed=${seed}`);
  await page.waitForFunction(() => window.__timberValley?.world); await page.waitForTimeout(500);
  const r = await page.evaluate(async ({ seed, SECONDS }) => {
    const { ITEMS } = await import('/src/data/items.js'), { RECIPES } = await import('/src/data/recipes.js'), { BUILDINGS } = await import('/src/data/buildings.js'), { GOALS } = await import('/src/data/goals.js'), { WILDLIFE } = await import('/src/data/world.js');
    const a = window.__timberValley, loop = Object.getPrototypeOf(a).loop; let s = seed * 7919 + 1; const r = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    const st = a.game.state, count = {}; let presses = 0, played = 0;
    for (const x of [...BUILDINGS, ...RECIPES]) st.known[x.id] = true;
    for (const it of ITEMS) { st.inventory[it.id] = 60; st.seen[it.id] = 1; }
    for (const w of WILDLIFE) st.journal[`wildlife:${w.id}`] = 0;
    if (seed % 2) for (const g of GOALS) st.goalsDone[g.id] = 1;
    a.loop = () => {}; await new Promise((ok) => setTimeout(ok, 100));
    const still = () => { if (a.world.still) return; a.world.still = true; const draw = a.world.renderer.render.bind(a.world.renderer); let n = 0; a.world.renderer.render = (...x) => { if (n++ % 200 === 0) draw(...x); }; a.world.renderer.domElement.setPointerCapture = () => {}; };
    let now = a.last; const end = performance.now() + SECONDS * 1000;
    while (performance.now() < end) {
      still(); for (let i = 0, n = 2 + r() * 30; i < n; i++) { now += 50; played += 0.05; loop.call(a, now); }
      const all = [...document.querySelectorAll('button')].filter((b) => !b.disabled && b.offsetParent && !['newworld', 'import', 'restore'].includes(b.dataset.a));
      if (all.length && r() < 0.65) { const b = all[Math.floor(r() * all.length)], k = b.dataset.a || b.dataset.ctx || b.dataset.m || b.dataset.panel || b.dataset.tab || b.className; count[k] = 1; sessionStorage.last = `${k}: ${b.textContent.trim().slice(0, 40)}`; b.click(); presses++; } else {
        const x = 10 + r() * (innerWidth - 20), y = 60 + r() * (innerHeight - 140), el = document.elementFromPoint(x, y);
        for (const t of ['pointerdown', 'pointerup']) el?.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: y, pointerId: 1, bubbles: true, isPrimary: true, pointerType: 'touch' }));
      }
      if (presses % 5 === 0) await new Promise((ok) => setTimeout(ok, 0));
      if (r() < 0.02) { a.ui.close(); a.exitMode?.(); }
    }
    // What is left behind must load again, just as it was.
    const { deserialize, serialize } = await import('/src/core/state.js'), G = a.home ? null : a.game.state; let same = true;
    if (G) { const back = deserialize(serialize(G)); same = back.buildings.length === G.buildings.length && back.modules.length === G.modules.length && back.trees.length === G.trees.length; }
    return { presses, kinds: Object.keys(count).length, hours: played / 3600, place: a.game.state.place ?? 'vale', built: a.game.state.buildings.length, same };
  }, { seed, SECONDS }).catch(async (e) => { note(`stopped: ${e.message.split('\n')[0]} After pressing ${await page.waitForTimeout(3000).then(() => page.evaluate(() => sessionStorage.last)).catch(() => "?")}`); return null; });
  const ok = r?.same && !wrong.size; if (!ok) bad++;
  console.log(`${ok ? 'ok   ' : 'FAIL '} seed ${seed}, ${width} × ${height}: ${r ? `${r.presses} presses of ${r.kinds} kinds of button, ${(r.hours * 60).toFixed(0)} min of play, ends in ${r.place} with ${r.built} buildings${r.same ? '' : ', AND DOES NOT LOAD AGAIN'}` : ''}`);
  for (const [k, n] of [...wrong].slice(0, 6)) console.log(`      ${n} × ${k}`);
  await page.close();
}));
await browser.close(); server.close();
process.exit(bad ? 1 : 0);
