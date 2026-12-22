// The homes of those who move in, and the things that gather round them
// (data/settlers.js). Each takes a Kit (buildingModels.js): plain colours, so
// that everything around a home can be drawn as one mesh.
import * as THREE from 'three';
import { SPECIES_BY_ID } from '../data/species.js';

const tint = (hex, l, s = 0) => '#' + new THREE.Color(hex).offsetHSL(0, s, l).getHexString();
const wood = (sp) => tint(SPECIES_BY_ID[sp]?.wood ?? '#d9b98a', -0.06, -0.04), bark = (sp) => SPECIES_BY_ID[sp]?.bark ?? '#6b5137';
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
  for (const side of [-1, 1]) for (let i = 0; i < 12; i++) { const a = -0.82 + i * 1.52 / 12, b = a + 1.52 / 12, m = (a + b) / 2, dx = half(b) - half(a), dy = sheer(b) - sheer(a), len = Math.hypot(b - a, dx, dy); k.add(new THREE.BoxGeometry(0.05, 0.03, len * 1.05), k.plainMat(inside), side * half(m), y + sheer(m), m, { ry: side * Math.atan2(dx, b - a), rx: -Math.atan2(dy, b - a) }); }
  for (const z of [-0.36, 0.06, 0.38]) k.box(half(z) * 1.75, 0.03, 0.13, inside, 0, y + 0.17, z);
  k.box(0.05, 0.6, 0.06, tint(color, -0.12), 0, y + 0.02, 0.7, { rx: 0.12 }); k.box(0.05, 0.52, 0.06, tint(color, -0.12), 0, y + 0.02, -0.82, { rx: -0.1 });
}
export const TOUCH_MODELS = {
  t_trestle(k) {
    for (const z of [-0.26, 0.26]) { k.box(0.6, 0.05, 0.07, wood('oak'), 0, 0.36, z); for (const x of [-0.22, 0.22]) for (const s of [-1, 1]) k.box(0.05, 0.4, 0.04, wood('oak'), x, 0, z + s * 0.07, { rx: -s * 0.16 }); }
    for (let i = 0; i < 4; i++) k.box(0.12, 0.035, 1.0 - i * 0.05, tint(wood(i % 2 ? 'oak' : 'pine'), i * 0.01), -0.2 + i * 0.13, 0.41, 0.02 * i);
    k.box(0.3, 0.035, 0.8, wood('cedar'), 0, 0.445, 0.05, { ry: 0.12 });
  },
  t_slip(k, m, { form = 0, paint = 0 } = {}) {
    for (const z of [-0.45, 0.4]) k.box(0.7, 0.12, 0.12, bark('oak'), 0, 0, z);
    if (form === 2 || form === 3) hull(k, 0.14, form === 3 ? HULLS[paint % 3] : wood('oak'));
    else {
      k.box(0.07, 0.09, 1.36, wood('oak'), 0, 0.12, 0); for (const s of [-1, 1]) k.box(0.06, 0.55, 0.06, wood('oak'), 0, 0.12, s * 0.7, { rx: s * 0.22 });
      if (form === 1) for (const z of RIBS) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = i / 4, b = (i + 1) / 4, x0 = half(z) * flare(a), x1 = half(z) * flare(b), y0 = sheer(z) * a, y1 = sheer(z) * b; k.add(new THREE.BoxGeometry(0.035, Math.hypot(x1 - x0, y1 - y0) + 0.02, 0.05), k.plainMat(wood('birch')), s * (x0 + x1) / 2, 0.19 + (y0 + y1) / 2, z, { rz: -s * Math.atan2(x1 - x0, y1 - y0) }); }
    }
    if (form === 3) { k.cyl(0.05, 0.05, 0.1, '#b5694a', 0.44, 0, 0.3); k.cyl(0.045, 0.045, 0.015, HULLS[paint % 3], 0.44, 0.1, 0.3); }
  },
  t_boat(k, m, { paint = 0 } = {}) {
    hull(k, -0.02, HULLS[paint % 3]);
    for (const s of [-1, 1]) k.cyl(0.014, 0.014, 0.95, wood('spruce'), s * 0.1, -0.23, 0.05, { rx: Math.PI / 2 });
    if (paint === 1) { k.cyl(0.02, 0.025, 1.3, wood('spruce'), 0, 0.05, -0.16); k.cyl(0.05, 0.05, 0.9, '#ece4d2', 0.06, 0.12, -0.16, { seg: 6 }); }
    k.glow(new THREE.BoxGeometry(0.09, 0.11, 0.09), '#ffcf86', 0, 0.62, 0.66);
  },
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
