// The brook (data/brook.js). The water runs from the spring along links from
// tile to tile, laid in the order they were dug; at a fork it takes both ways,
// and two ways may meet, or go round in a ring. One steps across it anywhere.
// Pure: the picture of it is world/brookView.js.
import { TILE } from '../core/worldgen.js';
import { STRINGS } from '../data/strings.js';
import { readMail, carried } from './downstream.js';
import { readTune } from './hums.js';
import { MOST, RISE, LAPS, FLEET, LEAF_EVERY } from '../data/brook.js';

const AROUND = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const isTile = (n) => Number.isInteger(n) && n >= 0 && n < 1e5;

export function readBrook(o) {
  if (!o || !isTile(o.spring)) return null;
  const links = (Array.isArray(o.links) ? o.links : []).filter((l) => Array.isArray(l) && isTile(l[0]) && isTile(l[1]) && l[0] !== l[1]).slice(0, MOST).map(([a, b, d]) => (Number.isInteger(d) ? [a, b, d] : [a, b]));
  const bells = {};
  for (const [k, n] of Object.entries(o.bells && typeof o.bells === 'object' ? o.bells : {})) if (/^\d+$/.test(k) && Number.isInteger(n) && n >= 0 && n < STRINGS.length) bells[k] = n;
  return { spring: o.spring, day: Number.isInteger(o.day) ? o.day : 0, links, bells, sent: Number.isInteger(o.sent) ? o.sent : 0, away: Number.isInteger(o.away) ? o.away : 0, met: !!o.met, ...(readTune(o.own).length ? { own: readTune(o.own) } : {}), ...readMail(o) };
}

// Where the water lies: tile → { outs, ins }, with the spring in it.
const beds = new WeakMap();
export function bedOf(b) {
  if (!b) return new Map();
  let m = beds.get(b.links); if (m) return m;
  m = new Map([[b.spring, { outs: [], ins: [] }]]);
  const at = (i) => { if (!m.has(i)) m.set(i, { outs: [], ins: [] }); return m.get(i); };
  for (const [a, c] of b.links) { at(a).outs.push(c); at(c).ins.push(a); }
  beds.set(b.links, m); return m;
}
export const hasBrook = (game, x, z) => { const b = game.state.brook; return !!b && bedOf(b).has(z * game.terrain.W + x) && game.terrain.tiles[z * game.terrain.W + x] !== TILE.WATER; };
const isLake = (game, i) => game.terrain.tiles[i] === TILE.WATER;
const spot = (game, i) => [i % game.terrain.W, Math.floor(i / game.terrain.W)];
const level = (game, x, z) => game.heightAt(x + 0.5, z + 0.5);
export const reachesLake = (game) => [...bedOf(game.state.brook).keys()].some((i) => isLake(game, i));
export const lengthOf = (b) => (b ? b.links.length : 0);

export function canDig(game, x, z) {
  const t = game.terrain, i = z * t.W + x;
  if (x < 1 || z < 1 || x >= t.W - 1 || z >= t.H - 1) return { ok: false, reason: 'Too close to the edge' };
  if (t.tiles[i] === TILE.WATER) return { ok: false, reason: 'There is water here already' };
  if (hasBrook(game, x, z)) return { ok: false, reason: 'The brook runs here already' };
  if (game.index.trees.has(i)) return { ok: false, reason: 'A tree is in the way' };
  if (game.isOccupied(x, z) || game.modules.touches(x, z) || game.folk?.touches.some((q) => q.x === x && q.z === z)) return { ok: false, reason: 'Something stands here' };
  return { ok: true };
}

