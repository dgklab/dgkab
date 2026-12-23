// What is going on today (data/days.js). Pure; no DOM.
//
// state.folk also holds
//   today – { day, id, n, got, done, at } or null: at = where a trail goes
//   days  – id -> the day you last did it
//   kept  – id -> [x, z] of things that are left standing for good
import { DAYS, DAY_BY_ID } from '../data/days.js';
import { ITEM_BY_ID } from '../data/items.js';
import { SEASONS, DAYS_PER_SEASON } from '../data/world.js';
import { mulberry32, hashString } from '../core/rng.js';
import { addItem } from './progress.js';
import { skyToday, skyYesterday } from './skies.js';

export const MORNING = 0.27, AGAIN = 8; // when it begins; days before the same thing comes back
const spot = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isInteger);
const num = (v, d = 0) => (Number.isFinite(v) && v >= 0 ? v : d);
const obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
export function readDays(f) {
  const t = f.today, ok = t && Object.hasOwn(DAY_BY_ID, t.id);
  return {
    today: ok ? { day: num(t.day), id: t.id, n: num(t.n) | 0, got: Array.isArray(t.got) ? t.got.filter(Number.isInteger).slice(0, 9) : [], done: !!t.done, at: Array.isArray(t.at) ? t.at.filter(spot).slice(0, 24) : [] } : null,
    days: Object.fromEntries(Object.entries(obj(f.days)).filter(([k, v]) => Object.hasOwn(DAY_BY_ID, k) && Number.isFinite(v))),
    kept: Object.fromEntries(Object.entries(obj(f.kept)).filter(([k, p]) => DAY_BY_ID[k]?.lasts && spot(p))),
  };
}
const season = (s) => SEASONS[Math.floor(s.time.day / DAYS_PER_SEASON) % 4].id;
const homes = (s) => Object.keys(s.folk.who);
// What could happen today, new things first.
export function couldBe(s) {
  const f = s.folk, here = homes(s), list = DAYS.filter((d) => !d.sky && (!d.who || here.includes(d.who)) && (!d.two || here.length > 1) && (!d.seasons || d.seasons.includes(season(s))) && !f.kept[d.id]);
  const r = mulberry32(hashString(`${s.seed}:day:${s.time.day}`)), mix = list.map((d) => [r(), d]).sort((a, b) => a[0] - b[0]).map((e) => e[1]);
  return [...mix.filter((d) => f.days[d.id] === undefined), ...mix.filter((d) => s.time.day - f.days[d.id] >= AGAIN).sort((a, b) => f.days[a.id] - f.days[b.id])];
}
// On a day unlike the others there is something that belongs to it, when it has
// begun; what is left of a night lies there in the morning. Null: a usual day.
function ofSky(s) {
  const now = skyToday(s), last = skyYesterday(s), f = s.folk;
  if (last?.next && !f.kept[last.day]) return s.time.t < MORNING ? [] : [DAY_BY_ID[last.day]];
  if (!now) return null;
  const on = !now.next && s.time.t >= now.from + 0.03 && s.time.t <= now.to - 0.05;
  return on ? [DAY_BY_ID[now.day]] : now.from > 0.7 ? null : []; // before a night like that, a day like any other
}
// In the morning. `folk` finds the places (systems/folk.js).
export function begin(game, folk, may = true) {
  const s = game.state, f = s.folk;
  if (f.today && f.today.day !== s.time.day) { f.today = null; folk.stale = true; }
  // What fell the first night is found whether anybody lives here or not.
  const last = skyYesterday(s); if (!may || (!homes(s).length && !last?.next) || f.door?.day === s.time.day) return false; // the green door is news enough
  const special = ofSky(s), night = s.time.t > 0.72 && special?.length, key = s.time.day + (night ? 0.5 : 0);
  if (folk.quiet === key || (f.today && !(night && f.today.id !== special[0].id))) return false;
  if (night) f.today = null;
  if (special ? !special.length : s.time.t < MORNING || s.time.t > 0.7) return false;
  folk.quiet = key; // once a day, whether anything comes of it or not
  if (f.feast && !f.feast.held && s.time.day >= f.feast.day) return false; // the evening is enough
  for (const d of special ?? couldBe(s).slice(0, 4)) {
    f.today = { day: s.time.day, id: d.id, n: 0, got: [], done: false, at: [] };
    if (d.kind === 'trail') { f.today.at = folk.trail(d.spots[0].n, `${s.time.day}`); if (f.today.at.length < 6) { f.today = null; continue; } }
    folk.layout();
    if (!folk.touches.some((t) => t.today)) { f.today = null; continue; } // nowhere to put it
    game.emit('today', { id: d.id, day: d });
    return true;
  }
  return false;
}
// What stands there because of it, in the form of touchesOf (data/settlers.js).
const letterOf = (s) => (s.forester ?? '').normalize('NFD').replace(/[^A-Za-z]/g, '')[0]?.toUpperCase() ?? null;
export function todayTouches(s) {
  const f = s.folk, out = [], t = f.today, d = t && DAY_BY_ID[t.id];
  const add = (day, p, a, b, more) => out.push({ key: `today:${more.keep ? 'kept' : t.day}:${day.id}:${a}:${b}`, id: day.who ?? homes(s)[0] ?? 'uses', with: homes(s).find((k) => k !== (day.who ?? homes(s)[0])), model: p.model, kind: ['t_kitestuck', 't_tinydoor'].includes(p.model) ? 'tree' : p.kind, where: p.where, f: (b + 1) / (p.n + 1), says: day.title, ...more });
  for (const [id, p] of Object.entries(f.kept)) add(DAY_BY_ID[id], DAY_BY_ID[id].spots[0], 0, 0, { keep: true, at: p, opts: { n: DAY_BY_ID[id].n ?? 0 } });
  if (!d || f.kept[d.id]) return out;
  if (d.kind === 'trail') {
    const last = t.at.length - 1;
    for (let i = 0; i < Math.min(last, t.n + 3); i++) { const [x, z] = t.at[i], [a, b] = t.at[i + 1]; add(d, d.spots[0], 0, i, { today: true, i, fixed: [x, z], opts: { ...d.spots[0].opts, a: Math.atan2(a - x, b - z), i } }); }
    if (t.n >= last - 2) add(d, d.spots[1], 1, 0, { today: true, end: true, fixed: t.at[last], opts: {} });
    return out;
  }
  if (t.done && (d.kind === 'find' || (d.take && d.kind === 'one'))) return out;
  if (t.done && d.then) { add(d, d.then, 9, 0, { today: true, opts: {} }); return out; }
  for (const [a, p] of d.spots.entries()) for (let b = 0; b < p.n; b++) {
    const got = t.got.includes(b);
    if (got && d.take && d.kind === 'collect') continue;
    add(d, p, a, b, { today: true, i: b, opts: { ...p.opts, i: b, on: got, n: t.n, ...(p.model === 't_initial' ? { of: letterOf(s) } : {}) } });
  }
  return out;
}
// Further along the tracks: more of them show.
export function follow(s) {
  const t = s.folk.today, p = s.player; if (!t || t.done || DAY_BY_ID[t.id].kind !== 'trail') return false;
  const was = t.n; while (t.n < t.at.length - 1 && t.at.slice(t.n, t.n + 3).some(([x, z]) => Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z) < 2.4)) t.n++;
  return t.n !== was;
}
// You have touched it. Returns { line, done, fx, by, ways? } or null.
export function touchToday(game, t, way = null) {
  const s = game.state, f = s.folk, now = f.today, d = now && DAY_BY_ID[now.id];
  if (t.keep) return { line: DAY_BY_ID[t.key.split(':')[2]].done, done: true, old: true };
  if (!d || !t.today || game.guest) return null;
  if (now.done) return { line: d.done, by: d.who, done: true, old: true };
  let line = null;
  if (d.kind === 'trail') { if (!t.end) return { line: 'The tracks go on.', fx: null }; }
  else if (d.kind === 'collect') { if (now.got.includes(t.i)) return null; now.got.push(t.i); if (now.got.length < d.spots[0].n) line = d.lines[(now.got.length - 1) % d.lines.length]; }
  else if (d.kind === 'steps') { now.n++; if (now.n < d.n) line = d.lines[now.n - 1]; }
  else if (d.kind === 'swap' && !d.ways[way]) return { line: d.hint, ways: d.ways };
  if (line === null) {
    now.done = true; f.days[d.id] = s.time.day; s.journal[`day:${d.id}`] ??= s.time.day; s.stats.days = (s.stats.days || 0) + 1;
    if (d.lasts) { const p = game.folk.touches.find((q) => q.today && !q.end); if (p) f.kept[d.id] = [p.x, p.z]; }
    for (const [id, n] of Object.entries((d.kind === 'swap' ? d.ways[way].gift : d.gift) ?? {})) if (ITEM_BY_ID[id]) addItem(game, id, n, 'gift');
    game.emit('todayDone', { id: d.id, day: d });
  }
  game.folk?.layout();
  return { line: line ?? d.done, done: line === null, fx: d.fx ?? null, jump: !!d.jump, by: line === null && d.kind === 'find' ? d.who : null };
}
