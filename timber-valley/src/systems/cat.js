// The cat's days. Pure simulation; world/catView.js draws it. Only its name,
// its coat and the day it came are saved: where it is and what it is up to is
// made up again each time, like with any cat.
import { BUILDING_BY_ID } from '../data/buildings.js';
import { COATS, CAT_LINES } from '../data/cat.js';
import { FLOOR_T } from './modules.js';
import { checkUnlocks, discover } from './progress.js';

export const COMES_AFTER = 20 * 60;  // seconds of play before it finds you
const STEP = 1.5, TROT = 2.7;        // tiles a second
const HOME_RANGE = 11;               // how far from the house it will follow you
const PET_TIME = 5;
const DIRS8 = [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];

export const readCat = (c) => (c && typeof c === 'object' && COATS.some((q) => q.id === c.coat)
  ? { coat: c.coat, day: Number.isFinite(c.day) ? c.day : 0, name: typeof c.name === 'string' && c.name.trim() ? c.name.trim().slice(0, 20) : null } : null);

// Where home is: a cabin, or a house with a bed in it.
export function homeOf(state) {
  const b = state.buildings.find((q) => q.type === 'cabin') ?? state.buildings.find((q) => BUILDING_BY_ID[q.type]?.bed);
  if (b) return { x: b.x + 1, z: b.z + 1 };
  const m = state.modules.find((q) => q.m === 'f_bed' && !q.lv);
  return m ? { x: m.x + 0.5, z: m.z + 0.5 } : null;
}

export class Cat {
  constructor(game) { this.game = game; this.here = false; this.path = []; this.wait = 0; this.pet = 0; this.pose = 'sit'; this.heading = 0; this.moving = false; this.look = 0; this.said = 0; this.h = 0; }
  get atHome() { const s = this.game.state; return (s.place ?? 'vale') === 'vale' && (!this.game.guest || !!s.cat); }
  // What the forester is up to: main.js keeps this current.
  company = null; // { kind: 'fish' | 'rest', x, z }

  update(dt) {
    const g = this.game, s = g.state;
    if (!this.atHome) { this.here = false; return; }
    if (!s.cat) {
      if (s.playTime < COMES_AFTER || !homeOf(s) || this.no > s.playTime) return;
      this.no = s.playTime + 20;
      if (!this.settle(true)) return;
      s.cat = { coat: COATS[Math.abs(s.seed) % COATS.length].id, day: s.time.day, name: null };
      g.emit('catCame', {});
    }
    if (!this.here && !((this.no ?? 0) > s.playTime) && !this.settle(false)) { this.no = s.playTime + 20; return; }
    if (!this.here) return;
    this.moving = false;
    if (this.pet > 0) { this.pet -= dt; const p = s.player; this.heading = Math.atan2(p.x - this.x, p.z - this.z); return; }
    if (this.path.length) { this.walk(dt); return; }
    // Somebody has sat down: that is worth getting up for.
    if (this.company && this.with !== this.company && this.near(this.company) < 14) {
      this.with = this.company;
      if (this.goTo(this.around(this.company.x, this.company.z, 1.1, 2.3), this.company.kind === 'fish' ? 'water' : 'beside', TROT)) return;
    }
    if (!this.company && this.with) { this.with = null; this.wait = Math.min(this.wait, 3); }
    if (this.with) return;
    if ((this.wait -= dt) > 0) return;
    this.next();
  }
  near(o) { return Math.hypot(o.x - this.x, o.z - this.z); }

