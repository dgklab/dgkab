// Fishing: sit by any water with a rod, and wait. Pure, no DOM.
//
// Nothing can go wrong. A lift in time gives the longer fish; without it the
// fish simply finds its own way up a little later, and is a bit shorter. All
// of them are let go. After each one the line goes out again by itself, until
// the forester gets up.
//
// `state.fishing` = { n, kinds: { id: [caught, longest] }, letters, since }.
import { FISH, LETTERS } from '../data/fish.js';
import { TILE } from '../core/worldgen.js';
import { discover, addItem } from './progress.js';

export const CAST = 1, WAIT = [5, 13], BITE = 3.2, SHOW = 4.5; // seconds, a letter stays longer
export const LETTER_EVERY = 5;  // at least this many fish between two letters

export const newFishing = () => ({ n: 0, kinds: {}, letters: 0, since: 0 });
export function readFishing(f) {
  if (!f || typeof f !== 'object') return newFishing();
  const n = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  const kinds = Object.fromEntries(FISH.filter((q) => Array.isArray(f.kinds?.[q.id])).map((q) => [q.id, [n(f.kinds[q.id][0]), Math.min(q.cm[1], n(f.kinds[q.id][1]))]]));
  return { n: n(f.n), kinds, letters: Math.min(LETTERS.length, n(f.letters)), since: n(f.since) };
}
export const canFish = (game) => !game.guest && (game.state.inventory.fishing_rod || 0) > 0;

// Which water a tile belongs to: the sea, the mere (or lake), a pond, or else
// the river. Null on dry land.
export function waterAt(game, x, z) {
  const t = game.terrain;
  if (x < 0 || z < 0 || x >= t.W || z >= t.H) return 'sea';
  if (t.tiles[z * t.W + x] !== TILE.WATER) return null;
  if (t.sea(x + 0.5, z + 0.5)) return 'sea';
  if (t.lake && Math.hypot((x + 0.5 - t.lake.x) / (t.lake.long ?? 1), (z + 0.5 - t.lake.z) * 1.1) < t.lake.r + 0.8) return 'mere';
  if (t.pois.mist_pool && Math.hypot(x - t.pois.mist_pool.x - 2, z - t.pois.mist_pool.z) < 3) return 'pond';
  if ((t.ponds ?? []).some(([px, pz, r]) => Math.hypot(x + 0.5 - px, z + 0.5 - pz) < r + 1.4)) return 'pond';
  return 'river';
}

