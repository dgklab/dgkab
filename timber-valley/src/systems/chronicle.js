// The story so far: what the journal remembers, told season by season. Pure.
// Nothing is stored for it. Every "first" already has its day, so a game that
// was started long before this page existed has its story too.
import { BUILDING_BY_ID } from '../data/buildings.js';
import { DAYS_PER_SEASON, POI_BY_ID, SEASONS, WILDLIFE_BY_ID } from '../data/world.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { SITE_BY_ID } from '../data/restoration.js';
import { SEASONAL } from '../data/seasonal.js';
import { FISH } from '../data/fish.js';
import { DISH_BY_ID } from '../data/dishes.js';
import { KEEPS } from '../data/whittling.js';
import { PATRONS } from '../data/commissions.js';
import { TALE_BY_ID } from '../data/tales.js';
import { guestOf } from './supper.js';
import { telling } from './tales.js';
import { WORK_BY_ID } from '../data/works.js';
import { USE_PARTS } from '../data/uses.js';
import { PURPOSE_BY_ID } from '../data/purposes.js';
import { ARC_BY_ID } from '../data/arcs.js';
import { endOf } from './arcs.js';
import { CLEAR_BY_ID } from '../data/clearing.js';
import { DAY_BY_ID } from '../data/days.js';
import { skyWas } from './skies.js';
import { GATHER_BY_ID } from '../data/gathers.js';
import { MOMENT_BY_ID, FEAST } from '../data/moments.js';

const NTH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const number = (n) => COUNT[n] ?? String(n);
const and = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);
const the = (name) => (/^(the|grandmother|mossfall)\b/i.test(name) ? name.replace(/^The /, 'the ') : `the ${name}`);
// A few by name, and the rest as a number.
const some = (list, max, rest) => (list.length <= max ? and(list) : and([...list.slice(0, max - 1), `${number(list.length - max + 1)} ${rest}`]));

// The things one remembers having built, in words of their own.
const RAISED = {
  cabin: 'You raised a cabin, and slept under your own roof.',
  sawmill: 'The saw at the sawmill began to sing.',
  bridge: 'You laid a bridge, and the far shore was not far any more.',
  dock: 'You built a dock and looked out over the water.',
  carpentry: 'There was a carpenter’s workshop now, and it smelled of shavings.',
  carving: 'You opened a carving studio for the timber that deserved one.',
  notice_board: 'You put up a notice board, and people beyond the water heard of you.',
  pavilion: 'The Moon Pavilion was finished. You stood in it for a while without saying anything.',
  watermill: 'The river turned a wheel for you.',
  mountain_lodge: 'A lodge stood in the mountains, with a light in the window.',
  stilt_house: 'You built a house on legs, down where the river slows.',
  watchtower: 'From the watchtower you saw how much forest there was.',
  bench_two: 'You built the bench from the last page of the notebook. One end was already taken.',
  garden_bed: 'You turned the first earth beside the house and sowed.',
  year_pole: 'You raised a year pole.',
  arbour: 'You bent willow into an arbour and waited for the leaves.',
  freebuild: 'You drew a house of your own, wall by wall.',
};

function events(state) {
  const at = new Map(), put = (day, kind, what) => { if (!Number.isInteger(day) || day < 0) return; const n = Math.floor(day / DAYS_PER_SEASON); if (!at.has(n)) at.set(n, {}); (at.get(n)[kind] ??= []).push(what); };
  for (const [key, day] of Object.entries(state.journal ?? {})) { const [kind, id = kind] = key.split(':'); put(day, kind, id); }
  const every = [state, ...Object.values(state.elsewhere ?? {})];
  for (const p of every) for (const c of p.sites ?? []) if (c.done) put(c.day, 'healed', c.id);
  if (state.supper?.day) put(state.supper.day - 1, 'supper', guestOf(state));
  if (state.cat) put(state.cat.day, 'moggy', state.cat.name);
  return at;
}

