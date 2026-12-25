// The goal, seen in the valley: where what one is working towards could stand
// (a faint outline), and where to look when a chapter opens
// (docs/DESIGN.md, “Clear from the start”). Only a suggestion: nothing is kept
// free, and one can build wherever one likes. Pure: no DOM, nothing is saved.
import { BUILDING_BY_ID } from '../data/buildings.js';
import { canPlace, leadsAcross } from './construction.js';
import { currentChapter } from './chapters.js';
import { nearestSpot } from './spots.js';

const has = (s, type) => s.buildings.some((b) => b.type === type), of = (s, ...types) => types.map((t) => s.buildings.find((b) => b.type === t)).find(Boolean);
// What the chapter one is in will put up, once one knows where it belongs.
export function wanted(s) {
  if ((s.place ?? 'vale') !== 'vale') return null; const c = currentChapter(s)?.id, left = (id) => !s.goalsDone[id];
  if (c === 'smoke' && left('g_bridge') && s.across && !has(s, 'bridge')) return 'bridge';
  if (c === 'roof' && left('g_cabin') && has(s, 'carpentry') && !has(s, 'cabin')) return 'cabin';
  if (c === 'beyond' && left('g_sail') && !has(s, 'dock')) return 'dock';
  return null;
}
const fits = (game, q) => canPlace(game, q.type, q.x, q.z, q.rot).ok && (q.type !== 'bridge' || leadsAcross(game, q.x, q.z, q.rot));
function find(game, type) {
  const s = game.state, start = game.terrain.start;
  if (type === 'bridge') { const [x, z] = s.across.end; return nearestSpot((a, b, r) => fits(game, { type, x: a, z: b, rot: r }), x, z, [0, 1], 60); }
  const by = of(s, ...(type === 'cabin' ? ['workbench', 'carpentry'] : ['cabin', 'workbench'])) ?? start, x = Math.floor(by.x), z = Math.floor(by.z);
  // Beside the yard, not in the middle of it.
  const room = (a, b) => s.buildings.every((o) => Math.hypot(o.x - a, o.z - b) > 3);
  return (type === 'cabin' && nearestSpot((a, b, r) => room(a, b) && fits(game, { type, x: a, z: b, rot: r }), x, z, [0], 14)) || nearestSpot((a, b, r) => fits(game, { type, x: a, z: b, rot: r }), x, z, [0, 1, 2, 3], 60);
}
// { type, x, z, rot, mat } or null. It stays where it is for as long as it fits.
export function outlineFor(game) {
  const type = game.guest ? null : wanted(game.state), was = game.outline; if (!type) return (game.outline = null);
  if (was?.type === type && (was.none ? was.none === game.state.buildings.length : fits(game, was))) return was.none ? null : was;
  const at = find(game, type), slot = BUILDING_BY_ID[type].slot;
  game.outline = at ? { type, ...at, mat: slot ? slot.options[0] : null } : { type, none: game.state.buildings.length }; return at ? game.outline : null;
}
// Where to look when this chapter opens, or null: { x, z }.
export function aimAt(game, id = currentChapter(game.state)?.id) {
  const s = game.state, poi = (k) => { const p = game.terrain.pois[k]; return p ? { x: p.x, z: p.z } : null; }; if (game.guest || (s.place ?? 'vale') !== 'vale') return null;
  if (id === 'start' || id === 'light') return poi('old_cabin');
  if (id === 'smoke') return s.across?.at ? { x: s.across.at[0], z: s.across.at[1] } : null;
  if (id === 'roof') return poi('workshop_ruin');
  if (id === 'grove') return poi('mist_pool');
  if (id === 'people') { const b = of(s, 'cabin'); return b ? { x: b.x, z: b.z } : null; }
  if (id === 'beyond') { const q = of(s, 'dock') ?? outlineFor(game); return q ? { x: q.x, z: q.z } : null; }
  return null;
}
// What has changed when a chapter is done, to be looked at for a moment: { x, z } or null.
export function endAt(game, id) {
  const s = game.state; if (game.guest || (s.place ?? 'vale') !== 'vale') return null;
  const mid = (b) => { if (!b) return null; const [w, d] = BUILDING_BY_ID[b.type].size, turned = (b.rot ?? 0) % 2; return { x: b.x + (turned ? d : w) / 2, z: b.z + (turned ? w : d) / 2, type: b.type }; };
  const spot = (q) => (q ? { x: q.x + 0.5, z: q.z + 0.5 } : null);
  if (id === 'start') return (s.poi.old_cabin && spot(game.terrain.pois.old_cabin)) || (spot(s.trees.filter((t) => t.planted && !t.stump).sort((a, b) => (b.day ?? 0) - (a.day ?? 0) || b.id - a.id)[0]) ?? mid(of(s, 'workbench')));
  if (id === 'light') return endAt(game, 'start');
  if (id === 'smoke') return mid(of(s, 'bridge'));
  if (id === 'roof') return mid(of(s, 'cabin'));
  if (id === 'people') return mid(s.buildings.find((b) => b.type.startsWith('home_')) ?? of(s, 'notice_board'));
  if (id === 'grove') return mid(of(s, 'pavilion'));
  if (id === 'beyond') return spot((s.sites ?? []).filter((c) => c.done).sort((a, b) => b.day - a.day)[0]) ?? mid(of(s, 'dock'));
  return null;
}
