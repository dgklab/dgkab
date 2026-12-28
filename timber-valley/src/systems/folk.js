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
import { helpLine, nailed, nailing } from './helping.js';
import { SETTLERS, SETTLER_IDS, ROOM, GROW_EVERY, NEXT_LETTERS, LAST, CARVABLE, touchesOf } from '../data/settlers.js';
import { BUILDING_BY_ID, footprint } from '../data/buildings.js';
import { TILE } from '../core/worldgen.js';
import { mulberry32, hashString } from '../core/rng.js';
import { tilesOf } from './construction.js';
import { addItem } from './progress.js';
import { plantFor } from './forest.js';
import { readMoments, updateMoments, marksOf, looks, echo, feastTouches, feastNow, feastLine, updateFeast } from './moments.js';
import { PATRONS } from '../data/commissions.js';
import { SITE_R } from '../data/restoration.js';
import { readWorks, updateWorks, workTouches, partNow } from './works.js';
import { readNote, noteTouches } from './note.js';
import { readDoor, updateDoor, doorTouches, onStep } from './door.js';
import { may, room, WANTS } from './rhythm.js';
import { readSkies, updateSkies, skyToday, skyYesterday, skyDay, skyWord, skyNow } from './skies.js';
import { readArcs, updateArcs, arcTouches } from './arcs.js';
import { readTrace, leaveTrace, traceTouches } from './traces.js';
import { readPlay, updatePlay, playTouches, playWord } from './play.js';
import { updatePaint } from './paint.js';
import { pairTouches, updatePair } from './pair.js';
import { turnedTouches, updateTurned } from './lathe.js';
import { readWhat, whatTouches, updateWhat, whatWord, theWheel } from './purposes.js';
import { helpWithMarks } from './marking.js';
import { campTouches } from './across.js';
import { stackKey, stackTouches } from './stack.js';
import { oldKey, oldTouches, fireAt, stillBurns } from './oldyard.js';
import { awaited, setTable, supperKey, supperTouches, tableOf, guestOf } from './supper.js';
import { horseTouches } from './horse.js';
import { finish, nextTask } from './hands.js';
import { COOKS } from '../data/hands.js';
import { SUPPER } from '../data/supper.js';
import { SAYS } from '../data/across.js';
import { readClear, treeToday, thin, updateClearing, clearTouches, clearWord } from './clearing.js';
import { readUses, rememberOld, useTouches, updateUses, lookAtUse } from './uses.js';
import { readTales, updateTales, posts } from './tales.js';
import { readDays, begin, follow, todayTouches, touchToday } from './days.js';
import { WORN_SEEN } from './trodden.js';
import { hasBrook } from './brook.js';
import { yardTouches, workplace, wordAt } from './yards.js';
import { curious, hears, runOf } from './hums.js';

const obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
const num = (v, d = 0) => (Number.isFinite(v) && v >= 0 ? v : d);
export function readFolk(o) {
  const f = obj(o), who = {}; // in the order they came
  for (const id of Object.keys(obj(f.who)).filter((k) => SETTLER_IDS.includes(k))) {
    const r = f.who[id];
    if (!r || typeof r !== 'object' || Object.keys(who).length >= ROOM) continue;
    who[id] = { day: num(r.day), b: num(r.b), n: Math.min(99, num(r.n) | 0), g: num(r.g), spots: Object.fromEntries(Object.entries(obj(r.spots)).filter(([, p]) => Array.isArray(p) && p.length === 2 && p.every(Number.isInteger))) };
    if (Array.isArray(r.of)) who[id].of = r.of.filter((a) => CARVABLE.includes(a)).slice(0, 12);
  }
  return { next: SETTLER_IDS.includes(f.next) && !who[f.next] ? f.next : null, offer: Array.isArray(f.offer) ? f.offer.filter((k) => SETTLER_IDS.includes(k) && !who[k]).slice(0, 3) : [], wait: num(f.wait), who, ...(Number.isInteger(f.helped) ? { helped: f.helped } : {}), ...readMoments(f, who), ...readSkies(f), ...readDoor(f), ...readNote(f), ...readDays(f), ...readTales(f, who), ...readWorks(f), ...readUses(f), ...readClear(f), ...readPlay(f), ...readTrace(f), ...readWhat(f), ...readArcs(f, who) };
}
export const livesHere = (s, id) => !!s.folk?.who?.[id];
export const neighbours = (s) => Object.keys(s.folk?.who ?? {});
export const settlerOf = (type) => BUILDING_BY_ID[type]?.settler ?? null;

