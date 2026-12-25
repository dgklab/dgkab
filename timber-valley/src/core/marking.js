// Marking trees, and the round one walks to fell them (systems/marking.js).
// A mixin for App.
import { SPECIES, SPECIES_BY_ID } from '../data/species.js';
import { AGE_WORDS, NEAR, STAND, markStand, marked, markedKinds, nextMarked, toggleMark, unmarkAll, wanted } from '../systems/marking.js';
import { canFell } from '../systems/forest.js';

export const marking = {
  startMarking(tree = null) {
    this.stopRound(); this.ui.close(true); this.exitMode(); this.select(null); this.stopChopping(); this.path = null; this.action = null; this.mode = 'mark'; this.by ??= { sp: null, age: 0 };
    if (tree && !tree.mark) this.markTap({ kind: 'tree', tree }); else this.renderMarkBar();
  },
  renderMarkBar(msg = '', bad = false) {
    const g = this.game, n = marked(g).length, kinds = SPECIES.filter((sp) => sp.inSlice && g.state.stats.felled[sp.id] && g.state.trees.some((t) => t.sp === sp.id && !t.stump)), want = wanted(g), by = this.by;
    if (by.sp && !kinds.some((k) => k.id === by.sp)) by.sp = null;
    // The first time, for Tobben: what to press is lit (systems/guide.js does the rest).
    const asked = g.currentGoal()?.id === 'g_tobben' && this.settings.showGoals, lit = (on) => (asked && on ? ' hint' : '');
    const chip = (id, name) => `<button class="mat-chip name${by.sp === id ? ' on' : ''}" data-m="kind" data-to="${id ?? ''}" aria-pressed="${by.sp === id}">${name}</button>`;
    this.ui.showModebar(`<div class="modebar-top"><span class="modebar-t">Mark</span><span class="modebar-h${bad ? ' bad' : ''}" role="status">${this.escape(msg || (n ? markedKinds(g) : 'Tap a tree, or the ground among them'))}</span></div>
      <div class="modebar-row offers marks" role="group" aria-label="Which kind">${chip(null, 'Any kind')}${kinds.map((k) => chip(k.id, `${this.escape(k.short)}${k.id === want ? ' <em>needed</em>' : ''}`)).join('')}</div>
      ${asked ? '' : `<div class="modebar-row"><div class="seg" role="group" aria-label="How old">${AGE_WORDS.map((w, i) => `<button data-m="age" data-to="${i}" class="${by.age === i ? 'on' : ''}" aria-pressed="${by.age === i}">${w}</button>`).join('')}</div></div>`}
      <div class="modebar-row"><button class="pill${lit(n < 2)}" data-m="near">Near me</button>${n ? '<button class="pill" data-m="none">Clear</button>' : ''}<span class="spacer"></span>${n ? `<button class="pill go" data-m="round">Fell ${n}</button>` : ''}<button class="pill${n ? '' : ' go'}${lit(n >= 2)}" data-m="done">Done</button></div>`, (m, el) => {
      if (m === 'done') { this.exitMode(); if (marked(g).length) this.ui.toastNote(g.state.across?.over ? 'Tobben will see to some of them, a few a day' : 'The marks stay until you come back to them'); }
      if (m === 'kind') { by.sp = el.dataset.to || null; this.renderMarkBar(); }
      if (m === 'age') { by.age = +el.dataset.to; this.renderMarkBar(); }
      if (m === 'near') { const p = g.state.player; this.counted(markStand(g, p.x, p.z, by, 14, NEAR) || markStand(g, p.x, p.z, by, 30, 2)); }
      if (m === 'none') { unmarkAll(g); this.save(); this.renderMarkBar('No trees are marked'); }
      if (m === 'round') this.startRound();
    });
  },
  counted(n) { if (n) { this.audio.pickup(Math.min(4, n - 1)); this.haptic('light'); this.save(); } this.renderMarkBar(n ? '' : 'None like that here', !n); },
  markTap(hit) {
    if (hit.kind !== 'tree') { if (hit.point) this.counted(markStand(this.game, hit.point.x, hit.point.z, this.by, STAND)); return; }
    const t = hit.tree, on = toggleMark(this.game, t);
    if (on === null) { this.renderMarkBar(t.kept ? 'That one has a ribbon. It stays.' : t.stump ? 'That is a stump already' : t.stage < 3 ? 'That one is still growing' : canFell(this.game.state, t).ok ? 'That is enough for one round' : 'Too hard for your tool', true); return; }
    this.audio.pickup(on ? 2 : 0); this.haptic('light'); this.save(); this.renderMarkBar();
  },
  // ---------- The round: from one to the next, until they are down or you do something else
  startRound() { this.exitMode(); this.select(null); this.round = { n: 0, of: marked(this.game).length, got: {}, not: new Set(), rest: 0, tree: null }; this.world.follow = true; },
  stopRound() { const r = this.round; if (!r) return; this.round = null; if (r.n) this.ui.harvest.sum(r.got, `${r.n} ${r.n === 1 ? 'tree' : 'trees'} felled${marked(this.game).length ? `, ${marked(this.game).length} still marked` : ''}`); },
  roundFelled({ tree, yields }) { const r = this.round; if (!r) return false; r.n++; r.rest = 1.5; r.tree = null; for (const [id, n] of Object.entries(yields)) r.got[id] = (r.got[id] || 0) + n; this.ui.say(`${r.n} of ${r.of}: ${SPECIES_BY_ID[tree.sp].short}`); return true; },
  updateRound(dt) {
    const r = this.round; if (!r) return;
    if (this.mode !== 'normal' || (this.action && this.action.tree !== r.tree) || (this.path && !r.tree)) { this.stopRound(); return; }
    if (this.path || this.action || this.chopping) return;
    if ((r.rest -= dt) > 0) return;
    // Stood beside it and nothing came of it: leave that one.
    if (r.tree) { r.not.add(r.tree.id); r.tree = null; }
    const t = nextMarked(this.game, r.not);
    if (!t) { const left = marked(this.game).length; this.stopRound(); if (left) this.ui.toastNote(left === 1 ? 'One of them cannot be reached from here' : `${left} of them cannot be reached from here`); return; }
    r.tree = t; r.rest = 0.4; this.walkNear(t.x, t.z, { type: 'chop', tree: t });
  },
};
