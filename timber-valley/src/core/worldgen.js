// Procedural generation of Stillwood Valley.
//
// The layout is "handcrafted skeleton, procedural flesh": landmarks, the
// stream and the lake follow a fixed composition (so the vale always reads
// well and progression gates always exist), while terrain, shorelines, tree
// distribution and details come from the seed.
//
// Static terrain is regenerated from the seed on every load; only the living
// parts (trees, buildings, ...) are stored in the save file.
import { mulberry32, makeNoise } from './rng.js';
import { findPath } from './path.js';
import { PLACE_BY_ID } from '../data/places.js';
import { RUINS } from '../data/oldyard.js';
import { SLICE_SPECIES, SPECIES_BY_ID, STAGE_MATURE, STAGE_YOUNG, STAGE_SAPLING, STAGE_ANCIENT } from '../data/species.js';

export const W = 64, H = 64;
export const TILE = { GRASS: 0, WATER: 1, SAND: 2, ROCK: 3 };
export const WATER_LEVEL = 0;

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
  const x = ax + t * dx, z = az + t * dz;
  return Math.hypot(px - x, pz - z);
}
function distToPolyline(px, pz, pts) {
  let d = Infinity;
  for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, distToSegment(px, pz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]));
  return d;
}

// `lay`: how the landmarks lie. In worlds begun from 2.13 on (2), Ember’s cabin
// stands a short walk from where one begins; in older ones it stays where it was.
// From 2.26 on (3), what is left of Ember’s yard lies around it (data/oldyard.js).
export const LAY = 3;
export const readLay = (n) => (n === 3 || n === 2 ? n : 1);
export function generateTerrain(worldSeed, place = 'vale', lay = 1) {
  const seed = worldSeed ^ (PLACE_BY_ID[place]?.seed ?? 0);
  const rnd = mulberry32(seed);
  const noise = makeNoise(seed ^ 0x9e3779b9);
  const noise2 = makeNoise(seed ^ 0x51ed270b);
  const j = (v, a) => v + rnd.range(-a, a);

  if (place === 'alpine') return carve({ ...alpine(noise, noise2, j), seed, place, noise, noise2 });

  if (place === 'meadow') return carve({ ...meadow(noise, noise2, j), seed, place, noise, noise2 });

  // --- Composition anchors (tile coordinates)
  const start = { x: 22, z: 37 };
  const stream = [
    [41, -4], [j(40, 0.5), 7], [j(43, 1), 14], [j(41, 1), 22], [j(44, 1), 30], [j(42, 1), 38], [j(40, 1), 45], [37, 51],
  ];
  const lake = { x: 36, z: 52.5, r: 5.6 };
  const outlet = [[37, 52], [j(40, 1), 59], [41, 70]];
  const pois = {
    elder_oak: { x: 27, z: 31 },
    old_cabin: lay >= 2 ? { x: Math.round(j(13, 1)), z: Math.round(j(31, 1)) } : { x: Math.round(j(11, 1.5)), z: Math.round(j(19, 1.5)) },
    waterfall: { x: Math.round(stream[1][0]) - 2, z: 7 },
    lookout: { x: Math.round(j(29, 2)), z: Math.round(j(10, 1)) },
    workshop_ruin: { x: Math.round(j(53, 1.5)), z: Math.round(j(18, 1.5)) },
    mist_pool: { x: Math.round(j(52, 1)), z: Math.round(j(38, 1)) },
  };

  const baseHeight = (x, z) => {
    const n = noise.fbm(x * 0.07, z * 0.07, 4);
    const hills = 1.9 * smooth(26, 2, z) * (0.6 + 0.8 * noise2.fbm(x * 0.09 + 10, z * 0.09, 3));
    const westRise = 0.9 * smooth(16, 0, x) * noise.fbm(x * 0.12 + 3, z * 0.12 + 7, 2);
    let h = 0.55 + n * 0.9 + hills + westRise;
    // Flatten the start meadow and the elder oak glade.
    const dm = Math.hypot(x - start.x, z - start.z);
    h = h * smooth(3, 9, dm) + 0.75 * (1 - smooth(3, 9, dm));
    return h;
  };
  const land = carve({ lay, seed, place, noise, noise2, start, stream, outlet, lake, pois, baseHeight, pool: pois.mist_pool });
  if (lay >= 3) land.yard = oldYard(land, seed);
  return land;
}

