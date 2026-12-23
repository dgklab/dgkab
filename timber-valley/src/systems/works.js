// The large thing that is being built, and those that stand (data/works.js).
// Pure; no DOM.
//
// state.folk also holds
//   work  – { id, n, day, pick: [a, b], at }: n parts done, the last on `day`; or null
//   works – id -> { day, pick, at, used }: finished ones
import { WORKS, WORK_BY_ID, WORK_ASK, WORK_AGAIN, WORK_TITLE, PARTS } from '../data/works.js';
import { mulberry32, hashString } from '../core/rng.js';

export const REST = 3;                                  // days between one and the next
const START = 0.29, EVENING = 0.72;                     // when a part begins; when they finish it themselves
const spot = (p) => (Array.isArray(p) && p.length === 2 && p.every(Number.isInteger) ? p : null);
const num = (v, d = 0) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : d);
const obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
const picks = (p) => [0, 1].map((i) => ([0, 1, 2].includes(p?.[i]) ? p[i] : null));
const known = (id) => Object.hasOwn(WORK_BY_ID, id);
export function readWorks(f) {
  const works = Object.fromEntries(Object.entries(obj(f.works)).filter(([id, w]) => known(id) && w && typeof w === 'object').map(([id, w]) => [id, { day: num(w.day), pick: picks(w.pick).map((v) => v ?? 0), at: spot(w.at), used: num(w.used) }]));
  const w = f.work, ok = w && typeof w === 'object' && known(w.id) && !works[w.id];
  return { work: ok ? { id: w.id, n: Math.min(PARTS - 1, num(w.n)), day: num(w.day), pick: picks(w.pick), at: spot(w.at) } : null, works };
}
const lives = (s) => Object.keys(s.folk?.who ?? {});
const left = (s) => WORKS.filter((w) => !s.folk.works[w.id]);
export function workDue(s) {
  const f = s.folk; if (f.work || lives(s).length < 2 || !left(s).length || (f.feast && !f.feast.held)) return false;
  const last = Math.max(-1, ...Object.values(f.works).map((w) => w.day));
  return last < 0 ? Object.keys(f.done).length >= 3 && !!f.feast : s.time.day >= last + REST;
}
// The question, put as the others are (systems/moments.js): one of three.
export function workQuestion(s) {
  const r = mulberry32(hashString(`${s.seed}:work:${Object.keys(s.folk.works).length}`)), list = left(s).map((w) => [r(), w]).sort((a, b) => a[0] - b[0]).slice(0, 3).map((e) => e[1]);
  return { title: WORK_TITLE, ask: Object.keys(s.folk.works).length ? WORK_AGAIN : WORK_ASK, ways: list.map((w) => ({ id: w.id, say: w.say, reply: w.reply, says: null })) };
}
export function startWork(game, id) { const s = game.state; s.folk.work = { id, n: 0, day: s.time.day, pick: [null, null], at: null }; game.folk?.layout(); }

// The part that can be done now, or null: { id, i, ...part }.
export function partNow(s) {
  const w = s.folk?.work; if (!w || s.time.day <= w.day || (s.time.day === w.day + 1 && s.time.t < START)) return null;
  return { id: w.id, i: w.n, ...WORK_BY_ID[w.id].parts[w.n] };
}
function finishPart(game, line, alone) {
  const s = game.state, f = s.folk, w = f.work, part = WORK_BY_ID[w.id].parts[w.n]; w.n++; w.day = s.time.day;
  const done = w.n === PARTS;
  if (done) { f.works[w.id] = { day: s.time.day, pick: w.pick.map((v) => v ?? 0), at: game.folk?.touches.find((t) => t.work === w.id)?.at ?? w.at, used: 0 }; f.work = null; s.journal[`work:${w.id}`] ??= s.time.day; s.stats.works = (s.stats.works || 0) + 1; }
  game.folk?.layout();
  game.emit('workPart', { id: w.id, part, line, alone, done });
  return { id: w.id, line, done, next: part.next };
}
// You lend a hand, or decide. Returns { line, done, next }, { ways } or null.
export function lendHand(game, way = null) {
  const s = game.state, p = partNow(s); if (!p || game.guest) return null;
  if (p.pick) { const c = p.pick[way]; if (!c) return { ways: p.pick, title: p.title, line: p.hint }; s.folk.work.pick[p.i < 3 ? 0 : 1] = c.v; return finishPart(game, c.line, false); }
  return finishPart(game, p.does, false);
}
export function updateWorks(game) {
  const s = game.state, p = partNow(s); if (!p || p.pick) return false;
  if (s.time.day === s.folk.work.day + 1 && s.time.t < EVENING) return false;
  finishPart(game, p.alone, true); return true;
}
// A while in the thing itself. Returns the next of its lines.
export function useWork(s, id) { const w = s.folk.works[id], u = WORK_BY_ID[id]?.use; return w && u ? u.lines[w.used++ % u.lines.length] : null; }

export function workTouches(s) {
  const f = s.folk, id = lives(s)[0], out = []; if (!id) return out;
  const add = (work, n, pick, at) => {
    const d = WORK_BY_ID[work], afloat = work === 'ship' && n === PARTS;
    out.push({ key: `work:${work}${afloat ? ':afloat' : ''}`, work, id, big: true, model: 't_work', kind: afloat ? 'water' : 'solid', where: afloat ? 'moor' : d.where, f: 0.5, at: at ?? undefined, says: d.name, opts: { of: work, n, a: pick[0] ?? 0, b: pick[1] ?? 0 } });
  };
  for (const [k, w] of Object.entries(f.works)) add(k, PARTS, w.pick, null);
  if (f.work) add(f.work.id, f.work.n, f.work.pick, null);
  return out;
}
// What tomorrow brings, or what waits for you today.
export function workWord(s) {
  const w = s.folk?.work; if (!w) return null; const p = partNow(s); if (p) return p.title;
  return w.n ? WORK_BY_ID[w.id].parts[w.n - 1].next : `Tomorrow you begin on ${WORK_BY_ID[w.id].name}`;
}
