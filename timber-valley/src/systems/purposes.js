// What is it for? (data/purposes.js). Pure; no DOM.
//   state.folk.what = { id, day, n, had, told } or null: your latest answer and
//   when, how many answers so far, the kinds of things it turned then, and how
//   many of its two consequences you have been told of.
import { PURPOSES, PURPOSE_BY_ID, ASKS, AGAIN, TITLE, LEAST, DAYS } from '../data/purposes.js';
import { TURNED } from '../data/turning.js';
import { mulberry32, hashString } from '../core/rng.js';
import { turnedKinds, isWheel } from './turning.js';

const num = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
export function readWhat(f) {
  const q = f.what; return { what: q && typeof q === 'object' && Object.hasOwn(PURPOSE_BY_ID, q.id) ? { id: q.id, day: num(q.day), n: num(q.n), had: Array.isArray(q.had) ? q.had.filter((k) => Object.hasOwn(TURNED, k)).slice(0, 40) : [], told: Math.min(DAYS.length, num(q.told)) } : null };
}
// How far it has gone: 0 only a sign, 1 the morning after, 2 a few days on.
export const stageOf = (s) => { const q = s.folk?.what; return q ? DAYS.filter((d) => s.time.day >= q.day + d).length : 0; };
// Somebody wonders when enough of it turns; and again when it has changed a good deal.
export function whatDue(s) {
  const kinds = turnedKinds(s), q = s.folk?.what; if (kinds.length < LEAST) return false;
  return !q || (stageOf(s) === DAYS.length && q.told === DAYS.length && kinds.filter((k) => !q.had.includes(k)).length >= 2);
}
// Two guesses that suit what is there, and one that suits anything.
export function whatQuestion(s) {
  const q = s.folk.what, n = q?.n ?? 0, r = mulberry32(hashString(`${s.seed}:what:${n}`)), kinds = turnedKinds(s);
  const mix = (l) => l.map((p) => [r(), p]).sort((a, b) => a[0] - b[0]).map((e) => e[1]), can = mix(PURPOSES.filter((p) => p.id !== q?.id && p.of?.some((k) => kinds.includes(k)))), any = mix(PURPOSES.filter((p) => !p.of && p.id !== q?.id));
  const ways = [...can.slice(0, 2), ...any].slice(0, q ? 2 : 3).map((p) => ({ id: p.id, say: p.say, reply: p.reply, says: p.name }));
  if (q) ways.push({ id: q.id, say: 'It is still that', reply: 'Good. I had got used to it. And they had only just finished the sign.', says: PURPOSE_BY_ID[q.id].name });
  return { title: TITLE, ask: q ? AGAIN.replace('{name}', PURPOSE_BY_ID[q.id].name) : ASKS[Math.floor(r() * ASKS.length)], ways };
}
export function setWhat(s, id) {
  const q = s.folk.what, same = q?.id === id;
  s.folk.what = { id, day: same ? q.day : s.time.day, n: (q?.n ?? 0) + 1, had: turnedKinds(s), told: same ? q.told : 0 };
  s.journal[`what:${id}`] ??= s.time.day;
}
export const theWheel = (s) => s.buildings.find(isWheel) ?? null;
// The sign, and what they have carried there since.
export function whatTouches(s) {
  const q = s.folk?.what, p = q && PURPOSE_BY_ID[q.id]; if (!p || (s.place ?? 'vale') !== 'vale' || !theWheel(s)) return [];
  const k = stageOf(s), at = k ? p.then[k - 1] : null, line = at?.line ?? 'The paint on the sign is still wet.', base = { id: 'what', what: true, slim: true, where: 'wheel', says: p.name, line };
  const out = [{ ...base, key: 'what:sign', model: 't_sign', kind: 'solid', f: 0, opts: { of: 'cog' } }];
  for (const [a, t] of (at?.put ?? []).entries()) for (let i = 0; i < t.n; i++) out.push({ ...base, key: `what:${q.id}:${t.model}:${i}`, model: t.model, kind: t.kind, f: (i + 1) / (t.n + 1), opts: { ...t.opts, i, c: a + i } });
  return out;
}
// In the morning: have they gone on with it? Told once for each time.
export function updateWhat(game) {
  const s = game.state, q = s.folk?.what, k = stageOf(s); if (!q || !theWheel(s) || k <= q.told || s.time.t < 0.26) return false;
  q.told = k; const p = PURPOSE_BY_ID[q.id]; game.emit('whatNext', { id: q.id, name: p.name, line: p.then[k - 1].line, k }); return true;
}
// Something they say about it when one stops to talk.
export const whatWord = (s) => { const q = s.folk?.what, k = q && theWheel(s) ? stageOf(s) : 0; return k ? `Have you been to “${PURPOSE_BY_ID[q.id].name}”? ${k === 1 ? 'I only looked in for a moment. It turned into the afternoon.' : 'I go there most days now. One has to keep up.'}` : null; };
export const purposesSoFar = (s) => PURPOSES.filter((p) => s.journal[`what:${p.id}`] !== undefined).sort((a, b) => s.journal[`what:${a.id}`] - s.journal[`what:${b.id}`]);
