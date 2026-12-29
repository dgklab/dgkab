// How smoothly the pictures follow each other, and what to do when they don't.
// Pure: fed with the milliseconds between frames.

const LONGEST = 250;   // a longer gap is the app being put away, not a slow frame
const WINDOW = 90;     // frames looked at before deciding anything
export const SCALES = [1, 0.85, 0.72, 0.6];

// Lowers the sharpness a step at a time while the device cannot keep up. If a
// step does not help, the picture was not what took the time (iPhones in Low
// Power Mode show 30 frames whatever we do): it is taken back, and left alone.
export class Sharpness {
  constructor() { this.reset(); }
  reset() { this.step = 0; this.hold = false; this.before = 0; this.sum = 0; this.n = -WINDOW; }
  get scale() { return SCALES[this.step]; }
  // Returns true when the scale has changed. `goal`: ms a frame should take.
  frame(ms, goal = 1000 / 60) {
    if (ms > LONGEST || this.hold) return false;
    if (this.n++ < 0) return false; // let things settle after a change
    this.sum += ms;
    if (this.n < WINDOW) return false;
    const mean = this.sum / WINDOW;
    this.sum = 0; this.n = 0;
    if (this.before) {
      const helped = mean < this.before * 0.93;
      this.before = 0;
      if (!helped) { this.step--; this.hold = true; return true; }
    }
    if (mean < goal * 1.25 || this.step === SCALES.length - 1) return false;
    this.before = mean; this.step++; this.n = -20;
    return true;
  }
}

// How a visit began, for the same report: what was waited for, and how evenly the
// first minute ran. The meter below leaves out the longest gaps, and those are
// what one notices here.
const SPANS = [[0, 10], [10, 30], [30, 60]], STOP = 100, AWAY = 8000;
export class StartMeter {
  constructor() { this.took = {}; this.spans = SPANS.map(() => ({ n: 0, sum: 0, stops: 0, worst: 0 })); }
  // `since`: seconds from the first picture of the valley to this one.
  frame(ms, since) {
    const k = this.spans[SPANS.findIndex(([a, b]) => since >= a && since < b)]; if (!k || ms > AWAY) return;
    k.n++; k.sum += ms; k.worst = Math.max(k.worst, ms); if (ms > STOP) k.stops++;
  }
  lines() {
    const s = (ms) => `${(ms / 1000).toFixed(1)} s`, { wait, land, models, programs } = this.took, out = [];
    if (wait !== undefined) out.push(`start: ${s(wait)} from the tap to the valley`);
    if (land !== undefined) out.push(`made ready: land ${s(land)}, models ${s(models ?? 0)}, drawing ${s(programs ?? 0)}`);
    this.spans.forEach((k, i) => { if (k.n) out.push(`second ${SPANS[i].join('–')}: ${Math.round(1000 / (k.sum / k.n))} frames a second, ${k.stops} stops over 0.1 s, longest ${Math.round(k.worst)} ms`); });
    return out;
  }
}

// Counts frames for the report in Settings: `where` keeps day, night and so
// on apart. 2 ms wide columns, so it never grows.
export class FrameMeter {
  constructor() { this.kinds = {}; }
  frame(ms, where) {
    if (ms > LONGEST) return;
    const k = this.kinds[where] ??= { n: 0, sum: 0, bins: new Uint32Array(126) };
    k.n++; k.sum += ms; k.bins[Math.min(125, ms >> 1)]++;
  }
  // { fps, low } – `low` is what the slowest twentieth of the frames reach.
  of(where) {
    const k = this.kinds[where];
    if (!k || k.n < 60) return null;
    let left = k.n * 0.05, i = 125;
    while (i > 0 && (left -= k.bins[i]) > 0) i--;
    return { fps: Math.round(1000 / (k.sum / k.n)), low: Math.min(Math.round(1000 / (k.sum / k.n)), Math.round(1000 / (i * 2 + 1))), n: k.n };
  }
  report(meta = {}, start = []) {
    const lines = ['Kinwood speed report', ...Object.entries(meta).map(([k, v]) => `${k}: ${v}`), ...start];
    for (const w of Object.keys(this.kinds)) { const r = this.of(w); if (r) lines.push(`${w}: ${r.fps} frames a second, slowest 5% at ${r.low} (${Math.round(this.kinds[w].sum / 1000)} s measured)`); }
    return lines.join('\n');
  }
}
