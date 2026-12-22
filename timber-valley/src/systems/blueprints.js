// Blueprints: a whole free-build house as one thing to place, keep and share.
// Pure rules; no DOM or rendering.
//
// A blueprint is { name, w, d, pieces: [{ m, x, z, side?, dir?, lv, mat }] }
// with x, z counted from its north-west corner. As text (`encodePlan`) each
// piece takes five characters, so a cottage fits in a message. Text from
// elsewhere is never trusted: `decodePlan` checks every value and that the
// house would stand.
import { BUILDING_BY_ID } from '../data/buildings.js';
import { HOUSE_PLANS } from '../data/plans.js';
import { TILE } from '../core/worldgen.js';
import { ModuleIndex, canonEdge, isFurniture, keyOf, supported, touchedTiles } from './modules.js';
import { hasAll, removeItems, addXp, isKnown, discover } from './progress.js';
import { maxWallLevel, moduleCost } from './perks.js';

export const MAX_PLANS = 12, MAX_SIZE = 24, MAX_PIECES = 500, NAME_LENGTH = 40;
// Shared codes depend on these orders: only ever add at the end.
const PIECES = ['m_floor', 'm_wall', 'm_window', 'm_door', 'm_roof', 'm_stairs', 'm_rail', 'f_table', 'f_chair', 'f_bed', 'f_shelf', 'f_lamp', 'f_rug', 'f_stove'];
const WOODS = ['pine', 'birch', 'oak', 'cedar', 'silverwood', 'spruce', 'willow', 'cherry'];
const TURNS = new Set(['roof', 'stairs', 'furniture']); // pieces that face a way
const isEdge = (m) => BUILDING_BY_ID[m.m].module === 'edge';

// The corner points a piece reaches; pieces that share one belong together.
function corners(m) {
  if (!isEdge(m)) return [[m.x, m.z], [m.x + 1, m.z], [m.x, m.z + 1], [m.x + 1, m.z + 1]];
  return m.side === 0 ? [[m.x, m.z], [m.x + 1, m.z]] : [[m.x, m.z], [m.x, m.z + 1]];
}
export function houseOf(state, piece) {
  const at = new Map();
  for (const m of state.modules) for (const c of corners(m)) { const k = c.join(); if (!at.has(k)) at.set(k, []); at.get(k).push(m); }
  const house = new Set([piece]), queue = [piece];
  while (queue.length) for (const c of corners(queue.pop())) for (const m of at.get(c.join()) ?? []) if (!house.has(m)) { house.add(m); queue.push(m); }
  return [...house];
}

// Moves the pieces to the origin and puts them in a fixed order.
function normalise(name, list) {
  const pts = list.flatMap(corners);
  const x0 = Math.min(...pts.map((p) => p[0])), z0 = Math.min(...pts.map((p) => p[1]));
  const pieces = list.map((m) => {
    const p = { m: m.m, x: m.x - x0, z: m.z - z0, lv: m.lv, mat: m.mat };
    if (isEdge(m)) p.side = m.side; else if (TURNS.has(BUILDING_BY_ID[m.m].role)) p.dir = m.dir ?? 0;
    return p;
  }).sort((a, b) => a.lv - b.lv || PIECES.indexOf(a.m) - PIECES.indexOf(b.m) || a.z - b.z || a.x - b.x || (a.side ?? 0) - (b.side ?? 0));
  return { name, w: Math.max(...pts.map((p) => p[0])) - x0, d: Math.max(...pts.map((p) => p[1])) - z0, pieces };
}
export const drawPlan = (state, piece, name = 'House') => normalise(cleanName(name), houseOf(state, piece));
const cleanName = (s) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069]/g, '').trim().slice(0, NAME_LENGTH) || 'House';

// Quarter turns clockwise, seen from above.
export function turnPlan(plan, turns) {
  let p = plan;
  for (let i = 0; i < ((turns % 4) + 4) % 4; i++) {
    const d = p.d;
    p = normalise(p.name, p.pieces.map((m) => {
      const x = d - 1 - m.z, z = m.x;
      if (isEdge(m)) return { ...m, ...canonEdge(x, z, (m.side + 1) % 4) };
      return { ...m, x, z, ...(m.dir === undefined ? {} : { dir: (m.dir + 1) % 4 }) };
    }));
  }
  return p;
}
export const inWood = (plan, mat) => (mat ? { ...plan, pieces: plan.pieces.map((m) => ({ ...m, mat })) } : plan);

