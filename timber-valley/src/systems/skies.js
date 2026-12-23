// When a day is unlike the others (data/skies.js). Pure; no DOM.
//
// state.folk also holds
//   sky   – { id, day, omen, on }: the latest one or the one that is coming
//   skies – id -> the day it was last here
import { SKIES, SKY_BY_ID } from '../data/skies.js';
import { SEASONS, DAYS_PER_SEASON } from '../data/world.js';
import { PATRONS } from '../data/commissions.js';
import { mulberry32, hashString } from '../core/rng.js';

export const SKY_REST = 3, SKY_AGAIN = 10; // days between two of them; days before the same one comes back
const EVENING = 0.62, FADE = 0.025;
const num = (v) => Number.isFinite(v) && v >= 0;
const obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
export function readSkies(f) {
  const k = f.sky, ok = k && typeof k === 'object' && Object.hasOwn(SKY_BY_ID, k.id) && num(k.day);
  return { sky: ok ? { id: k.id, day: Math.floor(k.day), omen: !!k.omen, on: !!k.on } : null, skies: Object.fromEntries(Object.entries(obj(f.skies)).filter(([id, d]) => Object.hasOwn(SKY_BY_ID, id) && num(d))) };
}
const people = (s) => Object.keys(s.folk?.who ?? {});
const at = (s, back = 0) => { const k = s.folk?.sky; return k && k.day === s.time.day - back && (s.place ?? 'vale') === 'vale' ? SKY_BY_ID[k.id] : null; };
// The one that belongs to today, whatever the hour.
export const skyToday = (s) => at(s);
export const skyDay = (s) => (at(s)?.from ?? 1) < 0.7; // it takes the day, not only the night
export const skyYesterday = (s) => (s.folk?.sky?.on ? at(s, 1) : null);
// The one that is over the valley now, and how much of it: { id, k } or null.
export function skyNow(s) {
  const d = at(s); if (!d) return null; const t = s.time.t, k = Math.min(1, (t - d.from) / FADE, (d.to - t) / FADE);
  return k > 0 ? { id: d.id, k } : null;
}
// What it could be on a given day: those not yet seen first.
export function couldCome(s, day) {
  const f = s.folk, season = SEASONS[Math.floor(day / DAYS_PER_SEASON) % 4].id, r = mulberry32(hashString(`${s.seed}:sky:${day}`));
  const mix = SKIES.filter((k) => k.seasons.includes(season)).map((k) => [r(), k]).sort((a, b) => a[0] - b[0]).map((e) => e[1]);
  return [...mix.filter((k) => f.skies[k.id] === undefined), ...mix.filter((k) => day - f.skies[k.id] >= SKY_AGAIN)];
}
export function updateSkies(game) {
  const s = game.state, f = s.folk, day = s.time.day, t = s.time.t; if (game.guest || (s.place ?? 'vale') !== 'vale') return;
  // The very first night, before one knows what kind of place this is.
  if (!f.sky && day === 0 && t > EVENING && t < SKY_BY_ID.stars.from) f.sky = { id: 'stars', day: 0, omen: true, on: false };
  if (t > EVENING && t < 0.97 && people(s).length && (!f.sky || day - f.sky.day >= SKY_REST - 1 + (hashString(`${s.seed}:${f.sky.day}`) % 2)) && !(f.feast && !f.feast.held)) {
    const next = couldCome(s, day + 1)[0]; if (next) f.sky = { id: next.id, day: day + 1, omen: false, on: false };
  }
  const k = f.sky; if (!k) return;
  const def = SKY_BY_ID[k.id];
  if (!k.omen && k.day === day + 1 && t > EVENING + 0.04) { k.omen = true; const who = people(s); game.emit('omen', { id: k.id, by: who[hashString(`${s.seed}:omen:${day}`) % who.length], line: def.omen }); }
  const now = skyNow(s); if (!now) return;
  if (!k.on) { k.on = true; f.skies[k.id] = day; s.journal[`sky:${k.id}`] ??= day; game.emit('sky', { id: k.id, sky: def }); }
  if (s.weather.type !== def.weather) { const was = s.weather.type; s.weather = { type: def.weather, left: 40 }; game.emit('weather', { type: def.weather, was }); }
}
// What somebody says about it, or null.
export function skyWord(s, n) {
  const now = skyNow(s); if (now) return SKY_BY_ID[now.id].says[n % 3];
  if (n > 0) return null;
  return skyYesterday(s)?.after ?? (omenNow(s) ? SKY_BY_ID[s.folk.sky.id].omen : null);
}
export const omenNow = (s) => !!s.folk?.sky?.omen && s.folk.sky.day === s.time.day + 1;
export const skyWas = (id) => SKY_BY_ID[id]?.was ?? null;
export const omenBy = (by) => PATRONS[by]?.name ?? null;