// The way for the water from the brook to (x, z), as tiles; the first is one
// that has water. From where it ends if that will do; else it forks. `from`:
// start at this tile and no other. Null if there is no way.
export function wayTo(game, x, z, from = null) {
  const b = game.state.brook, W = game.terrain.W; if (!b) return null;
  const bed = bedOf(b), goal = z * W + x, best = new Map(), prev = new Map(), rings = [];
  if (goal === from || (bed.has(goal) && from === null)) return null;
  const add = (i, c, p) => { if (c >= (best.get(i) ?? Infinity)) return; best.set(i, c); prev.set(i, p); (rings[Math.floor(c * 4)] ??= []).push(i); };
  if (from !== null) add(from, 0, null);
  else for (const [i, q] of bed) if (!isLake(game, i)) add(i, q.outs.length ? 9 : 0, null);
  // Straight ahead looks better than round about, when both are as short.
  const lean = (i) => { const [a, c] = spot(game, i); return Math.abs(Math.abs(a - x) - Math.abs(c - z)) * 0.012; };
  const seen = new Set();
  for (let d = 0; d < rings.length && d < 900; d++) for (const i of rings[d] ?? []) {
    if (seen.has(i)) continue; seen.add(i);
    if (i === goal) { const out = [i]; while (prev.get(out[0]) !== null) out.unshift(prev.get(out[0])); return out; }
    const [ax, az] = spot(game, i), h = level(game, ax, az);
    for (const [dx, dz] of AROUND) {
      const nx = ax + dx, nz = az + dz, n = nz * W + nx;
      if (seen.has(n) || nx < 0 || nz < 0 || nx >= W || nz >= game.terrain.H) continue;
      const lake = isLake(game, n);
      if (n !== goal && (lake || !canDig(game, nx, nz).ok)) continue;
      if (n === goal && !lake && !bed.has(n) && !canDig(game, nx, nz).ok) continue;
      if (!lake && level(game, nx, nz) > h + RISE) continue;
      add(n, best.get(i) + 1 + lean(n), i);
    }
  }
  return null;
}
// The shortest way out into the lake, from where the brook ends now.
export function wayToLake(g) {
  const t = g.terrain, b = g.state.brook, ends = [...bedOf(b)].filter(([, q]) => !q.outs.length).map(([i]) => i), from = ends.at(-1) ?? b.spring, x = from % t.W, z = Math.floor(from / t.W), lakes = [];
  for (let i = 0; i < t.tiles.length; i++) if (t.tiles[i] === TILE.WATER) lakes.push([Math.hypot(i % t.W - x, Math.floor(i / t.W) - z), i]);
  let best = null; for (const [, i] of lakes.sort((a, c) => a[0] - c[0]).filter((e, k) => k % 5 === 0).slice(0, 24)) { const w = wayTo(g, i % t.W, Math.floor(i / t.W), ends.length ? from : null); if (w && (!best || w.length < best.length)) best = w; }
  return best;
}
// Why there is no way to (x, z), in words.
export function whyNot(game, x, z) {
  const c = canDig(game, x, z); if (!c.ok && !isLake(game, z * game.terrain.W + x)) return c.reason;
  return 'The water finds no way there';
}

export function dig(game, path) {
  const b = game.state.brook; if (!b || !path || path.length < 2) return 0;
  const bed = bedOf(b), add = [];
  if (!bed.has(path[0]) || isLake(game, path[0])) return 0;
  for (let k = 1; k < path.length; k++) {
    const i = path[k], p = path[k - 1], [x, z] = spot(game, i), [px, pz] = spot(game, p);
    if (Math.abs(x - px) + Math.abs(z - pz) !== 1 || b.links.length + add.length >= MOST) break;
    const met = bed.has(i) || isLake(game, i) || path.indexOf(i) < k;
    if (!met && (!canDig(game, x, z).ok || level(game, x, z) > level(game, px, pz) + RISE)) break;
    if ([...b.links, ...add].some(([q, r]) => (q === p && r === i) || (q === i && r === p))) break;
    add.push([p, i, game.state.time.day]);
    if (met) break; // it has met other water
  }
  if (!add.length) return 0;
  // Nothing stops on the edge of the lake: from there it runs out by itself.
  const [, last] = add.at(-1), [lx, lz] = spot(game, last), out = !bed.has(last) && !isLake(game, last) && !add.some(([a]) => a === last) ? AROUND.map(([a, c]) => (lz + c) * game.terrain.W + lx + a).filter((i) => isLake(game, i))[0] : undefined;
  if (out !== undefined && b.links.length + add.length < MOST) add.push([last, out, game.state.time.day]);
  b.links = [...b.links, ...add]; b.met = true;
  if (add.some(([, i]) => isLake(game, i))) game.state.journal.brook_lake ??= game.state.time.day;
  changed(game); game.emit('brook', { dug: add.map(([, i]) => i) });
  return add.length;
}
// Fill in the brook at this tile; what is left without water closes too.
export function fill(game, i) {
  const b = game.state.brook; if (!b) return 0;
  const n = b.links.length, left = b.links.filter(([a, c]) => (i === b.spring ? a !== i && c !== i : c !== i && a !== i)), on = new Set([b.spring]);
  for (let more = true; more;) { more = false; for (const [a, c] of left) if (on.has(a) && !on.has(c)) { on.add(c); more = true; } }
  b.links = left.filter(([a]) => on.has(a));
  for (const k of Object.keys(b.bells)) if (!on.has(+k)) delete b.bells[k];
  changed(game); if (b.links.length !== n) game.emit('brook', { filled: n - b.links.length });
  return n - b.links.length;
}
// One step back: `was` is what snapshot() gave.
export const snapshot = (b) => ({ links: b.links, bells: { ...b.bells } });
export function restore(game, was) { const b = game.state.brook; b.links = was.links; b.bells = { ...was.bells }; changed(game); game.emit('brook', {}); }
function changed(game) { game.groundSeen = null; }

