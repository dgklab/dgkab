// How it is going: when each goal was reached and how often one has played, for
// a tester who wants to tell how it went. It stays in the save. Nothing is sent
// anywhere; the player copies or shares the text, and sees all of it first.
// It has no names, no dates and nothing about the device but its speed. Pure.
import { GOALS } from '../data/goals.js';
import { WISHES, wishKey } from '../data/wishes.js';

const num = (v) => (Number.isFinite(v) && v > 0 ? v : 0);
export function readDiary(o) {
  const d = o && typeof o === 'object' ? o : {};
  const at = d.at && typeof d.at === 'object' ? Object.fromEntries(Object.entries(d.at).filter(([k, v]) => GOALS.some((g) => g.id === k) && Number.isFinite(v) && v >= 0)) : {};
  return { t: num(d.t), sittings: num(d.sittings) | 0, days: num(d.days) | 0, last: num(d.last) | 0, wait: num(d.wait), at };
}
// Sat down to play: a new sitting after half an hour away, a new day when the
// calendar says so. `away` in seconds.
export function sitDown(s, away, now = new Date()) {
  const d = s.diary, day = Math.floor((now - now.getTimezoneOffset() * 60000) / 864e5);
  if (!d.sittings || away > 1800) d.sittings++;
  if (day !== d.last) { d.days++; d.last = day; }
}
export const noteGoal = (s, id) => { if (GOALS.some((g) => g.id === id)) s.diary.at[id] ??= Math.round(s.diary.t); };

const mins = (sec) => (sec < 600 ? (sec / 60).toFixed(1).replace(/\.0$/, '') : String(Math.round(sec / 60)));
const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
export function summary(game, { version = '', speed = '', errors = 0 } = {}) {
  const s = game.state, d = s.diary, done = GOALS.filter((g) => s.goalsDone[g.id]), next = game.currentGoal();
  const at = done.filter((g) => d.at[g.id] !== undefined).sort((a, b) => d.at[a.id] - d.at[b.id]);
  // The longest stretch from one goal to the next: that is where it dragged.
  const steps = at.map((g, i) => [d.at[g.id] - (i ? d.at[at[i - 1].id] : 0), g]);
  if (next && at.length === done.length) steps.push([d.t - (at.length ? d.at[at.at(-1).id] : 0), next]);
  const slow = steps.sort((a, b) => b[0] - a[0])[0], felled = Object.values(s.stats.felled ?? {}).reduce((a, n) => a + n, 0);
  const homes = [s, ...Object.values(s.elsewhere)], count = (k) => homes.reduce((n, p) => n + p[k].length, 0);
  return [
    `Stillwood Valley ${version} · how it went`,
    `Played ${many(Math.round(d.t / 60), 'minute')} in ${many(d.sittings, 'sitting')}, on ${many(d.days, 'day')}`,
    `Goals: ${done.length} of ${GOALS.length}${next ? `. Now: ${next.title}` : `. Wishes: ${WISHES.filter((w) => s.goalsDone[wishKey(w)]).length} of ${WISHES.length}`}`,
    ...(slow && slow[0] >= 60 ? [`Longest between goals: ${mins(slow[0])} min, ${s.goalsDone[slow[1].id] ? 'before' : 'and still at'} “${slow[1].title}”`] : []),
    `In the valley: day ${s.time.day + 1}, ${many(felled, 'tree')} felled, ${s.stats.planted || 0} planted, ${many(count('buildings'), 'building')}, ${many(count('modules'), 'piece')} of own houses, ${many(s.stats.commissions || 0, 'commission')}`,
    ...(at.length ? [`Minutes to each goal: ${at.map((g) => `${g.title} ${mins(d.at[g.id])}`).join(', ')}`] : []),
    ...(d.wait ? [`From Begin to the letter: ${d.wait.toFixed(1)} s`] : []),
    ...(speed ? [`Speed: ${speed}`] : []),
    `Errors: ${errors}`,
  ].join('\n');
}
