// The buildings of the two trades (data/buildings.js, category 'trade'). Plain
// colours throughout, so that each is one mesh.
import * as THREE from 'three';
import { SPECIES_BY_ID } from '../data/species.js';

const tint = (hex, l, s = 0) => '#' + new THREE.Color(hex).offsetHSL(0, s, l).getHexString();
const wood = (sp) => tint(SPECIES_BY_ID[sp]?.wood ?? '#d9b98a', -0.06, -0.04), bark = (sp) => SPECIES_BY_ID[sp]?.bark ?? '#6b5137';
const STONE = '#8d8a80', DARK = '#5b4636', IRON = '#5d6266', ROPE = '#c9b183', CREAM = '#efe6d2';
const post = (k, x, z, h, c = DARK, y = 0, w = 0.12) => k.box(w, h, w, c, x, y, z);
// Boards laid with a gap between them, seen from the side.
function stack(k, x, z, y, { n = 4, w = 0.9, d = 0.42, c = wood('pine'), ry = 0 } = {}) {
  for (const o of [-0.3, 0.3]) k.box(ry ? d : 0.07, 0.07, ry ? 0.07 : d, DARK, x + (ry ? 0 : o * w), y, z + (ry ? o * w : 0));
  for (let i = 0; i < n; i++) k.box(ry ? d : w, 0.055, ry ? w : d, tint(c, i % 2 ? -0.035 : 0.025), x, y + 0.07 + i * 0.068, z);
}
function trunks(k, x, z, y, { rows = 3, c = 'pine', len = 0.9, ry = 0 } = {}) {
  for (let r = 0; r < rows; r++) for (let i = 0; i < rows + 1 - r; i++) {
    const o = (i - (rows - r) / 2) * 0.19; k.cyl(0.092, 0.092, len, tint(bark(c), (i + r) % 2 ? 0.02 : -0.02), x + (ry ? 0 : o), y + 0.09 + r * 0.165 - len / 2, z + (ry ? o : 0), ry ? { rz: Math.PI / 2 } : { rx: Math.PI / 2 });
    for (const e of [-1, 1]) k.cyl(0.075, 0.075, 0.012, wood(c), x + (ry ? e * len / 2 : o), y + 0.085 + r * 0.165, z + (ry ? o : e * len / 2), ry ? { rz: Math.PI / 2 } : { rx: Math.PI / 2 });
  }
}
function walls(k, w, d, h, c, y = 0.12, front = false) {
  const n = 5, t = h / n;
  for (let i = 0; i < n; i++) { const q = tint(c, i % 2 ? -0.03 : 0.02), yy = y + i * t; k.box(w, t * 0.98, 0.08, q, 0, yy, -d / 2); for (const x of [-w / 2, w / 2]) k.box(0.08, t * 0.98, d, q, x, yy, 0); if (front) k.box(w, t * 0.98, 0.08, q, 0, yy, d / 2); }
}
const pane = (k, w, h, x, y, z, ry = 0, trim = CREAM) => { k.glow(new THREE.BoxGeometry(w, h, 0.03), '#ffd08a', x, y + h / 2, z, { ry }); const s = Math.abs(Math.cos(ry)) > 0.5; for (const o of [-0.5, 0, 0.5]) k.box(s ? 0.03 : 0.05, h, s ? 0.05 : 0.03, trim, x + (s ? o * w : 0), y, z + (s ? 0 : o * w)); for (const o of [0, 0.5, 1]) k.box(s ? w + 0.05 : 0.055, 0.03, s ? 0.055 : w + 0.05, trim, x, y + o * h - 0.015, z); };

