// Questions with several good answers (data/moments.js), and the evening
// everybody comes. Pure; no DOM. Works on the residents of systems/folk.js.
//
// state.folk also holds
//   ask   – the question somebody is walking about with, or null ('feast' too)
//   mw    – seconds of play until the next one
//   done  – id -> [which answer, day]
//   marks – key -> [x, z] of what the answers left behind
//   feast – { kind, day, n, held } the next or the last evening for everybody
// One question at a time; it waits for ever, and nothing hangs on the answer.
import { clearDue, clearQuestion, setClear } from './clearing.js';
import { whatDue, whatQuestion, setWhat } from './purposes.js';
import { workDue, workQuestion, startWork } from './works.js';
import { MOMENTS, MOMENT_BY_ID, FEAST, FIRST_ASK, ASK_EVERY } from '../data/moments.js';
import { PATRONS } from '../data/commissions.js';
import { SEASONS, DAYS_PER_SEASON } from '../data/world.js';
import { mulberry32, hashString } from '../core/rng.js';

export const YEAR = SEASONS.length * DAYS_PER_SEASON;
export const FEAST_FROM = 0.72, FEAST_TO = 0.965;
const num = (v, d = 0) => (Number.isFinite(v) && v >= 0 ? v : d);
const spot = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isInteger);
export const nick = (id) => (PATRONS[id]?.name ?? '').replace('Old ', '');

const ANYBODY = ['feast', 'work', 'clear', 'what']; // questions that are not tied to one of them
export function readMoments(f, who) {
  const done = Object.fromEntries(Object.entries(f.done && typeof f.done === 'object' ? f.done : {}).filter(([id, v]) => Object.hasOwn(MOMENT_BY_ID, id) && Array.isArray(v) && MOMENT_BY_ID[id].ways[v[0]]).map(([id, v]) => [id, [v[0], num(v[1])]]));
  const q = f.feast, feast = q && FEAST.ways.some((w) => w.key === q.kind) ? { kind: q.kind, day: num(q.day), n: num(q.n), held: !!q.held } : null;
  const m = MOMENT_BY_ID[f.ask], ask = ANYBODY.includes(f.ask) ? f.ask : m && !done[f.ask] && who[m.by] && (!m.with || who[m.with]) ? f.ask : null;
  return { ask, mw: num(f.mw, FIRST_ASK), done, marks: Object.fromEntries(Object.entries(f.marks && typeof f.marks === 'object' ? f.marks : {}).filter(([, p]) => spot(p))), feast };
}

const here = (s) => s.folk?.who ?? {};
// Everything somebody could ask by now.
export function open(s) {
  const who = here(s), f = s.folk;
  return MOMENTS.filter((m) => !f.done[m.id] && who[m.by] && (!m.with || who[m.with]) && (m.with ? who[m.by].n >= 3 && who[m.with].n >= 3 : m.needs(s, who[m.by])));
}
// Is it time to talk about the evening? Once two live here, and then every
// year when it comes round.
export function feastDue(s) {
  const f = s.folk, ids = Object.keys(here(s));
  if (ids.length < FEAST.needs) return false;
  return !f.feast || (f.feast.held && s.time.day >= f.feast.day + YEAR - 1);
}
// Who walks about with the question. For the evening it is whoever came last.
export const asker = (s) => (!s.folk.ask ? null : s.folk.ask === 'what' ? Object.keys(here(s))[(s.folk.what?.n ?? 0) % Math.max(1, Object.keys(here(s)).length)] ?? null : ANYBODY.includes(s.folk.ask) ? Object.keys(here(s)).at(-1) ?? null : MOMENT_BY_ID[s.folk.ask].by);