// Where the ruins lie: level grass around Ember’s cabin, the bench closest, each
// with room to walk round it. Always the same in the same valley.
function oldYard(land, seed) {
  const { W, H, tiles, pois, start } = land, c = pois.old_cabin, rnd = mulberry32(seed ^ 0x26a10), taken = [], out = {};
  const ok = (x, z, w, d, rise) => {
    if (x < 4 || z < 4 || x + w > W - 4 || z + d > H - 4) return false; let lo = 9, hi = -9;
    for (let b = -1; b <= d; b++) for (let a = -1; a <= w; a++) if (tiles[(z + b) * W + x + a] !== TILE.GRASS) return false;
    for (let b = 0; b <= d; b++) for (let a = 0; a <= w; a++) { const h = heightAt(land, x + a, z + b); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    const mx = x + w / 2, mz = z + d / 2;
    return hi - lo < rise && Math.hypot(mx - start.x - 0.5, mz - start.z - 0.5) > 3.6 && Object.values(pois).every((p) => Math.hypot(mx - p.x - 0.5, mz - p.z - 0.5) > 2.6 + Math.max(w, d) / 2) && taken.every((q) => Math.hypot(mx - q.x, mz - q.z) > q.r + Math.max(w, d) / 2 + (w * d === 1 && q.r === 0.5 ? 0.95 : 1.4));
  };
  for (const { id, near, size: [w, d] } of [{ id: 'fire', near: [2.8, 4.6], size: [1, 1] }, ...RUINS]) {
    let best = null, bs = Infinity;
    for (const more of [0, 4, 12]) { // a little further off, if there is no room
      for (let z = 4; z < H - 6; z++) for (let x = 4; x < W - 6; x++) {
        if (id === 'rack' && (Math.max(Math.abs(x - out.bench.x), Math.abs(z - out.bench.z)) !== 2 || Math.hypot(x - out.bench.x, z - out.bench.z) > 2.3)) continue; // side by side, as Ember had them
        const mx = x + w / 2 - c.x - 0.5, mz = z + d / 2 - c.z - 0.5, r = Math.hypot(mx, mz); if (r < near[0] || r > near[1] + more || !ok(x, z, w, d, more > 4 ? 1.4 : 0.9)) continue;
        // The fire and the bench on the side one comes from; the others wherever.
        const side = id === 'fire' || id === 'bench' || id === 'rack' ? -(mx * 0.6 + mz * 0.6) * 0.5 : 0, k = side + rnd() * 3; if (k < bs) { bs = k; best = { x, z }; }
      }
      if (best) break;
    }
    if (!best) return null; out[id] = best; taken.push({ x: best.x + w / 2, z: best.z + d / 2, r: Math.max(w, d) / 2 });
  }
  return out;
}

// The paths of the old yard, grown over but still to be seen: from the fire to
// the cabin, to where one begins and to everything Ember had. They say that it
// was one place (systems/oldyard.js), and nothing tall stands in them in a new
// world. `lane` are the tiles beside them as well.
const rooms = new WeakMap(), AIRY = 10, APART = 2.2;
export function yardRoom(land) {
  if (!land.yard) return null; if (rooms.has(land)) return rooms.get(land);
  const { W, H, tiles, pois, start, yard } = land, c = pois.old_cabin, shut = poiTiles(land), fire = yard.fire, boxes = RUINS.map((r) => ({ ...yard[r.id], size: r.size }));
  for (const q of boxes) for (let b = 0; b < q.size[1]; b++) for (let a = 0; a < q.size[0]; a++) shut.add((q.z + b) * W + q.x + a);
  const open = (x, z) => x > 0 && z > 0 && x < W - 1 && z < H - 1 && [TILE.GRASS, TILE.SAND].includes(tiles[z * W + x]) && !shut.has(z * W + x);
  const round = (q, w = 1, d = 1) => { const out = []; for (let b = -1; b <= d; b++) for (let a = -1; a <= w; a++) if ((a < 0 || b < 0 || a === w || b === d) && open(q.x + a, q.z + b)) out.push([q.x + a, q.z + b]); return out; };
  const [bench, rack, saw, house] = ['bench', 'rack', 'saw', 'house'].map((id) => boxes[RUINS.findIndex((r) => r.id === id)]), door = [[c.x + 2, c.z], [c.x, c.z + 2], [c.x + 2, c.z + 1], [c.x + 1, c.z + 2]].filter((q) => open(...q));
  const paths = [[fire, door], [fire, [[start.x, start.z]]], [fire, round(bench)], [bench, round(rack)], [fire, round(saw, ...saw.size)], [fire, round(house, ...house.size)]].map(([from, goals]) => (goals.length ? findPath(W, H, (x, z) => open(x, z) || (x === from.x && z === from.z), from.x, from.z, goals, 6000) : null) ?? []);
  const lane = new Set(); for (const p of paths) for (const [x, z] of p) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) lane.add((z + b) * W + x + a);
  const near = (x, z) => Math.hypot(x - start.x, z - start.z) < AIRY || Math.hypot(x - c.x, z - c.z) < AIRY || lane.has(z * W + x), out = { paths, lane, near }; rooms.set(land, out); return out;
}
// Is it too close for one more tree here, where one walks and builds?
export function tooClose(land, trees, x, z) {
  const r = yardRoom(land); return !!r && r.near(x, z) && (r.lane.has(z * land.W + x) || trees.some((t) => Math.hypot(t.x - x, t.z - z) < APART));
}
// Room between the trunks round the yard. Nothing is lost: what stood too close
// stands a little further into the woods instead, the same kinds and as many.
function airy(land, trees, first, seed) {
  const { W, H, tiles, region, elevTile } = land, r = yardRoom(land), reserved = poiTiles(land), rnd = mulberry32(seed ^ 0x61c3f), kept = [], moved = [];
  for (const t of [...first, ...trees.filter((q) => !first.includes(q))]) (tooClose(land, kept, t.x, t.z) ? moved : kept).push(t);
  const free = clearOf(land, Array.from({ length: W * H }, (_, i) => ({ x: i % W, z: Math.floor(i / W) })).filter(({ x, z }) => { const i = z * W + x; return x > 1 && z > 1 && x < W - 2 && z < H - 2 && tiles[i] === TILE.GRASS && !reserved.has(i) && elevTile[i] <= land.treeLine && !r.near(x, z); }));
  for (const t of moved) {
    let best = null, bs = Infinity;
    for (const q of free) { const d = Math.hypot(q.x - t.x, q.z - t.z); if (d >= bs || region[q.z * W + q.x] !== region[t.z * W + t.x]) continue; const k = d + rnd() * 5; if (k < bs && !kept.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < 1.9)) { bs = k; best = q; } }
    if (best) { t.x = best.x; t.z = best.z; } kept.push(t);
  }
  return kept.sort((a, b) => a.id - b.id);
}

