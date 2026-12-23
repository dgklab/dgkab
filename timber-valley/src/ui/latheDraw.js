// The log on the lathe, seen from the side while it spins, and what has become
// of it, standing up. Drawn on a canvas of its own.
import { shapeFrom } from '../systems/lathe.js';
import { PLACES, THICK, toneOf } from '../data/lathe.js';

export const smooth = (r, u) => { const q = Math.max(0, Math.min(PLACES - 1, u * PLACES - 0.5)), i = Math.floor(q), f = q - i, e = f * f * (3 - 2 * f); return r[i] * (1 - e) + r[Math.min(PLACES - 1, i + 1)] * e; };
export function fit(canvas) {
  const d = Math.min(2, globalThis.devicePixelRatio || 1), w = canvas.clientWidth || 300, h = canvas.clientHeight || 150;
  if (canvas.width !== Math.round(w * d)) canvas.width = Math.round(w * d); if (canvas.height !== Math.round(h * d)) canvas.height = Math.round(h * d);
  const c = canvas.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); return { c, w, h };
}
export const EDGE = 26; // room at the ends for what holds the log
// `spin` in turns; `curls` are what flies off: { x, y, a, l, t }.
export function drawLathe(canvas, piece, spin, curls, tool) {
  const { c, w, h } = fit(canvas), x0 = EDGE, len = w - EDGE * 2, mid = h * 0.5, unit = (h * 0.44) / THICK, at = (x) => smooth(piece.r, (x - x0) / len) * unit;
  c.clearRect(0, 0, w, h); c.fillStyle = '#6d6f73'; for (const [x, s] of [[x0, 1], [x0 + len, -1]]) { c.beginPath(); c.moveTo(x + s * 7, mid); c.lineTo(x - s * 16, mid - 9); c.lineTo(x - s * 16, mid + 9); c.fill(); }
  c.fillStyle = '#5e4430'; c.fillRect(0, mid - 26, 11, 52); c.fillRect(w - 11, mid - 26, 11, 52);
  for (let x = x0; x < x0 + len; x += 2) { const r = at(x + 1); c.fillStyle = toneOf(piece.w, r / unit); c.fillRect(x, mid - r, 2.4, r * 2); }
  // Grain that goes round with it: that is what makes it turn.
  c.save(); c.beginPath(); c.moveTo(x0, mid); for (let x = x0; x <= x0 + len; x += 3) c.lineTo(x, mid - at(x)); for (let x = x0 + len; x >= x0; x -= 3) c.lineTo(x, mid + at(x)); c.clip();
  for (let k = 0; k < 9; k++) {
    const a = ((k / 9 + (k * 7 % 5) * 0.03 + spin) % 1) * Math.PI * 2, up = Math.cos(a), front = Math.sin(a); if (front < 0.05) continue;
    c.strokeStyle = `rgba(74, 44, 22, ${(0.07 + (k % 3) * 0.05) * front})`; c.lineWidth = 1 + (k % 3) * 0.8; c.beginPath(); for (let x = x0; x <= x0 + len; x += 6) c.lineTo(x, mid - at(x) * up + Math.sin(x * 0.03 + k * 2) * 1.6); c.stroke();
  }
  const g = c.createLinearGradient(0, mid - h * 0.44, 0, mid + h * 0.44); g.addColorStop(0, 'rgba(255, 246, 220, .12)'); g.addColorStop(0.3, 'rgba(255, 246, 220, .34)'); g.addColorStop(0.55, 'rgba(60, 34, 16, 0)'); g.addColorStop(1, 'rgba(50, 28, 14, .5)'); c.fillStyle = g; c.fillRect(x0, 0, len, h); c.restore();
  c.lineCap = 'round'; for (const q of curls) { c.strokeStyle = q.c; c.lineWidth = 2.4; c.globalAlpha = Math.min(1, (1 - q.t) * 2); c.beginPath(); for (let k = 0; k <= 7; k++) { const a = q.a + k * 0.75, r = q.l * (0.35 + k * 0.1); c.lineTo(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r); } c.stroke(); } c.globalAlpha = 1;
  if (tool) { c.strokeStyle = '#4a4d52'; c.lineWidth = 5; c.beginPath(); c.moveTo(tool.x, tool.y); c.lineTo(tool.x, tool.y + (tool.y >= mid ? 30 : -30)); c.stroke(); }
}
// Several, one on top of the other.
export function drawPair(canvas, parts) {
  const { c, w, h } = fit(canvas), one = Math.min((h - 14) / parts.length, h * 0.42), unit = one * 0.58 / THICK, cx = w / 2, foot = h - 7; c.clearRect(0, 0, w, h);
  c.fillStyle = 'rgba(60, 40, 20, .16)'; c.beginPath(); c.ellipse(cx, foot, THICK * unit * 1.3, 4, 0, 0, Math.PI * 2); c.fill();
  parts.forEach(({ w: sp, p }, i) => { const r0 = shapeFrom(p); for (let y = 0; y < one; y++) { const r = smooth(r0, y / one) * unit, q = foot - i * one - y - 1, g = c.createLinearGradient(cx - r, 0, cx + r, 0); c.fillStyle = toneOf(sp, r / unit); c.fillRect(cx - r, q, r * 2, 1.5); g.addColorStop(0, 'rgba(50, 28, 14, .28)'); g.addColorStop(0.35, 'rgba(255, 246, 220, .3)'); g.addColorStop(1, 'rgba(50, 28, 14, .5)'); c.fillStyle = g; c.fillRect(cx - r, q, r * 2, 1.5); } });
}
export function drawThing(canvas, piece) {
  const { c, w, h } = fit(canvas), high = h - 16, unit = high * 0.38 / THICK, cx = w / 2, at = (y) => smooth(piece.r, y / high) * unit;
  c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(60, 40, 20, .16)'; c.beginPath(); c.ellipse(cx, h - 7, at(0) * 1.4 + 8, 6, 0, 0, Math.PI * 2); c.fill();
  for (let y = 0; y < high; y++) { const r = at(y + 1), g = c.createLinearGradient(cx - r, 0, cx + r, 0), t = toneOf(piece.w, r / unit); c.fillStyle = t; c.fillRect(cx - r, h - 8 - y - 1, r * 2, 1.5); g.addColorStop(0, 'rgba(50, 28, 14, .28)'); g.addColorStop(0.35, 'rgba(255, 246, 220, .3)'); g.addColorStop(1, 'rgba(50, 28, 14, .5)'); c.fillStyle = g; c.fillRect(cx - r, h - 8 - y - 1, r * 2, 1.5); }
  const r = at(high); c.fillStyle = toneOf(piece.w, 7); c.beginPath(); c.ellipse(cx, 8, r, Math.max(2, r * 0.22), 0, 0, Math.PI * 2); c.fill();
}
