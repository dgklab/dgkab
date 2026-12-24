// The homes of those who move in, and the things that gather round them
// (data/settlers.js). Each takes a Kit (buildingModels.js): plain colours, so
// that everything around a home can be drawn as one mesh.
import * as THREE from 'three';
import { LATHE_TOUCHES } from './latheModels.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { DAY_MODELS } from './dayModels.js';
import { ARC_MODELS } from './arcModels.js';
import { USE_MODELS } from './useModels.js';
import { YARD_MODELS } from './yardModels.js';
import { WORK_MODELS } from './workModels.js';

const tint = (hex, l, s = 0) => '#' + new THREE.Color(hex).offsetHSL(0, s, l).getHexString();
const wood = (sp) => (sp?.[0] === '~' ? tint(sp.slice(1), 0.07) : null) ?? tint(SPECIES_BY_ID[sp]?.wood ?? '#d9b98a', -0.06, -0.04), bark = (sp) => SPECIES_BY_ID[sp]?.bark ?? '#6b5137';
const STONE = '#8d8a80', DARK = '#5b4636', ROPE = '#c9b183', STRAW = '#d7ab55';
export const HULLS = ['#5f8fae', '#c65b45', '#e0b24a'], HIVES = [['#7fa6bd', '#e4b84f', '#ece4d2'], ['#c9705a', '#8fae74', '#ece4d2']];
const BLOOMS = ['#e9a7b8', '#f3e6b0', '#b9a3dc', '#ffffff', '#f0b25a'];

// A small house, 2 × 2, front towards +z. What sets each apart: its colours,
// roof and what hangs by the door.
function house(k, m, { door, roof, trim, high = 1.15, rise = 0.95, turned = false, over = 0.2 }) {
  const wall = wood(m), y0 = 0.14, courses = 7;
  k.box(1.62, 0.24, 1.62, STONE, 0, -0.1, -0.1);
  for (let i = 0; i < courses; i++) { const h = high / courses, c = tint(wall, i % 2 ? -0.035 : 0.02), y = y0 + i * h; for (const z of [-0.8, 0.6]) k.box(1.5, h * 0.98, 0.1, c, 0, y, z); for (const x of [-0.7, 0.7]) k.box(0.1, h * 0.98, 1.3, c, x, y, -0.1); }
  for (const x of [-0.72, 0.72]) for (const z of [-0.8, 0.6]) k.box(0.15, high + 0.03, 0.15, trim, x, y0, z);
  if (turned) { const g = k.group; const inner = new THREE.Group(); inner.rotation.y = Math.PI / 2; k.group = inner; k.gable(1.42, 1.5, rise, roof, y0 + high, { courses: 5, endColor: wall, overhang: over, overhangZ: 0.3, z: 0 }); k.group = g; inner.position.z = -0.1; g.add(inner); }
  else k.gable(1.5, 1.4, rise, roof, y0 + high, { courses: 5, endColor: wall, overhang: over, overhangZ: 0.34, z: -0.1 });
  k.box(0.4, 0.78, 0.05, door, -0.28, y0, 0.66); k.box(0.48, 0.05, 0.08, trim, -0.28, y0 + 0.78, 0.66); k.box(0.04, 0.04, 0.03, '#3f3a34', -0.14, y0 + 0.38, 0.7);
  for (const [x, z, ry] of [[0.32, 0.67, 0], [0, -0.87, 0], [0.77, -0.1, Math.PI / 2], [-0.77, -0.1, Math.PI / 2]]) {
    k.glow(new THREE.BoxGeometry(0.32, 0.32, 0.04), '#ffb766', x, y0 + 0.6, z, { ry });
    k.box(0.4, 0.05, 0.08, trim, x, y0 + 0.4, z, { ry }); k.box(0.03, 0.32, 0.06, trim, x, y0 + 0.44, z, { ry });
  }
  k.box(0.6, 0.08, 0.3, STONE, -0.28, 0, 0.82);
  k.box(0.26, 1.35, 0.26, STONE, 0.42, y0 + 0.75, -0.5); k.box(0.32, 0.07, 0.32, '#6e6b63', 0.42, y0 + 2.1, -0.5);
  k.lightAt = [0, y0 + 0.65, 0]; k.chimney = [0.42, y0 + 2.2, -0.5];
}
export const HOME_MODELS = {
  home_halvard(k, m) {
    house(k, m, { door: '#5f8fae', roof: '#6f7f86', trim: '#ece4d2', rise: 0.8, over: 0.26 });
    // An oar over the door, a net and a float on the wall.
    k.cyl(0.018, 0.018, 1.0, wood('spruce'), 0.05, 1.12, 0.72, { rz: Math.PI / 2 - 0.12 }); k.box(0.24, 0.02, 0.1, wood('spruce'), 0.5, 1.66, 0.72, { rz: -0.12, rx: Math.PI / 2 });
    for (let i = 0; i < 4; i++) k.box(0.02, 0.5, 0.02, ROPE, 0.8, 0.25, 0.05 + i * 0.1);
    k.add(new THREE.IcosahedronGeometry(0.09, 0), k.plainMat('#d8694a'), 0.82, 0.4, 0.5);
  },
  home_isa(k, m) {
    house(k, m, { door: '#e4b84f', roof: '#c08f45', trim: '#f0e6cc', turned: true, rise: 0.85 });
    for (const [x, z] of [[0.32, 0.78]]) { k.box(0.42, 0.12, 0.12, wood('oak'), x, 0.44, z); for (let i = 0; i < 5; i++) k.add(new THREE.IcosahedronGeometry(0.06, 0), k.plainMat(BLOOMS[i]), x - 0.16 + i * 0.08, 0.62, z + (i % 2) * 0.03); }
    // Something climbs beside the door.
    for (let i = 0; i < 8; i++) k.add(new THREE.IcosahedronGeometry(0.08 + (i % 3) * 0.02, 0), k.plainMat(i % 3 ? '#6f9a4d' : '#e9a7b8'), -0.6 + Math.sin(i) * 0.05, 0.2 + i * 0.15, 0.72);
  },
  home_tobben(k, m) {
    house(k, m, { door: '#7a4a3a', roof: '#4d443d', trim: DARK, high: 1.0, rise: 1.05 });
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) k.cyl(0.075, 0.075, 0.42, i % 2 ? bark('birch') : bark('pine'), 0.95, 0.075 + r * 0.13 - 0.21, -0.45 + i * 0.16 + r * 0.08, { rz: Math.PI / 2, seg: 6 });
    k.box(0.05, 0.05, 0.18, '#3f3a34', 0.05, 1.05, 0.74); k.glow(new THREE.BoxGeometry(0.11, 0.15, 0.11), '#ffb766', 0.05, 0.96, 0.84); k.box(0.15, 0.03, 0.15, '#3f3a34', 0.05, 1.03, 0.84);
  },
  home_raskin(k, m) {
    house(k, m, { door: '#6f8f55', roof: '#708a4f', trim: wood('oak'), rise: 0.7, over: 0.28 });
    // Turf on the roof, and somebody has taken root in it.
    for (const [x, z, h] of [[-0.45, 0.2, 0.22], [0.35, 0.35, 0.16], [-0.3, -0.5, 0.18]]) { k.cyl(0.02, 0.025, h, '#6b5137', x, 1.72, z); k.cone(0.12, 0.3, '#5e8a48', x, 1.72 + h * 0.6, z); }
    for (const x of [-0.62, 0.62]) { k.cyl(0.1, 0.08, 0.16, '#b5694a', x, 0, 0.85); k.cone(0.09, 0.26, '#6f9a4d', x, 0.14, 0.85); }
  },
  home_solve(k, m) {
    house(k, m, { door: '#d8694a', roof: '#9a5f45', trim: wood('birch'), turned: true, high: 1.05, rise: 1.0 });
    // A sign that is a little crooked, and a bird on the ridge.
    k.box(0.5, 0.2, 0.04, wood('birch'), 0.1, 1.02, 0.74, { rz: 0.09 }); k.box(0.26, 0.03, 0.05, DARK, 0.1, 1.1, 0.76, { rz: 0.09 });
    k.add(new THREE.IcosahedronGeometry(0.09, 0), k.plainMat(wood('cherry')), 0.5, 2.32, -0.1, { sx: 1.4 }); k.cone(0.03, 0.1, STRAW, 0.64, 2.3, -0.1, { rz: -Math.PI / 2 }); k.add(new THREE.IcosahedronGeometry(0.06, 0), k.plainMat(wood('cherry')), 0.59, 2.42, -0.1);
  },
};

