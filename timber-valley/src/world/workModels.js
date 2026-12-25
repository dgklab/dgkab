// The large things everybody builds together (data/works.js), at every stage:
// n parts done of five, a = the first choice, b = the second. The sails of the
// mill are a model of their own, since they turn.
import * as THREE from 'three';
import { SPECIES_BY_ID } from '../data/species.js';
import { LEAF, tag, treeMaterial } from './materials.js';

const tint = (hex, l, s = 0) => '#' + new THREE.Color(hex).offsetHSL(0, s, l).getHexString();
const wood = (sp) => tint(SPECIES_BY_ID[sp]?.wood ?? '#d9b98a', -0.06, -0.04), bark = (sp) => SPECIES_BY_ID[sp]?.bark ?? '#6b5137';
const STONE = '#8d8a80', DARK = '#4a3b30', ROPE = '#c9b183', STRAW = '#d7ab55', RED = '#cf5f43', BLUE = '#5f8fae', YELLOW = '#e4b84f', CREAM = '#efe6d2', GREEN = '#6f9a58';
const flat = Math.PI / 2, TAU = Math.PI * 2;
const ball = (k, r, c, x, y, z, o, n = 1) => k.add(new THREE.IcosahedronGeometry(r, n), k.plainMat(c), x, y, z, o);
const bar = (k, r, c, [x, y, z], [u, v, w], seg = 6) => { const a = new THREE.Vector3(x, y, z), b = new THREE.Vector3(u, v, w), d = b.clone().sub(a), m = k.add(new THREE.CylinderGeometry(r, r, d.length(), seg), k.plainMat(c), (x + u) / 2, (y + v) / 2, (z + w) / 2); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };
// Pictures: a sun, a fish, a heart; flat, towards +z.
const SIGN = [
  (k, x, y, z, s) => { ball(k, 0.2 * s, YELLOW, x, y, z, { sz: 0.3 }); for (let i = 0; i < 8; i++) k.box(0.05 * s, 0.13 * s, 0.03, YELLOW, x + Math.sin(i * TAU / 8) * 0.31 * s, y + Math.cos(i * TAU / 8) * 0.31 * s - 0.065 * s, z, { rz: -i * TAU / 8 }); },
  (k, x, y, z, s) => { ball(k, 0.2 * s, BLUE, x, y, z, { sx: 1.35, sy: 0.75, sz: 0.3 }); k.cone(0.15 * s, 0.2 * s, BLUE, x - 0.32 * s, y - 0.1 * s, z, { rz: -flat, sz: 0.3, seg: 4 }); ball(k, 0.03 * s, CREAM, x + 0.15 * s, y + 0.03 * s, z + 0.06 * s, undefined, 0); },
  (k, x, y, z, s) => { for (const q of [-1, 1]) ball(k, 0.15 * s, RED, x + q * 0.11 * s, y + 0.07 * s, z, { sz: 0.35 }); k.cone(0.235 * s, 0.32 * s, RED, x, y - 0.3 * s, z, { rx: Math.PI, sz: 0.25, seg: 8 }); },
];
const pile = (k, x, z, sp = 'pine') => { for (let r = 0; r < 2; r++) for (let i = 0; i < 3 - r; i++) k.cyl(0.07, 0.07, 0.8, bark(sp), x + i * 0.15 - 0.15 + r * 0.075, 0.07 + r * 0.13 - 0.4, z, { rx: flat, seg: 6 }); };

