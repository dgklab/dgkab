// Aunt Hedvig comes to see for herself, the day after her last letter, and
// every spring from then on. She has seen what you have built, and says so.
// Nothing is asked of you, and nothing is missed if you are out in the woods:
// until you have said hello she comes again the next day (systems/visitors.js).
import { SKINS, HAIR_COLORS, HAT_COLORS, JACKET_COLORS, TROUSER_COLORS, SCARF_COLORS } from './look.js';
import { PATRONS } from './commissions.js';
import { PEOPLE, TIERS } from './people.js';
import { SITE_BY_ID } from './restoration.js';
import { DAYS_PER_SEASON } from './world.js';

export const HEDVIG = {
  name: 'Aunt Hedvig', role: 'family, come to see for herself',
  about: 'Your aunt, who writes the letters. Her mother was the child at the weaver’s, and she has kept every tall tale since.',
  look: { skin: SKINS[0], hairColor: HAIR_COLORS[4], hair: 'bun', beard: 'none', hatStyle: 'none', hat: HAT_COLORS[3], jacket: JACKET_COLORS[1], trousers: TROUSER_COLORS[2], face: 'glasses', neck: 'scarf', scarf: SCARF_COLORS[3], coat: 'knitted', pack: 'basket' },
};
// Whose child she is, is hers to say (hedvigSays).
const BEFORE = 'Your aunt, who writes the letters. She has kept every tall tale about Ember, and has never said who told them to her.';
export const aboutHedvig = (s) => (s.supper && !s.seen.second_cup ? BEFORE : HEDVIG.about);
export const whoIs = (id) => (id === 'hedvig' ? HEDVIG : Object.hasOwn(PATRONS, id ?? '') ? PATRONS[id] : null);
export const lookOfPerson = (id) => (id === 'hedvig' ? HEDVIG : PEOPLE[id])?.look;

export const CUP = 'second_cup';
const HELLO = [
  (n) => `${n ? `${n}! ` : ''}Stand still and let me look. You have Ember’s hands. We say that about everybody, but this time it is true.`,
  () => 'So this is the house built in one night, singing. It has a very good door. I shall tell them that you sang.',
  () => 'I have brought something. You remember the second cup, with the ribbon? I have taken the ribbon off. There. Now it has been used. Keep it by you.',
];
// Who the child was, and whose ribbon it is: hers to say, where nobody has said it before.
const TELLS = () => 'My mother wove that ribbon. She was the child at the weaver’s. She had nobody, until Ember came back every autumn. I have taken it off. Now the cup has been used.';
const AGAIN = [
  (n) => `${n ? `${n}! ` : ''}It is spring, and I said I would come. Do not put anything away on my account.`,
  () => 'They all want to come, you know. I told them that the boat is very small. It is not that small.',
];
const ALWAYS = [
  'When you were little you buried a spoon and watered it for a week. We should have known.',
  'Ember would have liked you. Ember would never have said so. You would have found something tarred in the morning.',
  'I am not crying. It is the smoke. I know that there is no smoke.',
];
const every = (s) => [s, ...Object.values(s.elsewhere ?? {})];
const built = (s, t) => every(s).some((p) => p.buildings?.some((b) => b.type === t));
const sum = (o) => Object.values(o ?? {}).reduce((a, b) => a + b, 0);
// [what she has seen, what she says about it]; the first are the biggest.
const SEEN = [
  [(s) => built(s, 'pavilion'), () => 'That roof rings! Nobody told me that it rings. I stood under it for a quarter of an hour with a great deal to say, and said none of it.'],
  [(s) => (s.stats.planted || 0) >= 10, (s) => `You have planted ${s.stats.planted} trees. At the birthday I shall say ${Math.ceil(s.stats.planted * 3 / 100) * 100}. If I tell them the truth they will think that I exaggerate.`],
  [(s) => every(s).some((p) => p.sites?.some((c) => c.done)), (s) => `They told me on the boat about ${SITE_BY_ID[every(s).flatMap((p) => p.sites ?? []).find((c) => c.done).id].name.replace(/^The /, 'the ')}. Green again! Ember walked past it every day and sighed, Mother said.`],
  [(s) => every(s).reduce((n, p) => n + (p.modules?.length ?? 0), 0) >= 20, () => 'You drew that house yourself, wall by wall? Ember could not draw. In the first drawing of the cabin the door is on the roof.'],
  [(s) => best(s), (s) => `I met ${PATRONS[best(s)].name} on the way, who spoke of nothing but you. I said that I was the aunt. Then we both had something in our eye.`],
  [(s) => s.cat, (s) => `I have been introduced to ${s.cat.name ?? 'the cat'}. We have agreed that you may both go on living here.`],
  [(s) => built(s, 'mountain_lodge') || built(s, 'stilt_house'), () => 'And another house, over the water! Ember rowed there every summer and slept under the boat. You can see that somebody has learned something.'],
  [(s) => sum(Object.fromEntries(Object.entries(s.stats.crafted ?? {}).filter(([k]) => k.startsWith('mw_')))) > 0, () => 'You carved that? Mother had one chair from Ember. Nobody was allowed to sit in it, and everybody had.'],
  [(s) => built(s, 'bridge'), () => 'I walked over your bridge, and then back again, to be sure. Both ways work.'],
];
function best(s) {
  const by = Object.entries(s.commissions?.by ?? {}).filter(([k, n]) => Object.hasOwn(PATRONS, k) && !PATRONS[k].place && n >= TIERS[2]).sort((a, b) => b[1] - a[1])[0];
  return by?.[0] ?? null;
}
export const seenBy = (s) => SEEN.filter(([is]) => is(s)).map(([, say]) => say(s));

const YEAR = DAYS_PER_SEASON * 4;
// `state.hedvig` = { n: visits so far, day: of the last one }.
export const readHedvig = (o) => (o && Number.isInteger(o.n) && o.n > 0 && Number.isInteger(o.day) ? { n: o.n, day: o.day } : { n: 0, day: -1 });
const owes = (s) => !!s.supper && !s.seen[CUP];
export function isDue(s) {
  const { n, day } = s.hedvig, d = s.time.day;
  if (s.legend.you === undefined || d <= s.legend.you || (s.place ?? 'vale') !== 'vale') return false;
  if (owes(s)) return d > day; // you never came to the end of it: she comes again
  return !n || (d % YEAR < DAYS_PER_SEASON && Math.floor(d / YEAR) > Math.floor(day / YEAR));
}
// Her `turn`th line of this visit; { line, gift } where she gives you the cup.
export function hedvigSays(s, turn) {
  if (s.hedvig.n > 1 && turn === 0 && owes(s)) return { line: TELLS(), gift: true };
  const first = s.hedvig.n <= 1, open = first ? HELLO : AGAIN;
  if (turn < open.length) return { line: (first && turn === 2 && s.supper ? TELLS : open[turn])(s.forester), gift: first && turn === 2 };
  const rest = seenBy(s), k = turn - open.length;
  // Another year she begins with something she did not come to last time.
  const list = [...rest, ...ALWAYS];
  return { line: list[(k + (first ? 0 : (s.hedvig.n - 1) * 3)) % list.length], gift: false };
}
