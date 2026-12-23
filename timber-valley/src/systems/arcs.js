// How far the stories of the valley have come (data/arcs.js). Pure; no DOM.
//
// state.folk also holds
//   arcs – id -> { who: [a, b], said: [0 | 1, …], day }: the answers so far, and
//          the day of the last part. Four parts heard: finished
//   arc  – the id of the one that somebody would like to go on with, or null
import { ARCS, ARC_BY_ID, ENDING } from '../data/arcs.js';
import { PATRONS } from '../data/commissions.js';
import { mulberry32, hashString } from '../core/rng.js';
import { skyDay } from './skies.js';

export const ARC_PARTS = 4;
const AT_ONCE = 2;     // stories under way at the same time
const nick = (id) => PATRONS[id].name.replace('Old ', '');
export function readArcs(f, who) {
  const arcs = {}, obj = f.arcs && typeof f.arcs === 'object' && !Array.isArray(f.arcs) ? f.arcs : {};
  for (const [id, r] of Object.entries(obj)) {
    if (!Object.hasOwn(ARC_BY_ID, id) || !Array.isArray(r?.who) || !Array.isArray(r.said) || r.who.length !== 2 || !r.who.every((k) => Object.hasOwn(who, k))) continue;
    arcs[id] = { who: [...r.who], said: r.said.filter((i) => i === 0 || i === 1).slice(0, ARC_PARTS), day: Number.isFinite(r.day) && r.day >= 0 ? Math.floor(r.day) : 0 };
  }
  return { arcs, arc: Object.hasOwn(arcs, f.arc ?? '') && arcs[f.arc].said.length < ARC_PARTS ? f.arc : null };
}
const heard = (s, id) => s.folk?.arcs?.[id]?.said.length ?? 0;
export const running = (s) => ARCS.filter((a) => heard(s, a.id) > 0 && heard(s, a.id) < ARC_PARTS);
export const ended = (s) => ARCS.filter((a) => heard(s, a.id) === ARC_PARTS);
const fill = (line, r) => line.replaceAll('{a}', nick(r.who[0])).replaceAll('{b}', nick(r.who[1]));
const by = (id, r, k) => r.who[ARC_BY_ID[id].turn?.[k] ?? 0];

// Once a day, before the evening. One that is under way goes on, the day
// after at the earliest; otherwise a new one begins.
export function updateArcs(game) {
  const s = game.state, f = s.folk, who = Object.keys(f.who), day = s.time.day;
  if (f.arc || f.ask || who.length < 2 || s.time.t < 0.32 || s.time.t > 0.78) return false;
  if (f.feast && !f.feast.held && day >= f.feast.day) return false;
  if (skyDay(s)) return false; // the day has something else to tell
  const last = Math.max(-9, ...Object.values(f.arcs).map((r) => r.day)); if (last >= day) return false;
  const r = mulberry32(hashString(`${s.seed}:arc:${day}`)), on = running(s), goes = on.filter((a) => f.arcs[a.id].day < day), pick = (l) => l[Math.floor(r() * l.length)];
  const fresh = ARCS.filter((a) => !f.arcs[a.id] && (!a.by || (f.who[a.by]?.n ?? 0) >= 2)), open = on.length < AT_ONCE && fresh.length;
  // What has waited longest comes first, so that nobody forgets how it began.
  const next = goes.length && (!open || on.length > 1 || r() < 0.65) ? goes.sort((a, b) => f.arcs[a.id].day - f.arcs[b.id].day)[0] : open ? pick(fresh) : goes[0]; if (!next) return false;
  if (!f.arcs[next.id]) { const a = next.by ?? pick(who), b = pick(who.filter((k) => k !== a)); f.arcs[next.id] = { who: [a, b], said: [], day }; }
  f.arc = next.id; game.emit('arc', { id: next.id, by: by(next.id, f.arcs[next.id], heard(s, next.id)), k: heard(s, next.id) });
  return true;
}
// The k-th part as it is told, given what you had said before it.
export function part(id, r, k) { const t = ARC_BY_ID[id].tell[k]; return fill(Array.isArray(t) ? t[r.said[k - 1] ?? 0] : t, r); }
// The part that somebody wants to tell now, or null.
export function arcNow(s) {
  const id = s.folk?.arc; if (!id) return null; const r = s.folk.arcs[id], k = r.said.length, a = ARC_BY_ID[id];
  return { id, k, by: by(id, r, k), title: a.title, line: part(id, r, k), ways: (a.ways[k] ?? ENDING).map((w) => ({ say: fill(w.say, r), reply: fill(w.reply, r) })) };
}
export const arcTeller = (s) => arcNow(s)?.by ?? null;
export function goOn(game, i) {
  const s = game.state, q = arcNow(s); if (!q || !q.ways[i] || game.guest) return null;
  const r = s.folk.arcs[q.id], done = q.k === ARC_PARTS - 1; r.said.push(i); r.day = s.time.day; s.folk.arc = null;
  if (done) s.journal[`arc:${q.id}`] ??= s.time.day;
  game.folk?.layout(); const t = game.folk?.touches.find((o) => o.arc === q.id && (done || q.k !== 1));
  game.emit('arcTold', { id: q.id, by: q.by, k: q.k, done });
  return { id: q.id, by: q.by, done, reply: q.ways[i].reply, at: t ? [t.x, t.z] : null };
}
export const endOf = (s, id) => { const r = s.folk?.arcs?.[id]; return r?.said.length === ARC_PARTS ? ARC_BY_ID[id].end[r.said[2]] : null; };
export function arcTouches(s) {
  const out = []; if ((s.place ?? 'vale') !== 'vale') return out;
  for (const [id, r] of Object.entries(s.folk?.arcs ?? {})) {
    const n = r.said.length, a = ARC_BY_ID[id], e = endOf(s, id), p = e ? e.put : n ? a.now[n - 1] : null; if (!p) continue;
    for (let i = 0; i < p.n; i++) out.push({ key: `arc:${id}:${p.where}:${i}`, arc: id, id: r.who[0], with: r.who[1], model: p.model, kind: p.kind, where: p.where, f: (i + 1) / (p.n + 1), day: r.day, says: e?.says ?? a.title, opts: { ...p.opts, i, c: i } });
  }
  return out;
}
// Something to wonder about until tomorrow, or null.
export const cliff = (s) => { const a = running(s).sort((p, q) => s.folk.arcs[q.id].day - s.folk.arcs[p.id].day)[0]; return a ? `To be continued: ${a.title[0].toLowerCase()}${a.title.slice(1)}` : null; };
