// A play that has come from somebody else's valley, over whatever is there.
import { PLAY, END, TOUR } from '../data/play.js';
import { curtainUp, setScene, act, moveTo, moveBy } from '../systems/play.js';
import { sceneSound } from '../core/staging.js';
import { drawStage } from './stageDraw.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
// `home`: is there a valley to go back to? Resolves when it is over.
export function showTour(app, play, home) {
  return new Promise((over) => {
    const l = curtainUp({ list: play.list, me: play.me, hat: play.hat, crowd: play.crowd.length ? play.crowd : ['#8a6440', '#5f78b0', '#c4863a'] }), calm = !!app.settings.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches, back = document.activeElement;
    const wrap = el('div', 'tour'), card = el('div', 'tour-card'), canvas = el('canvas', 'stage'), say = el('p', 'tour-say'), acts = el('div', 'tour-acts'); let last = performance.now(), on = true;
    wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-label', `${TOUR.kicker}. ${TOUR.title(play.name)}`); canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'The stage. Left and right move the forester'); say.setAttribute('aria-live', 'polite');
    const words = el('div', 'tour-words'), head = el('div', 'tour-head'), x = el('button', 'tour-x', '×'); x.setAttribute('aria-label', 'Close'); head.append(el('p', 'tour-k', TOUR.kicker), el('h2', '', TOUR.title(play.name)), x); words.append(say, acts); card.append(head, canvas, words); wrap.append(card); document.body.append(wrap);
    const others = [...document.body.children].filter((e) => e !== wrap && !e.inert); for (const e of others) e.inert = true;
    const close = () => { if (!on) return; on = false; for (const e of others) e.inert = false; wrap.remove(); back?.focus?.({ preventScroll: true }); over(); };
    const button = (text, go, main) => { const b = el('button', `pill${main ? ' go' : ''}`, text); b.addEventListener('click', go); acts.append(b); return b; };
    const start = () => { app.wakeAudio(); l.i = 0; l.open = 0.12; setScene(l); app.audio?.brush(); show(); canvas.focus({ preventScroll: true }); };
    function show() {
      acts.replaceChildren(); const end = l.i >= l.list.length; acts.classList.toggle('last', end && !l.said); say.textContent = l.i < 0 ? TOUR.part : l.said ? l.said.line : l.done && !end ? l.scene.b : l.scene.a;
      if (l.i < 0) button(PLAY.begin, start, true).focus({ preventScroll: true });
      else if (l.said) {
        const e = play.end, n = play.name; acts.append(el('p', 'tour-there', !e ? TOUR.unsaid(n) : e.id === l.said.id ? TOUR.same(n) : e.id === 'quiet' ? TOUR.silent(n) : TOUR.there(n, e.say)));
        const tell = button(TOUR.tell, () => {
          const text = TOUR.reply(n, l.said), says = (t) => { tell.textContent = t; }, copy = () => (navigator.clipboard ? navigator.clipboard.writeText(text).then(() => says(TOUR.told), () => says(TOUR.untold)) : says(TOUR.untold));
          if (navigator.share && matchMedia('(pointer: coarse)').matches) navigator.share({ text }).catch((e) => { if (e.name !== 'AbortError') copy(); }); else copy();
        }); tell.classList.add('tour-tell');
        if (!home) acts.append(el('p', 'tour-own', TOUR.own)); button(PLAY.more, () => { l.said = null; l.i = -1; start(); }); button(home ? TOUR.back : TOUR.go, close, true).focus({ preventScroll: true });
      } else if (end) for (const w of END.ways) button(w.say, () => { l.said = w; l.clap = 6; app.audio?.clap(calm ? 10 : 26); show(); });
      else { if (!l.i && !l.done) acts.append(el('span', 'tour-hint', PLAY.hint)); button(PLAY.next, () => { l.i++; setScene(l); app.audio?.setDown(); show(); canvas.focus({ preventScroll: true }); }, true).disabled = !l.done; }
    }
    const turn = (now) => {
      if (!on) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; if (act(l, dt, calm)) { if (app.audio) sceneSound(app.audio, l.scene, play.tune, () => on); show(); }
      drawStage(canvas, { ...l, curtain: play.paint ?? '#93352a', paint: play.paint }); requestAnimationFrame(turn);
    };
    canvas.addEventListener('pointerdown', (e) => { if (l.i < 0) return; e.preventDefault(); canvas.focus({ preventScroll: true }); moveTo(l, canvas.getBoundingClientRect(), e.clientX, e.clientY); try { canvas.setPointerCapture(e.pointerId); } catch { /* not a real pointer */ } });
    canvas.addEventListener('pointermove', (e) => { if (l.held && l.i >= 0) moveTo(l, canvas.getBoundingClientRect(), e.clientX, e.clientY); }); for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { l.held = false; });
    canvas.addEventListener('keydown', (e) => { if (moveBy(l, e.key)) e.preventDefault(); }); wrap.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') close(); }); x.addEventListener('click', close);
    show(); requestAnimationFrame(turn);
  });
}
