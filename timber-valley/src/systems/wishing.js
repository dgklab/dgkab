// The way to each wish (data/wishes.js), for “Show me”. Pure: no DOM.
//
// WAYS[id](game) returns what guide.js knows how to light, best first:
//   { build } { make } { want } { fell } { poi } { board } { heal } { plant }
//   { sail: place } { plan } { frame } { at: something with x and z }
// and last, when there is nothing to light, an honest line on why: { say }.
import { SPECIES } from '../data/species.js';
import { POIS, WILDLIFE } from '../data/world.js';
import { ITEMS } from '../data/items.js';
import { RECIPES } from '../data/recipes.js';
import { BUILDING_BY_ID } from '../data/buildings.js';
import { DISHES } from '../data/dishes.js';
import { FISH } from '../data/fish.js';
import { PATRONS } from '../data/commissions.js';
import { PLACES } from '../data/places.js';
import { arcTeller } from './arcs.js';
import { SEASONAL } from '../data/seasonal.js';
import { WHITTLED, whittledId } from '../data/whittling.js';
import { canFell } from './forest.js';
import { stationCount } from './crafting.js';
import { isKnown } from './progress.js';
import { fishHere, waterAt } from './fishing.js';
import { isBed, bedtime } from './sleep.js';
import { seasonalNow } from './seasonal.js';
import { canOffer } from './table.js';
import { asker } from './moments.js';

const has = (s, id) => (s.inventory[id] || 0) > 0;
const here = (s) => s.place ?? 'vale';
const homeOf = (o) => o.place ?? 'vale';
const metAll = (s, kind, list) => list.filter((o) => s.journal[`${kind}:${o.id}`] === undefined);
const away = (s, list) => PLACES.filter((p) => p.id !== here(s) && list.some((o) => homeOf(o) === p.id)).map((p) => ({ sail: p.id }));
const nearest = (s, list) => list.slice().sort((a, b) => Math.hypot(a.x - s.player.x, a.z - s.player.z) - Math.hypot(b.x - s.player.x, b.z - s.player.z))[0];

// Trees still to know, or to know better: here first, then over the water.
const trees = (kind) => ({ state: s }) => { const list = metAll(s, kind, SPECIES.filter((sp) => sp.inSlice)); return [...list.filter((sp) => homeOf(sp) === here(s)).map((sp) => ({ fell: sp.id })), ...away(s, list), { say: 'The kinds you lack do not stand within reach just now.' }]; };

// Only in one valley; the rest are met anywhere.
const RANGE = { fox: ['vale'], deer: ['vale', 'meadow'], chamois: ['alpine'], eagle: ['alpine'], heron: ['meadow'], swan: ['meadow'], dragonfly: ['meadow'] };
const HOUR = { day: 'by day', dusk: 'at dusk', night: 'at night', wet: 'when it rains', any: 'at any hour' };
function animals(game) {
  const s = game.state, t = s.time.t, dusk = t > 0.68 && t < 0.84, left = metAll(s, 'wildlife', WILDLIFE), free = left.filter((w) => w.when !== 'healed');
  const now = (w) => w.when === 'any' || (w.when === 'day' && !game.isNight) || (w.when === 'night' && game.isNight) || (w.when === 'dusk' && dusk) || (w.when === 'wet' && s.weather.type === 'rain');
  const local = free.filter((w) => !RANGE[w.id] || RANGE[w.id].includes(here(s)));
  if (local.some(now)) return [{ say: 'Somebody you have not met is about just now. Go for a quiet walk, and look between the trees.' }];
  const other = PLACES.filter((p) => p.id !== here(s) && free.some((w) => RANGE[w.id]?.includes(p.id) && now(w))).map((p) => ({ sail: p.id }));
  return [...other, ...(free.length ? [] : [{ heal: true }]), { say: local.length ? `Somebody you have not met comes out ${HOUR[local[0].when]}.` : 'Worn places that heal bring somebody back with them.' }];
}

function fishing(game) {
  const s = game.state, t = game.terrain;
  if (!has(s, 'fishing_rod')) return [{ make: 'fishing_rod' }];
  const left = metAll(s, 'fish', FISH), waters = ['river', 'mere', 'pond', 'sea'].filter((w) => fishHere(game, w).some((f) => left.includes(f)));
  let best = null, bd = Infinity;
  if (waters.length) for (let z = 0; z < t.H; z++) for (let x = 0; x < t.W; x++) {
    const d = Math.hypot(x + 0.5 - s.player.x, z + 0.5 - s.player.z);
    if (d < bd && waters.includes(waterAt(game, x, z)) && game.canStandBy(x, z)) { bd = d; best = { x, z }; }
  }
  if (best) return [{ at: best }];
  const season = game.season.id, night = game.isNight, now = (f) => (!f.seasons || f.seasons.includes(season)) && (!f.when || (f.when === 'night') === night);
  return [...PLACES.filter((p) => p.id !== here(s) && left.some((f) => f.places?.includes(p.id) && now(f))).map((p) => ({ sail: p.id })),
    { say: left.some((f) => f.when === 'night') && !night ? 'The ones you have not met here bite at night.' : 'The ones you have not met bite in another season.' }];
}

