// Something needed: how much one has, and, when a tree gives it, a button that
// lights those trees up (systems/sources.js, main.js: showGiving).
import { ITEM_BY_ID } from '../data/items.js';
import { fromTrees } from '../systems/sources.js';
import { isTimber } from '../systems/stack.js';
import { itemIcon } from './icons.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const known = new Map(), woods = (id) => { if (!known.has(id)) known.set(id, fromTrees(id)); return known.get(id); };
// `flat` where it stands inside another button.
export function needChip(id, have, need, flat = false) {
  const cls = `req${have < need ? ' short' : ''}`, name = ITEM_BY_ID[id].name, at = isTimber(id) ? ' at home' : '', body = `<span class="mini">${itemIcon(id)}</span><b>${have}</b>/${need} ${esc(name)}`;
  return flat || !woods(id) ? `<span class="${cls}"${at ? ` title="You have ${have}${at}"` : ''}>${body}</span>` : `<button class="${cls} gives" data-need="${id}" data-n="${need}" aria-label="${esc(`${name}, ${have} of ${need}${at}. Show the trees that give it`)}">${body}</button>`;
}
export const showTrees = (id) => (woods(id) ? `<button class="pill" data-need="${id}">Show the trees</button>` : '');
