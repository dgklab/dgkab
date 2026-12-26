// Visiting: a valley as text, to walk about in but not to change. Pure.
//
// An invitation holds what can be seen of the valley you are in: the lie of
// the land (its seed), the trees, everything built, healed places, the hour
// and the forester's looks. Nothing about what is in the bag, and nothing that
// tells who or where the player is, other than the name they gave the forest.
// Text from elsewhere is never trusted: every value is checked on the way in.
import { createNewState } from '../core/state.js';
const MENDED = ['roof', 'door', 'hearth', 'lamp']; // in the order they have in a visit: new ones last
import { readMend } from './ember.js';
import { makeTree, generateTerrain, readLay, TILE, W, H } from '../core/worldgen.js';
import { STRINGS } from '../data/strings.js';
import { MOST } from '../data/brook.js';
import { readBrook } from './brook.js';
import { mulberry32 } from '../core/rng.js';
import { SPECIES } from '../data/species.js';
import { CROPS, GROW } from '../data/garden.js';
import { stageOf } from './garden.js';
import { BUILDING_BY_ID } from '../data/buildings.js';
import { SITE_BY_ID } from '../data/restoration.js';
import { PLACE_BY_ID } from '../data/places.js';
import { ITEM_BY_ID } from '../data/items.js';
import { lookOf, LOOK_KEYS } from '../data/look.js';
import { tilesOf } from './construction.js';
import { readCat } from './cat.js';
import { keyOf } from './modules.js';
import { holds, canStandOut } from './shelf.js';
import { OF_THE_PLACE, placeOf } from './travel.js';

const MAX_TEXT = 200_000, MAX_JSON = 1_500_000, MAX = { trees: W * H, buildings: 2000, modules: 8000 };

// --- The brook: the spring, then each link as tile × 4 + direction, then the chimes.
const STEP = [1, W, -1, -W];
const brookOut = (b) => [b.spring, b.links.filter(([a, c]) => STEP.includes(c - a)).map(([a, c]) => a * 4 + STEP.indexOf(c - a)), Object.entries(b.bells).flatMap(([i, n]) => [+i, n])];
// `dry`: may there be water in this tile?
function brookIn(o, dry) {
  if (!Array.isArray(o) || !int(o[0], W, W * (H - 1)) || !dry(o[0])) return null;
  const spring = o[0], links = [], on = new Set([spring]), seen = new Set(); let left = (list(o[1], MOST) ?? []).filter((n) => int(n, 0, W * H * 4 - 1)).map((n) => [n >> 2, (n >> 2) + STEP[n & 3]]);
  for (let more = true; more;) {
    more = false;
    left = left.filter(([a, c]) => {
      if (!on.has(a)) return true;
      const x = c % W, key = a < c ? `${a}-${c}` : `${c}-${a}`; if (seen.has(key) || x < 1 || x > W - 2 || c < W || c >= W * (H - 1) || Math.abs(x - a % W) > 1 || !dry(c, true)) return false;
      seen.add(key); links.push([a, c, 0]); if (dry(c)) on.add(c); more = true; return false;
    });
  }
  const bells = {}, q = list(o[2], MOST * 2) ?? []; for (let k = 0; k + 1 < q.length; k += 2) if (on.has(q[k]) && q[k] !== spring && int(q[k + 1], 0, STRINGS.length - 1)) bells[q[k]] = q[k + 1];
  return readBrook({ spring, links, bells, met: true });
}

// --- Out
const painted = (l) => l.flatMap((b, i) => (b.paint ? [i, parseInt(b.paint.slice(1), 16)] : []));
const paintIn = (a, max) => { const q = list(a, max * 2) ?? [], out = new Map(); for (let k = 0; k + 1 < q.length; k += 2) if (int(q[k + 1], 0, 0xffffff)) out.set(q[k], { paint: `#${q[k + 1].toString(16).padStart(6, '0')}` }); return out; };
export function pictureOf(state, settings) {
  const r2 = (n) => Math.round(n * 100) / 100, look = lookOf(settings);
  return {
    n: state.forestName, s: state.seed, p: placeOf(state).id, d: state.time.day, t: r2(state.time.t), w: state.weather.type,
    at: [r2(state.player.x), r2(state.player.z)], look: LOOK_KEYS.map((k) => look[k]),
    // Two numbers a tree: where it stands, and what it is.
    sp: SPECIES.map((sp) => sp.id),
    tr: state.trees.flatMap((t) => [t.z * W + t.x, SPECIES.findIndex((sp) => sp.id === t.sp) * 32 + t.stage * 4 + (t.stump ? 2 : 0) + (t.golden ? 1 : 0)]),
    b: state.buildings.map((b) => [b.type, b.x, b.z, b.rot, b.mat ?? 0, b.grade ?? 0, ...(stageOf(b) >= 0 ? [CROPS.findIndex((c) => c.id === b.crop) * 4 + stageOf(b)] : [])]),
    // Painted things, as pairs: which one in the list, and its colour.
    ...(state.buildings.some((b) => b.paint) ? { pb: painted(state.buildings) } : {}), ...(state.modules.some((b) => b.paint) ? { pm: painted(state.modules) } : {}),
    m: state.modules.map((m) => [m.m, m.x, m.z, m.lv, m.side ?? m.dir ?? 0, m.mat, m.y, ...(m.on ? [m.on] : [])]),
    si: (state.sites ?? []).map((c) => [c.id, c.x, c.z, r2(c.heal), c.done ? 1 : 0]),
    ...(state.cat && placeOf(state).id === 'vale' ? { c: [state.cat.coat, state.cat.name] } : {}),
    ...(state.brook ? { br: brookOut(state.brook) } : {}),
    ...(state.lay >= 2 ? { ly: state.lay } : {}), ...(state.mend && placeOf(state).id === 'vale' ? { em: MENDED.map((k) => state.mend[k]?.w ?? -1) } : {}),
    mw: Object.keys(state.inventory).filter((k) => state.inventory[k] > 0 && ITEM_BY_ID[k]?.tags.includes('masterwork')),
  };
}