// The High Valley: a long lake between mountains, fed by a river from the
// ice in the north. The far bank of the river can only be reached by bridge.
const TREE_LINE = 3.3, SNOW_LINE = 3.9;
function alpine(noise, noise2, j) {
  const start = { x: 24, z: 52 };
  const stream = [[34, -4], [j(35, 1), 5], [j(38, 1.5), 12], [j(34, 1.5), 19], [j(36, 1), 26], [34, 33]];
  const lake = { x: 31, z: 35, r: 5.2, long: 2.1 };
  const outlet = [[40, 36], [j(49, 1), 39], [j(56, 1), 45], [68, 48]];
  const pois = {
    alpine_landing: { x: 24, z: 54 },
    mountain_hut: { x: Math.round(j(14, 1)), z: Math.round(j(27, 1)) },
    glacier: { x: Math.round(stream[1][0]) - 3, z: 7 },
    old_mill: { x: Math.round(j(44, 1)), z: 40 },
    high_cairn: { x: Math.round(j(50, 1.5)), z: Math.round(j(21, 1.5)) },
  };
  const coast = (x, z) => Math.hypot((x - 32) / 31, (z - 32.5) / 31);
  const baseHeight = (x, z) => {
    const ds = Math.min(distToPolyline(x, z, stream), distToPolyline(x, z, outlet)), dl = Math.hypot((x - lake.x) / lake.long, z - lake.z) - lake.r;
    const ridge = 0.65 + 0.7 * noise2.fbm(x * 0.13 + 20, z * 0.13, 3);
    const north = 5.4 * smooth(27, 5, z) * smooth(1.2, 7.5, ds), west = 2.6 * smooth(15, 3, x) * smooth(56, 34, z);
    let h = 0.6 + noise.fbm(x * 0.08, z * 0.08, 4) * 0.8 + (north + west) * ridge * smooth(0.5, 4, dl);
    // Crests and gullies, more of them the higher it gets.
    const crag = 1 - Math.abs(noise(x * 0.34 + 7, z * 0.34) * 2 - 1), fine = noise2(x * 0.8, z * 0.8) - 0.5;
    h += smooth(1.9, 4.2, h) * ((crag - 0.55) * 3 + fine * 1.1);
    h = Math.min(h, 0.5 + 7 * smooth(0.99, 0.72, coast(x, z)));
    const flat = (p, r0, r1, v) => { const d = Math.hypot(x - p.x, z - p.z), k = smooth(r0, r1, d); h = h * k + v * (1 - k); };
    flat(start, 3, 9, 0.75); flat(pois.mountain_hut, 2, 6, 1.9); flat(pois.high_cairn, 1.6, 5, 2.6); flat(pois.glacier, 1.5, 4, 1.1);
    return h;
  };
  return { start, stream, outlet, lake, pois, baseHeight, treeLine: TREE_LINE, snowLine: SNOW_LINE };
}

