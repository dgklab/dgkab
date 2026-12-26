// Two good hands: what Tobben does all day, once there is a bridge. You choose
// one of three jobs, and may choose again whenever you like; he finishes what
// he has in hand first. A tree you have marked always goes before the job.
//
// On his own he never touches a tree with a ribbon, one you planted, one you
// are waiting for, a golden one, the last two of a kind, or the last two
// ancient trees. One ancient tree in five minutes of play, and none while the
// game is closed (docs/DESIGN.md, “Two good hands”).
//
// In state.across: job, clock, old, got: { item: n }, set, basket: { item: n }.
// Pure: no DOM.
import { onStones } from './oldyard.js';
import { ITEM_BY_ID } from '../data/items.js';
import { SPECIES, STAGE_MATURE, STAGE_YOUNG, STAGE_ANCIENT } from '../data/species.js';
import { LEAVE } from '../data/across.js';
import { BASKET, EVERY, HANDFUL, JOB_BY_ID, LEAVE_OLD, OLD_A_DAY, SEEDS_LEFT, SET_A_DAY } from '../data/hands.js';
import { canFell, canPlant, plantFor } from './forest.js';
import { costOfGoal } from './guide.js';
import { rawFor } from './sources.js';

const USUAL = { bark: 4, branch: 4, resin: 2 }, KINDS = Object.keys(USUAL), ROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
const sum = (o) => Object.values(o ?? {}).reduce((a, b) => a + b, 0), int = (v, most) => (Number.isFinite(v) && v > 0 ? Math.min(most, Math.floor(v)) : 0);
const things = (o) => { const out = {}; if (o && typeof o === 'object') for (const k of KINDS) if (int(o[k], BASKET)) out[k] = int(o[k], BASKET); return out; };
// A world from before there was a choice goes on as it was: he fells.
export function readHands(o) {
  const job = Object.hasOwn(JOB_BY_ID, String(o.job)) ? o.job : o.over && !('job' in o) ? 'fell' : null, basket = things(o.basket);
  return { job, clock: int(o.clock, EVERY), old: int(o.old, 99), got: things(o.got), set: int(o.set, 99), ...(sum(basket) ? { basket } : {}) };
}
export function newDay(a) { a.old = 0; a.got = {}; a.set = 0; }
export function setJob(game, id) { const a = game.state.across; if (!a?.over || !Object.hasOwn(JOB_BY_ID, String(id))) return false; a.job = id; return true; }

// --- Felling
const standing = (s) => s.trees.filter((t) => !t.stump && t.stage >= STAGE_MATURE);
export const mayTake = (game, t) => t.stage === STAGE_ANCIENT && !t.stump && !t.kept && !t.planted && !t.wait && !t.golden && game.glory?.tree !== t && !game.chop.has(t.id) && canFell(game.state, t).ok;
// The ancient trees he may see to without being asked for each.
export function oldOnes(game) {
  const s = game.state, all = standing(s), of = {}; for (const t of all) of[t.sp] = (of[t.sp] || 0) + 1;
  return all.filter((t) => t.stage === STAGE_ANCIENT).length > LEAVE_OLD ? all.filter((t) => mayTake(game, t) && of[t.sp] > LEAVE) : [];
}
export const mayFellOld = (a) => !(a.clock > 0) && (a.old || 0) < OLD_A_DAY;

// --- Gathering
// What the goal you are at still wants from the woods, of what he picks up.
export function wantedNow(game) {
  const s = game.state, id = game.aim?.()?.id, c = id ? costOfGoal(game, id) : null, left = { ...s.inventory }, out = {};
  for (const [k, n] of Object.entries(c?.cost ?? {})) rawFor(s, k, n, left, out); return things(out);
}
export function handful(game) {
  const a = game.state.across, got = a.got ?? {}, room = Math.min(HANDFUL, BASKET - sum(got)), out = {}; if (room <= 0) return null;
  const put = (k) => { out[k] = (out[k] || 0) + 1; }, need = wantedNow(game);
  for (const k of KINDS) while (sum(out) < room && (need[k] || 0) > (out[k] || 0)) put(k);
  while (sum(out) < room) { const k = [...KINDS].sort((p, q) => ((got[p] || 0) + (out[p] || 0)) / USUAL[p] - ((got[q] || 0) + (out[q] || 0)) / USUAL[q])[0]; put(k); }
  return out;
}

