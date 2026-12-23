// The little wheel and the wooden cog. What turns is one mesh of its own, so
// that world/turningView.js can draw them all at once.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/addons/BufferGeometryUtils.js';

const paint = (g, c) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const col = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const box = (w, h, d, c, x = 0, y = 0, z = 0, rz = 0, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); return paint(g, c); };
const DARK = '#6f4f35', MID = '#93704a', LIGHT = '#c09a68', END = '#dcbc88';
export const TEETH = 8, AXLE = 0.5, COG_Y = 0.36, WHEEL_Z = 0.86;

// Lies flat and turns about y; its teeth reach a little way into the next tile.
let cog = null, wheel = null;
export function cogGeometry() {
  if (cog) return cog; const parts = [];
  for (let i = 0; i < TEETH; i++) { const a = i / TEETH * Math.PI * 2; parts.push(box(0.17, 0.085, 0.11, i % 2 ? END : LIGHT, 0.475, 0, 0, 0, a)); if (i % 2) parts.push(box(0.325, 0.09, 0.1, MID, 0.245, 0, 0, 0, a)); }
  const rim = new THREE.CylinderGeometry(0.405, 0.405, 0.1, 12, 1, true), top = new THREE.RingGeometry(0.29, 0.405, 12); top.rotateX(-Math.PI / 2); top.translate(0, 0.05, 0); parts.push(paint(rim, MID), paint(top, LIGHT));
  const hub = new THREE.CylinderGeometry(0.1, 0.1, 0.2, 8); hub.translate(0, 0.03, 0); parts.push(paint(hub, DARK));
  return cog = mergeGeometries(parts);
}
// Stands and turns about z, with a cog on the other end of its axle.
export function wheelGeometry() {
  if (wheel) return wheel; const parts = [];
  for (const z of [-0.1, 0.1]) { const r = new THREE.TorusGeometry(0.41, 0.03, 3, 14); r.translate(0, 0, z); parts.push(paint(r, DARK)); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; parts.push(box(0.17, 0.024, 0.25, i % 2 ? LIGHT : END, 0.43, 0, 0, a)); }
  for (let i = 0; i < 3; i++) parts.push(box(0.8, 0.045, 0.045, MID, 0, 0, 0, i * Math.PI / 3));
  const axle = new THREE.CylinderGeometry(0.05, 0.05, 1.2, 6); axle.rotateX(Math.PI / 2); axle.translate(0, 0, -0.55); parts.push(paint(axle, DARK));
  for (let i = 0; i < 8; i++) parts.push(box(0.09, 0.08, 0.09, END, 0.25, 0, -1.02, i / 8 * Math.PI * 2 + 0.2)); const disc = new THREE.CylinderGeometry(0.23, 0.23, 0.08, 12); disc.rotateX(Math.PI / 2); disc.translate(0, 0, -1.02); parts.push(paint(disc, MID));
  return wheel = mergeGeometries(parts);
}

export const TURNING_MODELS = (vertexColorMaterial) => ({
  little_wheel(k) {
    // Two trestles for the axle: one on the bank, one with its feet in the water.
    for (const z of [0.42, -0.36]) for (const s of [-1, 1]) k.box(0.07, 0.62, 0.07, s < 0 ? DARK : MID, s * 0.13, 0, z, { rz: s * 0.28 });
    for (const z of [0.42, -0.36]) k.box(0.2, 0.06, 0.1, MID, 0, AXLE - 0.09, z);
    k.box(0.36, 0.05, 0.9, LIGHT, 0, 0, 0.03); k.rock(0.09, 0.3, 0, 0.3); k.rock(0.07, -0.32, 0, 0.2); k.rock(0.06, 0.3, 0, -0.32);
    const w = k.add(wheelGeometry().clone(), vertexColorMaterial, 0, AXLE, WHEEL_Z - 0.14); w.name = 'turns'; k.live(w);
  },
  cog(k) {
    k.cyl(0.055, 0.09, 0.32, DARK, 0, 0, 0); k.box(0.42, 0.06, 0.11, MID, 0, 0, 0, { ry: 0.6 }); k.box(0.11, 0.06, 0.42, MID, 0, 0.005, 0, { ry: 0.6 });
    const w = k.add(cogGeometry().clone(), vertexColorMaterial, 0, COG_Y, 0); w.name = 'turns'; k.live(w);
  },
});
