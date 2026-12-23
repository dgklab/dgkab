// Who was it? (data/traces.js). Pure; no DOM.
//   state.folk.trace – { id, by, day, seen, heard: [who, …], done, had: [ids], n } or null
//     by: 'cat' or a neighbour; heard: whom you have asked in vain, in order
import { TRACE, TRACES, BESIDE, SEEN, DENY, LEAST, STAYS, AGAIN } from '../data/traces.js';
import { mulberry32, hashString } from '../core/rng.js';

const BY_ID = Object.fromEntries(TRACES.map((t) => [t.id, t])), WHO = Object.keys(SEEN), int = (n) => (Number.isInteger(n) && n >= 0 ? n : 0);
export function readTrace(f) {
  const q = f.trace; if (!q || typeof q !== 'object' || !Object.hasOwn(BY_ID, String(q.id)) || !WHO.includes(q.by)) return { trace: null };
  return { trace: { id: q.id, by: q.by, day: int(q.day), seen: q.seen === true, heard: [...new Set(Array.isArray(q.heard) ? q.heard : [])].filter((w) => WHO.includes(w) && w !== q.by), done: q.done === true, had: (Array.isArray(q.had) ? q.had : []).filter((id) => Object.hasOwn(BY_ID, String(id))).slice(-TRACES.length), n: int(q.n) } };
}
const home = (s) => (s.place ?? 'vale') === 'vale', here = (s) => Object.keys(s.folk?.who ?? {}).filter((id) => SEEN[id]);
const lies = (s, q) => q && s.time.day < q.day + (q.done ? 1 : STAYS), named = (s, t) => t.replaceAll('{cat}', s.cat?.name ?? 'the cat').replace(/^the cat/, 'The cat').replace(/([.?!] )the cat/g, '$1The cat');
// The one that lies there now; null if there is none.
export const traceNow = (s) => (home(s) && lies(s, s.folk?.trace) ? s.folk.trace : null);
export const traceLine = (q) => BY_ID[q.id];
export function traceDue(s, back = false) {
  const q = s.folk?.trace, who = here(s); if (!home(s) || who.length < LEAST || !s.buildings.some((b) => b.type === 'cabin') || lies(s, q)) return false;
  return back || (q ? s.time.day >= q.day + (q.done ? AGAIN : STAYS + 2) : (s.folk.play?.n ?? 0) > 0 && s.time.day > s.folk.play.day);
}
// `back`: you have been away for some hours.
export function leaveTrace(game, back = false) {
  const s = game.state; if (game.guest || !traceDue(s, back) || (!back && (s.time.t < 0.26 || s.time.t > 0.6))) return false;
  const was = s.folk.trace, n = (was?.n ?? 0) + 1, r = mulberry32(hashString(`${s.seed}:trace:${n}`)), had = was?.had ?? [], pick = (l) => l[Math.floor(r() * l.length)];
  // Not the same one twice running, and never the cat the first time.
  const who = [...here(s), ...(s.cat && n > 1 ? ['cat'] : [])].filter((w) => w !== was?.by), left = TRACES.filter((t) => !had.includes(t.id)), t = pick(left.length ? left : TRACES.filter((q) => q.id !== was?.id));
  s.folk.trace = { id: t.id, by: pick(who), day: s.time.day, seen: false, heard: [], done: false, had: [...(left.length > 1 ? had : []), t.id], n };
  if (game.folk) game.folk.stale = true; if (!back) game.emit('traceUp', { says: t.says }); return true;
}
export function lookAtTrace(game) { const q = traceNow(game.state); if (q && !game.guest) q.seen = true; return q; }
// May one ask them? Only when one has seen what it is about.
export const mayAccuse = (game, id) => { const s = game.state, q = traceNow(s); return !!q && !game.guest && q.seen && !q.done && !q.heard.includes(id) && (id === 'cat' ? !!s.cat : here(s).includes(id)); };
// What they answer: { yes, line }.
export function accuse(game, id) {
  if (!mayAccuse(game, id)) return null; const s = game.state, q = s.folk.trace;
  if (id === q.by) { q.done = true; q.day = s.time.day; s.journal[`trace:${q.id}`] ??= s.time.day; if (id === 'cat') s.journal.catdidit ??= s.time.day; game.emit('traced', { id: q.id, by: id }); const t = BY_ID[q.id]; return { yes: true, line: named(s, id === 'cat' ? t.cat : t.why) }; }
  q.heard.push(id); const l = clueOf(q, id); return { yes: false, line: named(s, DENY[id]), saw: l };
}
// Those who can speak have seen something; the cat keeps it to itself.
const clueOf = (q, id) => (id === 'cat' ? null : SEEN[q.by][q.heard.filter((w) => w !== 'cat').indexOf(id)] ?? null);
export const besideOf = (q) => BESIDE.find((b) => b.of.includes(q.by)).line;
export const cluesOf = (q) => q.heard.map((id) => [id, clueOf(q, id)]).filter((o) => o[1]);
export const tracesSoFar = (s) => TRACES.filter((t) => s.journal[`trace:${t.id}`] !== undefined).length;
export const traceWord = (s) => { const q = traceNow(s); return q && !q.done ? TRACE.under : null; };
export function traceTouches(s) {
  const q = traceNow(s); if (!q) return []; const t = BY_ID[q.id];
  return [{ key: `trace:${q.n}`, id: 'trace', trace: true, model: t.model, kind: 'solid', where: 'cabin', f: 0.5, says: t.says, opts: t.opts ?? {} }];
}
