// What turns up in the valley from one day to the next (data/days.js). Built
// with the same Kit as the things around the homes (folkModels.js).
import * as THREE from 'three';
import { SPECIES_BY_ID } from '../data/species.js';

const tint = (hex, l, s = 0) => '#' + new THREE.Color(hex).offsetHSL(0, s, l).getHexString();
const wood = (sp) => tint(SPECIES_BY_ID[sp]?.wood ?? '#d9b98a', -0.06, -0.04), bark = (sp) => SPECIES_BY_ID[sp]?.bark ?? '#6b5137';
const STONE = '#8d8a80', DARK = '#4a3b30', ROPE = '#c9b183', STRAW = '#d7ab55', RED = '#d8694a', BLUE = '#7fa6bd', YELLOW = '#e4b84f', CREAM = '#ece4d2', SNOW = '#f2f6fa', COAL = '#2f2a26';
const BRIGHT = [BLUE, YELLOW, RED, '#8fae74', CREAM];
const ball = (k, r, c, x, y, z, o, n = 1) => k.add(new THREE.IcosahedronGeometry(r, n), k.plainMat(c), x, y, z, o);
const ring = (k, r, w, c, x, y, z, o) => k.add(new THREE.TorusGeometry(r, w, 5, 10), k.plainMat(c), x, y, z, o);
const flat = Math.PI / 2;
// The neck of a goose.
const bend = (k, c) => { for (let i = 0; i < 6; i++) { const u = i / 5; ball(k, 0.085 - u * 0.02, c, 0, 0.5 + u * 0.44, 0.3 + Math.sin(u * Math.PI) * 0.07 + u * 0.02); } };
// Letters out of strokes, on a grid of 2 × 4: [x1, y1, x2, y2].
const STROKES = {
  A: [[0, 0, 1, 4], [2, 0, 1, 4], [0.5, 1.8, 1.5, 1.8]], B: [[0, 0, 0, 4], [0, 4, 1.6, 3.2], [1.6, 3.2, 0, 2.2], [0, 2.2, 1.9, 1.1], [1.9, 1.1, 0, 0]], C: [[2, 3.4, 1, 4], [1, 4, 0, 2.8], [0, 2.8, 0, 1.2], [0, 1.2, 1, 0], [1, 0, 2, 0.6]],
  D: [[0, 0, 0, 4], [0, 4, 2, 2.8], [2, 2.8, 2, 1.2], [2, 1.2, 0, 0]], E: [[0, 0, 0, 4], [0, 4, 2, 4], [0, 2, 1.5, 2], [0, 0, 2, 0]], F: [[0, 0, 0, 4], [0, 4, 2, 4], [0, 2.2, 1.5, 2.2]],
  G: [[2, 3.4, 1, 4], [1, 4, 0, 2.8], [0, 2.8, 0, 1.2], [0, 1.2, 1, 0], [1, 0, 2, 0.6], [2, 0.6, 2, 1.8], [2, 1.8, 1.1, 1.8]], H: [[0, 0, 0, 4], [2, 0, 2, 4], [0, 2, 2, 2]], I: [[1, 0, 1, 4]], J: [[1.6, 4, 1.6, 0.8], [1.6, 0.8, 0.8, 0], [0.8, 0, 0, 0.8]],
  K: [[0, 0, 0, 4], [0, 1.8, 2, 4], [0.6, 2.4, 2, 0]], L: [[0, 4, 0, 0], [0, 0, 1.8, 0]], M: [[0, 0, 0, 4], [0, 4, 1, 2], [1, 2, 2, 4], [2, 4, 2, 0]], N: [[0, 0, 0, 4], [0, 4, 2, 0], [2, 0, 2, 4]], O: [[1, 4, 0, 2.8], [0, 2.8, 0, 1.2], [0, 1.2, 1, 0], [1, 0, 2, 1.2], [2, 1.2, 2, 2.8], [2, 2.8, 1, 4]],
  P: [[0, 0, 0, 4], [0, 4, 1.8, 3.2], [1.8, 3.2, 0, 2]], Q: [[1, 4, 0, 2.8], [0, 2.8, 0, 1.2], [0, 1.2, 1, 0], [1, 0, 2, 1.2], [2, 1.2, 2, 2.8], [2, 2.8, 1, 4], [1.2, 1.2, 2.1, 0]], R: [[0, 0, 0, 4], [0, 4, 1.8, 3.2], [1.8, 3.2, 0, 2], [0.6, 2, 2, 0]],
  S: [[2, 3.4, 1.2, 4], [1.2, 4, 0.3, 3.7], [0.3, 3.7, 0.2, 2.7], [0.2, 2.7, 1.8, 1.6], [1.8, 1.6, 1.8, 0.5], [1.8, 0.5, 0.9, 0], [0.9, 0, 0, 0.6]], T: [[1, 0, 1, 4], [0, 4, 2, 4]], U: [[0, 4, 0, 1], [0, 1, 1, 0], [1, 0, 2, 1], [2, 1, 2, 4]], V: [[0, 4, 1, 0], [1, 0, 2, 4]], W: [[0, 4, 0.4, 0], [0.4, 0, 1, 2], [1, 2, 1.6, 0], [1.6, 0, 2, 4]],
  X: [[0, 0, 2, 4], [0, 4, 2, 0]], Y: [[0, 4, 1, 2], [2, 4, 1, 2], [1, 2, 1, 0]], Z: [[0, 4, 2, 4], [2, 4, 0, 0], [0, 0, 2, 0]], '♥': [[1, 0, 0, 2.4], [0, 2.4, 0.5, 3.4], [0.5, 3.4, 1, 2.6], [1, 2.6, 1.5, 3.4], [1.5, 3.4, 2, 2.4], [2, 2.4, 1, 0]],
};

