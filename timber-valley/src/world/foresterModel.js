// The forester's body: one mesh, vertex coloured, with every part tied to a
// bone. A single skinned mesh gives real elbows and knees for one draw call.
//
// Parts are placed in the standing pose, in metres before the figure's scale;
// the feet are at y = 0 and the face looks towards +z, so the right side is -x.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/addons/BufferGeometryUtils.js';

// name: [parent, x, y, z] in the standing pose.
export const THIGH = 0.14, SHIN = 0.145, HIP = THIGH + SHIN;
export const BONES = {
  hips: [null, 0, HIP, 0],
  chest: ['hips', 0, 0.33, 0],
  head: ['chest', 0, 0.6, 0],
  eyes: ['head', 0, 0.722, 0.12],
  brows: ['head', 0, 0.765, 0.12],
  pack: ['chest', 0, 0.45, -0.13],
  armR: ['chest', -0.128, 0.535, 0], foreR: ['armR', -0.14, 0.425, 0], handR: ['foreR', -0.14, 0.315, 0],
  armL: ['chest', 0.128, 0.535, 0], foreL: ['armL', 0.14, 0.425, 0], handL: ['foreL', 0.14, 0.315, 0],
  legR: ['hips', -0.06, HIP, 0], shinR: ['legR', -0.06, HIP - THIGH, 0],
  legL: ['hips', 0.06, HIP, 0], shinL: ['legL', 0.06, HIP - THIGH, 0],
};
export const BONE_NAMES = Object.keys(BONES);

export const shade = (hex, k) => { const c = new THREE.Color(hex); return (k < 0 ? c.lerp(new THREE.Color('#2a1a14'), -k) : c.lerp(new THREE.Color('#ffffff'), k)); };

// Collects coloured parts and bakes them into one geometry.
export class Parts {
  constructor() { this.list = []; }
  // `t`: { s: scale or [x,y,z], r: [x,y,z] rotation }
  add(bone, geo, color, x, y, z, { s = 1, r = [0, 0, 0] } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv');
    const sc = Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), sc));
    const n = g.attributes.position.count, c = new THREE.Color(color);
    const col = new Float32Array(n * 3), idx = new Uint16Array(n * 4), wt = new Float32Array(n * 4), b = Math.max(0, BONE_NAMES.indexOf(bone));
    for (let i = 0; i < n; i++) { col.set([c.r, c.g, c.b], i * 3); idx[i * 4] = b; wt[i * 4] = 1; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(idx, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(wt, 4));
    this.list.push(g);
    return this;
  }
  build() { return mergeGeometries(this.list, false); }
}

// Everybody but you is drawn a little more simply: there may be eight of them.
let plain = false;
const seg = (n, least = 5) => (plain ? Math.max(Math.min(n, least), Math.round(n * 0.72)) : n);
const ball = (r, w = 10, h = 7) => new THREE.SphereGeometry(r, seg(w, 6), seg(h, 4));
const dome = (r, from = 0, len = 0.5, w = 12, h = 6) => new THREE.SphereGeometry(r, seg(w, 7), seg(h, 3), 0, Math.PI * 2, from * Math.PI, len * Math.PI);
const tube = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, seg(n));
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const lathe = (pts, n = 12) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg(n, 7));

// The three builds. `coat`: [height, radius] up the coat; `limb`: arms and legs;
// `brow`: how heavy; `jaw`: how broad; `tall`: the whole figure (character.js).
export const BUILDS = {
  plain: { coat: [[0.255, 0.142], [0.3, 0.152], [0.38, 0.146], [0.46, 0.138], [0.53, 0.118], [0.57, 0.075]], limb: 1, brow: 1, jaw: 0, tall: 1 },
  woman: { coat: [[0.232, 0.166], [0.285, 0.152], [0.352, 0.124], [0.4, 0.13], [0.46, 0.134], [0.53, 0.108], [0.57, 0.068]], limb: 0.9, brow: 0.62, jaw: 0, tall: 0.985 },
  man: { coat: [[0.255, 0.14], [0.3, 0.147], [0.38, 0.15], [0.46, 0.157], [0.53, 0.138], [0.57, 0.086]], limb: 1.12, brow: 1.45, jaw: 1, tall: 1.03 },
};
const along = (pts, y) => { for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) { const [a, b] = [pts[i - 1], pts[i]], k = (y - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * k; } return pts.at(-1)[1]; };

