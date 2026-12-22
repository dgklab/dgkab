// The people who have moved in (data/settlers.js): the letters, their homes,
// what grows up around them, and how they spend the day. Pure; no DOM.
//
// state.folk = {
//   next   – whom you have asked to come, until their house stands
//   offer  – who has written (ids), or []
//   wait   – seconds of play until the next letters
//   who    – id -> { day, b (building id), n (things so far), g (seconds towards
//            the next), spots (key -> [x, z]), of (what Sölve has carved) }
// }
// There is no limit of time to anything here, and nobody is ever disappointed.
import { SETTLERS, SETTLER_IDS, ROOM, GROW_EVERY, NEXT_LETTERS, LAST, CARVABLE, touchesOf } from '../data/settlers.js';
import { BUILDING_BY_ID } from '../data/buildings.js';
import { TILE } from '../core/worldgen.js';
import { mulberry32, hashString } from '../core/rng.js';
import { tilesOf } from './construction.js';
import { addItem } from './progress.js';
import { plantFor } from './forest.js';

const obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
const num = (v, d = 0) => (Number.isFinite(v) && v >= 0 ? v : d);
export function readFolk(o) {
  const f = obj(o), who = {};
  for (const id of SETTLER_IDS) {
    const r = f.who?.[id];
    if (!r || typeof r !== 'object' || Object.keys(who).length >= ROOM) continue;
    who[id] = { day: num(r.day), b: num(r.b), n: Math.min(99, num(r.n) | 0), g: num(r.g), spots: Object.fromEntries(Object.entries(obj(r.spots)).filter(([, p]) => Array.isArray(p) && p.length === 2 && p.every(Number.isInteger))) };
    if (Array.isArray(r.of)) who[id].of = r.of.filter((a) => CARVABLE.includes(a)).slice(0, 12);
  }
  return { next: SETTLER_IDS.includes(f.next) && !who[f.next] ? f.next : null, offer: Array.isArray(f.offer) ? f.offer.filter((k) => SETTLER_IDS.includes(k) && !who[k]).slice(0, 3) : [], wait: num(f.wait), who };
}
export const livesHere = (s, id) => !!s.folk?.who?.[id];
export const neighbours = (s) => Object.keys(s.folk?.who ?? {});
export const settlerOf = (type) => BUILDING_BY_ID[type]?.settler ?? null;

// Letters come once you have a home of your own to be neighbours with.
export function updateLetters(game, dt) {
  const s = game.state, f = s.folk;
  if (f.next || f.offer.length || neighbours(s).length >= ROOM || (!s.goalsDone.g_cabin && !s.buildings.some((b) => b.type === 'cabin'))) return false;
  if ((f.wait = Math.max(0, f.wait - dt)) > 0) return false;
  const r = mulberry32(hashString(`${s.seed}:letters:${neighbours(s).length}`));
  const left = SETTLER_IDS.filter((id) => !f.who[id]).map((id) => [r(), id]).sort((a, b) => a[0] - b[0]).map((e) => e[1]);
  f.offer = left.slice(0, 3);
  game.emit('letters', { from: f.offer });
  return true;
}
// Ask somebody to come. You may change your mind until their house is up.
export function invite(game, id) {
  const f = game.state.folk;
  if (id === null) { f.next = null; game.emit('invited', { id: null }); return true; }
  if (!f.offer.includes(id)) return false;
  f.next = id; game.emit('invited', { id });
  return true;
}
// Their house stands: they have arrived.
export function moveIn(game, b) {
  const s = game.state, f = s.folk, id = settlerOf(b.type);
  if (!id || f.next !== id) return;
  f.who[id] = { day: s.time.day, b: b.id, n: 1, g: 0, spots: {} };
  f.next = null; f.offer = []; f.wait = NEXT_LETTERS;
  s.journal[`folk:${id}`] ??= s.time.day;
  s.asked = s.asked.filter((k) => k !== id);
  game.folk?.sync();
  game.emit('movedIn', { id, building: b });
}