function supper(game) {
  const s = game.state, left = DISHES.filter((d) => d.fan && s.journal[`favourite:${d.fan}`] === undefined), ready = left.filter((d) => has(s, d.id));
  for (const v of game.visitors.people()) if (ready.some((d) => d.fan === v.patron) && canOffer(game, v)) return [{ at: v }];
  if (ready.length) return [{ board: true }, { say: `You are carrying something ${PATRONS[ready[0].fan].name.split(' ').at(-1)} would love. People come by when a note on the board can be answered, and friends when you ask them over.` }];
  if (!stationCount(s, 'cooking')) return [{ build: 'campfire' }];
  return [...left.map((d) => (isKnown(s, RECIPES.find((r) => r.id === d.id)) ? { make: d.id } : { want: d.in })), ...away(s, left.flatMap((d) => SPECIES.filter((sp) => d.in[`${sp.id}_seed`]))), { say: 'What you have not cooked yet grows in another season.' }];
}

function masterworks(game) {
  const s = game.state, left = ITEMS.filter((it) => it.tags.includes('masterwork') && !has(s, it.id) && !s.stats.crafted?.[it.id]);
  const ready = left.filter((it) => has(s, `${it.species}_figured`)), wood = left.filter((it) => !ready.includes(it)).map((it) => it.species);
  if (!stationCount(s, 'carving') && (ready.length || here(s) === 'vale')) return here(s) === 'vale' ? [{ build: 'carving' }] : [{ sail: 'vale' }];
  // Ancient and golden trees always hold figured timber; any other tree may.
  const sure = nearest(s, s.trees.filter((t) => !t.stump && (t.golden || t.stage === 4) && wood.includes(t.sp) && canFell(s, t).ok && game.canStandBy(t.x, t.z)));
  const kinds = SPECIES.filter((sp) => wood.includes(sp.id));
  return [...ready.map((it) => ({ make: it.id })), ...(sure ? [{ at: sure }] : []), ...kinds.filter((sp) => homeOf(sp) === here(s)).map((sp) => ({ fell: sp.id })), ...away(s, kinds)];
}

const NOTES = [{ board: true }, { say: 'Nothing on the board can be helped along just now. New notes come by themselves.' }];

