// Reading a tree: how old it is, how it stands, what it will give and what may
// be hidden in it. Everything said here is true. The grain belongs to the tree
// (a number made from where it grew), so what a close look tells is what the
// axe finds, and a tree left to grow really does become something else.
// Pure: no DOM.
import { SPECIES, SPECIES_BY_ID, STAGE_YOUNG, STAGE_MATURE, STAGE_ANCIENT } from '../data/species.js';
import { level } from './progress.js';

// `at` is the age, in the time it takes this kind of tree to grow up.
export const AGES = [
  { id: 'grown', name: 'Newly grown', at: 0, logs: 0, grain: 1 },
  { id: 'prime', name: 'In its prime', at: 3, logs: 1, grain: 1 },
  { id: 'old', name: 'Old', at: 7, logs: 1, grain: 1.6 },
];
const YOUNG = ['Sprout', 'Sapling', 'Young tree'];
export const CARE = 1.6;                    // what clean strikes do for the grain
export const KNOWN_AT = 4, KNOWN_BLIND = 8; // felled, after a close look, and without one
export const MASTER_KINDS = 4;              // kinds you know before you can mark for later

export const ageOf = (tree) => { const k = (tree.age || 0) / SPECIES_BY_ID[tree.sp].growSec; return AGES.findLast((a) => k >= a.at); };
export const ageName = (tree) => (tree.stage === STAGE_ANCIENT ? 'Ancient' : tree.stage < STAGE_MATURE ? YOUNG[tree.stage] : ageOf(tree).name);

// How much room it has: the trees within two steps of it.
export function crowding(game, tree) {
  const W = game.terrain.W; let n = 0;
  for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
    if (!dx && !dz) continue;
    const t = game.index.trees.get((tree.z + dz) * W + tree.x + dx);
    if (t && !t.stump && t.stage >= STAGE_YOUNG && t.x === tree.x + dx) n++;
  }
  return n;
}
export const HEALTH = [
  { id: 'thriving', name: 'Thriving', upTo: 2, grow: 1.25, says: 'It has all the light it could ask for.' },
  { id: 'healthy', name: 'Healthy', upTo: 5, grow: 1, says: 'It shares the light with its neighbours, and does well.' },
  { id: 'crowded', name: 'Crowded', upTo: Infinity, grow: 0.75, says: 'It stands too close to the others. They all grow slower for it.' },
];
export const healthOf = (n) => HEALTH.find((h) => n <= h.upTo);

// 0..1, the same for this tree for as long as it stands.
export function grainOf(state, tree) {
  let h = (state.seed ^ Math.imul(tree.id + 1, 0x9e3779b1) ^ Math.imul(tree.x * 131 + tree.z, 0x85ebca6b)) | 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 2 ** 32;
}
const grainChance = (state, tree, age) => { const fl = level(state, 'forestry'); return SPECIES_BY_ID[tree.sp].figured.chance * (1 + (fl >= 4 ? 0.5 : 0) + 0.1 * (fl - 1)) * age.grain; };
// A rare grain is only rare to somebody who has seen the common ones: the first
// few trees of all hide none. (Such a tree says 'later', which is true.)
export const FIRST_FEW = 6;
const tooSoon = (state) => Object.values(state.stats.felled).reduce((a, b) => a + b, 0) < FIRST_FEW;
export function isFigured(state, tree, cleanRatio) {
  if (tooSoon(state) && tree.stage !== STAGE_ANCIENT && !tree.golden) return false;
  return tree.stage === STAGE_ANCIENT || !!tree.golden || grainOf(state, tree) < grainChance(state, tree, ageOf(tree)) * (cleanRatio >= 0.5 ? CARE : 1);
}
// 'sure' | 'care' (clean strikes bring it out) | 'later' (if it may grow old) | 'plain'
export function signOf(state, tree) {
  if (tree.stage >= STAGE_MATURE) {
    if (isFigured(state, tree, 0)) return 'sure';
    if (isFigured(state, tree, 1)) return 'care';
  }
  return grainOf(state, tree) < grainChance(state, tree, AGES.at(-1)) * CARE ? 'later' : 'plain';
}

// Fewest and most logs, felled today.
export function logsOf(tree, sp = SPECIES_BY_ID[tree.sp]) {
  if (tree.stage < STAGE_MATURE) return [0, 0];
  if (tree.stage === STAGE_ANCIENT) return sp.logs.map((n) => (n + 1) * 2);
  return sp.logs.map((n) => n + ageOf(tree).logs);
}