// A chime over the brook: hang note `n`, or take it down if that is what hangs there.
export function chime(game, i, n) {
  const b = game.state.brook, bed = bedOf(b); if (!bed.has(i) || isLake(game, i) || i === b.spring || !(n >= 0 && n < STRINGS.length)) return null;
  if (b.bells[i] === n) delete b.bells[i]; else b.bells[i] = n;
  game.emit('brook', { chime: i }); return b.bells[i] ?? null;
}

// ---------- The spring opens
export const homeOf = (s) => s.buildings.find((b) => b.type === 'cabin') ?? null;
export function springSpot(game) {
  const s = game.state, home = homeOf(s), t = game.terrain, W = t.W; if (!home) return null;
  const on = game.ground(), lakes = []; for (let i = 0; i < t.tiles.length; i++) if (t.tiles[i] === TILE.WATER) lakes.push(i);
  const list = [];
  for (let z = home.z - 13; z <= home.z + 13; z++) for (let x = home.x - 13; x <= home.x + 13; x++) {
    if (x < 3 || z < 3 || x >= W - 3 || z >= t.H - 3 || !on[z * W + x]) continue;
    const d = Math.hypot(x - home.x, z - home.z); if (d < 4) continue;
    let free = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (canDig(game, x + a, z + b).ok) free++;
    if (free < 9) continue;
    let near = 99; for (const i of lakes) near = Math.min(near, Math.hypot(i % W - x, Math.floor(i / W) - z));
    if (near < 4) continue;
    list.push([Math.abs(d - 6.5) - Math.min(near, 9) * 0.45 - level(game, x, z) * 1.5 + Math.min(6, game.folk?.hidden(x, z) ?? 0) * 1.4, z * W + x]);
  }
  // It must have somewhere to go.
  const was = s.brook;
  for (const [, i] of list.sort((a, b) => a[0] - b[0]).slice(0, 12)) {
    s.brook = { spring: i, links: [], bells: {} };
    const [x, z] = spot(game, i), way = lakes.map((q) => [Math.hypot(q % W - x, Math.floor(q / W) - z), q]).sort((a, b) => a[0] - b[0]).filter((e, k) => k % 7 === 0).slice(0, 6).some(([, q]) => wayTo(game, q % W, Math.floor(q / W)));
    s.brook = was; if (way) return i;
  }
  return null;
}
export function openSpring(game) {
  const s = game.state; if (s.brook || game.guest || (s.place ?? 'vale') !== 'vale') return false;
  const at = springSpot(game); if (at === null) return false;
  s.brook = { spring: at, day: s.time.day, links: [], bells: {}, sent: 0, away: 0, met: false, ...readMail({}) };
  s.journal.spring_opened ??= s.time.day; changed(game); game.emit('spring', { x: at % game.terrain.W, z: Math.floor(at / game.terrain.W) });
  return true;
}

