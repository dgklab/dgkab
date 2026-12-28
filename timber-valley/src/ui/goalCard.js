// The card of a big goal (systems/steps.js, docs/DESIGN.md, “The first night”):
// the view goes to the place, a ring of light stands round it, and a card says
// what it is and why. Then it folds up into the label at the top left, so that
// one has seen where it went. The very first one dims everything else.
// Nothing has to be answered: it folds up by itself, and any tap in the woods
// is an answer too.
import * as THREE from 'three';
import { thumbnail } from '../world/world.js';

const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STAYS = 16; // seconds, unless it is the first one
export const goalPic = (pic) => (pic ? thumbnail('building', pic[0], 'pine', pic[1] ?? null) : '');
export class GoalCard {
  constructor(ui, { id, title, line, first = false, at, pic = null, go, no = 'Later', onGo }) {
    Object.assign(this, { ui, id, first, at, onGo, t: 0 }); const w = ui.app.world, still = ui.app.settings.reducedMotion;
    ui.hideContext(); ui.goal.classList.remove('open'); this.still = still;
    this.ring = h(`<div class="g-ring${first ? ' first' : ''}" aria-hidden="true"></div>`);
    this.el = h(`<div class="g-card${first ? ' first' : ''}" role="dialog" aria-label="${esc(title)}"><div class="g-top">${pic ? `<img alt="" src="${goalPic(pic)}">` : ''}<div><h3>${esc(title)}</h3><p>${esc(line)}</p></div></div>
      <div class="g-btns"><button class="pill" data-g="no">${esc(no)}</button><button class="pill go" data-g="go">${esc(go)}</button></div></div>`);
    this.el.addEventListener('click', (e) => { const b = e.target.closest('[data-g]'); if (!b) return; e.stopPropagation(); ui.app.audio.ui(); this.close(b.dataset.g === 'go'); });
    this.el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); this.close(false); } });
    this.tap = () => this.close(false); this.canvas = w.renderer.domElement; this.canvas.addEventListener('pointerdown', this.tap);
    ui.root.append(this.ring, this.el); ui.root.classList.add('big-goal'); ui.say(`${title}. ${line}`);
    this.frame(w);
  }
  frame(w, resizing = false) {
    this.width = innerWidth; this.height = innerHeight;
    const low = this.height <= 480, up = low ? 0.4 : 2.2;
    const a = w.azimuthTarget, x = this.at.x + 0.5, z = this.at.z + 0.5;
    // On a low screen centre the cabin in the space left of the card at the final zoom.
    const near = 1.25, units = (w.camera.right - w.camera.left) / this.width * w.zoom / Math.max(near, w.zoomTarget);
    const side = low ? (this.width - this.el.getBoundingClientRect().left) * units / 2 : 0;
    const tx = x + Math.sin(a) * up + Math.cos(a) * side, tz = z + Math.cos(a) * up - Math.sin(a) * side;
    if (resizing) w.reframeGlide(tx, tz);
    else {
      w.glide(tx, tz, 1e6, near);
      w.glance = { x, z };
    }
  }
  update(dt) {
    const { ui } = this, w = ui.app.world; this.t += dt; if (this.gone) return;
    if (!w.gliding || ui.panel || ui.app.mode !== 'normal' || ui.root.querySelector('.modal') || (!this.first && this.t > STAYS)) { this.close(false); return; }
    if (this.width !== innerWidth || this.height !== innerHeight) this.frame(w, true);
    const x = this.at.x + 0.5, z = this.at.z + 0.5, p = w.project(this.v ??= new THREE.Vector3(x, w.heightAt(x, z) + 0.7, z)), r = this.first ? 84 : 74;
    this.ring.style.transform = `translate(${Math.round(p.x - r)}px, ${Math.round(p.y - r)}px)`; this.ring.classList.toggle('on', this.t > 0.6 || this.still);
  }
  close(go) {
    if (this.gone) return; this.gone = true; const { ui, el } = this, w = ui.app.world; this.canvas.removeEventListener('pointerdown', this.tap);
    ui.big = null; ui.root.classList.remove('big-goal'); this.ring.classList.remove('on'); setTimeout(() => this.ring.remove(), 400);
    ui.refreshGoal(); const to = ui.goal.getBoundingClientRect(), from = el.getBoundingClientRect(); el.inert = true;
    if (this.still || this.id === 'night' || !to.width) el.remove();
    else { el.style.transition = 'transform .55s cubic-bezier(.5,0,.3,1), opacity .55s ease-in'; el.style.transformOrigin = '0 0'; el.style.transform = `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width}, ${to.height / from.height})`; el.style.opacity = '0.1'; setTimeout(() => { el.remove(); ui.goal.classList.add('lands'); setTimeout(() => ui.goal.classList.remove('lands'), 1500); }, 560); }
    // “Show me”: one more look at it, and then the way there, from where one stands.
    if (go) { if (w.gliding && this.id !== 'night') w.gliding.hold = w.gliding.t + 1.1; else w.endGlide(); this.onGo?.(); } else w.endGlide();
  }
}