  // Free ground at a distance from (x, z), nearest the cat first.
  around(x, z, from, to) {
    const g = this.game, out = [], cx = Math.floor(x), cz = Math.floor(z), r = Math.ceil(to);
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      const d = Math.hypot(cx + dx + 0.5 - x, cz + dz + 0.5 - z);
      if (d >= from && d <= to && g.walkable(cx + dx, cz + dz)) out.push({ x: cx + dx, z: cz + dz });
    }
    return out.sort((a, b) => this.near(a) - this.near(b));
  }
  settle(far) {
    const s = this.game.state, home = homeOf(s) ?? { x: s.player.x, z: s.player.z };
    this.x ??= home.x; this.z ??= home.z;
    const spots = this.around(home.x, home.z, 1.2, far ? 5 : 3.5);
    // Not on top of the forester, and somewhere one can walk away from.
    const at = spots.find((q) => Math.hypot(q.x + 0.5 - s.player.x, q.z + 0.5 - s.player.z) > 1.2 && this.game.path(q.x + 0.5, q.z + 0.5, spots.filter((o) => o !== q).map((o) => [o.x, o.z])));
    if (!at) return false;
    Object.assign(this, { here: true, x: at.x + 0.5, z: at.z + 0.5, h: 0, pose: 'sit', mood: 'sit', wait: 8, path: [] });
    return true;
  }

  // Warm and soft places near home. `up`: something to jump up on.
  places() {
    const s = this.game.state, home = homeOf(s) ?? this, out = [];
    const close = (x, z) => Math.hypot(x - home.x, z - home.z) < HOME_RANGE;
    for (const b of s.buildings) if (close(b.x, b.z)) {
      if (b.type === 'campfire') out.push({ x: b.x + 0.5, z: b.z + 0.5, warm: true });
      if (b.type === 'cat_basket') for (let i = 0; i < 3; i++) out.push({ x: b.x + 0.5, z: b.z + 0.5, up: 0.07, own: true }); // where it goes first
      if (b.type === 'bench') out.push({ x: b.x + 0.5, z: b.z + 0.5, up: 0.3 });
    }
    for (const m of s.modules) if (!m.lv && close(m.x, m.z)) {
      if (m.m === 'f_stove') out.push({ x: m.x + 0.5, z: m.z + 0.5, warm: true });
      if (m.m === 'f_bed' ) out.push({ x: m.x + 0.5, z: m.z + 0.5, up: 0.36 });
      if (m.m === 'f_rug') out.push({ x: m.x + 0.5, z: m.z + 0.5, on: true });
    }
    return out;
  }
  next() {
    const g = this.game, s = g.state, p = s.player, home = homeOf(s) ?? this, r = g.rnd();
    const mine = Math.hypot(p.x - home.x, p.z - home.z) < HOME_RANGE;
    if (r < 0.4 && mine && !p.lv && this.near(p) > 2.5) { if (this.goTo(this.around(p.x, p.z, 1, 2.4), 'sit', STEP, 6 + g.rnd() * 8)) return; }
    if (r < 0.75) {
      const all = this.places(), at = all.length && all[Math.floor(g.rnd() * all.length)];
      if (at && this.goTo(at.on ? [{ x: Math.floor(at.x), z: Math.floor(at.z) }] : this.around(at.x, at.z, 0.9, 1.6), 'sleep', STEP, 30 + g.rnd() * 40, at)) return;
    }
    const spots = this.around(home.x, home.z, 1.5, 7);
    if (spots.length && this.goTo([spots[Math.floor(g.rnd() * spots.length)]], g.rnd() < 0.25 ? 'sleep' : 'sit', STEP, 8 + g.rnd() * 14)) return;
    this.wait = 10;
  }
  goTo(spots, mood, pace, wait = 10, up = null) {
    if (!spots.length) return false;
    const path = this.game.path(this.x, this.z, spots.map((q) => [q.x, q.z]));
    if (!path) return false;
    Object.assign(this, { path: path.slice(1).map(([x, z]) => [x + 0.5, z + 0.5]), mood, pace, wait, up: up?.up ? up : null, h: 0, pose: 'walk', said: 0 });
    this.own = !!up?.own;
    if (up?.warm) this.face = up; else this.face = null;
    if (!this.path.length) this.arrive();
    return true;
  }
  walk(dt) {
    const g = this.game, [tx, tz] = this.path[0], dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz), step = this.pace * dt;
    this.moving = true; this.pose = 'walk';
    if (d > 0.001) this.heading = Math.atan2(dx, dz);
    const nx = d <= step ? tx : this.x + dx / d * step, nz = d <= step ? tz : this.z + dz / d * step;
    const a = [Math.floor(this.x), Math.floor(this.z)], b = [Math.floor(nx), Math.floor(nz)];
    // Something new in the way: never mind, it was going nowhere in particular.
    if ((a[0] !== b[0] || a[1] !== b[1]) && (!g.walkable(...b) || (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1 && g.modules.blocked(...a, ...b)))) { this.path = []; this.up = null; this.arrive(); return; }
    this.x = nx; this.z = nz;
    if (d <= step) this.path.shift();
    if (!this.path.length) this.arrive();
  }
  arrive() {
    this.moving = false;
    this.pose = this.mood === 'sleep' ? 'curl' : 'sit';
    if (this.up) { this.x = this.up.x; this.z = this.up.z; this.h = this.up.up; }
    const to = this.face ?? (this.with && this.company);
    if (to) this.heading = Math.atan2(to.x - this.x, to.z - this.z) + (this.mood === 'beside' ? 2.4 : 0);
  }

  // A hand on its back. Waking it is allowed.
  stroke() {
    if (!this.here) return null;
    const s = this.game.state;
    // From up on the bench it stays where it is.
    this.path = []; this.moving = false; if (this.pose === 'walk') { this.pose = 'sit'; this.mood = 'sit'; }
    this.pet = PET_TIME; this.wait = Math.max(this.wait, 12);
    discover(this.game, 'cat', { kind: 'cat', title: 'The cat' });
    this.game.emit('catPet', { name: s.cat.name });
    return this.line();
  }
  line() { const l = CAT_LINES[this.mood === 'sleep' && this.own && this.up ? 'basket' : this.mood in CAT_LINES ? this.mood : 'walk']; return l[(this.game.state.time.day + this.said++) % l.length]; }
  call(name) { const n = readCat({ ...this.game.state.cat, name })?.name; if (n) { this.game.state.cat.name = n; checkUnlocks(this.game); } return !!n; }
}
