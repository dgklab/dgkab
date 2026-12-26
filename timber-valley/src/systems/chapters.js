// Which chapter one is in, how far, and the choice between them
// (data/chapters.js). Pure: no DOM. `state.focus` is the chapter one has
// chosen, or null. Nothing is lost by changing one's mind: a step counts
// whichever chapter one is in when it is taken.
import { supperNow, waitsForEvening } from './supper.js';
import { CHAPTERS, CHAPTER_BY_ID, WROTE_ALL } from '../data/chapters.js';

// While one waits for the evening of the supper there is something else to do.
const left = (s, c) => { const l = Object.keys(c.steps).filter((id) => !s.goalsDone[id]); return l[0] === 'g_supper' && l.length > 1 && waitsForEvening(s) && !supperNow(s) ? [...l.slice(1), l[0]] : l; };
export const isDone = (s, c) => left(s, c).length === 0;
export const chapterOf = (goalId) => CHAPTERS.find((c) => goalId in c.steps) ?? null;
export const readFocus = (id) => (typeof id === 'string' && Object.hasOwn(CHAPTER_BY_ID, id) ? id : null);

// The chapters one could be in now: the next of the first four, and after
// them whichever are open. The last ones open when `after` others are done.
export function openChapters(s) {
  const first = CHAPTERS.find((c) => !c.free && !isDone(s, c)); if (first) return [first];
  // The first evening with company comes before the wider world: until there is a
  // fire to sit by, this is the way (worlds begun from 2.27 on).
  const home = CHAPTER_BY_ID.people; if (s.supper && !s.supper.day && !s.mend?.hearth && !s.goalsDone.g_supper && s.across?.over) return [home];
  const free = CHAPTERS.filter((c) => c.free), rest = free.filter((c) => !isDone(s, c)), n = free.length - rest.length;
  const open = rest.filter((c) => n >= (c.after ?? 0)); return open.length ? open : rest;
}
export function currentChapter(s) { const open = openChapters(s); return open.find((c) => c.id === s.focus) ?? open[0] ?? null; }
export const nextStep = (s) => { const c = currentChapter(s); return c ? left(s, c)[0] : null; };
// More than one way to go, and none taken yet.
export function choices(s) { const open = openChapters(s); return open.length > 1 && !open.some((c) => c.id === s.focus) ? open : null; }
export function choose(game, id) { const s = game.state; if (id !== null && !openChapters(s).some((c) => c.id === id)) return false; s.focus = id; game.emit('focus', { id }); return true; }
export function progress(s, c = currentChapter(s)) {
  // A world from before the old yard has no such step.
  if (!c) return null; const ids = Object.keys(c.steps).filter((id) => (id !== 'g_old' || s.old) && (id !== 'g_supper' || s.supper)), now = left(s, c)[0];
  return { n: ids.length - left(s, c).length, of: ids.length, steps: ids.map((id) => ({ id, name: c.steps[id], done: !!s.goalsDone[id], now: id === now })) };
}
// One's letter home so far: a line for each chapter, in the order they were
// finished, and the last one when there is nothing left to tell.
export function letterHome(s) {
  const done = CHAPTERS.filter((c) => isDone(s, c)), when = (c) => Math.max(...Object.keys(c.steps).map((id) => s.goalsDone[id]));
  const lines = done.map((c, i) => [when(c), i, !c.mend || s.mend?.[c.mend] ? c.wrote : c.before]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((l) => l[2]);
  return done.length === CHAPTERS.length ? [...lines, WROTE_ALL] : lines;
}
