// From the tap on “Walk in” to a game that runs evenly, in a new world. Three
// things apart: how long the tap waits, when one can do something, and what
// disturbs the first half minute.
//
//   node tools/startup.mjs          (needs Playwright with Chromium)
//   ROOT=folder   another copy of the game, to compare with
//   GPU=1         the graphics card of this computer instead of software
//   SLOW=4        a processor so many times slower · QUICK=1  tap without reading first
//   SECS=35       how long to follow it · SIZE=390x844
//
// Nothing here says how Safari on an iPhone does: programs and pictures are
// made in another way there. Settings › How it runs says that, on the phone.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { startServer } from './test-server.mjs';

const E = process.env, SECS = +(E.SECS ?? 35), [width, height] = (E.SIZE ?? '390x844').split('x').map(Number);
const load = async () => { try { return await import('playwright'); } catch { return createRequire(join(execSync('npm root -g').toString().trim(), 'noop.js'))('playwright'); } };
const { chromium } = await load(), server = await startServer(E.ROOT);
const browser = await chromium.launch({ channel: E.GPU ? 'chromium' : undefined, args: E.GPU ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: E.GPU ? 3 : 1, hasTouch: true, isMobile: true }); page.setDefaultTimeout(100000); page.on('pageerror', (e) => { console.log('FAIL', e.message); process.exitCode = 1; });
await page.addInitScript(() => {
  const M = window.M = { programs: [], first: [], pictures: [], frames: [], work: [], marks: {}, contexts: 0 }, now = () => performance.now(), P = WebGL2RenderingContext.prototype, ids = new WeakMap(), of = (gl) => { if (!ids.has(gl)) ids.set(gl, { n: ++M.contexts, used: new Set() }); return ids.get(gl); };
  const wrap = (o, k, f) => { const was = o[k]; o[k] = function (...a) { return f.call(this, was, a); }; };
  wrap(P, 'linkProgram', function (was, a) { M.programs.push([now(), of(this).n]); return was.apply(this, a); });
  // A phone finishes a program the first time it is drawn with.
  wrap(P, 'useProgram', function (was, a) { of(this).now = a[0]; return was.apply(this, a); });
  for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) wrap(P, k, function (was, a) { const c = of(this); if (c.used.has(c.now)) return was.apply(this, a); c.used.add(c.now); const t = now(), r = was.apply(this, a); M.first.push([t, c.n, now() - t]); return r; });
  wrap(HTMLCanvasElement.prototype, 'toDataURL', function (was, a) { const t = now(), r = was.apply(this, a); M.pictures.push([t, now() - t, this.width]); return r; });
  let last = 0; wrap(window, 'requestAnimationFrame', function (was, [f]) { return was.call(window, (t) => { const s = now(); f(t); M.work.push([s, now() - s]); }); });
  const raf = (t) => { if (last) M.frames.push([t, t - last]); last = t; setTimeout(() => {}, 0); M.raf(raf); }; M.raf = Object.getPrototypeOf(window).requestAnimationFrame?.bind(window) ?? window.requestAnimationFrame.bind(window); M.raf(raf);
  let app; Object.defineProperty(window, '__timberValley', { configurable: true, get: () => app, set: (v) => { app = v; M.marks.start ??= now(); } });
  setInterval(() => { if (!app?.world) return; const a = M.marks; if (app.world.arriving?.t > 0) a.moves ??= now(); if (!app.coming) a.free ??= now(); if (app.world.shows) a.shows ??= now(); }, 30);
});
const cdp = await page.context().newCDPSession(page); if (E.SLOW) await cdp.send('Emulation.setCPUThrottlingRate', { rate: +E.SLOW });
const url = `http://localhost:${server.address().port}/`;
await page.goto(url); await page.waitForSelector('#boot .title-form [data-go]', { state: 'attached' }); await page.waitForFunction(() => !document.querySelector('#loading')); const title = await page.evaluate(() => performance.now());
if (!E.QUICK) await page.waitForTimeout(8000);
await page.click('[data-go=who]'); if (!E.QUICK) await page.waitForTimeout(3000);
const card = await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '?'; });
await page.evaluate(() => { document.querySelector('[data-go=begin]').addEventListener('click', () => { M.marks.tap = performance.now(); }, { capture: true }); }); await page.click('[data-go=begin]');
await page.waitForFunction(() => M.marks.start, null, { polling: 100 }); await page.waitForTimeout(SECS * 1000);
const r = await page.evaluate(() => { const a = window.__timberValley; return { ...M, sharp: a.sharp?.scale, info: a.world.renderer.info.render, geo: a.world.renderer.info.memory }; }), m = r.marks, s = (ms) => (ms === undefined ? '–' : (ms / 1000).toFixed(1)), rel = (l, a, b) => l.filter(([t]) => t >= a && t < b);
console.log(`${card.slice(0, 80)} · ${width} × ${height}${E.SLOW ? ` · processor ÷${E.SLOW}` : ''}${E.QUICK ? ' · tapped at once' : ''}`);
console.log(`title ready ${s(title)} s · tap to the valley ${s(m.start - m.tap)} s · to the first movement ${s(m.moves - m.tap)} s · to one’s own hands ${s(m.free - m.tap)} s`);
const span = (name, a, b) => { const f = rel(r.frames, a, b).map((x) => x[1]).sort((x, y) => x - y), sum = f.reduce((x, y) => x + y, 0); if (!f.length) return console.log(`${name}: nothing drawn`); const pics = rel(r.pictures, a, b), pr = rel(r.programs, a, b), fi = rel(r.first, a, b), w = rel(r.work, a, b).map((x) => x[1]);
  console.log(`${name.padEnd(11)} ${String(Math.round(f.length / sum * 1000)).padStart(3)} pictures/s · median ${Math.round(f[f.length >> 1])} ms, slowest twentieth ${Math.round(f[Math.floor(f.length * 0.95)])}, longest ${Math.round(f.at(-1))} · over 50 ms: ${f.filter((x) => x > 50).length} · work, longest ${Math.round(Math.max(...w))} ms · ${pr.length} new programs, ${fi.length} first used · ${pics.length} panel pictures`); };
span('tap–valley', m.tap, m.start); for (const [a, b] of [[0, 5], [5, 10], [10, 20], [20, 30], [30, SECS]]) if (b > a) span(`${a}–${b} s`, m.start + a * 1000, m.start + b * 1000);
if (E.LIST) { const at = (l) => l.filter(([t]) => t > m.tap).map((x) => `${s(x[0] - m.start)}:${x.slice(1).map((v) => Math.round(v)).join('/')}`).join('  '); console.log('programs (second:context)', at(r.programs)); console.log('first use (second:context/ms)', at(r.first)); console.log('pictures (second:ms/width)', at(r.pictures)); console.log('long work', at(r.work.filter((x) => x[1] > 24))); }
console.log((await page.evaluate(() => window.__timberValley.began?.lines() ?? [])).map((l) => `      ${l}`).join('\n')); // what Settings › Copy report says
console.log(`sharpness ${r.sharp} · ${JSON.stringify(r.geo)} · ${r.contexts} drawing contexts`);
await browser.close(); server.close();
