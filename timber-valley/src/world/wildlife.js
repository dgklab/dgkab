// Gentle wildlife. Animals never threaten; they drift away from the player
// and are logged in the journal when noticed.
import * as THREE from 'three';
import { mat } from './materials.js';
import { SITE_BY_ID } from '../data/restoration.js';
import { noticeMultiplier } from '../systems/perks.js';

export function deerModel(color = '#9a6b45') {
  const g = new THREE.Group();
  const body = mat(color), dark = mat('#4a3528'), light = mat('#efe3cf');
  const add = (geo, m, x, y, z, parent = g) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh; };
  add(new THREE.BoxGeometry(0.18, 0.2, 0.5), body, 0, 0.5, 0);
  const legs = [];
  for (const [x, z] of [[-0.06, 0.18], [0.06, 0.18], [-0.06, -0.18], [0.06, -0.18]]) {
    const hip = new THREE.Group(); hip.position.set(x, 0.42, z); g.add(hip);
    add(new THREE.BoxGeometry(0.04, 0.4, 0.04), body, 0, -0.2, 0, hip); add(new THREE.BoxGeometry(0.045, 0.04, 0.05), dark, 0, -0.4, 0, hip);
    legs.push(hip);
  }
  const neck = new THREE.Group(); neck.position.set(0, 0.58, 0.22); g.add(neck);
  add(new THREE.BoxGeometry(0.08, 0.25, 0.09), body, 0, 0.1, 0.02, neck);
  const head = add(new THREE.BoxGeometry(0.1, 0.1, 0.2), body, 0, 0.24, 0.07, neck);
  add(new THREE.BoxGeometry(0.04, 0.04, 0.03), dark, 0, 0.23, 0.18, neck);
  for (const s of [-1, 1]) add(new THREE.ConeGeometry(0.03, 0.1, 4), body, s * 0.05, 0.32, 0.0, neck).rotation.z = s * -0.5;
  add(new THREE.BoxGeometry(0.06, 0.06, 0.03), light, 0, 0.55, -0.26);
  g.userData = { legs, neck, head };
  return g;
}

// A deer's frame, shorter in the neck, with two horns that hook backwards.
function chamoisModel() {
  const g = deerModel('#7a6350'), { neck } = g.userData;
  for (const s of [-1, 1]) { const horn = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.2, 4), mat('#2f2823')); horn.position.set(s * 0.03, 0.38, 0.05); horn.rotation.x = -0.35; neck.add(horn); }
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.03, 0.18), mat('#efe3cf')); stripe.position.set(0, 0.2, 0.085); neck.add(stripe);
  return g;
}

export function foxModel() {
  const g = new THREE.Group();
  const orange = mat('#c8632e'), white = mat('#f0e6d6'), dark = mat('#2f2622');
  const add = (geo, m, x, y, z, parent = g) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh; };
  add(new THREE.BoxGeometry(0.14, 0.13, 0.36), orange, 0, 0.24, 0);
  const legs = [];
  for (const [x, z] of [[-0.04, 0.12], [0.04, 0.12], [-0.04, -0.12], [0.04, -0.12]]) {
    const hip = new THREE.Group(); hip.position.set(x, 0.2, z); g.add(hip);
    add(new THREE.BoxGeometry(0.035, 0.2, 0.035), dark, 0, -0.1, 0, hip); legs.push(hip);
  }
  const neck = new THREE.Group(); neck.position.set(0, 0.3, 0.18); g.add(neck);
  add(new THREE.BoxGeometry(0.13, 0.11, 0.12), orange, 0, 0.02, 0.03, neck);
  add(new THREE.ConeGeometry(0.045, 0.12, 4), white, 0, 0.0, 0.14, neck).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) add(new THREE.ConeGeometry(0.03, 0.08, 4), orange, s * 0.04, 0.1, 0.02, neck);
  const tail = add(new THREE.ConeGeometry(0.06, 0.32, 5), orange, 0, 0.24, -0.3);
  tail.rotation.x = -2.2;
  add(new THREE.ConeGeometry(0.03, 0.08, 5), white, 0, 0.18, -0.43).rotation.x = -2.2;
  g.userData = { legs, neck, tail };
  return g;
}

export function birdModel(color = '#6b5a4a', breast = '#d8743a') {
  const g = new THREE.Group();
  const add = (geo, m, x, y, z) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); g.add(mesh); return mesh; };
  add(new THREE.SphereGeometry(0.05, 6, 4), mat(color), 0, 0, 0).scale.set(1, 0.9, 1.4);
  add(new THREE.SphereGeometry(0.035, 6, 4), mat(breast), 0, -0.01, 0.03);
  const wings = [-1, 1].map((s) => { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.07), mat(color, { side: 'double' })); w.position.set(s * 0.07, 0.01, 0); g.add(w); w.rotation.x = -Math.PI / 2; return w; });
  g.userData = { wings };
  return g;
}

function butterflyModel(color = '#f2dd5a') {
  const g = new THREE.Group();
  const wings = [-1, 1].map((s) => { const w = new THREE.Mesh(new THREE.CircleGeometry(0.05, 6), mat(color, { side: 'double' })); w.position.set(s * 0.04, 0, 0); w.rotation.x = -Math.PI / 2; g.add(w); return w; });
  g.userData = { wings };
  return g;
}

