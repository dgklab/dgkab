// Eating, and offering something to eat. Pure. Nothing is needed and nothing
// is won: the forester never hungers, and a guest is just as glad without.
import { DISHES, DISH_BY_ID, FAVOURITE, THANKS } from '../data/dishes.js';
import { discover, hasAll, removeItems } from './progress.js';

export const dishesIn = (state) => DISHES.filter((d) => (state.inventory[d.id] || 0) > 0);

// Everybody has room for one thing a day.
export const canOffer = (game, v) => !game.guest && !!FAVOURITE[v?.patron] && v.fed !== game.state.time.day && v.state !== 'gone' && dishesIn(game.state).length > 0;

export function offer(game, v, id) {
  if (!DISH_BY_ID[id] || !canOffer(game, v) || !hasAll(game.state, { [id]: 1 })) return null;
  const s = game.state, had = (s.tasted[v.patron] ??= []), first = !had.includes(id), fan = DISH_BY_ID[id].fan === v.patron;
  removeItems(game, { [id]: 1 });
  v.fed = s.time.day; v.talk = Math.max(v.talk || 0, 14); v.wave = 1.6;
  if (first) had.push(id);
  if (fan) discover(game, `favourite:${v.patron}`, { kind: 'favourite', title: DISH_BY_ID[id].name, patron: v.patron });
  game.emit('offered', { patron: v.patron, dish: id, fan });
  return fan ? FAVOURITE[v.patron] : THANKS[(had.length + s.time.day) % THANKS.length];
}

export function eat(game, id) {
  if (!DISH_BY_ID[id] || game.guest || !hasAll(game.state, { [id]: 1 })) return null;
  removeItems(game, { [id]: 1 });
  game.emit('ate', { dish: id });
  return DISH_BY_ID[id].taste;
}

export const readTasted = (t) => Object.fromEntries(Object.entries(t && typeof t === 'object' && !Array.isArray(t) ? t : {})
  .filter(([k, l]) => Object.hasOwn(FAVOURITE, k) && Array.isArray(l)).map(([k, l]) => [k, [...new Set(l.filter((id) => typeof id === 'string' && Object.hasOwn(DISH_BY_ID, id)))]]));