export function updateMoments(game, dt, may = true) {
  const s = game.state, f = s.folk;
  // What stands in front of them turning cannot wait as long as the rest.
  if (!f.what && f.mw > 45 && whatDue(s)) f.mw = 45;
  if (f.ask || !Object.keys(here(s)).length || (f.mw = Math.max(0, f.mw - dt)) > 0 || !may) return false;
  if (feastDue(s) && (f.feast || Object.keys(f.done).length >= 2)) f.ask = 'feast';
  else if (whatDue(s)) f.ask = 'what';
  else if (clearDue(game)) f.ask = 'clear';
  else if (workDue(s) && (game.folk?.room() ?? true)) f.ask = 'work';
  else {
    const list = open(s); if (!list.length) return false;
    // Those that need two people come first: they are why it matters who moved in.
    const r = mulberry32(hashString(`${s.seed}:ask:${Object.keys(f.done).length}`)), pairs = list.filter((m) => m.with), from = pairs.length && r() < 0.65 ? pairs : list;
    f.ask = from[Math.floor(r() * from.length)].id;
  }
  game.emit('asks', { id: f.ask, by: asker(s) });
  return true;
}

// The question as it is put to you, or null: { by, ask, also, ways }.
export function question(s) {
  const f = s.folk; if (!f.ask) return null;
  if (f.ask === 'feast') return { id: 'feast', by: asker(s), title: FEAST.title, ask: f.feast ? FEAST.again : FEAST.ask, ways: FEAST.ways };
  if (f.ask === 'work') return { id: 'work', by: asker(s), ...workQuestion(s) };
  if (f.ask === 'what') return { id: 'what', by: asker(s), ...whatQuestion(s) };
  if (f.ask === 'clear') return { id: 'clear', by: asker(s), ...clearQuestion(s) };
  const m = MOMENT_BY_ID[f.ask]; return { id: m.id, by: m.by, with: m.with, title: m.title, ask: m.ask, also: m.also, ways: m.ways };
}
// Your answer. Returns { reply, says, at } where `at` is where to look.
export function answer(game, i) {
  const s = game.state, f = s.folk, q = question(s), w = q?.ways[i];
  if (!w || game.guest) return null;
  f.ask = null; f.mw = ASK_EVERY;
  if (q.id === 'feast') {
    // Tomorrow evening, always: something to look forward to.
    f.feast = { kind: w.key, day: s.time.day + 1, n: (f.feast?.n ?? 0) + 1, held: false };
    game.emit('answered', { id: 'feast', by: q.by, way: w });
    return { by: q.by, reply: w.reply, says: null, at: null };
  }
  if (q.id === 'work') { startWork(game, w.id); game.emit('answered', { id: 'work', by: q.by, way: w }); const t = game.folk?.touches.find((o) => o.work === w.id); return { by: q.by, reply: w.reply, says: null, at: t ? [t.x, t.z] : null }; }
  if (q.id === 'what') { setWhat(s, w.id); game.folk?.layout(); game.emit('answered', { id: 'what', by: q.by, way: w }); const t = game.folk?.touches.find((o) => o.key === 'what:sign'); return { by: q.by, reply: w.reply, says: w.says, at: t ? [t.x, t.z] : null }; }
  if (q.id === 'clear') { setClear(s, w.id); s.journal['clear:' + w.id] ??= s.time.day; game.folk?.layout(); game.emit('answered', { id: 'clear', by: q.by, way: w }); return { by: q.by, reply: w.reply, says: w.says, at: null }; }
  f.done[q.id] = [i, s.time.day];
  s.journal[`said:${q.id}`] ??= s.time.day;
  let at = null;
  if (w.plant) at = game.folk?.plantAs(q, w.plant) ?? null;
  game.folk?.layout();
  const mark = game.folk?.touches.find((t) => t.mark === q.id) ?? (w.look?.nightSmoke ? game.folk?.touches.find((t) => t.model === 't_kiln') : w.look ? game.folk?.touches.find((t) => t.model === 't_boat') ?? game.folk?.touches.find((t) => t.model === 't_slip') : null);
  if (mark) at = [mark.x, mark.z];
  game.emit('answered', { id: q.id, by: q.by, way: w, at });
  return { by: q.by, reply: w.reply, says: w.says, at };
}

