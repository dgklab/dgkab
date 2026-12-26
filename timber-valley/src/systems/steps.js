// The big goal one is on the way to, as it is shown (ui/goalCard.js,
// docs/DESIGN.md, “The first night”). A chapter (data/chapters.js) is what one
// works towards; the first ones come as a card, once, and then rest as a tab
// that says how far it is. Pure: no DOM.
//
// `state.shown` = { chapter: 1, night: 1 }: the cards that have been. Worlds
// from before there were cards have seen the one they are in.
import { CHAPTERS } from '../data/chapters.js';
import { currentChapter, isDone, progress } from './chapters.js';
import { costOfGoal } from './guide.js';
import { count } from './progress.js';
import { ITEM_BY_ID } from '../data/items.js';

const CARDS = CHAPTERS.filter((c) => c.card);
export function readShown(o, s) {
  if (o && typeof o === 'object' && !Array.isArray(o)) return Object.fromEntries([...CARDS.map((c) => c.id), 'night', 'dusk'].filter((k) => Object.hasOwn(o, k) && o[k]).map((k) => [k, 1]));
  const now = currentChapter(s)?.id; return { night: 1, dusk: 1, ...Object.fromEntries(CARDS.filter((c) => c.id === now || isDone(s, c)).map((c) => [c.id, 1])) };
}
// The card that has not been shown yet, or null: { id, title, line, first }.
export function cardDue(s) {
  if ((s.place ?? 'vale') !== 'vale') return null; const c = currentChapter(s); if (!c?.card || s.shown[c.id]) return null;
  return { id: c.id, title: c.title, line: s.mend?.lit !== undefined && c.seen ? c.seen : c.card, first: c.id === CARDS[0].id };
}
// The step one is at: { say, part } where `part` is 0 to 1 of the whole chapter.
// With something to gather it says how much there is of what is missing.
export function stepNow(game) {
  const s = game.state, p = progress(s), goal = game.currentGoal(); if (!p || !goal) return null;
  const name = p.steps.find((q) => q.now).name, c = costOfGoal(game, goal.id), rows = Object.entries(c?.cost ?? {}); if (!rows.length) return { say: name, part: p.n / p.of };
  const have = rows.reduce((n, [id, q]) => n + Math.min(q, count(s, id)), 0), all = rows.reduce((n, [, q]) => n + q, 0), short = rows.find(([id, q]) => count(s, id) < q);
  const say = !short ? c.ready : `${count(s, short[0])} of ${short[1]} ${many(plain(short[0]), short[1])}`;
  return { say, id: short?.[0] ?? null, part: (p.n + 0.9 * have / all) / p.of };
}
// The kind of wood is in the little picture beside it (`id`).
const plain = (id) => { const it = ITEM_BY_ID[id], name = it.name.toLowerCase(); return it.species && name.includes(' ') ? name.slice(name.indexOf(' ') + 1) : name; };
const many = (t, n) => (n < 2 ? t.replace(/(ch|sh)es$/, '$1') : /s$|cord|resin|bark|veneer/.test(t) ? t : /ch$/.test(t) ? `${t}es` : `${t}s`);
