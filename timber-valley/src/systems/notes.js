// What a tester's pocket remembers, beside the world and not in it: how long
// each sitting was, which step one was at when one stopped, and where one stood
// still the longest. It stays on this device (timbervalley.notes). Nobody sees
// it unless the player opens “How it went” and sends it. No names and no dates.
import { GOALS } from '../data/goals.js';

const KEY = 'timbervalley.notes', MOST = 12, PAUSE = 1800, STILL = 45;
const known = (id) => id === null || GOALS.some((g) => g.id === id), num = (v) => (Number.isFinite(v) && v >= 0 ? v : 0);
export function readNotes(o) {
  const list = Array.isArray(o?.sittings) ? o.sittings : [];
  return { sittings: list.filter((q) => q && typeof q === 'object' && known(q.goal ?? null)).slice(-MOST).map((q) => ({ secs: num(q.secs), goal: q.goal ?? null, end: num(q.end) })),
    still: o?.still && known(o.still.goal ?? null) && num(o.still.secs) ? { secs: num(o.still.secs), goal: o.still.goal ?? null } : null };
}
export class Notes {
  constructor(store = null) { this.store = store; let o = null; try { o = JSON.parse(store?.getItem(KEY) ?? 'null'); } catch { /* begin again */ } Object.assign(this, readNotes(o)); this.idle = 0; this.now = null; }
  // Called a few times a second: `touched` since last time, `busy` when the game is doing something by itself.
  tick(dt, goal, touched, busy = false, at = Date.now()) {
    if (!this.now) { const last = this.sittings.at(-1); this.now = last && at - last.end < PAUSE * 1000 ? last : null; if (!this.now) { this.now = { secs: 0, goal, end: at }; this.sittings.push(this.now); this.sittings = this.sittings.slice(-MOST); } }
    const n = this.now; n.secs += dt; n.goal = goal; n.end = at;
    this.idle = touched || busy ? 0 : this.idle + dt;
    if (this.idle >= STILL && this.idle > (this.still?.secs ?? 0)) this.still = { secs: this.idle, goal };
  }
  // The page is put away: what comes next is a new sitting if it takes long enough.
  put() { this.idle = 0; this.now = null; try { this.store?.setItem(KEY, JSON.stringify({ sittings: this.sittings, still: this.still })); } catch { /* full or private mode */ } }
  lines() {
    const name = (id) => (id ? `“${GOALS.find((g) => g.id === id).title}”` : 'the end of the goals'), mins = (s) => Math.max(1, Math.round(s / 60));
    return [
      ...(this.sittings.length ? [`Sittings: ${this.sittings.map((q) => `${mins(q.secs)} min, stopped at ${name(q.goal)}`).join('; ')}`] : []),
      ...(this.still ? [`Longest without a touch: ${Math.round(this.still.secs)} s, at ${name(this.still.goal)}`] : []),
    ];
  }
}
// Only the player can answer these, and need not.
export const ASKS = ['What did you want to do next when you stopped?', 'When did you know what the rest of the game would be like?', 'What was unclear?'];
