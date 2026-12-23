// What a felled tree gave. The things come home one by one (world/forestView.js)
// and each is shown as it lands, then the whole of it. For a kind of tree you
// know well it is one short line. Nothing waits for it: walk on whenever.
import { ITEM_BY_ID } from '../data/items.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { itemIcon } from './icons.js';
import { inOrder } from '../systems/materials.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const STAYS = 3400, RARE_STAYS = 5200, LINE_STAYS = 2800;

const WORD = { log: ['log', 'logs'], branch: ['branch', 'branches'], bark: ['bark', 'bark'], resin: ['resin', 'resin'], seed: ['seed', 'seeds'] };
const thingWord = (id, n) => WORD[ITEM_BY_ID[id].kind]?.[n === 1 ? 0 : 1] ?? ITEM_BY_ID[id].name;

export class HarvestView {
  constructor(ui) { this.ui = ui; this.now = null; this.after = []; }

  begin({ tree, yields, plain, grade, gradeName, figured }) {
    this.end();
    const list = inOrder(yields), sp = SPECIES_BY_ID[tree.sp];
    this.now = { id: tree.id, list, left: new Set(list.map(([id]) => id)), plain, figured, sp, note: grade ? `${gradeName} timber, set aside for your next build` : '' };
    // If the picture is not running, the things are told all the same.
    this.now.late = setTimeout(() => this.finish(), 9000);
    if (plain) return;
    this.el = h(`<div class="harvest" role="status" aria-label="Harvest"><div class="h-things">${list.map(([id, n]) => `<div class="h-thing${id.endsWith('_figured') ? ' rare' : ''}" data-id="${id}"><span class="ico">${itemIcon(id)}</span><b>${n}</b><small>${esc(ITEM_BY_ID[id].name)}</small></div>`).join('')}</div><p class="h-sum"></p></div>`);
    this.ui.root.appendChild(this.el);
  }
  // One of them has reached you.
  came(id) {
    const n = this.now; if (!n || !n.left.delete(id)) return;
    const t = this.el?.querySelector(`[data-id="${id}"]`);
    if (t) { this.el.classList.add('on'); t.classList.add('on'); if (id.endsWith('_figured')) this.ui.app.audio.sparkle(); }
    if (!n.left.size) this.finish();
  }
  finish() {
    const n = this.now; if (!n) return; clearTimeout(n.late); this.now = null;
    const total = n.list.reduce((k, [, q]) => k + q, 0), words = `${n.list.length === 1 ? `${total} ${thingWord(n.list[0][0], total)}` : `${total} things`} from one ${n.sp.short.toLowerCase()}`;
    if (n.plain) this.ui.toastLine(`<span class="ti">${itemIcon(n.list[0][0])}</span><span>${n.list.map(([id, q]) => `<b>${q}</b> ${esc(thingWord(id, q))}`).join(' · ')}${n.note ? ` · <i>${esc(n.note.split(' ')[0].toLowerCase())}</i>` : ''}</span>`, LINE_STAYS);
    else if (this.el) {
      const el = this.el; el.classList.add('on'); el.querySelectorAll('.h-thing').forEach((t) => t.classList.add('on'));
      el.querySelector('.h-sum').textContent = `${words}${n.note ? `. ${n.note}` : ''}`;
      this.out = setTimeout(() => this.end(), n.figured ? RARE_STAYS : STAYS);
    }
    for (const f of this.after.splice(0)) setTimeout(f, n.plain ? 300 : 1200);
  }
  // What a whole round gave (core/marking.js).
  sum(yields, words) {
    this.end(); const list = inOrder(yields).slice(0, 7); if (!list.length) return;
    const total = Object.values(yields).reduce((a, b) => a + b, 0);
    this.el = h(`<div class="harvest on" data-round="1" role="status"><div class="h-things">${list.map(([id, n]) => `<div class="h-thing on${id.endsWith('_figured') ? ' rare' : ''}"><span class="ico">${itemIcon(id)}</span><b>${n}</b><small>${esc(ITEM_BY_ID[id].name)}</small></div>`).join('')}</div><p class="h-sum">${esc(words)} · ${total} things</p></div>`);
    this.ui.root.appendChild(this.el); this.ui.app.audio.success(); this.out = setTimeout(() => this.end(), RARE_STAYS);
  }
  // Something to be said once the harvest has been seen. The things of a tree
  // are counted a moment before the harvest itself begins.
  wait(f) { setTimeout(() => { if (this.now) this.after.push(f); else f(); }, 0); }
  end() {
    clearTimeout(this.out); if (this.now) this.finish(); clearTimeout(this.out);
    const el = this.el; this.el = null; if (el) { el.classList.add('out'); setTimeout(() => el.remove(), 300); }
  }
}
