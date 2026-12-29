// The card for something you have for the first time, and the journal's page
// about all of it. What is said: data/materials.js, systems/materials.js.
import { ITEM_BY_ID } from '../data/items.js';
import { PAGES } from '../data/materials.js';
import { RARITY_LABEL } from '../data/species.js';
import { count } from '../systems/progress.js';
import { cardFor, familyOf, rarityOf, treesOf, usesOf } from '../systems/materials.js';
import { itemIcon } from './icons.js';
import { showTrees } from './needs.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

// One card at a time, and never on top of a panel. It goes when it is read, or
// when you go on with something else: all of it is in the journal.
const SMALL_STAYS = 4600, STALE = 40000;
export class FindCards {
  constructor(ui) { this.ui = ui; this.line = []; }
  show(card) { this.line.push({ ...card, at: performance.now() }); this.next(); }
  next() {
    if (this.el || !this.line.length) return;
    if (this.ui.panel || this.ui.big || this.ui.talking || this.ui.app.round || this.ui.harvest.el?.dataset.round || this.ui.root.querySelector('.modal') || this.ui.app.mode !== 'normal') { clearTimeout(this.t); this.t = setTimeout(() => this.next(), 700); return; }
    // An everyday thing is told when it happens, or not at all: it is in the journal.
    this.line = this.line.filter((q) => !q.short || performance.now() - q.at < STALE); if (!this.line.length) return;
    const c = this.line.shift(), rare = c.k === 'A rare find';
    if (c.short) return this.line1(c);
    this.ui.harvest.end(); this.ui.hideContext();
    this.el = h(`<div class="find${rare ? ' rare' : ''}" role="dialog" aria-label="${esc(`${c.k}: ${c.name}`)}"><div class="find-k">${c.k}</div><div class="find-h"><span class="ico">${itemIcon(c.id)}</span><div><h3>${esc(c.name)}</h3><small>${esc(c.from)}</small></div></div>
      <p>${esc(c.text)}</p><p class="find-m">${esc(c.matters)}</p>${c.uses.length ? `<p class="find-u"><span>Used for</span> ${esc(c.uses.join(' · '))}${c.more ? ` and ${c.more} more` : ''}</p>` : ''}
      <div class="row-btns"><button class="pill" data-find="journal">Journal</button><button class="pill go" data-find="ok">Good to know</button></div></div>`);
    this.el.addEventListener('click', (e) => { const b = e.target.closest('[data-find]'); if (!b) return; this.ui.app.audio.ui(); this.close(); if (b.dataset.find === 'journal') { this.ui.tab.journal = 'materials'; this.ui.page = c.id; this.ui.open('journal'); } });
    this.ui.root.appendChild(this.el); this.ui.app.audio.discover(); this.ui.app.haptic('light');
    this.ui.say(`${c.k}. ${c.name}. ${c.text} ${c.matters}`);
  }
  // An everyday thing: one line that goes by itself. A tap opens its page in the journal.
  line1(c) {
    this.el = h(`<button class="find small" data-find="journal" aria-label="${esc(`${c.k}: ${c.name}. ${c.short} Read more in the journal`)}"><span class="ico">${itemIcon(c.id)}</span><span><b>${esc(c.name)}</b><small>${esc(c.short)}</small></span></button>`);
    this.el.addEventListener('click', () => { this.ui.app.audio.ui(); this.close(); this.ui.tab.journal = 'materials'; this.ui.page = c.id; this.ui.open('journal'); });
    this.ui.root.appendChild(this.el); this.under(); this.ui.app.audio.discover(); this.ui.say(`${c.k}. ${c.name}. ${c.short}`);
    const el = this.el; setTimeout(() => { if (this.el === el) this.close(); }, SMALL_STAYS);
  }
  // Below a message that is being told, never on top of it.
  under() {
    const b = this.ui.root.querySelector('.banner'); if (!b || !this.el?.matches('.small')) return;
    const low = b.offsetTop + b.offsetHeight + 8; if (this.el.offsetTop < low) this.el.style.top = `${low}px`;
  }
  // As it would look, whoever asks (tools/a11y-check.mjs).
  sample(id) { const s = this.ui.game.state; return cardFor({ state: { ...s, seen: { [id]: true } } }, id); }
  close() { const el = this.el; if (!el) return; this.el = null; this.gone = performance.now(); el.classList.add('out'); setTimeout(() => { el.remove(); this.next(); }, 260); }
}

export function materialsPage(game, open) {
  const s = game.state, met = (id) => !!s.seen[id];
  const all = PAGES.flatMap((p) => p.items), have = all.filter(met).length;
  const page = (id) => {
    const it = ITEM_BY_ID[id], trees = treesOf(id), uses = usesOf(s, id), known = (k) => uses.filter((u) => u.kind === k && u.known), later = uses.filter((u) => !u.known).length, r = rarityOf(id), fam = familyOf(id);
    const line = (k, v) => (v ? `<p><b>${k}</b> ${v}</p>` : '');
    return `<div class="mat-page" data-page="${id}"><div class="mat-h"><span class="ico">${itemIcon(id)}</span><div><h4>${esc(it.name)}</h4><small class="rar ${r}">${RARITY_LABEL[r]}</small></div><dl><div><dt>You have</dt><dd>${count(s, id)}</dd></div><div><dt>In all</dt><dd>${s.got[id] || 0}</dd></div></dl></div>
      <p>${esc(it.desc)}</p>${fam?.matters ? `<p class="q">${esc(fam.matters)}</p>` : ''}
      ${line('Comes from', trees.length ? esc(trees.map((t) => (s.journal[`species:${t.id}`] !== undefined ? t.name : 'a tree you have not met')).filter((n, i, l) => l.indexOf(n) === i).join(', ')) : esc(fam?.from ?? ''))}
      ${line('Makes', esc(known('recipe').map((u) => u.name).join(', ')))}${line('Builds', esc(known('building').map((u) => u.name).join(', ')))}
      ${later ? `<p class="jnote">There is more to be made of it than you know yet.</p>` : ''}${showTrees(id)}</div>`;
  };
  return `<p class="jnote">Everything the valley has given you so far. Tap one to read about it.${have ? '' : ' It begins with a tree.'}</p>` + PAGES.map((p) => {
    const some = p.items.filter(met); if (!some.length && p.id === 'made') return '';
    return `<div class="section-t">${p.name}</div><div class="mat-grid">${p.items.map((id) => (met(id)
      ? `<button class="mat${open === id ? ' on' : ''}" data-a="page" data-id="${id}" aria-expanded="${open === id}"><span class="ico">${itemIcon(id)}</span><span>${esc(ITEM_BY_ID[id].name)}</span><b>${count(s, id)}</b></button>${open === id ? page(id) : ''}`
      : '')).join('')}</div>`;
  }).join('');
}