// The shape of a hull, from stern (-) to bow (+): how wide and how high it is.
const RIBS = [-0.5, -0.3, -0.08, 0.14, 0.34, 0.52], half = (z) => 0.31 * Math.pow(Math.max(0, 1 - Math.abs((z + 0.06) / 0.76) ** 2.4), 0.8), sheer = (z) => 0.27 + 0.2 * (z / 0.75) ** 2;
const flare = (v) => Math.pow(v, 0.55); // from the keel up to the rim
// One strake: a strip of skin between two heights, on both sides, inside and out.
function strake(v0, v1, inset) {
  const N = 12, p = [], quad = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d);
  const at = (z, v, side) => { const w = Math.max(0, half(z) * flare(v) - inset); return [side * w, sheer(z) * v + inset * 0.4, z * (inset ? 0.96 : 1)]; };
  for (const side of [-1, 1]) for (let i = 0; i < N; i++) {
    const a = -0.82 + i * 1.52 / N, b = a + 1.52 / N, q = [at(a, v0, side), at(b, v0, side), at(b, v1, side), at(a, v1, side)];
    if ((side > 0) === !inset) quad(q[0], q[3], q[2], q[1]); else quad(...q);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
  return g;
}
function hull(k, y, color, inside = wood('pine')) {
  for (let r = 0; r < 4; r++) k.add(strake(r / 4, (r + 1) / 4, 0), k.plainMat(r === 3 ? tint(color, 0.09) : r % 2 ? tint(color, -0.03) : color), 0, y, 0);
  for (let r = 0; r < 2; r++) k.add(strake(r / 2, (r + 1) / 2, 0.03), k.plainMat(tint(inside, r ? 0 : -0.06)), 0, y, 0, { shadow: false });
  // The rim, laid along the top of the skin.
  for (const side of [-1, 1]) for (let i = 0; i < 12; i++) { const a = -0.82 + i * 1.52 / 12, b = a + 1.52 / 12, m = (a + b) / 2, dx = half(b) - half(a), dy = sheer(b) - sheer(a), len = Math.hypot(b - a, dx, dy); k.add(new THREE.BoxGeometry(0.05, 0.03, len * 1.05), k.plainMat(tint(color, 0.05)), side * half(m), y + sheer(m), m, { ry: side * Math.atan2(dx, b - a), rx: -Math.atan2(dy, b - a) }); }
  for (const z of [-0.36, 0.06, 0.38]) k.box(half(z) * 1.75, 0.03, 0.13, inside, 0, y + 0.17, z);
  k.box(0.05, 0.6, 0.06, tint(color, -0.12), 0, y + 0.02, 0.7, { rx: 0.12 }); k.box(0.05, 0.52, 0.06, tint(color, -0.12), 0, y + 0.02, -0.82, { rx: -0.1 });
}
// Who sits at the bow.
function figurehead(k, who) {
  const ball = (r, y, z, c, o) => k.add(new THREE.IcosahedronGeometry(r, 1), k.plainMat(c), 0, y, z, o), eyes = (y, z, x) => { for (const s of [-1, 1]) k.add(new THREE.IcosahedronGeometry(0.018, 0), k.plainMat('#2f2a26'), s * x, y, z); };
  if (who === 'goose') { k.cyl(0.05, 0.07, 0.34, '#f3efe4', 0, 0.5, 0.72, { rx: 0.25 }); ball(0.09, 0.9, 0.83, '#f3efe4'); k.cone(0.035, 0.15, '#e08a3c', 0, 0.88, 0.96, { rx: Math.PI / 2 }); eyes(0.93, 0.88, 0.07); }
  else if (who === 'otter') { ball(0.12, 0.62, 0.72, '#7a5638', { sy: 1.5 }); ball(0.1, 0.84, 0.78, '#7a5638'); ball(0.055, 0.8, 0.86, '#ecd9ae'); eyes(0.87, 0.86, 0.045); for (const s of [-1, 1]) k.add(new THREE.IcosahedronGeometry(0.03, 0), k.plainMat('#5e4029'), s * 0.08, 0.92, 0.76); }
  else { ball(0.16, 0.72, 0.74, '#c79a5c', { sy: 1.25, rz: 0.2 }); eyes(0.76, 0.885, 0.05); k.box(0.07, 0.014, 0.02, '#5e4029', 0, 0.66, 0.885); }
}
const FACE = '#e8b48c', CAP = '#c9503c';
// Somebody carved, on a stump: body, head, and what they hold.
function carved(k, { coat, cap, up = false, axe = false }) {
  const c = tint(wood('cherry'), 0.02);
  k.cyl(0.26, 0.32, 0.26, bark('oak'), 0, 0, 0, { seg: 9 }); k.cyl(0.25, 0.25, 0.02, wood('oak'), 0, 0.26, 0, { seg: 9 });
  for (const s of [-1, 1]) k.cyl(0.07, 0.08, 0.26, tint(c, -0.12), s * 0.09, 0.27, 0);
  k.cyl(0.17, 0.23, 0.44, coat ?? c, 0, 0.5, 0, { seg: 8 }); k.add(new THREE.IcosahedronGeometry(0.17, 1), k.plainMat(c), 0, 1.08, 0);
  k.cone(0.18, 0.2, cap ?? tint(c, -0.1), 0, 1.15, -0.01, { seg: 8 }); k.add(new THREE.IcosahedronGeometry(0.045, 0), k.plainMat(tint(c, 0.08)), 0, 1.36, 0);
  for (const s of [-1, 1]) { k.add(new THREE.IcosahedronGeometry(0.018, 0), k.plainMat('#2f2a26'), s * 0.06, 1.1, 0.155); if (up && s > 0) k.cyl(0.045, 0.05, 0.36, coat ?? c, 0.22, 0.84, 0, { rz: -0.6 }); else k.cyl(0.045, 0.05, 0.34, coat ?? c, s * 0.21, 0.55, 0.03, { rz: s * 0.25 }); }
  k.add(new THREE.IcosahedronGeometry(0.035, 0), k.plainMat(tint(c, 0.06)), 0, 1.05, 0.17);
  if (axe) { k.cyl(0.022, 0.026, 0.95, wood('birch'), 0.34, 0.27, 0.1); k.box(0.2, 0.15, 0.04, '#8d9499', 0.42, 1.05, 0.1); }
}
// A pole with something on it.
const pole = (k, h, r = 0.035) => { k.cyl(r, r * 1.2, h, wood('oak'), 0, 0, 0); k.rock(0.08, 0.08, 0, 0.04); k.rock(0.07, -0.07, 0, 0.05); };