// Small four-legged animals: { neck, legs } like the others, so they walk the
// same way.
function hareModel() {
  const g = new THREE.Group(), fur = mat('#a08a6c'), pale = mat('#eee6d8'), dark = mat('#3b3029');
  const add = (geo, m, x, y, z, parent = g) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh; };
  add(new THREE.IcosahedronGeometry(0.12, 1), fur, 0, 0.17, -0.06).scale.set(0.85, 1, 1.25);
  add(new THREE.IcosahedronGeometry(0.045, 0), pale, 0, 0.17, -0.21);
  const legs = [];
  for (const [x, z, h] of [[-0.05, 0.08, 0.13], [0.05, 0.08, 0.13], [-0.07, -0.1, 0.1], [0.07, -0.1, 0.1]]) { const hip = new THREE.Group(); hip.position.set(x, h, z); g.add(hip); add(new THREE.BoxGeometry(0.035, h, z < 0 ? 0.1 : 0.035), fur, 0, -h / 2, z < 0 ? 0.02 : 0, hip); legs.push(hip); }
  const neck = new THREE.Group(); neck.position.set(0, 0.24, 0.08); g.add(neck);
  add(new THREE.IcosahedronGeometry(0.07, 1), fur, 0, 0.03, 0.03, neck).scale.set(0.85, 0.95, 1.1);
  for (const s of [-1, 1]) { const ear = add(new THREE.BoxGeometry(0.03, 0.17, 0.02), fur, s * 0.028, 0.15, -0.015, neck); ear.rotation.set(-0.25, 0, -s * 0.12); add(new THREE.BoxGeometry(0.03, 0.03, 0.02), dark, s * 0.039, 0.235, -0.036, neck); add(new THREE.BoxGeometry(0.012, 0.018, 0.018), dark, s * 0.056, 0.045, 0.06, neck); }
  g.userData = { legs, neck };
  return g;
}
// Round, brown and usually sitting down.
function marmotModel() {
  const g = new THREE.Group(), fur = mat('#8a6a48'), pale = mat('#c9a878'), dark = mat('#2c2420');
  const add = (geo, m, x, y, z, parent = g) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh; };
  add(new THREE.IcosahedronGeometry(0.13, 1), fur, 0, 0.13, -0.04).scale.set(0.95, 0.9, 1.35);
  add(new THREE.IcosahedronGeometry(0.09, 1), pale, 0, 0.11, 0.07).scale.set(0.9, 1, 0.7);
  const legs = [];
  for (const [x, z] of [[-0.07, 0.07], [0.07, 0.07], [-0.08, -0.13], [0.08, -0.13]]) { const hip = new THREE.Group(); hip.position.set(x, 0.06, z); g.add(hip); add(new THREE.BoxGeometry(0.04, 0.06, 0.06), dark, 0, -0.03, 0.01, hip); legs.push(hip); }
  const neck = new THREE.Group(); neck.position.set(0, 0.2, 0.09); g.add(neck);
  add(new THREE.IcosahedronGeometry(0.075, 1), fur, 0, 0.02, 0.03, neck); add(new THREE.BoxGeometry(0.06, 0.045, 0.05), pale, 0, 0, 0.095, neck); add(new THREE.BoxGeometry(0.022, 0.016, 0.01), dark, 0, 0.015, 0.122, neck);
  for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.012, 0.018, 0.012), dark, s * 0.045, 0.04, 0.085, neck); add(new THREE.BoxGeometry(0.02, 0.03, 0.015), fur, s * 0.055, 0.085, 0.015, neck); }
  const tail = add(new THREE.ConeGeometry(0.035, 0.16, 5), dark, 0, 0.1, -0.25); tail.rotation.x = -1.9;
  g.userData = { legs, neck };
  return g;
}

function hedgehogModel() {
  const g = new THREE.Group(), spines = mat('#6d5a47'), tip = mat('#a8927a'), face = mat('#d8bd98'), dark = mat('#2c2420');
  const add = (geo, m, x, y, z, parent = g) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh; };
  add(new THREE.IcosahedronGeometry(0.13, 1), spines, 0, 0.11, -0.02).scale.set(0.9, 0.8, 1.15);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, h = (i % 5) / 5, r = Math.sqrt(1 - h * h); const c = add(new THREE.ConeGeometry(0.014, 0.06, 3), i % 2 ? tip : spines, Math.cos(a) * r * 0.115, 0.12 + h * 0.1, -0.03 + Math.sin(a) * r * 0.13); c.lookAt(Math.cos(a) * r * 2, 0.12 + h * 2, Math.sin(a) * r * 2 - 0.4); c.rotateX(Math.PI / 2); }
  const legs = [];
  for (const [x, z] of [[-0.06, 0.06], [0.06, 0.06], [-0.06, -0.08], [0.06, -0.08]]) { const hip = new THREE.Group(); hip.position.set(x, 0.05, z); g.add(hip); add(new THREE.BoxGeometry(0.03, 0.05, 0.04), face, 0, -0.025, 0, hip); legs.push(hip); }
  const neck = new THREE.Group(); neck.position.set(0, 0.09, 0.1); g.add(neck);
  const snout = add(new THREE.ConeGeometry(0.06, 0.13, 6), face, 0, 0, 0.05, neck); snout.rotation.x = Math.PI / 2;
  add(new THREE.IcosahedronGeometry(0.017, 0), dark, 0, 0, 0.12, neck);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.012, 0.016, 0.016), dark, s * 0.036, 0.025, 0.05, neck);
  g.userData = { legs, neck };
  return g;
}

