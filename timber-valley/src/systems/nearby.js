// What is around the forester, as a list: the way to play with VoiceOver, a
// switch or a keyboard, and for anyone who would rather not aim at things in
// the 3D world. Pure; App.goNear() acts on an entry just as a tap would.
//
// Entries: { kind, name, note, verb, dist, dir, ref }, nearest first.
import { placeText } from './ember.js';
import { knows } from './reading.js';
import { noteNews } from './note.js';
import { onStep } from './door.js';
import { bedOf, hasBrook } from './brook.js';
import { mailNow } from './downstream.js';
import { USES } from '../data/uses.js';
import { CROP_BY_ID, STAGE_WORDS } from '../data/garden.js';
import { stageOf } from './garden.js';
import { SPECIES, SPECIES_BY_ID } from '../data/species.js';
import { PLACE_BY_ID } from '../data/places.js';
import { BUILDING_BY_ID } from '../data/buildings.js';
import { POIS } from '../data/world.js';
import { SITE_BY_ID } from '../data/restoration.js';
import { ITEM_BY_ID } from '../data/items.js';
import { canFell } from './forest.js';
import { piecesLeft, frameStatus } from './outline.js';
import { stonesHere } from './greetings.js';
import { whoIs } from '../data/hedvig.js';
import { holds } from './shelf.js';
import { isBed, bedtime } from './sleep.js';
import { canFish, waterAt } from './fishing.js';
import { WATERS } from '../data/fish.js';
import { seasonalNow } from './seasonal.js';

const WINDS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
import { nameOf } from './yards.js';
import { onStones } from './oldyard.js';
export const windOf = (dx, dz) => WINDS[(Math.round(Math.atan2(dz, dx) / (Math.PI / 4)) + 8) % 8]; // north is -z