export const homeOf = (s, id) => s.buildings.find((b) => b.id === s.folk?.who?.[id]?.b) ?? null;
const mid = (b) => { const t = tilesOf(BUILDING_BY_ID[b.type], b.x, b.z, b.rot); return [t.reduce((n, q) => n + q[0], 0) / t.length + 0.5, t.reduce((n, q) => n + q[1], 0) / t.length + 0.5]; };
// Tiles to stand on beside a building, those in front first.
export function besides(game, b) {
  const tiles = tilesOf(BUILDING_BY_ID[b.type], b.x, b.z, b.rot), own = new Set(tiles.map((t) => t.join())), out = [], [mx, mz] = mid(b);
  for (const [x, z] of tiles) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${x + dx},${z + dz}`; if (!own.has(k) && game.walkable(x + dx, z + dz)) { own.add(k); out.push([x + dx, z + dz]); } }
  const a = -b.rot * Math.PI / 2, fx = Math.sin(a), fz = Math.cos(a), front = ([x, z]) => (x + 0.5 - mx) * fx + (z + 0.5 - mz) * fz - Math.abs((x + 0.5 - mx) * fz - (z + 0.5 - mz) * fx) * 0.3;
  return out.sort((p, q) => front(q) - front(p));
}

// What kind of place you gave them: 'water', 'woods', 'folk' or 'open'.
export function placeKind(game, id) {
  const s = game.state, b = homeOf(s, id);
  if (!b) return 'open';
  const [x, z] = mid(b);
  for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) if (Math.hypot(dx, dz) <= 4.2 && game.tileAt(Math.floor(x + dx), Math.floor(z + dz)) === TILE.WATER) return 'water';
  if (neighbours(s).some((k) => k !== id && homeOf(s, k) && Math.hypot(mid(homeOf(s, k))[0] - x, mid(homeOf(s, k))[1] - z) < 9)) return 'folk';
  if (s.trees.filter((t) => !t.stump && t.stage >= 2 && Math.hypot(t.x + 0.5 - x, t.z + 0.5 - z) < 5.5).length >= 7) return 'woods';
  return 'open';
}

export const seenAnimals = (s) => CARVABLE.filter((a) => `wildlife:${a}` in s.journal);

export class Folk {
  constructor(game) {
    this.game = game; this.list = []; this.touches = []; this.timer = 0;
    this.on = !game.guest && (game.state.place ?? 'vale') === 'vale';
    game.folk = this;
    for (const e of ['built', 'moved', 'demolished', 'rebuilt', 'planted', 'treeAdded', 'moduleAdded', 'houseBuilt']) game.on(e, () => { this.stale = true; });
    this.sync();
  }
  // Everybody who lives here is somewhere; new ones are by their door.
  sync() {
    if (!this.on) return;
    const s = this.game.state;
    for (const id of neighbours(s)) {
      const b = homeOf(s, id);
      if (!b || this.list.some((v) => v.patron === id)) continue;
      const at = besides(this.game, b)[0] ?? [b.x, b.z];
      this.list.push({ patron: id, resident: true, home: true, note: null, x: at[0] + 0.5, z: at[1] + 0.5, from: at, heading: 0, state: 'home', path: [], t: 2 + this.list.length * 3, fade: 0, turn: 0, wave: 0, talk: 0, greeted: false, moving: false, stuck: 0, work: null, carry: null });
    }
    this.layout();
  }
  people() { return this.list.filter((v) => v.state !== 'in'); }
  rec(id) { return this.game.state.folk.who[id]; }

  // --- What stands around their homes. Places are kept as long as they are
  // free; whatever is in the way of something you build finds another spot.
  layout() {
    const g = this.game, s = g.state, W = g.terrain.W, solid = new Set(), all = [];
    this.stale = false; g.folkTiles = null; // so that walkable() tells of the ground itself
    const taken = new Set();
    for (const id of neighbours(s)) {
      const rec = this.rec(id), b = homeOf(s, id);
      if (!b) continue;
      const seen = seenAnimals(s), list = touchesOf(id, rec, seen), door = besides(g, b)[0] ?? [b.x, b.z], had = rec.spots; rec.spots = {};
      // What has been carved stays what it is.
      if (id === 'solve') rec.of = list.filter((t) => t.model === 't_carved').map((t) => t.opts.of);
      for (const t of list) {
        const was = had[t.key];
        const at = was && this.fits(t, was, door, taken) ? was : this.find(id, t, b, door, taken);
        if (!at) continue;
        rec.spots[t.key] = at; all.push({ ...t, id, x: at[0], z: at[1] });
        if (t.kind === 'solid') for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) taken.add((at[1] + dz) * W + at[0] + dx);
        else taken.add(at[1] * W + at[0]);
        if (t.kind === 'solid') solid.add(at[1] * W + at[0]);
      }
    }
    this.touches = all; g.folkTiles = solid; g.groundSeen = null;
    g.emit('touches', { touches: all });
  }
  // Something you have to walk round has open ground on all sides, so it can
  // never close a way.
  fits(t, [x, z], door, taken) {
    const g = this.game, W = g.terrain.W, i = z * W + x;
    if (x < 1 || z < 1 || x >= W - 1 || z >= g.terrain.H - 1 || taken.has(i)) return false;
    if (t.kind === 'water') { for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (g.tileAt(x + dx, z + dz) !== TILE.WATER || g.buildingAt(x + dx, z + dz)) return false; return true; }
    if (!g.walkable(x, z) || g.isOccupied(x, z) || g.tileAt(x, z) === TILE.SAND) return false;
    if (t.kind === 'flat') return true;
    if (Math.hypot(x - door[0], z - door[1]) < 1.5) return false;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (!g.walkable(x + dx, z + dz) || g.modules.touches(x + dx, z + dz)) return false;
    const h = [g.heightAt(x, z), g.heightAt(x + 1, z), g.heightAt(x, z + 1), g.heightAt(x + 1, z + 1)];
    return Math.max(...h) - Math.min(...h) < 0.45;
  }
  find(id, t, b, door, taken) {
    const g = this.game, s = g.state, p = s.player, r = mulberry32(hashString(`${s.seed}:${id}:${t.key}`)), [hx, hz] = mid(b);
    // Carved animals like to be found; every other one stands near your own yard.
    const own = t.opts?.far && s.buildings.find((q) => q.type === 'cabin' || q.type === 'workbench'), [cx, cz] = own ? mid(own) : [hx, hz];
    const reach = t.kind === 'water' ? 16 : own ? 8 : t.kind === 'flat' ? 6 : 7, spots = [];
    for (let dz = -reach; dz <= reach; dz++) for (let dx = -reach; dx <= reach; dx++) {
      const x = Math.floor(cx + dx), z = Math.floor(cz + dz), d = Math.hypot(dx, dz);
      if (d > reach || d < 1.8 || Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z) < 1.6 || this.list.some((v) => Math.hypot(x + 0.5 - v.x, z + 0.5 - v.z) < 1.2)) continue;
      spots.push([d + r() * (t.kind === 'water' ? 1.5 : 3), x, z]);
    }
    spots.sort((q, w) => q[0] - w[0]);
    const at = spots.find((q) => this.fits(t, [q[1], q[2]], door, taken));
    return at ? [at[1], at[2]] : null;
  }

  // One more thing by the house. Returns what it was, or null.
  grow(id, quiet = false) {
    const s = this.game.state, rec = this.rec(id);
    if (rec.n >= LAST[id]) return null;
    rec.n++;
    this.layout();
    if (id === 'raskin' && rec.n >= 2) this.plantOne(id);
    const t = this.touches.find((q) => q.id === id && q.from === rec.n);
    if (!quiet) this.game.emit('grew', { id, touch: t ?? null });
    return t?.says ?? (id === 'raskin' ? 'one more tree' : null);
  }
  // A tree by Raskin’s hand, of a kind that grows in the valley already.
  plantOne(id) {
    const g = this.game, s = g.state, b = homeOf(s, id); if (!b) return null;
    const [hx, hz] = mid(b), kinds = [...new Set(s.trees.filter((t) => !t.stump && t.stage >= 3 && g.regionAt(t.x, t.z) === g.regionAt(hx, hz)).map((t) => t.sp))];
    const spots = [];
    for (let dz = -7; dz <= 7; dz++) for (let dx = -7; dx <= 7; dx++) {
      const x = Math.floor(hx + dx), z = Math.floor(hz + dz), d = Math.hypot(dx, dz);
      if (d < 3.2 || d > 7.2) continue;
      // Room for a big one, and not in anybody's way.
      let room = true;
      for (let q = -1; q <= 1 && room; q++) for (let w = -1; w <= 1 && room; w++) if (!g.walkable(x + w, z + q) || g.isOccupied(x + w, z + q)) room = false;
      if (room) spots.push([g.rnd(), x, z]);
    }
    if (!spots.length || !kinds.length) return null;
    const [, x, z] = spots.sort((a, c) => a[0] - c[0])[0];
    return plantFor(g, kinds[s.folk.who[id].n % kinds.length], x, z);
  }
  // Time passes for them too while you are away: at most two new things, so
  // there is something to come back to and nothing you have missed.
  away(seconds) {
    if (!this.on) return [];
    const out = [];
    for (const id of neighbours(this.game.state)) {
      const rec = this.rec(id), steps = Math.min(2, Math.floor((rec.g + seconds) / GROW_EVERY));
      let last = null;
      for (let i = 0; i < steps; i++) last = this.grow(id, true) ?? last;
      if (last) { rec.g = 0; out.push({ id, says: last }); } else rec.g += Math.min(seconds, GROW_EVERY * 0.9 - Math.min(rec.g, GROW_EVERY * 0.9));
    }
    return out;
  }

  // What they have to say at home.
  line(v) {
    const g = this.game, s = g.state, d = SETTLERS[v.patron], rec = this.rec(v.patron), n = v.turn++;
    if (n === 1) return d.near[placeKind(g, v.patron)];
    const lines = d.lines[rec.n < 4 ? 0 : rec.n < 8 ? 1 : 2];
    return lines[(n > 1 ? n - 1 : 0) + s.time.day & 1];
  }

  // A small thing by your door in the morning, from those who give such things.
  morning() {
    if (!this.on) return;
    const g = this.game, s = g.state;
    if (livesHere(s, 'tobben') && s.time.day % 2 === 0) { addItem(g, 'kindling', 2, 'gift'); g.emit('doorstep', { id: 'tobben', says: 'left some kindling by your door' }); }
    if (livesHere(s, 'halvard') && s.time.day % 3 === 0) { const sp = ['oak', 'pine', 'birch'].find((k) => s.seen[`${k}_log`]) ?? 'pine'; addItem(g, `${sp}_log`, 2, 'gift'); g.emit('doorstep', { id: 'halvard', says: 'found two good logs on the shore, and left them with you' }); }
  }

  update(dt) {
    if (!this.on) return;
    const s = this.game.state;
    updateLetters(this.game, dt);
    if (this.stale) this.layout();
    for (const id of neighbours(s)) { const rec = this.rec(id); if (rec.n < LAST[id] && (rec.g += dt) >= GROW_EVERY) { rec.g = 0; this.grow(id); } }
    for (const v of this.list) this.tend(v, dt);
  }

  // --- The day: at work by the house, errands to where the work is, a word
  // with a neighbour, the campfire at dusk, and home to bed.
  tend(v, dt) {
    const g = this.game, s = g.state, p = s.player, t = s.time.t, night = t > 0.875 || t < 0.2, near = Math.hypot(p.x - v.x, p.z - v.z), calls = g.visitors;
    v.moving = false; v.wave = Math.max(0, v.wave - dt);
    if (v.state === 'in') { v.fade = Math.max(0, v.fade - dt * 2); if (!night) { v.state = 'home'; v.t = 1 + g.rnd() * 6; v.greeted = false; } return; }
    v.fade = Math.min(1, v.fade + dt / 1.2);
    if (v.talk > 0) { v.talk = near > 6 ? 0 : v.talk - dt; if (v.state !== 'sit') { v.heading = Math.atan2(p.x - v.x, p.z - v.z); v.work = null; } return; }
    if (!v.greeted && near < 2.6 && v.state !== 'sit') { v.greeted = true; v.pause = 1.4; v.wave = 1.6; }
    if (near > 14) v.greeted = false;
    if (v.pause > 0) { v.pause -= dt; v.heading = Math.atan2(p.x - v.x, p.z - v.z); v.work = null; return; }
    if (v.path.length) {
      if (calls?.walk(v, dt)) this.arrive(v); else if (!v.path.length) { v.state = 'home'; v.t = 2; v.goal = null; }
      return;
    }
    if (v.state === 'sit') { if (night || t < 0.7 || !s.buildings.includes(v.fire)) { v.state = 'home'; v.t = 0; v.fire = null; } else { v.heading = Math.atan2(v.fire.x + 0.5 - v.x, v.fire.z + 0.5 - v.z); return; } }
    if (v.state === 'work') v.work = v.pose;
    if ((v.t -= dt) > 0) return;
    v.work = null; this.next(v, night, t);
  }
  go(v, goals, then) {
    const path = goals.length ? this.game.path(v.x, v.z, goals) : null;
    if (!path) return false;
    v.path = path.slice(1).map(([x, z]) => [x + 0.5, z + 0.5]); v.goal = then; v.state = 'home'; v.stuck = 0;
    if (!v.path.length) this.arrive(v);
    return true;
  }
  next(v, night, t) {
    const g = this.game, s = g.state, home = homeOf(s, v.patron), d = SETTLERS[v.patron]; v.t = 4;
    if (!home) return;
    if (night) { if (!this.go(v, besides(g, home).slice(0, 2), { kind: 'bed' })) { v.state = 'in'; } return; }
    if (t > 0.74) {
      const fire = s.buildings.filter((b) => b.type === 'campfire' && Math.hypot(b.x - home.x, b.z - home.z) < 34).sort((a, b) => Math.hypot(a.x - v.x, a.z - v.z) - Math.hypot(b.x - v.x, b.z - v.z))[0];
      const seats = fire ? g.visitors?.seats(fire, v) ?? [] : [];
      if (seats.length && this.go(v, seats.slice(0, 3), { kind: 'fire', fire })) return;
    }
    const r = g.rnd();
    if (r < 0.4) {
      // By one of their own things.
      const mine = this.touches.filter((q) => q.id === v.patron && q.kind === 'solid');
      const q = mine.length ? mine[Math.floor(g.rnd() * mine.length)] : null;
      if (q && this.go(v, [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => [q.x + x, q.z + z]).filter((a) => g.walkable(...a)), { kind: 'work', at: [q.x + 0.5, q.z + 0.5], pose: d.pose })) return;
    }
    const far = (b) => Math.hypot(b.x - home.x, b.z - home.z), pick = (l) => (l.length ? l[Math.floor(g.rnd() * l.length)] : null);
    if (r < 0.75) {
      const b = pick(s.buildings.filter((q) => d.works.includes(q.type) && far(q) < 30));
      if (b && this.go(v, besides(g, b), { kind: 'work', at: mid(b), pose: d.pose, bring: b.type === 'log_rack' || b.type === 'woodpile' || b.type === 'sawmill' })) return;
    }
    // A word with somebody, or a look at your house.
    const other = pick([...neighbours(s).filter((k) => k !== v.patron).map((k) => homeOf(s, k)), ...s.buildings.filter((b) => b.type === 'cabin' || b.type === 'notice_board')].filter((b) => b && far(b) < 34));
    if (other && this.go(v, besides(g, other).slice(0, 3), { kind: 'look', at: mid(other) })) return;
    this.go(v, besides(g, home), { kind: 'look', at: mid(home) });
  }
  arrive(v) {
    const goal = v.goal ?? {}; v.goal = null;
    if (goal.at) v.heading = Math.atan2(goal.at[0] - v.x, goal.at[1] - v.z);
    v.carry = null;
    if (goal.kind === 'bed') { v.state = 'in'; return; }
    if (goal.kind === 'fire') { v.state = 'sit'; v.fire = goal.fire; v.told = false; return; }
    if (goal.kind === 'work') {
      v.state = 'work'; v.pose = goal.pose; v.t = 9 + this.game.rnd() * 12;
      if (goal.bring) { // and home again with something on the shoulder
        const g = this.game, home = homeOf(g.state, v.patron), was = v.t;
        if (home && this.go(v, besides(g, home).slice(0, 3), { kind: 'work', at: mid(home), pose: goal.pose })) { v.carry = '#7c5238'; v.pause = 0; v.t = was; }
      }
      return;
    }
    v.state = 'home'; v.t = 5 + this.game.rnd() * 7;
  }
}