export function foresterGeometry(look, simple = false) {
  plain = simple;
  const p = new Parts();
  const { skin, hairColor, jacket, hat } = look;
  const cream = '#f3e8d0', trousers = look.trousers ?? '#6b5a48', boot = '#5a3c28', sole = '#3a281c', leather = '#9a6a3e';
  const coatDark = shade(jacket, -0.22), hatDark = shade(hat, -0.18);

  const build = BUILDS[look.figure] ?? BUILDS.plain, L = build.limb, R = (y) => along(build.coat, y), hem = build.coat[0][0];
  // How much further out than on the plain coat something at this height sits.
  const out = (y) => (R(y) - along(BUILDS.plain.coat, y)) * 0.86;

  // Legs: rolled-up trousers over sturdy boots.
  for (const [s, leg, shin] of [[-1, 'legR', 'shinR'], [1, 'legL', 'shinL']]) {
    const x = s * 0.06;
    p.add(leg, tube(0.056 * L, 0.05 * L, 0.15), trousers, x, HIP - 0.065, 0);
    p.add(leg, ball(0.05 * L, 8, 6), trousers, x, HIP - THIGH, 0);
    p.add(shin, tube(0.05 * L, 0.046 * L, 0.05), trousers, x, 0.115, 0);
    p.add(shin, tube(0.054, 0.054, 0.024), shade(trousers, 0.22), x, 0.088, 0);
    p.add(shin, tube(0.042, 0.046, 0.06), boot, x, 0.056, -0.002);
    p.add(shin, ball(0.05, 8, 6), boot, x, 0.035, 0.03, { s: [0.95, 0.68, 1.35] });
    p.add(shin, box(0.092, 0.016, 0.14), sole, x, 0.008, 0.024);
  }

  // Coat: a soft bell shape with a lighter shirt at the neck.
  p.add('chest', lathe([[0, hem], ...build.coat.map(([y, r]) => [r, y]), [0, 0.585]]), jacket, 0, 0, 0, { s: [1, 1, 0.86] });
  p.add('chest', lathe([[R(hem) + 0.004, hem - 0.005], [R(hem) + 0.014, hem + 0.007], [R(hem + 0.029) + 0.007, hem + 0.029], [R(hem + 0.035), hem + 0.035]]), coatDark, 0, 0, 0, { s: [1, 1, 0.86] });
  p.add('chest', tube(R(0.367) + 0.003, R(0.337) + 0.004, 0.03, 12), leather, 0, 0.352, 0, { s: [1, 1, 0.87] });
  p.add('chest', box(0.04, 0.036, 0.012), '#e9cf7c', 0, 0.352, 0.131 + out(0.352));
  p.add('chest', box(0.012, 0.15, 0.01), coatDark, 0, 0.45, 0.114 + out(0.45), { r: [-0.13, 0, 0] });
  for (const y of [0.415, 0.465]) p.add('chest', ball(0.011, 6, 4), cream, 0.024, y, 0.119 - (y - 0.415) * 0.13 + out(y));
  for (const s of [-1, 1]) p.add('chest', box(0.056, 0.044, 0.012), coatDark, s * 0.084, 0.302, 0.108 + out(0.302), { r: [0, s * 0.62, 0] });
  if (look.neck === 'scarf') {
    const c = look.scarf, d = shade(c, -0.2);
    p.add('chest', new THREE.TorusGeometry(0.084, 0.036, seg(6, 4), seg(12, 7)), c, 0, 0.578, 0.006, { r: [Math.PI / 2, 0, 0], s: [1.08, 1, 0.95] });
    p.add('chest', ball(0.034, 7, 5), d, 0.05, 0.558, 0.104);
    p.add('chest', box(0.052, 0.15, 0.02), c, 0.062, 0.478, 0.127 + out(0.478), { r: [-0.16, 0.2, 0.12] });
    p.add('chest', box(0.054, 0.018, 0.022), d, 0.071, 0.42, 0.136 + out(0.42), { r: [-0.16, 0.2, 0.12] });
  } else p.add('chest', new THREE.TorusGeometry(0.078, 0.03, seg(6, 4), seg(12, 7)), cream, 0, 0.572, 0.004, { r: [Math.PI / 2, 0, 0], s: [1.05, 0.95, 0.9] });

  // What the coat is made of.
  const band = (y, h, c, off = 0.003, from = 0, len = Math.PI * 2, n = 12) => p.add('chest', new THREE.LatheGeometry([y - h / 2, y + h / 2].map((q) => new THREE.Vector2(R(q) + off, q)), n, from, len), c, 0, 0, 0, { s: [1, 1, 0.86] });
  if (look.coat === 'checked') {
    const dark = shade(jacket, -0.38), pale = shade(jacket, 0.42);
    for (const y of [0.3, 0.4, 0.45, 0.5]) band(y, 0.013, dark, 0.0035);
    for (const y of [0.325, 0.425, 0.475]) band(y, 0.005, pale, 0.004);
    for (let i = 0; i < 12; i++) p.add('chest', new THREE.LatheGeometry([0.262, 0.3, 0.38, 0.46, 0.53].map((q) => new THREE.Vector2(R(q) + 0.0045, q)), 1, (i + 0.5) / 12 * Math.PI * 2 - 0.045, 0.09), dark, 0, 0, 0, { s: [1, 1, 0.86] });
  } else if (look.coat === 'knitted') {
    band(0.528, 0.012, cream, 0.005); band(0.462, 0.01, cream, 0.004); band(0.31, 0.014, cream, 0.005);
    for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * Math.PI * 2, y = i % 2 ? 0.503 : 0.487, r = R(y) + 0.002; p.add('chest', ball(0.0115, 4, 3), i % 2 ? cream : coatDark, Math.sin(a) * r, y, Math.cos(a) * r * 0.86); }
    if (look.figure === 'woman') band(0.262, 0.012, cream, 0.004);
  } else if (look.coat === 'apron') {
    const hide = '#b98552', edge = shade(hide, -0.25);
    p.add('chest', new THREE.LatheGeometry([hem - 0.008, 0.3, 0.352, 0.38, 0.46, 0.505].map((q) => new THREE.Vector2(R(q) + 0.014, q)), 6, -0.95, 1.9), hide, 0, 0, 0, { s: [1, 1, 0.86] });
    p.add('chest', new THREE.LatheGeometry([0.343, 0.365].map((q) => new THREE.Vector2(R(q) + 0.017, q)), 12), edge, 0, 0, 0, { s: [1, 1, 0.86] });
    p.add('chest', box(0.095, 0.05, 0.012), edge, 0, 0.302, 0.145 + out(0.302)); p.add('chest', box(0.012, 0.045, 0.012), '#e8b23f', 0.026, 0.334, 0.146 + out(0.334));
  }

  if (look.coat === 'merchant') {
    // Longer, darker at the edges, with two rows of brass and a watch chain.
    const brass = '#e0b04a'; band(hem + 0.004, 0.02, coatDark, 0.007); band(hem + 0.022, 0.006, brass, 0.009);
    for (const s of [-1, 1]) { for (const y of [0.35, 0.41, 0.47]) p.add('chest', ball(0.012, 6, 4), brass, s * 0.048, y, 0.121 - (y - 0.35) * 0.13 + out(y)); p.add('chest', box(0.052, 0.1, 0.014), coatDark, s * 0.056, 0.515, 0.092 + out(0.515), { r: [-0.28, s * 0.35, s * -0.5] }); }
    p.add('chest', new THREE.TorusGeometry(0.035, 0.005, 4, 9, Math.PI), brass, 0.02, 0.372, 0.142 + out(0.37), { r: [0, 0, Math.PI] });
  } else if (look.coat === 'maker') {
    // Dark leather with a row of tools across it.
    const hide = '#6d4830', edge = '#d2a05c';
    p.add('chest', new THREE.LatheGeometry([hem - 0.01, 0.3, 0.352, 0.38, 0.46, 0.515].map((q) => new THREE.Vector2(R(q) + 0.014, q)), 8, -1.1, 2.2), hide, 0, 0, 0, { s: [1, 1, 0.86] });
    p.add('chest', new THREE.LatheGeometry([0.372, 0.39].map((q) => new THREE.Vector2(R(q) + 0.018, q)), 12), edge, 0, 0, 0, { s: [1, 1, 0.86] }); p.add('chest', box(0.13, 0.046, 0.012), shade(hide, -0.25), 0, 0.316, 0.146 + out(0.316));
    for (const [x, c, l] of [[-0.045, '#c3cacf', 0.05], [-0.015, '#e8b23f', 0.036], [0.015, '#c3cacf', 0.044], [0.045, '#b5523b', 0.05]]) p.add('chest', box(0.012, l, 0.01), c, x, 0.345 + l / 2 - 0.01, 0.146 + out(0.35));
  }

  // Arms: sleeves with cream cuffs and mittens of skin.
  for (const [s, arm, fore, hand] of [[-1, 'armR', 'foreR', 'handR'], [1, 'armL', 'foreL', 'handL']]) {
    p.add(arm, ball(0.05 * L, 8, 6), jacket, s * (0.126 + out(0.53) * 0.6), 0.53, 0);
    p.add(arm, tube(0.046 * L, 0.041 * L, 0.11), jacket, s * 0.134, 0.48, 0, { r: [0, 0, s * 0.1] });
    p.add(arm, ball(0.041 * L, 8, 6), jacket, s * 0.14, 0.425, 0);
    p.add(fore, tube(0.041 * L, 0.04 * L, 0.07), jacket, s * 0.14, 0.39, 0);
    p.add(fore, tube(0.044 * L, 0.044 * L, 0.024), cream, s * 0.14, 0.352, 0);
    p.add(hand, ball(0.037 * L, 8, 6), skin, s * 0.14, 0.318, 0);
    p.add(hand, ball(0.017, 6, 4), skin, s * 0.118, 0.33, 0.018);
  }

  // What is on the back.
  const paint = look.paint ?? '#d9583b', wicker = '#c99a5b', wickerDark = '#a87a42';
  if (look.pack === 'basket') {
    p.add('pack', lathe([[0, 0.335], [0.085, 0.335], [0.112, 0.43], [0.118, 0.545], [0.1, 0.545], [0.095, 0.5], [0, 0.5]], 10), wicker, 0, 0, -0.19, { s: [1, 1, 0.78] });
    for (const [y, r] of [[0.385, 0.1], [0.44, 0.115], [0.495, 0.118]]) p.add('pack', tube(r, r - 0.003, 0.014, 10), wickerDark, 0, y, -0.19, { s: [1, 1, 0.78] });
    p.add('pack', new THREE.TorusGeometry(0.112, 0.012, seg(5, 4), seg(12, 7)), wickerDark, 0, 0.548, -0.19, { r: [Math.PI / 2, 0, 0], s: [1, 0.78, 1] });
    for (const [x, z, c] of [[-0.05, -0.17, '#7d9b5b'], [0.04, -0.2, '#d9583b'], [0.0, -0.15, '#efe6d2'], [-0.02, -0.23, '#8fb56a']]) p.add('pack', ball(0.036, 7, 5), c, x, 0.55, z, { s: [1, 0.85, 1] });
  } else if (look.pack === 'frame') {
    for (const s of [-1, 1]) p.add('pack', box(0.018, 0.36, 0.018), wickerDark, s * 0.082, 0.5, -0.135);
    for (const y of [0.36, 0.5, 0.65]) p.add('pack', box(0.18, 0.018, 0.016), wickerDark, 0, y, -0.135);
    for (const [x, y] of [[-0.05, 0.395], [0.0, 0.39], [0.052, 0.395], [-0.026, 0.44], [0.028, 0.44], [0.0, 0.487]]) { p.add('pack', tube(0.027, 0.027, 0.24, 7), '#7a5638', x, y, -0.185, { r: [Math.PI / 2, 0, Math.PI / 2], s: [1, 1, 1] }); }
    p.add('pack', tube(0.042, 0.042, 0.22), '#d9c49a', 0, 0.575, -0.18, { r: [0, 0, Math.PI / 2] });
    for (const s of [-1, 1]) { p.add('pack', tube(0.045, 0.045, 0.016), paint, s * 0.06, 0.575, -0.18, { r: [0, 0, Math.PI / 2] }); p.add('pack', box(0.012, 0.19, 0.012), paint, s * 0.062, 0.445, -0.225); }
  } else if (look.pack !== 'none') {
    p.add('pack', box(0.17, 0.18, 0.085), leather, 0, 0.44, -0.162);
    p.add('pack', box(0.18, 0.05, 0.095), shade(leather, -0.2), 0, 0.52, -0.162);
    p.add('pack', box(0.07, 0.06, 0.02), shade(leather, 0.15), 0, 0.42, -0.212);
    p.add('pack', tube(0.042, 0.042, 0.22), '#d9c49a', 0, 0.575, -0.165, { r: [0, 0, Math.PI / 2] });
    for (const s of [-1, 1]) p.add('pack', tube(0.045, 0.045, 0.016), paint, s * 0.06, 0.575, -0.165, { r: [0, 0, Math.PI / 2] });
  }
  if (look.pack !== 'none') for (const s of [-1, 1]) p.add('chest', box(0.022, 0.19, 0.014), leather, s * 0.072, 0.47, 0.098 + out(0.47), { r: [-0.2, s * 0.35, 0] });

  // Head and face.
  const Y = 0.722;
  p.add('head', ball(0.135, 14, 10), skin, 0, Y, 0, { s: [1, 0.95, 0.96] });
  for (const s of [-1, 1]) {
    p.add('head', ball(0.026, 7, 5), skin, s * 0.133, Y - 0.012, -0.004, { s: [0.6, 1.1, 0.9] });
    p.add('eyes', ball(0.0165, 8, 6), '#2b1d18', s * 0.047, Y, 0.1215, { s: [0.85, 1.25, 0.55] });
    p.add('eyes', ball(0.0052, 5, 4), '#ffffff', s * 0.047 + 0.005, Y + 0.008, 0.1295);
    p.add('brows', box(0.04 * (build.brow > 1 ? 1.12 : 1), 0.0105 * build.brow, 0.012), look.hair === 'none' && look.beard === 'none' ? shade(hairColor, -0.1) : hairColor, s * 0.048, build.brow > 1 ? 0.76 : 0.762, 0.115, { r: [-0.25, s * 0.32, s * 0.03] });
    p.add('head', ball(0.024, 7, 5), new THREE.Color(skin).lerp(new THREE.Color('#e0604a'), 0.32), s * 0.08, Y - 0.036, 0.0985, { s: [1, 0.72, 0.4], r: [0, s * 0.7, 0] });
  }
  // A jaw, or lashes: the two faces differ in more than what they wear.
  if (build.jaw && look.beard === 'none') { p.add('head', ball(0.1, 12, 8), skin, 0, Y - 0.062, 0.022, { s: [1.14, 0.78, 1.0] }); }
  if (look.figure === 'woman') for (const s of [-1, 1]) for (const [x, y, r] of [[0.0165, 0.0135, 0.75], [0.0205, 0.006, 0.35]]) p.add('eyes', box(0.0135, 0.0042, 0.005), '#2b1d18', s * (0.047 + x), Y + y, 0.1215 - x * 0.35, { r: [0, 0, s * r] });
  p.add('head', ball(build.brow > 1 ? 0.0255 : build.brow < 1 ? 0.0195 : 0.0225, 8, 6), new THREE.Color(skin).lerp(new THREE.Color('#d8604a'), 0.18), 0, Y - 0.024, 0.133, { s: [1, 0.9, 0.9] });
  p.add('head', new THREE.TorusGeometry(0.024, 0.0048, seg(5, 4), seg(8, 7), Math.PI * 0.72), shade(skin, -0.55), 0, Y - 0.052, 0.1185, { r: [0.35, 0, Math.PI * 1.14] });

  if (look.face === 'freckles' || look.face === 'both') {
    const c = new THREE.Color(skin).lerp(new THREE.Color('#8a4526'), 0.42);
    for (const s of [-1, 1]) for (const [x, y] of [[0.044, -0.026], [0.062, -0.02], [0.056, -0.038], [0.076, -0.032]]) {
      const X = x * 1.02, Yy = y; p.add('head', ball(0.0046, 5, 4), c, s * X, Y + Yy, Math.sqrt(0.0169 - X * X - Yy * Yy) * 0.985, { s: [1, 1, 0.5] });
    }
  }
  if (look.face === 'glasses' || look.face === 'both') {
    const c = '#4a352a';
    for (const s of [-1, 1]) {
      p.add('head', new THREE.TorusGeometry(0.033, 0.0048, seg(5, 4), seg(14, 7)), c, s * 0.048, Y, 0.134, { r: [0, s * 0.3, 0] });
      p.add('head', box(0.0055, 0.0055, 0.125), c, s * 0.108, Y + 0.004, 0.068, { r: [0, s * -0.42, 0] });
    }
    p.add('head', box(0.026, 0.0055, 0.0055), c, 0, Y + 0.006, 0.142);
  }

  // Beard
  if (look.beard !== 'none') {
    p.add('head', new THREE.SphereGeometry(0.139, 14, 5, -Math.PI * 0.02, Math.PI * 1.04, Math.PI * 0.645, Math.PI * 0.3), hairColor, 0, Y, 0.0, { s: build.jaw ? [1.05, 1.02, 1.03] : [1.01, 0.96, 0.97], r: [0, 0, 0] });
    for (const s of [-1, 1]) p.add('head', ball(0.02, 7, 5), shade(hairColor, 0.08), s * 0.021, Y - 0.046, 0.124, { s: [1.35, 0.55, 0.6], r: [0, 0, s * -0.35] });
    if (look.beard === 'full') {
      p.add('head', ball(0.08, 10, 7), hairColor, 0, Y - 0.105, 0.072, { s: [1.15, 1, 0.72] });
      p.add('head', ball(0.05, 8, 6), hairColor, 0, Y - 0.17, 0.082, { s: [1, 1, 0.62] });
    }
  }

  // Hair: a cap set back from the face, and the shape below it.
  const covered = look.hatStyle !== 'none';
  if (look.hair !== 'none') {
    p.add('head', ball(0.14, 14, 9), hairColor, 0, Y + 0.018, -0.024, { s: [1.015, 0.97, 0.94] });
    if (!covered) for (const [x, r] of [[-0.06, 0.5], [0.005, 0.1], [0.066, -0.4]]) p.add('head', ball(0.05, 8, 6), hairColor, x, Y + 0.093, 0.073, { s: [1.1, 0.6, 0.75], r: [0.5, 0, r] });
    if (look.hair === 'curly') {
      for (let i = 0; i < 9; i++) { const a = Math.PI * (0.02 + i / 8 * 0.96); p.add('head', ball(0.043, 7, 5), hairColor, Math.cos(a) * 0.138, Y - 0.012 + (i % 2) * 0.022, -Math.sin(a) * 0.13 - 0.004); }
      if (!covered) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; p.add('head', ball(0.048, 7, 5), hairColor, Math.cos(a) * 0.088, Y + 0.1 + (i % 2) * 0.018, Math.sin(a) * 0.082 - 0.016); }
    }
    if (look.hair === 'swept') {
      // Combed back, close at the neck.
      for (const s of [-1, 1]) p.add('head', ball(0.036, 7, 5), hairColor, s * 0.125, Y + 0.012, 0.03, { s: [0.5, 1.25, 0.8] });
      p.add('head', ball(0.1, 9, 6), hairColor, 0, Y - 0.055, -0.062, { s: [1.05, 0.7, 0.62] });
      if (!covered) for (const x of [-0.055, 0.0, 0.055]) p.add('head', ball(0.056, 8, 6), hairColor, x, Y + 0.115, 0.03, { s: [0.75, 0.7, 1.6], r: [-0.35, 0, 0] });
    }
    if (look.hair === 'plait') {
      // One long plait, laid forward over the left shoulder.
      p.add('head', ball(0.118, 10, 7), hairColor, 0, Y - 0.05, -0.058, { s: [1.05, 1, 0.62] });
      for (const s of [-1, 1]) p.add('head', ball(0.036, 7, 5), hairColor, s * 0.122, Y - 0.03, 0.022, { s: [0.62, 1.7, 0.85] });
      const way = [[0.112, -0.1, -0.012], [0.13, -0.142, 0.03], [0.128, -0.186, 0.068], [0.118, -0.23, 0.094], [0.108, -0.272, 0.11]];
      way.forEach(([x, y, z], i) => p.add('head', ball(0.037 - i * 0.0025, 7, 5), i % 2 ? shade(hairColor, 0.1) : hairColor, x, Y + y, z + Math.max(0, out(0.46)), { s: [1, 0.8, 0.9], r: [0, 0, i % 2 ? 0.4 : -0.4] }));
      p.add('head', tube(0.018, 0.02, 0.018), look.scarf ?? '#d9583b', 0.103, Y - 0.302, 0.117); p.add('head', ball(0.022, 6, 4), hairColor, 0.101, Y - 0.325, 0.118, { s: [0.85, 1.25, 0.85] });
    }
    if (look.hair === 'long') {
      p.add('head', ball(0.13, 10, 7), hairColor, 0, Y - 0.07, -0.062, { s: [1.02, 1.1, 0.6] });
      for (const s of [-1, 1]) p.add('head', ball(0.04, 8, 6), hairColor, s * 0.124, Y - 0.075, 0.016, { s: [0.72, 2, 0.9] });
    }
    if (look.hair === 'braids') {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++) p.add('head', ball(0.036 - i * 0.003, 7, 5), hairColor, s * (0.122 + i * 0.004), Y - 0.055 - i * 0.045, 0.014 + i * 0.012, { s: [0.95, 0.85, 0.95] });
        p.add('head', tube(0.02, 0.022, 0.016), look.scarf ?? '#d9583b', s * 0.137, Y - 0.222, 0.056);
        p.add('head', ball(0.02, 6, 4), hairColor, s * 0.138, Y - 0.242, 0.058, { s: [0.9, 1.2, 0.9] });
      }
    }
    if (look.hair === 'bun') {
      p.add('head', ball(0.056, 9, 7), hairColor, 0, covered ? Y - 0.03 : Y + 0.13, covered ? -0.165 : -0.075);
      p.add('head', tube(0.034, 0.04, 0.02), '#d9583b', 0, covered ? Y - 0.022 : Y + 0.098, covered ? -0.132 : -0.055, { r: [covered ? Math.PI / 2 : -0.4, 0, 0] });
    }
  }

  // Hats sit high enough to leave the brows free.
  if (look.hatStyle === 'tall') {
    p.add('head', new THREE.CylinderGeometry(0.235, 0.24, 0.02, 14), hat, 0, 0.845, -0.005); p.add('head', new THREE.CylinderGeometry(0.15, 0.172, 0.17, 12), hat, 0, 0.93, -0.01); p.add('head', new THREE.CylinderGeometry(0.176, 0.18, 0.036, 12), '#e0b04a', 0, 0.872, -0.01);
  } else if (look.hatStyle === 'beret') {
    p.add('head', new THREE.CylinderGeometry(0.185, 0.19, 0.04, 14), shade(hat, -0.25), 0, 0.84, -0.01); p.add('head', ball(0.21, 12, 8), hat, 0.035, 0.885, -0.012, { s: [1.08, 0.42, 1.05], r: [0, 0, -0.16] }); p.add('head', new THREE.CylinderGeometry(0.012, 0.016, 0.04, 5), shade(hat, -0.25), 0.05, 0.975, -0.012);
  } else if (look.hatStyle === 'beanie') {
    p.add('head', dome(0.142, 0, 0.5), hat, 0, Y + 0.058, -0.012, { s: [1.03, 0.98, 1.0], r: [-0.12, 0, 0] });
    p.add('head', new THREE.TorusGeometry(0.139, 0.0235, seg(6, 4), seg(14, 7)), hatDark, 0, Y + 0.066, -0.012, { r: [Math.PI / 2 - 0.12, 0, 0], s: [1.03, 1, 1.15] });
    p.add('head', ball(0.036, 8, 6), cream, 0, Y + 0.212, -0.03);
  } else if (look.hatStyle === 'brim') {
    p.add('head', tube(0.2, 0.208, 0.016, 16), hat, 0, Y + 0.076, -0.018, { r: [-0.1, 0, 0] });
    p.add('head', lathe([[0.143, 0.07], [0.137, 0.13], [0.115, 0.185], [0.07, 0.2], [0, 0.19]]), hat, 0, Y, -0.022);
    p.add('head', tube(0.143, 0.147, 0.026, 12), hatDark, 0, Y + 0.098, -0.021);
    p.add('head', box(0.012, 0.09, 0.03), cream, 0.14, Y + 0.13, -0.05, { r: [-0.5, 0, -0.15] });
  } else if (look.hatStyle === 'cap') {
    p.add('head', dome(0.143, 0, 0.5), hat, 0, Y + 0.056, -0.014, { s: [1.02, 0.86, 1], r: [-0.08, 0, 0] });
    p.add('head', tube(0.112, 0.112, 0.014, 14), hatDark, 0, Y + 0.068, 0.098, { s: [1, 1, 0.8], r: [0.1, 0, 0] });
    p.add('head', ball(0.014, 6, 4), hatDark, 0, Y + 0.178, -0.024);
  }
  return p.build();
}