export function nearby(game, { reach = 14, limit = 24 } = {}) {
  const s = game.state, p = s.player, out = [];
  const add = (kind, name, verb, x, z, ref, note = '', r = reach) => {
    const dx = x - p.x, dz = z - p.z, dist = Math.hypot(dx, dz);
    if (dist <= r) out.push({ kind, name, verb, note, dist, dir: windOf(dx, dz), ref });
  };
  const closest = (list, n, x = (o) => o.x + 0.5, z = (o) => o.z + 0.5) => list.map((o) => [Math.hypot(x(o) - p.x, z(o) - p.z), o]).sort((a, b) => a[0] - b[0]).slice(0, n).map((e) => e[1]);

  for (const v of game.visitors?.people() ?? []) if (v.state !== 'gone' && !(v.later > 0)) add('person', whoIs(v.patron)?.name ?? 'Your host', 'Talk', v.x, v.z, v, v.humming ? 'Humming something' : whoIs(v.patron)?.role ?? '', 40);
  for (const t of (game.folk?.touches ?? []).filter((q) => q.work)) add('large', t.says[0].toUpperCase() + t.says.slice(1), s.folk.works[t.work] ? 'Go' : 'Look', t.x + 0.5, t.z + 0.5, t, s.folk.works[t.work] ? '' : 'Being built', 40);
  for (const t of (game.folk?.touches ?? []).filter((q) => q.door)) add('door', 'The green door', onStep(s) ? 'Look' : 'Go', t.x + 0.5, t.z + 0.5, t, onStep(s) ? 'Something on the step' : '', 40);
  for (const t of (game.folk?.touches ?? []).filter((q) => q.use)) add('use', USES[t.use].name, 'Look', t.x + 0.5, t.z + 0.5, t, 'Something of yours', 30);
  for (const t of (game.folk?.touches ?? []).filter((q) => q.ask || q.sign)) add('yard', t.sign ? nameOf(game, t.yard) : t.says[0].toUpperCase() + t.says.slice(1), 'Look', t.x + 0.5, t.z + 0.5, t, t.ask ? 'Not here before' : 'A place of yours', 30);
  for (const t of (game.folk?.touches ?? []).filter((q) => q.old)) add('touch', t.says[0].toUpperCase() + t.says.slice(1), 'Look', t.mid[0], t.mid[1], t, '', 20);
  for (const t of (game.folk?.touches ?? []).filter((q) => q.stack || q.horse)) add('touch', t.says[0].toUpperCase() + t.says.slice(1), 'Look', t.x + 0.5, t.z + 0.5, t, '', 20);
  for (const t of (game.folk?.touches ?? []).filter((q) => q.note)) add('note', 'What came of your note', 'Look', t.x + 0.5, t.z + 0.5, t, noteNews(s) ? 'New' : '', 38);
  for (const t of game.guest ? [] : (game.folk?.touches ?? []).filter((q) => q.trace || q.stage || q.pair)) add('touch', t.says[0].toUpperCase() + t.says.slice(1), 'Look', t.x + 0.5, t.z + 0.5, t, t.trace && !s.folk.trace.seen ? 'Not here yesterday' : t.stage && s.folk.play.up ? 'There is a play' : '', 38);
  // What is going on today; of a trail, the end you have come to.
  { const now = (game.folk?.touches ?? []).filter((t) => game.folk.fresh(t) && !s.folk.today.got.includes(t.i)), trail = now.some((t) => t.model === 't_step'); for (const t of trail ? now.slice(-1) : now) add('today', t.says, trail && !t.end ? 'Follow' : 'Look', t.x + 0.5, t.z + 0.5, t, 'Today', 40); }
  if (!game.guest && mailNow(s)) { const W = game.terrain.W, i = s.brook.spring; add('brook', 'A boat in the spring', 'Read', i % W + 0.5, Math.floor(i / W) + 0.5, { i }, 'There is something on the sail', 30); }
  if (s.brook) { const W = game.terrain.W, i = closest([...bedOf(s.brook).keys()].filter((k) => hasBrook(game, k % W, Math.floor(k / W))), 1, (k) => k % W + 0.5, (k) => Math.floor(k / W) + 0.5)[0]; if (i !== undefined) add('brook', s.brook.links.length ? 'The brook' : 'A spring', 'Look', i % W + 0.5, Math.floor(i / W) + 0.5, { i }, s.brook.met ? '' : 'It is not led anywhere yet', 30); }
  if (game.cat?.here && s.cat) add('cat', s.cat.name ?? 'A cat', 'Stroke', game.cat.x, game.cat.z, game.cat, game.cat.pose === 'curl' ? 'Asleep' : '', 20);
  // Trees: the two nearest of every kind that are ready.
  for (const sp of SPECIES) {
    const grown = s.trees.filter((t) => t.sp === sp.id && !t.stump && t.stage >= 3 && t !== game.glory?.tree && game.regionAt(t.x, t.z) === game.regionAt(p.x, p.z));
    for (const t of closest(grown, 2)) add('tree', `${t.stage === 4 ? 'Ancient ' : ''}${sp.name}`, canFell(s, t).ok && knows(s, sp.id) ? 'Fell' : 'Look', t.x + 0.5, t.z + 0.5, t, canFell(s, t).ok ? '' : 'Needs a better tool');
  }
  const y = game.glory;
  if (y) add('tree', s.forage.met ? y.def.tree.name : 'A tree unlike the others', 'Look', y.tree.x + 0.5, y.tree.z + 0.5, y.tree, '', 20);
  for (const q of closest(game.openPatches ?? [], 3)) add('plant', ITEM_BY_ID[seasonalNow(s).plant].name, 'Pick', q.x + 0.5, q.z + 0.5, q, `${q.n} to pick`);
  for (const b of closest(s.buildings, 8)) { const def = BUILDING_BY_ID[b.type]; const st = stageOf(b); add('building', def.name, def.station || ['notice_board', 'garden_bed'].includes(b.type) ? 'Use' : 'Go', b.x + 0.5, b.z + 0.5, b, st >= 0 ? `${CROP_BY_ID[b.crop].name}, ${STAGE_WORDS[st]}` : ''); }
  // Furniture that does something, on the storey you are on.
  const useful = (s.modules ?? []).filter((m) => m.lv === (p.lv || 0) && (holds(m) || isBed(m.m)));
  for (const m of closest(useful, 4)) add('module', BUILDING_BY_ID[m.m].name, isBed(m.m) && bedtime(s) ? 'Sleep' : 'Use', m.x + 0.5, m.z + 0.5, m, m.on ? ITEM_BY_ID[m.on]?.name ?? '' : '');
  const left = piecesLeft(game);
  if (left.length) { const f = frameStatus(game), q = closest(left, 1)[0]; add('frame', f.name, 'Look', q.x + 0.5, q.z + 0.5, s.frame, `A house marked out, ${f.left} of ${f.total} pieces to go`); }
  for (const def of POIS) { const at = game.terrain.pois[def.id]; if (!at) continue; const known = !!s.poi[def.id]; add('poi', known ? placeText(s, def.id).name : 'Something you have not seen before', 'Go', at.x + 0.5, at.z + 0.5, def.id, '', known ? reach : 26); }
  for (const c of closest(stonesHere(s), 4)) add('stone', 'A painted stone', 'Read', c.x + 0.5, c.z + 0.5, c, `From ${c.name}`);
  for (const c of s.sites ?? []) if (!c.done && s.journal[`site:${c.id}`] !== undefined) add('site', SITE_BY_ID[c.id].name, 'Go', c.x + 0.5, c.z + 0.5, c, 'Worn ground, to plant');
  // The nearest water, for whoever has a rod.
  if (canFish(game)) {
    const t = game.terrain, px = Math.floor(p.x), pz = Math.floor(p.z); let best = null, bd = 13;
    for (let z = Math.max(0, pz - 12); z < Math.min(t.H, pz + 13); z++) for (let x = Math.max(0, px - 12); x < Math.min(t.W, px + 13); x++) { const d = Math.hypot(x - px, z - pz); if (d < bd && waterAt(game, x, z)) { bd = d; best = [x, z]; } }
    if (best) add('water', WATERS[waterAt(game, ...best)], 'Fish', best[0] + 0.5, best[1] + 0.5, best);
  }
  // Guests look, and leave everything as it is.
  if (game.guest) for (let i = out.length; i--;) { const e = out[i]; if (e.kind === 'person' || e.kind === 'cat') continue; if (!['building', 'poi', 'tree'].includes(e.kind)) out.splice(i, 1); else { e.verb = 'Go'; if (e.kind !== 'poi') e.note = ''; } }
  return out.sort((a, b) => a.dist - b.dist).slice(0, limit);
}
export const whereIs = (e) => (e.dist < 1.8 ? 'right beside you' : `${Math.round(e.dist)} steps ${e.dir}`);