// What your answers changed about things that are there anyway.
export const looks = (s) => Object.assign({}, ...Object.entries(s.folk?.done ?? {}).map(([id, [i]]) => MOMENT_BY_ID[id]?.ways[i]?.look ?? {}));
// What they left behind, in the same form as touchesOf (data/settlers.js).
export function marksOf(s) {
  const out = [], who = here(s);
  for (const [id, [i, day]] of Object.entries(s.folk?.done ?? {})) {
    const m = MOMENT_BY_ID[id], w = m?.ways[i];
    if (!w || !who[m.by]) continue;
    for (const [a, p] of (w.put ?? []).entries()) for (let b = 0; b < p.n; b++) {
      out.push({ key: `${id}:${a}:${b}`, mark: id, id: m.by, with: m.with, day, said: w.say, says: w.says, model: p.model, kind: ['t_stones', 't_ribbon', 't_mask'].includes(p.model) ? 'tree' : p.kind, where: p.where, f: (b + 1) / (p.n + 1), opts: { ...p.opts, ...(p.model === 't_bloom' ? { c: b } : {}), ...(p.model === 't_potatoes' || p.model === 't_mask' || p.model === 't_ribbon' ? { i: b } : {}) } });
    }
  }
  return out;
}
// Something they say about it long after, or null.
export function echo(s, id, turn) {
  const list = Object.entries(s.folk.done).filter(([k, [, day]]) => (MOMENT_BY_ID[k].by === id) && s.time.day > day).map(([k, [i]]) => MOMENT_BY_ID[k].ways[i].later);
  return list.length ? list[(turn + s.time.day) % list.length] : null;
}

// --- The evening everybody comes.
// 'ready' from the morning (things are being hung up), 'on' when they are here.
export function feastNow(s) {
  const q = s.folk?.feast, t = s.time.t, day = s.time.day;
  if (!q || (s.place ?? 'vale') !== 'vale') return null;
  if (q.held) return day === q.day && t >= FEAST_FROM ? (t < FEAST_TO ? 'on' : 'after') : day === q.day + 1 && t < 0.35 ? 'after' : null;
  if (day < q.day) return null;
  return t >= FEAST_FROM && t < FEAST_TO ? 'on' : t >= 0.25 ? 'ready' : null;
}
// Slept through it, or away in another valley? They wait for you.
export function updateFeast(game) {
  const s = game.state, q = s.folk.feast;
  if (!q || q.held) return;
  if (feastNow(s) !== 'on') return;
  q.day = s.time.day; q.held = true;
  s.journal[`feast:${q.kind}`] ??= s.time.day;
  s.stats.feasts = (s.stats.feasts || 0) + 1;
  game.emit('feast', { kind: q.kind, n: q.n });
}
export function feastTouches(s) {
  const now = feastNow(s), q = s.folk?.feast; if (!now) return [];
  const out = [], add = (model, where, n, kind = 'solid', opts) => { for (let i = 0; i < n; i++) out.push({ key: `feast:${model}:${i}`, id: 'feast', feast: true, model, where, kind, f: (i + 1) / (n + 1), opts: { ...opts, i }, says: FEAST.ways.find((w) => w.key === q.kind).says }); };
  if (!s.buildings.some((b) => b.type === 'campfire')) add('t_bonfire', 'cabin', 1);
  add('t_bunting', 'fire', q.kind === 'dance' ? 5 : 4);
  if (q.kind === 'lights') { add('t_lantern', 'fire', 6); add('t_float', 'water', 8, 'water'); }
  if (q.kind === 'dance') { add('t_drum', 'fire', 1); add('t_lantern', 'fire', 3); }
  if (q.kind === 'table') { add('t_feast', 'fire', 2, 'solid', { laid: true }); add('t_lantern', 'fire', 3); }
  return out;
}
export const feastLine = (s, turn) => FEAST.lines[(turn + (s.folk.feast?.n ?? 0) * 3) % FEAST.lines.length];
