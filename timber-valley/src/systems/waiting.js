// Trees left to Tobben: one says how old it should get, and when it is, Tobben
// fells it and carries the logs home. Until then nobody else touches it. A
// tree waited for does become ancient: the promise is not left to chance.
// tree.wait = 'prime' | 'old' | 'ancient'. Pure: no DOM.
import { SPECIES_BY_ID, STAGE_MATURE, STAGE_ANCIENT } from '../data/species.js';
import { AGES, ageOf, crowding, healthOf, inTime, isFigured, logsOf } from './reading.js';
import { canFell } from './forest.js';

export const ANCIENT_AT = 10; // in the time it takes this kind of tree to grow up
export const UNTIL = [{ id: 'prime', say: 'In its prime' }, { id: 'old', say: 'Old' }, { id: 'ancient', say: 'Ancient' }];
const rank = (id) => (id === 'ancient' ? AGES.length : AGES.findIndex((a) => a.id === id));
const now = (t) => (t.stage === STAGE_ANCIENT ? AGES.length : AGES.indexOf(ageOf(t)));
const at = (id) => (id === 'ancient' ? ANCIENT_AT : AGES.find((a) => a.id === id).at);

// Tobben has to have come over first.
export const mayLeave = (game, t) => !game.guest && !!game.state.across?.over && !t.stump && t.stage >= STAGE_MATURE && canFell(game.state, t).ok;
// What there still is to wait for, and about how long it takes.
export const waysFor = (game, t) => UNTIL.filter((u) => rank(u.id) > now(t)).map((u) => ({ ...u, when: whenIs(game, t, u.id) }));
export function whenIs(game, t, id) {
  const sec = (at(id) * SPECIES_BY_ID[t.sp].growSec - (t.age || 0)) / healthOf(crowding(game, t)).grow;
  return inTime(Math.max(0, sec), game.settings?.dayLength ?? 720).toLowerCase();
}
// `id`: 'now' for the next round, an age to wait for, or null to take it back.
export function leaveToTobben(game, t, id) {
  if (!mayLeave(game, t)) return false;
  delete t.wait; delete t.mark;
  if (id === 'now') { delete t.kept; t.mark = game.state.time.day + 1; } else if (id) { if (!UNTIL.some((u) => u.id === id) || rank(id) <= now(t)) return false; delete t.kept; t.wait = id; }
  if (id) game.chop.delete(t.id);
  game.emit('ribbon', { tree: t, on: !!id }); return true;
}
export const ripe = (t) => !!t.wait && now(t) >= rank(t.wait);
// Old enough: now it is one of the marked ones, and Tobben’s to see to.
export function comeOfAge(game, t) {
  if (!ripe(t)) return false; const id = t.wait;
  delete t.wait; t.mark = game.state.time.day + 1; game.emit('ribbon', { tree: t, on: true }); game.emit('cameOfAge', { tree: t, id }); return true;
}
// What there is in it when somebody else fells it: as much as for you, on a good day.
export function gainOf(s, t) { return { logs: logsOf(t)[1], figured: isFigured(s, t, 0) }; }