// The nearest tile where something can be planted, from where the forester is.
export function plantingSpot(game, canPlant, r = 6) {
  const px = Math.floor(game.state.player.x), pz = Math.floor(game.state.player.z);
  let best = null, bd = Infinity;
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    const d = Math.hypot(dx, dz);
    if (d >= 1 && d < bd && game.regionAt(px + dx, pz + dz) === game.regionAt(px, pz) && canPlant(game, px + dx, pz + dz).ok && !onStones(game, px + dx, pz + dz)) { bd = d; best = [px + dx, pz + dz]; }
  }
  return best;
}

// Timber you are short of that no tree here can give: the valley where that
// tree grows, if you have been there. `needs` is { itemId: n }.
export function growsElsewhere(state, needs) {
  const found = [];
  for (const [id, n] of Object.entries(needs)) {
    const sp = SPECIES_BY_ID[ITEM_BY_ID[id]?.species], home = sp && (sp.place ?? 'vale');
    if (!sp || (state.inventory[id] || 0) >= n || (![`${sp.id}_log`, `${sp.id}_seed`].includes(id) && state.inventory[`${sp.id}_log`] > 0)) continue;
    if (home === (state.place ?? 'vale') || (home !== 'vale' && !state.elsewhere?.[home])) continue;
    if (state.trees.some((t) => t.sp === sp.id && !t.stump) || found.some((f) => f.species === sp)) continue;
    found.push({ species: sp, place: PLACE_BY_ID[home] });
  }
  return found;
}