// Letters come once you have a home of your own to be neighbours with.
export function updateLetters(game, dt) {
  const s = game.state, f = s.folk;
  if (f.next || f.offer.length || neighbours(s).length >= ROOM || (!s.goalsDone.g_cabin && !s.buildings.some((b) => b.type === 'cabin'))) return false;
  if ((f.wait = Math.max(0, f.wait - dt)) > 0 || awaited(s)) return false; // first those who are here sit down together
  const r = mulberry32(hashString(`${s.seed}:letters:${neighbours(s).length}`));
  const left = SETTLER_IDS.filter((id) => !f.who[id] && !(id === 'tobben' && s.supper && !s.supper.day)).map((id) => [r(), id]).sort((a, b) => a[0] - b[0]).map((e) => e[1]);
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

// Seconds between two things that wait in the morning, and how many there can
// be in a day. The others keep until tomorrow.
export const BETWEEN = 95, A_DAY = 3;
export const homeOf = (s, id) => s.buildings.find((b) => b.id === s.folk?.who?.[id]?.b) ?? null;
const RING = 1.75; // how far from the fire one dances
const besidesOf = (g, { x, z }) => [[2, 0], [-2, 0], [0, 2], [0, -2], [2, 1], [-2, 1], [1, 2], [1, -2]].map(([a, b]) => [x + a, z + b]).filter((p) => g.walkable(...p));
export const besidesAt = (g, { x, z }) => [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => [x + a, z + b]).filter((p) => g.walkable(...p));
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
    this.game = game; this.list = []; this.touches = []; this.timer = 0; this.party = null;
    this.on = !game.guest && (game.state.place ?? 'vale') === 'vale';
    game.folk = this;
    for (const e of ['built', 'moved', 'demolished', 'rebuilt', 'planted', 'treeAdded', 'moduleAdded', 'houseBuilt']) game.on(e, () => { this.stale = true; });
    for (const e of WANTS) game.on(e, () => { this.toldAt = game.state.playTime; });
    if (this.on) rememberOld(game.state);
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
    const settle = (t, id, at) => {
      all.push({ ...t, id, x: at[0], z: at[1] });
      if (t.big) { for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { taken.add((at[1] + dz) * W + at[0] + dx); if (t.kind === 'solid' && Math.abs(dx) < 2 && Math.abs(dz) < 2) solid.add((at[1] + dz) * W + at[0] + dx); } return; }
      if (t.door) for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) taken.add((at[1] + dz) * W + at[0] + dx);
      if (t.kind === 'solid') for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) taken.add((at[1] + dz) * W + at[0] + dx);
      else taken.add(at[1] * W + at[0]);
      if (t.kind === 'solid') solid.add(at[1] * W + at[0]);
    };
    for (const id of neighbours(s)) {
      const rec = this.rec(id), b = homeOf(s, id);
      if (!b) continue;
      const seen = seenAnimals(s), list = touchesOf(id, rec, seen), door = besides(g, b)[0] ?? [b.x, b.z], had = rec.spots; rec.spots = {};
      // What has been carved stays what it is.
      if (id === 'solve') rec.of = list.filter((t) => t.model === 't_carved').map((t) => t.opts.of);
      if (id === 'halvard') { const { hull, figure, wreath } = looks(s); for (const t of list) if (t.model === 't_boat' || t.model === 't_slip') t.opts = { ...t.opts, hull, figure, wreath }; }
      for (const t of list) {
        const was = had[t.key];
        const at = was && this.fits(t, was, door, taken) ? was : this.find(id, t, b, door, taken);
        if (!at) continue;
        rec.spots[t.key] = at; settle(t, id, at);
      }
    }
    // What you have said, and what is hung up for an evening.
    const had = s.folk.marks, kept = {};
    // What came of your note is to stand by your door, however full the yard is.
    const tight = () => new Set([...solid, ...all.map((q) => q.z * W + q.x)]);
    for (let t of [...campTouches(s), ...oldTouches(g), ...stackTouches(g), ...horseTouches(s), ...supperTouches(g), ...playTouches(s), ...traceTouches(s), ...workTouches(s), ...marksOf(s), ...feastTouches(s), ...posts(s), ...useTouches(s), ...clearTouches(s), ...whatTouches(s), ...turnedTouches(s), ...pairTouches(s), ...arcTouches(s), ...doorTouches(s), ...noteTouches(s), ...todayTouches(s), ...yardTouches(s, g.yards?.lanes).sort((a, b) => !had[a.key] - !had[b.key])]) {
      let was = had[t.key] ?? t.at; const door = [-9, -9]; if (t.yard && was && Math.hypot(was[0] + 0.5 - t.mid[0], was[1] + 0.5 - t.mid[1]) > (t.main ? 11 : t.reach) + 0.5) was = null; // a yard goes where its heart goes
      if (t.far && was && Math.hypot(was[0] + 0.5 - t.mid[0], was[1] + 0.5 - t.mid[1]) > t.far) was = null; // and the timber with it
      let at = t.fixed ?? (was && (t.big ? this.stands(t, was) : this.fits(t, was, door, t.note || t.yard ? tight() : taken)) ? was : this.seek(t, t.note ? tight() : taken));
      // No room by the water: then a little further off. And no water deep enough: then it stays on its blocks.
      if (!at && t.big) { if (t.kind === 'water') t = { ...t, kind: 'solid' }; at = this.seek({ ...t, where: 'open' }, taken); }
      // A yard among many houses: closer to other things, or else a little further off.
      if (!at && t.main) at = this.seek(t, tight()) ?? this.seek({ ...t, reach: 11 }, tight());
      if (!at) continue;
      kept[t.key] = at; settle(t, t.id, at);
    }
    s.folk.marks = kept; this.party = feastNow(s);
    this.touches = all; g.folkTiles = solid; g.groundSeen = null;
    g.emit('touches', { touches: all });
  }
  // Something you have to walk round has open ground on all sides, so it can
  // never close a way.
  // Something large stays where it once was put, as a house does.
  stands(t, [x, z]) {
    const g = this.game, r = t.kind === 'water' ? 2 : 1; if (x < 3 || z < 3 || x >= g.terrain.W - 3 || z >= g.terrain.H - 3) return false;
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (g.isOccupied(x + a, z + b) || (t.kind === 'water' ? g.tileAt(x + a, z + b) !== TILE.WATER : !g.walkable(x + a, z + b))) return false;
    return true;
  }
  fits(t, [x, z], door, taken) {
    const g = this.game, W = g.terrain.W, i = z * W + x;
    if (t.big) {
      if (!this.stands(t, [x, z]) || g.state.sites?.some((q) => !q.done && Math.hypot(q.x - x, q.z - z) < SITE_R + 2.5)) return false; let lo = 9, hi = -9, trees = 0;
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const q = (z + b) * W + x + a; if (taken.has(q)) return false; if (t.kind === 'solid' && (!g.walkable(x + a, z + b) || g.isOccupied(x + a, z + b))) { if (!g.index.trees.has(q) || ++trees > (t.snug ? 5 : 0)) return false; } const h = g.heightAt(x + a, z + b); lo = Math.min(lo, h); hi = Math.max(hi, h); }
      if (t.where === 'shore') { let near = false; for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) near ||= g.tileAt(x + a, z + b) === TILE.WATER; if (!near) return false; }
      return t.kind === 'water' || hi - lo < 0.9;
    }
    if (x < 1 || z < 1 || x >= W - 1 || z >= g.terrain.H - 1 || taken.has(i)) return false;
    // The house on the boat wants open water around it, and nobody alongside.
    if (t.door) for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (taken.has((z + dz) * W + x + dx) || (Math.abs(dx) < 3 && Math.abs(dz) < 3 && Math.abs(dx) + Math.abs(dz) < 4 && g.tileAt(x + dx, z + dz) !== TILE.WATER)) return false;
    if (t.kind === 'water') { for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (g.tileAt(x + dx, z + dz) !== TILE.WATER || g.buildingAt(x + dx, z + dz)) return false; return true; }
    if (t.kind === 'tree') { const q = g.index.trees.get(i); return !!q && !q.stump && q.stage >= 3; }
    if (!g.walkable(x, z) || g.isOccupied(x, z) || (g.tileAt(x, z) === TILE.SAND && t.where !== 'shore')) return false;
    if (t.where === 'shore' && ![[2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [-2, -2], [2, -2], [-2, 2]].some(([a, b]) => g.tileAt(x + a, z + b) === TILE.WATER)) return false;
    if (t.kind === 'flat') return true;
    if (Math.hypot(x - door[0], z - door[1]) < 1.5) return false;
    // Among cogs and houses there is seldom open ground on all sides. A single
    // thing may still stand there if one can walk round it from any side to any other.
    if (t.slim) {
      const ring = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]].map(([a, c]) => g.walkable(x + a, z + c) && !g.modules.touches(x + a, z + c));
      if (!ring.some(Boolean) || ring.filter((q, k) => q && !ring[(k + 7) % 8]).length > 1) return false;
    } else for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (!g.walkable(x + dx, z + dz) || g.modules.touches(x + dx, z + dz)) return false;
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
      spots.push([d + r() * (t.kind === 'water' ? 1.5 : 3) + this.behind(x, z), x, z]);
    }
    spots.sort((q, w) => q[0] - w[0]);
    const at = spots.find((q) => this.fits(t, [q[1], q[2]], door, taken));
    return at ? [at[1], at[2]] : null;
  }

  // Big trees between a spot and the usual way of looking at the valley, from
  // the south-east: things are put where one can see them.
  behind(x, z) {
    const g = this.game, W = g.terrain.W; let n = 0;
    for (let dz = -2; dz <= 5; dz++) for (let dx = -2; dx <= 5; dx++) {
      const t = dx + dz > 0 && x + dx < W ? g.index.trees.get((z + dz) * W + x + dx) : null; if (!t || t.stump || t.stage < 3) continue;
      const wide = t.sp === 'oak' || t.sp === 'willow' ? 2.4 : 1, along = (dx + dz) * 0.707;
      if (Math.abs(dx - dz) * 0.707 < wide && along < 4.6) n += wide > 1 ? 4 : 1.5;
    }
    return Math.min(n, 9);
  }
  // For something wide and low on the water: every tree, small ones too, that
  // stands between it and us, or will.
  hidden(x, z) {
    const g = this.game, W = g.terrain.W; let n = 0;
    for (let dz = -3; dz <= 7; dz++) for (let dx = -3; dx <= 7; dx++) { const t = dx + dz > 0 && x + dx < W ? g.index.trees.get((z + dz) * W + x + dx) : null; if (t && !t.stump && Math.abs(dx - dz) * 0.707 < 2.6 && (dx + dz) * 0.707 < 7) n++; }
    return n;
  }
  // The place for something that belongs to a question or an evening rather
  // than to a house: `where` says near what, `f` how far along the way.
  around(t) {
    const g = this.game, s = g.state, st = g.terrain.start, home = homeOf(s, t.id), other = t.with && homeOf(s, t.with), own = s.buildings.find((b) => b.type === 'cabin') ?? s.buildings.find((b) => b.type === 'workbench');
    const mine = own ? mid(own) : [st.x + 0.5, st.z + 0.5], a = home ? mid(home) : mine, along = (p, q) => [p[0] + (q[0] - p[0]) * t.f, p[1] + (q[1] - p[1]) * t.f];
    if (t.where === 'yard' || t.where === 'near') return { at: t.mid, from: t.from, reach: t.reach };
    if (t.where === 'fire') { const f = this.hearth(); return { at: f, from: t.feast ? 2.9 : 2.6, reach: 10 }; }
    if (t.where === 'wheel') { const w = theWheel(s); return { at: w ? [w.x + 0.5, w.z + 0.5] : mine, from: t.key === 'what:sign' ? 1 : 1.4, reach: 9 }; }
    if (t.where === 'moor') { const land = s.folk.marks['work:ship']; return { at: land ?? mine, from: 0, reach: 30 }; }
    if (t.where === 'ferry') return { at: mine, from: 0, reach: 30 };
    if (t.where === 'use') return home ? { at: a, from: 2.6, reach: 9 } : { at: mine, from: 4, reach: 16 };
    if (t.where === 'open') return { at: mine, from: 4.5, reach: 24 };
    if (t.big) return { at: mine, from: 4.5, reach: 34 };
    if (t.where === 'end') return { at: mine, from: 11, reach: 21 };
    if (t.where === 'far') return { at: mine, from: 6, reach: 15 };
    if (t.where === 'spring' && s.brook) return { at: [s.brook.spring % g.terrain.W + 0.5, Math.floor(s.brook.spring / g.terrain.W) + 0.5], from: 1.2, reach: 10 };
    if (t.where === 'cabin' || t.where === 'spring') return { at: mine, from: 2.4, reach: 11 };
    if (t.where === 'with' && other) return { at: mid(other), from: 2, reach: 8 };
    if (t.where === 'mid' && other) { const b = mid(other), d = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.min(0.5, 8 / Math.max(1, d)); return { at: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], from: 0, reach: 11 }; }
    if (t.where === 'between') {
      const way = home && own ? g.path(...besides(g, home)[0] ?? a, besides(g, own).slice(0, 2)) : null;
      if (!way || way.length < 2) return { at: along(a, mine), from: 0, reach: 9 };
      let left = way.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - way[i][0], p[1] - way[i][1]), 0) * t.f;
      for (let i = 1; i < way.length; i++) { const d = Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]); if (left <= d) { const k = left / d; return { at: [way[i - 1][0] + (way[i][0] - way[i - 1][0]) * k + 0.5, way[i - 1][1] + (way[i][1] - way[i - 1][1]) * k + 0.5], from: 1.2, reach: 6 }; } left -= d; }
      return { at: mine, from: 2, reach: 8 };
    }
    if (t.where === 'path') {
      const W1 = g.terrain.W + 1, worn = Object.entries(s.worn ?? {}).filter(([, n]) => n > WORN_SEEN * 2).map(([k]) => [+k % W1, Math.floor(+k / W1)]).filter(([x, z]) => Math.hypot(x - a[0], z - a[1]) < 16);
      return worn.length > 6 ? { at: worn[Math.floor(worn.length * t.f)], from: 1.2, reach: 6 } : { at: along(a, mine), from: 0, reach: 9 };
    }
    if (t.where === 'shore' || t.where === 'water') return { at: t.feast ? mine : a, from: 0, reach: 26 };
    if (t.where === 'tree') return { at: a, from: 3.5, reach: 15 };
    return { at: a, from: 2, reach: 8 };
  }
  // From your door to somewhere out of the way, a step at a time.
  trail(n, key) {
    const g = this.game, s = g.state, st = g.terrain.start, own = s.buildings.find((b) => b.type === 'cabin') ?? s.buildings.find((b) => b.type === 'workbench'), from = own ? besides(g, own)[0] : [st.x, st.z];
    const taken = new Set(this.touches.filter((t) => t.kind === 'solid').flatMap((t) => [-1, 0, 1].flatMap((dz) => [-1, 0, 1].map((dx) => (t.z + dz) * g.terrain.W + t.x + dx))));
    if (!from) return [];
    for (let k = 0; k < 8; k++) {
      const end = this.seek({ key: `${key}:${k}`, kind: 'solid', where: 'end', loose: 12 }, taken); if (!end) return [];
      const way = g.path(from[0], from[1], [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([x, z]) => [end[0] + x, end[1] + z]).filter((q) => g.walkable(...q)));
      if (!way) continue;
      const long = way.slice(1).reduce((q, p, i) => q + Math.hypot(p[0] - way[i][0], p[1] - way[i][1]), 0), out = [], step = Math.max(1.3, long / (n + 1)); if (long < 9 || long > 34) continue;
      let left = step; for (let i = 1; i < way.length; i++) { const [ax, az] = way[i - 1], [bx, bz] = way[i], d = Math.hypot(bx - ax, bz - az); while (left <= d) { const p = [Math.round(ax + (bx - ax) * left / d), Math.round(az + (bz - az) * left / d)]; if (g.walkable(...p) && !g.isOccupied(...p) && !out.some((q) => q.join() === p.join())) out.push(p); left += step; } left -= d; }
      return [...out.slice(0, 22), end];
    }
    return [];
  }
  // Is there somewhere for something large?
  room() { return !!this.seek({ key: 'room', big: true, kind: 'solid', where: 'open', f: 0.5 }, new Set(this.touches.filter((t) => t.kind === 'solid').map((t) => t.z * this.game.terrain.W + t.x))); }
  look(who) { return lookAtUse(this.game, who); }
  get today() { return this.game.state.folk.today; }
  // Something of today that nobody has touched yet.
  fresh(t) { return !!t.today && !this.today?.done && !this.game.guest; }
  tapToday(t, way = null) { return touchToday(this.game, t, way); }
  seek(t, taken) {
    const g = this.game, s = g.state, p = s.player, { at: [cx, cz], from, reach } = this.around(t), r = mulberry32(hashString(`${s.seed}:${t.key}`)), out = [];
    const loose = t.loose ? t.loose : t.model === 't_star' ? 2 : t.where === 'far' ? 9 : t.where === 'tree' ? 7 : t.kind === 'flat' ? 3 : 1.6;
    for (let dz = -reach; dz <= reach; dz++) for (let dx = -reach; dx <= reach; dx++) {
      const x = Math.floor(cx + dx), z = Math.floor(cz + dz), d = Math.hypot(dx, dz);
      if (d > reach || d < from || (t.kind !== 'tree' && Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z) < 1.6) || this.list.some((v) => Math.hypot(x + 0.5 - v.x, z + 0.5 - v.z) < 1.2)) continue;
      // Ribbons and noses hang where one can see the trunk.
      const bushy = t.kind === 'tree' && !['pine', 'birch', 'silverwood'].includes(g.index.trees.get(z * g.terrain.W + x)?.sp) ? 8 : 0;
      out.push([d + r() * loose + ((t.yard || t.id === 'home') && t.kind === 'solid' && t.model !== 'y_fence' ? this.behind(x, z) + this.hidden(x, z) * 3 + this.walled(x, z) : t.door ? this.hidden(x, z) * 12 : t.model === 't_star' ? this.hidden(x, z) * 6 : t.note ? this.behind(x, z) * 2 + this.hidden(x, z) + d * 0.5 : this.behind(x, z)) + bushy, x, z]);
    }
    out.sort((q, w) => q[0] - w[0]);
    // The audience comes on foot: not over on the other side of the water.
    if (t.stage || t.trace) { const own = s.buildings.find((b) => b.type === 'cabin'), door = own && besides(g, own)[0]; if (door) for (const q of out.slice(0, 90)) { if (!this.fits(t, [q[1], q[2]], [-9, -9], taken)) continue; const way = g.path(...door, [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([x, z]) => [q[1] + x, q[2] + z]).filter((a) => g.walkable(...a))); if (way && way.length < q[0] * 1.5 + 4) return [q[1], q[2]]; } }
    // In a dense wood something large may have a few trees for neighbours.
    const at = out.find((q) => this.fits(t, [q[1], q[2]], [-9, -9], taken)) ?? (t.big ? out.find((q) => this.fits({ ...t, snug: true }, [q[1], q[2]], [-9, -9], taken)) : null);
    return at ? [at[1], at[2]] : null;
  }
  // Where people gather: the campfire nearest to your cabin, or a place near it.
  hearth() {
    const g = this.game, s = g.state, st = g.terrain.start, own = s.buildings.find((b) => b.type === 'cabin'), c = own ? mid(own) : [st.x + 0.5, st.z + 0.5];
    const f = s.buildings.filter((b) => b.type === 'campfire').sort((a, b) => Math.hypot(a.x - c[0], a.z - c[1]) - Math.hypot(b.x - c[0], b.z - c[1]))[0];
    if (f) return [f.x + 0.5, f.z + 0.5];
    const old = fireAt(s); if (old) return [old.x + 0.5, old.z + 0.5];
    const b = this.touches.find((t) => t.model === 't_bonfire'); return b ? [b.x + 0.5, b.z + 0.5] : c;
  }
  // Young trees set out the way you wanted them. Returns where to look.
  // Behind a house, from where one usually looks.
  walled(x, z) { return this.game.state.buildings.some((b) => { const [w, d] = footprint(BUILDING_BY_ID[b.type], b.rot || 0), a = b.x + w / 2 - x - 0.5, c = b.z + d / 2 - z - 0.5; return w * d >= 4 && a + c > 0 && (a + c) / 2 < 4 && Math.abs(a - c) / 2 < 1.5; }) ? 15 : 0; }
  plantAs(q, { shape, n, where }) {
    const g = this.game, s = g.state, t = { id: q.by, with: q.with, where: where ?? 'home', f: 0.5 }, a = this.around(t), own = s.buildings.find((b) => b.type === 'cabin');
    const kinds = [...new Set(s.trees.filter((o) => !o.stump && o.stage >= 3).map((o) => o.sp))]; if (!kinds.length) return null;
    const ok = (x, z) => g.walkable(x, z) && !g.isOccupied(x, z) && !g.modules.touches(x, z);
    let spots = [];
    if (shape === 'ring') {
      const ring = (x, z) => Array.from({ length: n }, (_, i) => [Math.round(x + Math.cos(i / n * 2 * Math.PI) * 3), Math.round(z + Math.sin(i / n * 2 * Math.PI) * 3)]).filter((o) => ok(...o));
      for (let dz = -12; dz <= 12; dz++) for (let dx = -12; dx <= 12; dx++) { const d = Math.hypot(dx, dz); if (d < 5 || d > 12) continue; const r = ring(Math.floor(a.at[0] + dx), Math.floor(a.at[1] + dz)); if (r.length > spots.length) spots = r; }
    } else if (shape === 'rows' && own && homeOf(s, q.by)) {
      const way = g.path(...besides(g, homeOf(s, q.by))[0], besides(g, own).slice(0, 2)) ?? [];
      for (let i = 1; i < way.length; i++) { const [x0, z0] = way[i - 1], [x1, z1] = way[i], d = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / d, nz = (x1 - x0) / d; for (let k = 1.5; k < d; k += 2) for (const side of [-2, 2]) spots.push([Math.round(x0 + (x1 - x0) * k / d + nx * side), Math.round(z0 + (z1 - z0) * k / d + nz * side)]); }
      const on = new Set(); spots = spots.filter((o) => ok(...o) && !on.has(o.join()) && on.add(o.join())).slice(0, n);
    }
    if (!spots.length) {
      const list = [];
      for (let dz = -10; dz <= 10; dz++) for (let dx = -10; dx <= 10; dx++) { const x = Math.floor(a.at[0] + dx), z = Math.floor(a.at[1] + dz), d = Math.hypot(dx, dz); if (d <= 10 && (where === 'mid' || d > 3.5) && ok(x, z)) list.push([d + g.rnd() * 5, x, z]); }
      for (const [, x, z] of list.sort((p, o) => p[0] - o[0])) if (spots.length < n && spots.every((o) => Math.hypot(o[0] - x, o[1] - z) >= 2)) spots.push([x, z]);
    }
    let last = null; spots.forEach(([x, z], i) => { if (plantFor(g, kinds[(shape === 'grove' ? i : 0) % kinds.length], x, z)) last = [x, z]; });
    return last;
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
    if (this.party === 'on' || v.guest) return feastLine(s, n + this.list.indexOf(v) * 2);
    const did = helpLine(s, v); if (did) return did;
    if (v.fire?.supper && v.state === 'sit') return SUPPER.calls;
    if (this.party === 'after' && n === 0) return 'I am still a little tired. It was worth every minute.';
    const word = v.patron === 'tobben' && (n === 0 || s.across?.pot) ? g.across?.word() : null; if (word) return word;
    const busy = v.state === 'work' && !v.task && wordAt(g, v); if (busy) return busy;
    const over = skyNow(s), sky = over ? (n % 2 ? null : skyWord(s, n / 2 + this.list.indexOf(v))) : skyWord(s, n); if (sky) return sky;
    // Now and then something you decided comes up again.
    const old = n % 3 === 2 || (n === 0 && s.time.day % 2) ? (n % 2 ? clearWord(s, n + this.list.indexOf(v)) : (n + s.time.day) % 4 === 1 ? whatWord(s) : (n + s.time.day) % 4 === 3 ? playWord(s) : null) ?? echo(s, v.patron, n) : null; if (old) return old;
    if (n === 2 && v.patron === 'tobben' && s.across?.over && s.buildings.some((b) => b.type === 'bridge')) return SAYS.settled;
    if (n === 1) return d.near[placeKind(g, v.patron)];
    const lines = d.lines[rec.n < 4 ? 0 : rec.n < 8 ? 1 : 2];
    return lines[(n > 1 ? n - 1 : 0) + s.time.day & 1];
  }

  // A small thing by your door in the morning, from those who give such things.
  morning() { this.gifts = this.on; if (this.game.state.folk.did) this.stale = true; }
  // It is found when it gets light, not at midnight.
  doorstep() {
    this.gifts = false;
    const g = this.game, s = g.state;
    if (livesHere(s, 'tobben') && s.time.day % 2 === 0) { addItem(g, 'kindling', 2, 'gift'); g.emit('doorstep', { id: 'tobben', says: 'left some kindling by your door' }); }
    if (livesHere(s, 'halvard') && s.time.day % 3 === 0) { const sp = ['oak', 'pine', 'birch'].find((k) => s.seen[`${k}_log`]) ?? 'pine'; addItem(g, `${sp}_log`, 2, 'gift'); g.emit('doorstep', { id: 'halvard', says: 'found two good logs on the shore, and left them with you' }); }
  }

  update(dt) {
    if (!this.on) return;
    const s = this.game.state;
    // What the night has brought comes one at a time, with a while in between.
    this.dawn = (this.dawn ?? 0) - dt; if (this.told?.day !== s.time.day) this.told = { day: s.time.day, n: 0 };
    if (this.dawn <= 0 && this.told.n < A_DAY && [updatePlay, updatePair, updatePaint, updateWhat, updateTurned, leaveTrace, helpWithMarks].some((f) => f(this.game))) { this.stale = true; this.dawn = BETWEEN; this.told.n++; } updateSkies(this.game); if (room(this.game) && updateDoor(this.game)) this.stale = true; if (s.folk.door && this.step !== onStep(s)) { this.step = onStep(s); this.stale = true; } updateLetters(this.game, dt); const g = this.game; updateMoments(g, dt, may(g, 'asks')); updateFeast(g); if (may(g, 'tale')) updateTales(g); if (may(g, 'arc')) updateArcs(g); updateWorks(this.game); updateClearing(this.game); updateUses(this.game, this); if (begin(g, this, may(g, 'today') || skyDay(s) || (s.time.t > 0.72 && !!skyToday(s)) || !!skyYesterday(s)?.next) || follow(s)) this.stale = true;
    if (this.gifts && s.time.t > 0.24) this.doorstep();
    if (feastNow(s) !== this.party) { this.stale = true; if (feastNow(s) === 'on') this.gather(); }
    setTable(g); { const k = stackKey(s) + oldKey(s) + supperKey(s); if (k !== this.stack) { this.stack = k; this.stale = true; } }
    if (this.stale) this.layout();
    for (const id of neighbours(s)) { const rec = this.rec(id); if (rec.n < LAST[id] && (rec.g += dt) >= GROW_EVERY) { rec.g = 0; this.grow(id); } }
    for (const v of [...this.list]) { v.moving = false; if (v.guest && this.party !== 'on') this.leave(v, dt); else if (this.party === 'on') this.revel(v, dt); else { if (v.state === 'dance') { v.state = 'home'; v.t = 1; } this.tend(v, dt); } v.wave = Math.max(0, v.wave - (this.party === 'on' ? dt : 0)); }
    if (this.party !== 'on') this.joined = false;
    this.dance(dt);
  }

  // --- The evening everybody comes (systems/moments.js).
  // Friends who live elsewhere row over; everybody finds the fire.
  gather() {
    const g = this.game, s = g.state, calls = g.visitors, [hx, hz] = this.hearth(), at = { x: Math.floor(hx), z: Math.floor(hz) };
    if (!calls) return;
    for (const [i, id] of Object.keys(PATRONS).filter((k) => !PATRONS[k].place && !livesHere(s, k) && ![calls.now, calls.second].some((v) => v?.patron === k)).slice(0, 4).entries()) {
      const seats = calls.seats(at), way = seats.length ? calls.land(seats, at, id) : null;
      if (way) this.list.push({ ...way, patron: id, resident: true, guest: true, state: 'home', goal: { kind: 'fire', fire: at }, t: 0, later: 3 + i * 4, work: null, carry: null });
    }
    for (const v of this.list) if (!v.guest) { v.path = []; v.t = g.rnd() * 5; v.state = v.state === 'in' ? 'in' : 'home'; v.goal = null; v.work = null; v.carry = null; }
  }
  // Is there room to dance all the way round?
  round() { const [x, z] = this.hearth(); for (let i = 0; i < 16; i++) if (!this.game.walkable(Math.floor(x + Math.cos(i * Math.PI / 8) * RING), Math.floor(z + Math.sin(i * Math.PI / 8) * RING))) return false; return true; }
  dancers() { return this.list.filter((v) => v.state === 'dance'); }
  // Everybody in the ring keeps their distance; you too, if you like.
  dance(dt) {
    const p = this.game.state.player, ring = [...this.dancers(), ...(this.joined ? [p] : [])]; if (!ring.length) return;
    this.spin = (this.spin ?? 0) + dt * 0.5; const [x, z] = this.hearth();
    ring.forEach((v, i) => {
      const a = this.spin + i / ring.length * 2 * Math.PI, dx = x + Math.cos(a) * RING - v.x, dz = z + Math.sin(a) * RING - v.z, d = Math.hypot(dx, dz), k = Math.min(1, dt * 2.1 / Math.max(0.001, d));
      v.x += dx * k; v.z += dz * k;
      const h = Math.atan2(-Math.sin(a), Math.cos(a)); if (v === p) this.facing = h; else { v.heading = h; v.moving = true; }
    });
  }
  revel(v, dt) {
    const g = this.game, s = g.state, calls = g.visitors, kind = s.folk.feast.kind, near = Math.hypot(s.player.x - v.x, s.player.z - v.z);
    if (v.later > 0) { v.later -= dt; return; }
    v.fade = Math.min(1, v.fade + dt / 1.2);
    if (v.state === 'in') v.state = 'home';
    if (v.talk > 0 && v.state !== 'dance') { v.talk = near > 6 ? 0 : v.talk - dt; if (v.state !== 'sit') v.heading = Math.atan2(s.player.x - v.x, s.player.z - v.z); return; }
    v.talk = 0;
    if (v.path.length) { if (calls?.walk(v, dt)) this.arrive(v); else if (!v.path.length) { v.state = 'home'; v.t = 1; } return; }
    if (v.state === 'sit' && v.fire) v.heading = Math.atan2(v.fire.x + 0.5 - v.x, v.fire.z + 0.5 - v.z);
    if ((v.t -= dt) > 0) return;
    const [hx, hz] = this.hearth(), at = { x: Math.floor(hx), z: Math.floor(hz) }, others = this.dancers().filter((o) => o !== v).length;
    v.t = 14 + g.rnd() * 22; v.work = null;
    if ((kind === 'dance' ? others < 5 && (v.state !== 'dance' || others < 3) : others < 3 && g.rnd() < 0.3) && Math.hypot(v.x - hx, v.z - hz) < 5 && this.round()) { v.state = 'dance'; v.t *= 1.6; return; }
    const things = this.touches.filter((t) => t.feast && t.kind === 'solid' && ['t_feast', 't_lantern'].includes(t.model)), q = things.length && v.state !== 'home' ? g.rnd.pick(things) : null;
    if (q && this.go(v, [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => [q.x + x, q.z + z]).filter((a) => g.walkable(...a)), { kind: 'look', at: [q.x + 0.5, q.z + 0.5] })) return;
    const seats = calls?.seats(at, v) ?? [];
    if (!seats.length || !this.go(v, seats.slice(0, 5), { kind: 'fire', fire: at })) this.go(v, besidesOf(g, at), { kind: 'look', at: [hx, hz] });
  }
  // Home again across the water.
  leave(v, dt) {
    const g = this.game;
    if (!v.leaving) { v.leaving = true; const way = g.path(v.x, v.z, [v.from]); v.path = way ? way.slice(1).map(([x, z]) => [x + 0.5, z + 0.5]) : []; v.state = 'home'; }
    v.moving = false;
    if (v.path.length) { g.visitors?.walk(v, dt); return; }
    if ((v.fade -= dt) <= 0) this.list.splice(this.list.indexOf(v), 1);
  }

  // --- The day: at work by the house, errands to where the work is, a word
  // with a neighbour, the campfire at dusk, and home to bed.
  tend(v, dt) {
    const g = this.game, s = g.state, p = s.player, t = s.time.t, night = t > 0.875 || t < 0.2, near = Math.hypot(p.x - v.x, p.z - v.z), calls = g.visitors;
    v.moving = false; v.wave = Math.max(0, v.wave - dt);
    if (v.state === 'in') { v.fade = Math.max(0, v.fade - dt * 2); if (!night || (v.patron === guestOf(s) && tableOf(s))) { v.state = 'home'; v.t = 1 + g.rnd() * 6; v.greeted = false; } return; }
    v.fade = Math.min(1, v.fade + dt / 1.2);
    if (v.talk > 0) { v.pause = 0; v.watch = null; v.talk = near > 6 ? 0 : v.talk - dt; if (v.state !== 'sit') { v.heading = Math.atan2(p.x - v.x, p.z - v.z); v.work = null; } return; }
    if (!v.greeted && near < 2.6 && v.state !== 'sit') { v.greeted = true; v.pause = 1.4; v.wave = 1.6; }
    if (near > 14) v.greeted = false;
    if (v.pause > 0) { v.pause -= dt; const at = v.watch ?? p; v.heading = Math.atan2(at.x - v.x, at.z - v.z); if (v.pause <= 0) v.watch = null; v.work = null; return; }
    if (v.path.length) {
      if (calls?.walk(v, dt)) this.arrive(v); else if (!v.path.length) { v.state = 'home'; v.t = 2; v.goal = null; }
      return;
    }
    if (v.state === 'sit') { if (v.fire?.free ? (v.t -= dt) < -30 || t > 0.72 || !this.touches.some((q) => q.today && q.x === v.fire.x && q.z === v.fire.z) : v.fire?.supper ? !tableOf(s) : night || t < 0.7 || !stillBurns(s, v.fire) || (v.patron === guestOf(s) && tableOf(s))) { v.state = 'home'; v.t = 0; v.fire = null; } else { v.heading = Math.atan2(v.fire.x + 0.5 - v.x, v.fire.z + 0.5 - v.z); return; } }
    if (v.state === 'work') v.work = v.pose;
    if ((v.t -= dt) > 0) return;
    v.work = null; nailed(v); this.next(v, night && !(v.patron === guestOf(s) && tableOf(s)), t);
  }
  // `must`: they are waited for. Then, or when the woods have shut them in, they
  // squeeze between the trunks as you can, if there is no other way.
  go(v, goals, then, must = false) {
    const g = this.game; let path = goals.length ? g.path(v.x, v.z, goals) : null; const thin = !path && goals.length > 0 && (must || g.shutIn(v.x, v.z));
    if (thin) path = g.between(v.x, v.z, goals);
    if (!path) return false;
    v.thin = thin;
    v.path = path.slice(1).map(([x, z]) => [x + 0.5, z + 0.5]); v.goal = then; v.state = 'home'; v.stuck = 0; v.hurry = 0;
    if (!v.path.length) this.arrive(v);
    return true;
  }
  next(v, night, t) {
    const g = this.game, s = g.state, home = homeOf(s, v.patron), d = SETTLERS[v.patron]; v.t = 4;
    if (v.cuts) { const q = v.cuts; v.cuts = null; g.across.busy = null; if (g.across.cut(q, v)) g.across.deliver(); }
    if (v.task) { const q = v.task; v.task = null; if (finish(g, q)) g.across.deliver(); }
    if (v.fells) { const t = v.fells; v.fells = null; if (treeToday(g)) thin(g, t, v); }
    if (!home) return;
    if (night) { if (!this.go(v, besides(g, home).slice(0, 2), { kind: 'bed' })) { v.state = 'in'; } return; }
    const table = v.patron === guestOf(s) ? tableOf(s) : null; if (table && this.go(v, (g.visitors?.seats(table, v) ?? []).slice(0, 5), { kind: 'fire', fire: table }, true)) return;
    if (t > 0.74) {
      const own = fireAt(s), fire = [...(own ? [own] : []), ...s.buildings.filter((b) => b.type === 'campfire')].filter((b) => Math.hypot(b.x - home.x, b.z - home.z) < 34).sort((a, b) => Math.hypot(a.x - v.x, a.z - v.z) - Math.hypot(b.x - v.x, b.z - v.z))[0];
      const seats = fire ? g.visitors?.seats(fire, v) ?? [] : [];
      if (seats.length && this.go(v, seats.slice(0, 3), { kind: 'fire', fire })) return;
    }
    // The trees you have marked: a habit from before the house (systems/across.js).
    const q = v.patron === 'tobben' ? g.across?.treeFor(v) : null; if (q && this.go(v, q.spots, { kind: 'work', at: [q.tree.x + 0.5, q.tree.z + 0.5], pose: 'axe', cuts: q.tree })) { g.across.busy = q.tree; return; }
    const job = v.patron === 'tobben' && t < COOKS[0] ? nextTask(g, v) : null; if (job && this.go(v, job.spots, { kind: 'work', at: job.at, pose: job.pose, task: job })) return;
    // Whatever is going on today, they want to see it as well.
    const now = this.touches.find((q) => q.today && !q.i && q.kind === 'solid');
    if (now && g.rnd() < (now.model === 't_picnic' ? 0.75 : 0.3) && this.go(v, [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => [now.x + x, now.z + z]).filter((a) => g.walkable(...a) && !this.list.some((o) => o !== v && Math.hypot(o.x - a[0] - 0.5, o.z - a[1] - 0.5) < 0.8)), now.model === 't_picnic' ? { kind: 'fire', fire: { x: now.x, z: now.z, free: true } } : { kind: 'look', at: [now.x + 0.5, now.z + 0.5] })) { if (v.state === 'sit') v.t = 40; return; }
    // And where something large is being built, everybody lends a hand.
    const big = s.folk.work && partNow(s) && this.touches.find((q) => q.work === s.folk.work.id);
    if (big && g.rnd() < 0.7 && this.go(v, [[2, 0], [-2, 0], [0, 2], [0, -2], [2, 1], [1, 2], [-2, -1], [-1, -2]].map(([x, z]) => [big.x + x, big.z + z]).filter((a) => g.walkable(...a) && !this.list.some((o) => o !== v && Math.hypot(o.x - a[0] - 0.5, o.z - a[1] - 0.5) < 0.8)), { kind: 'work', at: [big.x + 0.5, big.z + 0.5], pose: 'bench' })) return;
    // The yard where you work, once it is a place of its own.
    const yard = g.rnd() < 0.3 ? workplace(g) : null;
    if (yard && this.go(v, besidesAt(g, yard), { kind: 'work', at: [yard.x + 0.5, yard.z + 0.5], pose: 'bench' })) return;
    // The wood by the houses (systems/clearing.js): one tree each at a time.
    const tree = g.rnd() < 0.6 ? treeToday(g) : null;
    if (tree && !this.list.some((o) => o !== v && (o.fells === tree || o.goal?.fells === tree)) && this.go(v, [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].map(([x, z]) => [tree.x + x, tree.z + z]).filter((a) => g.walkable(...a)), { kind: 'work', at: [tree.x + 0.5, tree.z + 0.5], pose: 'axe', fells: tree })) return;
    // The tune down by the water (systems/hums.js).
    if (s.brook && g.rnd() < 0.34 * curious(g, v.patron)) {
      const W = g.terrain.W, bells = runOf(g).filter((i) => s.brook.bells[i] !== undefined), i = bells.length ? g.rnd.pick(bells) : null, x = i % W, z = Math.floor(i / W);
      if (i !== null && this.go(v, [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].map(([a, c]) => [x + a, z + c]).filter((a) => g.walkable(...a) && !hasBrook(g, ...a)), { kind: 'tune', at: [x + 0.5, z + 0.5] })) return;
    }
    // What the brook turns, once it has a name.
    const sign = s.folk.what && g.rnd() < 0.3 ? this.touches.filter((q) => q.what && q.kind === 'solid') : [], see = sign.length ? g.rnd.pick(sign) : null;
    if (see && this.go(v, [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => [see.x + x, see.z + z]).filter((a) => g.walkable(...a)), { kind: 'look', at: [see.x + 0.5, see.z + 0.5] })) return;
    const r = g.rnd();
    if (r < 0.4) {
      // By one of their own things.
      const mine = this.touches.filter((q) => (q.id === v.patron || (q.arc && q.with === v.patron)) && q.kind === 'solid');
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
    const goal = v.goal ?? {}; v.goal = null; v.thin = false;
    if (goal.at) v.heading = Math.atan2(goal.at[0] - v.x, goal.at[1] - v.z);
    v.carry = null;
    if (goal.kind === 'bed') { v.state = 'in'; return; }
    if (goal.kind === 'fire') { v.state = 'sit'; v.fire = goal.fire; v.told = false; if (this.party === 'on') v.t = 8 + this.game.rnd() * 14; return; }
    if (goal.help) return nailing(v);
    if (goal.kind === 'work') {
      v.state = 'work'; v.pose = goal.pose; v.t = 9 + this.game.rnd() * 12; v.fells = goal.fells ?? null; v.cuts = goal.cuts ?? null; v.task = goal.task ?? null; if (v.task) v.t = v.task.secs;
      if (goal.bring) { // and home again with something on the shoulder
        const g = this.game, home = homeOf(g.state, v.patron), was = v.t;
        if (home && this.go(v, besides(g, home).slice(0, 3), { kind: 'work', at: mid(home), pose: goal.pose })) { v.carry = '#7c5238'; v.pause = 0; v.t = was; }
      }
      return;
    }
    v.state = 'home'; v.t = 5 + this.game.rnd() * 7;
    if (goal.kind === 'tune') { v.t += 6; hears(this.game, v.patron); }
  }
}
