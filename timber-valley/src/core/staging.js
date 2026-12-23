// On the little stage (systems/play.js): you play yourself, more or less.
// A mixin for App.
import { script, endPlay, writePlay, STICK, curtainUp, setScene, act, moveTo, moveBy } from '../systems/play.js';
import { PLAY, TOUR } from '../data/play.js';
import { drawStage } from '../ui/stageDraw.js';
import { lookOf } from '../data/look.js';
import { lookOfPerson } from '../data/hedvig.js';

// The sounds of a scene; `on` says whether the stage is still up.
export function sceneSound(a, q, tune, on) {
  const later = (f, ms) => setTimeout(() => { if (on()) f(); }, ms);
  if (q.prop === 'tree') { a.chop(null, 'stone', true, 0, 0.6); later(() => a.setDown(), 420); } else if (q.prop === 'cat') a.purr(1.6); else if (['spring', 'boat', 'lake'].includes(q.prop)) { a.plop(0.8); a.plop(0.3, 0.2); }
  else if (q.prop === 'bells') tune.slice(0, 8).forEach((n, i) => later(() => a.waterChime(n, 0.7), i * 260)); else if (q.prop === 'cog') for (let i = 0; i < 4; i++) later(() => a.tick('tok', 0.8), i * 240); else if (q.prop === 'house') a.brush(); else if (q.prop === 'gift') a.pickup(3); else a.setDown();
  if (['cat', 'gift', 'lake', 'house'].includes(q.prop)) later(() => a.clap(7), 700);
}
// Where the page can be opened by others there is a link to it; what comes
// after # is never sent to a server. Elsewhere it is a text to paste.
export function asLink(code) { let top = false; try { top = window.top === window; } catch { /* in somebody else’s frame */ } return top && /^https?:$/.test(location.protocol) ? `${location.origin}${location.pathname}#play=${code}` : code; }
export const staging = {
  stageUp({ again }) { const w = again ? PLAY.again : PLAY.up; this.ui.tell('friends', w.kicker, w.title, w.line, { still: () => this.game.state.folk.play?.up }); this.save(); },
  goStage(t) { this.stopFishing(); this.stopPlaying(); this.stopChopping(); this.walkNear(t.x, t.z, { type: 'stage', t }); if (!this.path && !this.action) this.openStage(t); },
  openStage(t) {
    const s = this.game.state; if (this.game.guest || !s.folk.play) return; if (this.carry) this.setDownLog(); this.select(null);
    const own = s.turned.slice(-3).reverse(); this.puppets = curtainUp({ at: { x: t.x + 0.5, z: t.z + 0.5 }, list: script(s), me: own[0] ?? STICK, own, hat: lookOf(this.settings).hat, crowd: Object.keys(s.folk.who).map((id) => lookOfPerson(id)?.hat ?? '#8a6440') });
    this.ui.showContext('stage', this.puppets);
  },
  stopStage() { if (!this.puppets) return; this.puppets = null; if (this.ui.ctx?.dataset.kind === 'stage') this.ui.hideContext(); },
  stageDo(what, to) {
    const l = this.puppets; if (!l) return;
    if (what === 'part') { l.me = l.own[+to] ?? STICK; this.audio.setDown(); }
    if (what === 'begin') { l.i = 0; setScene(l); this.audio.brush(); }
    if (what === 'next') { l.i++; setScene(l); this.audio.setDown(); }
    if (what === 'end') { l.said = endPlay(this.game, to); l.clap = 6; this.audio.clap(this.settings.reducedMotion ? 10 : 26); this.haptic('success'); this.save(); }
    if (what === 'send') { const code = writePlay(this.game.state, l), text = asLink(code); this.ui.handOver(text === code ? text : TOUR.text(this.game.state.forestName, text), TOUR.copied); return; }
    if (what === 'more') { l.i = -1; l.said = null; l.open = 0; }
    this.ui.showContext('stage', l);
  },
  stageTouch(canvas, e, down) { const l = this.puppets; if (!l || l.i < 0) return; moveTo(l, canvas.getBoundingClientRect(), e.clientX, e.clientY); if (down) this.haptic('light'); },
  stageKey(e) { if (this.puppets && moveBy(this.puppets, e.key)) e.preventDefault(); },
  updateStage(dt) {
    const l = this.puppets; if (!l) return; const c = this.world.character, p = this.game.state.player;
    if (this.path || this.action || this.chopping || this.mode !== 'normal' || this.ui.panel || this.ui.ctx?.dataset.kind !== 'stage') { this.stopStage(); return; }
    c.targetHeading = Math.atan2(l.at.x - p.x, l.at.z - p.z); 
    if (act(l, dt, this.settings.reducedMotion)) { sceneSound(this.audio, l.scene, Object.values(this.game.state.brook?.bells ?? {}), () => this.puppets === l); this.haptic('medium'); this.ui.stageLine(l); }
    const canvas = this.ui.ctx.querySelector('canvas'); if (canvas) drawStage(canvas, { ...l, curtain: this.game.state.paint.last ?? '#93352a', paint: this.game.state.paint.last });
  },
};