export const DAY_MODELS = {
  t_lost(k, m, { of = 'key' } = {}) {
    // Grass pressed down around it, so that it can be seen at all.
    k.cyl(0.3, 0.34, 0.02, '#b9a86a', 0, 0, 0, { seg: 9 });
    if (of === 'key') { ring(k, 0.1, 0.028, YELLOW, -0.14, 0.06, 0, { rx: flat }); k.box(0.26, 0.04, 0.045, YELLOW, 0.08, 0.04, 0); for (const x of [0.14, 0.2]) k.box(0.03, 0.04, 0.08, YELLOW, x, 0.04, 0.05); k.box(0.05, 0.02, 0.2, RED, -0.24, 0.05, 0.08, { ry: 0.6 }); }
    if (of === 'glasses') { for (const x of [-0.12, 0.12]) { ring(k, 0.095, 0.018, COAL, x, 0.12, 0, { rx: flat - 0.5 }); k.cyl(0.08, 0.08, 0.008, '#cfe4ea', x, 0.115, 0, { rx: -0.5, seg: 9 }); k.box(0.015, 0.015, 0.2, COAL, x * 1.75, 0.1, -0.1); } k.box(0.07, 0.018, 0.018, COAL, 0, 0.13, 0); }
    if (of === 'mitten') { ball(k, 0.13, RED, 0, 0.09, 0, { sy: 0.55, sz: 1.35 }); ball(k, 0.055, RED, 0.13, 0.08, 0.06, { sy: 0.7 }); k.cyl(0.09, 0.09, 0.09, CREAM, 0, 0.05, -0.22, { rx: flat, seg: 8 }); k.box(0.2, 0.01, 0.03, CREAM, 0, 0.155, 0); }
    if (of === 'float') { ball(k, 0.15, RED, 0, 0.13, 0); k.cyl(0.152, 0.152, 0.03, CREAM, 0, 0.12, 0, { seg: 10 }); k.cyl(0.025, 0.025, 0.1, DARK, 0, 0.24, 0); k.box(0.03, 0.015, 0.34, ROPE, 0.12, 0.02, 0.18, { ry: 0.7 }); }
    if (of === 'queen') { for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.16, h = 0.3 + (i % 2) * 0.12; k.cyl(0.012, 0.016, h, '#5e8a48', x, 0, 0); for (let q = 0; q < 6; q++) ball(k, 0.05, i % 2 ? '#e9a7b8' : '#b9a3dc', x + Math.cos(q * 1.05) * 0.07, h, Math.sin(q * 1.05) * 0.07, { sy: 0.4 }, 0); ball(k, 0.04, YELLOW, x, h + 0.02, 0, undefined, 0); } ball(k, 0.05, '#e4a83a', 0, 0.5, 0, { sx: 1.7 }); ball(k, 0.03, COAL, 0.08, 0.51, 0, undefined, 0); for (const s of [-1, 1]) ball(k, 0.05, '#ffffff', -0.01, 0.56, s * 0.05, { sy: 0.25 }, 0); k.cyl(0.03, 0.02, 0.03, '#ffd34d', 0.08, 0.53, 0, { seg: 5 }); }
  },
  // Two or three prints to a tile, large enough to be followed at a run.
  t_step(k, m, { of = 'boot', i = 0 } = {}) {
    const c = of === 'hare' ? '#7f9bb2' : '#5b4330', dot = (r, x, z, sz = 1) => k.cyl(r, r, 0.02, c, x, 0.012, z, { sz, seg: 8 });
    if (of === 'shaving') { for (let q = 0; q < 6; q++) ring(k, 0.075, 0.026, wood(q % 2 ? 'birch' : 'pine'), Math.sin(q * 2.2 + i) * 0.24, 0.07, Math.cos(q * 1.7 + i) * 0.3, { ry: q, rx: q % 2 ? 0.4 : 1.2 }); return; }
    if (of === 'hare') { for (const z of [-0.28, 0.32]) { for (const x of [-0.11, 0.11]) dot(0.065, x, z + 0.1, 1.9); dot(0.05, 0.03, z - 0.16); dot(0.05, -0.03, z - 0.29); } return; }
    for (const [s, z] of [[1, -0.3], [-1, 0], [1, 0.3]]) {
      if (of === 'boot') { dot(0.095, s * 0.15, z + 0.08, 1.4); dot(0.07, s * 0.15, z - 0.12); } else { dot(0.085, s * 0.12, z); for (let q = 0; q < 4; q++) dot(0.032, s * 0.12 + (q - 1.5) * 0.06, z + 0.125 - Math.abs(q - 1.5) * 0.018); }
    }
  },
  t_tin(k) { for (let i = 0; i < 6; i++) k.rock(0.13, Math.cos(i * 1.05) * 0.33, 0, Math.sin(i * 1.05) * 0.33); k.box(0.4, 0.2, 0.28, BLUE, 0, 0.02, 0); k.box(0.43, 0.06, 0.31, tint(BLUE, -0.08), 0, 0.22, 0); k.box(0.12, 0.012, 0.32, CREAM, 0, 0.28, 0); k.box(0.02, 0.012, 0.2, '#5f8fae', 0.1, 0.295, 0.02, { ry: 0.5 }); },
  t_nest(k) { for (let i = 0; i < 16; i++) { const a = i * 0.79, r = 0.3 + (i % 3) * 0.05; k.box(0.17, 0.02, 0.12, ['#c98a45', '#b9643a', '#d9a441', '#8a6a48'][i % 4], Math.cos(a) * r, 0.05 + (i % 4) * 0.03, Math.sin(a) * r, { ry: a, rz: 0.4 }); } for (let i = 0; i < 4; i++) { const x = (i % 2 - 0.5) * 0.24, z = (i < 2 ? -0.5 : 0.5) * 0.24; ball(k, 0.11, '#7a5f48', x, 0.12, z, { sz: 1.2 }); for (let q = 0; q < 5; q++) k.cone(0.02, 0.07, '#a98d6e', x + (q % 2 - 0.5) * 0.09, 0.2, z - 0.07 + q * 0.03, { rx: -0.4 }); ball(k, 0.05, '#d9bd96', x, 0.1, z + 0.13, undefined, 0); ball(k, 0.017, COAL, x, 0.11, z + 0.185, undefined, 0); } },
  t_napping(k) { k.box(0.8, 0.03, 0.6, RED, 0, 0.01, 0, { ry: 0.2 }); for (const z of [-0.16, 0.16]) k.box(0.8, 0.034, 0.06, CREAM, 0, 0.011, z, { ry: 0.2 }); k.cyl(0.2, 0.22, 0.02, STRAW, -0.18, 0.05, 0.05, { seg: 10 }); k.cyl(0.11, 0.13, 0.11, STRAW, -0.18, 0.07, 0.05, { seg: 9 }); ball(k, 0.1, wood('cherry'), 0.2, 0.12, 0, { sx: 1.4 }); ball(k, 0.065, wood('cherry'), 0.3, 0.24, 0); k.cone(0.025, 0.08, YELLOW, 0.36, 0.22, 0, { rz: -flat }); for (let i = 0; i < 5; i++) ring(k, 0.05, 0.016, wood('birch'), Math.sin(i * 2) * 0.35, 0.06, Math.cos(i * 1.4) * 0.3, { ry: i, rx: 0.8 }); },
  t_snowhare(k) { ball(k, 0.3, SNOW, 0, 0.24, 0, { sz: 1.25 }); ball(k, 0.19, SNOW, 0, 0.56, 0.2); for (const s of [-1, 1]) { ball(k, 0.07, SNOW, s * 0.09, 0.84, 0.14, { sy: 2.7, rz: -s * 0.14 }); ball(k, 0.024, COAL, s * 0.075, 0.6, 0.37, undefined, 0); ball(k, 0.09, SNOW, s * 0.15, 0.08, 0.36); } ball(k, 0.025, '#e9a7b8', 0, 0.54, 0.4, undefined, 0); ball(k, 0.09, SNOW, 0, 0.24, -0.38); k.box(0.36, 0.06, 0.05, RED, 0, 0.41, 0.24); },
  t_leaves(k, m, { on = false, i = 0 } = {}) {
    const c = ['#c98a45', '#b9543a', '#d9a441', '#a8683a', '#e0b24a'];
    if (!on) { k.cone(0.46, 0.5, '#b9743f', 0, 0, 0, { seg: 9 }); for (let q = 0; q < 34; q++) { const a = q * 2.4, h = (q % 9) / 9, r = 0.47 * (1 - h) + 0.02; k.box(0.17, 0.02, 0.12, c[(q + i) % 5], Math.cos(a) * r, h * 0.5 + 0.02, Math.sin(a) * r, { ry: a, rz: 0.7, rx: 0.2 }); } return; }
    for (let q = 0; q < 26; q++) { const a = q * 2.4, r = 0.15 + (q % 7) * 0.11; k.box(0.16, 0.016, 0.11, c[(q + i) % 5], Math.cos(a) * r, 0.015 + (q % 3) * 0.015, Math.sin(a) * r, { ry: a * 1.7 }); }
  },
  t_egg(k, m, { i = 0 } = {}) { const c = [BLUE, YELLOW, RED, '#8fae74', '#f0ead8'][i % 5]; k.cyl(0.2, 0.22, 0.03, '#7a9a55', 0, 0, 0, { seg: 8 }); ball(k, 0.13, c, 0, 0.15, 0, { sy: 1.32 }); if (i === 4) return; for (const y of [0.1, 0.2]) k.cyl(0.128, 0.128, 0.022, CREAM, 0, y, 0, { seg: 10 }); for (let q = 0; q < 5; q++) ball(k, 0.018, CREAM, Math.cos(q * 1.26) * 0.125, 0.16, Math.sin(q * 1.26) * 0.125, undefined, 0); },
  t_hat(k, m, { i = 0 } = {}) { k.cyl(0.17, 0.2, 0.34, bark(['birch', 'pine', 'oak'][i % 3]), 0, 0, 0, { seg: 9 }); const c = [DARK, STRAW, '#6f8f55', RED][i % 4]; k.cyl(0.24, 0.25, 0.025, c, 0, 0.35, 0, { seg: 11 }); k.cyl(0.13 - (i % 2) * 0.02, 0.15, 0.13 + (i % 3) * 0.07, c, 0, 0.37, 0, { seg: 10 }); k.cyl(0.153, 0.156, 0.035, BRIGHT[(i + 1) % 5], 0, 0.38, 0, { seg: 10 }); if (i % 2) k.box(0.02, 0.22, 0.06, CREAM, 0.15, 0.4, 0, { rz: -0.3 }); },
  t_pumpkin(k, m, { on = false, i = 0 } = {}) {
    const c = ['#e08a35', '#d9742e', '#e6a044'][i % 3], h = 0.85 + (i % 3) * 0.12; for (let q = 0; q < 7; q++) ball(k, 0.17, tint(c, q % 2 ? -0.02 : 0.02), Math.cos(q * 0.9) * 0.12, 0.17 * h, Math.sin(q * 0.9) * 0.12, { sy: h }); k.cyl(0.025, 0.035, 0.1, '#6f8a48', 0, 0.32 * h, 0, { rz: 0.3 });
    const part = (w, y, x, tall = w) => (on ? k.glow(new THREE.BoxGeometry(w, tall, 0.05), '#ffb347', x, y * h, 0.265) : k.box(w, tall, 0.05, COAL, x, y * h, 0.265)); part(0.07, 0.2, -0.08); part(0.07, 0.2, 0.08, i % 2 ? 0.04 : 0.08); part(0.2, 0.09, 0, i % 2 ? 0.07 : 0.04);
  },
  t_icelight(k, m, { on = false } = {}) { for (let i = 0; i < 9; i++) k.box(0.085, 0.3, 0.05, i % 2 ? '#cfe6f2' : '#b9d9ea', Math.sin(i * 0.698) * 0.15, 0.02, Math.cos(i * 0.698) * 0.15, { ry: i * 0.698 }); k.cyl(0.19, 0.21, 0.05, SNOW, 0, 0, 0, { seg: 9 }); if (on) k.glow(new THREE.CylinderGeometry(0.11, 0.12, 0.26, 8), '#ffc27a', 0, 0.2, 0); else k.cyl(0.04, 0.04, 0.16, CREAM, 0, 0.05, 0); },
  t_snowperson(k, m, { n = 0 } = {}) {
    ball(k, 0.34, SNOW, 0, 0.28, 0); if (n < 1) { ball(k, 0.2, SNOW, 0.5, 0.15, 0.1); return; }
    ball(k, 0.25, SNOW, 0, 0.72, 0); for (let i = 0; i < 3; i++) ball(k, 0.026, COAL, 0, 0.6 + i * 0.1, 0.24 + (i === 1 ? 0.01 : -0.01), undefined, 0); if (n < 2) return;
    ball(k, 0.185, SNOW, 0, 1.07, 0); for (const s of [-1, 1]) ball(k, 0.026, COAL, s * 0.07, 1.11, 0.165, undefined, 0); if (n < 3) return;
    k.cone(0.035, 0.2, '#e08a35', 0, 0.96, 0.17, { rx: flat }); for (const s of [-1, 1]) { k.cyl(0.014, 0.02, 0.44, bark('birch'), s * 0.2, 0.76, 0, { rz: -s * 1.0 }); k.cyl(0.009, 0.012, 0.13, bark('birch'), s * 0.5, 0.96, 0, { rz: -s * 0.2 }); } if (n < 4) return;
    k.cyl(0.23, 0.24, 0.03, DARK, 0, 1.21, 0, { seg: 10 }); k.cyl(0.13, 0.15, 0.17, DARK, 0, 1.23, 0, { seg: 10 }); k.cyl(0.152, 0.155, 0.04, RED, 0, 1.24, 0, { seg: 10 }); k.cyl(0.19, 0.2, 0.07, RED, 0, 0.89, 0, { seg: 10 }); k.box(0.08, 0.26, 0.03, RED, 0.12, 0.64, 0.23);
  },
  t_cairn(k, m, { n = 0 } = {}) { let y = 0; const R = [0.32, 0.27, 0.23, 0.18, 0.13, 0.085]; for (let i = 0; i < 3 + n; i++) { const r = R[i], h = r * 0.62; ball(k, r, tint(STONE, (i % 3 - 1) * 0.04), Math.sin(i * 2.3) * 0.04 - i * 0.006, y + h * 0.75, Math.cos(i * 1.7) * 0.03, { sy: 0.55, ry: i }); y += h * 1.35; } if (n < 3) for (let i = 0; i < 3 - n; i++) k.rock(0.11, 0.42 + i * 0.03, 0, -0.2 + i * 0.2); },
  t_swing(k, m, { n = 0 } = {}) {
    for (const x of [-0.62, 0.62]) for (const s of [-1, 1]) k.cyl(0.035, 0.045, 1.72, bark('birch'), x, 0, s * 0.3, { rx: -s * 0.175 }); k.cyl(0.045, 0.045, 1.5, wood('oak'), 0, 0.93, 0, { rz: flat });
    if (n < 1) { for (const x of [-0.2, 0.2]) k.box(0.022, 0.9, 0.022, ROPE, x, 0.72, 0); k.box(0.6, 0.045, 0.2, wood('pine'), 0.1, 0.01, 0.42, { ry: 0.4 }); return; }
    for (const x of [-0.22, 0.22]) k.box(0.022, 1.2, 0.022, ROPE, x, 0.42, 0); k.box(0.56, 0.045, 0.2, wood('pine'), 0, 0.4, 0); if (n > 2) for (const x of [-0.22, 0.22]) ball(k, 0.05, RED, x, 1.5, 0.03, undefined, 0);
  },
  t_washing(k) { for (const x of [-0.95, 0.95]) { k.cyl(0.03, 0.04, 1.3, wood('birch'), x, 0, 0); k.box(0.3, 0.04, 0.04, wood('birch'), x, 1.24, 0); } k.box(1.9, 0.012, 0.012, ROPE, 0, 1.24, 0); const w = [[-0.68, 0.34, 0.5, BLUE], [-0.28, 0.3, 0.38, CREAM], [0.08, 0.26, 0.56, RED], [0.38, 0.1, 0.22, YELLOW], [0.68, 0.32, 0.46, CREAM]]; w.forEach(([x, a, h, c], i) => { k.box(a, h, 0.025, c, x, 1.23 - h, 0, { rx: (i % 2 ? 1 : -1) * 0.12 }); for (const s of [-1, 1]) k.box(0.02, 0.06, 0.03, wood('oak'), x + s * a * 0.4, 1.2, 0); }); for (const x of [-0.92, -0.44]) k.box(0.1, 0.22, 0.026, BLUE, x, 0.98, 0, { rz: x < -0.6 ? -0.3 : 0.3 }); k.cyl(0.22, 0.17, 0.2, STRAW, 0.55, 0, 0.42, { seg: 9 }); ball(k, 0.15, CREAM, 0.55, 0.2, 0.42, { sy: 0.5 }); },
  t_kitestuck(k, m, { r = 0.15 } = {}) { const z = r + 0.24; k.box(0.52, 0.52, 0.03, RED, 0, 0.78, z, { rz: 0.9 }); k.box(0.26, 0.26, 0.036, YELLOW, 0, 0.91, z, { rz: 0.9 }); for (let i = 0; i < 5; i++) k.box(0.1, 0.05, 0.02, i % 2 ? YELLOW : BLUE, 0.22 + i * 0.09, 0.62 - i * 0.12, z, { rz: i }); },
  t_kite(k) { k.cyl(0.03, 0.035, 0.5, wood('birch'), 0, 0, 0); k.box(0.012, 2.3, 0.012, CREAM, 0.42, 0.42, 0, { rz: -0.36 }); const y = 2.75, x = 0.9; k.box(0.5, 0.5, 0.03, RED, x, y - 0.25, 0, { rz: 0.785 }); k.box(0.25, 0.25, 0.036, YELLOW, x, y - 0.125, 0, { rz: 0.785 }); for (let i = 0; i < 6; i++) k.box(0.13, 0.05, 0.02, BRIGHT[i % 5], x + Math.sin(i * 0.9) * 0.09, y - 0.5 - i * 0.13, 0, { rz: i % 2 ? 0.4 : -0.4 }); },
  t_initial(k, m, { of = null } = {}) { const lines = STROKES[of] ?? STROKES['♥'], u = 0.36, put = (x, z) => { const r = Math.sin(x * 37 + z * 51); ball(k, 0.062, tint('#8a5a38', r * 0.05), x + r * 0.012, 0.05, z, { sz: 1.35, ry: r * 3 }, 0); }; for (const [a, b, c, d] of lines) { const n = Math.max(2, Math.round(Math.hypot(c - a, d - b) * 2.1)); for (let i = 0; i <= n; i++) put((a + (c - a) * i / n - 1) * u, (2 - (b + (d - b) * i / n)) * u); } put(0.75, 0.75); },
  t_tinydoor(k, m, { r = 0.15 } = {}) { const z = r + 0.02; k.box(0.22, 0.3, 0.06, wood('cherry'), 0, 0.06, z); k.cyl(0.11, 0.11, 0.06, wood('cherry'), 0, 0.36, z - 0.03, { rx: flat, seg: 10 }); k.box(0.3, 0.05, 0.16, STONE, 0, 0, z + 0.06); ball(k, 0.018, YELLOW, 0.07, 0.2, z + 0.04, undefined, 0); k.glow(new THREE.BoxGeometry(0.08, 0.08, 0.02), '#ffb766', 0, 0.35, z + 0.035); k.cyl(0.03, 0.025, 0.05, RED, 0.17, 0.05, z + 0.06, { seg: 6 }); ball(k, 0.04, '#6f9a4d', 0.17, 0.13, z + 0.06, undefined, 0); k.box(0.012, 0.13, 0.012, wood('birch'), -0.17, 0.05, z + 0.05, { rz: 0.15 }); },
  t_parcel(k) { k.box(0.44, 0.26, 0.34, '#c79a63', 0, 0, 0); k.box(0.05, 0.265, 0.345, RED, 0, 0, 0); k.box(0.445, 0.265, 0.05, RED, 0, 0, 0); for (const s of [-1, 1]) ring(k, 0.07, 0.02, RED, s * 0.07, 0.31, 0, { rz: s * 0.4 }); k.box(0.12, 0.01, 0.08, CREAM, 0.16, 0.266, 0.12, { ry: 0.3 }); },
  t_picnic(k) { k.box(1.5, 0.02, 1.2, CREAM, 0, 0.0, 0); for (let i = 0; i < 4; i++) k.box(0.14, 0.024, 1.2, RED, -0.56 + i * 0.37, 0.0, 0); for (let i = 0; i < 3; i++) k.box(1.5, 0.026, 0.13, tint(RED, 0.06), 0, 0.0, -0.4 + i * 0.4); k.box(0.36, 0.2, 0.26, STRAW, -0.4, 0.02, -0.25); ring(k, 0.15, 0.018, tint(STRAW, -0.1), -0.4, 0.22, -0.25); for (const [x, z, c] of [[0.1, 0.25, BLUE], [0.45, -0.1, YELLOW], [0, -0.3, BLUE], [-0.35, 0.3, YELLOW]]) { k.cyl(0.11, 0.09, 0.02, c, x, 0.03, z, { seg: 10 }); ball(k, 0.05, '#c98a45', x, 0.08, z, { sy: 0.7 }, 0); } k.cyl(0.07, 0.06, 0.18, '#7a9a8a', 0.25, 0.03, 0.05, { seg: 8 }); ball(k, 0.1, '#e4b84f', 0.52, 0.12, 0.32, { sx: 1.4 }); },
  t_swap(k) { for (const x of [-0.42, 0.42]) for (const z of [-0.16, 0.16]) k.box(0.06, 0.44, 0.06, wood('oak'), x, 0, z); k.box(1.05, 0.05, 0.46, wood('pine'), 0, 0.44, 0); k.cyl(0.075, 0.075, 0.15, '#c98a45', -0.34, 0.49, 0, { seg: 9 }); k.cyl(0.08, 0.08, 0.03, CREAM, -0.34, 0.64, 0, { seg: 9 }); k.cyl(0.07, 0.1, 0.13, '#c9b183', 0, 0.49, 0.03, { seg: 8 }); ball(k, 0.09, ROPE, 0.33, 0.57, 0); ring(k, 0.075, 0.02, tint(ROPE, -0.1), 0.33, 0.58, 0, { ry: 0.6 }); k.box(0.36, 0.26, 0.03, DARK, 0.02, 0.5, -0.17, { rx: -0.15 }); for (const y of [0.6, 0.67]) k.box(0.22, 0.02, 0.01, CREAM, 0.02, y, -0.145, { rx: -0.15 }); },
  // Only on a day unlike the others (data/skies.js).
  t_fogbell(k, m, { n = 0 } = {}) {
    k.cyl(0.05, 0.07, 1.25, bark('pine'), 0, 0, 0); k.box(0.5, 0.06, 0.06, wood('oak'), 0.18, 1.2, 0); k.cone(0.02, 0.1, ROPE, 0.34, 1.1, 0); k.cyl(0.06, 0.15, 0.2, YELLOW, 0.34, 0.92, 0, { seg: 10 }); k.cyl(0.165, 0.165, 0.03, tint(YELLOW, -0.1), 0.34, 0.9, 0, { seg: 10 });
    k.box(0.016, 0.42, 0.016, ROPE, 0.34, 0.5, 0); ball(k, 0.035, RED, 0.34, 0.5, 0); for (let i = 0; i < 5; i++) k.rock(0.12, Math.cos(i * 1.26) * 0.17, 0, Math.sin(i * 1.26) * 0.17);
    k.glow(new THREE.BoxGeometry(0.12, 0.16, 0.12), '#ffcf86', -0.2, 0.09 + n * 0.02, 0.24); k.box(0.16, 0.03, 0.16, DARK, -0.2, 0.18 + n * 0.02, 0.24);
  },
  t_page(k, m, { i = 0 } = {}) { const a = i * 1.7; k.box(0.44, 0.018, 0.56, '#fbf6e8', 0, 0.05, 0, { ry: a, rx: 0.1 }); k.box(0.45, 0.016, 0.16, '#f1e8d2', Math.sin(a) * 0.2, 0.075, Math.cos(a) * 0.2, { ry: a, rx: -0.35 }); for (let q = 0; q < 4; q++) { const z = -0.17 + q * 0.1; k.box(q === 3 ? 0.18 : 0.31, 0.02, 0.022, '#6a6480', Math.sin(a) * z, 0.058 - z * 0.1, Math.cos(a) * z, { ry: a, rx: 0.1 }); } },
  t_clock(k, m, { n = 0 } = {}) {
    for (let i = 0; i < 6; i++) k.box(0.09, 0.015, 0.34, '#6f9a4c', Math.sin(i * 1.05) * 0.16, 0.03, Math.cos(i * 1.05) * 0.16, { ry: i * 1.05, rx: -0.18 }); k.cyl(0.02, 0.026, 0.78, '#8fae62', 0, 0, 0, { rz: 0.06 }); ball(k, 0.05, '#b9a86a', -0.045, 0.79, 0);
    for (let i = 0; i < [44, 20, 1, 1][n]; i++) { const h = n ? i / 20 * 1.4 - 0.9 : 1 - (i + 0.5) / 22, r = Math.sqrt(Math.max(0, 1 - h * h)), a = i * 2.4; ball(k, 0.042, '#fdfcf6', -0.045 + Math.cos(a) * r * 0.2, 0.79 + h * 0.2, Math.sin(a) * r * 0.2, undefined, 0); }
  },
  t_goose(k) {
    const G = '#8b8272', L = '#b9ae9a'; ball(k, 0.24, G, 0, 0.42, -0.04, { sz: 1.55, sy: 0.85 }); ball(k, 0.17, L, 0, 0.4, 0.2); for (const s of [-1, 1]) { ball(k, 0.2, tint(G, -0.06), s * 0.13, 0.46, -0.12, { sx: 0.5, sz: 1.6, sy: 0.7 }); k.cyl(0.02, 0.02, 0.22, '#e08a4a', s * 0.09, 0, 0.02); k.box(0.12, 0.02, 0.15, '#e08a4a', s * 0.09, 0, 0.07); }
    k.box(0.2, 0.05, 0.2, '#f4f1e8', 0, 0.44, -0.44, { rx: 0.25 }); bend(k, L); ball(k, 0.095, tint(G, -0.12), 0, 0.98, 0.36, { sz: 1.2 }); k.cone(0.045, 0.16, '#e08a4a', 0, 0.89, 0.52, { rx: flat }); for (const s of [-1, 1]) ball(k, 0.017, COAL, s * 0.08, 1.0, 0.4, undefined, 0);
  },
  t_star(k) {
    for (let i = 0; i < 9; i++) k.rock(0.09, Math.cos(i * 0.7) * 0.36, 0, Math.sin(i * 0.7) * 0.36); k.cyl(0.33, 0.35, 0.02, '#4a4034', 0, 0, 0, { seg: 10 });
    k.glow(new THREE.IcosahedronGeometry(0.2, 0), '#fffbe6', 0, 0.24, 0); for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4; k.glow(new THREE.ConeGeometry(0.1, 0.3, 4), '#ffee9c', Math.sin(a) * 0.25, 0.27 + Math.cos(a) * 0.25, 0, { rz: -a }); }
  },
  t_furs(k) {
    k.box(1.15, 0.05, 0.85, '#8a6a4e', 0, 0, 0, { ry: 0.12 }); k.box(1.0, 0.06, 0.7, '#cbb79a', 0.02, 0.02, 0, { ry: -0.1 }); k.box(0.62, 0.08, 0.72, RED, 0.2, 0.03, 0.02, { ry: -0.08 }); k.box(0.12, 0.084, 0.73, CREAM, 0.08, 0.03, 0.02, { ry: -0.08 }); k.box(0.3, 0.11, 0.5, CREAM, -0.4, 0.06, 0, { ry: -0.08 });
    k.cyl(0.13, 0.12, 0.17, COAL, 0.72, 0, 0.42, { seg: 9 }); k.cyl(0.135, 0.135, 0.03, '#5a544c', 0.72, 0.17, 0.42, { seg: 9 }); ball(k, 0.03, RED, 0.72, 0.22, 0.42); k.glow(new THREE.BoxGeometry(0.11, 0.15, 0.11), '#ffb766', -0.72, 0.1, 0.4); k.box(0.15, 0.03, 0.15, DARK, -0.72, 0.18, 0.4);
  },
  t_drift(k, m, { n = 0 } = {}) {
    ball(k, 0.72, SNOW, 0, 0.16, 0, { sy: 0.95, sx: 1.1 }, 2); ball(k, 0.36, SNOW, -0.7, 0.05, 0.25, { sy: 0.6 }); ball(k, 0.3, SNOW, 0.72, 0.04, 0.1, { sy: 0.6 }); if (n < 1) return;
    k.cyl(0.2, 0.2, 0.1, '#c3d3e2', -0.32, 0.42, 0.56, { rx: flat - 0.35, seg: 10 }); k.glow(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 10), '#ffc070', -0.32, 0.45, 0.61, { rx: flat - 0.35 }); if (n < 2) return;
    k.box(0.46, 0.5, 0.2, '#b9cbdc', 0.22, 0, 0.7); k.glow(new THREE.BoxGeometry(0.34, 0.42, 0.08), '#ffb050', 0.22, 0.21, 0.79); if (n < 3) return;
    k.box(0.5, 0.06, 0.18, wood('pine'), 0.22, 0.02, 1.0); k.cyl(0.025, 0.03, 0.5, bark('birch'), 0, 0.8, 0); k.box(0.2, 0.13, 0.02, RED, 0.11, 1.15, 0); for (const s of [-1, 1]) ball(k, 0.09, SNOW, 0.22 + s * 0.34, 0.06, 0.86);
  },
  t_moonpail(k) { k.cyl(0.27, 0.2, 0.34, wood('oak'), 0, 0, 0, { seg: 11 }); for (const y of [0.06, 0.24]) k.cyl(0.215 + y * 0.21, 0.205 + y * 0.21, 0.035, '#6a665f', 0, y, 0, { seg: 11 }); k.cyl(0.235, 0.235, 0.02, '#24405f', 0, 0.33, 0, { seg: 11 }); k.glow(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 14), '#fff6cf', 0.03, 0.355, 0.02); ring(k, 0.25, 0.014, '#6a665f', 0, 0.36, 0, { rx: 0.5 }); },
  // A house on a boat, with a green door (data/door.js).
  t_door(k, m, { open = false, step = null, star = false } = {}) {
    const H = '#6d4a3a', W = '#d9c9a6', G = '#4f8a58', R = '#8f4a34';
    k.box(1.5, 0.24, 1.5, H, -0.2, -0.05, 0); for (const s of [-1, 1]) k.box(0.42, 0.22, 1.34, H, -0.2 + s * 0.86, 0.02, 0, { rz: s * 0.45 }); k.box(1.9, 0.05, 1.4, wood('pine'), -0.2, 0.19, 0); for (const s of [-1, 1]) k.box(2.0, 0.05, 0.05, tint(H, -0.05), -0.2, 0.24, s * 0.7);
    k.box(1.2, 0.86, 0.8, W, -0.25, 0.22, -0.18); for (let i = 0; i < 4; i++) k.box(1.21, 0.012, 0.81, tint(W, -0.09), -0.25, 0.4 + i * 0.18, -0.18);
    for (const s of [-1, 1]) k.box(1.42, 0.05, 0.62, tint(R, s * 0.02), -0.25, 1.17, -0.18 + s * 0.24, { rx: s * 0.6 }); for (const s of [-1, 1]) k.box(0.06, 0.2, 0.56, W, -0.25 + s * 0.57, 1.04, -0.18);
    k.cyl(0.055, 0.055, 0.42, DARK, -0.65, 1.2, -0.3, { seg: 7 }); k.cyl(0.08, 0.08, 0.03, DARK, -0.65, 1.6, -0.3, { seg: 7 });
    k.box(0.44, 0.74, 0.03, CREAM, 0.05, 0.22, 0.23); if (open) { k.glow(new THREE.BoxGeometry(0.34, 0.66, 0.03), '#ffc777', 0.05, 0.56, 0.245); k.box(0.05, 0.66, 0.34, G, -0.12, 0.23, 0.41); } else { k.box(0.35, 0.67, 0.05, G, 0.05, 0.22, 0.24); for (const [y, h] of [[0.29, 0.22], [0.57, 0.24]]) k.box(0.23, h, 0.06, tint(G, 0.06), 0.05, y, 0.242); ball(k, 0.026, YELLOW, 0.17, 0.55, 0.285); }
    k.glow(new THREE.BoxGeometry(0.24, 0.26, 0.04), '#ffc777', -0.5, 0.72, 0.235); k.box(0.02, 0.28, 0.06, CREAM, -0.5, 0.58, 0.24); k.box(0.28, 0.02, 0.06, CREAM, -0.5, 0.71, 0.24); k.box(0.32, 0.07, 0.1, H, -0.5, 0.48, 0.29); for (let i = 0; i < 4; i++) ball(k, 0.045, [RED, YELLOW, CREAM, '#b98bc0'][i], -0.61 + i * 0.075, 0.6, 0.3);
    k.box(0.5, 0.07, 0.24, wood('oak'), 0.05, 0.22, 0.42); k.box(0.03, 0.03, 0.2, DARK, 0.4, 0.98, 0.3); k.glow(new THREE.BoxGeometry(0.1, 0.13, 0.1), '#ffcf86', 0.4, 0.88, 0.38);
    if (step === 'out') { k.box(0.16, 0.13, 0.13, wood('pine'), 0.08, 0.29, 0.44); } else if (step) { k.box(0.2, 0.16, 0.16, '#c79a63', 0.08, 0.29, 0.44); k.box(0.205, 0.165, 0.035, RED, 0.08, 0.29, 0.44); ball(k, 0.04, RED, 0.08, 0.47, 0.44); k.box(0.12, 0.09, 0.01, '#fbf6e8', 0.22, 0.29, 0.5, { rx: -0.2 }); }
    if (star) { k.cyl(0.018, 0.022, 0.5, DARK, 0.18, 1.3, -0.18, { seg: 5 }); k.glow(new THREE.IcosahedronGeometry(0.15, 0), '#fffbe6', 0.18, 1.95, -0.18); for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4; k.glow(new THREE.ConeGeometry(0.075, 0.23, 4), '#ffee9c', 0.18 + Math.sin(a) * 0.19, 1.97 + Math.cos(a) * 0.19, -0.18, { rz: -a }); } }
    k.cyl(0.035, 0.045, 0.6, bark('pine'), 0.86, 0.0, 0.55); k.box(0.02, 0.02, 0.3, ROPE, 0.72, 0.42, 0.5, { ry: 1.2 });
  },
};