// Built out (data/great.js): what is added at the first step and the second.
const lampOn = (k, x, y, z) => { k.box(0.1, 0.03, 0.1, IRON, x, y + 0.13, z); k.glow(new THREE.BoxGeometry(0.08, 0.12, 0.08), '#ffc56a', x, y + 0.07, z); };
const pennant = (k, x, y, z, c = '#b5523b') => { k.cyl(0.018, 0.022, 0.7, DARK, x, y, z, { seg: 5 }); k.add(new THREE.ConeGeometry(0.09, 0.34, 3), k.plainMat(c), x + 0.18, y + 0.58, z, { rz: -Math.PI / 2, sz: 0.25 }); };
const bed = (k, x, z, n = 5) => { k.box(0.5, 0.13, 0.2, DARK, x, 0.1, z); for (let i = 0; i < n; i++) k.add(new THREE.IcosahedronGeometry(0.06, 0), k.plainMat(['#e9a7b8', '#f3e6b0', '#6f9455'][i % 3]), x - 0.2 + i * 0.1, 0.27 + (i % 2) * 0.03, z); };
const MORE = {
  storage_yard(k, m, up) { for (const [x, z] of [[-0.84, -0.8], [0.02, -0.8], [-0.84, 0], [0.02, 0]]) post(k, x, z, 1.05, DARK, 0.04, 0.08); k.box(1.08, 0.06, 1.02, '#8a6a4a', -0.41, 1.12, -0.4, { rz: 0.1 }); stack(k, 0.5, 0.52, 0.38, { n: 3, w: 0.7, d: 0.38, c: wood('cherry') }); if (up > 1) { post(k, 0.8, -0.8, 1.9, DARK, 0, 0.13); k.box(1.1, 0.09, 0.09, DARK, 0.4, 1.84, -0.62, { ry: 0.42 }); k.box(0.02, 0.36, 0.02, ROPE, -0.02, 1.5, -0.43); trunks(k, -0.02, -0.43, 1.34, { rows: 1, len: 0.7 }); pennant(k, 0.8, 1.9, -0.8, '#6f94a8'); } },
  drying_shed(k, m, up) { for (const y of [0.1, 0.42, 0.74]) stack(k, 1.02, 0, y, { n: 2, w: 1.3, d: 0.22, ry: 1, c: wood(y > 0.5 ? 'cherry' : 'birch') }); for (const z of [-0.7, 0.7]) post(k, 1.1, z, 1.0, DARK, 0, 0.07); if (up > 1) { k.box(0.52, 0.5, 0.52, wood(m), 0, 1.5, 0); for (let i = 0; i < 3; i++) k.box(0.56, 0.04, 0.56, DARK, 0, 1.6 + i * 0.13, 0); k.cone(0.5, 0.34, '#6f7f86', 0, 2.0, 0, { seg: 4, ry: Math.PI / 4 }); k.box(0.3, 0.03, 0.03, IRON, 0, 2.42, 0); k.cyl(0.012, 0.012, 0.2, IRON, 0, 2.3, 0); } },
  treatment_shed(k, m, up) { k.box(1.1, 0.28, 0.3, DARK, 0, 0.0, 1.05); k.box(1.0, 0.03, 0.2, '#c8892e', 0, 0.27, 1.05, { rough: 0.3 }); if (up > 1) { k.cyl(0.2, 0.24, 0.5, '#c0713f', 1.12, 0.06, 0.2, { seg: 12 }); k.cyl(0.05, 0.2, 0.16, '#d98a52', 1.12, 0.56, 0.2, { seg: 12 }); k.cyl(0.035, 0.035, 1.6, '#c0713f', 0.98, 0.1, -0.3); k.box(0.3, 0.05, 0.05, '#c0713f', 0.86, 1.65, -0.3); lampOn(k, 0.85, 1.1, 0.86); lampOn(k, -0.85, 1.1, 0.86); } },
  loading_station(k, m, up) { k.box(0.5, 0.36, 0.7, wood('oak'), -0.7, 0, 0.38); trunks(k, -0.7, 0.38, 0.36, { rows: 2, len: 0.6, c: 'oak' }); if (up > 1) { for (const x of [-0.9, 0.9]) { post(k, x, 0.9, 1.15, DARK, 0, 0.07); lampOn(k, x, 1.15, 0.9); } post(k, -0.85, -0.82, 1.5, DARK, 0.36, 0.08); k.box(0.34, 0.06, 0.08, DARK, -0.72, 1.82, -0.82); k.cyl(0.05, 0.11, 0.14, '#d9a93f', -0.62, 1.66, -0.82, { seg: 9 }); } },
  warehouse(k, m, up) { k.box(2.7, 0.07, 0.42, wood('oak'), 0, 1.0, -1.42); for (const x of [-1.2, 0, 1.2]) post(k, x, -1.4, 1.0, DARK, 0, 0.09); trunks(k, 1.45, 0.6, 0, { rows: 2, c: 'cedar', len: 1.0 }); for (const x of [-1.0, 0.5]) lampOn(k, x, 1.3, 1.42); if (up > 1) { k.box(0.72, 1.0, 0.72, CREAM, 0, 2.3, -0.3); k.box(0.8, 0.07, 0.8, DARK, 0, 3.28, -0.3); k.cone(0.66, 0.7, '#5f6f7a', 0, 3.34, -0.3, { seg: 4, ry: Math.PI / 4 }); for (const [x, z, ry] of [[0, 0.075, 0], [0.375, -0.3, Math.PI / 2]]) { k.cyl(0.22, 0.22, 0.03, '#ffffff', x, 2.83, z, { seg: 18, rx: ry ? 0 : Math.PI / 2, rz: ry }); k.box(ry ? 0.05 : 0.02, 0.17, ry ? 0.02 : 0.05, DARK, x + (ry ? 0.01 : 0), 2.86, z + (ry ? 0 : 0.01)); k.box(ry ? 0.05 : 0.12, 0.02, ry ? 0.12 : 0.05, DARK, x + (ry ? 0.01 : 0.05), 2.85, z - (ry ? 0.05 : -0.01)); } pennant(k, 0, 3.95, -0.3); } },
  market_stall(k, m, up) { k.box(1.5, 0.05, 0.24, wood(m), 0, 1.02, -0.36); for (const [x, c] of [[-0.5, 'cherry'], [-0.1, 'oak'], [0.4, 'birch']]) k.cyl(0.09, 0.06, 0.12, wood(c), x, 1.07, -0.36, { seg: 9 }); for (const x of [-0.72, 0.72]) lampOn(k, x, 1.02, 0.44); if (up > 1) { k.box(1.1, 0.3, 0.05, '#4f6b6a', 0, 1.72, 0.1); k.box(0.7, 0.05, 0.02, '#f0d68a', 0, 1.88, 0.135, { shadow: false }); k.box(0.46, 0.04, 0.02, '#f0d68a', 0, 1.79, 0.135, { shadow: false }); for (const x of [-0.42, 0.42]) k.cyl(0.02, 0.02, 0.3, DARK, x, 1.5, 0.1); bed(k, -0.55, 0.72); bed(k, 0.55, 0.72); } },
  finishing_studio(k, m, up) { for (const x of [-0.9, 0.55]) post(k, x, 1.12, 0.9, DARK, 0, 0.06); k.box(1.45, 0.015, 0.015, ROPE, -0.17, 0.86, 1.12); for (const [x, c] of [[-0.65, '#6f94a8'], [-0.35, '#efe6d2'], [-0.05, '#c7772c'], [0.25, '#6b4a35']]) k.box(0.2, 0.28, 0.02, c, x, 0.56, 1.12); if (up > 1) { k.box(0.9, 0.34, 0.6, '#4f6b6a', 0, 1.72, 0); k.glow(new THREE.BoxGeometry(0.82, 0.24, 0.64), '#ffe0a0', 0, 1.9, 0); k.gable(0.7, 1.0, 0.24, '#7f9a94', 2.06, { courses: 2, endColor: wood(m) }); } },
  design_workshop(k, m, up) { for (let i = 0; i < 6; i++) k.box(0.2, 0.2, 0.03, ['#e8b23f', '#5f9cc0', '#b5523b', '#efe6d2', '#6f9455', '#8a5f9c'][i], -0.96, 0.4 + (i % 2) * 0.28, -0.4 + (i >> 1) * 0.36, { ry: Math.PI / 2, rz: 0.1 }); if (up > 1) { bed(k, -0.62, 1.0); bed(k, 0.9 - 0.1, 1.0); k.box(0.42, 0.03, 0.3, wood('birch'), 0.02, 0.44, 1.05, { rx: 0.4 }); for (const x of [-0.14, 0.18]) k.box(0.03, 0.46, 0.03, DARK, x, 0, 1.08); pennant(k, -0.5, 1.85, 0.3, '#e8b23f'); } },
  showroom(k, m, up) { k.box(0.8, 0.06, 0.26, wood('oak'), -0.86, 0.3, 1.36); for (const x of [-1.15, -0.57]) k.box(0.06, 0.3, 0.22, DARK, x, 0.02, 1.36); bed(k, 0.7, 1.38); if (up > 1) { for (const [x, z] of [[-0.42, 1.42], [0.42, 1.42], [-1.36, 1.36], [1.36, 1.36]]) { post(k, x, z, 0.72, IRON, 0, 0.05); lampOn(k, x, 0.72, z); } k.box(0.6, 0.5, 0.6, '#3f4a44', 0, 2.05, -0.1); k.glow(new THREE.BoxGeometry(0.5, 0.24, 0.64), '#ffe0a0', 0, 2.38, -0.1); k.cone(0.52, 0.36, '#6a5a52', 0, 2.55, -0.1, { seg: 4, ry: Math.PI / 4 }); } },
};
export const TRADE_MODELS = {
  storage_yard(k, m, o = {}) {
    if (o.up) MORE.storage_yard(k, m, o.up);
    k.box(1.94, 0.04, 1.94, '#b6a07c', 0, 0, 0);
    for (const [x, z] of [[-0.92, -0.92], [0.92, -0.92], [-0.92, 0.92], [0.92, 0.92]]) post(k, x, z, 0.62);
    for (const y of [0.22, 0.44]) { k.box(1.84, 0.05, 0.05, wood('pine'), 0, y, -0.92); k.box(0.05, 0.05, 1.84, wood('pine'), -0.92, y, 0); }
    trunks(k, -0.42, -0.42, 0.04, { rows: 3, c: 'pine' }); trunks(k, 0.48, -0.44, 0.04, { rows: 2, c: 'birch' });
    stack(k, -0.4, 0.5, 0.04, { n: 6, c: wood('oak') }); stack(k, 0.5, 0.52, 0.04, { n: 4, w: 0.7, c: wood('cedar') });
    // A board with chalk marks: what is where.
    post(k, 0.92, 0.35, 0.95, DARK, 0, 0.07); k.box(0.04, 0.3, 0.44, '#3f4a44', 0.9, 0.62, 0.35); for (let i = 0; i < 3; i++) k.box(0.01, 0.02, 0.26 - i * 0.05, CREAM, 0.925, 0.68 + i * 0.07, 0.35, { shadow: false });
  },
  drying_shed(k, m, o = {}) {
    if (o.up) MORE.drying_shed(k, m, o.up);
    const c = wood(m); k.box(1.86, 0.1, 1.86, STONE, 0, 0, 0);
    for (const x of [-0.86, 0, 0.86]) for (const z of [-0.8, 0.8]) post(k, x, z, 1.15, DARK, 0.1, 0.1);
    // Slats with air between them.
    for (let i = 0; i < 7; i++) { k.box(1.7, 0.09, 0.03, tint(c, i % 2 ? -0.03 : 0.02), 0, 0.2 + i * 0.145, -0.82, { rx: 0.5 }); for (const x of [-0.88, 0.88]) k.box(0.03, 0.09, 1.55, tint(c, i % 2 ? 0.02 : -0.03), x, 0.2 + i * 0.145, 0, { rz: x < 0 ? 0.5 : -0.5 }); }
    for (const y of [0.12, 0.62]) { stack(k, -0.42, 0.1, y, { n: 4, w: 0.72, d: 0.9, c: wood('pine') }); stack(k, 0.42, 0.1, y, { n: 3, w: 0.72, d: 0.9, c: wood('oak') }); }
    k.gable(1.8, 1.85, 0.5, '#8a6a4a', 1.25, { courses: 4, endColor: c });
  },
  treatment_shed(k, m, o = {}) {
    if (o.up) MORE.treatment_shed(k, m, o.up);
    k.box(1.9, 0.08, 1.9, STONE, 0, 0, 0);
    for (const [x, z] of [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.75], [0.85, 0.75]]) post(k, x, z, 1.25, DARK, 0.08);
    walls(k, 1.7, 1.6, 0.6, wood('oak'), 0.08);
    // The trough, and what is in it; barrels of resin.
    k.box(1.2, 0.34, 0.46, DARK, -0.12, 0.08, 0.28); k.box(1.08, 0.03, 0.34, '#c8892e', -0.12, 0.41, 0.28, { rough: 0.3 }); for (let i = 0; i < 3; i++) k.box(0.8, 0.04, 0.08, wood('pine'), -0.16, 0.42 + i * 0.01, 0.18 + i * 0.1, { rz: 0.1 });
    for (const [x, z] of [[0.62, -0.5], [0.3, -0.58], [0.64, -0.12]]) { k.cyl(0.15, 0.15, 0.4, wood('oak'), x, 0.08, z, { seg: 9 }); for (const y of [0.16, 0.36]) k.cyl(0.158, 0.158, 0.03, IRON, x, y, z, { seg: 9 }); }
    k.gable(1.75, 1.8, 0.5, '#6f7f6a', 1.33, { courses: 4, endColor: wood('pine') }); k.box(0.22, 0.6, 0.22, STONE, -0.6, 1.5, -0.45); k.chimney = [-0.6, 2.15, -0.45];
  },
  loading_station(k, m, o = {}) {
    if (o.up) MORE.loading_station(k, m, o.up);
    k.box(1.9, 0.36, 0.95, wood('oak'), 0, 0, -0.45); for (let i = 0; i < 6; i++) k.box(0.28, 0.03, 0.97, tint(wood('oak'), i % 2 ? 0.03 : -0.02), -0.8 + i * 0.32, 0.36, -0.45);
    k.box(0.6, 0.05, 0.86, wood('pine'), -0.6, 0.15, 0.36, { rx: 0.42 });
    // The crane.
    post(k, 0.66, -0.62, 1.7, DARK, 0.36, 0.14); k.box(1.15, 0.1, 0.1, DARK, 0.2, 1.95, -0.62); k.box(0.62, 0.07, 0.07, DARK, 0.42, 1.62, -0.62, { rz: -0.8 }); k.box(0.02, 0.72, 0.02, ROPE, -0.3, 1.24, -0.62); stack(k, -0.3, -0.62, 0.92, { n: 3, w: 0.7, d: 0.3 });
    // A cart waiting underneath.
    k.box(0.92, 0.07, 0.52, wood('pine'), 0.42, 0.34, 0.5); for (const z of [0.25, 0.75]) k.box(0.92, 0.16, 0.04, wood('pine'), 0.42, 0.4, z); for (const z of [0.2, 0.8]) for (const x of [0.12, 0.72]) k.cyl(0.19, 0.19, 0.05, '#8a4f40', x, 0.165, z, { rx: Math.PI / 2, seg: 12 }); k.box(0.62, 0.04, 0.05, DARK, 1.1 - 0.35, 0.3, 0.5);
    stack(k, 0.42, 0.5, 0.41, { n: 2, w: 0.76, d: 0.36, c: wood('cedar') });
  },
  warehouse(k, m, o = {}) {
    if (o.up) MORE.warehouse(k, m, o.up);
    const c = wood(m); k.box(2.84, 0.16, 2.84, STONE, 0, 0, 0); walls(k, 2.6, 2.5, 1.55, c, 0.16, true);
    for (const x of [-1.3, 1.3]) for (const z of [-1.25, 1.25]) post(k, x, z, 1.6, DARK, 0.16, 0.16);
    k.box(1.1, 1.25, 0.07, '#8f3f2b', -0.25, 0.16, 1.31); for (const s of [-1, 1]) k.box(0.07, 1.3, 0.03, CREAM, -0.25, 0.14, 1.355, { rz: s * 0.7 }); k.box(1.24, 0.08, 0.1, CREAM, -0.25, 1.41, 1.32); k.box(1.9, 0.05, 0.05, IRON, -0.1, 1.5, 1.38);
    pane(k, 0.36, 0.36, 0.86, 0.85, 1.32); for (const z of [-0.6, 0.5]) { pane(k, 0.4, 0.34, 1.34, 0.95, z, Math.PI / 2); pane(k, 0.4, 0.34, -1.34, 0.95, z, Math.PI / 2); }
    k.gable(2.7, 2.7, 1.0, '#5f6f7a', 1.71, { courses: 6, endColor: c });
    // The sign that can be read from the river.
    k.box(0.9, 0.3, 0.05, CREAM, 0, 1.95, 1.42); k.box(0.5, 0.05, 0.02, DARK, 0, 2.1, 1.455, { shadow: false }); k.box(0.34, 0.05, 0.02, DARK, 0, 2.01, 1.455, { shadow: false });
    stack(k, 0.95, 1.2 - 2.5, 0.16, { n: 2 }); k.lightAt = [0, 1.1, 0.4];
  },
  market_stall(k, m, o = {}) {
    if (o.up) MORE.market_stall(k, m, o.up);
    const c = wood(m); for (const x of [-0.78, 0.78]) { post(k, x, -0.42, 1.55, DARK, 0, 0.08); post(k, x, 0.36, 1.32, DARK, 0, 0.08); }
    k.box(1.7, 0.07, 0.62, c, 0, 0.62, 0.18); for (let i = 0; i < 8; i++) k.box(0.2, 0.42, 0.03, i % 2 ? CREAM : '#b5523b', -0.7 + i * 0.2, 0.2, 0.48);
    for (let i = 0; i < 8; i++) k.box(0.215, 0.03, 1.12, i % 2 ? CREAM : '#b5523b', -0.752 + i * 0.215, 1.47, -0.02, { rx: 0.26 });
    k.cyl(0.13, 0.08, 0.09, wood('cherry'), -0.5, 0.69, 0.2, { seg: 10 }); k.box(0.26, 0.15, 0.18, wood('birch'), 0, 0.69, 0.16); k.box(0.05, 0.22, 0.05, wood('oak'), 0.42, 0.69, 0.16); k.box(0.2, 0.09, 0.07, wood('oak'), 0.5, 0.82, 0.16);
    k.box(0.5, 0.3, 0.36, wood('pine'), 0.4, 0, -0.25); k.box(0.36, 0.24, 0.3, wood('birch'), -0.3, 0, -0.25);
  },
  finishing_studio(k, m, o = {}) {
    if (o.up) MORE.finishing_studio(k, m, o.up);
    const c = wood(m); k.box(1.9, 0.12, 1.9, STONE, 0, 0, 0); walls(k, 1.7, 1.5, 1.15, c, 0.12, true);
    for (const x of [-0.85, 0.85]) for (const z of [-0.75, 0.75]) post(k, x, z, 1.18, '#4f6b6a', 0.12, 0.13);
    pane(k, 0.95, 0.72, -0.2, 0.36, 0.8, 0, '#dfe8e4'); pane(k, 0.9, 0.6, 0.89, 0.42, 0, Math.PI / 2, '#dfe8e4'); k.box(0.36, 0.86, 0.05, '#4f6b6a', 0.58, 0.12, 0.8);
    k.gable(1.8, 1.8, 0.62, '#7f9a94', 1.27, { courses: 5, endColor: c });
    // Boards with samples on, drying in the sun.
    for (const [x, q] of [[-0.75, '#6f94a8'], [-0.5, '#d8c39a'], [-0.25, '#6b4a35']]) k.box(0.18, 0.34, 0.03, q, x, 0.12, 0.98, { rx: -0.25 });
  },
  design_workshop(k, m, o = {}) {
    if (o.up) MORE.design_workshop(k, m, o.up);
    const c = wood(m); k.box(1.9, 0.12, 1.9, STONE, 0, 0, 0); walls(k, 1.7, 1.5, 1.05, c, 0.12, true);
    for (const x of [-0.85, 0.85]) for (const z of [-0.75, 0.75]) post(k, x, z, 1.1, '#8a4f40', 0.12, 0.13);
    pane(k, 0.6, 0.55, -0.42, 0.42, 0.8); pane(k, 0.9, 0.5, 0.89, 0.42, 0, Math.PI / 2); k.box(0.4, 0.86, 0.05, '#8a4f40', 0.36, 0.12, 0.8);
    k.gable(1.8, 1.8, 0.75, '#a86a4c', 1.17, { courses: 5, endColor: c }); k.box(0.2, 0.8, 0.2, STONE, 0.5, 1.4, -0.4); k.chimney = [0.5, 2.25, -0.4];
    // A pair of compasses over the door.
    for (const s of [-1, 1]) k.box(0.035, 0.42, 0.03, IRON, 0.36 + s * 0.07, 1.3, 0.93, { rz: s * 0.35 }); k.cyl(0.04, 0.04, 0.04, '#d9a93f', 0.36, 1.68, 0.93, { rx: Math.PI / 2 });
  },
  showroom(k, m, o = {}) {
    if (o.up) MORE.showroom(k, m, o.up);
    const c = wood(m); k.box(2.84, 0.16, 2.84, STONE, 0, 0, 0); walls(k, 2.5, 2.1, 1.45, c, 0.16);
    for (const x of [-1.25, -0.42, 0.42, 1.25]) post(k, x, 1.05, 1.5, '#3f4a44', 0.16, 0.12);
    for (const x of [-0.835, 0.835]) pane(k, 0.7, 1.05, x, 0.36, 1.05, 0, '#3f4a44'); k.box(0.7, 0.2, 0.08, c, -0.835, 0.16, 1.05); k.box(0.7, 0.2, 0.08, c, 0.835, 0.16, 1.05); k.box(2.6, 0.12, 0.1, c, 0, 1.45, 1.05); k.box(0.6, 1.2, 0.05, '#8a4f40', 0, 0.16, 1.02);
    pane(k, 0.9, 0.7, 1.29, 0.55, 0, Math.PI / 2, '#3f4a44'); pane(k, 0.9, 0.7, -1.29, 0.55, 0, Math.PI / 2, '#3f4a44');
    k.gable(2.6, 2.4, 0.72, '#6a5a52', 1.61, { courses: 6, endColor: c });
    for (const x of [-1.12, 1.12]) { k.cyl(0.13, 0.1, 0.2, '#b5694a', x, 0.16, 1.28, { seg: 8 }); k.add(new THREE.IcosahedronGeometry(0.2, 0), k.plainMat('#6f9455'), x, 0.52, 1.28); }
    k.box(0.5, 0.04, 0.34, wood('oak'), 0, 1.72, 1.32); k.cyl(0.12, 0.07, 0.1, wood('cherry'), 0, 1.76, 1.32, { seg: 10 }); k.lightAt = [0, 0.95, 0.3];
  },
};