// The house is most of it.
function snailModel() {
  const g = new THREE.Group(), skin = mat('#b9a184'), shell = mat('#a8693c'), pale = mat('#d9b27c'), dark = mat('#3b3029');
  const add = (geo, m, x, y, z, parent = g) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh; };
  add(new THREE.IcosahedronGeometry(0.05, 1), skin, 0, 0.022, 0).scale.set(0.7, 0.42, 2);
  const whorl = (r, w, m, y, z) => { const c = add(new THREE.CylinderGeometry(r, r, w, 10), m, 0, y, z); c.rotation.z = Math.PI / 2; };
  whorl(0.062, 0.05, shell, 0.078, -0.022); whorl(0.043, 0.064, pale, 0.076, -0.018); whorl(0.024, 0.076, shell, 0.074, -0.014);
  const neck = new THREE.Group(); neck.position.set(0, 0.035, 0.08); g.add(neck);
  add(new THREE.IcosahedronGeometry(0.024, 1), skin, 0, 0.005, 0.01, neck);
  for (const s of [-1, 1]) { const horn = add(new THREE.CylinderGeometry(0.003, 0.004, 0.05, 4), skin, s * 0.014, 0.04, 0.02, neck); horn.rotation.z = -s * 0.3; add(new THREE.IcosahedronGeometry(0.007, 0), dark, s * 0.022, 0.065, 0.02, neck); }
  g.userData = { legs: [], neck };
  return g;
}

// Long, low and wet.
export function otterModel() {
  const g = new THREE.Group(), fur = mat('#5f4634'), pale = mat('#c7ac8b'), dark = mat('#2c2420');
  const add = (geo, m, x, y, z, parent = g) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh; };
  add(new THREE.IcosahedronGeometry(0.1, 1), fur, 0, 0.12, -0.03).scale.set(0.85, 0.8, 2.1);
  const legs = [];
  for (const [x, z] of [[-0.06, 0.11], [0.06, 0.11], [-0.06, -0.14], [0.06, -0.14]]) { const hip = new THREE.Group(); hip.position.set(x, 0.07, z); g.add(hip); add(new THREE.BoxGeometry(0.035, 0.07, 0.05), fur, 0, -0.035, 0.01, hip); legs.push(hip); }
  const neck = new THREE.Group(); neck.position.set(0, 0.15, 0.17); g.add(neck);
  add(new THREE.IcosahedronGeometry(0.068, 1), fur, 0, 0.02, 0.03, neck).scale.set(1, 0.85, 1.1); add(new THREE.IcosahedronGeometry(0.045, 1), pale, 0, 0.0, 0.075, neck); add(new THREE.IcosahedronGeometry(0.014, 0), dark, 0, 0.022, 0.118, neck);
  for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.012, 0.016, 0.014), dark, s * 0.036, 0.045, 0.082, neck); add(new THREE.IcosahedronGeometry(0.014, 0), fur, s * 0.055, 0.06, 0.02, neck); }
  const tail = add(new THREE.ConeGeometry(0.045, 0.34, 6), fur, 0, 0.09, -0.36); tail.rotation.x = -Math.PI / 2 - 0.15;
  g.userData = { legs, neck };
  return g;
}
// Tall and grey, on one leg.
function heronModel() {
  const g = new THREE.Group(), grey = mat('#8d9aa6'), pale = mat('#eef0ee'), dark = mat('#2d3440'), beak = mat('#d9a441');
  const add = (geo, m, x, y, z, parent = g) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh; };
  add(new THREE.IcosahedronGeometry(0.12, 1), grey, 0, 0.52, -0.03).scale.set(0.8, 0.85, 1.5);
  const tail = add(new THREE.ConeGeometry(0.06, 0.2, 5), dark, 0, 0.47, -0.22); tail.rotation.x = -1.9;
  add(new THREE.CylinderGeometry(0.01, 0.012, 0.46, 4), beak, 0.03, 0.22, 0);
  const up = add(new THREE.CylinderGeometry(0.01, 0.01, 0.2, 4), beak, -0.03, 0.36, 0.05); up.rotation.x = 0.9;
  const neck = new THREE.Group(); neck.position.set(0, 0.58, 0.11); g.add(neck);
  const n1 = add(new THREE.CylinderGeometry(0.025, 0.04, 0.2, 6), pale, 0, 0.08, 0.03, neck); n1.rotation.x = 0.45; const n2 = add(new THREE.CylinderGeometry(0.022, 0.026, 0.17, 6), pale, 0, 0.23, 0.045, neck); n2.rotation.x = -0.25;
  add(new THREE.IcosahedronGeometry(0.042, 1), pale, 0, 0.33, 0.04, neck).scale.set(0.8, 0.85, 1.2);
  const b = add(new THREE.ConeGeometry(0.016, 0.17, 5), beak, 0, 0.325, 0.16, neck); b.rotation.x = Math.PI / 2;
  const crest = add(new THREE.ConeGeometry(0.014, 0.16, 4), dark, 0, 0.35, -0.05, neck); crest.rotation.x = -1.9;
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.008, 0.01, 0.01), dark, s * 0.034, 0.335, 0.07, neck);
  g.userData = { neck };
  return g;
}
function swanModel() {
  const g = new THREE.Group(), white = mat('#f7f5ee'), beak = mat('#dd7f35'), dark = mat('#2b2624');
  const add = (geo, m, x, y, z) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = true; g.add(mesh); return mesh; };
  add(new THREE.IcosahedronGeometry(0.16, 1), white, 0, 0.06, 0).scale.set(0.85, 0.7, 1.45);
  for (const s of [-1, 1]) { const w = add(new THREE.IcosahedronGeometry(0.11, 1), white, s * 0.08, 0.13, -0.05); w.scale.set(0.5, 0.75, 1.6); w.rotation.x = 0.2; }
  const tail = add(new THREE.ConeGeometry(0.05, 0.14, 5), white, 0, 0.13, -0.25); tail.rotation.x = -1.2;
  const n1 = add(new THREE.CylinderGeometry(0.03, 0.045, 0.24, 6), white, 0, 0.2, 0.22); n1.rotation.x = 0.2; const n2 = add(new THREE.CylinderGeometry(0.026, 0.03, 0.17, 6), white, 0, 0.38, 0.225); n2.rotation.x = -0.25;
  add(new THREE.IcosahedronGeometry(0.045, 1), white, 0, 0.46, 0.225).scale.set(0.85, 0.85, 1.25);
  const b = add(new THREE.ConeGeometry(0.02, 0.09, 5), beak, 0, 0.45, 0.31); b.rotation.x = Math.PI / 2; add(new THREE.BoxGeometry(0.03, 0.02, 0.02), dark, 0, 0.465, 0.275);
  return g;
}
export function dragonflyModel() {
  const g = butterflyModel('#cfe9f2'), body = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.012, 0.16, 5), mat('#2f7fc4')); body.rotation.x = Math.PI / 2; body.position.z = -0.03; g.add(body);
  for (const w of g.userData.wings) { w.scale.set(1.5, 0.42, 1); w.position.x *= 1.7; }
  return g;
}

