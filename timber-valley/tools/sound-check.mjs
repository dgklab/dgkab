// Sound check without ears: renders game sounds offline in headless Chromium
// and measures how harsh and how hiss-like they are.
//   harsh  – share of energy above 4 kHz (piercing, "cutting" sounds)
//   steady – for the ambience: how flat its loudness is over time; a value
//            near 1 is a constant hiss, lower values breathe and vary
//   peak   – loudest moment, in dBFS
//
//   npm run sound      (needs Playwright with Chromium)
//
// Also fails if sounds in the same group (see GROUPS) differ by more than
// 6 dB in peak level. Fails if any sound puts more than 5% of its energy above 4 kHz, or peaks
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
// Effects, music and ambience are rendered side by side, each in its own page.
const measureIn = async (part) => {
  const page = await (await browser.newContext()).newPage();
  await page.goto(`http://localhost:${server.address().port}/README.md`);
  return page.evaluate(checks, { seed: Number(process.env.SEED) || 1, part });
};
const checks = async ({ seed, part }) => {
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
  // The sounds are built from random noise, so one take can come out several
  // dB louder than the next. Each effect is judged by nine takes: the median
  // peak, and the harshest take. A fixed seed makes every run
  // the same (SEED=2 npm run sound tries another).
  Math.random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  async function takes(secs, play, n = 9) {
    const all = [];
    for (let i = 0; i < n; i++) all.push(measure(await render(secs, play)));
    const mid = (k) => all.map((m) => m[k]).sort((a, b) => a - b)[n >> 1];
    return { harsh: Math.max(...all.map((m) => m.harsh)), peak: mid('peak'), steady: mid('steady') };
  }
  const out = {};
  if (part === 'effects') {
  out['strike pine'] = await takes(1, (e) => e.chop(foleyFor('pine'), 'stone', true));
  out['strike birch'] = await takes(1, (e) => e.chop(foleyFor('birch'), 'steel', true));
  out['strike silverwood'] = await takes(1.5, (e) => e.saw(foleyFor('silverwood')));
  out['tree falls (creak)'] = await takes(2.2, (e) => e.creak());
  out['tree lands (thud)'] = await takes(1.6, (e) => e.thud());
  for (const surface of ['grass', 'wood', 'snow', 'sand']) out[`step ${surface}`] = await takes(0.5, (e) => { e.lastStep = -1; e.step(surface); });
  out['set down log'] = await takes(0.8, (e) => e.setDown());
  out['pick up'] = await takes(1, (e) => e.pickup(2));
  out['a fish bites'] = await takes(0.8, (e) => { e.plop(0.8); e.plop(0.6, 0.16); });
  out['what the brook turns'] = await takes(2.4, (e) => { ['tok', 'tink', 'peep', 'honk'].forEach((q) => e.tick(q, 1)); });
  out['three people clapping'] = await takes(3, (e) => e.clap(26));
  out['stirring and painting'] = await takes(2, (e) => { for (let i = 0; i < 4; i++) setTimeout(() => (i % 2 ? e.brush() : e.slosh()), i * 330); });
  out['a curl off the lathe'] = await takes(1.4, (e) => { for (let i = 0; i < 6; i++) setTimeout(() => e.shave(i / 6), i * 90); });
  out['a kantele string'] = await takes(3, (e) => e.string(4));
  out['the highest string, quickly'] = await takes(3, (e) => { for (let i = 0; i < 6; i++) e.string(16 - i % 2 * 2, 0.16); });
  out['a bird answers'] = await takes(2, (e) => e.answer([12, 14, 16]));
  out['the cat purrs'] = await takes(4.4, (e) => e.purr());
  out['ui tap'] = await takes(0.6, (e) => e.ui());
  out['plant'] = await takes(1.2, (e) => e.plant());
  out['build'] = await takes(3.5, (e) => e.build());
  out['success'] = await takes(2.2, (e) => e.success());
  out['discover'] = await takes(3, (e) => e.discover());
  out['sparkle'] = await takes(1.8, (e) => e.sparkle());
  out['bird'] = await takes(1.2, (e) => { for (let i = 0; i < 3; i++) e.bird(); });
  out['cricket'] = await takes(0.5, (e) => e.cricket());
  out['owl'] = await takes(1.6, (e) => e.owl());
  out['fire crackle'] = await takes(0.4, (e) => { for (let i = 0; i < 4; i++) e.crackle(1); });
  out['chimes'] = await takes(3.5, (e) => e.chime(1));
  }
  if (part.startsWith('music')) {
  // Half a loop of each tune at the volume it ships with.
  const { DEFAULT_SETTINGS } = await import('/src/core/state.js');
  const music = (ctxAt, secs = 30) => render(secs, async (e) => {
    Object.assign(e.settings, { music: DEFAULT_SETTINGS.music }); e.applyVolumes(); e.settings.music = 0;
    for (let t = 0; t < secs - 0.5; t += 0.5) e.ctx.suspend(t).then(() => { e.updateMusic(ctxAt(t)); e.ctx.resume(); });
  });
  const DAY = { night: 0, season: 'summer' }, NIGHT = { night: 1, season: 'summer' }, WINTER = { night: 0, season: 'winter' }, HIGH = { ...DAY, place: 'alpine' }, MEADOW = { ...DAY, place: 'meadow' };
  if (part === 'music') {
  out['music by day'] = measure(await music(() => DAY));
  out['music by night'] = measure(await music(() => NIGHT));
  out['music in winter'] = measure(await music(() => WINTER));
  out['music in the high valley'] = measure(await music(() => HIGH));
  out['music in the water meadows'] = measure(await music(() => MEADOW));
  out['music in company'] = measure(await music(() => ({ ...NIGHT, company: true })));
  }
  // Changing tunes: render across the change and look at the loudness of each
  // second. The change must neither jump nor leave a hole.
  if (part === 'music changes') for (const [name, a, b] of [['day to night', DAY, NIGHT], ['night to day', NIGHT, DAY], ['day to winter', DAY, WINTER], ['vale to high valley', DAY, HIGH], ['night to company', NIGHT, { ...NIGHT, company: true }]]) {
    const x = await music((t) => (t < 2 ? a : b), 34), db = [];
    for (let s = 2; s + 2 <= 33; s++) { let e = 0; for (let i = 0; i < 2 * SR; i++) e += x[s * SR + i] ** 2; db.push(10 * Math.log10(e / (2 * SR) + 1e-12)); }
    let jump = 0; for (let i = 2; i < db.length; i++) jump = Math.max(jump, Math.abs(db[i] - db[i - 2]));
    out[name] = { ...measure(x), jump: +jump.toFixed(1), range: +(Math.max(...db) - Math.min(...db)).toFixed(1) };
  }
  }
  if (part === 'ambience') {
  const amb = { night: 0, weather: 'clear', season: 'summer', waterNear: 0, fireNear: 0, chimesNear: 0, birds: 0 };
  const ambience = async (ctx) => measure(await render(12, async (e) => {
    e.settings.music = 0; e.birdTimer = 1e9; e.chimeTimer = 1e9;
    // Advance the engine's own update in 0.1 s steps at the right times.
    for (let t = 0; t < 12; t += 0.1) { e.ctx.suspend(t).then(() => { e.update(0.1, ctx); e.ctx.resume(); }); }
  }));
  out['forest ambience'] = await ambience(amb);
  out['by the stream'] = await ambience({ ...amb, waterNear: 1 });
  out['rain'] = await ambience({ ...amb, weather: 'rain' });
  }
  return out;
};
const result = Object.assign({}, ...await Promise.all(['effects', 'music', 'music changes', 'ambience'].map(measureIn)));
await browser.close();
server.close();
const HARSH = 0.05, PEAK = -3, JUMP = 6;
// Sounds that answer the same kind of action should be about equally loud:
// their peaks must lie within 6 dB of each other.
const GROUPS = {
  'working wood': ['strike pine', 'strike birch', 'strike silverwood', 'tree falls (creak)', 'tree lands (thud)', 'build'],
  'rewards': ['pick up', 'plant', 'success', 'discover', 'sparkle'],
};
let failed = false;
console.log('     sound                 harsh(>4k)  peak dBFS  steady');
for (const [k, v] of Object.entries(result)) {
  const bad = v.harsh > HARSH || v.peak > PEAK || v.jump > JUMP;
  failed ||= bad;
  console.log(`${bad ? 'OVER' : 'ok  '} ${k.padEnd(22)} ${String(v.harsh).padStart(9)}  ${String(v.peak).padStart(9)}  ${v.steady ?? ''}${v.jump === undefined ? '' : `  largest step ${v.jump} dB (limit ${JUMP})`}`);
}
for (const [name, keys] of Object.entries(GROUPS)) {
  const peaks = keys.map((k) => result[k].peak);
  const spread = Math.max(...peaks) - Math.min(...peaks);
  failed ||= spread > 6;
  console.log(`${spread > 6 ? 'OVER' : 'ok  '} balance: ${name.padEnd(13)} peaks within ${spread.toFixed(1)} dB (limit 6)`);
}
process.exit(failed ? 1 : 0);