// Somewhere to sit and fish near the water at (x, z): the nearest reachable
// ground with water in front of it. Returns { path, stand: [x, z], float }.
export function fishingSpot(game, x, z, reach = 9) {
  const t = game.terrain, p = game.state.player, wet = (a, b) => a >= 0 && b >= 0 && a < t.W && b < t.H && t.tiles[Math.floor(b) * t.W + Math.floor(a)] === TILE.WATER;
  const goals = [];
  for (let dz = -reach; dz <= reach; dz++) for (let dx = -reach; dx <= reach; dx++) {
    const sx = x + dx, sz = z + dz, d = Math.hypot(dx, dz);
    if (d > reach || !game.walkable(sx, sz) || game.modules.tiles.has(sz * t.W + sx)) continue;
    const float = floatFrom(sx + 0.5, sz + 0.5, x + 0.5, z + 0.5, wet);
    if (float) goals.push({ at: [sx, sz], float, d });
  }
  goals.sort((a, b) => a.d - b.d);
  for (let i = 0; i < Math.min(goals.length, 40); i += 8) {
    const some = goals.slice(i, i + 8), path = game.path(p.x, p.z, some.map((g) => g.at), p.lv);
    if (!path) continue;
    const [ex, ez] = path.at(-1), g = some.find((q) => q.at[0] === ex && q.at[1] === ez);
    if (g) return { path, stand: g.at, float: g.float };
  }
  return null;
}
// Where the float lands: towards the wanted point if there is water that way,
// else straight out.
function floatFrom(sx, sz, x, z, wet) {
  const l = Math.hypot(x - sx, z - sz) || 1, ways = [[(x - sx) / l, (z - sz) / l], [1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [i, [dx, dz]] of ways.entries()) for (const far of [2.4, 1.9, 1.4, 1.05]) {
    if (i === 0 && far > l + 1.2) continue;
    const fx = sx + dx * far, fz = sz + dz * far;
    if (wet(fx, fz) && wet(fx + dx * 0.3, fz + dz * 0.3)) return [fx, fz];
  }
  return null;
}

export function fishHere(game, water) {
  const place = game.terrain.place, night = game.isNight, season = game.season.id;
  return FISH.filter((f) => f.water.includes(water) && (!f.places || f.places.includes(place)) && (!f.seasons || f.seasons.includes(season)) && (!f.when || (f.when === 'night') === night));
}

export class Fishing {
  constructor(game, float, rnd = Math.random) {
    this.game = game; this.float = float; this.rnd = rnd;
    this.water = waterAt(game, Math.floor(float[0]), Math.floor(float[1])) ?? 'river';
    this.phase = 'cast'; this.t = CAST; this.catch = null;
  }
  // Lift the rod. In time: a longer fish. Before anything has bitten: nothing.
  lift() { if (this.phase !== 'bite') return false; this.land(true); return true; }
  update(dt) {
    this.t -= dt;
    if (this.phase === 'wait') {
      this.nib -= dt;
      if (this.nib <= 0 && this.t > 1.5) { this.nib = 2 + this.rnd() * 5; this.game.emit('nibble', {}); }
    }
    if (this.t > 0) return;
    if (this.phase === 'cast') { this.wait(); this.game.emit('floatDown', { water: this.water }); }
    else if (this.phase === 'wait') { this.phase = 'bite'; this.t = BITE; this.game.emit('bite', {}); }
    else if (this.phase === 'bite') this.land(false);
    else if (this.phase === 'show') { this.game.emit('letGo', { catch: this.catch }); this.catch = null; this.phase = 'cast'; this.t = CAST; }
  }
  wait() { this.phase = 'wait'; this.t = WAIT[0] + this.rnd() * (WAIT[1] - WAIT[0]); this.nib = 2 + this.rnd() * 4; }
  land(clean) {
    const g = this.game, f = (g.state.fishing ??= newFishing());
    this.phase = 'show'; this.t = SHOW;
    if (f.letters < LETTERS.length && f.since >= LETTER_EVERY && this.rnd() < 0.3) {
      f.since = 0; f.letters++; this.t = SHOW * 2.2; // time to read
      this.catch = { letter: f.letters };
      discover(g, `letter:${f.letters}`, { title: 'A letter in a bottle', kind: 'letter', xp: 6 });
      if (f.letters === LETTERS.length) addItem(g, 'willow_seed', 3, 'letter');
    } else {
      // Kinds you have not met yet come a little sooner than their share.
      const pool = fishHere(g, this.water), w = pool.map((k) => k.weight * (f.kinds[k.id] ? 1 : 1.8));
      let at = this.rnd() * w.reduce((a, b) => a + b, 0), i = 0;
      while (i < pool.length - 1 && (at -= w[i]) > 0) i++;
      const k = pool[i], [lo, hi] = k.cm, u = (this.rnd() + this.rnd()) / 2;
      const cm = Math.round(lo + (hi - lo) * (clean ? 0.3 + 0.7 * u : 0.7 * u)), had = f.kinds[k.id];
      f.kinds[k.id] = [(had?.[0] ?? 0) + 1, Math.max(cm, had?.[1] ?? 0)];
      f.n++; f.since++;
      this.catch = { fish: k, cm, first: !had, longest: !!had && cm > had[1], clean };
      if (!had) discover(g, `fish:${k.id}`, { title: k.name, kind: 'fish', xp: 8 });
    }
    g.emit('caught', { catch: this.catch });
  }
}
