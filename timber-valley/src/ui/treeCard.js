// What a tree's card says. Three sizes: the whole story for a kind of tree
// you do not know yet, a slim line for one you do, and what you see when you
// stand close to it. Rules: systems/reading.js.
import { SPECIES_BY_ID, STAGE_MATURE, STAGE_ANCIENT } from '../data/species.js';
import { TOOLS } from '../data/tools.js';
import { BARKS, SIGNS, signWord } from '../data/barks.js';
import { ageName, canMark, crowding, healthOf, ifLeft, knows, logsOf, signOf } from '../systems/reading.js';
import { canFell } from '../systems/forest.js';
import { givesOf } from '../systems/materials.js';
import { UNTIL, mayLeave, waysFor, whenIs } from '../systems/waiting.js';
import { glyph } from './icons.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const FIRST = 3; // so many trees with the small card
export const logWords = ([a, b]) => `${a === b ? a : `${a}–${b}`} ${b === 1 ? 'log' : 'logs'}`;
export const titleOf = (game, t) => (game.glory?.tree === t ? game.glory.def.tree.name : `${t.stage === STAGE_ANCIENT ? 'Ancient ' : t.golden ? 'Golden ' : ''}${SPECIES_BY_ID[t.sp].name}`);

// Once Tobben has come over, a tree can be theirs: now, or when it is older.
const theirs = (tree) => !!(tree.wait || tree.mark);
const tobbenBtn = (tree, words = false) => (words ? `<button class="pill" data-ctx="tobben">For Tobben</button>` : `<button class="pill ico-pill${theirs(tree) ? ' on' : ''}" data-ctx="tobben" aria-label="${theirs(tree) ? 'Left to Tobben: change it' : 'Leave it to Tobben'}">${glyph('mark', 18)}</button>`);
export const waitSays = (game, tree) => `Tobben waits: ${UNTIL.find((u) => u.id === tree.wait).say.toLowerCase()} ${whenIs(game, tree, tree.wait)}`;
function tobbenCard(game, tree) {
  const way = (id, say, when, on) => `<button class="pill way${on ? ' on' : ''}" data-ctx="leave" data-to="${id}" aria-pressed="${on}"><b>${esc(say)}</b><small>${esc(when)}</small></button>`;
  return `<div class="ctx tall treecard"><div class="ctx-body"><div class="ctx-t">For Tobben</div><div class="ctx-s">When should Tobben fell it?</div>
    <div class="tob-ways">${way('now', 'Soon', 'a few each day', !!tree.mark)}${waysFor(game, tree).map((w) => way(w.id, w.say, w.when, tree.wait === w.id)).join('')}</div>
    <div class="ctx-actions">${theirs(tree) ? '<button class="pill" data-ctx="leave">Take it back</button>' : ''}<button class="pill" data-ctx="mark">Mark several</button></div></div></div>`;
}
const markIt = (game, tree) => (mayLeave(game, tree) ? tobbenBtn(tree) : canMark(game.state) && canFell(game.state, tree).ok && !tree.kept ? `<button class="pill ico-pill${tree.mark ? ' on' : ''}" data-ctx="mark" aria-label="${tree.mark ? 'Marked: change the marks' : 'Mark it'}">${glyph('mark', 18)}</button>` : '');
export function treeCard(game, tree, { near = false, chosen = false, tobben = false, picture = '' } = {}) {
  const s = game.state, sp = SPECIES_BY_ID[tree.sp], chop = game.chop.get(tree.id), may = canFell(s, tree), grown = tree.stage >= STAGE_MATURE;
  const ico = `<div class="ctx-ico"><img alt="" src="${picture}"></div>`, title = `<div class="ctx-t">${esc(titleOf(game, tree))}</div>`;
  const slim = (sub, more = '', acts = '', name = 'mini', head = title) => `<div class="ctx ${name}">${ico}<div class="ctx-body">${head}<div class="ctx-s">${esc(sub)}</div>${more}</div><div class="ctx-actions">${acts}</div></div>`;
  if (tree.stump) return slim('Stump · rots back into the soil', '', '<button class="pill" data-ctx="clear">Clear</button>');
  if (tobben && mayLeave(game, tree)) return tobbenCard(game, tree);
  const age = ageName(tree), logs = logWords(logsOf(tree));
  if (chop || chosen) return slim(`${age} · ${logs}`, chop ? '<div class="ctx-bar"><i style="width:0%"></i></div>' : '', mayLeave(game, tree) ? tobbenBtn(tree, true) : '');
  if (game.guest) return slim(age);
  const health = healthOf(crowding(game, tree)), need = may.reason === 'tool' ? `Needs a ${TOOLS.find((t) => t.tier === sp.tier).name.toLowerCase()}` : '';
  const fell = may.ok ? '<button class="pill go" data-ctx="fell">Fell</button>' : '', left = tree.kept ? 'Untie the ribbon' : 'Leave it growing';
  const known = knows(s, tree.sp), sign = tree.near ? signOf(s, tree) : null;
  if (near) {
    return `<div class="ctx tall treecard near"><div class="ctx-body">${title}<p class="ctx-say">${esc(BARKS[tree.sp] ?? sp.desc)}</p>
      <ul class="signs"><li${sign === 'plain' ? '' : ' class="rare"'}>${esc(SIGNS[sign])}</li><li>${esc(health.says)}</li><li>${esc(ifLeft(game, tree))}</li></ul>
      <div class="ctx-actions">${need ? `<span class="ctx-s">${esc(need)}</span>` : ''}<button class="pill" data-ctx="keep">${left}</button>${fell}</div></div></div>`;
  }
  const small = `<button class="pill ico-pill" data-ctx="closer" aria-label="Look closer">${glyph('zoomIn', 18)}</button><button class="pill ico-pill${tree.kept ? ' on' : ''}" data-ctx="keep" aria-label="${left}">${glyph('ribbon', 18)}</button>${markIt(game, tree)}`;
  // Two short lines at the most: what is special about this one takes the place of its age.
  const note = health.id === 'crowded' ? 'crowded' : sign && sign !== 'plain' ? { sure: 'rare grain', care: 'maybe rare', later: 'unripe grain' }[sign] : '';
  // An ancient one is called so once: before its name if there is room, else in the line below.
  const old = tree.stage === STAGE_ANCIENT && may.ok && game.glory?.tree !== tree;
  if (known && tree.wait) return slim(waitSays(game, tree), '', small + fell, 'mini known');
  if (known) return slim([need || (note && grown && !old ? '' : age), old && note ? '' : grown ? logs : `${Math.round(tree.g * 100)}% on its way`, note].filter(Boolean).join(' · '), '', small + fell, 'mini known', old ? `<div class="ctx-t">${esc(sp.name)}</div>` : title);
  // The first trees: what it gives, and the axe. The rest can be told to somebody who has used it.
  if (may.ok && grown && Object.values(s.stats.felled).reduce((n, k) => n + k, 0) < FIRST) return slim(logs, '', fell.replace('>Fell<', '>Fell it<'), 'mini first');
  // One that is too hard says so, and no more: what it would give is for the day it can be felled.
  if (need) return slim(need, '', small);
  const row = (k, v, c = '') => `<div${c}><dt>${k}</dt><dd>${v}</dd></div>`, wait = ifLeft(game, tree);
  return `<div class="ctx tall treecard"><div class="ctx-body"><div class="tree-h">${ico}<div>${title}<div class="ctx-s">${esc([age, health.id === 'crowded' ? 'crowded' : ''].filter(Boolean).join(' · '))}</div></div></div>
    <dl>${grown ? row('Gives', esc(`${logs}${givesOf(s, tree.sp)}`)) : ''}${grown && sign && sign !== 'plain' ? row('May hide', esc(signWord[sign]), ' class="rare"') : ''}${wait ? row('If left', esc(wait), ' class="wide"') : ''}</dl>
    <div class="ctx-actions"><button class="pill" data-ctx="closer">Look closer</button><button class="pill" data-ctx="keep">${left}</button>${mayLeave(game, tree) ? tobbenBtn(tree, true) : ''}${fell.replace('>Fell<', '>Fell it<')}</div></div></div>`;
}