// Seconds until it is something more than it is now, and what that is.
export function whatNextFor(game, tree) {
  const sp = SPECIES_BY_ID[tree.sp], pace = healthOf(crowding(game, tree)).grow;
  if (tree.stump || tree.stage === STAGE_ANCIENT) return null;
  if (tree.stage < STAGE_MATURE) return { id: 'grown', sec: (STAGE_MATURE - tree.stage - tree.g) * sp.growSec / 3 / pace };
  const next = AGES[AGES.indexOf(ageOf(tree)) + 1];
  return next ? { id: next.id, sec: (next.at * sp.growSec - tree.age) / pace } : { id: 'ancient', sec: null };
}
export function inTime(sec, day = 720) {
  const d = sec / day;
  return d < 0.12 ? 'Very soon' : d < 0.45 ? 'Later today' : d < 1.3 ? 'In about a day' : `In about ${Math.round(d)} days`;
}
export function ifLeft(game, tree) {
  const n = whatNextFor(game, tree); if (!n) return '';
  const when = n.sec === null ? '' : inTime(n.sec, game.settings?.dayLength ?? 720);
  return { grown: `${when} it is grown, and can be felled.`, prime: `${when} it is in its prime: one log more, and finer timber.`, old: `${when} it is old. Old trees often hide a rare grain.`, ancient: 'It has nothing more to prove. A few, left long enough, become ancient.' }[n.id];
}

// ---- What you know. A kind of tree is known by having worked with it.
export const lookedAt = (s, sp) => s.looked?.[sp] || 0;
export const knows = (s, sp) => { const n = s.stats.felled?.[sp] || 0; return n >= KNOWN_BLIND || (n >= KNOWN_AT && lookedAt(s, sp) > 0); };
export const knownKinds = (s) => SPECIES.filter((sp) => knows(s, sp.id)).map((sp) => sp.id);
// … or once there is somebody to mark for (systems/across.js).
export const canMark = (s) => knownKinds(s).length >= MASTER_KINDS || !!s.across?.over;
export const RANKS = ['Apprentice Forester', 'Experienced Forester', 'Master Forester'];
export const rankOf = (s) => { const n = knownKinds(s).length; return n >= MASTER_KINDS ? 2 : n ? 1 : 0; };

// Something about this one that deserves a second look, however well you know its kind.
export function isSpecial(game, tree) {
  if (tree.stump) return false;
  return !!(tree.kept || tree.golden || tree.stage === STAGE_ANCIENT || game.glory?.tree === tree || (tree.near && signOf(game.state, tree) !== 'plain'));
}
export const FELLING = ['quick', 'look', 'mark'];
// What a tap on this tree means: 'fell' at once, 'card', or 'mark'.
export function tapMeans(game, tree, how = 'quick') {
  if (tree.stump) return 'clear';
  if (how === 'mark' && canMark(game.state)) return 'mark';
  if (how === 'look' || tree.stage < STAGE_MATURE || !knows(game.state, tree.sp) || isSpecial(game, tree)) return 'card';
  return 'fell';
}

// A close look. Returns what is seen, and remembers that you have looked.
export function lookClosely(game, tree) {
  const s = game.state, n = crowding(game, tree), sign = signOf(s, tree), before = knows(s, tree.sp);
  s.looked[tree.sp] = Math.min(999, lookedAt(s, tree.sp) + 1); tree.near = true;
  if (!before) noteKnown(game, tree.sp);
  return { sign, crowd: n, health: healthOf(n) };
}
export function noteKnown(game, sp) {
  const s = game.state; if (!knows(s, sp) || s.journal[`knows:${sp}`] !== undefined) return false;
  const was = Object.keys(s.journal).filter((k) => k.startsWith('knows:')).length;
  s.journal[`knows:${sp}`] = s.time.day;
  game.emit('knows', { sp, first: !was, master: was + 1 === MASTER_KINDS });
  return true;
}
// Saves from before this: what you know already is not news.
export function readLooked(s) {
  const out = {}; for (const [k, n] of Object.entries(s.looked && typeof s.looked === 'object' ? s.looked : {})) if (SPECIES_BY_ID[k] && Number.isInteger(n) && n > 0) out[k] = Math.min(999, n);
  s.looked = out;
  for (const sp of SPECIES) if (knows(s, sp.id)) s.journal[`knows:${sp.id}`] ??= s.time?.day ?? 0;
  return out;
}

// A ribbon round the trunk: this one stays. Nobody else fells it either.
export function keepTree(game, tree, on = !tree.kept) {
  if (on) { tree.kept = true; delete tree.mark; } else delete tree.kept;
  game.emit('ribbon', { tree, on });
  return on;
}
