// The building book: everything that can be raised, whether or not you can
// raise it yet; what each thing needs, where that comes from and what it opens
// up; and the one building you have set your mind on. Pure: no DOM.
import { BUILDING_BY_ID, buildingCost } from '../data/buildings.js';
import { RECIPES } from '../data/recipes.js';
import { ITEM_BY_ID } from '../data/items.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { POI_BY_ID } from '../data/world.js';
import { PATRONS } from '../data/commissions.js';
import { RANKS, WAYS } from '../data/trade.js';
import { count, isKnown, level } from './progress.js';
import { likelyMaterial } from './guide.js';

// The stations in the order one comes to them: a thing belongs to the first.
const ORDER = ['hand', 'workbench', 'sawmill', 'carpentry', 'carving', 'cooking'];
const at = (r) => ORDER.indexOf(r.station), firstAt = (id) => RECIPES.filter((r) => r.out[id]).sort((a, b) => at(a) - at(b))[0]?.station;
const short = (id) => ITEM_BY_ID[id]?.name ?? id;

// How one comes to know it: { t: words, n, of }, or null for what is known from
// the start. `shy`: the valley's own surprises. They have a hint, and no name.
const SHY = ['flows', 'neighbours', 'turns', 'cat', 'notebook', 'met'];
export function howKnown(s, def) {
  const u = def.unlock; if (!u || isKnown(s, def)) return null;
  if (u.built) return { t: `Raise a ${BUILDING_BY_ID[u.built].name.toLowerCase()} first`, see: u.built };
  if (u.poi) { const p = POI_BY_ID[u.poi]; return { t: p?.place && p.place !== 'vale' ? 'Somebody in another valley knows how. A dock is the way there' : 'Something to find in the woods shows how' }; }
  if (u.friend) { const n = s.commissions?.by?.[u.friend[0]] || 0; return { t: `A keepsake from ${PATRONS[u.friend[0]].name}, who pins notes to the board`, n, of: u.friend[1], gift: true }; }
  if (u.trade) { const way = Object.keys(u.trade).find((w) => s.trade?.way === w) ?? Object.keys(u.trade)[0], r = RANKS[way][u.trade[way]].name, a = /^[AEIOU]/.test(r) ? 'an' : 'a'; return { t: Object.keys(u.trade).length > 1 && !s.trade?.way ? 'For those who have come some way in either trade' : `${WAYS[way].name}: as ${a} ${r}` }; }
  if (u.item) return { t: `Have ${short(u.item).toLowerCase()} in your hands once` };
  if (u.anyItem) return { t: u.anyItem.some((id) => id.endsWith('_figured')) ? 'Find a piece of rare grain, or a silverwood log' : 'Bind a wreath, whatever the season' };
  if (u.mastery) return { t: `${u.mastery[0][0].toUpperCase()}${u.mastery[0].slice(1)} ${u.mastery[1]}`, n: level(s, u.mastery[0]), of: u.mastery[1] };
  if (SHY.some((k) => u[k] !== undefined)) return { t: { flows: 'The water has something to do with it', neighbours: 'It takes more people than there are here now', turns: 'Something that turns will give you the idea', cat: 'Somebody small has to move in first', notebook: 'It is drawn in somebody’s notebook' }[SHY.find((k) => u[k] !== undefined)] ?? 'You will know when', shy: true };
  return { t: 'You will know when', shy: true };
}
// Homes belong to those who are on their way, and are talked about then.
export const inBook = (s, def) => !def.module && (!def.settler || isKnown(s, def));