function tell(e, state) {
  const out = [], has = (k) => e[k]?.length, names = (k, by, f = (x) => x) => (e[k] ?? []).map((id) => by[id] && f(by[id])).filter(Boolean);
  const sp = names('species', SPECIES_BY_ID, (x) => x.short.toLowerCase());
  if (sp.length) out.push(`You got to know the ${and(sp)}.`);
  const poi = names('poi', POI_BY_ID, (x) => the(x.name));
  if (poi.length) out.push(`${poi.length > 2 ? 'You walked far, and found' : 'You found'} ${and(poi)}.`);
  const built = [...(e.building ?? []), ...(e.freebuild ?? [])];
  for (const id of Object.keys(RAISED)) if (RAISED[id] && built.includes(id)) out.push(RAISED[id]);
  if (has('moggy')) out.push(e.moggy[0] ? `A cat moved in. You called it ${e.moggy[0]}.` : 'A cat moved in.');
  for (const s of names('healed', SITE_BY_ID)) out.push(`${s.name} turned green again, and a ${WILDLIFE_BY_ID[s.brings].name.toLowerCase()} moved in.`);
  for (const id of e.folk ?? []) if (PATRONS[id]) out.push(`${PATRONS[id].name} moved in, for good.`);
  if (e.supper) out.push(`There was a table outside Ember’s cabin one evening, and three bowls: ${PATRONS[e.supper[0]] ? `${PATRONS[e.supper[0]].name}’s, ` : ''}Tobben’s and yours.`);
  const said = (e.said ?? []).map((id) => state?.folk?.done?.[id] && MOMENT_BY_ID[id]?.ways[state.folk.done[id][0]]?.says).filter(Boolean);
  if (said.length) out.push(`Somebody asked what you thought, and since then ${and(said.slice(0, 3))}.`);
  for (const id of e.work ?? []) if (WORK_BY_ID[id]) out.push(`${WORK_BY_ID[id].name[0].toUpperCase()}${WORK_BY_ID[id].name.slice(1)} was finished, and everybody had had a hand in it.`);
  for (const id of e.clear ?? []) if (CLEAR_BY_ID[id]) out.push(`They asked about the wood by the houses, and since then ${CLEAR_BY_ID[id].says}.`);
  if (has('catdidit')) out.push('Now and then something stood outside your cabin that nobody would own up to. At least once it was the cat.');
  if (has('played')) out.push('There was a play about you, on a very small stage. You played the leading part.');
  if (has('painted')) out.push('You boiled your first colour, and painted with it.');
  { const to = names('answered', PATRONS, (p) => p.name.replace('Old ', '')); if (to.length) out.push(`Then ${and(to)} painted too, in something between your colour and ${to.length > 1 ? 'their own' : 'another'}.`); }
  if (e.pair?.length) out.push('By the spring stands something that neither of you made alone: every other part is yours, and every other came up with the water.');
  { const to = names('given', PATRONS, (p) => p.name.replace('Old ', '')); if (to.length) out.push(`You turned something on the lathe for ${and(to)}. Nobody asked what it was; they all knew at once.`); }
  { const w = names('what', PURPOSE_BY_ID, (p) => `“${p.name}”`); if (w.length) out.push(`${and(w)} got ${w.length > 1 ? 'their signs' : 'its sign'}, and nobody has asked since what it is for.`); }
  for (const id of e.arc ?? []) { const a = ARC_BY_ID[id], q = state && endOf(state, id); if (a && q) out.push(`“${a.title}” came to an end, and since then there is ${q.says}.`); }
  const used = (e.use ?? []).map((k) => USE_PARTS[k.split('.')[0]]?.[k.split('.')[1]]?.says).filter(Boolean);
  if (used.length) out.push(`You came upon ${and(used.slice(0, 3))}.`);
  for (const id of e.tale ?? []) { const t = TALE_BY_ID[id], r = state?.folk?.tales?.[id]; if (t && r) out.push(telling(id, r, 2)); }
  for (const k of e.feast ?? []) { const w = FEAST.ways.find((q) => q.key === k); if (w) out.push(`${w.says} came, and so did everybody.`); }
  for (const id of e.sky ?? []) if (skyWas(id)) out.push(`One day ${skyWas(id)}.`);
  if (e.spring_opened) out.push('A spring opened in the grass near the cabin.');
  if (e.brook_lake) out.push('The water from the spring was led all the way to the lake.');
  if (e.brook_mail) out.push('A boat that had sailed away came up again out of the spring, with writing on its sail.');
  if (e.hummed) out.push('Somebody began to hum the tune of the brook, nearly right.');
  { const by = names('turns', BUILDING_BY_ID, (x) => `the ${x.name.toLowerCase()}`); if (by.length) out.push(`The brook was set to turn ${and(by.slice(0, 4))}${by.length > 4 ? ' and more besides' : ''}.`); }
  if (e.brook_round) out.push('And it turned out where the water in the spring comes from.');
  { const by = names('by', GATHER_BY_ID, (x) => x.name.replace(/^(A|An) /, (q) => q.toLowerCase())); if (by.length) out.push(`${and(by)[0].toUpperCase()}${and(by).slice(1)} came to the brook.`); }
  if (e.green_door) out.push('One morning there was a boat by the shore, with a house on it, and a green door.');
  if (e.door_star) out.push('The star that had come down by the cabin was given back, and hangs on the roof of the boat.');
  if (e.door_open) out.push('The green door stood open, and nobody was in.');
  const days = (e.day ?? []).filter((id) => DAY_BY_ID[id]).length;
  if (days) out.push(days === 1 ? 'One morning was not like the others.' : `There were ${number(days)} mornings that were not like the others.`);
  const glory = (e.glory ?? []).map((q) => SEASONAL.find((d) => d.season === q)).filter(Boolean);
  for (const d of glory) out.push(`You met the ${d.tree.name}.`);
  const old = names('ancient', SPECIES_BY_ID, (x) => `an ancient ${x.short.toLowerCase()}`);
  if (old.length) out.push(`You stood before ${and(old)}.`);
  const rare = names('figured', SPECIES_BY_ID, (x) => x.figured?.name.toLowerCase());
  if (rare.length) out.push(`In the timber you found ${and(rare)}.`);
  const seen = names('wildlife', WILDLIFE_BY_ID, (x) => (x.id === 'firefly' ? 'fireflies' : `a ${x.name.toLowerCase()}`).replace(/^a (?=[aeio])/, 'an '));
  if (seen.length) out.push(`${some(seen, 4, 'others')[0].toUpperCase()}${some(seen, 4, 'others').slice(1)} let ${seen.length === 1 && seen[0] !== 'fireflies' ? 'itself' : 'themselves'} be seen.`);
  const fish = (e.fish ?? []).map((id) => FISH.find((f) => f.id === id)?.name.toLowerCase()).filter(Boolean);
  if (fish.length) out.push(`You sat by the water and met ${fish.length === 1 ? `your first ${fish[0]}` : `${number(fish.length)} kinds of fish`}, and let ${fish.length === 1 ? 'it' : 'them'} go.`);
  if (has('letter')) out.push(e.letter.length === 1 ? 'There was a letter in a bottle.' : `There were ${number(e.letter.length)} letters in bottles.`);
  if (has('family')) out.push('Aunt Hedvig came to see for herself, and you both drank from the second cup.');
  for (const k of e.favourite ?? []) { const d = Object.values(DISH_BY_ID).find((q) => q.fan === k); if (d && PATRONS[k]) out.push(`${PATRONS[k].name} had some of your ${d.name.toLowerCase()}, and then some more.`); }
  for (const k of e.keeps ?? []) if (PATRONS[k] && KEEPS[k]) out.push(`You gave ${PATRONS[k].name} a whittled ${KEEPS[k].of}, and saw that it was the right one.`);
  return out;
}