// ---- For the journal: the animals sitting still for their picture. The small
// birds are drawn closer than in the forest, where they are specks in flight.
function perched({ back, breast, cap = back, wing = back, beak = '#3a332c', long = 0.05, big = 1, owl = false, stout = 0.018 }) {
  const g = new THREE.Group();
  const add = (geo, c, x, y, z, sc = [1, 1, 1], r = [0, 0, 0]) => { const m = new THREE.Mesh(geo, typeof c === 'string' ? mat(c) : c); m.position.set(x, y, z); m.scale.set(...sc); m.rotation.set(...r); g.add(m); return m; };
  const ball = (r) => new THREE.IcosahedronGeometry(r, 1);
  add(new THREE.CylinderGeometry(0.03, 0.036, 0.62, 6), '#6b4f38', 0, -0.03, 0, [1, 1, 1], [0, 0, Math.PI / 2]);
  add(ball(0.14), back, 0, 0.17, -0.01, [0.85, 1.05, 1.05], [-0.5, 0, 0]);
  add(ball(0.12), breast, 0, 0.16, 0.045, [0.86, 1.05, 0.9], [-0.4, 0, 0]);
  add(ball(owl ? 0.12 : 0.09), cap, 0, owl ? 0.35 : 0.33, 0.05, owl ? [1.1, 0.95, 0.95] : [1, 1, 1.05]);
  add(new THREE.BoxGeometry(0.07, 0.02, 0.24), wing, 0, 0.04, -0.2, [1, 1, 1], [0.55, 0, 0]);
  for (const s of [-1, 1]) {
    add(ball(0.12), wing, s * 0.095, 0.17, -0.05, [0.3, 0.8, 1.15], [-0.55, 0, 0]);
    add(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 4), beak, s * 0.035, 0.03, 0.03);
    if (owl) { add(ball(0.05), '#e8d9bb', s * 0.05, 0.36, 0.145, [1, 1, 0.4]); add(ball(0.022), '#231d18', s * 0.05, 0.36, 0.17, [1, 1, 0.5]); }
    else add(ball(0.014), '#1f1b18', s * 0.058, 0.35, 0.12);
  }
  add(new THREE.ConeGeometry(stout, long, 5), beak, 0, owl ? 0.335 : 0.33, 0.14 + long / 2, [1, 1, 1], [Math.PI / 2, 0, 0]);
  g.scale.setScalar(big);
  return g;
}
function resting(color, spot, body = '#4a3b2a') {
  const g = new THREE.Group();
  for (const s of [-1, 1]) for (const [r, x, z] of [[0.13, 0.115, 0.07], [0.095, 0.09, -0.1]]) {
    const w = new THREE.Mesh(new THREE.CircleGeometry(r, 7), mat(color, { side: 'double' })); w.position.set(s * x, 0.05, z); w.rotation.set(-Math.PI / 2, s * 0.35, 0); g.add(w);
    const d = new THREE.Mesh(new THREE.CircleGeometry(r * 0.22, 6), mat(spot, { side: 'double' })); d.position.set(s * x, 0.062, z); d.rotation.copy(w.rotation); g.add(d);
  }
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.01, 0.26, 5), mat(body)); b.rotation.x = Math.PI / 2; b.position.y = 0.05; g.add(b);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 3), mat(body)); f.position.set(s * 0.03, 0.09, 0.17); f.rotation.set(0.9, 0, s * -0.4); g.add(f); }
  return g;
}
function fireflies() {
  const g = new THREE.Group();
  for (const [x, y, z, s] of [[0, 0, 0, 1], [0.22, 0.2, -0.06, 0.72], [-0.24, 0.16, 0.02, 0.6]]) {
    const add = (geo, m, a, b, c, r = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x + a * s, y + b * s, z + c * s); q.scale.multiplyScalar(s); q.rotation.z = r; g.add(q); return q; };
    add(new THREE.IcosahedronGeometry(0.05, 1), mat('#3a3128'), 0, 0, 0.06).scale.set(s, s * 0.8, s * 1.5);
    add(new THREE.IcosahedronGeometry(0.055, 1), mat('#f3e36a', { emissive: '#f2d83c', emissiveIntensity: 0.9 }), 0, -0.01, -0.05).scale.set(s, s * 0.9, s * 1.3);
    for (const k of [-1, 1]) add(new THREE.CircleGeometry(0.07, 6), mat('#cfd6c8', { side: 'double' }), k * 0.06, 0.05, 0, k * 0.5).rotation.x = -1.2;
  }
  return g;
}
const PORTRAITS = {
  robin: () => perched({ back: '#7b6248', breast: '#d8662f', wing: '#6a543e' }), deer: () => deerModel(), fox: foxModel, butterfly: () => resting('#f2dd5a', '#e08a2c'), firefly: fireflies,
  owl: () => perched({ back: '#7a5b3c', breast: '#c9a878', cap: '#83633f', wing: '#5f462e', beak: '#d9b25a', owl: true, big: 1.2 }), snail: snailModel, hare: hareModel,
  woodpecker: () => perched({ back: '#26262c', breast: '#efe8da', cap: '#c8372f', wing: '#34343c', long: 0.12 }), hedgehog: hedgehogModel, chamois: chamoisModel,
  eagle: () => perched({ back: '#4b3626', breast: '#5d4430', cap: '#a8803f', wing: '#3b2a1e', beak: '#d9a441', long: 0.08, stout: 0.03, big: 1.6 }), marmot: marmotModel,
  crossbill: () => perched({ back: '#8d3a2c', breast: '#d0573c', wing: '#5a3128', long: 0.07, stout: 0.024 }), heron: heronModel, swan: swanModel,
  dragonfly: () => { const g = dragonflyModel(); g.scale.setScalar(2); return g; }, otter: otterModel,
  kingfisher: () => perched({ back: '#2277b8', breast: '#e08436', cap: '#1f6cab', wing: '#1c5f97', beak: '#26262c', long: 0.17 }), moth: () => resting('#cfeac0', '#b07fb0', '#efeee2'),
};
export const animalPortrait = (id) => PORTRAITS[id]();