// What your answers leave behind (data/moments.js), and what is put up for an
// evening everybody comes to.
const MARK_MODELS = {
  t_float(k, m, { i = 0 } = {}) { k.cyl(0.17, 0.13, 0.07, i % 2 ? wood('birch') : wood('oak'), 0, 0.02, 0, { seg: 8 }); k.glow(new THREE.BoxGeometry(0.13, 0.17, 0.13), ['#ffcf86', '#ffb766', '#ffd9a0'][i % 3], 0, 0.09, 0); k.box(0.16, 0.02, 0.16, DARK, 0, 0.27, 0); },
  t_seat(k) {
    for (const x of [-0.42, 0.42]) { k.box(0.08, 0.3, 0.3, wood('oak'), x, 0, 0); k.box(0.07, 0.4, 0.06, wood('oak'), x, 0.3, -0.15, { rx: -0.16 }); }
    for (const z of [-0.09, 0.09]) k.box(1.1, 0.045, 0.16, wood('pine'), 0, 0.3, z); for (const y of [0.42, 0.58]) k.box(1.1, 0.1, 0.035, wood('pine'), 0, y, -0.17 - (y - 0.4) * 0.16, { rx: -0.16 });
  },
  t_hollow(k) {
    k.cyl(0.24, 0.32, 1.05, bark('oak'), 0, 0, 0, { seg: 9 }); k.cyl(0.18, 0.18, 0.03, DARK, 0, 1.04, 0, { seg: 9 }); k.cyl(0.075, 0.075, 0.04, '#2f2620', 0, 0.62, 0.25, { rx: Math.PI / 2, seg: 8 });
    k.cyl(0.05, 0.07, 0.3, bark('oak'), 0.24, 0.7, 0, { rz: -0.9 }); for (let i = 0; i < 6; i++) k.add(new THREE.IcosahedronGeometry(0.02, 0), k.plainMat('#e4b84f'), Math.sin(i * 2) * 0.16, 0.55 + i * 0.07, 0.34 + (i % 2) * 0.06);
    for (let i = 0; i < 5; i++) k.add(new THREE.IcosahedronGeometry(0.09, 0), k.plainMat('#7a9a55'), Math.cos(i * 1.4) * 0.3, 0.05, Math.sin(i * 1.4) * 0.3);
  },
  t_oven(k) {
    k.box(0.86, 0.32, 0.8, STONE, 0, 0, 0); k.add(new THREE.SphereGeometry(0.4, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), k.plainMat('#c98d6a'), 0, 0.32, 0, { sy: 1.05 });
    k.box(0.3, 0.24, 0.06, '#3a2f28', 0, 0.36, 0.36); k.glow(new THREE.BoxGeometry(0.22, 0.12, 0.05), '#ff9a4a', 0, 0.37, 0.375); k.box(0.14, 0.3, 0.14, STONE, 0, 0.66, -0.2);
    k.box(0.3, 0.03, 0.22, wood('birch'), 0.62, 0.42, 0.16); k.cyl(0.03, 0.03, 0.42, wood('oak'), 0.62, 0, 0.16); for (const x of [0.55, 0.69]) k.add(new THREE.IcosahedronGeometry(0.07, 1), k.plainMat('#c98a45'), x, 0.49, 0.16, { sy: 0.7 });
  },
  t_warmseat(k) {
    k.box(1.0, 0.3, 0.36, STONE, 0, 0, 0.05); for (let i = 0; i < 5; i++) k.box(0.19, 0.42 + (i % 2) * 0.06, 0.16, tint(STONE, i % 2 ? 0.04 : -0.03), -0.4 + i * 0.2, 0.0, -0.22); k.box(1.04, 0.05, 0.38, wood('cherry'), 0, 0.3, 0.05);
    k.glow(new THREE.BoxGeometry(0.1, 0.05, 0.03), '#ff8a3a', -0.2, 0.1, 0.235); k.glow(new THREE.BoxGeometry(0.1, 0.05, 0.03), '#ff8a3a', 0.22, 0.12, 0.235); k.box(0.3, 0.08, 0.3, '#c9705a', 0.3, 0.35, 0.05);
  },
  t_sauna(k) {
    for (let i = 0; i < 6; i++) k.box(0.96, 0.135, 0.96, tint(wood('spruce'), i % 2 ? -0.05 : 0.01), 0, i * 0.14, 0);
    k.gable(0.98, 0.98, 0.5, '#7d8a55', 0.84, { courses: 3, endColor: wood('spruce'), overhang: 0.12, overhangZ: 0.16, z: 0 });
    k.box(0.32, 0.62, 0.05, wood('cherry'), 0, 0.02, 0.48); k.glow(new THREE.BoxGeometry(0.12, 0.12, 0.03), '#ffb766', 0.3, 0.5, 0.485); k.cyl(0.055, 0.055, 0.5, '#4a4744', 0.24, 1.0, -0.2);
    k.box(0.1, 0.12, 0.1, wood('oak'), -0.36, 0, 0.6); k.box(0.3, 0.02, 0.02, wood('oak'), -0.32, 0.58, 0.5); k.box(0.16, 0.24, 0.02, '#ece4d2', -0.32, 0.35, 0.51);
  },
  t_smokehouse(k) {
    for (const x of [-0.3, 0.3]) for (const z of [-0.3, 0.3]) k.box(0.08, 0.3, 0.08, bark('oak'), x, 0, z);
    for (let i = 0; i < 6; i++) k.box(0.115, 0.95, 0.72, tint('#6b5648', i % 2 ? -0.03 : 0.02), -0.3 + i * 0.12, 0.26, 0); k.gable(0.74, 0.74, 0.42, DARK, 1.2, { courses: 3, endColor: '#6b5648', overhang: 0.1, overhangZ: 0.1, z: 0 });
    k.box(0.28, 0.7, 0.04, wood('oak'), 0, 0.32, 0.38); k.cyl(0.016, 0.016, 0.8, wood('birch'), 0.66, 0.72, 0, { rx: Math.PI / 2 }); for (const z of [-0.36, 0.36]) k.cyl(0.02, 0.025, 0.76, wood('birch'), 0.66, 0, z); for (let i = 0; i < 4; i++) k.box(0.03, 0.18, 0.06, ['#c98a45', '#e4b84f'][i % 2], 0.66, 0.52, -0.24 + i * 0.16);
  },
  t_shorefire(k) { for (let i = 0; i < 8; i++) k.rock(0.1, Math.cos(i * 0.785) * 0.32, 0, Math.sin(i * 0.785) * 0.32); for (let i = 0; i < 4; i++) k.cyl(0.04, 0.045, 0.42, bark('pine'), Math.cos(i * 1.57) * 0.1, 0.03, Math.sin(i * 1.57) * 0.1, { rz: Math.cos(i * 1.57) * 0.6, rx: -Math.sin(i * 1.57) * 0.6 }); k.glow(new THREE.ConeGeometry(0.13, 0.36, 6), '#ff9a4a', 0, 0.22, 0); k.glow(new THREE.ConeGeometry(0.07, 0.24, 5), '#ffd27a', 0.03, 0.2, 0.05); },
  t_bonfire(k) { TOUCH_MODELS.t_shorefire(k); },
  t_stones(k, m, { r = 0.15 } = {}) { for (let i = 0; i < 11; i++) { const a = i / 11 * 2 * Math.PI, d = 0.52 + r; k.rock(0.13 + (i % 3) * 0.03, Math.cos(a) * d, 0, Math.sin(a) * d); } },
  t_ribbon(k, m, { r = 0.15, i = 0 } = {}) {
    const c = ['#d8694a', '#e4b84f', '#7fa6bd'][i % 3]; k.cyl(r + 0.03, r + 0.035, 0.09, c, 0, 0.82, 0, { seg: 9 }); k.add(new THREE.IcosahedronGeometry(0.06, 0), k.plainMat(tint(c, 0.05)), 0, 0.87, r + 0.05);
    for (const s of [-1, 1]) k.box(0.05, 0.34, 0.015, c, s * 0.06, 0.52, r + 0.06, { rz: s * 0.18 });
  },
  t_mask(k, m, { r = 0.15, i = 0 } = {}) {
    const c = [wood('cherry'), wood('birch'), '#b9743f'][i % 3], z = r + 0.05; k.cyl(0.17, 0.17, 0.05, c, 0, 0.9, z, { rx: Math.PI / 2, seg: 10 });
    k.cone(0.05 + i * 0.01, 0.2 + i * 0.07, tint(c, -0.06), 0, 0.86, z + 0.12, { rx: Math.PI / 2 + 0.2 }); for (const s of [-1, 1]) { k.add(new THREE.IcosahedronGeometry(0.03, 0), k.plainMat('#2f2a26'), s * 0.065, 0.97, z + 0.035); k.box(0.07, 0.018, 0.02, DARK, s * 0.065, 1.02, z + 0.04, { rz: s * (0.3 - i * 0.3) }); } k.box(0.11, 0.02, 0.02, DARK, 0, 0.8, z + 0.035);
  },
  t_ember(k) { carved(k, { axe: true }); },
  t_wave(k) { carved(k, { up: true, coat: '#d9a441', cap: '#5f8fae' }); },
  t_bear(k) {
    const c = '#8a5a38', d = tint(c, -0.08), ball = (r, x, y, z, col = c, o) => k.add(new THREE.IcosahedronGeometry(r, 1), k.plainMat(col), x, y, z, o);
    k.cyl(0.34, 0.4, 0.2, bark('oak'), 0, 0, 0, { seg: 9 }); for (const s of [-1, 1]) { ball(0.15, s * 0.16, 0.3, 0.06, d); ball(0.1, s * 0.34, 0.86, 0.12, d, { sy: 1.7 }); ball(0.075, s * 0.16, 1.5, 0, d); k.add(new THREE.IcosahedronGeometry(0.024, 0), k.plainMat('#241d18'), s * 0.075, 1.38, 0.22); }
    ball(0.34, 0, 0.72, 0, c, { sy: 1.25 }); ball(0.24, 0, 0.7, 0.16, '#b98a58', { sy: 1.2 }); ball(0.23, 0, 1.33, 0.04); ball(0.1, 0, 1.28, 0.24, '#d8b98a'); ball(0.035, 0, 1.31, 0.34, '#241d18');
  },
  t_sign(k, m, { of = 'house' } = {}) {
    pole(k, 1.15, 0.045); k.box(0.72, 0.28, 0.05, wood('birch'), 0.12, 0.8, 0.05); k.cone(0.2, 0.18, wood('birch'), 0.5, 0.85, 0.05, { rz: -Math.PI / 2, seg: 4 });
    const c = '#6b4b34', z = 0.085, x = 0.1;
    if (of === 'house') { k.box(0.13, 0.09, 0.02, c, x, 0.85, z); k.cone(0.12, 0.09, CAP, x, 0.94, z, { seg: 4 }); }
    else if (of === 'snail') { k.cyl(0.07, 0.07, 0.02, CAP, x - 0.02, 0.92, z, { rx: Math.PI / 2, seg: 9 }); k.box(0.26, 0.04, 0.02, c, x + 0.02, 0.85, z); k.box(0.015, 0.08, 0.02, c, x + 0.13, 0.88, z); }
    else if (of === 'tree') { k.box(0.03, 0.08, 0.02, c, x, 0.83, z); k.cyl(0.075, 0.075, 0.02, '#6fa3a8', x, 0.96, z, { rx: Math.PI / 2, seg: 8 }); k.box(0.2, 0.02, 0.02, CAP, x, 0.9, z + 0.012, { rz: 0.7 }); }
    else if (of === 'cog') { k.cyl(0.075, 0.075, 0.02, c, x, 0.94, z, { rx: Math.PI / 2, seg: 8 }); for (let q = 0; q < 4; q++) k.box(0.22, 0.035, 0.018, c, x, 0.922, z, { rz: q * Math.PI / 4 }); k.cyl(0.03, 0.03, 0.024, wood('birch'), x, 0.94, z + 0.005, { rx: Math.PI / 2, seg: 8 }); }
    else { for (const s of [-1, 1]) k.cyl(0.05, 0.05, 0.02, CAP, x + s * 0.04, 0.96, z, { rx: Math.PI / 2, seg: 8 }); k.box(0.095, 0.095, 0.02, CAP, x, 0.87, z, { rz: Math.PI / 4 }); }
  },
  t_mast(k) { pole(k, 3.2, 0.05); k.add(new THREE.IcosahedronGeometry(0.07, 0), k.plainMat('#e4b84f'), 0, 3.25, 0); k.cyl(0.02, 0.02, 0.8, wood('oak'), 0, 2.3, 0.4 - 0.4, { rx: Math.PI / 2 }); for (let i = 0; i < 5; i++) k.box(0.22, 0.24 - i * 0.045, 0.02, i % 2 ? '#ece4d2' : CAP, 0.14 + i * 0.21, 2.9 + i * 0.02, Math.sin(i) * 0.05, { ry: Math.sin(i * 1.3) * 0.2 }); for (const s of [-1, 1]) k.cyl(0.007, 0.007, 2.3, ROPE, s * 0.25, 0, 0, { rz: s * 0.22 }); },
  t_flowerboat(k) {
    hull(k, 0.05, '#7fa6bd'); k.box(0.42, 0.1, 1.0, '#5c4634', 0, 0.22, -0.05); for (const z of [-0.45, 0.4]) for (const s of [-1, 1]) k.rock(0.1, s * 0.2, 0, z);
    for (let i = 0; i < 26; i++) { const z = -0.5 + (i % 9) * 0.12, x = (Math.floor(i / 9) - 1) * 0.12 + Math.sin(i) * 0.03, h = 0.1 + (i * 7 % 5) * 0.03; k.box(0.014, h, 0.014, '#6a8f45', x, 0.32, z, { shadow: false }); k.add(new THREE.IcosahedronGeometry(0.055, 0), k.plainMat(BLOOMS[i % 5]), x, 0.33 + h, z); if (i % 4 === 0) k.cone(0.06, 0.14, '#7fa352', x * 1.5, 0.31, z + 0.04); }
  },
  t_boatroof(k) {
    for (const x of [-0.3, 0.3]) for (const z of [-0.5, 0.4]) k.cyl(0.04, 0.05, 0.95, wood('oak'), x, 0, z); const g = k.group, up = new THREE.Group(); up.rotation.z = Math.PI; up.position.y = 1.35; up.scale.set(1.45, 1.2, 1.15); g.add(up); k.group = up; hull(k, 0, '#5f8fae'); k.group = g;
    k.box(0.5, 0.05, 0.3, wood('pine'), 0, 0.3, -0.3); for (const x of [-0.2, 0.2]) k.box(0.05, 0.3, 0.26, wood('oak'), x, 0, -0.3); k.glow(new THREE.BoxGeometry(0.09, 0.12, 0.09), '#ffb766', 0, 0.86, 0.1);
  },
  t_bearhive(k) { const g = k.group, b = new THREE.Group(); b.scale.setScalar(0.85); g.add(b); k.group = b; MARK_MODELS.t_bear(k); k.group = g; k.cyl(0.07, 0.07, 0.03, '#2f2620', 0, 0.62, 0.38, { rx: Math.PI / 2, seg: 8 }); for (let i = 0; i < 8; i++) k.add(new THREE.IcosahedronGeometry(0.02, 0), k.plainMat('#e4b84f'), Math.sin(i * 2.1) * 0.3, 0.6 + (i % 4) * 0.2, 0.45 + (i % 3) * 0.06); },
  t_scarecrow(k) {
    pole(k, 1.2, 0.04); k.box(1.0, 0.05, 0.05, wood('oak'), 0, 0.78, 0); k.box(0.36, 0.44, 0.2, '#7fa6bd', 0, 0.42, 0); for (const s of [-1, 1]) { k.box(0.3, 0.12, 0.13, '#7fa6bd', s * 0.32, 0.74, 0); k.cone(0.07, 0.14, STRAW, s * 0.54, 0.74, 0, { rz: -s * Math.PI / 2 }); k.add(new THREE.IcosahedronGeometry(0.02, 0), k.plainMat('#2f2a26'), s * 0.055, 1.08, 0.135); }
    k.add(new THREE.IcosahedronGeometry(0.15, 1), k.plainMat('#e0c890'), 0, 1.05, 0); k.cyl(0.24, 0.24, 0.025, DARK, 0, 1.15, 0, { seg: 10 }); k.cyl(0.12, 0.14, 0.14, DARK, 0, 1.17, 0, { seg: 9 }); k.box(0.3, 0.07, 0.24, CAP, 0, 0.86, 0); k.box(0.07, 0.26, 0.03, CAP, 0.1, 0.62, 0.12);
    k.add(new THREE.IcosahedronGeometry(0.055, 0), k.plainMat('#7a6248'), -0.4, 0.92, 0); k.cone(0.015, 0.04, STRAW, -0.4, 0.92, 0.06, { rx: Math.PI / 2 });
  },
  t_bath(k) { k.cyl(0.12, 0.18, 0.42, STONE, 0, 0, 0, { seg: 8 }); k.cyl(0.36, 0.24, 0.12, tint(STONE, 0.04), 0, 0.42, 0, { seg: 11 }); k.cyl(0.3, 0.3, 0.012, '#7fb4bd', 0, 0.535, 0, { seg: 11 }); for (let i = 0; i < 6; i++) k.rock(0.05, Math.cos(i * 1.05) * 0.2, 0.52, Math.sin(i * 1.05) * 0.2); k.add(new THREE.IcosahedronGeometry(0.06, 0), k.plainMat('#7a6248'), 0.32, 0.6, 0.05); k.add(new THREE.IcosahedronGeometry(0.045, 0), k.plainMat('#d8694a'), 0.29, 0.61, 0.08); },
  t_fallen(k) {
    k.cyl(0.24, 0.27, 1.5, bark('oak'), 0, 0.24 - 0.75, 0, { rx: Math.PI / 2, seg: 9 }); k.cyl(0.235, 0.235, 0.02, wood('oak'), 0, 0.23, 0.76, { rx: Math.PI / 2, seg: 9 }); k.cyl(0.05, 0.08, 0.42, bark('oak'), 0.2, 0.3, -0.3, { rz: -0.8 });
    for (let i = 0; i < 9; i++) k.add(new THREE.IcosahedronGeometry(0.11, 0), k.plainMat(i % 2 ? '#7a9a55' : '#6a8a48'), Math.sin(i * 2) * 0.12, 0.45, -0.6 + i * 0.15, { sy: 0.45 });
    for (let i = 0; i < 8; i++) { const x = (i % 2 ? 1 : -1) * (0.26 + (i % 3) * 0.05), z = -0.55 + i * 0.16, h = 0.08 + (i % 3) * 0.03; k.cyl(0.018, 0.022, h, '#ece4d2', x, i % 3 ? 0 : 0.26, z); k.add(new THREE.SphereGeometry(0.055, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), k.plainMat(i % 2 ? '#d8694a' : '#d9a066'), x, h + (i % 3 ? 0 : 0.26), z); }
  },
  t_feast(k, m, { laid = false, i = 0 } = {}) {
    for (const x of [-0.42, 0.42]) for (const z of [-0.6, 0.6]) k.box(0.08, 0.42, 0.08, wood('oak'), x * 0.6, 0, z); for (const x of [-0.18, 0, 0.18]) k.box(0.17, 0.05, 1.6, tint(wood('oak'), x ? 0 : -0.04), x, 0.42, 0);
    for (const s of [-1, 1]) { k.box(0.16, 0.04, 1.4, wood('pine'), s * 0.5, 0.24, 0); for (const z of [-0.5, 0.5]) k.box(0.12, 0.24, 0.05, wood('oak'), s * 0.5, 0, z); }
    if (!laid) { k.cyl(0.06, 0.05, 0.1, '#7fa6bd', 0.05, 0.47, 0.2); return; }
    k.box(0.3, 0.012, 1.62, '#ece4d2', 0, 0.47, 0); for (let q = 0; q < 6; q++) { const z = -0.62 + q * 0.25, s = q % 2 ? 1 : -1; k.cyl(0.075, 0.06, 0.025, q % 3 ? '#7fa6bd' : '#e4b84f', s * 0.15, 0.47, z, { seg: 9 }); k.add(new THREE.IcosahedronGeometry(0.05, 0), k.plainMat(['#c98a45', '#d24f3e', '#e9b04a', '#8cb05c'][(q + i) % 4]), s * 0.15, 0.52, z); } k.cyl(0.09, 0.07, 0.14, '#c9705a', 0, 0.48, -0.1); for (let q = 0; q < 5; q++) k.add(new THREE.IcosahedronGeometry(0.05, 0), k.plainMat(BLOOMS[q]), Math.cos(q * 1.26) * 0.06, 0.68, -0.1 + Math.sin(q * 1.26) * 0.06); k.glow(new THREE.BoxGeometry(0.05, 0.12, 0.05), '#ffcf86', 0, 0.48, 0.42);
  },
  t_potatoes(k, m, { i = 0 } = {}) { const c = tint('#c79a5c', (i % 3 - 1) * 0.04), h = 0.2 + (i % 2) * 0.06; k.cyl(0.13, 0.15, h, bark('birch'), 0, 0, 0, { seg: 8 }); k.add(new THREE.IcosahedronGeometry(0.19, 1), k.plainMat(c), 0, h + 0.2, 0, { sy: 1.3, rz: (i % 3 - 1) * 0.22 }); for (const s of [-1, 1]) k.add(new THREE.IcosahedronGeometry(0.022, 0), k.plainMat('#2f2a26'), s * 0.06, h + 0.27, 0.165); k.box(0.08, 0.016, 0.02, '#5e4029', 0, h + 0.14, 0.175, { rz: (i % 3 - 1) * 0.3 }); if (i % 2) k.cone(0.1, 0.12, CAP, 0.02, h + 0.4, 0, { rz: 0.1 }); },
  t_gallery(k) {
    for (const x of [-0.6, 0.6]) k.box(0.07, 1.15, 0.07, wood('oak'), x, 0, 0); for (const y of [0.3, 0.72]) k.box(1.24, 0.04, 0.22, wood('pine'), 0, y, 0.04); k.box(1.24, 0.95, 0.03, tint(wood('birch'), -0.03), 0, 0.2, -0.06); k.box(1.46, 0.04, 0.42, bark('pine'), 0, 1.15, 0.04, { rx: 0.14 });
    for (let i = 0; i < 6; i++) { const x = -0.4 + (i % 3) * 0.4, y = i < 3 ? 0.34 : 0.76; k.add(new THREE.IcosahedronGeometry(0.1, 1), k.plainMat(tint('#c79a5c', (i % 3 - 1) * 0.05)), x, y + 0.11, 0.06, { sy: 1.1 + (i % 3) * 0.15, rz: Math.sin(i * 2) * 0.4 }); for (const s of [-1, 1]) k.add(new THREE.IcosahedronGeometry(0.014, 0), k.plainMat('#2f2a26'), x + s * 0.035, y + 0.15, 0.155); }
  },
  t_face(k) { k.cyl(0.3, 0.38, 0.62, bark('oak'), 0, 0, 0, { seg: 10 }); k.cyl(0.29, 0.29, 0.02, wood('oak'), 0, 0.62, 0, { seg: 10 }); const w = wood('oak'); k.cone(0.075, 0.22, w, 0, 0.3, 0.4, { rx: 0.5 }); for (const s of [-1, 1]) { k.add(new THREE.IcosahedronGeometry(0.06, 1), k.plainMat('#ece4d2'), s * 0.12, 0.44, 0.31); k.add(new THREE.IcosahedronGeometry(0.03, 0), k.plainMat('#2f2a26'), s * 0.115, 0.44, 0.365); k.box(0.13, 0.03, 0.04, w, s * 0.12, 0.52, 0.33, { rz: -s * 0.2 }); } k.box(0.2, 0.035, 0.04, w, 0, 0.18, 0.37); k.box(0.05, 0.08, 0.04, w, 0.11, 0.18, 0.36); for (let i = 0; i < 5; i++) k.cone(0.05, 0.16, '#7fa352', Math.cos(i * 1.3) * 0.16, 0.62, Math.sin(i * 1.3) * 0.16); },
  t_stool(k) { k.cyl(0.2, 0.2, 0.05, wood('cherry'), 0, 0.26, 0, { seg: 10 }); for (let i = 0; i < 3; i++) k.cyl(0.022, 0.026, 0.27, wood('oak'), Math.cos(i * 2.1) * 0.13, 0, Math.sin(i * 2.1) * 0.13); k.cyl(0.05, 0.04, 0.09, '#7fa6bd', 0.32, 0, 0.1); },
  t_bunting(k, m, { i = 0 } = {}) {
    for (const x of [-0.85, 0.85]) k.cyl(0.025, 0.032, 1.55, wood('birch'), x, 0, 0); for (let q = 0; q < 9; q++) { const u = q / 8 * 2 - 1, y = 1.22 + u * u * 0.28; k.cone(0.085, 0.17, [CAP, '#e4b84f', '#7fa6bd', '#8fae74', '#ece4d2'][(q + i) % 5], u * 0.8, y, 0, { rx: Math.PI, seg: 3 }); if (q < 8) k.box(0.215, 0.012, 0.012, ROPE, u * 0.8 + 0.1, y + 0.16 + (u + 0.125) * 0.02, 0, { rz: u * 0.32 + 0.04 }); }
    for (const x of [-0.85, 0.85]) k.add(new THREE.IcosahedronGeometry(0.05, 0), k.plainMat('#e4b84f'), x, 1.58, 0);
  },
  t_lantern(k, m, { i = 0 } = {}) { const c = ['#ffb766', '#ff9d6e', '#ffd98a'][i % 3], h = 1.0 + (i % 3) * 0.18; k.cyl(0.022, 0.03, h, wood('birch'), 0, 0, 0); k.glow(new THREE.IcosahedronGeometry(0.15, 1), c, 0, h + 0.1, 0); k.cyl(0.06, 0.06, 0.03, DARK, 0, h - 0.06, 0); k.cyl(0.05, 0.05, 0.03, DARK, 0, h + 0.24, 0); },
  t_drum(k) { k.cyl(0.24, 0.2, 0.42, CAP, 0, 0, 0, { seg: 11 }); k.cyl(0.25, 0.25, 0.03, '#ece4d2', 0, 0.42, 0, { seg: 11 }); for (let i = 0; i < 8; i++) k.box(0.015, 0.4, 0.015, ROPE, Math.cos(i * 0.785) * 0.23, 0.02, Math.sin(i * 0.785) * 0.23); for (const s of [-1, 1]) k.cyl(0.013, 0.013, 0.34, wood('birch'), s * 0.06, 0.45, 0, { rz: Math.PI / 2 - s * 0.2, ry: s * 0.6 }); k.cyl(0.18, 0.2, 0.26, bark('birch'), 0.02, 0, -0.5, { seg: 9 }); },
};
// The story post: one carved picture for every tale that is finished.
function storypost(k, m, { signs = [] } = {}) {
  const w = wood('oak'), n = signs.length, H = 0.3, top = 0.22 + n * H, z = 0.17, R = Math.PI / 2;
  k.cyl(0.24, 0.3, 0.16, STONE, 0, 0, 0, { seg: 8 }); k.cyl(0.15, 0.17, top + 0.06, bark('oak'), 0, 0.06, 0, { seg: 9 });
  const b = (r, c, x, y, o, d = 0) => k.add(new THREE.IcosahedronGeometry(r, 1), k.plainMat(c), x, y, z + d, o), box = (a, h, c, x, y, o) => k.box(a, h, 0.05, c, x, y, z, o), cone = (r, h, c, x, y, o) => k.cone(r, h, c, x, y, z, o);
  const S = {
    tree: (y) => { box(0.03, 0.08, DARK, 0, y - 0.11); for (const [r, d] of [[0.085, -0.06], [0.06, 0.02]]) cone(r, 0.1, '#5e8a48', 0, y + d); },
    sprout: (y) => { box(0.022, 0.15, '#6f8a48', 0, y - 0.1); for (const s of [-1, 1]) b(0.05, '#8fb35c', s * 0.05, y + 0.05, { sy: 0.5, rz: s * 0.6 }); },
    axe: (y) => { box(0.025, 0.21, wood('birch'), 0, y - 0.1, { rz: 0.5 }); box(0.09, 0.07, '#aeb6bb', -0.03, y + 0.03, { rz: 0.5 }); },
    house: (y) => { box(0.14, 0.09, wood('birch'), 0, y - 0.09); k.cone(0.12, 0.09, CAP, 0, y, z, { seg: 4, ry: Math.PI / 4 }); },
    ring: (y) => { k.cyl(0.1, 0.1, 0.05, wood('birch'), 0, y - 0.025, z, { rx: R, seg: 11 }); for (const r of [0.07, 0.035]) k.add(new THREE.TorusGeometry(r, 0.008, 4, 12), k.plainMat(DARK), 0, y, z + 0.03); },
    moon: (y) => { b(0.09, '#e4c86a', 0, y, { sz: 0.4 }); b(0.075, bark('oak'), 0.045, y + 0.02, { sz: 0.45 }, 0.02); },
    boat: (y) => { k.cyl(0.11, 0.065, 0.055, CAP, 0, y - 0.09, z, { sz: 0.4, seg: 8 }); box(0.012, 0.15, DARK, 0, y - 0.03); box(0.07, 0.09, '#ece4d2', 0.045, y, { rz: 0.1 }); },
    cat: (y) => { b(0.075, '#8a8078', 0, y - 0.02, { sz: 0.6 }); for (const s of [-1, 1]) { cone(0.03, 0.06, '#8a8078', s * 0.045, y + 0.03); b(0.013, '#e4c86a', s * 0.028, y, undefined, 0.045); } },
    heart: (y) => { for (const s of [-1, 1]) b(0.052, CAP, s * 0.038, y + 0.02, { sz: 0.5 }); k.cone(0.083, 0.11, CAP, 0, y - 0.105, z, { rx: Math.PI, sz: 0.4 }); },
    fire: (y) => { for (const s of [-1, 1]) box(0.17, 0.028, DARK, 0, y - 0.1, { rz: s * 0.3 }); cone(0.06, 0.16, '#ef8a3a', 0, y - 0.07); k.cone(0.03, 0.09, '#ffd98a', 0, y - 0.06, z + 0.045); },
    note: (y) => { b(0.042, DARK, -0.03, y - 0.07, { sz: 0.5 }); box(0.018, 0.16, DARK, 0.004, y - 0.07); box(0.07, 0.03, DARK, 0.035, y + 0.06, { rz: -0.4 }); },
    eye: (y) => { b(0.1, '#ece4d2', 0, y, { sy: 0.5, sz: 0.4 }); b(0.036, '#5f8fae', 0, y, undefined, 0.03); b(0.016, '#2f2a26', 0, y, undefined, 0.06); },
    foot: (y) => { for (const s of [-1, 1]) { b(0.034, DARK, s * 0.045, y + s * 0.035 + 0.02, { sy: 1.4, sz: 0.4 }); b(0.024, DARK, s * 0.045, y + s * 0.035 - 0.045, { sz: 0.4 }); } },
    talk: (y) => { b(0.09, '#ece4d2', 0, y + 0.01, { sy: 0.7, sz: 0.4 }); cone(0.025, 0.06, '#ece4d2', -0.04, y - 0.1, { rx: Math.PI }); for (const x of [-0.035, 0, 0.035]) b(0.011, DARK, x, y + 0.01, undefined, 0.035); },
  };
  signs.forEach((id, i) => { const y = 0.33 + i * H; k.box(0.27, 0.26, 0.05, tint(w, i % 2 ? -0.03 : 0.03), 0, y - 0.13, z - 0.045); k.cyl(0.165, 0.165, 0.03, tint(w, -0.12), 0, y + 0.135, 0, { seg: 9 }); S[id]?.(y); });
  k.cone(0.21, 0.16, CAP, 0, top + 0.08, 0, { seg: 9 }); k.add(new THREE.IcosahedronGeometry(0.05, 0), k.plainMat('#e4b84f'), 0, top + 0.27, 0);
}
export const TOUCH_MODELS = {
  ...YARD_MODELS,
  t_trestle(k) {
    for (const z of [-0.26, 0.26]) { k.box(0.6, 0.05, 0.07, wood('oak'), 0, 0.36, z); for (const x of [-0.22, 0.22]) for (const s of [-1, 1]) k.box(0.05, 0.4, 0.04, wood('oak'), x, 0, z + s * 0.07, { rx: -s * 0.16 }); }
    for (let i = 0; i < 4; i++) k.box(0.12, 0.035, 1.0 - i * 0.05, tint(wood(i % 2 ? 'oak' : 'pine'), i * 0.01), -0.2 + i * 0.13, 0.41, 0.02 * i);
    k.box(0.3, 0.035, 0.8, wood('cedar'), 0, 0.445, 0.05, { ry: 0.12 });
  },
  t_slip(k, m, { form = 0, paint = 0, hull: own } = {}) {
    const color = own ?? HULLS[paint % 3];
    for (const z of [-0.45, 0.4]) k.box(0.7, 0.12, 0.12, bark('oak'), 0, 0, z);
    if (form === 2 || form === 3) hull(k, 0.14, form === 3 ? color : wood('oak'));
    else {
      k.box(0.07, 0.09, 1.36, wood('oak'), 0, 0.12, 0); for (const s of [-1, 1]) k.box(0.06, 0.55, 0.06, wood('oak'), 0, 0.12, s * 0.7, { rx: s * 0.22 });
      if (form === 1) for (const z of RIBS) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = i / 4, b = (i + 1) / 4, x0 = half(z) * flare(a), x1 = half(z) * flare(b), y0 = sheer(z) * a, y1 = sheer(z) * b; k.add(new THREE.BoxGeometry(0.035, Math.hypot(x1 - x0, y1 - y0) + 0.02, 0.05), k.plainMat(wood('birch')), s * (x0 + x1) / 2, 0.19 + (y0 + y1) / 2, z, { rz: -s * Math.atan2(x1 - x0, y1 - y0) }); }
    }
    if (form === 3) { k.cyl(0.05, 0.05, 0.1, '#b5694a', 0.44, 0, 0.3); k.cyl(0.045, 0.045, 0.015, color, 0.44, 0.1, 0.3); }
  },
  t_boat(k, m, { paint = 0, hull: own, figure, wreath } = {}) {
    hull(k, -0.02, own ? tint(own, (paint - 1) * 0.045) : HULLS[paint % 3]);
    if (figure) figurehead(k, figure);
    if (wreath) for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * Math.PI; k.add(new THREE.IcosahedronGeometry(0.055, 0), k.plainMat(i % 3 ? '#6f9a4d' : BLOOMS[i % 5]), Math.cos(a) * 0.15, 0.36 + Math.sin(a) * 0.13, 0.7); }
    for (const s of [-1, 1]) k.cyl(0.014, 0.014, 0.95, wood('spruce'), s * 0.1, -0.23, 0.05, { rx: Math.PI / 2 });
    if (paint === 1) { k.cyl(0.02, 0.025, 1.3, wood('spruce'), 0, 0.05, -0.16); k.cyl(0.05, 0.05, 0.9, '#ece4d2', 0.06, 0.12, -0.16, { seg: 6 }); }
    if (!figure) k.glow(new THREE.BoxGeometry(0.09, 0.11, 0.09), '#ffcf86', 0, 0.62, 0.66);
  },
  ...MARK_MODELS,
  t_storypost: storypost,
  // Hung on a trunk, with somebody on the roof of every other one.
  t_birdbox(k, m, { r = 0.15, i = 0 } = {}) {
    const c = ['#cf5f43', '#5f8fae', '#e4b84f', '#efe6d2', '#6f9a58'][i % 5], y = 1.0 + (i % 3) * 0.1, z = r + 0.1; k.box(0.26, 0.28, 0.2, c, 0, y, z);
    for (const s of [-1, 1]) k.box(0.2, 0.025, 0.28, DARK, s * 0.08, y + 0.3, z + 0.01, { rz: -s * 0.55 }); k.add(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 8), k.plainMat('#2f2a26'), 0, y + 0.17, z + 0.102, { rx: Math.PI / 2 }); k.box(0.02, 0.02, 0.09, DARK, 0, y + 0.08, z + 0.13);
    if (i % 2) { k.add(new THREE.IcosahedronGeometry(0.055, 0), k.plainMat('#e9d9b0'), 0.02, y + 0.42, z, { sx: 1.3 }); k.add(new THREE.IcosahedronGeometry(0.038, 0), k.plainMat('#5f8fae'), 0.075, y + 0.47, z); }
  },
  ...DAY_MODELS, ...WORK_MODELS, ...USE_MODELS, ...ARC_MODELS,
  t_nets(k) {
    for (const z of [-0.45, 0.45]) k.cyl(0.03, 0.035, 0.95, wood('pine'), 0, 0, z);
    k.cyl(0.02, 0.02, 1.0, wood('pine'), 0, 0.4, 0, { rx: Math.PI / 2 });
    for (let i = 0; i < 7; i++) k.box(0.012, 0.55 + Math.sin(i * 1.3) * 0.08, 0.012, ROPE, 0.02, 0.3, -0.36 + i * 0.12); for (let i = 0; i < 4; i++) k.box(0.012, 0.012, 0.76, ROPE, 0.02, 0.4 + i * 0.14, 0);
    for (let i = 0; i < 3; i++) k.add(new THREE.IcosahedronGeometry(0.06, 0), k.plainMat(i % 2 ? '#ece4d2' : '#d8694a'), 0.06, 0.28, -0.3 + i * 0.3);
  },
  t_skeps(k) {
    k.box(0.36, 0.06, 0.95, wood('oak'), 0, 0.26, 0); for (const z of [-0.36, 0.36]) k.box(0.28, 0.26, 0.06, wood('oak'), 0, 0, z);
    for (const z of [-0.24, 0.24]) { for (let i = 0; i < 5; i++) k.cyl(0.17 - i * i * 0.007, 0.18 - i * i * 0.006, 0.07, i % 2 ? STRAW : tint(STRAW, -0.05), 0, 0.32 + i * 0.065, z, { seg: 9 }); k.box(0.02, 0.05, 0.07, '#4d3a28', 0.18, 0.33, z); }
  },
  t_hives(k, m, { c = 0 } = {}) {
    for (let i = 0; i < 3; i++) { const z = -0.42 + i * 0.42, col = HIVES[c % 2][i]; k.box(0.3, 0.12, 0.3, wood('oak'), 0, 0, z); k.box(0.3, 0.2, 0.3, col, 0, 0.12, z); k.box(0.3, 0.16 + (i === 1 ? 0.14 : 0), 0.3, tint(col, -0.03), 0, 0.33, z); k.box(0.36, 0.04, 0.36, '#8d8a80', 0, 0.5 + (i === 1 ? 0.14 : 0), z); k.box(0.03, 0.03, 0.16, '#4d3a28', 0.16, 0.14, z); }
  },
  t_jars(k) {
    k.box(0.5, 0.05, 0.85, wood('birch'), 0, 0.42, 0); for (const x of [-0.18, 0.18]) for (const z of [-0.34, 0.34]) k.box(0.05, 0.42, 0.05, wood('birch'), x, 0, z);
    for (let i = 0; i < 6; i++) { const x = i % 2 ? 0.1 : -0.1, z = -0.28 + Math.floor(i / 2) * 0.24; k.cyl(0.055, 0.055, 0.12, i % 3 ? '#e0962f' : '#efc25a', x, 0.47, z, { seg: 8 }); k.cyl(0.06, 0.06, 0.03, '#ece4d2', x, 0.59, z, { seg: 8 }); }
    k.box(0.26, 0.14, 0.02, '#ece4d2', 0.26, 0.22, 0, { ry: Math.PI / 2 });
  },
  t_bloom(k, m, { c = 0 } = {}) {
    for (let i = 0; i < 9; i++) { const a = i * 2.4 + c, r = 0.09 + Math.sqrt(i / 9) * 0.36, h = 0.14 + (i * 7 % 5) * 0.035, x = Math.cos(a) * r, z = Math.sin(a) * r; k.box(0.014, h, 0.014, '#6a8f45', x, 0, z, { shadow: false }); k.add(new THREE.IcosahedronGeometry(0.05 + (i % 3) * 0.008, 0), k.plainMat(BLOOMS[(i + c) % 5]), x, h + 0.02, z, { shadow: false }); if (i % 3 === 0) k.cone(0.06, 0.14, '#7fa352', x * 0.7, 0, z * 0.7, { seg: 4, shadow: false }); }
  },
  t_apple(k) {
    k.cyl(0.055, 0.085, 0.62, '#6b5137', 0, 0, 0); k.cyl(0.03, 0.04, 0.4, '#6b5137', 0.12, 0.45, 0, { rz: -0.7 });
    for (const [x, y, z, r, c] of [[0, 1.0, 0, 0.42, '#7da352'], [0.3, 0.88, 0.12, 0.3, '#8cb05c'], [-0.28, 0.86, -0.1, 0.32, '#729848'], [0.02, 1.26, -0.05, 0.28, '#8cb05c']]) k.add(new THREE.IcosahedronGeometry(r, 1), k.plainMat(c), x, y, z);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 0.75 + (i % 4) * 0.13; k.add(new THREE.IcosahedronGeometry(0.05, 0), k.plainMat(i % 3 ? '#d24f3e' : '#e9b04a'), Math.cos(a) * 0.42, y, Math.sin(a) * 0.4); }
  },
  t_stack(k) {
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - (r > 2 ? 1 : 0); i++) k.cyl(0.075, 0.08, 0.5, [bark('birch'), bark('pine'), bark('oak')][(i + r) % 3], 0, 0.08 + r * 0.14 - 0.25, -0.4 + i * 0.16 + (r > 2 ? 0.08 : 0), { rz: Math.PI / 2, seg: 6 });
    for (const z of [-0.52, 0.52]) k.box(0.05, 0.62, 0.05, wood('oak'), 0, 0, z); k.box(0.62, 0.03, 1.1, bark('pine'), 0, 0.62, 0, { rz: 0.1 });
  },
  t_kiln(k) {
    // An earth-covered pile, with a ring of stones and a little glow at the vents.
    k.add(new THREE.SphereGeometry(0.52, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2), k.plainMat('#5d5243'), 0, 0.02, 0, { sy: 1.15 }); k.add(new THREE.SphereGeometry(0.4, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), k.plainMat('#6d6a48'), -0.02, 0.2, 0.02, { sy: 1.1 });
    k.cyl(0.08, 0.1, 0.12, '#3c352f', 0, 0.58, 0);
    for (let i = 0; i < 9; i++) k.rock(0.09, Math.cos(i * 0.7) * 0.52, 0, Math.sin(i * 0.7) * 0.52);
    for (let i = 0; i < 3; i++) k.glow(new THREE.BoxGeometry(0.09, 0.07, 0.05), '#ff8a3a', Math.sin(i * 2.1) * 0.5, 0.12, Math.cos(i * 2.1) * 0.5, { ry: i * 2.1 });
  },
  t_barrow(k) {
    for (const [x, z, s] of [[-0.24, -0.26, 1], [-0.28, 0.06, 1.1], [-0.02, -0.1, 0.9]]) { k.cyl(0.11 * s, 0.14 * s, 0.3 * s, '#a08a63', x, 0, z, { seg: 7 }); k.cyl(0.05, 0.07, 0.06, '#8a7550', x, 0.3 * s, z); }
    k.box(0.34, 0.16, 0.46, wood('pine'), 0.26, 0.2, 0.18, { rx: 0.12 }); k.cyl(0.12, 0.12, 0.05, DARK, 0.26, 0.09, 0.5, { rz: Math.PI / 2, seg: 9 }); for (const s of [-1, 1]) k.box(0.035, 0.035, 0.6, wood('oak'), 0.26 + s * 0.15, 0.26, -0.2, { rx: 0.12 });
  },
  t_lamp(k) {
    k.cyl(0.03, 0.04, 1.05, DARK, 0, 0, 0); k.box(0.26, 0.035, 0.035, DARK, 0.1, 1.0, 0); k.glow(new THREE.BoxGeometry(0.12, 0.16, 0.12), '#ffb766', 0.2, 0.84, 0); k.box(0.16, 0.03, 0.16, '#3f3a34', 0.2, 0.92, 0); k.box(0.14, 0.02, 0.14, '#3f3a34', 0.2, 0.745, 0); for (let i = 0; i < 3; i++) k.rock(0.06, Math.cos(i * 2.1) * 0.09, 0, Math.sin(i * 2.1) * 0.09);
  },
  t_trays(k) {
    for (const z of [-0.28, 0.28]) { k.box(0.66, 0.12, 0.44, wood('pine'), 0, 0.1, z); k.box(0.58, 0.02, 0.36, '#5c4634', 0, 0.21, z); for (let i = 0; i < 8; i++) k.cone(0.045, 0.13 + (i % 3) * 0.03, i % 2 ? '#7fa352' : '#5e8a48', -0.22 + (i % 4) * 0.145, 0.22, z - 0.08 + Math.floor(i / 4) * 0.17, { seg: 5 }); }
    for (const x of [-0.26, 0.26]) k.box(0.06, 0.1, 0.9, wood('oak'), x, 0, 0);
  },
  t_guard(k) {
    for (const [x, z, h] of [[-0.24, -0.22, 0.5], [0.22, 0.2, 0.62]]) { k.cyl(0.018, 0.024, h, '#7a5c40', x, 0, z); k.add(new THREE.IcosahedronGeometry(0.17, 0), k.plainMat('#86b058'), x, h + 0.06, z); k.add(new THREE.IcosahedronGeometry(0.11, 0), k.plainMat('#9cc169'), x + 0.06, h + 0.2, z); k.cyl(0.02, 0.02, h + 0.16, wood('birch'), x + 0.1, 0, z, { rz: 0.08 }); k.box(0.12, 0.025, 0.03, '#c9705a', x + 0.05, h * 0.75, z); }
  },
  t_barrel(k) {
    k.cyl(0.24, 0.2, 0.5, wood('oak'), 0, 0, 0, { seg: 10 }); for (const y of [0.08, 0.36]) k.cyl(0.236, 0.228, 0.035, '#5d6266', 0, y, 0, { seg: 10 }); k.cyl(0.2, 0.2, 0.01, '#6fa0a8', 0, 0.49, 0, { seg: 10 });
    k.cyl(0.09, 0.07, 0.16, '#5d6266', 0.36, 0, 0.16); k.cyl(0.012, 0.018, 0.2, '#5d6266', 0.48, 0.06, 0.16, { rz: -0.9 });
  },
  t_crooked(k) {
    k.cyl(0.22, 0.3, 0.4, bark('oak'), 0, 0, 0, { seg: 8 }); k.cyl(0.2, 0.2, 0.02, wood('oak'), 0, 0.4, 0, { seg: 8 });
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.box(0.44, 0.05, 0.2, wood(i % 2 ? 'cherry' : 'oak'), Math.cos(a) * 0.42, 0.26 + (i % 2) * 0.015, Math.sin(a) * 0.42, { ry: Math.PI / 2 - a }); k.box(0.05, 0.26, 0.05, wood('oak'), Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5); }
  },
  t_block(k) {
    k.cyl(0.2, 0.24, 0.36, bark('birch'), 0, 0, 0, { seg: 9 }); k.cyl(0.19, 0.19, 0.02, wood('birch'), 0, 0.36, 0, { seg: 9 });
    k.cyl(0.07, 0.08, 0.22, wood('cherry'), 0, 0.38, 0, { seg: 6 }); k.add(new THREE.IcosahedronGeometry(0.07, 0), k.plainMat(wood('cherry')), 0, 0.64, 0);
    for (let i = 0; i < 16; i++) k.box(0.07, 0.012, 0.03, i % 2 ? wood('birch') : wood('cherry'), Math.cos(i * 2.4) * (0.28 + (i % 5) * 0.05), 0, Math.sin(i * 2.4) * (0.28 + (i % 4) * 0.05), { ry: i, shadow: false });
  },
  t_carved(k, m, { of = 'robin' } = {}) {
    // Cut from a standing stump, so each has its bark left at the foot.
    k.cyl(0.19, 0.24, 0.3, bark('oak'), 0, 0, 0, { seg: 8 }); k.cyl(0.18, 0.18, 0.02, wood('oak'), 0, 0.3, 0, { seg: 8 });
    const c = tint(wood('cherry'), -0.02), d = tint(c, -0.12), y = 0.31, ball = (r, x, q, z, col = c, o = {}) => k.add(new THREE.IcosahedronGeometry(r, 1), k.plainMat(col), x, y + q, z, o);
    const eyes = (x, q, z) => { for (const s of [-1, 1]) k.add(new THREE.IcosahedronGeometry(0.014, 0), k.plainMat('#2f2a26'), s * x, y + q, z); };
    if (of === 'owl') { ball(0.17, 0, 0.2, 0, c, { sy: 1.35 }); ball(0.14, 0, 0.42, 0.02); for (const s of [-1, 1]) { k.cone(0.045, 0.1, d, s * 0.08, y + 0.5, 0.02); ball(0.05, s * 0.055, 0.43, 0.12, '#ecd9ae'); ball(0.1, s * 0.13, 0.2, -0.02, d, { sy: 1.6, sx: 0.5 }); } eyes(0.055, 0.43, 0.165); k.cone(0.02, 0.05, STRAW, 0, y + 0.37, 0.16, { rx: Math.PI / 2 }); }
    else if (of === 'hare') { ball(0.16, 0, 0.16, -0.04, c, { sy: 1.2 }); ball(0.11, 0, 0.38, 0.05); for (const s of [-1, 1]) { k.box(0.045, 0.24, 0.03, c, s * 0.045, y + 0.44, 0.01, { rx: -0.15 }); k.cyl(0.03, 0.03, 0.16, d, s * 0.07, y, 0.1); } eyes(0.06, 0.4, 0.135); ball(0.05, 0, 0.1, -0.2, '#ecd9ae'); }
    else if (of === 'hedgehog') { ball(0.2, 0, 0.12, -0.03, d, { sy: 0.8 }); for (let i = 0; i < 14; i++) k.cone(0.025, 0.09, c, Math.cos(i * 2.4) * 0.13, y + 0.16 + (i % 3) * 0.035, -0.05 + Math.sin(i * 2.4) * 0.12, { rx: Math.sin(i * 2.4) * 0.5, rz: -Math.cos(i * 2.4) * 0.5 }); k.cone(0.08, 0.16, c, 0, y + 0.02, 0.2, { rx: Math.PI / 2 }); eyes(0.05, 0.13, 0.17); }
    else if (of === 'fox') { ball(0.15, 0, 0.16, -0.05, '#b9743f', { sy: 1.25 }); ball(0.11, 0, 0.38, 0.03, '#b9743f'); k.cone(0.05, 0.13, '#ecd9ae', 0, y + 0.29, 0.15, { rx: Math.PI / 2 }); for (const s of [-1, 1]) k.cone(0.04, 0.12, d, s * 0.07, y + 0.45, 0.02); k.cone(0.08, 0.32, '#b9743f', 0.16, y + 0.0, -0.1, { rz: -0.5 }); eyes(0.05, 0.4, 0.125); }
    else if (of === 'deer') { ball(0.15, 0, 0.24, -0.04, c, { sz: 1.4 }); for (const s of [-1, 1]) for (const z of [-0.14, 0.08]) k.cyl(0.02, 0.02, 0.2, d, s * 0.07, y, z); k.cyl(0.05, 0.07, 0.24, c, 0, y + 0.28, 0.12, { rx: 0.35 }); ball(0.075, 0, 0.54, 0.2, c, { sz: 1.4 }); for (const s of [-1, 1]) { k.cyl(0.01, 0.014, 0.2, STRAW, s * 0.05, y + 0.58, 0.14, { rz: -s * 0.4 }); k.cyl(0.008, 0.01, 0.1, STRAW, s * 0.11, y + 0.68, 0.16, { rx: 0.5 }); } eyes(0.05, 0.56, 0.25); }
    else if (of === 'heron') { k.cyl(0.015, 0.015, 0.3, d, 0.02, y, 0); ball(0.12, 0, 0.38, -0.02, c, { sz: 1.5 }); k.cyl(0.025, 0.035, 0.3, c, 0, y + 0.42, 0.13, { rx: 0.2 }); ball(0.06, 0, 0.74, 0.17); k.cone(0.02, 0.22, STRAW, 0, y + 0.62, 0.3, { rx: Math.PI / 2 }); eyes(0.04, 0.75, 0.2); }
    else if (of === 'otter') { ball(0.13, 0, 0.18, 0, d, { sy: 1.6 }); ball(0.1, 0, 0.44, 0.03, d); ball(0.05, 0, 0.4, 0.11, '#ecd9ae'); for (const s of [-1, 1]) { ball(0.03, s * 0.08, 0.51, 0.01, d); k.cyl(0.025, 0.025, 0.16, d, s * 0.08, y + 0.2, 0.09, { rx: 0.8 }); } eyes(0.045, 0.47, 0.115); k.cone(0.05, 0.3, d, 0, y - 0.05, -0.18, { rx: -1.2 }); }
    else if (of === 'snail') { k.cyl(0.05, 0.06, 0.4, c, 0, y - 0.13, 0.04, { rx: Math.PI / 2 }); k.cyl(0.05, 0.05, 0.14, c, 0, y + 0.04, 0.22); for (const s of [-1, 1]) k.cyl(0.008, 0.008, 0.1, c, s * 0.03, y + 0.16, 0.23, { rz: -s * 0.3 }); k.cyl(0.17, 0.17, 0.1, d, 0, y + 0.13, -0.04, { rz: Math.PI / 2, seg: 10 }); k.cyl(0.1, 0.1, 0.14, STRAW, 0, y + 0.11, -0.04, { rz: Math.PI / 2, seg: 9 }); }
    else { ball(0.15, 0, 0.18, 0, c, { sz: 1.15 }); ball(0.1, 0, 0.36, 0.06); ball(0.1, 0, 0.17, 0.09, '#d8694a'); k.cone(0.02, 0.07, STRAW, 0, y + 0.33, 0.17, { rx: Math.PI / 2 }); k.box(0.07, 0.02, 0.2, d, 0, y + 0.18, -0.2, { rx: 0.4 }); eyes(0.045, 0.38, 0.14); }
  },
};
