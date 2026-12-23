// The lathe itself, and what has been turned on it (data/lathe.js), as it
// stands about: plain, or in use as whatever somebody took it for.
import * as THREE from 'three';
import { PLACES, THICK, toneOf } from '../data/lathe.js';
import { shapeFrom } from '../systems/lathe.js';

const DARK = '#5e4430', MID = '#93704a', LIGHT = '#c09a68', IRON = '#6d6f73', GREEN = '#6f9a4a';
export function turnedGeometry(p, w, high = 0.62, wide = 0.235) {
  const r = shapeFrom(p), pts = [], tones = [], c = new THREE.Color();
  r.forEach((v, i) => { for (const e of i === 0 ? [0, 0.5] : i === PLACES - 1 ? [0.5, 1] : [0.5]) { pts.push(new THREE.Vector2(v / THICK * wide, (i + e) / PLACES * high)); tones.push(toneOf(w, v)); } });
  pts.unshift(new THREE.Vector2(0, 0)); tones.unshift(toneOf(w, 5)); pts.push(new THREE.Vector2(0, high)); tones.push(toneOf(w, 7));
  const g = new THREE.LatheGeometry(pts, 11), n = g.attributes.position.count, col = new Float32Array(n * 3), row = pts.length;
  for (let i = 0; i < n; i++) { c.set(tones[i % row]); col.set([c.r, c.g, c.b], i * 3); }
  g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
const at = (p, h) => shapeFrom(p)[Math.min(PLACES - 1, Math.floor(h * PLACES))] / THICK * 0.235;

export const PART_HIGH = 0.4;
export const LATHE_TOUCHES = (vertexColorMaterial) => ({
  // Made by two, one part each (data/pair.js).
  t_pair(k, m, { parts = [], as = null } = {}) {
    k.cyl(0.27, 0.31, 0.16, DARK, 0, 0, 0, { seg: 9 }); k.cyl(0.26, 0.26, 0.02, LIGHT, 0, 0.15, 0, { seg: 9 });
    parts.forEach(([p, w], i) => k.add(turnedGeometry(p, w, PART_HIGH), vertexColorMaterial, 0, 0.165 + i * PART_HIGH, 0));
    const y = 0.165 + parts.length * PART_HIGH, ball = (r, c, x, q, z, o = {}) => k.add(new THREE.IcosahedronGeometry(r, 0), k.plainMat(c), x, y + q, z, { shadow: false, ...o });
    if (as === 'nest') {
      for (let i = 0; i < 3; i++) k.add(new THREE.TorusGeometry(0.15 + i * 0.025, 0.028, 4, 9), k.plainMat(i % 2 ? '#c9a964' : '#a98544'), 0, y + 0.02 + i * 0.04, 0, { rx: Math.PI / 2, rz: i });
      for (const [x, z, s] of [[-0.06, 0.02, 1], [0.08, -0.03, 0.9]]) { ball(0.06 * s, '#8d979c', x, 0.13, z, { sz: 1.3 }); ball(0.04 * s, '#f3efe4', x, 0.19, z + 0.05); k.cone(0.01, 0.04, '#2f2a26', x, y + 0.18, z + 0.09, { rx: Math.PI / 2, seg: 4, shadow: false }); k.box(0.02, 0.01, 0.12, '#2f2a26', x, y + 0.13, z - 0.11, { rx: -0.4, shadow: false }); }
    }
    if (as === 'light') { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box(0.02, 0.2, 0.02, DARK, a * 0.075, y, b * 0.075, { shadow: false }); k.glow(new THREE.BoxGeometry(0.11, 0.15, 0.11), '#ffb766', 0, y + 0.095, 0); k.cone(0.15, 0.1, '#7a4a34', 0, y + 0.2, 0, { seg: 4, ry: Math.PI / 4 }); }
    if (as === 'vane') { k.cyl(0.012, 0.016, 0.28, DARK, 0, y, 0, { seg: 5 }); ball(0.09, '#6f9aa0', 0, 0.3, 0, { sx: 2, sz: 0.4, shadow: true }); k.cone(0.09, 0.13, '#557f88', -0.2, y + 0.24, 0, { rz: -Math.PI / 2, sz: 0.3, seg: 4 }); for (const s of [-1, 1]) ball(0.014, '#2f2a26', 0.12, 0.32, s * 0.035); }
  },
  // A stage no bigger than a wardrobe, and three stools (systems/play.js).
  t_stage(k, m, { c = null } = {}) {
    const col = c ?? '#93352a', dark = '#' + new THREE.Color(col).offsetHSL(0, 0, -0.08).getHexString();
    for (const s of [-1, 1]) k.box(0.07, 1.5, 0.07, DARK, s * 0.48, 0, 0); k.box(1.0, 0.5, 0.36, MID, 0, 0, -0.02); k.box(1.06, 0.05, 0.44, LIGHT, 0, 0.5, 0); k.box(0.94, 0.72, 0.03, '#bcd5d6', 0, 0.55, -0.16, { shadow: false }); k.box(0.94, 0.16, 0.04, '#93b08a', 0, 0.55, -0.13, { shadow: false });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.box(0.075, 0.74, 0.05, i % 2 ? dark : col, s * (0.43 - i * 0.075), 0.55, 0.06 + (i % 2) * 0.015, { shadow: false }); k.box(1.04, 0.16, 0.1, col, 0, 1.28, 0.05); for (let i = 0; i < 6; i++) k.cone(0.085, 0.12, i % 2 ? dark : col, -0.42 + i * 0.168, 1.17, 0.07, { rx: Math.PI, seg: 4, shadow: false }); k.box(0.36, 0.17, 0.03, LIGHT, 0, 1.44, 0.06);
    k.cyl(0.05, 0.035, 0.16, '#e9c98f', 0.06, 0.6, 0, { seg: 7, shadow: false }); k.add(new THREE.IcosahedronGeometry(0.05, 0), k.plainMat('#eac79f'), 0.06, 0.8, 0, { shadow: false }); k.cone(0.06, 0.06, '#c65b45', 0.06, 0.83, 0, { seg: 6, shadow: false });
  },
  t_turned(k, m, { p = 'a'.repeat(PLACES), w = 'pine', as = null } = {}) {
    const thing = (x, y, z, o = {}) => k.add(turnedGeometry(p, w), vertexColorMaterial, x, y, z, o), ball = (r, c, x, y, z, o = {}) => k.add(new THREE.IcosahedronGeometry(r, 0), k.plainMat(c), x, y, z, { shadow: false, ...o });
    if (as === 'hat') { // on somebody made of straw, so that it can be seen from the road
      k.cyl(0.03, 0.04, 0.8, DARK, 0, 0, 0); k.box(0.5, 0.04, 0.04, DARK, 0, 0.55, 0); k.add(new THREE.IcosahedronGeometry(0.15, 1), k.plainMat('#e0c890'), 0, 0.88, 0);
      for (const s of [-1, 1]) ball(0.02, '#2f2a26', s * 0.055, 0.9, 0.14); thing(0, 0.96, 0, { sx: 1.05, sy: 0.6, sz: 1.05, rx: -0.12 }); return;
    }
    k.cyl(0.25, 0.29, as === 'buoy' ? 0.1 : 0.2, DARK, 0, 0, 0, { seg: 9 }); const y = as === 'buoy' ? 0.1 : 0.2; k.cyl(0.24, 0.24, 0.02, LIGHT, 0, y - 0.01, 0, { seg: 9 }); thing(0, y, 0);
    if (as === 'pot') for (let i = 0; i < 5; i++) { const a = i * 2.4, q = 0.04 + (i % 3) * 0.03, h = 0.12 + (i % 2) * 0.07; k.cyl(0.01, 0.012, h, GREEN, Math.cos(a) * q, y + 0.6, Math.sin(a) * q, { seg: 4, shadow: false }); ball(0.055, ['#e4b84f', '#d8694a', '#f1ead8', '#8f7bd0', '#e58aa0'][i], Math.cos(a) * q * 1.4, y + 0.62 + h, Math.sin(a) * q * 1.4); }
    if (as === 'tree') { k.cyl(0.018, 0.026, 0.26, DARK, 0, y + 0.6, 0, { seg: 5 }); ball(0.17, GREEN, 0, y + 0.95, 0, { shadow: true }); ball(0.12, '#7fae55', 0.1, y + 0.84, 0.07); ball(0.1, '#5c8740', -0.1, y + 0.82, -0.02); }
    if (as === 'owl') { const h = 0.76, z = at(p, h); for (const s of [-1, 1]) { ball(0.06, '#f1ead8', s * 0.06, y + h * 0.62, z - 0.01, { sz: 0.5 }); ball(0.026, '#2f2a26', s * 0.06, y + h * 0.62, z + 0.025); k.cone(0.04, 0.1, MID, s * Math.max(0.05, at(p, 0.98) * 0.7), y + 0.6, 0, { seg: 4, shadow: false }); } k.cone(0.022, 0.06, '#d99a2b', 0, y + h * 0.62 - 0.07, z + 0.01, { rx: Math.PI * 0.8, seg: 4, shadow: false }); }
    if (as === 'buoy') { const h = [0.3, 0.5, 0.7].sort((a, b) => at(p, b) - at(p, a))[0]; k.cyl(at(p, h) + 0.012, at(p, h) + 0.012, 0.07, '#c65b45', 0, y + h * 0.62 - 0.035, 0, { seg: 11 }); for (let i = 0; i < 3; i++) k.add(new THREE.TorusGeometry(0.3 - i * 0.02, 0.022, 4, 12), k.plainMat('#d8c49a'), 0, 0.03 + i * 0.035, 0, { rx: Math.PI / 2, shadow: false }); k.cyl(0.012, 0.012, 0.3, DARK, 0, y + 0.6, 0, { seg: 4 }); k.box(0.16, 0.1, 0.012, '#c65b45', 0.08, y + 0.79, 0, { shadow: false }); }
  },
});
export const LATHE_MODEL = (vertexColorMaterial) => ({
  dye_pot(k) {
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; k.cyl(0.022, 0.03, 1.22, DARK, Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2, { rz: Math.cos(a) * 0.32, rx: -Math.sin(a) * 0.32, seg: 5 }); }
    k.cyl(0.01, 0.01, 0.5, IRON, 0, 0.62, 0, { seg: 4, shadow: false }); k.cyl(0.25, 0.18, 0.26, '#3a3835', 0, 0.22, 0, { seg: 11 }); k.add(new THREE.TorusGeometry(0.25, 0.022, 5, 14), k.plainMat('#4a4742'), 0, 0.48, 0, { rx: Math.PI / 2 }); k.cyl(0.225, 0.225, 0.02, '#7d9fb0', 0, 0.455, 0, { seg: 12, shadow: false });
    for (let i = 0; i < 5; i++) { const a = i * 1.257; k.cyl(0.03, 0.03, 0.26, DARK, Math.cos(a) * 0.13, 0.02, Math.sin(a) * 0.13, { rz: Math.PI / 2, ry: -a, seg: 5, shadow: false }); } k.glow(new THREE.IcosahedronGeometry(0.09, 0), '#ff7a1e', 0, 0.09, 0, { sy: 0.7 });
    k.cyl(0.015, 0.018, 0.5, MID, 0.12, 0.42, 0.02, { rz: -0.5, seg: 5 });
    // What has been tried on a board, and jars.
    k.box(0.05, 0.42, 0.34, LIGHT, 0.42, 0, -0.16, { rz: 0.18 }); ['#93352a', '#e2a02c', '#3f5f9e', '#6f9a52'].forEach((c, i) => k.box(0.012, 0.06, 0.26, c, 0.385 - i * 0.014, 0.07 + i * 0.085, -0.16, { rz: 0.18, shadow: false }));
  },
  lathe(k) {
    for (const s of [-1, 1]) { for (const z of [-0.2, 0.2]) k.box(0.08, 0.62, 0.08, DARK, s * 0.36, 0, z, { rx: z * 0.5 }); k.box(0.13, 0.36, 0.2, MID, s * 0.38, 0.62, 0); k.cone(0.045, 0.1, IRON, s * 0.27, 0.8, 0, { rz: s * Math.PI / 2, seg: 6 }); }
    k.box(0.94, 0.07, 0.15, LIGHT, 0, 0.58, -0.13); k.box(0.94, 0.07, 0.15, LIGHT, 0, 0.58, 0.13); k.box(0.56, 0.035, 0.05, IRON, 0, 0.8, 0.24); k.box(0.05, 0.2, 0.05, DARK, 0, 0.62, 0.24);
    // The treadle, and a line up to a springy branch.
    k.box(0.6, 0.035, 0.12, MID, 0, 0.05, 0.12, { rz: 0.05 }); k.cyl(0.008, 0.008, 1.2, '#d8c49a', 0.16, 0.08, 0, { seg: 4, shadow: false }); k.cyl(0.02, 0.035, 0.95, DARK, 0.42, 1.0, -0.12, { rz: 1.2 }); k.cyl(0.035, 0.045, 0.5, DARK, 0.42, 0.9, -0.12);
    const log = turnedGeometry('6778998877665567', 'birch', 0.46, 0.13); log.rotateZ(-Math.PI / 2); log.translate(-0.23, 0, 0);
    const live = k.add(log, vertexColorMaterial, 0, 0.8, 0); k.live(live); k.anim.push((t, active) => { if (active) live.rotation.x = t * 14; });
    for (let i = 0; i < 8; i++) k.box(0.09, 0.012, 0.03, i % 2 ? LIGHT : '#e4c892', Math.cos(i * 2.4) * (0.2 + (i % 4) * 0.06), 0, 0.12 + Math.sin(i * 2.4) * 0.26, { ry: i, shadow: false });
  },
});