const BUILD = {
  balloon(k, n, a, b) {
    const C = [[RED, CREAM], [BLUE, YELLOW], [RED, YELLOW, BLUE, GREEN, CREAM, '#b98bc0']][a], R = 1.25, Y = n >= 5 ? 3.35 : 0;
    if (n < 1) { for (const [x, z] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) k.cyl(0.03, 0.04, 0.5, wood('birch'), x, 0, z); for (let i = 0; i < 5; i++) k.box(0.7, 0.03, 0.04, STRAW, 0.9, 0.02 + i * 0.03, -0.2 + i * 0.1, { ry: i * 0.2 }); return; }
    // The basket, woven.
    for (let i = 0; i < 5; i++) k.cyl(0.38 + (i % 2) * 0.015, 0.36, 0.1, i % 2 ? STRAW : tint(STRAW, -0.08), 0, 0.06 + i * 0.1, 0, { seg: 8 }); k.add(new THREE.TorusGeometry(0.39, 0.04, 5, 12), k.plainMat(wood('cherry')), 0, 0.57, 0, { rx: flat }); k.cyl(0.33, 0.33, 0.02, DARK, 0, 0.5, 0, { seg: 8 });
    if (n >= 3) for (let i = 0; i < 4; i++) k.box(0.16, 0.2, 0.1, CREAM, Math.cos(i * flat + 0.78) * 0.43, 0.12, Math.sin(i * flat + 0.78) * 0.43, { ry: -i * flat });
    if (n < 5) {
      if (n >= 2) { // the cloth lies on the grass, in folds
        for (let i = 0; i < 9; i++) ball(k, 0.34, C[i % C.length], -0.95 + (i % 3) * 0.62, 0.05, 0.62 + Math.floor(i / 3) * 0.34, { sy: 0.32, sx: 1.25, ry: i });
        if (n >= 4) SIGN[b](k, -0.35, 0.27, 1.05, 0.9);
      }
      if (n >= 3) for (let i = 0; i < 4; i++) bar(k, 0.018, ROPE, [Math.cos(i * 0.5 + 0.8) * 0.38, 0.57, Math.sin(i * 0.5 + 0.8) * 0.38], [-0.7 + i * 0.45, 0.12, 0.7], 4);
      return;
    }
    const m = C.length === 2 ? 10 : 12;
    for (let i = 0; i < m; i++) k.add(new THREE.SphereGeometry(R, 2, 9, i / m * TAU, TAU / m, 0, Math.PI * 0.8), k.plainMat(C[i % C.length]), 0, Y, 0, { sy: 1.12 });
    const low = Y + Math.cos(Math.PI * 0.8) * R * 1.12, r0 = Math.sin(Math.PI * 0.8) * R; k.add(new THREE.TorusGeometry(r0, 0.045, 5, 14), k.plainMat(DARK), 0, low, 0, { rx: flat });
    for (let i = 0; i < 8; i++) { const c = Math.cos(i * TAU / 8), s = Math.sin(i * TAU / 8); bar(k, 0.014, ROPE, [c * 0.38, 0.57, s * 0.38], [c * r0, low, s * r0], 4); }
    k.glow(new THREE.ConeGeometry(0.1, 0.3, 6), '#ffb347', 0, 1.35, 0); k.cyl(0.07, 0.09, 0.12, DARK, 0, 1.08, 0); for (const s of [-1, 1]) bar(k, 0.012, DARK, [s * 0.3, 0.6, 0], [0, 1.1, 0], 4);
    SIGN[b](k, 0, Y - 0.05, R + 0.03, 1.7); SIGN[b](k, 0, Y - 0.05, -R - 0.03, 1.7);
  },
  treehouse(k, n, a, b) {
    // The trunk, with its props, and what is left of the crown behind.
    k.cyl(0.26, 0.42, 1.5, bark('oak'), 0, 0, 0, { seg: 9 }); for (let i = 0; i < 5; i++) k.cone(0.14, 0.4, bark('oak'), Math.cos(i * 1.26) * 0.36, 0, Math.sin(i * 1.26) * 0.36, { rz: Math.cos(i * 1.26) * 0.7, rx: -Math.sin(i * 1.26) * 0.7 });
    k.cyl(0.13, 0.2, 1.3, bark('oak'), -0.35, 1.3, -0.35, { rz: 0.32, rx: -0.3, seg: 7 }); const leaves = [[-0.75, 2.75, -0.75, 0.62], [-1.05, 2.2, -0.35, 0.45], [-0.3, 2.95, -1.0, 0.5], [-0.25, 3.3, -0.55, 0.42]]; for (const [x, y, z, r] of leaves) k.add(tag(new THREE.IcosahedronGeometry(r, 1), tint(GREEN, (r - 0.5) * 0.12), LEAF.DECIDUOUS, tint('#c8743a', (r - 0.5) * 0.12)), treeMaterial, x, y, z); // real leaves: they turn, and carry snow
    if (n < 1) { pile(k, 0.85, 0.7); k.box(0.5, 0.03, 0.16, wood('pine'), 0.7, 0.02, -0.4, { ry: 0.5 }); return; }
    for (const s of [-1, 1]) k.box(0.05, 1.62, 0.05, wood('birch'), s * 0.17, 0, 0.72, { rx: -0.14 }); for (let i = 0; i < 6; i++) k.box(0.36, 0.045, 0.05, wood('oak'), 0, 0.18 + i * 0.24, 0.81 - i * 0.034);
    if (n < 2) { pile(k, 0.95, 0.4); return; }
    for (let i = 0; i < 7; i++) k.box(0.23, 0.07, 1.5, tint(wood('pine'), i % 2 ? -0.03 : 0.02), -0.72 + i * 0.24, 1.46, 0); for (const [x, z] of [[-0.68, 0.62], [0.68, 0.62], [0.68, -0.62], [-0.68, -0.62]]) bar(k, 0.045, wood('oak'), [x * 0.25, 0.7, z * 0.25], [x, 1.46, z]);
    for (const [x0, z0, x1, z1] of [[0.32, 0.72, 0.8, 0.72], [-0.8, 0.72, -0.28, 0.72], [0.8, 0.72, 0.8, -0.72], [-0.8, 0.72, -0.8, 0.1]]) { bar(k, 0.025, wood('birch'), [x0, 1.84, z0], [x1, 1.84, z1], 5); for (const [x, z] of [[x0, z0], [x1, z1]]) k.cyl(0.028, 0.028, 0.34, wood('birch'), x, 1.52, z); }
    if (n < 3) { k.box(0.4, 0.03, 0.18, wood('pine'), 0.3, 1.55, 0.1, { ry: 0.4 }); return; }
    const w = [RED, BLUE, YELLOW][a], y = 1.53; for (let i = 0; i < 5; i++) { const c = tint(w, i % 2 ? -0.03 : 0.02), q = y + i * 0.17; k.box(1.02, 0.168, 0.06, c, 0.05, q, 0.32); k.box(1.02, 0.168, 0.06, c, 0.05, q, -0.6); for (const x of [-0.46, 0.56]) k.box(0.06, 0.168, 0.92, c, x, q, -0.14); }
    k.box(0.28, 0.6, 0.04, DARK, -0.16, y, 0.35); k.glow(new THREE.BoxGeometry(0.26, 0.26, 0.04), '#ffb766', 0.3, y + 0.48, 0.355); k.box(0.32, 0.04, 0.06, CREAM, 0.3, y + 0.32, 0.36); k.glow(new THREE.BoxGeometry(0.04, 0.26, 0.3), '#ffb766', 0.59, y + 0.48, -0.14);
    if (n >= 4) { const x = -0.42, z = 0.5; k.box(0.04, 0.04, 0.24, DARK, x, y + 0.7, 0.44); if (b === 0) { k.cyl(0.04, 0.09, 0.13, YELLOW, x, y + 0.52, z); ball(k, 0.025, DARK, x, y + 0.51, z, undefined, 0); } if (b === 1) { k.glow(new THREE.BoxGeometry(0.1, 0.14, 0.1), '#ffcf86', x, y + 0.6, z); k.cone(0.09, 0.08, DARK, x, y + 0.67, z, { seg: 4 }); } if (b === 2) { k.cyl(0.018, 0.018, 0.9, wood('birch'), 0.72, y + 0.2, 0.6); k.box(0.34, 0.2, 0.02, RED, 0.9, y + 0.86, 0.6); k.box(0.34, 0.06, 0.024, CREAM, 0.9, y + 0.93, 0.6); } }
    if (n < 5) return;
    k.group.updateMatrixWorld(); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.box(0.24, 0.05, 1.24, tint('#7a5a45', i % 2 ? 0.03 : -0.02), 0.05 + s * (0.1 + i * 0.165), y + 1.27 - i * 0.135, -0.14, { rz: -s * 0.68 }); k.box(0.1, 0.07, 1.28, DARK, 0.05, y + 1.32, -0.14); for (const z of [0.3, -0.58]) k.add(new THREE.ConeGeometry(0.6, 0.46, 4, 1), k.plainMat(w), 0.05, y + 1.05, z, { ry: Math.PI / 4, sz: 0.06 });
  },
  lighthouse(k, n, a, b) {
    for (let i = 0; i < (n < 1 ? 6 : 12); i++) k.rock(0.22 + (i % 3) * 0.04, Math.cos(i * TAU / 12) * 0.78, 0, Math.sin(i * TAU / 12) * 0.78); if (n < 1) return;
    k.cyl(0.72, 0.86, 0.34, STONE, 0, 0, 0, { seg: 11 }); for (let i = 0; i < 4; i++) k.box(0.42 - i * 0.03, 0.09, 0.2, tint(STONE, 0.05), 0, i * 0.09, 1.06 - i * 0.1);
    if (n < 2) { pile(k, 0.1, 0, 'oak'); return; }
    const c = [RED, BLUE, GREEN][a], y0 = 0.34, H = 0.42, R = (i) => 0.62 - i * 0.045; for (let i = 0; i < 6; i++) k.cyl(R(i + 1), R(i), H, n >= 3 && i % 2 ? c : tint(CREAM, i % 2 ? -0.03 : 0), 0, y0 + i * H, 0, { seg: 12 });
    k.box(0.3, 0.52, 0.08, DARK, 0, y0, 0.6); k.box(0.38, 0.06, 0.12, wood('oak'), 0, y0 + 0.52, 0.6); for (const [q, r] of [[2, 0.2], [4, -0.35]]) k.glow(new THREE.BoxGeometry(0.15, 0.2, 0.06), '#ffb766', Math.sin(r) * R(q), y0 + q * H + 0.18, Math.cos(r) * R(q) - 0.005, { ry: r });
    if (n < 3) return; const t = y0 + 6 * H; k.cyl(0.56, 0.46, 0.09, DARK, 0, t, 0, { seg: 12 }); for (let i = 0; i < 10; i++) k.cyl(0.014, 0.014, 0.2, CREAM, Math.cos(i * TAU / 10) * 0.51, t + 0.09, Math.sin(i * TAU / 10) * 0.51, { seg: 4 }); k.add(new THREE.TorusGeometry(0.51, 0.016, 4, 14), k.plainMat(CREAM), 0, t + 0.29, 0, { rx: flat });
    if (n < 4) return; for (let i = 0; i < 6; i++) k.cyl(0.022, 0.022, 0.42, DARK, Math.cos(i * TAU / 6) * 0.27, t + 0.09, Math.sin(i * TAU / 6) * 0.27, { seg: 4 }); k.cone(0.4, 0.34, n >= 3 ? c : CREAM, 0, t + 0.5, 0, { seg: 12 }); const v = t + 0.84; k.cyl(0.015, 0.015, 0.24, DARK, 0, v - 0.02, 0);
    if (b === 0) SIGN[1](k, 0, v + 0.32, 0, 0.75); if (b === 1) for (let i = 0; i < 5; i++) k.cone(0.06, 0.2, YELLOW, Math.sin(i * TAU / 5) * 0.1, v + 0.24 + Math.cos(i * TAU / 5) * 0.1, 0, { rz: -i * TAU / 5, sz: 0.4, seg: 4 }); if (b === 2) { ball(k, 0.13, CREAM, 0, v + 0.28, 0, { sx: 1.5, sz: 0.7 }); ball(k, 0.085, GREEN, 0.18, v + 0.42, 0); k.cone(0.035, 0.11, YELLOW, 0.3, v + 0.36, 0, { rz: -flat }); k.cone(0.06, 0.13, CREAM, -0.2, v + 0.3, 0, { rz: 0.9 }); }
    if (n >= 5) k.glow(new THREE.CylinderGeometry(0.17, 0.17, 0.32, 8), '#ffe08a', 0, t + 0.28, 0); else k.cyl(0.1, 0.12, 0.16, DARK, 0, t + 0.09, 0);
  },
  ship(k, n, a, b) {
    const L = 1.45, W = 0.52, up = n >= 5 ? -0.12 : 0.3, w = (u) => W * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.6)), 0.62), rise = (u) => 0.5 + 0.34 * u * u + (u > 0 ? 0.1 * u : 0), bot = (u) => 0.02 + 0.34 * Math.pow(Math.abs(u), 3);
    if (n < 5) for (const z of [-0.85, 0, 0.85]) { k.box(0.8, 0.16, 0.16, bark('pine'), 0, 0, z); for (const s of [-1, 1]) k.box(0.09, 0.42, 0.09, wood('birch'), s * 0.46, 0, z, { rz: s * 0.35 }); }
    if (n < 1) { pile(k, -0.95, 0.3, 'oak'); return; }
    const N = 9, U = Array.from({ length: N + 1 }, (_, i) => i / N * 2 - 1); // the keel, bent, with stem and stern
    for (let i = 0; i < N; i++) bar(k, 0.045, wood('oak'), [0, up + bot(U[i]), U[i] * L], [0, up + bot(U[i + 1]), U[i + 1] * L]); for (const s of [-1, 1]) bar(k, 0.05, wood('oak'), [0, up + bot(s), s * L], [0, up + rise(s) + 0.22, s * (L + 0.12)]);
    if (n < 2) return;
    if (n < 3) { for (const u of U.slice(1, -1)) for (const s of [-1, 1]) { bar(k, 0.026, wood('birch'), [0, up + bot(u), u * L], [s * w(u) * 0.85, up + bot(u) + (rise(u) - bot(u)) * 0.45, u * L], 5); bar(k, 0.026, wood('birch'), [s * w(u) * 0.85, up + bot(u) + (rise(u) - bot(u)) * 0.45, u * L], [s * w(u), up + rise(u), u * L], 5); } return; }
    // The skin, in strakes; the top one is cream.
    const c = [RED, BLUE, GREEN][a], T = [0, 0.3, 0.55, 0.78, 1], out = (t) => (t < 0.01 ? 0.04 : 0.62 + 0.38 * Math.pow(t, 0.6)), at = (s, u, t, g) => [s * (w(u) * out(t) + 0.02 - g), up + bot(u) + (rise(u) - bot(u)) * t, u * L * (1 + 0.05 * t)];
    for (const s of [-1, 1]) for (let j = 0; j < 4; j++) for (const g of [0, 0.04]) { const pos = []; for (let i = 0; i < N; i++) { const A = at(s, U[i], T[j], g), B = at(s, U[i + 1], T[j], g), C = at(s, U[i + 1], T[j + 1], g), D = at(s, U[i], T[j + 1], g); const o = (s > 0) === (g === 0); pos.push(...(o ? [...A, ...D, ...C, ...A, ...C, ...B] : [...A, ...C, ...D, ...A, ...B, ...C])); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); G.computeVertexNormals(); k.add(G, k.plainMat(g ? wood('oak') : j === 3 ? CREAM : tint(c, j % 2 ? 0 : -0.04))); }
    for (let i = 0; i < 5; i++) { const u = -0.6 + i * 0.3; k.box(w(u) * 1.7, 0.03, 0.4, tint(wood('pine'), i % 2 ? -0.03 : 0), 0, up + 0.3, u * L); } for (const u of [-0.55, 0.45]) k.box(w(u) * 1.9, 0.04, 0.2, wood('cherry'), 0, up + 0.46, u * L);
    if (n < 4) return; k.cyl(0.04, 0.055, 2.3, wood('spruce'), 0, up + 0.1, 0.2, { seg: 7 }); k.cyl(0.028, 0.028, 1.5, wood('spruce'), 0, up + 1.45, 0.24, { rz: flat }); k.box(0.02, 0.1, 0.28, RED, 0, up + 2.3, 0.36);
    if (n < 5) { for (let i = 0; i < 6; i++) ball(k, 0.1, CREAM, -0.6 + i * 0.24, up + 2.12, 0.3, { sy: 0.8 }); SIGN[b](k, 0.85, 0.35, -0.2, 0.7); k.box(0.6, 0.6, 0.03, CREAM, 0.85, 0.04, -0.24); return; }
    for (let i = 0; i < 5; i++) { const v = i / 4, bulge = Math.sin(v * Math.PI) * 0.2; k.box(1.36 + v * 0.1, 0.262, 0.035, tint(CREAM, i % 2 ? -0.02 : 0.01), 0, up + 0.9 + (1 - v) * 1.04, 0.28 + bulge, { rx: (v - 0.5) * 0.9 }); } SIGN[b](k, 0, up + 1.52, 0.52, 1.35);
    for (const s of [-1, 1]) bar(k, 0.01, ROPE, [0, up + 2.35, 0.2], [0, up + rise(s) + 0.2, s * L], 4); for (const s of [-1, 1]) for (const u of [-0.45, 0, 0.45]) { k.cyl(0.13, 0.13, 0.035, [YELLOW, CREAM, RED][Math.round(u * 2 + 1)], s * (w(u) + 0.045), up + rise(u) - 0.2, u * L, { rz: flat, seg: 10 }); }
  },
  mill(k, n, a, b) {
    for (let i = 0; i < 12; i++) k.rock(0.17, Math.cos(i * TAU / 12) * 0.74, 0, Math.sin(i * TAU / 12) * 0.74); if (n < 1) { pile(k, 0, 0); return; }
    k.cyl(0.7, 0.76, 0.26, STONE, 0, 0, 0, { seg: 10 }); if (n < 2) { pile(k, 0, 0); return; }
    const H = 0.34, R = (i) => 0.64 - i * 0.052; for (let i = 0; i < 6; i++) k.cyl(R(i + 1), R(i), H, tint(wood('birch'), i % 2 ? -0.045 : 0.01), 0, 0.26 + i * H, 0, { seg: 8, ry: Math.PI / 8 });
    k.box(0.32, 0.58, 0.08, DARK, 0, 0.26, 0.59, { rx: -0.14 }); k.box(0.42, 0.06, 0.12, wood('oak'), 0, 0.84, 0.54); k.glow(new THREE.BoxGeometry(0.2, 0.22, 0.05), '#ffb766', 0, 1.42, 0.445, { rx: -0.14 }); k.box(0.7, 0.08, 0.3, STONE, 0, 0, 0.92);
    if (n < 3) return; const c = [RED, BLUE, YELLOW][a], t = 0.26 + 6 * H; k.cyl(0.4, 0.4, 0.07, DARK, 0, t, 0, { seg: 10 }); k.add(new THREE.SphereGeometry(0.42, 10, 6, 0, TAU, 0, flat), k.plainMat(c), 0, t + 0.06, 0, { sy: 1.15 }); ball(k, 0.06, CREAM, 0, t + 0.58, 0); k.cyl(0.05, 0.05, 0.5, wood('oak'), 0, t + 0.2 - 0.25, 0.42, { rx: flat });
    if (n >= 4) { if (b === 0) { k.box(1.3, 0.05, 0.06, wood('oak'), 0.1, 0.3, 0.86); for (let i = 0; i < 4; i++) { const x = -0.42 + i * 0.35, y = 0.42 + (i % 2) * 0.12; k.cyl(0.015, 0.015, y - 0.3, DARK, x, 0.32, 0.86); ball(k, 0.09, [CREAM, YELLOW, RED, BLUE][i], x, y + 0.04, 0.86, { sx: 1.45, sz: 0.8 }); ball(k, 0.06, GREEN, x + 0.12, y + 0.15, 0.86); k.cone(0.025, 0.08, YELLOW, x + 0.2, y + 0.11, 0.86, { rz: -flat }); } } if (b === 1) { k.box(0.5, 0.34, 0.3, wood('cherry'), 0.62, 0.26, 0.5, { ry: 0.6 }); k.add(new THREE.ConeGeometry(0.2, 0.34, 9, 1, true), k.plainMat(YELLOW), 0.78, 0.8, 0.72, { rx: -1.1, ry: 0.4 }); for (let i = 0; i < 5; i++) k.box(0.035, 0.03, 0.12, CREAM, 0.52 + i * 0.05, 0.6, 0.6 - i * 0.03); } if (b === 2) for (let i = 0; i < 22; i++) { const q = i * 0.7, r = 0.86 + (i % 3) * 0.1; if (Math.sin(q) > 0.86) continue; k.cyl(0.012, 0.014, 0.2 + (i % 3) * 0.05, GREEN, Math.cos(q) * r, 0, Math.sin(q) * r, { seg: 4 }); ball(k, 0.065, ['#e9a7b8', YELLOW, CREAM, '#b9a3dc'][i % 4], Math.cos(q) * r, 0.22 + (i % 3) * 0.05, Math.sin(q) * r, { sy: 0.7 }, 0); } }
    if (n < 5) for (let i = 0; i < 2; i++) { k.box(0.06, 1.5, 0.05, wood('spruce'), 0.86 + i * 0.12, 0, 0.1, { rz: 0.12 }); k.box(0.26, 0.9, 0.02, '#fff0cc', 0.98 + i * 0.1, 0.45, 0.12 + i * 0.04, { rz: 0.12 }); }
  },
};
export const WORK_MODELS = {
  t_work(k, m, { of = 'balloon', n = 0, a = 0, b = 0 } = {}) { BUILD[of](k, n, a, b); },
  // Turned about its own middle, towards +z.
  t_sails(k) { ball(k, 0.09, DARK, 0, 0, 0.05); for (let q = 0; q < 4; q++) { const c = Math.cos(q * flat + 0.3), s = Math.sin(q * flat + 0.3), at = (x, y) => [x * c - y * s, x * s + y * c, 0]; bar(k, 0.03, wood('spruce'), [0, 0, 0], at(0, 1.42), 5); for (let i = 0; i < 6; i++) bar(k, 0.012, wood('spruce'), at(-0.03, 0.45 + i * 0.18), at(0.34, 0.45 + i * 0.18), 4); const p = [[0.03, 0.42], [0.33, 0.42], [0.33, 1.38], [0.03, 1.38]].map(([x, y]) => at(x, y)), G = new THREE.BufferGeometry(), f = (z, o) => o.flatMap((i) => [p[i][0], p[i][1], z]); G.setAttribute('position', new THREE.Float32BufferAttribute([...f(0.02, [0, 1, 2, 0, 2, 3]), ...f(0.012, [0, 2, 1, 0, 3, 2])], 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(24).fill(0), 2)); G.computeVertexNormals(); k.add(G, k.plainMat(q % 2 ? '#fff6dc' : '#fff0cc')); } },
};
