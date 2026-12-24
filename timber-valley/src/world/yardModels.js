// What a yard leaves about (data/yards.js): plain colours, drawn together
// with the things around the neighbours' homes.
import * as THREE from 'three';

const R = Math.PI / 2, BARK = '#7c5238', PALE = '#d9b98a', WOOD = '#b98a58', DARK = '#5b4636', STONE = '#8d8a80', GREEN = '#6f9a4d';
const ball = (k, r, c, x, y, z, o) => k.add(new THREE.IcosahedronGeometry(r, 0), k.plainMat(c), x, y, z, o);
// A log along x: its bark, and an end that is pale at both sides.
function log(k, r, l, x, y, z, ry = 0) { k.cyl(r, r, l, BARK, x, y - l / 2, z, { rz: R, ry, seg: 8 }); k.cyl(r * 0.82, r * 0.82, l + 0.015, PALE, x, y - l / 2, z, { rz: R, ry, seg: 8 }); }
const tuft = (k, x, z, h = 0.2) => { for (const s of [-1, 0, 1]) k.box(0.025, h - Math.abs(s) * 0.05, 0.025, s ? '#7fa653' : GREEN, x + s * 0.04, 0, z, { rz: -s * 0.25 }); };
const axe = (k, x, y, z) => { k.cyl(0.018, 0.022, 0.5, WOOD, x + 0.12, y, z, { rz: -0.5 }); k.box(0.17, 0.09, 0.035, '#aeb6bb', x, y + 0.02, z, { rz: -0.5 }); };
const stump = (k, r, h, x = 0, z = 0) => { k.cyl(r, r * 1.12, h, BARK, x, 0, z, { seg: 10 }); k.cyl(r * 0.86, r * 0.86, 0.02, PALE, x, h - 0.004, z, { seg: 10 }); };
const cup = (k, x, y, z, c) => { k.cyl(0.05, 0.04, 0.09, c, x, y, z, { seg: 9 }); k.cyl(0.041, 0.041, 0.006, DARK, x, y + 0.087, z, { seg: 9 }); };
const hat = (k, x, y, z, o) => { k.cyl(0.2, 0.21, 0.025, '#6f7f56', x, y, z, { seg: 12, ...o }); k.cyl(0.1, 0.125, 0.12, '#6f7f56', x, y + 0.02, z, { seg: 10, ...o }); k.cyl(0.127, 0.129, 0.03, '#d8694a', x, y + 0.025, z, { seg: 10, ...o }); };