// The Water Meadows: flat green land in two halves, a wide mere, ponds, and a
// river that has stopped hurrying. One hill, with stones on it.
function meadow(noise, noise2, j) {
  const start = { x: 21, z: 51 };
  const stream = [[37, -4], [j(36, 1), 5], [j(33, 1.5), 13], [j(37, 1.5), 20], [35, 27], [34, 31]];
  const lake = { x: 34, z: 31, r: 4.6, long: 1.5 };
  const outlet = [[34, 32], [35, 35], [j(31, 1), 41], [j(37, 1.5), 48], [j(35, 1), 55], [36, 70]];
  const pois = {
    meadow_landing: { x: 21, z: 53 },
    weaver_hut: { x: Math.round(j(13, 1)), z: Math.round(j(38, 1)) },
    grandmother_willow: { x: 23, z: Math.round(j(31, 1)) },
    heron_hide: { x: Math.round(j(47, 1)), z: Math.round(j(36, 1)) },
    ring_stones: { x: Math.round(j(17, 1)), z: Math.round(j(15, 1)) },
  };
  const ponds = [[j(10, 1), j(25, 1), 1.9], [j(26, 1), j(43, 1), 1.7], [j(50, 1), j(20, 1.5), 2.6], [j(46, 1), j(47, 1), 2.2], [j(27, 1), j(20, 1), 1.5]];
  const baseHeight = (x, z) => {
    let h = 0.34 + noise.fbm(x * 0.06, z * 0.06, 3) * 0.55;
    h += 1.9 * smooth(11, 1.5, Math.hypot(x - pois.ring_stones.x, z - pois.ring_stones.z)) + 0.5 * smooth(9, 2, Math.hypot(x - 51, z - 29));
    const flat = (p, r0, r1, v) => { const d = Math.hypot(x - p.x, z - p.z), k = smooth(r0, r1, d); h = h * k + v * (1 - k); };
    flat(start, 3, 8, 0.6); flat(pois.weaver_hut, 2, 5, 0.6); flat(pois.grandmother_willow, 2, 5, 0.6); flat(pois.heron_hide, 2, 5, 0.65);
    return h;
  };
  return { start, stream, outlet, lake, pois, ponds, baseHeight, soft: true };
}