// [{ n, title, now, lines }], the first season first. Quiet ones are named
// together: nobody has to have done anything.
export function chronicle(state) {
  const at = events(state), last = Math.floor(state.time.day / DAYS_PER_SEASON), out = [];
  const title = (n) => { const y = Math.floor(n / 4), s = SEASONS[n % 4].name.toLowerCase(); return `The ${NTH[y] ?? `${y + 1}th`} ${s}`; };
  let quiet = 0;
  for (let n = 0; n <= last; n++) {
    const lines = at.has(n) ? tell(at.get(n), state) : [];
    if (!lines.length && n < last) { quiet++; continue; }
    if (quiet) { out.push({ n: n - 1, quiet, title: '', now: false, lines: [quiet === 1 ? 'Then came a quiet season, and the trees grew.' : quiet < 5 ? `Then came ${number(quiet)} quiet seasons, and the trees grew.` : 'Then came a long quiet time, and the trees grew.'] }); quiet = 0; }
    out.push({ n, title: title(n), now: n === last, lines: lines.length ? lines : ['It has only just begun.'] });
  }
  return out;
}

export const asText = (state) => `The story of ${state.forestName}\n\n${chronicle(state).map((c) => (c.title ? `${c.title}\n${c.lines.join(' ')}` : c.lines[0])).join('\n\n')}\n`;