export class Wildlife {
  constructor(game, scene, heightAt, particles) {
    this.game = game; this.scene = scene; this.heightAt = heightAt; this.particles = particles;
    this.animals = [];
    const t = game.terrain;
    const spawnNear = (cx, cz, r) => {
      for (let i = 0; i < 60; i++) {
        const x = Math.floor(cx + (Math.random() - 0.5) * 2 * r), z = Math.floor(cz + (Math.random() - 0.5) * 2 * r);
        if (game.walkable(x, z) && game.regionAt(x, z) !== 2) return [x + 0.5, z + 0.5];
      }
      return [cx, cz];
    };
    this.fireflyTimer = 0; this.moteTimer = 0;
    if (t.place === 'alpine') {
      for (const [x, z] of [[14, 24], [22, 22], [48, 26]]) this.addWalker('chamois', chamoisModel(), spawnNear(x, z, 5), 1.2);
      for (let i = 0; i < 4; i++) this.addBird(i);
      this.addBird(3, '#4b3626', '#a8803f');
      Object.assign(this.last, { species: 'eagle', center: new THREE.Vector3(t.lake.x, 0, t.lake.z), r: 11, h: 6.2, speed: 0.16 }); this.last.model.scale.setScalar(3.2);
      for (let i = 0; i < 4; i++) this.addButterfly(spawnNear(t.start.x, t.start.z, 9), '#f3f0ea');
    } else if (t.place === 'meadow') {
      // Herons stand where the river is shallow; a swan has the mere.
      for (const [x, z] of [[33, 12], [32, 45], [48, 21]]) { const at = this.shore(x, z); if (at) this.addHeron(at); }
      this.addSwan(t.lake.x, t.lake.z, t.lake.r - 0.6, 0); this.addSwan(t.lake.x, t.lake.z, t.lake.r - 0.6, 0.35);
      this.addWalker('deer', deerModel('#9a6b45'), spawnNear(48, 26, 6), 0.9);
      for (let i = 0; i < 5; i++) this.addBird(i);
      for (let i = 0; i < 7; i++) { const at = this.shore(24 + (i % 3) * 9, 14 + i * 7); if (at) { this.addButterfly(at, '#cfe9f2', dragonflyModel()); this.last.species = 'dragonfly'; } }
      for (let i = 0; i < 4; i++) this.addButterfly(spawnNear(t.pois.ring_stones.x, t.pois.ring_stones.z, 7), i % 2 ? '#f3f0ea' : '#f2dd5a');
    } else {
    const meadow = [26, 34];
    for (let i = 0; i < 2; i++) this.addWalker('deer', deerModel(i ? '#a5754c' : '#8f6340'), spawnNear(meadow[0], meadow[1], 7), 0.9);
    this.addWalker('deer', deerModel('#9a6b45'), spawnNear(48, 30, 6), 0.9);
    this.addWalker('fox', foxModel(), spawnNear(14, 26, 6), 1.5);
    for (let i = 0; i < 7; i++) this.addBird(i);
    for (let i = 0; i < 6; i++) this.addButterfly(spawnNear(meadow[0], meadow[1], 9), i % 3 === 0 ? '#f3f0ea' : '#f2dd5a');
    }
    this.addWalker('snail', snailModel(), spawnNear(t.start.x, t.start.z, 4), 0.07); this.last.model.scale.setScalar(1.9); this.last.model.visible = false;
    for (const c of game.state.sites ?? []) if (c.done) this.settle(SITE_BY_ID[c.id].brings, c);
    this.waterTiles = [];
    for (let z = 0; z < t.H; z++) for (let x = 0; x < t.W; x++) if (t.tiles[z * t.W + x] === 2) this.waterTiles.push([x + 0.5, z + 0.5]);
  }