export const WAYS = {
  // Whoever has something to ask (systems/moments.js), wherever they are.
  asked: (game) => { const id = asker(game.state), v = game.folk?.list.find((q) => q.patron === id && q.state !== 'in'); return [...(v ? [{ at: v }] : []), { say: 'Asleep just now. It can wait until morning.' }]; },
  spring: (game) => { const W = game.terrain.W, i = game.state.brook?.spring; return i === undefined ? [] : [{ at: { x: i % W, z: Math.floor(i / W) } }]; },
  mail: (game) => { const W = game.terrain.W, i = game.state.brook?.spring; return i === undefined ? [] : [{ at: { x: i % W, z: Math.floor(i / W) } }]; },
  yard: (game) => { const t = game.folk?.touches.find((q) => q.yard && q.ask); return t ? [{ at: t }] : []; },
  door: (game) => { const t = game.folk?.touches.find((q) => q.door); return [...(t ? [{ at: t }] : [])]; },
  arc: (game) => { const id = arcTeller(game.state), v = game.folk?.list.find((q) => q.patron === id && q.state !== 'in'); return [...(v ? [{ at: v }] : []), { say: 'Asleep just now. It will keep until tomorrow.' }]; },
  tale: (game) => { const id = game.state.folk.tale?.by, v = game.folk?.list.find((q) => q.patron === id && q.state !== 'in'); return [...(v ? [{ at: v }] : []), { say: 'Asleep just now. It will be no less true tomorrow.' }]; },
  work: (game) => { const t = game.folk?.touches.find((q) => q.work && q.work === game.state.folk.work?.id); return [...(t ? [{ at: t }] : []), { say: 'That is all for today.' }]; },
  // What is going on today (systems/days.js): the next thing to touch.
  today: (game) => { const f = game.folk, now = f?.today, p = game.state.player, near = (f?.touches ?? []).filter((t) => t.today && !now?.got.includes(t.i)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)), t = near.find((q) => q.end) ?? (near[0]?.model === 't_step' ? near.sort((a, b) => b.i - a.i)[0] : near[0]); return [...(t && !now.done ? [{ at: t }] : []), { say: 'That is all for today.' }]; },
  upstairs: ({ state: s }) => (s.frame ? [{ frame: true }] : [{ plan: 'cottage' }]),
  lights: () => [{ build: 'torch' }],
  friends: () => NOTES,
  old_friend: () => NOTES,
  watermill: () => [{ build: 'watermill' }],
  turning: ({ state: s, terrain: { W } }) => {
    if (here(s) !== 'vale') return [{ sail: 'vale' }]; if (!s.brook) return [{ say: 'First there has to be water. It will come up by itself, some morning.' }];
    if (s.journal.brook_lake === undefined) return [{ at: { x: s.brook.spring % W, z: Math.floor(s.brook.spring / W), spring: true } }];
    const wheel = s.buildings.find((b) => b.type === 'little_wheel'); return !s.known.little_wheel ? [{ say: 'The water runs. By tomorrow you will have thought of something for it to do.' }] : [wheel ? { at: wheel } : { build: 'little_wheel' }];
  },
  lodge: () => [{ build: 'mountain_lodge' }],
  wildlife: animals,
  angler: fishing,
  supper,
  masterworks,
  meadows: ({ state: s }) => [here(s) === 'meadow' ? { poi: 'meadow_landing' } : { sail: 'meadow' }],
  planter: () => [{ plant: true }],
  landmarks: (game) => {
    const s = game.state, left = POIS.filter((p) => !s.poi[p.id]), at = game.terrain.pois, first = nearest(s, left.filter((p) => at[p.id]).map((p) => ({ id: p.id, x: at[p.id].x, z: at[p.id].z })));
    return first ? [{ poi: first.id }] : away(s, left);
  },
  healed: ({ state: s }) => [{ heal: true }, ...((s.sites ?? []).some((c) => !c.done && c.heal > 0) ? [] : PLACES.filter((p) => p.id !== here(s) && (s.elsewhere?.[p.id]?.sites ?? [{}]).some((c) => !c.done)).map((p) => ({ sail: p.id }))), { say: 'You have done your part. Now the ground only needs time.' }],
  exquisite: trees('exquisite'),
  species: trees('species'),
  furnish: ({ state: s }) => {
    const all = [s, ...Object.values(s.elsewhere ?? {})].flatMap((p) => p.modules ?? []), left = ['f_bed', 'f_table', 'f_chair'].filter((k) => !all.some((m) => m.m === k));
    const room = s.modules.filter((m) => m.m === 'm_floor').some((f) => !s.modules.some((m) => m.x === f.x && m.z === f.z && m.lv === f.lv && BUILDING_BY_ID[m.m].role === 'furniture'));
    return room ? left.map((k) => ({ build: k })) : [{ build: 'm_floor' }];
  },
  sleep: ({ state: s }) => {
    const bed = nearest(s, [...s.buildings.filter((b) => isBed(b.type)), ...s.modules.filter((m) => isBed(m.m) && !m.lv)]);
    if (!bed) return here(s) === 'vale' ? [{ build: 'cabin' }] : [{ sail: 'vale' }];
    return bedtime(s) ? [{ at: bed }] : [{ say: 'Your bed is made. It is for when evening has come.' }];
  },
  cat: (game) => {
    const s = game.state;
    if (here(s) !== 'vale') return [{ sail: 'vale' }];
    if (game.cat.here && s.cat) return [{ at: game.cat }];
    const roof = s.buildings.some((b) => isBed(b.type)) || s.modules.some((m) => m.m === 'f_bed' && !m.lv);
    return roof ? [{ say: 'There is nothing to do but live here. Somebody may come by.' }] : [{ build: 'cabin' }];
  },
  tune: ({ state: s }) => {
    if (!has(s, 'kantele')) return [{ make: 'kantele' }];
    const seat = nearest(s, s.buildings.filter((b) => ['campfire', 'bench'].includes(b.type) || BUILDING_BY_ID[b.type]?.seat));
    return [seat ? { at: seat } : { build: 'campfire' }];
  },
  whittle: ({ state: s }) => [...WHITTLED.filter((w) => !s.stats.crafted?.[whittledId(w.of)] && isKnown(s, RECIPES.find((r) => r.id === whittledId(w.of)))).map((w) => ({ make: whittledId(w.of) })), { say: 'You can whittle the animals you have met. The others are still out there: go for a quiet walk.' }],
  evening: (game) => {
    const s = game.state, v = game.visitors.people().find((q) => q.evening && !(q.later > 0));
    if (v) return [{ at: v }];
    if (here(s) !== 'vale') return [{ sail: 'vale' }];
    if (!game.visitors.fires().length && !game.visitors.chairs().length) return [{ build: 'campfire' }];
    if (!game.visitors.friends().length) return NOTES;
    return [{ say: s.asked.length ? `${PATRONS[s.asked[0]].name} will be here at dusk. Be at home by then.` : 'Everything is ready. Ask a friend over under Journal › People, and they come at dusk.' }];
  },
  year: (game) => {
    const s = game.state, now = seasonalNow(s), done = (w) => has(s, w) || s.stats.crafted?.[w] > 0;
    if (!done(now.wreath)) return [{ make: now.wreath }, { say: 'You have picked all there is today. More will have come up by tomorrow.' }];
    const i = SEASONAL.indexOf(now), next = [1, 2, 3].map((k) => SEASONAL[(i + k) % 4]).find((q) => !done(q.wreath));
    return [{ say: `This season’s wreath is bound. The next one is for ${next?.season ?? 'another year'}.` }];
  },
};