const toText = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 4096) s += String.fromCharCode(...bytes.subarray(i, i + 4096)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const toBytes = (text) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
// Runs bytes through a (de)compressor, giving up if they swell beyond `max`.
async function pipe(bytes, stream, max = Infinity) {
  const parts = [], reader = new Blob([bytes]).stream().pipeThrough(stream).getReader(); let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((n += value.length) > max) { reader.cancel().catch(() => {}); throw new Error('too big'); }
    parts.push(value);
  }
  const out = new Uint8Array(n); n = 0;
  for (const p of parts) { out.set(p, n); n += p.length; }
  return out;
}

export async function writeInvitation(state, settings) {
  const bytes = new TextEncoder().encode(JSON.stringify(pictureOf(state, settings)));
  if (typeof CompressionStream !== 'function') return `TVV1p.${toText(bytes)}`;
  return `TVV1z.${toText(await pipe(bytes, new CompressionStream('deflate')))}`;
}

// --- In
const int = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const list = (a, max) => (Array.isArray(a) && a.length <= max ? a : null);

const plain = (t) => t.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069]/g, '');
// A state to walk about in, from a picture; null if it is not one.
export function stateFrom(pic) {
  if (!pic || typeof pic !== 'object' || !int(pic.s, -(2 ** 32), 2 ** 32) || typeof pic.p !== 'string' || !Object.hasOwn(PLACE_BY_ID, pic.p)) return null;
  const kinds = (list(pic.sp, 32) ?? []).map((id) => SPECIES.find((sp) => sp.id === id));
  const tr = list(pic.tr, MAX.trees * 2), b = list(pic.b, MAX.buildings), m = list(pic.m, MAX.modules), si = list(pic.si, 12), mw = list(pic.mw, 60);
  if (!tr || !b || !m || !si || !mw) return null;
  const name = plain(String(pic.n ?? '')).trim().slice(0, 40) || 'Stillwood Valley';
  const s = createNewState({ seed: pic.s, forestName: name }), rnd = mulberry32(pic.s ^ 0x7ee5);
  for (const k of OF_THE_PLACE) s[k] = ['sites', 'forage', 'frame', 'brook'].includes(k) ? null : [];
  s.lay = readLay(pic.ly); s.old = null; s.place = pic.p; s.playTime = 1; s.nextId = 1;
  s.time = { day: int(pic.d, 0, 1e6) ? pic.d : 0, t: pic.t >= 0 && pic.t < 1 ? +pic.t : 0.4 };
  s.weather = { type: ['clear', 'cloudy', 'rain', 'snow'].includes(pic.w) ? pic.w : 'clear', left: 240 };
  const taken = new Set(), pb = paintIn(pic.pb, MAX.buildings), pm = paintIn(pic.pm, MAX.modules);
  for (const [k, q] of b.entries()) {
    if (!Array.isArray(q)) continue; const [type, x, z, rot, mat, grade, bed] = q;
    const def = typeof type === 'string' && Object.hasOwn(BUILDING_BY_ID, type) ? BUILDING_BY_ID[type] : null;
    if (!def || def.module || !int(x, 0, W - 1) || !int(z, 0, H - 1) || !int(rot, 0, 3)) continue;
    const on = tilesOf(def, x, z, rot);
    if (on.some(([a, c]) => a >= W || c >= H || taken.has(c * W + a))) continue;
    for (const [a, c] of on) taken.add(c * W + a);
    s.buildings.push({ id: s.nextId++, type, x, z, rot, mat: def.slot ? (def.slot.options.includes(mat) ? mat : def.slot.options[0]) : null, day: 0, ...pb.get(k), ...(int(grade, 1, 2) ? { grade } : {}), ...(type === 'garden_bed' && int(bed, 0, CROPS.length * 4 - 1) ? { crop: CROPS[bed >> 2].id, grown: (bed % 4) * GROW / 3 } : {}) });
  }
  for (let i = 0; i + 1 < tr.length; i += 2) {
    const at = tr[i], v = tr[i + 1], sp = kinds[v >> 5], stage = (v >> 2) & 7;
    if (!int(at, 0, W * H - 1) || !int(v, 0, 4095) || !sp || stage > 4 || taken.has(at)) continue;
    taken.add(at);
    const t = makeTree(s.nextId++, sp.id, at % W, Math.floor(at / W), stage, rnd);
    if (v & 2) t.stump = 1;
    if (v & 1) t.golden = true;
    s.trees.push(t);
  }
  const slots = new Set();
  for (const [k, q] of m.entries()) {
    if (!Array.isArray(q)) continue; const [id, x, z, lv, r, mat, y, on] = q;
    const def = typeof id === 'string' && Object.hasOwn(BUILDING_BY_ID, id) ? BUILDING_BY_ID[id] : null;
    if (!def?.module || !int(x, 0, W - 1) || !int(z, 0, H - 1) || !int(lv, 0, 5) || !int(r, 0, 3) || !def.slot.options.includes(mat) || !(y > -5 && y < 30)) continue;
    const p = { id: s.nextId++, m: id, x, z, lv, mat, y: +y, day: 0, ...pm.get(k) };
    if (def.module === 'edge') { if (r !== 0 && r !== 3) continue; p.side = r; } else p.dir = r;
    if (holds(p) && canStandOut(on)) p.on = on;
    if (slots.has(keyOf(p))) continue;
    slots.add(keyOf(p)); s.modules.push(p);
  }
  s.sites = si.filter((c) => Array.isArray(c) && typeof c[0] === 'string' && Object.hasOwn(SITE_BY_ID, c[0]) && int(c[1], 4, W - 5) && int(c[2], 4, H - 5))
    .map(([id, x, z, heal, done]) => ({ id, x, z, heal: heal >= 0 && heal <= 1 ? +heal : 0, done: !!done }));
  for (const k of mw) if (typeof k === 'string' && Object.hasOwn(ITEM_BY_ID, k) && ITEM_BY_ID[k].tags.includes('masterwork')) s.inventory[k] = 1;
  // The cat stays when friends come. It would not dream of leaving.
  if (Array.isArray(pic.c) && pic.p === 'vale') s.cat = readCat({ coat: pic.c[0], day: 0, name: typeof pic.c[1] === 'string' ? plain(pic.c[1]) : null });
  if (Array.isArray(pic.em) && pic.p === 'vale') s.mend = readMend({ x: 0, z: 0, ...Object.fromEntries(MENDED.map((k, i) => [k, { w: pic.em[i], day: 0 }])) });
  const at = Array.isArray(pic.at) && pic.at.length === 2 && pic.at.every((n) => n >= 1 && n <= W - 2) ? pic.at.map(Number) : null;
  const look = Array.isArray(pic.look) ? pic.look : [];
  if (pic.br) { const { tiles } = generateTerrain(s.seed, s.place, s.lay); s.brook = brookIn(pic.br, (i, lake = false) => (lake || tiles[i] !== TILE.WATER) && !taken.has(i)); }
  // Who lives here, and where they were standing.
  s.host = { at, look: lookOf(Object.fromEntries(LOOK_KEYS.map((k, i) => [k, look[i]]))) };
  return s;
}

// Returns { ok, state } or { ok: false, reason }.
export async function readInvitation(code) {
  const no = (reason) => ({ ok: false, reason });
  const text = String(code ?? '').replace(/\s+/g, '');
  const kind = text.match(/^TVV1([zp])\.([\w-]+)$/);
  if (!kind) return no(/^TVV[2-9]/.test(text) ? 'This invitation is from a newer version' : 'That doesn’t look like an invitation');
  if (text.length > MAX_TEXT) return no('That invitation is too long');
  if (kind[1] === 'z' && typeof DecompressionStream !== 'function') return no('This device is too old to open invitations');
  try {
    let bytes = toBytes(kind[2]);
    if (kind[1] === 'z') bytes = await pipe(bytes, new DecompressionStream('deflate'), MAX_JSON);
    const state = stateFrom(JSON.parse(new TextDecoder().decode(bytes)));
    return state ? { ok: true, state } : no('Part of the invitation is missing');
  } catch { return no('Part of the invitation is missing'); }
}