  // The bank nearest to a place: dry ground with water beside it.
  shore(cx, cz, reach = 12) {
    const t = this.game.terrain, wet = (x, z) => t.tiles[z * t.W + x] === 2; let best = null, bd = reach;
    for (let z = Math.max(1, Math.floor(cz - reach)); z < Math.min(t.H - 1, cz + reach); z++) for (let x = Math.max(1, Math.floor(cx - reach)); x < Math.min(t.W - 1, cx + reach); x++) {
      const d = Math.hypot(x - cx, z - cz);
      if (d < bd && !wet(x, z) && !this.game.isOccupied(x, z) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => wet(x + dx, z + dz))) { bd = d; best = [x + 0.5, z + 0.5]; }
    }
    return best;
  }
  // A free spot two or three steps away.
  beside(p) {
    for (let i = 0; i < 20; i++) { const a = Math.random() * 7, r = 1.2 + Math.random() * 1.3, x = Math.floor(p.x + Math.cos(a) * r), z = Math.floor(p.z + Math.sin(a) * r); if (this.game.walkable(x, z)) return [x + 0.5, z + 0.5]; }
    return null;
  }
  addHeron([x, z]) {
    const m = heronModel(); m.scale.setScalar(1.35); m.position.set(x, this.heightAt(x, z), z); m.rotation.y = Math.random() * 6; this.scene.add(m);
    this.animals.push({ kind: 'heron', model: m, t: Math.random() * 20 });
  }
  addSwan(x, z, r, behind) {
    const m = swanModel(); m.scale.setScalar(behind ? 1.2 : 1.4); this.scene.add(m);
    this.animals.push({ kind: 'swan', model: m, x, z, r, a: -behind });
  }

  // An animal that has moved in at a healed site, and stays around it.
  settle(kind, c) {
    const x = c.x + 0.5, z = c.z + 0.5;
    if (kind === 'kingfisher') {
      const at = this.shore(x, z) ?? [x, z];
      this.addBird(3, '#2277b8', '#e08436'); Object.assign(this.last, { species: kind, center: new THREE.Vector3(at[0], 0, at[1]), r: 2.6, h: 1.1, speed: 1.1 }); this.last.model.scale.setScalar(1.3);
    } else if (kind === 'woodpecker' || kind === 'crossbill') { this.addBird(3, ...(kind === 'crossbill' ? ['#8d3a2c', '#d0573c'] : ['#26262c', '#c8372f'])); Object.assign(this.last, { species: kind, center: new THREE.Vector3(x, 0, z), r: 2.4, h: 3 }); } else if (kind === 'moth') { this.addButterfly([x, z], '#cfeed0'); Object.assign(this.last, { species: kind, night: true }); this.last.model.scale.setScalar(1.5); } else {
      let at = [x, z];
      for (let i = 0; i < 40; i++) { const tx = c.x + Math.floor(Math.random() * 7) - 3, tz = c.z + Math.floor(Math.random() * 7) - 3; if (this.game.walkable(tx, tz)) { at = [tx + 0.5, tz + 0.5]; break; } }
      this.addWalker(kind, kind === 'hare' ? hareModel() : kind === 'marmot' ? marmotModel() : kind === 'otter' ? otterModel() : hedgehogModel(), at, { hare: 1.7, marmot: 0.8, otter: 1.3 }[kind] ?? 0.45);
      this.last.home = [x, z]; this.last.model.scale.setScalar(1.5);
    }
    return this.last;
  }
  get last() { return this.animals[this.animals.length - 1]; }
  addWalker(kind, model, [x, z], speed) {
    model.position.set(x, this.heightAt(x, z), z);
    this.scene.add(model);
    this.animals.push({ kind, model, speed, target: null, idle: Math.random() * 4, phase: 0, flee: 0 });
  }
  addBird(i, back = i % 3 ? '#6b5a4a' : '#4a4a52', breast = i % 3 ? '#d8743a' : '#e7e0d0') {
    const m = birdModel(back, breast);
    this.scene.add(m);
    this.animals.push({ kind: 'bird', model: m, center: new THREE.Vector3(18 + Math.random() * 25, 0, 18 + Math.random() * 25), r: 3 + Math.random() * 5, a: Math.random() * 6, h: 4 + Math.random() * 2.5, speed: 0.35 + Math.random() * 0.25 });
  }
  addButterfly([x, z], color, m = butterflyModel(color)) {
    this.scene.add(m);
    this.animals.push({ kind: 'butterfly', model: m, base: new THREE.Vector3(x, 0, z), t: Math.random() * 100 });
  }

  update(dt, playerPos, daylight, night, season, reduced, wet = 0) {
    const near = noticeMultiplier(this.game.state); // Exploration 4
    const g = this.game;
    for (const a of this.animals) {
      const m = a.model;
      if (a.kind === 'bird') {
        a.a += dt * a.speed;
        const birdhouse = g.state.buildings.find((b) => b.type === 'birdhouse');
        if (birdhouse && !a.species && !a.home && Math.random() < 0.3) a.home = true;
        const c = a.home && birdhouse ? new THREE.Vector3(birdhouse.x + 0.5, 0, birdhouse.z + 0.5) : a.center;
        const x = c.x + Math.cos(a.a) * a.r, z = c.z + Math.sin(a.a) * a.r;
        m.position.set(x, this.heightAt(x, z) + a.h + Math.sin(a.a * 3) * 0.3, z);
        m.rotation.y = -a.a;
        const flap = Math.sin(performance.now() / 60 + a.r * 10) * (reduced ? 0.3 : 0.9);
        m.userData.wings[0].rotation.y = flap; m.userData.wings[1].rotation.y = -flap;
        m.visible = night < 0.5; // birds roost at night
        if (m.visible && m.position.distanceTo(playerPos) < (a.species === 'eagle' ? 13 : 9) * near) g.seeWildlife(a.species ?? 'robin');
        continue;
      }
      if (a.kind === 'butterfly') {
        a.t += dt;
        const vis = (a.night ? night > 0.4 : daylight > 0.3) && season !== 'winter';
        m.visible = vis;
        if (!vis) continue;
        const x = a.base.x + Math.sin(a.t * 0.5) * 1.5 + Math.sin(a.t * 1.7) * 0.4, z = a.base.z + Math.cos(a.t * 0.4) * 1.5;
        m.position.set(x, this.heightAt(x, z) + 0.6 + Math.sin(a.t * 3) * 0.2, z);
        m.rotation.y = a.t * 0.5;
        const f = Math.sin(a.t * 25) * 1.1;
        m.userData.wings[0].rotation.y = f; m.userData.wings[1].rotation.y = -f;
        if (m.position.distanceTo(playerPos) < 5 * near) g.seeWildlife(a.species ?? 'butterfly');
        continue;
      }
      if (a.kind === 'heron') {
        // Stands; looks; and now and then, very suddenly, looks closer.
        a.t += dt;
        const c = a.t % 19, dip = !reduced && c > 16 ? Math.sin(Math.min(1, (c - 16) / 3) * Math.PI) : 0;
        m.userData.neck.rotation.set(dip * 1.5, Math.sin(a.t * 0.23) * 0.5 * (1 - dip), 0);
        if (Math.hypot(m.position.x - playerPos.x, m.position.z - playerPos.z) < 7 * near) g.seeWildlife('heron');
        continue;
      }
      if (a.kind === 'swan') {
        a.a += dt * 0.07;
        const long = g.terrain.lake?.long ?? 1.5, x = a.x + Math.cos(a.a) * a.r * long, z = a.z + Math.sin(a.a) * a.r * 0.8;
        m.position.set(x, -0.05 + Math.sin(performance.now() / 900 + a.r) * (reduced ? 0 : 0.008), z);
        m.rotation.y = Math.atan2(-Math.sin(a.a) * long, Math.cos(a.a) * 0.8);
        if (Math.hypot(x - playerPos.x, z - playerPos.z) < 9 * near) g.seeWildlife('swan');
        continue;
      }
      if (a.kind === 'snail') {
        // Out as long as the ground is wet, never far from the forester, and
        // not a bit afraid.
        const out = wet > 0.3 && season !== 'winter', far = Math.hypot(m.position.x - playerPos.x, m.position.z - playerPos.z);
        // Out of sight there is always another one.
        if (out && (!m.visible || far > 16)) { const at = this.beside(playerPos); if (at) { m.position.set(at[0], 0, at[1]); a.target = null; a.idle = 1; m.visible = true; } }
        if (wet < 0.12 && far > 5) m.visible = false;
        if (!m.visible) continue;
        a.flee = 1e-3;
      }
      // Walkers: deer & fox
      const activeFox = a.kind === 'fox' || a.kind === 'hedgehog' ? (night > 0.2 || daylight < 0.5) : true;
      if (a.kind !== 'snail') m.visible = activeFox;
      if (!activeFox) continue;
      const pos = m.position;
      const dp = Math.hypot(pos.x - playerPos.x, pos.z - playerPos.z);
      if (dp < (a.kind === 'snail' ? 3.5 : 7) * near) g.seeWildlife(a.kind);
      if (dp < 2.6 && a.flee <= 0) {
        // Drift away from the player, calmly.
        const ax = pos.x - playerPos.x, az = pos.z - playerPos.z, l = Math.hypot(ax, az) || 1;
        const tx = Math.floor(pos.x + ax / l * 4), tz = Math.floor(pos.z + az / l * 4);
        if (g.walkable(tx, tz)) { a.target = [tx + 0.5, tz + 0.5]; a.flee = 2; }
      }
      a.flee -= dt;
      if (!a.target) {
        a.idle -= dt;
        // Graze: head down
        m.userData.neck.rotation.x = THREE.MathUtils.lerp(m.userData.neck.rotation.x, 0.9, dt * 2);
        if (a.idle <= 0) {
          for (let i = 0; i < 12; i++) {
            const tx = Math.floor(pos.x + (Math.random() - 0.5) * 8), tz = Math.floor(pos.z + (Math.random() - 0.5) * 8);
            if (a.home && Math.hypot(tx - a.home[0], tz - a.home[1]) > 5) continue;
            if (g.walkable(tx, tz) && g.regionAt(tx, tz) === g.regionAt(pos.x, pos.z)) { a.target = [tx + 0.5, tz + 0.5]; break; }
          }
          a.idle = 3 + Math.random() * 6;
        }
      } else {
        m.userData.neck.rotation.x = THREE.MathUtils.lerp(m.userData.neck.rotation.x, 0, dt * 4);
        const dx = a.target[0] - pos.x, dz = a.target[1] - pos.z, d = Math.hypot(dx, dz);
        const sp = a.speed * (a.flee > 0 ? 1.8 : 1);
        if (d < 0.1) a.target = null;
        else {
          const nx = pos.x + dx / d * sp * dt, nz = pos.z + dz / d * sp * dt;
          if (!g.walkable(Math.floor(nx), Math.floor(nz))) a.target = null;
          else { pos.x = nx; pos.z = nz; }
          const want = Math.atan2(dx, dz);
          let diff = want - m.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
          m.rotation.y += diff * Math.min(1, dt * 6);
          a.phase += dt * sp * 9;
        }
      }
      // A hare travels in small leaps.
      pos.y = this.heightAt(pos.x, pos.z) + (a.kind === 'hare' && a.target && !reduced ? Math.abs(Math.sin(a.phase * 0.5)) * 0.16 : 0);
      const legs = m.userData.legs;
      const s = a.target ? Math.sin(a.phase) * 0.5 : 0;
      legs.forEach((l, i) => { l.rotation.x = (i === 0 || i === 3) ? s : -s; });
      if (m.userData.tail) m.userData.tail.rotation.z = Math.sin(performance.now() / 300) * 0.2;
    }

    // Fireflies over the water on warm nights; dust motes in daylight.
    if (night > 0.4 && season !== 'winter') {
      this.fireflyTimer -= dt;
      if (this.fireflyTimer <= 0 && this.waterTiles.length) {
        this.fireflyTimer = 0.25;
        const over = this.waterTiles.filter(([x, z]) => Math.hypot(x - playerPos.x, z - playerPos.z) < 14);
        if (over.length) {
          const [x, z] = over[Math.floor(Math.random() * over.length)];
          this.particles.firefly(new THREE.Vector3(x, this.heightAt(x, z) + 0.5 + Math.random() * 0.6, z));
          if (Math.hypot(x - playerPos.x, z - playerPos.z) < 8 * near) g.seeWildlife('firefly');
        }
      }
    } else if (daylight > 0.5 && !reduced) {
      this.moteTimer -= dt;
      if (this.moteTimer <= 0) {
        this.moteTimer = 0.3;
        this.particles.mote(new THREE.Vector3(playerPos.x + (Math.random() - 0.5) * 10, playerPos.y + 0.5 + Math.random() * 1.5, playerPos.z + (Math.random() - 0.5) * 10));
      }
    }
  }
}