// Turn a composition into tiles, heights and regions.
// `ponds`: [x, z, radius]; `soft`: green banks, with sand only by the sea.
function carve({ lay = 1, seed, place, noise, noise2, start, stream, outlet, lake, pois, baseHeight, pool = null, ponds = [], soft = false, treeLine = Infinity, snowLine = Infinity }) {
  const tiles = new Uint8Array(W * H);
  const isWater = new Uint8Array(W * H);
  const moisture = new Float32Array(W * H);
  const elevTile = new Float32Array(W * H);
  const islandMask = (x, z) => {
    const dx = (x - 32) / 31, dz = (z - 32.5) / 31;
    const d = Math.hypot(dx, dz) + (noise2(x * 0.15, z * 0.15) - 0.5) * 0.18;
    return d; // > 1 is sea
  };

  // --- Tile classification
  for (let z = 0; z < H; z++) {
    for (let x = 0; x < W; x++) {
      const cx = x + 0.5, cz = z + 0.5, i = z * W + x;
      let water = false;
      if (islandMask(cx, cz) > 0.97) water = true;
      if (distToPolyline(cx, cz, stream) < 0.62 + 0.2 * noise(cx * 0.3, cz * 0.3)) water = true;
      if (distToPolyline(cx, cz, outlet) < 1.0) water = true;
      if (Math.hypot((cx - lake.x) / (lake.long ?? 1), (cz - lake.z) * 1.15) < lake.r + (noise(cx * 0.25, cz * 0.25) - 0.5) * 2.2) water = true;
      if (pool && Math.hypot(cx - pool.x - 2.5, cz - pool.z - 0.5) < 1.6) water = true;
      for (const [px, pz, r] of ponds) if (Math.hypot(cx - px, (cz - pz) * 1.2) < r + (noise(cx * 0.4, cz * 0.4) - 0.5) * 1.4) water = true;
      isWater[i] = water ? 1 : 0;
      const ds = distToPolyline(cx, cz, stream);
      moisture[i] = Math.min(1, Math.max(0, 0.25 + noise2.fbm(cx * 0.08 + 40, cz * 0.08, 3) * 0.6 + 0.5 * smooth(8, 1, ds) + 0.4 * smooth(10, 3, Math.hypot(cx - lake.x, cz - lake.z) - lake.r)));
      elevTile[i] = baseHeight(cx, cz);
    }
  }
  // A narrow river can step from corner to corner, and then it is no river at
  // all: you could walk through. (The first two places keep the ground they
  // have, so that saved worlds stay as they are.)
  if (soft) for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) {
    const i = z * W + x;
    if (isWater[i] && isWater[i + W + 1] && !isWater[i + 1] && !isWater[i + W]) isWater[i + 1] = 1;
    if (isWater[i] && isWater[i + W - 1] && !isWater[i - 1] && !isWater[i + W]) isWater[i - 1] = 1;
  }

  // --- Vertex heights: base height, pulled down beside water to form banks.
  const VW = W + 1;
  const heights = new Float32Array(VW * (H + 1));
  const waterAt = (x, z) => (x < 0 || z < 0 || x >= W || z >= H) ? 1 : isWater[z * W + x];
  for (let z = 0; z <= H; z++) {
    for (let x = 0; x <= VW - 1; x++) {
      const adj = waterAt(x - 1, z - 1) + waterAt(x, z - 1) + waterAt(x - 1, z) + waterAt(x, z);
      let h = baseHeight(x, z);
      if (adj === 4) h = -0.7 - 0.4 * noise(x * 0.4, z * 0.4);
      else if (adj > 0) h = -0.28 + 0.08 * (4 - adj);
      heights[z * VW + x] = h;
    }
  }

  // The landing lies on the shore, straight south of where you step ashore.
  const landing = pois[PLACE_BY_ID[place]?.landing];
  if (landing) { const p = landing; p.z = start.z; while (!waterAt(p.x, p.z + 1)) p.z++; }

  // --- Surface type
  for (let z = 0; z < H; z++) {
    for (let x = 0; x < W; x++) {
      const i = z * W + x;
      if (isWater[i]) { tiles[i] = TILE.WATER; continue; }
      let nearWater = false;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (waterAt(x + dx, z + dz)) nearWater = true;
      const hs = [heights[z * VW + x], heights[z * VW + x + 1], heights[(z + 1) * VW + x], heights[(z + 1) * VW + x + 1]];
      const slope = Math.max(...hs) - Math.min(...hs);
      if (nearWater && elevTile[i] < 1.6 && (!soft || islandMask(x + 0.5, z + 0.5) > 0.86 || noise(x * 0.5, z * 0.5) > 0.66)) tiles[i] = TILE.SAND;
      else if (slope > 0.95 || (elevTile[i] > 2.6 && noise(x * 0.3, z * 0.3) > 0.55)) tiles[i] = TILE.ROCK;
      else tiles[i] = TILE.GRASS;
    }
  }

  // --- Regions: flood fill over land from the start meadow. Everything that
  // cannot be reached on foot is the Misty Grove (reached by bridge).
  const region = new Uint8Array(W * H).fill(1);
  const queue = [start.z * W + start.x];
  region[queue[0]] = 0;
  while (queue.length) {
    const i = queue.pop();
    const x = i % W, z = (i / W) | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
      const ni = nz * W + nx;
      if (region[ni] === 0 || isWater[ni]) continue;
      region[ni] = 0; queue.push(ni);
    }
  }
  for (let i = 0; i < W * H; i++) if (isWater[i]) region[i] = 2;

  // Make sure every point of interest stands on dry land.
  for (const p of Object.values(pois)) {
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const i = (p.z + dz) * W + (p.x + dx);
      if (tiles[i] === TILE.WATER || tiles[i] === TILE.ROCK) { if (!(dx === 0 && dz === 0) && tiles[i] === TILE.WATER) continue; tiles[i] = TILE.GRASS; isWater[i] = 0; }
    }
  }

  return { W, H, seed, place, lay, treeLine, snowLine, heights, tiles, region, moisture, elevTile, start, stream, lake, pois, ponds, sea: (x, z) => islandMask(x, z) > 0.94 };
}

