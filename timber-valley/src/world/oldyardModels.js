// Ember’s old yard (systems/oldyard.js): brambles, what was under them, the
// stones that are left, and the fire. One material with the colours in the
// corners (PIECE), so that all of it together is a single thing to draw.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/addons/BufferGeometryUtils.js';
import { Bits, PIECE } from './pieceModels.js';
import { onGround } from './merge.js';
import { mulberry32 } from '../core/rng.js';

const HALF = Math.PI / 2, tone = (c, l) => `#${new THREE.Color(c).offsetHSL(0, 0, l).getHexString()}`;
const done = (k, b, o) => { const g = mergeGeometries(b.list, false); g.computeVertexNormals(); k.add(g, PIECE, 0, 0, 0, o); };
const OLD = '#8a7a68', DARK = '#5f5145', ROT = '#6e6a4e', STONE = '#9a958b', MOSS = '#6f8a4c', LEAF = ['#4a6b3c', '#577a43', '#3f5d38', '#66874a'], STEEL = '#8d969b';
// No other bush is the colour of these: rust and bronze, with pale flowers.
const BRAMBLE = ['#80543f', '#946d45', '#6f4a40', '#6e6c3c'], BLOOM = '#f6e8ec', BERRY = '#a32c58', EARTH = '#b89f78', PALE = '#cfc8ba';
const SIZE = { bench: [1, 1], rack: [1, 1], saw: [2, 2], house: [2, 3] };
const beam = (b, L, w, c, x, y, z, r) => b.add(new THREE.BoxGeometry(L, w, w), c, x, y, z, r);

