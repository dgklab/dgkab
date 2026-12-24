// The raw materials, and how one gets to know them: one at a time.
import { ITEM_BY_ID } from '../data/items.js';
import { SPECIES_BY_ID, SLICE_SPECIES } from '../data/species.js';
import { FAMILIES, RARITY } from '../data/materials.js';
import { SEASONAL } from '../data/seasonal.js';
import { RECIPES } from '../data/recipes.js';
import { BUILDINGS } from '../data/buildings.js';
import { isKnown } from './progress.js';

// What a tree gives, in the order one learns to see it.
export const ORDER = ['log', 'seed', 'bark', 'branch', 'resin'];
export const kindOf = (id) => ITEM_BY_ID[id]?.kind;
export const metKind = (s, kind) => Object.keys(s.seen).some((id) => kindOf(id) === kind);
const sorts = { log: 0, branch: 1, bark: 2, resin: 3, seed: 4, figured: 5 };
export const inOrder = (yields) => Object.entries(yields).sort(([a], [b]) => (sorts[kindOf(a)] ?? 9) - (sorts[kindOf(b)] ?? 9));

// ", bark, branches and perhaps seeds": those you know. One you do not is only hinted at.
export function givesOf(s, spId) {
  const sp = SPECIES_BY_ID[spId], all = ['bark', 'branch', ...(sp.resin ? ['resin'] : []), 'seed'];
  const name = { bark: 'bark', branch: 'branches', resin: 'resin', seed: 'seeds' }, met = all.filter((k) => metKind(s, k)).map((k) => name[k]);
  const words = [...met, ...(met.length < all.length ? ['something new'] : [])];
  return words.length === 1 ? ` and ${words[0]}` : `, ${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;
}

// One thing at a time. A tree that gives you a new kind of timber gives nothing
// else that is new, and otherwise one new thing is found in it. What you have
// not learnt to see stays in the woods. Changes `yields`.
export function oneNewThing(s, sp, yields, int) {
  const had = (k) => metKind(s, k), wood = !s.seen[`${sp.id}_log`], first = !had('log'), rare = Object.keys(yields).find((id) => kindOf(id) === 'figured' && !s.seen[id]);
  const next = wood || rare ? null : ORDER.find((k) => !had(k) && (k !== 'resin' || sp.resin > 0));
  for (const id of Object.keys(yields)) if (kindOf(id) !== 'log' && kindOf(id) !== 'figured' && !had(kindOf(id)) && kindOf(id) !== next) delete yields[id];
  if (next) { const id = next === 'seed' ? `${sp.id}_seed` : next; yields[id] ??= int(1, 2); }
  return first ? 'log' : next;
}

// ---- What it is for: read from the plans and the recipes.
export function usesOf(s, id) {
  const it = ITEM_BY_ID[id], fits = (b) => b.cost?.[id] || (b.slot && it.species && it.tags.includes(b.slot.tag) && b.slot.options.includes(it.species));
  const list = [...BUILDINGS.filter((b) => fits(b) && !b.settler).map((b) => ({ id: b.id, name: b.name, kind: 'building', known: isKnown(s, b) })), ...RECIPES.filter((r) => r.in[id]).map((r) => ({ id: r.id, name: ITEM_BY_ID[Object.keys(r.out)[0]].name, kind: 'recipe', known: isKnown(s, r) }))];
  return list.filter((u, i) => list.findIndex((q) => q.name === u.name) === i);
}
export function treesOf(id) {
  const it = ITEM_BY_ID[id]; if (['cord', 'varnish'].includes(id)) return [];
  if (it.species) return [SPECIES_BY_ID[it.species]];
  return id === 'resin' ? SLICE_SPECIES.filter((sp) => sp.resin > 0) : id === 'bark' || id === 'branch' ? SLICE_SPECIES : [];
}
export const rarityOf = (id) => (kindOf(id) === 'figured' ? 'rare' : RARITY[id] ?? SPECIES_BY_ID[ITEM_BY_ID[id].species]?.rarity ?? 'common');
export const familyOf = (id) => FAMILIES[kindOf(id)] ?? (SEASONAL.some((q) => q.plant === id) ? FAMILIES.plant : null);

// The card for something you have for the first time, or null: seeds, say, are
// told of once, and a new kind of timber every time.
export function cardFor(game, id) {
  const s = game.state, it = ITEM_BY_ID[id], kind = it.kind, fam = FAMILIES[kind]; if (!fam || game.guest) return null;
  const others = Object.keys(s.seen).filter((k) => k !== id && kindOf(k) === kind).length;
  if (others && kind !== 'log' && kind !== 'figured') return null;
  const sp = SPECIES_BY_ID[it.species], uses = usesOf(s, id).filter((u) => u.known), wood = kind === 'log' && others;
  return { id, k: kind === 'figured' ? 'A rare find' : wood ? 'A new timber' : 'Something new', name: it.name, short: kind === 'figured' ? '' : wood ? `${sp.uses}.` : fam.short ?? '', from: kind === 'log' && sp ? `The trunk of ${/^[AEIOU]/.test(sp.name) ? 'an' : 'a'} ${sp.name}` : fam.from,
    text: wood ? sp.desc : kind === 'figured' ? sp.figured.desc : fam.text, matters: wood ? `${sp.uses}. ${sp.epithet}` : fam.matters, uses: uses.slice(0, 4).map((u) => u.name), more: Math.max(0, uses.length - 4) };
}
export function readGot(s) {
  const out = {}; for (const [id, n] of Object.entries(s.got && typeof s.got === 'object' ? s.got : {})) if (ITEM_BY_ID[id] && Number.isFinite(n) && n > 0) out[id] = Math.floor(n);
  if (s.got && typeof s.got === 'object') return out;
  // A valley from before anybody counted: at least what you have now, and a log or more for every tree.
  for (const [id, n] of Object.entries(s.inventory)) if (ITEM_BY_ID[id]) out[id] = Math.max(out[id] || 0, n);
  for (const [sp, n] of Object.entries(s.stats?.felled ?? {})) if (ITEM_BY_ID[`${sp}_log`]) out[`${sp}_log`] = Math.max(out[`${sp}_log`] || 0, n);
  return out;
}
