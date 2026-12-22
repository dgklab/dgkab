// Sound check without ears: renders game sounds offline in headless Chromium
// and measures how harsh and how hiss-like they are.
//   harsh  – share of energy above 4 kHz (piercing, "cutting" sounds)
//   steady – for the ambience: how flat its loudness is over time; a value
//            near 1 is a constant hiss, lower values breathe and vary
//   peak   – loudest moment, in dBFS
//
//   npm run sound      (needs Playwright with Chromium)
//
// Fails if any sound puts more than 5% of its energy above 4 kHz, or peaks
// above -3 dBFS (headroom before clipping). Both limits come from a player
// report in 0.7: a falling tree that sounded cutting (84% above 4 kHz,
// peaking at +0.9 dBFS) and an ambience that sounded like hiss.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript' };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  const file = path.endsWith('/') ? `${path}index.html` : path;
  try { const body = await readFile(join(ROOT, file)); res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'text/plain' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
let pw;
try { pw = await import('playwright'); } catch { pw = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright'); }
const browser = await pw.chromium.launch();
const page = await browser.newPage();
await page.goto(`http://localhost:${server.address().port}/README.md`);

const result = await page.evaluate(async () => {
  const { AudioEngine } = await import('/src/audio/audio.js');
  const { foleyFor } = await import('/src/data/foley.js');
  const SR = 44100;
  const settings = { master: 0.8, music: 0, ambience: 0.8, sfx: 0.8, asmr: false };
  // Render `secs` of audio from an engine whose context is offline.
  async function render(secs, play) {
    const Real = window.AudioContext;
    window.AudioContext = function () { return new OfflineAudioContext(2, SR * secs, SR); };
    const e = new AudioEngine(settings);
    e.start();
    window.AudioContext = Real;
    await play(e);
    return (await e.ctx.startRendering()).getChannelData(0);
  }
  // Average power spectrum (2048-point frames) → share of energy above 4 kHz.
  function measure(x) {
    const N = 2048, half = N / 2;
    const re = new Float64Array(N), im = new Float64Array(N);
    const pow = new Float64Array(half);
    for (let s = 0; s + N <= x.length; s += N) {
      for (let i = 0; i < N; i++) { re[i] = x[s + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)); im[i] = 0; }
      for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; } }
      for (let len = 2; len <= N; len <<= 1) {
        const a = -2 * Math.PI / len;
        for (let i = 0; i < N; i += len) for (let k = 0; k < len / 2; k++) {
          const wr = Math.cos(a * k), wi = Math.sin(a * k), u = i + k, v = u + len / 2;
          const tr = re[v] * wr - im[v] * wi, ti = re[v] * wi + im[v] * wr;
          re[v] = re[u] - tr; im[v] = im[u] - ti; re[u] += tr; im[u] += ti;
        }
      }
      for (let k = 0; k < half; k++) pow[k] += re[k] * re[k] + im[k] * im[k];
    }
    let tot = 0, hi = 0;
    for (let k = 1; k < half; k++) { tot += pow[k]; if (k * SR / N > 4000) hi += pow[k]; }
    let peak = 0; for (const v of x) peak = Math.max(peak, Math.abs(v));
    // Loudness over 100 ms windows: steadiness = min/max of RMS after warm-up.
    const w = SR / 10, rms = [];
    for (let s = SR; s + w <= x.length; s += w) { let e = 0; for (let i = 0; i < w; i++) e += x[s + i] ** 2; rms.push(Math.sqrt(e / w)); }
    const steady = rms.length ? Math.min(...rms) / (Math.max(...rms) || 1) : null;
    return { harsh: +(hi / (tot || 1)).toFixed(3), peak: +(20 * Math.log10(peak || 1e-9)).toFixed(1), steady: steady === null ? null : +steady.toFixed(2) };
  }
  const out = {};
  out['strike pine'] = measure(await render(1, (e) => e.chop(foleyFor('pine'), 'stone', true)));
  out['strike birch'] = measure(await render(1, (e) => e.chop(foleyFor('birch'), 'steel', true)));
  out['strike silverwood'] = measure(await render(1.5, (e) => e.saw(foleyFor('silverwood'))));
  out['tree falls (creak)'] = measure(await render(2.2, (e) => e.creak()));
  out['tree lands (thud)'] = measure(await render(1.6, (e) => e.thud()));
  const amb = { night: 0, weather: 'clear', season: 'summer', waterNear: 0, fireNear: 0, chimesNear: 0, birds: 0 };
  const ambience = async (ctx) => measure(await render(12, async (e) => {
    e.settings.music = 0; e.birdTimer = 1e9; e.chimeTimer = 1e9;
    // Advance the engine's own update in 0.1 s steps at the right times.
    for (let t = 0; t < 12; t += 0.1) { e.ctx.suspend(t).then(() => { e.update(0.1, ctx); e.ctx.resume(); }); }
  }));
  out['forest ambience'] = await ambience(amb);
  out['by the stream'] = await ambience({ ...amb, waterNear: 1 });
  out['rain'] = await ambience({ ...amb, weather: 'rain' });
  return out;
});
await browser.close();
server.close();
const HARSH = 0.05, PEAK = -3;
let failed = false;
console.log('     sound                 harsh(>4k)  peak dBFS  steady');
for (const [k, v] of Object.entries(result)) {
  const bad = v.harsh > HARSH || v.peak > PEAK;
  failed ||= bad;
  console.log(`${bad ? 'OVER' : 'ok  '} ${k.padEnd(22)} ${String(v.harsh).padStart(9)}  ${String(v.peak).padStart(9)}  ${v.steady ?? ''}`);
}
process.exit(failed ? 1 : 0);