// Where a material comes from, in a few words, and what gives it.
export function whereFrom(s, id) {
  if (id === 'coin') return { t: s.trade?.way ? 'From your trade' : 'From a trade of your own, later on' };
  const log = id.match(/^(\w+)_(log|seed)$/);
  if (log && SPECIES_BY_ID[log[1]]) { const sp = SPECIES_BY_ID[log[1]]; return { t: `Fell ${/^[aeiou]/i.test(sp.short) ? 'an' : 'a'} ${sp.short.toLowerCase()}`, sp: sp.id }; }
  if (['bark', 'branch', 'resin'].includes(id)) return { t: id === 'resin' ? 'From pines and cedars' : 'From any tree you fell' };
  const here = (x) => x.station === 'hand' || s.buildings.some((q) => BUILDING_BY_ID[q.type]?.station === x.station);
  const r = RECIPES.filter((x) => x.out[id]).sort((a, b) => isKnown(s, b) - isKnown(s, a) || here(b) - here(a) || (here(a) ? b.out[id] - a.out[id] : at(a) - at(b)))[0];
  if (!r) return { t: 'You will come across it' };
  if (r.unlock?.item && !s.seen[r.unlock.item]) { const w = whereFrom(s, r.unlock.item); if (w.sp) return w; }
  const from = Object.entries(r.in).map(([i, n]) => `${n} ${short(i).toLowerCase()}`).join(', '), place = BUILDING_BY_ID[r.station];
  return { t: r.station === 'hand' ? `By hand: ${from}` : place && !here(r) ? `Made at a ${place.name.toLowerCase()}` : `Make it: ${from}`, recipe: r.id, station: r.station, ready: Object.entries(r.in).every(([i, n]) => count(s, i) >= n) && here(r) };
}

// What stands between you and it: rows of { id, have, need, from }, and the sums.
export function standing(s, def, mat = likelyMaterial(s, def)) {
  const rows = Object.entries(buildingCost(def, mat)).map(([id, need]) => ({ id, need, have: count(s, id), from: whereFrom(s, id) }));
  const need = rows.reduce((a, r) => a + r.need, 0), have = rows.reduce((a, r) => a + Math.min(r.have, r.need), 0), how = howKnown(s, def);
  return { rows, need, have, how, mat, ready: !how && have >= need };
}

// What it is good for: things made there, and buildings that wait for them.
export function opensUp(s, def) {
  const makes = def.station ? RECIPES.filter((r) => r.station === def.station) : [], things = [...new Set(makes.flatMap((r) => Object.keys(r.out)))];
  const only = things.filter((id) => firstAt(id) === def.station);
  const next = Object.values(BUILDING_BY_ID).filter((b) => inBook(s, b) && b.id !== def.id && (b.unlock?.built === def.id || Object.keys(b.cost ?? {}).some((id) => only.includes(id)))).sort((a, b) => (a.category === 'garden') - (b.category === 'garden')).slice(0, 4);
  // Timber from further away is not talked about before one has had it.
  const spoken = (id) => { const sp = ITEM_BY_ID[id].species; return s.seen[id] || (!id.startsWith('mw_') && (!sp || !makes.some((r) => r.out[id] && r.unlock && !isKnown(s, r)))); };
  return { things: things.filter(spoken).sort((a, b) => only.includes(b) - only.includes(a)).slice(0, 7), next };
}

// ---------- The one you have set your mind on
export function readTrack(o) { return o && typeof o === 'object' && BUILDING_BY_ID[o.id] && !BUILDING_BY_ID[o.id].module ? { id: o.id, mat: typeof o.mat === 'string' && BUILDING_BY_ID[o.id].slot?.options.includes(o.mat) ? o.mat : null, told: !!o.told } : null; }
export function track(game, id, mat = null) {
  const s = game.state; s.track = id ? readTrack({ id, mat }) : null;
  if (s.track) s.track.told = standing(s, BUILDING_BY_ID[id], mat ?? undefined).ready;
  game.emit('track', { id }); return s.track;
}
// The same shape as a goal, so that the tag and the light can be used for it.
export function trackGoal(s) {
  const def = s.track && BUILDING_BY_ID[s.track.id]; if (!def) return null;
  const st = standing(s, def, s.track.mat ?? undefined);
  return { id: `build:${def.id}`, build: def.id, st, title: st.ready ? `${def.name}: ready to build` : st.how ? def.name : `${def.name} · ${st.have} of ${st.need}`, hint: st.how ? `${st.how.t}.` : '' };
}
// Has the last piece come? Told once for each time it does.
export function watchTrack(game) {
  const s = game.state, g = trackGoal(s); if (!g) return null;
  if (g.st.ready && !s.track.told) { s.track.told = true; game.emit('buildReady', { id: g.build, mat: s.track.mat ?? g.st.mat }); return g; }
  if (!g.st.ready) s.track.told = false;
  return null;
}
