// What stands at home: the timber stack (systems/stack.js) and the wooden horse
// (systems/horse.js). One material with the colours in the corners, so that
// both together are a single thing to draw.
import * as THREE from 'three';
import { SPECIES_BY_ID } from '../data/species.js';
import { mergeGeometries } from '../../vendor/addons/BufferGeometryUtils.js';
import { Bits, PIECE } from './pieceModels.js';

const HALF = Math.PI / 2, tone = (c, l) => `#${new THREE.Color(c).offsetHSL(0, 0, l).getHexString()}`, OLD = '#8b7a63', POST = '#6b4a35';
const done = (k, b, s = 1) => { const g = mergeGeometries(b.list, false); g.computeVertexNormals(); g.scale(s, s, s); k.add(g, PIECE); };
// Logs to a row, from the ground up. A few, a heap, and in the end a proper pile.
const ROWS = [[2], [3, 2], [4, 3, 2], [5, 4, 5, 4], [5, 4, 5, 4, 5]], R = 0.095;
export const STACK_MODELS = {
  h_stack(k, m, { n = 1, sp = 'pine', sawn = 0 } = {}) {
    const b = new Bits(), { bark, wood } = SPECIES_BY_ID[sp], rows = ROWS[n - 1], wide = rows[0] * R * 2, left = sawn ? -0.2 : 0, L = 0.92;
    for (const z of [-0.28, 0.28]) b.box(wide + 0.12, 0.06, 0.07, POST, left, 0, z);
    rows.forEach((c, r) => { for (let i = 0; i < c; i++) {
      const x = left + (i - (c - 1) / 2) * R * 2, y = 0.06 + R + r * R * 1.74, j = ((i * 7 + r * 5) % 5 - 2) * 0.018;
      b.add(new THREE.CylinderGeometry(R, R, L, 7), tone(bark, ((i * 3 + r) % 3 - 1) * 0.025), x, y, j, { rx: HALF });
      b.add(new THREE.CircleGeometry(R * 0.86, 7), tone(wood, ((i + r) % 2) * -0.04), x, y, j + L / 2 + 0.004); b.add(new THREE.CircleGeometry(R * 0.4, 6), tone(wood, -0.14), x, y, j + L / 2 + 0.007);
    } });
    if (n > 3) for (const x of [-1, 1]) for (const z of [-0.3, 0.3]) b.box(0.055, n > 4 ? 1.02 : 0.84, 0.055, POST, left + x * (wide / 2 + 0.035), 0, z);
    // What is sawn lies beside, with a stick between the layers to let the air in.
    if (sawn) { const x = left + wide / 2 + 0.25; for (let i = 0; i <= n; i++) { b.box(0.3, 0.035, 0.98, tone(wood, i % 2 ? 0.02 : -0.02), x, 0.05 + i * 0.075, (i % 2) * 0.03); if (i) for (const z of [-0.3, 0.3]) b.box(0.32, 0.04, 0.04, POST, x, 0.01 + i * 0.075, z); } }
    done(k, b, 1.14);
  },
  // On a stump, so that one sees it from where one stands.
  h_horse(k, m, { sp = 'birch' } = {}) {
    const b = new Bits(), leg = SPECIES_BY_ID[sp].wood, y = 0.3, s = 1.05;
    b.cyl(0.3, 0.34, y, SPECIES_BY_ID.oak.bark, 0, 0, 0, { seg: 9 }); b.cyl(0.27, 0.27, 0.012, SPECIES_BY_ID.oak.wood, 0, y, 0, { seg: 9 });
    const box = (w, h, d, c, x, yy, z, r) => b.box(w * s, h * s, d * s, c, x * s, y + 0.01 + yy * s, z * s, r);
    box(0.42, 0.17, 0.16, OLD, 0, 0.24, 0); box(0.14, 0.28, 0.13, OLD, 0.2, 0.34, 0, { rz: -0.4 }); box(0.22, 0.12, 0.12, tone(OLD, 0.02), 0.32, 0.56, 0, { rz: -0.25 });
    for (const z of [-0.035, 0.035]) box(0.04, 0.07, 0.03, OLD, 0.24, 0.66, z);
    box(0.045, 0.25, 0.05, tone(OLD, -0.12), 0.12, 0.42, 0, { rz: -0.4 }); box(0.05, 0.2, 0.07, tone(OLD, -0.12), -0.23, 0.2, 0, { rz: 0.3 });
    for (const [x, z] of [[-0.16, -0.05], [0.16, -0.05], [-0.16, 0.05]]) box(0.065, 0.25, 0.055, tone(OLD, -0.03), x, 0, z);
    box(0.07, 0.25, 0.06, leg, 0.16, 0, 0.055);
    done(k, b);
  },
};
