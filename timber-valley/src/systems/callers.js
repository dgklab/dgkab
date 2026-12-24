// Whoever opens a chapter comes to ask in person: Sölve when there is a cabin,
// Maren when the lake is next (data/chapters.js, `call`). They come ashore by
// day, wait by the house, and row home before dusk. Said once and answered, it
// is never said again; if nobody talks to them they try again another day, but
// not more than three times. Nothing waits for them: the way can be taken from
// the label as well. `state.callers` = { who: visits, or DONE }. Pure.
import { CHAPTERS } from '../data/chapters.js';
import { choose, openChapters, progress } from './chapters.js';

export const TRIES = 3, DONE = 9;
const CALLERS = new Set(CHAPTERS.filter((c) => c.call).map((c) => c.by));
export const readCallers = (o) => (o && typeof o === 'object' ? Object.fromEntries([...CALLERS].filter((k) => Object.hasOwn(o, k) && Number.isInteger(o[k]) && o[k] > 0).map((k) => [k, Math.min(DONE, o[k])])) : {});
// The chapter somebody would like to ask about now, or null.
export function askNow(s) {
  if ((s.place ?? 'vale') !== 'vale' || !s.goalsDone.g_cabin) return null;
  return openChapters(s).find((c) => c.call && s.callers[c.by] !== DONE && progress(s, c).n < 2) ?? null;
}
export const mayCome = (s) => { const c = askNow(s); return c && (s.callers[c.by] ?? 0) < TRIES ? c.by : null; };
export const cameOver = (s, who) => { s.callers[who] = Math.min(TRIES, (s.callers[who] ?? 0) + 1); };
// What `who` says when one talks to them: { line, ways } or null. Somebody who
// sees that one is on the way already has nothing to ask.
export function callOf(s, who) {
  const c = askNow(s); if (c?.by !== who) return null;
  if (s.focus === c.id) { s.callers[who] = DONE; return { line: c.call.glad }; }
  return { line: c.call.line, ways: [{ say: c.call.way }, { say: 'Another day' }] };
}
// The answer: { by, reply, id } where `id` is the chapter one now is in, or null.
export function answerAsk(game, i) {
  const s = game.state, c = askNow(s); if (!c || !(i === 0 || i === 1)) return null; s.callers[c.by] = DONE;
  return { by: c.by, reply: i ? c.call.no : c.call.yes, id: i === 0 && choose(game, c.id) ? c.id : null };
}
