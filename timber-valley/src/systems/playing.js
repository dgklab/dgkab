// Playing the kantele. Pure: it knows which string sounds and when, and who
// is listening; audio/audio.js makes the sound. There are no wrong notes,
// nothing to practise and nothing to win.
import { ANSWER_AFTER, ANSWER_REST, HEARD_WITHIN, LISTENING, STRINGS, TUNE_OF } from '../data/strings.js';

export const canPlay = (game) => !game.guest && (game.state.inventory.kantele || 0) > 0;

export class Playing {
  constructor(game) { this.game = game; this.n = 0; this.auto = false; this.wait = 0; this.at = 3; this.left = 0; this.dir = 1; this.quiet = 9; this.heard = false; this.t = 0; this.last = []; this.answered = -99; }

  // One string, by a fingertip or by itself.
  pluck(i, soft = false) {
    if (!Number.isInteger(i) || i < 0 || i >= STRINGS.length) return;
    if (this.quiet > ANSWER_AFTER) this.last = []; // a new phrase
    this.last = [...this.last, i].slice(-3);
    this.at = i; this.n++; this.quiet = 0;
    this.game.emit('string', { i, soft });
    if (this.n === TUNE_OF) { const st = this.game.state.stats; st.tunes = (st.tunes || 0) + 1; this.game.emit('tune', {}); }
  }

  // `secs`: an eighth note of the tune in the background.
  update(dt, secs = 0.47) {
    this.quiet += dt; this.t += dt;
    // A bird in the woods sings the end of the phrase back, now and then.
    if (this.quiet > ANSWER_AFTER && this.last.length === 3 && this.t - this.answered > ANSWER_REST) { this.answered = this.t; this.game.emit('answer', { notes: this.last }); this.last = []; }
    // Somebody by the fire says something, once, when there is a pause.
    if (!this.heard && this.n >= TUNE_OF && this.quiet > (this.auto ? 0.8 : 1.6)) {
      const g = this.game, p = g.state.player, v = g.visitors?.people().find((o) => o.state === 'sit' && LISTENING[o.patron] && Math.hypot(o.x - p.x, o.z - p.z) < HEARD_WITHIN);
      if (v) { this.heard = true; g.emit('listened', { patron: v.patron, line: LISTENING[v.patron] }); }
    }
    if (!this.auto || (this.wait -= dt) > 0) return;
    // Hands that find their own way: short wandering phrases, then a breath.
    const r = this.game.rnd;
    if (this.left <= 0) { this.left = 4 + Math.floor(r() * 5); this.dir = r() < 0.5 ? -1 : 1; if (r() < 0.35) this.at = [0, 3, 5][Math.floor(r() * 3)]; }
    if (r() < 0.25) this.dir = -this.dir;
    let i = this.at + this.dir * (r() < 0.75 ? 1 : 2);
    if (i < 0 || i >= STRINGS.length) { this.dir = -this.dir; i = this.at + this.dir; }
    if (--this.left <= 0) i = [0, 5, 3][Math.floor(r() * 3)]; // phrases come home
    this.pluck(i, true);
    this.wait += this.left <= 0 ? secs * (4 + Math.floor(r() * 3) * 2) : secs * (r() < 0.6 ? 1 : 2);
  }
  toggle() { this.auto = !this.auto; this.wait = 0.2; this.left = 0; return this.auto; }
}
