// Which of Ember’s notes stands in the margin today (data/margins.js): one on a
// page, about something one has met, the same all day. null until a page of the
// old notebook has been found, and when there is nothing to say.
import { MARGINS } from '../data/margins.js';
import { pagesFound } from '../data/notebook.js';
import { SEASONS, DAYS_PER_SEASON } from '../data/world.js';

export function marginFor(s, page) {
  const all = Object.hasOwn(MARGINS, page) ? MARGINS[page] : null; if (!all || !pagesFound(s)) return null;
  if (page === 'seasons') return all[SEASONS[Math.floor(s.time.day / DAYS_PER_SEASON) % SEASONS.length].name] ?? null;
  const met = Object.keys(all).filter((id) => (page === 'places' ? !!s.poi[id] : s.journal[`${page}:${id}`] !== undefined));
  return met.length ? all[met[(s.time.day * 5 + page.length) % met.length]] : null;
}