// Height at any world position (bilinear over vertex heights).
export function heightAt(terrain, x, z) {
  const VW = terrain.W + 1;
  const cx = Math.min(terrain.W - 0.001, Math.max(0, x));
  const cz = Math.min(terrain.H - 0.001, Math.max(0, z));
  const x0 = Math.floor(cx), z0 = Math.floor(cz);
  const fx = cx - x0, fz = cz - z0;
  const h = terrain.heights;
  const a = h[z0 * VW + x0], b = h[z0 * VW + x0 + 1], c = h[(z0 + 1) * VW + x0], d = h[(z0 + 1) * VW + x0 + 1];
  return (a * (1 - fx) + b * fx) * (1 - fz) + (c * (1 - fx) + d * fx) * fz;
}

// Tiles reserved for landmarks (no trees, no building).
export function poiTiles(terrain) {
  const set = new Set();
  for (const [id, p] of Object.entries(terrain.pois)) {
    const r = id === 'elder_oak' ? 1 : id === 'mist_pool' ? 1 : 1;
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) set.add((p.z + dz) * terrain.W + (p.x + dx));
  }
  return set;
}

// Initial forest population for a new world.
export function generateTrees(terrain, worldSeed) {
  const seed = worldSeed ^ (PLACE_BY_ID[terrain.place]?.seed ?? 0), high = terrain.place === 'alpine', wet = terrain.place === 'meadow';
  const rnd = mulberry32(seed ^ 0x2545f491);
  const noise = makeNoise(seed ^ 0x7f4a7c15);
  const { W, H, tiles, region, moisture, elevTile, start } = terrain;
  const reserved = poiTiles(terrain);
  const trees = [];
  let id = 1;
  const maxElev = 3.6;

  for (let z = 1; z < H - 1; z++) {
    for (let x = 1; x < W - 1; x++) {
      const i = z * W + x;
      if (tiles[i] !== TILE.GRASS && tiles[i] !== TILE.SAND) continue;
      if (reserved.has(i) || elevTile[i] > terrain.treeLine) continue;
      if (Math.hypot(x - start.x, z - start.z) < 4.2) continue;
      if (terrain.lay >= 2 && Math.hypot(x - terrain.pois.old_cabin?.x - 0.4, z - terrain.pois.old_cabin?.z - 0.4) < 3.4) continue; // Ember kept a yard
      const grove = region[i] === 1;
      const density = noise.fbm(x * 0.11, z * 0.11, 3);
      const meadow = !high && !wet && Math.hypot(x - 26, z - 34) < 9 ? 0.55 : 1; // open meadow around the elder oak
      const p = (high ? 0.42 : wet ? 0.24 : grove ? 0.34 : 0.25) * smooth(high ? 0.36 : 0.3, 0.62, density) * meadow * (tiles[i] === TILE.SAND ? 0.35 : 1);
      if (!rnd.chance(p)) continue;

      const elev = Math.min(1, elevTile[i] / maxElev), moist = moisture[i];
      // Weighted pick: regional base weight x habitat fit.
      const hill = wet && Math.hypot(x - terrain.pois.ring_stones.x, z - terrain.pois.ring_stones.z) < 9;
      const base = wet ? { willow: hill ? 0.1 : 1, birch: 0.35, cherry: hill ? 2.2 : 0.3, oak: 0.12, pine: 0.05 } : high ? { spruce: 1.5, pine: 0.35, birch: 0.3 } : grove ? { birch: 0.8, cedar: 0.6, silverwood: 0.32, pine: 0.2, oak: 0.1 } : { pine: 1.0, birch: 0.6, oak: 0.5 * (meadow < 1 ? 2 : 1), cedar: 0.35 };
      const fit = (lo, hi, v) => (v >= lo && v <= hi ? 1 : Math.max(0.08, 1 - Math.min(Math.abs(v - lo), Math.abs(v - hi)) * 3));
      const weights = SLICE_SPECIES.map((s) => (base[s.id] || 0) * fit(...s.habitat.elev, elev) * fit(...s.habitat.moist, moist));
      const total = weights.reduce((a, b) => a + b, 0);
      let pick = rnd() * total, best = null, bestScore = total;
      for (let k = 0; k < weights.length; k++) { pick -= weights[k]; if (pick <= 0) { best = SLICE_SPECIES[k]; break; } }
      if (!best || bestScore <= 0.02) continue;
      const roll = rnd();
      const stage = roll < 0.84 ? STAGE_MATURE : roll < 0.95 ? STAGE_YOUNG : STAGE_SAPLING;
      const ancient = stage === STAGE_MATURE && rnd.chance(best.id === 'silverwood' ? 0.06 : 0.018);
      trees.push(makeTree(id++, best.id, x, z, ancient ? STAGE_ANCIENT : stage, rnd));
    }
  }

  // Guarantee a healthy presence of each slice species.
  const ensure = (sp, n, inGrove) => {
    let have = trees.filter((t) => t.sp === sp && (region[t.z * W + t.x] === 1) === inGrove).length;
    let guard = 0;
    while (have < n && guard++ < 4000) {
      const x = rnd.int(2, W - 3), z = rnd.int(2, H - 3), i = z * W + x;
      if (tiles[i] !== TILE.GRASS || reserved.has(i) || elevTile[i] > terrain.treeLine || (region[i] === 1) !== inGrove) continue;
      if (Math.hypot(x - start.x, z - start.z) < 4.2) continue;
      if (trees.some((t) => t.x === x && t.z === z)) continue;
      trees.push(makeTree(id++, sp, x, z, STAGE_MATURE, rnd)); have++;
    }
  };
  if (high) { ensure('spruce', 60, false); ensure('pine', 10, false); ensure('birch', 10, false); ensure('spruce', 10, true); return { trees, nextId: id }; }
  if (wet) { ensure('willow', 55, false); ensure('cherry', 22, false); ensure('birch', 16, false); ensure('oak', 5, false); ensure('pine', 5, false); ensure('willow', 18, true); ensure('cherry', 8, true); return { trees, nextId: id }; }
  ensure('pine', 22, false); ensure('birch', 16, false); ensure('oak', 10, false); ensure('cedar', 8, false);
  ensure('silverwood', 8, true); ensure('birch', 6, true); ensure('cedar', 5, true);

  // A few pines and birches close to the start so the first minute is generous.
  const near = [[-5, -1], [-4, 3], [5, 2], [4, -3], [-2, 5], [1, -5], [6, -1]];
  const first = [];
  near.forEach(([dx, dz], k) => {
    const x = start.x + dx, z = start.z + dz, i = z * W + x;
    if (tiles[i] === TILE.WATER || trees.some((t) => t.x === x && t.z === z)) return;
    first.push(makeTree(id++, k % 3 === 2 ? 'birch' : 'pine', x, z, STAGE_MATURE, rnd)); trees.push(first.at(-1));
  });
  return { trees: terrain.yard ? airy(terrain, clearOf(terrain, trees), first.filter((t) => clearOf(terrain, [t]).length), seed) : trees, nextId: id };
}
// What stands in the old yard has grown over it, not up through it, and one
// can see it from where one usually looks (the south-east).
function clearOf({ yard }, trees) {
  const at = [{ ...yard.fire, size: [1, 1], r: 2 }, ...RUINS.map((r) => ({ ...yard[r.id], size: r.size, r: 1 }))];
  return trees.filter((t) => !at.some((q) => t.x >= q.x - q.r && t.x < q.x + q.size[0] + q.r + 1 && t.z >= q.z - q.r && t.z < q.z + q.size[1] + q.r + 1));
}

export function makeTree(id, sp, x, z, stage, rnd = Math.random) {
  const r = typeof rnd === 'function' ? rnd : Math.random;
  const s = SPECIES_BY_ID[sp];
  return {
    id, sp, x, z, stage,
    g: stage >= STAGE_MATURE ? 1 : r() * 0.8, // progress within the current stage
    age: stage >= STAGE_MATURE ? s.growSec * (1 + r()) : 0,
    scale: +(0.85 + r() * 0.32).toFixed(3),
    rot: +(r() * Math.PI * 2).toFixed(3),
    variant: Math.floor(r() * 3),
    planted: false,
    stump: 0,
  };
}