export const YARD_MODELS = {
  y_logs(k) { log(k, 0.14, 1.15, 0, 0.13, -0.16); log(k, 0.13, 1.0, 0.08, 0.12, 0.17, 0.22); for (const [x, z] of [[-0.45, 0.02], [0.4, 0], [0.1, -0.36], [-0.2, 0.4], [0.55, 0.32]]) tuft(k, x, z, 0.26); },
  y_stack(k) { for (const x of [-0.36, 0.36]) k.box(0.13, 0.12, 0.8, DARK, x, 0, 0); for (const [y, z] of [[0.25, -0.26], [0.25, 0], [0.25, 0.26], [0.47, -0.13], [0.47, 0.13]]) log(k, 0.125, 1.2, 0, y, z); },
  y_split(k) {
    stump(k, 0.21, 0.32, -0.3, 0.1); axe(k, -0.3, 0.32, 0.1);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - (r > 2 ? 1 : 0); i++) k.cyl(0.075, 0.075, 0.34, (r + i) % 3 ? PALE : WOOD, 0.36, 0.07 + r * 0.115 - 0.17, -0.3 + i * 0.16 + (r % 2) * 0.05, { rz: R, seg: 3 });
    for (let i = 0; i < 5; i++) k.box(0.13, 0.03, 0.05, PALE, -0.42 + i * 0.12, 0, 0.42 - (i % 2) * 0.1, { ry: i });
  },
  y_seat(k) { for (const x of [-0.36, 0.36]) k.box(0.16, 0.14, 0.34, DARK, x, 0, 0); log(k, 0.17, 1.2, 0, 0.27, 0); k.box(1.1, 0.03, 0.24, PALE, 0, 0.42, 0); },
  y_hat(k) { stump(k, 0.24, 0.34); hat(k, 0.02, 0.35, 0, { rx: 0.06 }); },
  y_hook(k) { stump(k, 0.24, 0.34, 0.2, 0.1); k.box(0.09, 1.15, 0.09, WOOD, -0.22, 0, 0); k.box(0.42, 0.06, 0.06, WOOD, -0.08, 1.0, 0); hat(k, 0.12, 0.86, 0.02); },
  y_cup(k) { stump(k, 0.27, 0.36); cup(k, -0.1, 0.37, 0.05, '#7fa6bd'); cup(k, 0.1, 0.37, -0.03, '#d8694a'); stump(k, 0.15, 0.22, 0.44, 0.22); },
  y_chips(k) { for (let i = 0; i < 16; i++) { const a = i * 2.4, d = 0.1 + (i % 6) * 0.075; k.box(0.09 + (i % 3) * 0.03, 0.018, 0.05, ['#e6cb97', PALE, '#cda56b'][i % 3], Math.cos(a) * d, 0.012, Math.sin(a) * d, { ry: a * 1.7, shadow: false }); } },
  y_block(k) { stump(k, 0.24, 0.32); axe(k, 0, 0.33, 0); for (let i = 0; i < 4; i++) k.box(0.14, 0.05, 0.06, PALE, Math.cos(i * 1.7) * 0.38, 0, Math.sin(i * 1.7) * 0.38, { ry: i }); },
  y_fence(k, m, { i = 0 } = {}) { for (const x of [-0.46, 0, 0.46]) k.cyl(0.035, 0.045, 0.46 + (x ? 0 : 0.05), BARK, x, 0, 0, { seg: 6 }); for (const y of [0.17, 0.35]) k.cyl(0.024, 0.03, 1.1, i ? WOOD : PALE, 0, y - 0.55, 0.045, { rz: R + (y > 0.2 ? 0.05 : -0.04), seg: 6 }); },
  y_sign(k, m, { of = 'timber' } = {}) {
    for (const x of [-0.34, 0.34]) k.cyl(0.035, 0.045, 0.95, BARK, x, 0, 0, { seg: 6 }); k.box(0.92, 0.32, 0.05, PALE, 0, 0.55, 0.045); k.box(0.98, 0.04, 0.08, DARK, 0, 0.87, 0.045);
    for (const [x, w] of [[-0.1, 0.3], [0.2, 0.18]]) k.box(w, 0.035, 0.02, DARK, x, 0.75, 0.075); k.box(0.34, 0.025, 0.02, DARK, 0.06, 0.65, 0.075);
    if (of === 'timber') { k.cyl(0.07, 0.07, 0.02, BARK, -0.33, 0.68, 0.075, { rx: R, seg: 9 }); k.cyl(0.045, 0.045, 0.024, PALE, -0.33, 0.68, 0.075, { rx: R, seg: 9 }); } else { k.box(0.11, 0.08, 0.02, DARK, -0.33, 0.62, 0.075); k.cone(0.1, 0.08, '#d8694a', -0.33, 0.7, 0.075, { seg: 4 }); }
  },
  y_light(k) { k.cyl(0.035, 0.045, 1.05, BARK, 0, 0, 0, { seg: 6 }); k.box(0.3, 0.04, 0.04, BARK, 0.1, 1.0, 0); k.box(0.17, 0.03, 0.17, DARK, 0.2, 0.94, 0); k.glow(new THREE.BoxGeometry(0.12, 0.16, 0.12), '#ffb766', 0.2, 0.78, 0); k.box(0.15, 0.025, 0.15, DARK, 0.2, 0.755, 0); },
  y_flat(k) { for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 0.12 + (i % 5) * 0.085; k.box(0.03, 0.018, 0.26, ['#9db568', '#86a055', '#b3bd78'][i % 3], Math.cos(a) * d, 0.012 + (i % 4) * 0.006, Math.sin(a) * d, { ry: -a + 1, shadow: false }); } for (let i = 0; i < 9; i++) tuft(k, Math.cos(i * 0.7) * 0.56, Math.sin(i * 0.7) * 0.56, 0.22); ball(k, 0.035, '#5f8fae', 0.14, 0.05, 0.1); },
  y_stone(k) { k.cyl(0.44, 0.48, 0.17, STONE, 0, 0, 0, { seg: 9 }); k.cyl(0.4, 0.43, 0.03, '#a29e92', 0, 0.165, 0, { seg: 9 }); k.box(0.36, 0.06, 0.3, '#c9705a', 0.04, 0.19, 0, { ry: 0.3 }); for (const [x, z] of [[-0.55, 0.2], [0.5, 0.3], [0.1, -0.56]]) tuft(k, x, z, 0.18); },
  y_lamp(k) { stump(k, 0.18, 0.3); k.box(0.2, 0.03, 0.2, DARK, 0, 0.31, 0); k.glow(new THREE.BoxGeometry(0.15, 0.2, 0.15), '#ffb766', 0, 0.34, 0); k.box(0.2, 0.03, 0.2, DARK, 0, 0.54, 0); k.cone(0.12, 0.08, DARK, 0, 0.57, 0, { seg: 4, ry: R / 2 }); },
  y_bloom(k) { const C = ['#e9a7b8', '#f3e6b0', '#b9a3dc', '#ffffff', '#f0b25a']; for (let i = 0; i < 20; i++) { const a = i * 2.4, d = 0.1 + (i % 6) * 0.08, h = 0.16 + (i * 7 % 5) * 0.03, x = Math.cos(a) * d, z = Math.sin(a) * d; k.box(0.016, h, 0.016, GREEN, x, 0, z, { shadow: false }); ball(k, 0.055, C[i % 5], x, h + 0.02, z); } for (let i = 0; i < 8; i++) k.rock(0.06, Math.cos(i * 0.785) * 0.6, 0, Math.sin(i * 0.785) * 0.6); },
};