// --- As text
const b36 = (n) => n.toString(36);
const check = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1296; return b36(h).padStart(2, '0'); };
export function encodePlan(plan) {
  const body = plan.pieces.map((m) => b36(PIECES.indexOf(m.m)) + b36(m.x) + b36(m.z) + b36(m.lv * 4 + (m.side ?? m.dir ?? 0)) + b36(WOODS.indexOf(m.mat))).join('');
  const text = `${encodeURIComponent(plan.name).replace(/\./g, '%2E')}.${body}`;
  return `TV1.${text}.${check(text)}`;
}
// Returns { ok, plan } or { ok: false, reason }.
export function decodePlan(code) {
  const bad = (reason) => ({ ok: false, reason });
  // Messages may wrap a long code over several lines.
  const parts = String(code ?? '').replace(/\s+/g, '').split('.');
  if (parts[0] !== 'TV1' || parts.length !== 4) return bad('That doesn’t look like a house plan');
  const [, name, body, sum] = parts;
  if (check(`${name}.${body}`) !== sum || !body || body.length % 5 || !/^[0-9a-z]+$/.test(body)) return bad('Part of the code is missing');
  if (body.length / 5 > MAX_PIECES) return bad('That house is too big for the vale');
  const pieces = [];
  for (let i = 0; i < body.length; i += 5) {
    const [m, x, z, where, mat] = [...body.slice(i, i + 5)].map((c) => parseInt(c, 36));
    const def = BUILDING_BY_ID[PIECES[m]];
    if (!def || !WOODS[mat] || !def.slot.options.includes(WOODS[mat])) return bad('This plan is from a newer version');
    const p = { m: def.id, x, z, lv: where >> 2, mat: WOODS[mat] }, r = where & 3;
    if (def.module === 'edge') { if (r !== 0 && r !== 3) return bad('Part of the code is wrong'); p.side = r; } else if (TURNS.has(def.role)) p.dir = r;
    pieces.push(p);
  }
  let title; try { title = decodeURIComponent(name); } catch { title = 'House'; }
  const plan = normalise(cleanName(title), pieces);
  if (plan.w > MAX_SIZE || plan.d > MAX_SIZE) return bad('That house is too big for the vale');
  if (!stands(plan)) return bad('That house wouldn’t stand');
  return { ok: true, plan };
}
// One piece per place, and every piece held up by the others.
function stands(plan) {
  if (new Set(plan.pieces.map(keyOf)).size !== plan.pieces.length) return false;
  const ix = ModuleIndex.build(1000, plan.pieces);
  return plan.pieces.every((m) => supported(ix, m) && !(!isEdge(m) && m.lv > 0 && ix.stairsAt(m.x, m.z, m.lv - 1)));
}

// --- The plans that come with the game
const SIDE = { n: 0, e: 1, s: 2, w: 3 };
function fromSketch(def) {
  const list = [], put = (m, x, z, lv, extra) => list.push({ m, x, z, lv, mat: 'pine', ...extra });
  const has = (arr, side, i) => arr?.some(([s, k]) => s === side && k === i);
  for (let lv = 0; lv < def.storeys; lv++) {
    for (let z = 0; z < def.d; z++) for (let x = 0; x < def.w; x++) if (!(lv > 0 && def.stairs?.[0] === x && def.stairs[1] === z) && !(lv === 0 && def.stairs?.[0] === x && def.stairs[1] === z)) put('m_floor', x, z, lv);
    for (const side of 'nesw') {
      const along = side === 'n' || side === 's';
      for (let i = 0; i < (along ? def.w : def.d); i++) {
        const [x, z] = along ? [i, side === 'n' ? 0 : def.d - 1] : [side === 'w' ? 0 : def.w - 1, i];
        put(lv === 0 && has(def.doors, side, i) ? 'm_door' : has(def.windows, side, i) ? 'm_window' : 'm_wall', 0, 0, lv, canonEdge(x, z, SIDE[side]));
      }
    }
  }
  if (def.stairs) put('m_stairs', def.stairs[0], def.stairs[1], 0, { dir: def.stairs[2] });
  for (let x = 0; x < def.w; x++) { put('m_roof', x, 0, def.storeys, { dir: 0 }); put('m_roof', x, def.d - 1, def.storeys, { dir: 2 }); }
  for (const x of def.deck ?? []) {
    put('m_floor', x, def.d, 0);
    if (!has(def.doors, 's', x)) put('m_rail', 0, 0, 0, canonEdge(x, def.d, 2));
    if (!def.deck.includes(x - 1)) put('m_rail', 0, 0, 0, canonEdge(x, def.d, 3));
    if (!def.deck.includes(x + 1)) put('m_rail', 0, 0, 0, canonEdge(x, def.d, 1));
  }
  for (const [m, x, z, dir, mat] of def.things ?? []) put(m, x, z, 0, { dir, ...(mat ? { mat } : {}) });
  return normalise(def.name, list);
}
export const READY_PLANS = HOUSE_PLANS.map((def) => ({ id: def.id, desc: def.desc, plan: fromSketch(def) }));