// Brambles over it: lumps of leaves, arching stems, a berry here and there.
function thicket(b, w, d, r, much) {
  const n = Math.round((much ? 11 : 5) + w * d * (much ? 5.5 : 1.4));
  for (let i = 0; i < n; i++) {
    const edge = !much || r() < 0.4, a = r() * Math.PI * 2, x = edge ? Math.cos(a) * (w / 2 + 0.06) : (r() - 0.5) * w, z = edge ? Math.sin(a) * (d / 2 + 0.06) : (r() - 0.5) * d, s = (edge ? (much ? 0.24 : 0.15) : 0.38) + r() * 0.13;
    b.add(onGround(new THREE.IcosahedronGeometry(s, 0)), (much ? BRAMBLE : LEAF)[Math.floor(r() * 4)], x, s * 0.5 + (edge ? 0 : 0.3 + r() * 0.3), z, { ry: r() * 6, sy: 0.75, sx: 1.2 });
    if (much && i % 3 === 0) b.add(new THREE.OctahedronGeometry(0.075, 0), BERRY, x + s * 0.7, s + 0.22, z + s * 0.6);
    if (much && i % 3 === 1) b.add(new THREE.OctahedronGeometry(0.1, 0), BLOOM, x + s * 0.5, s * 0.5 + (edge ? 0.2 : 0.7) + s * 0.5, z + s * 0.5, { sy: 0.6 });
  }
  // Bare earth and pale stones round the foot of it, and a stake somebody drove
  // in, with a rag on it: a person has been here. It does not say what for.
  if (much) {
    b.add(new THREE.CylinderGeometry(0.5, 0.52, 0.02, 14), EARTH, 0, 0.015, 0, { sx: w + 0.55, sz: d + 0.55 });
    for (let i = 0; i < 5 + w * 2; i++) { const a = (i + r() * 0.5) / (5 + w * 2) * Math.PI * 2; b.add(onGround(new THREE.IcosahedronGeometry(0.1 + r() * 0.05, 0)), PALE, Math.cos(a) * (w / 2 + 0.24), 0.03, Math.sin(a) * (d / 2 + 0.24), { ry: r() * 6, sy: 0.6 }); }
    const px = w * 0.36, pz = d * 0.3, H = 1.25 + w * 0.12; b.box(0.09, H, 0.09, '#c4b394', px, 0, pz, { rz: -0.1 }); b.box(0.34, 0.2, 0.03, '#8fc3d4', px + 0.3, H - 0.3, pz + 0.02, { rz: -0.22, ry: -0.5 });
  }
  if (much) for (let i = 0; i < 2 + w * 2; i++) b.add(new THREE.TorusGeometry(0.3 + r() * 0.16, 0.018, 3, 6, 2.6), '#6b4a3c', (r() - 0.5) * w, 0.12, (r() - 0.5) * d, { ry: r() * 6 });
}
const under = {
  bench(b) {
    b.box(0.86, 0.07, 0.42, OLD, 0, 0.38, 0.06); for (const x of [-0.36, 0.36]) b.box(0.08, 0.38, 0.36, DARK, x, 0, 0.06);
    b.box(0.06, 0.98, 0.06, DARK, -0.46, 0, -0.32); b.box(0.06, 0.6, 0.06, DARK, 0.46, 0, -0.32, { rz: 0.16 }); b.box(0.94, 0.44, 0.04, tone(OLD, -0.05), 0, 0.46, -0.29);
    [0.3, 0.25, 0.2, 0.15].forEach((h, i) => { b.box(0.03, h, 0.03, '#a27f57', -0.33 + i * 0.17, 0.86 - h, -0.25); b.box(0.1, 0.06, 0.035, STEEL, -0.33 + i * 0.17, 0.82 - h * 0.08, -0.24); });
    b.box(0.62, 0.05, 0.7, ROT, 0.56, 0.42, -0.12, { rz: -1.05, rx: 0.12 }); b.box(1.0, 0.05, 0.3, tone(ROT, 0.03), -0.06, 0.95, -0.46, { rx: 0.5, rz: -0.08 }); b.box(0.5, 0.05, 0.5, tone(ROT, -0.05), 0.42, 0.06, 0.34, { rx: -0.25, ry: 0.5 });
  },
  rack(b) {
    for (const z of [-0.36, 0.36]) { b.box(0.07, 0.8, 0.07, DARK, -0.42, 0, z, { rz: 0.5 }); b.box(0.07, 0.62, 0.07, DARK, 0.34, 0, z, { rz: 0.7 }); beam(b, 0.9, 0.06, DARK, -0.06, 0.12, z, { rz: 0.1 }); }
    [[4, 0], [3, 1], [2, 2]].forEach(([c, y]) => { for (let i = 0; i < c; i++) { const x = -0.2 + (i - (c - 1) / 2) * 0.21 + y * 0.07, h = 0.13 + y * 0.18, j = ((i * 5 + y * 3) % 4 - 1.5) * 0.05; b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.86, 6), tone('#84705c', ((i + y) % 3 - 1) * 0.03), x, h, j, { rx: HALF }); b.add(new THREE.CircleGeometry(0.085, 7), '#b59f80', x, h, j + 0.434); } });
    b.add(new THREE.CylinderGeometry(0.095, 0.095, 0.86, 6), '#84705c', 0.48, 0.1, 0.2, { rx: HALF, rz: 0.6 });
  },
  saw(b) {
    for (const [x, z, h, t] of [[-0.85, -0.8, 1.35, 0], [0.85, -0.8, 0.95, 0.12], [-0.85, 0.75, 0.5, 0.2], [0.85, 0.75, 0.3, 0]]) b.box(0.1, h, 0.1, DARK, x, 0, z, { rz: t });
    for (let i = 0; i < 5; i++) b.box(0.32, 0.04, 1.15, i % 2 ? ROT : tone(ROT, -0.05), -0.68 + i * 0.34, 0.86 - i * 0.11, -0.5 + (i % 2) * 0.05, { rx: 0.42, rz: -0.18 });
    for (const x of [-0.45, 0.45]) b.box(0.14, 0.24, 0.62, DARK, x, 0, 0.42); b.box(1.5, 0.17, 0.2, '#a58c6c', -0.05, 0.25, 0.42); b.box(0.72, 0.19, 0.014, '#54463b', 0.36, 0.25, 0.42);
    b.add(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 14), STEEL, 0.0, 0.38, 0.42, { rx: HALF }); b.add(new THREE.ConeGeometry(0.34, 0.18, 8), '#bfa67c', 0.5, 0.08, 0.86);
  },
  house(b, n) {
    const W = 0.86, D = 1.34; for (const [x, z, w, d, h] of [[-W, 0, 0.1, D * 2, 0.95], [W, -0.55, 0.1, 1.5, 0.6], [0, -D, W * 2, 0.1, 1.15], [-0.52, D, 0.7, 0.1, 0.7]]) for (let y = 0; y * 0.16 < h; y++) b.box(w - (y * 0.16 > h - 0.4 && w > 1 ? 0.5 : 0), 0.15, d - (y * 0.16 > h - 0.35 && d > 1 ? 0.9 : 0), tone(OLD, (y % 2) * -0.035), x, y * 0.16, z - (d > 1 && y * 0.16 > h - 0.35 ? 0.4 : 0));
    b.box(1.6, 0.04, 2.5, tone(DARK, 0.06), 0, 0.01, 0);
    if (n) { // the bed, made up; not to be seen before one has cleared the brambles
    b.box(0.56, 0.2, 1.0, '#7d6248', 0.4, 0.04, -0.72); b.box(0.52, 0.09, 0.94, '#e9e1cf', 0.4, 0.24, -0.72); b.box(0.53, 0.03, 0.6, '#a9634f', 0.4, 0.325, -0.54); b.box(0.36, 0.08, 0.2, '#f4eee0', 0.4, 0.32, -1.06); b.box(0.6, 0.5, 0.06, '#7d6248', 0.4, 0, -1.24); }
    for (let i = 0; i < 4; i++) beam(b, 1.75, 0.08, DARK, -0.36, 0.72 + i * 0.05, -0.98 + i * 0.62, { rz: 0.62 - i * 0.09 }); b.box(0.9, 0.05, 1.5, ROT, -0.46, 0.86, -0.3, { rz: 0.6 }); b.box(0.8, 0.05, 0.9, tone(ROT, -0.04), 0.35, 0.1, 0.95, { rx: 0.18, ry: 0.3 });
    for (let i = 0; i < 9; i++) b.box(0.26, 0.17, 0.24, tone(STONE, (i % 3 - 1) * 0.04), -0.6 + (i % 2) * 0.13, Math.floor(i / 2) * 0.17, -1.1);
  },
};
export const OLD_MODELS = {
  o_ruin(k, m, { id = 'bench', n = 0 } = {}) {
    const b = new Bits(), [w, d] = SIZE[id], r = mulberry32(id.length * 977 + n);
    if (n < 2) { under[id](b, n); const t = new Bits(); thicket(t, w, d, r, !n); done(k, t, { shadow: false }); /* what is under it throws the shadow */ if (!n && w > 1) { b.cyl(0.15, 0.2, 2.6, '#6d5a47', 0.2, -0.38, 0, { rz: HALF * 0.86, ry: 0.7, seg: 8 }); for (let i = 0; i < 3; i++) b.cyl(0.03, 0.05, 0.5, '#6d5a47', -0.5 + i * 0.5, 0.95 + i * 0.06, 0.2 * i - 0.2, { rz: 0.4 - i * 0.4, seg: 5 }); } } else {
      // The stones it stood on, and moss between them.
      const at = []; for (let i = 0; i <= w * 2; i++) for (const s of [-1, 1]) at.push([(i / (w * 2) - 0.5) * w * 0.9, s * d * 0.45]); for (let i = 1; i < d * 2; i++) for (const s of [-1, 1]) at.push([s * w * 0.45, (i / (d * 2) - 0.5) * d * 0.9]);
      for (const [x, z] of at) b.add(onGround(new THREE.IcosahedronGeometry(0.15 + r() * 0.05, 0)), tone(STONE, (r() - 0.5) * 0.09), x, 0.025, z, { ry: r() * 6, sy: 0.55, sx: 1.15 });
      for (let i = 0; i < w * d * 3; i++) b.add(new THREE.CylinderGeometry(0.12 + r() * 0.08, 0.16, 0.02, 6), MOSS, (r() - 0.5) * w * 0.7, 0.02, (r() - 0.5) * d * 0.7);
    }
    done(k, b);
  },
  o_fire(k, m, { pile = 0, on = 0, ash = false } = {}) {
    const b = new Bits(), r = mulberry32(31), n = on || pile, s = 0.62 + n * 0.12;
    for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2; b.add(onGround(new THREE.IcosahedronGeometry(0.1 + r() * 0.03, 0)), tone(STONE, (r() - 0.5) * 0.08), Math.cos(a) * 0.52, 0.04, Math.sin(a) * 0.52, { ry: r() * 6, sy: 0.7 }); }
    if (ash || on) b.cyl(0.42, 0.44, 0.03, '#4a4540', 0, 0, 0, { seg: 10 });
    if (n) {
      for (let i = 0; i < (on ? 5 + n : 5 + n * 4); i++) { const a = i * 2.4, L = s * (0.95 + r() * 0.35) * (on ? 0.62 : 1); b.add(new THREE.BoxGeometry(0.07, L, 0.06), on ? tone(DARK, -0.08) : [ROT, DARK, OLD][i % 3], Math.cos(a) * 0.21, L * 0.42, Math.sin(a) * 0.21, { rz: Math.cos(a) * 0.52, rx: -Math.sin(a) * 0.52 }); }
      if (!on) for (let i = 0; i < 4 + n; i++) b.add(new THREE.IcosahedronGeometry(0.12, 0), LEAF[i % 4], (r() - 0.5) * 0.7, 0.1 + r() * s * 0.5, (r() - 0.5) * 0.7, { sy: 0.7 });
    }
    done(k, b);
    // Tongues of flame, the tallest in the middle, and a brighter one in front of each.
    if (on) for (let i = 0; i < 4 + on; i++) {
      const a = i * 2.4 + 0.5, q = i ? 0.15 + (i % 3) * 0.05 : 0, h = (i ? 0.45 + (i % 3) * 0.1 : 0.85) * (0.75 + on * 0.22), x = Math.cos(a) * q, z = Math.sin(a) * q;
      k.glow(new THREE.ConeGeometry(0.12 + on * 0.02, h, 6), '#ff9a4a', x, h / 2 + 0.06, z); k.glow(new THREE.ConeGeometry(0.07 + on * 0.012, h * 0.62, 5), '#ffd27a', x + 0.06, h * 0.31 + 0.07, z + 0.08);
    }
  },
};
