// The dye pot from above: the colour, the streaks that go round in it, and
// what has just been thrown in.
import { fit } from './latheDraw.js';
import { colourOf, between } from '../systems/paint.js';
import { DYES } from '../data/paint.js';

const DYE = Object.fromEntries(DYES.map((d) => [d.id, d.c]));
export const middleOf = (w, h) => [w / 2, h / 2, Math.min(w, h) * 0.46];
// `swirl`: how far the surface has turned; `ladle`: { x, y } or null.
export function drawPot(canvas, pot, swirl, ladle, t) {
  const { c, w, h } = fit(canvas), [cx, cy, r] = middleOf(w, h), base = colourOf(pot); c.clearRect(0, 0, w, h);
  c.fillStyle = '#3a3835'; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill(); for (const s of [-1, 1]) { c.strokeStyle = '#3a3835'; c.lineWidth = 6; c.beginPath(); c.arc(cx + s * r, cy, 9, 0, Math.PI * 2); c.stroke(); }
  c.fillStyle = '#55524c'; c.beginPath(); c.arc(cx, cy, r * 0.95, 0, Math.PI * 2); c.fill();
  c.save(); c.beginPath(); c.arc(cx, cy, r * 0.89, 0, Math.PI * 2); c.clip(); c.fillStyle = base; c.fillRect(cx - r, cy - r, r * 2, r * 2);
  // Every handful draws out its own streaks, until they have gone into one another.
  const left = Math.max(0.12, 1 - pot.turns / 6); pot.of.forEach((id, k) => {
    for (let n = 0; n < 3; n++) { const a0 = swirl * (1 - n * 0.12) + k * 2.1 + n * 2.09, wind = 0.6 + Math.min(5, pot.turns) * 0.5; c.strokeStyle = between(base, DYE[id], 0.35 + left * 0.6); c.globalAlpha = 0.25 + left * 0.6; c.lineWidth = r * (0.05 + left * 0.09); c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 26; i++) { const u = i / 26, a = a0 + u * wind, q = r * (0.12 + u * 0.7); c.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } c.stroke(); }
  }); c.globalAlpha = 1;
  if (pot.of.length) for (let i = 0; i < 9; i++) { const u = (t * 0.23 + i * 0.37) % 1, a = i * 2.4 + swirl * 0.8, q = r * (0.2 + (i % 5) * 0.13); c.strokeStyle = 'rgba(255, 252, 240, .5)'; c.globalAlpha = Math.sin(u * Math.PI); c.lineWidth = 1.4; c.beginPath(); c.arc(cx + Math.cos(a) * q, cy + Math.sin(a) * q, 1.5 + u * 4.5, 0, Math.PI * 2); c.stroke(); } c.globalAlpha = 1;
  const g = c.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r); g.addColorStop(0, 'rgba(255, 255, 255, .28)'); g.addColorStop(0.5, 'rgba(255, 255, 255, 0)'); g.addColorStop(1, 'rgba(20, 12, 8, .3)'); c.fillStyle = g; c.fillRect(cx - r, cy - r, r * 2, r * 2); c.restore();
  const l = ladle ?? { x: cx + r * 0.45, y: cy + r * 0.1 }; c.strokeStyle = '#8a6440'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(l.x, l.y); c.lineTo(l.x + r * 0.75, l.y - r * 0.8); c.stroke(); c.strokeStyle = '#a97e52'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#8a6440'; c.beginPath(); c.ellipse(l.x, l.y, 13, 10, -0.8, 0, Math.PI * 2); c.fill(); c.fillStyle = base; c.beginPath(); c.ellipse(l.x, l.y, 9, 6.5, -0.8, 0, Math.PI * 2); c.fill();
}
