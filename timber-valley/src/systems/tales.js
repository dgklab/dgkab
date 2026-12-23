// Which tale goes round about you, how far it has come, and who tells it
// (data/tales.js). Pure; no DOM.
//
// state.folk also holds
//   tales – id -> { n, day, said: [reply, …], by: [who, …] }: one of each for every telling heard
//   tale  – { id, by } somebody walks about with it, or null
//   told  – the day the last one was heard
import { TALES, TALE_BY_ID, OPENERS, REPLIES, DONE } from '../data/tales.js';
import { mulberry32, hashString } from '../core/rng.js';
import { skyDay } from './skies.js';

const obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
const num = (v, d = 0) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : d);
export function readTales(f, who) {
  const tales = {};
  for (const [id, r] of Object.entries(obj(f.tales))) {
    if (!Object.hasOwn(TALE_BY_ID, id) || !r || !Array.isArray(r.said) || !Array.isArray(r.by)) continue;
    const said = r.said.filter((i) => REPLIES[i]).slice(0, 3), by = r.by.filter((k) => Object.hasOwn(OPENERS, k)).slice(0, 3);
    if (said.length && said.length === by.length) tales[id] = { n: num(r.n, 1), day: num(r.day), said, by };
  }
  const t = f.tale, ok = t && Object.hasOwn(TALE_BY_ID, t.id) && Object.hasOwn(who, t.by) && (tales[t.id]?.said.length ?? 0) < 3;
  return { tales, tale: ok ? { id: t.id, by: t.by } : null, told: Number.isFinite(f.told) ? f.told : -1 };
}
export const finished = (s) => TALES.filter((t) => s.folk?.tales?.[t.id]?.said.length === 3);

// Once a day, in the afternoon, when nobody is asking anything.
export function updateTales(game) {
  const s = game.state, f = s.folk, who = Object.keys(f.who);
  if (f.tale || f.ask || !who.length || s.time.day <= f.told || s.time.t < 0.5 || s.time.t > 0.8) return false;
  if (f.feast && !f.feast.held && s.time.day >= f.feast.day) return false;
  if (skyDay(s)) return false;
  const r = mulberry32(hashString(`${s.seed}:tale:${s.time.day}`)), left = TALES.filter((t) => (f.tales[t.id]?.said.length ?? 0) < 3);
  // One that is going round first, if it has had time to; then a new one.
  const going = left.filter((t) => f.tales[t.id] && s.time.day - f.tales[t.id].day >= 2), fresh = left.filter((t) => !f.tales[t.id] && t.check(s) > 0), pick = (l) => l[Math.floor(r() * l.length)];
  const t = going.length && (!fresh.length || going.length > 1 || r() < 0.5) ? pick(going) : pick(fresh); if (!t) return false;
  const others = who.filter((k) => k !== f.tales[t.id]?.by.at(-1));
  f.tale = { id: t.id, by: pick(others.length ? others : who) };
  game.emit('tale', { id: t.id, by: f.tale.by, k: f.tales[t.id]?.said.length ?? 0 });
  return true;
}
const words = (line, n) => line.replaceAll('{n}', n.toLocaleString('en-GB'));
export const truthOf = (id, rec) => words(TALE_BY_ID[id].truth, rec.n);
// As it was told the k-th time.
export function telling(id, rec, k) {
  const t = TALE_BY_ID[id].tell[k];
  return words(k === 0 ? t : REPLIES[rec.said[k - 1]].up ? t.up : t.down, rec.n);
}
// The tale as it is told now, or null: { id, by, k, line, ways }.
export function taleNow(s) {
  const f = s.folk, t = f.tale; if (!t) return null;
  const rec = f.tales[t.id] ?? { n: TALE_BY_ID[t.id].check(s) || 1, said: [], by: [] }, k = rec.said.length;
  return { id: t.id, by: t.by, k, title: TALE_BY_ID[t.id].title, line: `${OPENERS[t.by][(s.time.day + k) % 3]} ${telling(t.id, rec, k)}`, ways: REPLIES };
}
// What you say to that. Returns { by, reply, done }.
export function replyTo(game, i) {
  const s = game.state, f = s.folk, q = taleNow(s); if (!q || !REPLIES[i] || game.guest) return null;
  const rec = f.tales[q.id] ??= { n: TALE_BY_ID[q.id].check(s) || 1, day: 0, said: [], by: [] };
  rec.said.push(i); rec.by.push(q.by); rec.day = f.told = s.time.day; f.tale = null;
  const done = rec.said.length === 3;
  if (done) { s.journal[`tale:${q.id}`] ??= s.time.day; game.folk?.layout(); }
  game.emit('taleTold', { id: q.id, by: q.by, done });
  return { id: q.id, by: q.by, done, reply: done ? DONE[finished(s).length % 2] : REPLIES[i].back[(s.time.day + q.k) % 3], at: done ? game.folk?.touches.filter((t) => t.model === 't_storypost').map((t) => [t.x, t.z]).at(-1) ?? null : null };
}
export const teller = (s) => s.folk.tale?.by ?? null;
// The story post by the fire: a picture for each that is finished, seven to a post.
export function posts(s) {
  const signs = finished(s).sort((a, b) => s.folk.tales[a.id].day - s.folk.tales[b.id].day), id = Object.keys(s.folk?.who ?? {})[0]; if (!signs.length || !id) return [];
  return [signs.slice(0, 7), signs.slice(7)].filter((l) => l.length).map((l, i) => ({ key: `post:${i}`, post: true, id, model: 't_storypost', kind: 'solid', where: 'fire', f: 0.5, says: 'the story post', opts: { signs: l.map((t) => t.sign) } }));
}