// --- Planting
const seedsOf = (s) => SPECIES.map((q) => [q.id, (s.inventory[`${q.id}_seed`] || 0) - SEEDS_LEFT]).filter((e) => e[1] > 0).sort((a, b) => b[1] - a[1]);
const roomy = (game, x, z) => { let n = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const t = game.index.trees.get((z + b) * game.terrain.W + x + a); if (!t || t.stump) continue; if (Math.abs(a) < 2 && Math.abs(b) < 2) return false; if (t.stage >= STAGE_YOUNG) n++; } return n < 5; };
// A place for a seedling: by a stump first, else at the edge of what is open.
export function placeFor(game, v) {
  const s = game.state, st = game.terrain.start, near = (x, z) => Math.hypot(x - v.x, z - v.z), ok = (x, z) => canPlant(game, x, z).ok && !onStones(game, x, z) && game.walkable(x, z) && !game.modules?.touches(x, z) && roomy(game, x, z) && Math.hypot(x - st.x, z - st.z) > 4 && !s.buildings.some((b) => Math.hypot(b.x - x, b.z - z) < 3);
  const cut = s.trees.filter((t) => t.stump && near(t.x, t.z) < 40).sort((a, b) => near(a.x, a.z) - near(b.x, b.z)).slice(0, 8);
  for (const t of cut) for (const [a, b] of ROUND) if (ok(t.x + a, t.z + b)) return [t.x + a, t.z + b];
  for (let i = 0; i < 60; i++) { const r = 6 + game.rnd() * 12, w = game.rnd() * Math.PI * 2, x = Math.round(st.x + Math.cos(w) * r), z = Math.round(st.z + Math.sin(w) * r); if (ok(x, z)) return [x, z]; }
  return null;
}

// What to do next, from where he is: { at, spots, pose, secs, job, … } or null.
export function nextTask(game, v) {
  const s = game.state, a = s.across; if (!a?.over) return null;
  const walk = (x, z) => ROUND.map(([p, q]) => [x + p, z + q]).filter((q) => game.walkable(...q));
  if (a.job === 'gather') {
    const has = handful(game); if (!has) return null; const c = game.terrain.start;
    const near = s.trees.filter((t) => !t.stump && t.stage >= STAGE_MATURE && Math.hypot(t.x - c.x, t.z - c.z) < 18); if (!near.length) return null;
    const t = game.rnd.pick(near), spots = walk(t.x, t.z); return spots.length ? { job: 'gather', at: [t.x + 0.5, t.z + 0.5], spots, pose: 'hands', secs: 9 } : null;
  }
  if (a.job === 'plant') {
    const seed = (a.set || 0) < SET_A_DAY ? seedsOf(s)[0] : null, at = seed && placeFor(game, v); if (!at) return null;
    const spots = walk(...at); return spots.length ? { job: 'plant', at: [at[0] + 0.5, at[1] + 0.5], spots, pose: 'hands', secs: 7, sp: seed[0], tile: at } : null;
  }
  return null;
}
// It is done. Returns true if there is something to carry home.
export function finish(game, task) {
  const s = game.state, a = s.across; if (!a) return false;
  if (task.job === 'gather') { const has = handful(game); if (!has) return false; a.basket = has; a.got ??= {}; for (const [k, n] of Object.entries(has)) a.got[k] = (a.got[k] || 0) + n; return true; }
  const id = `${task.sp}_seed`, tree = (s.inventory[id] || 0) > SEEDS_LEFT ? plantFor(game, task.sp, ...task.tile) : null; if (!tree) return false;
  delete tree.planted; // part of the wood, not one of your own: it may grow old, give way, and be felled
  s.inventory[id]--; a.set = (a.set || 0) + 1; game.emit('inventory', {}); game.emit('setOut', { tree }); return false;
}

// Nothing to do in the job he has: worth saying, with something else to choose.
export function idle(game) {
  const a = game.state.across; if (!a?.over) return false;
  return a.job === 'fell' ? !oldOnes(game).length && !(a.n > 0) && !a.load : a.job === 'plant' ? !(a.set > 0) && !seedsOf(game.state).length : false;
}
const few = (n) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? n;
// The day in one line, or null when there is nothing to tell.
export function dayLine(s) { const out = s.across ? didList(s.across) : []; return out.length ? `Tobben today: ${out.join(', ')}` : null; }
export function didList(a) {
  const out = [];
  if (a.n) out.push(`${few(a.n)} ${a.old >= a.n ? 'old ' : ''}tree${a.n > 1 ? 's' : ''} felled`);
  if (sum(a.got)) out.push(Object.entries(a.got).map(([k, n]) => `${n} ${n > 1 && k === 'branch' ? 'branches' : ITEM_BY_ID[k].name.toLowerCase()}`).join(', '));
  if (a.set) out.push(`${few(a.set)} planted`);
  return out;
}