// ---------- What sails
// Each boat passes the middle of a tile every `beat` seconds, so one tile is
// one step of the tune. At a fork every other boat takes the other way.
export class Fleet {
  constructor(game) { this.game = game; this.list = []; this.turn = new Map(); this.leaf = 20; this.seq = 0; }
  get brook() { return this.game.state.brook; }
  launch(kind = 'bark', soft = false) {
    const b = this.brook; if (!b || !bedOf(b).get(b.spring).outs.length) return null;
    if (this.list.filter((o) => o.kind !== 'leaf').length >= FLEET) { const old = this.list.findIndex((o) => o.kind !== 'leaf' && o.state === 'rest'); if (old >= 0) this.list.splice(old, 1); else if (!soft) return null; }
    const o = { id: ++this.seq, kind, soft, from: null, at: b.spring, to: null, k: 0.5, state: 'sail', t: 0, seen: new Map(), rung: true, song: [], gap: 0 };
    o.to = this.next(o); Object.assign(o, Fleet.placeOf(this.game, o)); this.list.push(o); if (!soft) b.sent++;
    return o;
  }
  next(o) {
    const q = bedOf(this.brook).get(o.at); if (!q?.outs.length) return null;
    if (q.outs.length === 1) return q.outs[0];
    const n = this.turn.get(o.at) ?? 0; this.turn.set(o.at, n + 1); return q.outs[n % q.outs.length];
  }
  update(dt, { beat = 0.42, near = false, vessel = 'bark' } = {}) {
    const b = this.brook; if (!b) { this.list.length = 0; return; }
    if (near && (this.leaf -= dt) <= 0) { this.leaf = LEAF_EVERY * (0.8 + Math.random() * 0.5); if (vessel === 'bark' && !this.list.some((o) => o.state === 'sail')) this.launch('leaf', true); }
    const bed = bedOf(b);
    for (const o of this.list) {
      o.t += dt;
      if (o.state !== 'sail') continue;
      if (!bed.has(o.at)) { o.state = 'gone'; continue; } // filled in under it
      let left = dt / beat;
      while (left > 0 && o.state === 'sail') {
        const goal = o.rung ? 1 : 0.5, step = Math.min(left, goal - o.k); o.k += step; left -= step;
        if (o.k < goal - 1e-9) break;
        if (!o.rung) {
          o.rung = true;
          const n = b.bells[o.at]; o.gap++; if (n !== undefined && !o.seen.has(o.at)) { o.song.push([o.gap, o.at, n]); o.gap = 0; }
          if (n !== undefined) this.game.emit('chime', { i: o.at, n, soft: o.soft, boat: o });
          if (isLake(this.game, o.at)) { o.state = 'out'; o.t = 0; if (!o.soft) { b.away++; carried(this.game, o.song); this.game.emit('boatAway', { boat: o }); } break; }
          const laps = (o.seen.get(o.at) ?? 0) + 1; o.seen.set(o.at, laps);
          o.to = laps > LAPS ? null : this.next(o);
          if (o.to === null) { o.state = 'rest'; o.t = 0; if (!o.soft) this.game.emit('boatRest', { boat: o, tired: laps > LAPS }); }
        } else { o.from = o.at; o.at = o.to; o.k = 0; o.rung = false; if (!bed.has(o.at)) o.state = 'gone'; }
      }
    }
    this.list = this.list.filter((o) => o.state !== 'gone' && !(o.state === 'out' && o.t > 6) && !(o.kind === 'leaf' && o.state === 'rest' && o.t > 5) && !(o.state === 'rest' && o.t > 240));
  }
  // Where a boat is, and which way it points: along the same curve as the water.
  static placeOf(game, o) {
    const mid = (i) => { const [x, z] = spot(game, i); return [x + 0.5, z + 0.5]; }, half = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const c = mid(o.at), a = o.from === null ? c : half(mid(o.from), c), e = o.to === null ? c : half(c, mid(o.to));
    if (o.state === 'out') { const dx = c[0] - a[0], dz = c[1] - a[1], n = Math.hypot(dx, dz) || 1, d = 0.5 + o.t * 0.55; return { x: a[0] + dx / n * d, z: a[1] + dz / n * d, dx, dz }; }
    const k = Math.min(1, o.k), u = 1 - k, x = u * u * a[0] + 2 * u * k * c[0] + k * k * e[0], z = u * u * a[1] + 2 * u * k * c[1] + k * k * e[1];
    let dx = 2 * u * (c[0] - a[0]) + 2 * k * (e[0] - c[0]), dz = 2 * u * (c[1] - a[1]) + 2 * k * (e[1] - c[1]);
    if (Math.hypot(dx, dz) < 1e-4) { dx = e[0] - a[0]; dz = e[1] - a[1]; }
    return { x, z, dx, dz };
  }
}
