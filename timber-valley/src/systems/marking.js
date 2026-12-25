// Planning a felling. Whoever knows four kinds of tree can mark the ones they
// want: one by one, a whole stand, by kind and by age. The marks stay until
// they are felled, in one round or another day; and now and then somebody who
// lives here has seen to a few of them before breakfast. Pure: no DOM.
import { SPECIES_BY_ID, STAGE_MATURE, STAGE_ANCIENT } from '../data/species.js';
import { AGES, ageOf } from './reading.js';
import { canFell } from './forest.js';
import { addItem } from './progress.js';
import { guideFor } from './guide.js';
import { gainOf } from './waiting.js';

export const MOST = 40, STAND = 4.2, NEAR = 6, HELP = 2;
export const AGE_WORDS = ['Any age', 'In its prime', 'Old'];

export const marked = (game) => game.state.trees.filter((t) => t.mark && !t.stump);
// May it be marked at all? Not one with a ribbon, nor one too young or too hard.
export const mayMark = (game, t) => !t.stump && !t.kept && t.stage >= STAGE_MATURE && canFell(game.state, t).ok;
// What a stand is marked by. Rare trees are never taken along by the way: those
// you mark one by one, knowing it.
export function fits(game, t, { sp = null, age = 0 } = {}) {
  return mayMark(game, t) && !t.golden && !t.wait && t.stage !== STAGE_ANCIENT && game.glory?.tree !== t && (!sp || t.sp === sp) && AGES.indexOf(ageOf(t)) >= age;
}
export function toggleMark(game, t) {
  if (t.mark) { delete t.mark; game.emit('ribbon', { tree: t }); return false; }
  if (!mayMark(game, t) || marked(game).length >= MOST) return null;
  delete t.wait; t.mark = game.state.time.day + 1; game.emit('ribbon', { tree: t, on: true }); return true;
}
// All that fit within a few steps of (x, z), the nearest first. Returns how many.
export function markStand(game, x, z, by, r = STAND, most = MOST) {
  const room = Math.min(most, MOST - marked(game).length), d = (t) => Math.hypot(t.x + 0.5 - x, t.z + 0.5 - z);
  const list = game.state.trees.filter((t) => !t.mark && d(t) <= r && fits(game, t, by)).sort((a, b) => d(a) - d(b)).slice(0, room);
  for (const t of list) toggleMark(game, t);
  return list.length;
}
export function unmarkAll(game) { for (const t of marked(game)) toggleMark(game, t); }
export const markedKinds = (game) => { const n = {}; for (const t of marked(game)) n[t.sp] = (n[t.sp] || 0) + 1; return Object.entries(n).map(([sp, k]) => `${k} ${SPECIES_BY_ID[sp].short.toLowerCase()}`).join(', '); };
// The timber that what you are doing now asks for, if it asks for any.
export function wanted(game) { const goal = game.aim(); return guideFor(game, { ask: goal?.id }).tree?.sp ?? null; }

// The nearest marked tree one can walk to, but for those in `not`.
export function nextMarked(game, not = new Set()) {
  const p = game.state.player, d = (t) => Math.hypot(t.x + 0.5 - p.x, t.z + 0.5 - p.z);
  for (const t of marked(game).filter((q) => !not.has(q.id) && q !== game.across?.busy).sort((a, b) => d(a) - d(b))) {
    const beside = game.roundabout(t.x, t.z);
    if (d(t) < 1.6 || (beside.length && game.path(p.x, p.z, beside, p.lv))) return t;
    not.add(t.id);
  }
  return null;
}

// Before breakfast: somebody who lives here has seen to a few of them.
export function helpWithMarks(game) {
  const s = game.state, who = Object.keys(s.folk.who); if (game.guest || !who.length || s.time.t < 0.27 || s.time.t > 0.6) return false;
  const old = marked(game).filter((t) => t.mark <= s.time.day && t.id !== game.chop.keys().next().value && t !== game.across?.busy && (t.stage !== STAGE_ANCIENT || s.folk.who.tobben || !s.across?.over)).slice(0, HELP); if (!old.length || s.folk.helped === s.time.day) return false;
  s.folk.helped = s.time.day; const by = s.folk.who.tobben && old.some((t) => t.stage === STAGE_ANCIENT) ? 'tobben' : who[s.time.day % who.length]; let logs = 0;
  for (const t of old) { const { logs: n, figured } = gainOf(s, t); logs += n; addItem(game, `${t.sp}_log`, n, 'thinned'); if (figured) addItem(game, `${t.sp}_figured`, 1, 'thinned'); delete t.mark; t.stump = 200; game.emit('thinned', { tree: t, by: null, n: 9, logs: 0 }); }
  game.emit('sawToMarks', { by, n: old.length, logs, left: marked(game).length });
  return true;
}
