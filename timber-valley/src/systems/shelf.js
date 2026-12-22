// Things of your own, set out on tables and bookshelves in your houses. Pure.
//
// A piece of furniture with `holds` in data/buildings.js can carry one item
// (`piece.on` = item id). It is taken from the bag and goes back there when it
// is swapped, put away, or the furniture is taken down.
import { ITEMS, ITEM_BY_ID } from '../data/items.js';
import { BUILDING_BY_ID } from '../data/buildings.js';
import { addItem, removeItems, hasAll } from './progress.js';

export const canStandOut = (id) => typeof id === 'string' && Object.hasOwn(ITEM_BY_ID, id) && (['masterwork', 'carving', 'wreath', 'plant', 'food'].some((t) => ITEM_BY_ID[id].tags.includes(t)) || id === 'bark_basket' || id === 'second_cup');
export const holds = (m) => !!BUILDING_BY_ID[m.m]?.holds;
export const toSetOut = (state) => ITEMS.filter((it) => canStandOut(it.id) && (state.inventory[it.id] || 0) > 0);

// Set `id` out on a table or shelf, or put away what stands there (null).
export function setOut(game, m, id) {
  if (!holds(m) || (id !== null && (!canStandOut(id) || !hasAll(game.state, { [id]: 1 })))) return false;
  if (id !== null) removeItems(game, { [id]: 1 });
  putAway(game, m);
  if (id !== null) m.on = id;
  game.emit('moduleTurned', { module: m });
  return true;
}
export function putAway(game, m) { if (!m.on) return; const id = m.on; delete m.on; if (canStandOut(id)) addItem(game, id, 1, 'refund'); }