// --- Keeping them
export function keepPlan(game, plan) {
  const s = game.state, code = encodePlan(plan);
  if (s.plans.some((p) => p.code === code)) return { ok: false, reason: 'You already have this plan' };
  if (s.plans.length >= MAX_PLANS) return { ok: false, reason: `You can keep ${MAX_PLANS} plans. Let one go first.` };
  s.plans.push({ code });
  return { ok: true };
}

// --- Building one
export function planCost(state, plan) {
  const cost = {};
  for (const m of plan.pieces) for (const [k, n] of Object.entries(moduleCost(state, BUILDING_BY_ID[m.m], m.mat).cost)) cost[k] = (cost[k] || 0) + n;
  return cost;
}
// Whether the house can stand with its north-west corner on tile (x, z).
// Returns { ok, reason, pieces, y }.
export function planHouse(game, plan, x, z) {
  const t = game.terrain, ground = new Map();
  const pieces = plan.pieces.map((m) => ({ ...m, x: m.x + x, z: m.z + z }));
  let hi = -Infinity, lo = Infinity;
  for (const m of pieces) if (m.lv === 0) for (const [tx, tz] of touchedTiles(m)) ground.set(tz * t.W + tx, [tx, tz]);
  for (const m of pieces) for (const [cx, cz] of corners(m)) { const h = game.heightAt(cx, cz); hi = Math.max(hi, h); lo = Math.min(lo, h); }
  const y = Math.round((hi + 0.02) * 100) / 100;
  const no = (reason) => ({ ok: false, reason, pieces, y });
  for (const [i, [tx, tz]] of ground) {
    if (tx < 1 || tz < 1 || tx >= t.W - 1 || tz >= t.H - 1) return no('Too close to the edge of the vale');
    if (t.tiles[i] === TILE.WATER) return no('Needs dry ground');
    if (game.reserved.has(i)) return no('A landmark stands here');
    if (game.index.buildings.has(i) || game.modules.tiles.has(i)) return no('Something is already built here');
    const tree = game.index.trees.get(i);
    if (tree) return no(tree.stump ? 'Clear the stumps first' : 'Trees are in the way');
    if (game.heightAt(tx + 0.5, tz + 0.5) > y + 0.35) return no('The ground rises too steeply here');
  }
  if (hi - lo > 1.2) return no('The ground is too uneven here');
  const top = maxWallLevel(game.state);
  if (pieces.some((m) => m.lv > (['m_floor', 'm_roof'].includes(m.m) ? top + 1 : top))) return no('Too tall for you yet. Architecture 5 adds a storey');
  if (pieces.some((m) => !isFurniture(m) && !isKnown(game.state, BUILDING_BY_ID[m.m]))) return no('Not yet discovered');
  return { ok: true, pieces, y };
}
export function buildHouse(game, plan, x, z) {
  const site = planHouse(game, plan, x, z);
  if (!site.ok) return site;
  const s = game.state, cost = planCost(s, plan);
  if (!hasAll(s, cost)) return { ok: false, reason: 'Not enough materials' };
  const made = site.pieces.map((p) => {
    const def = BUILDING_BY_ID[p.m], { saved } = moduleCost(s, def, p.mat);
    return { def, m: { id: s.nextId++, ...p, y: site.y, day: s.time.day, ...(saved ? { saved } : {}) } };
  });
  removeItems(game, cost);
  let xp = 0;
  for (const { def, m } of made) { s.modules.push(m); game.modules.add(m); s.stats.built[m.m] = (s.stats.built[m.m] || 0) + 1; xp += def.xp; }
  addXp(game, 'architecture', xp);
  discover(game, 'freebuild', { title: 'Free building', kind: 'building', xp: 8 });
  game.emit('houseBuilt', { modules: made.map((e) => e.m), plan });
  return { ok: true, modules: made.map((e) => e.m) };
}