// Tools lie along +z from the grip.
export function toolGeometry(id, paint = '#d9583b') {
  plain = false;
  const p = new Parts();
  if (id === 'bow_saw') {
    p.add('', tube(0.012, 0.012, 0.44, 6), paint, 0.13, 0, 0.17, { r: [Math.PI / 2, 0, 0] });
    for (const z of [-0.04, 0.38]) p.add('', tube(0.011, 0.011, 0.15, 6), paint, 0.06, 0, z, { r: [0, 0, Math.PI / 2] });
    p.add('', box(0.024, 0.005, 0.42), '#dfe5e6', -0.008, 0, 0.17);
    p.add('', tube(0.018, 0.018, 0.09, 6), '#a9713f', 0.03, 0, -0.045, { r: [Math.PI / 2, 0, 0] });
  } else if (id === 'kantele') {
    // Lies across the lap: x along the strings, z away from the player.
    p.add('', box(0.4, 0.036, 0.1), '#b87d45', 0, 0, 0); p.add('', box(0.3, 0.036, 0.05), '#b87d45', -0.05, 0, 0.07);
    p.add('', box(0.392, 0.006, 0.094), '#dcae72', 0, 0.02, 0); p.add('', box(0.292, 0.006, 0.05), '#dcae72', -0.05, 0.02, 0.07);
    p.add('', tube(0.02, 0.02, 0.004, 10), '#4a3222', -0.03, 0.024, 0.01);
    p.add('', box(0.012, 0.014, 0.13), '#6b4a33', -0.17, 0.028, 0.02);
    for (let i = 0; i < 6; i++) { const len = 0.34 - i * 0.02, z = -0.036 + i * 0.022; p.add('', box(len, 0.003, 0.003), '#f6efdc', -0.17 + len / 2, 0.036, z); p.add('', tube(0.005, 0.005, 0.02, 5), paint, -0.17 + len, 0.032, z); }
  } else if (id === 'fishing_rod') {
    p.add('', tube(0.005, 0.014, 1.12, 5), '#a9713f', 0, 0, 0.44, { r: [Math.PI / 2, 0, 0] });
    p.add('', tube(0.018, 0.018, 0.16, 6), '#6b4a33', 0, 0, -0.04, { r: [Math.PI / 2, 0, 0] });
    p.add('', tube(0.03, 0.03, 0.03, 8), paint, 0.028, -0.012, 0.09, { r: [0, 0, Math.PI / 2] });
  } else {
    const long = id === 'felling_axe', len = long ? 0.5 : 0.38;
    p.add('', tube(0.0135, 0.0165, len, 6), '#b98449', 0, 0, len / 2 - 0.08, { r: [Math.PI / 2, 0, 0] });
    const z = len - 0.115;
    if (long) {
      p.add('', box(0.032, 0.06, 0.06), paint, 0, 0, z);
      p.add('', tube(0.075, 0.035, 0.07, 4), '#dfe5e6', 0, -0.062, z, { s: [0.28, 1, 1], r: [Math.PI, Math.PI / 4, 0] });
    } else {
      p.add('', ball(0.05, 7, 5), '#aeb4ae', 0, -0.03, z, { s: [0.5, 1.35, 0.85] });
      p.add('', tube(0.026, 0.026, 0.05, 6), paint, 0, 0, z, { r: [Math.PI / 2, 0, 0] });
    }
  }
  return p.build();
}
