// Procedural low-poly tree models. Each species shape has three variants;
// geometry is merged into one draw call per tree and shared between trees.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/addons/BufferGeometryUtils.js';
import { SPECIES_BY_ID } from '../data/species.js';
import { tag, LEAF, jitterColors } from './materials.js';
import { mulberry32 } from '../core/rng.js';

export const isConifer = (sp) => ['pine', 'cedar', 'spruce'].includes(sp.shape);
const cache = new Map();

function place(geo, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(sx, sy, sz));
  geo.applyMatrix4(m);
  return geo;
}
const cyl = (rt, rb, h, seg = 7) => place(new THREE.CylinderGeometry(rt, rb, h, seg, 1), { y: h / 2 });
const leafColor = (hex, r, amt = 0.08) => new THREE.Color(hex).offsetHSL((r() - 0.5) * 0.03, (r() - 0.5) * 0.08, (r() - 0.5) * amt).getStyle();

// Lighten a colour slightly for top-lit crowns.
const lighten = (hex, l) => new THREE.Color(hex).offsetHSL(0, 0, l).getStyle();

const builders = {
  // Each kind has an outline of its own, so that they can be told apart without
  // their colours (tests/trees.test.js). Pine: a tall bare trunk, and a few flat
  // layers with air between them.
  pine(sp, r) {
    const parts = [], h = 3.4 + r() * 0.45, lean = (r() - 0.5) * 0.07;
    parts.push(tag(place(cyl(0.11, 0.16, h * 0.4), { rz: lean }), sp.bark));
    parts.push(tag(place(cyl(0.055, 0.108, h * 0.62), { y: h * 0.38, x: -lean * h * 0.38, rz: lean }), sp.barkUpper));
    for (let i = 0; i < 2; i++) parts.push(tag(place(new THREE.CylinderGeometry(0.015, 0.03, 0.4, 4), { y: h * (0.38 + i * 0.12), rz: 1.2, ry: r() * 6, x: 0.12 }), sp.barkUpper));
    const turn = r() * 6.3;
    for (const [i, [y, d, rad]] of [[0.66, 0.44, 0.54], [0.78, 0.4, 0.62], [0.89, 0.2, 0.7], [1, 0.02, 0.5]].entries()) {
      const a = turn + i * 2.5, x = Math.cos(a) * d - lean * h * y, z = Math.sin(a) * d;
      parts.push(tag(place(new THREE.IcosahedronGeometry(rad + r() * 0.08, 0), { x, y: h * y, z, sy: 0.27, ry: r() * 3 }), i === 3 ? lighten(sp.leaf, 0.04) : leafColor(sp.leaf, r), LEAF.EVERGREEN));
      if (d > 0.1) parts.push(tag(place(new THREE.IcosahedronGeometry(rad * 0.55, 0), { x: x + Math.cos(a + 1.9) * 0.42, y: h * y - 0.06, z: z + Math.sin(a + 1.9) * 0.42, sy: 0.32, ry: r() * 3 }), leafColor(sp.leaf, r), LEAF.EVERGREEN), tag(place(new THREE.CylinderGeometry(0.02, 0.035, d, 4), { x: Math.cos(a) * d / 2 - lean * h * y, y: h * y - 0.1, z: Math.sin(a) * d / 2, rz: Math.PI / 2, ry: -a }), sp.barkUpper));
    }
    return parts;
  },
  cedar(sp, r) {
    const parts = [tag(cyl(0.1, 0.17, 0.9), sp.bark)];
    const tiers = 5 + Math.floor(r() * 2);
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1);
      const rad = 1.0 - t * 0.72 + (r() - 0.5) * 0.08;
      const y = 0.55 + t * 2.4;
      parts.push(tag(place(new THREE.ConeGeometry(rad, 0.95, 8, 1), { y: y + 0.45, ry: r() * 3, rz: (r() - 0.5) * 0.06 }), leafColor(i % 2 ? lighten(sp.leaf, 0.03) : sp.leaf, r), LEAF.EVERGREEN));
    }
    parts.push(tag(place(new THREE.ConeGeometry(0.18, 0.6, 6), { y: 3.45 }), lighten(sp.leaf, 0.05), LEAF.EVERGREEN));
    return parts;
  },
  // Narrow and many-tiered, with bare trunk showing at the foot.
  spruce(sp, r) {
    const parts = [tag(cyl(0.08, 0.14, 1), sp.bark)];
    const tiers = 7, h = 3.3 + r() * 0.7;
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1), rad = 0.72 * (1 - t) + 0.12 + (r() - 0.5) * 0.07;
      parts.push(tag(place(new THREE.ConeGeometry(rad, 0.8 - t * 0.2, 7, 1), { y: 0.65 + t * (h - 1), ry: r() * 3, rz: (r() - 0.5) * 0.05 }), leafColor(i % 2 ? lighten(sp.leaf, 0.035) : sp.leaf, r, 0.05), LEAF.EVERGREEN));
    }
    return parts;
  },
  // Birch: slim and upright, white to the top, with leaves that hang in long drops.
  birch(sp, r) {
    // Only the foot of the trunk has a lid: the others are never seen.
    const parts = [], lean = (r() - 0.5) * 0.1, segs = 6, h = 3 + r() * 0.45;
    for (let i = 0; i < segs; i++) {
      const y0 = (i / segs) * h, sh = h / segs, rr = 0.095 - i * 0.011;
      parts.push(tag(place(new THREE.CylinderGeometry(rr * 0.92, rr, sh, 6, 1, i > 0), { y: y0 + sh / 2, x: lean * y0 }), sp.bark));
      if (r() < 0.75) parts.push(tag(place(new THREE.CylinderGeometry(rr * 1.02, rr * 1.03, 0.035 + r() * 0.03, 6, 1, true), { y: y0 + sh * (0.3 + r() * 0.4), x: lean * y0 }), '#3b3631'));
    }
    const n = 7, turn = r() * 6.3;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), a = turn + i * 2.4, d = (i === n - 1 ? 0 : 0.34 - t * 0.16), y = h * (0.52 + t * 0.5);
      parts.push(tag(place(new THREE.IcosahedronGeometry(0.27 - t * 0.09 + r() * 0.03, 0), { x: Math.cos(a) * d + lean * y, y, z: Math.sin(a) * d, sy: 1.75, ry: r() * 3 }), leafColor(sp.leaf, r, 0.12), LEAF.DECIDUOUS, leafColor(sp.leafAutumn, r, 0.1)));
    }
    return parts;
  },
  // Oak: short and stout, and wider than it is tall.
  oak(sp, r) {
    const parts = [tag(cyl(0.2, 0.31, 1.05, 8), sp.bark)];
    // Roots flare
    for (let i = 0; i < 4; i++) parts.push(tag(place(new THREE.ConeGeometry(0.1, 0.45, 4), { x: Math.cos(i * 1.6) * 0.25, z: Math.sin(i * 1.6) * 0.25, y: 0.1, rx: Math.sin(i * 1.6) * 1.2, rz: -Math.cos(i * 1.6) * 1.2 }), sp.bark));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + r();
      parts.push(tag(place(new THREE.CylinderGeometry(0.06, 0.12, 0.95, 5), { x: Math.cos(a) * 0.36, y: 1.2, z: Math.sin(a) * 0.36, rx: Math.sin(a) * 0.95, rz: -Math.cos(a) * 0.95 }), sp.bark));
    }
    const n = 6 + Math.floor(r() * 2);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r() * 0.5, d = i === 0 ? 0 : 0.84 + r() * 0.24, y = i === 0 ? 1.95 : 1.48 + r() * 0.3, rad = i === 0 ? 0.86 : 0.56 + r() * 0.14;
      parts.push(tag(place(new THREE.IcosahedronGeometry(rad, round), { x: Math.cos(a) * d, y, z: Math.sin(a) * d, sy: 0.7 }), leafColor(sp.leaf, r, 0.1), LEAF.DECIDUOUS, leafColor(sp.leafAutumn, r, 0.12)));
    }
    return parts;
  },
  // A short leaning trunk under a dome that hangs almost to the ground.
  willow(sp, r) {
    const parts = [], h = 1.7 + r() * 0.3, lean = (r() - 0.5) * 0.25;
    parts.push(tag(place(cyl(0.14, 0.24, h, 7), { rz: lean }), sp.bark));
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(); parts.push(tag(place(new THREE.CylinderGeometry(0.05, 0.1, 0.8, 5), { x: -lean * h + Math.cos(a) * 0.28, y: h + 0.2, z: Math.sin(a) * 0.28, rx: Math.sin(a) * 0.8, rz: -Math.cos(a) * 0.8 }), sp.bark)); }
    const cx = -lean * h, top = h + 0.75;
    parts.push(tag(place(new THREE.IcosahedronGeometry(0.78, round), { x: cx, y: top, sy: 0.66 }), lighten(sp.leaf, 0.03), LEAF.DECIDUOUS, leafColor(sp.leafAutumn, r)));
    // Hanging curtains: drops that start inside the dome and end near the ground.
    for (let ring = 0; ring < 3; ring++) {
      const n = [6, 10, 13][ring], d = [0.4, 0.66, 0.84][ring];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + r() * 0.3 + ring * 0.7, len = [1.3, 1.55, 1.35][ring] + r() * 0.6, w = 0.15 + r() * 0.05;
        const y = top + [0.2, 0.2, 0.1][ring] - len / 2;
        parts.push(tag(place(new THREE.SphereGeometry(1, ring ? 5 : 4, ring ? 4 : 3), { x: cx + Math.cos(a) * d, y, z: Math.sin(a) * d, sx: w, sy: len / 2, sz: w, ry: a }), leafColor([sp.leaf, lighten(sp.leaf, -0.05), lighten(sp.leaf, 0.03)][(i + ring) % 3], r, 0.06), LEAF.DECIDUOUS, leafColor(sp.leafAutumn, r)));
      }
    }
    return parts;
  },
  // A slim dark trunk that forks low, and small round clouds.
  cherry(sp, r) {
    const parts = [tag(cyl(0.09, 0.15, 1.05, 7), sp.bark)];
    for (let i = 0; i < 3; i++) { const y = 0.3 + i * 0.27; parts.push(tag(place(new THREE.CylinderGeometry(0.128 - i * 0.012, 0.13 - i * 0.012, 0.03, 7), { y }), lighten(sp.bark, 0.1))); }
    const n = 4;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r() * 0.7, d = 0.5 + r() * 0.2;
      parts.push(tag(place(new THREE.CylinderGeometry(0.035, 0.07, 1.0, 5), { x: Math.cos(a) * 0.3, y: 1.35, z: Math.sin(a) * 0.3, rx: Math.sin(a) * 0.62, rz: -Math.cos(a) * 0.62 }), sp.bark));
      for (let j = 0; j < 2; j++) parts.push(tag(place(new THREE.IcosahedronGeometry(0.36 + r() * 0.14, round), { x: Math.cos(a + j * 0.7) * (d + j * 0.12), y: 1.75 + j * 0.42 + r() * 0.15, z: Math.sin(a + j * 0.7) * (d + j * 0.12), sy: 0.82 }), leafColor(sp.leaf, r, 0.09), LEAF.BLOSSOM, leafColor(sp.leafAutumn, r, 0.12)));
    }
    parts.push(tag(place(new THREE.IcosahedronGeometry(0.5, round), { y: 2.4, sy: 0.8 }), lighten(sp.leaf, 0.04), LEAF.BLOSSOM, leafColor(sp.leafAutumn, r)));
    return parts;
  },
  silverwood(sp, r) {
    const parts = [];
    const segs = 5, h = 2.4 + r() * 0.4;
    let x = 0, z = 0;
    for (let i = 0; i < segs; i++) {
      const sh = h / segs, rr = 0.13 - i * 0.017;
      parts.push(tag(place(new THREE.CylinderGeometry(rr * 0.85, rr, sh * 1.05, 6), { x, z, y: i * sh + sh / 2, ry: i * 0.6, rz: (r() - 0.5) * 0.12 }), i % 2 ? sp.bark : lighten(sp.bark, 0.05)));
      x += (r() - 0.5) * 0.08; z += (r() - 0.5) * 0.08;
    }
    const n = 5 + Math.floor(r() * 2);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r();
      const d = i === 0 ? 0 : 0.4 + r() * 0.3;
      const y = h * 0.78 + r() * 0.7;
      parts.push(tag(place(new THREE.DodecahedronGeometry(0.38 + r() * 0.18, 0), { x: x + Math.cos(a) * d, y, z: z + Math.sin(a) * d, sy: 0.9 }), leafColor(sp.leaf, r, 0.1), LEAF.GLOW));
    }
    // Hanging seed-lanterns
    for (let i = 0; i < 4; i++) {
      const a = r() * Math.PI * 2, d = 0.45 + r() * 0.35;
      parts.push(tag(place(new THREE.OctahedronGeometry(0.06, 0), { x: x + Math.cos(a) * d, y: h * 0.7 + r() * 0.3, z: z + Math.sin(a) * d }), sp.glow, LEAF.GLOW));
    }
    return parts;
  },
};

function sproutParts(sp, stage, r) {
  const conifer = isConifer(sp);
  const parts = [];
  if (stage === 0) {
    parts.push(tag(cyl(0.012, 0.018, 0.16, 4), '#7c8c4a'));
    for (let i = 0; i < 2; i++) parts.push(tag(place(new THREE.TetrahedronGeometry(0.07, 0), { x: i ? 0.05 : -0.05, y: 0.17, sy: 0.5, ry: i * 2 }), sp.leaf, LEAF.DECIDUOUS, sp.leafAutumn));
    // Little mound of soil
    parts.push(tag(place(new THREE.SphereGeometry(0.14, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), { sy: 0.35 }), '#6b5137'));
    return parts;
  }
  parts.push(tag(cyl(0.025, 0.04, 0.7, 5), sp.shape === 'birch' ? sp.bark : sp.barkUpper || sp.bark));
  if (conifer) {
    parts.push(tag(place(new THREE.ConeGeometry(0.28, 0.5, 7), { y: 0.55 }), sp.leaf, LEAF.EVERGREEN));
    parts.push(tag(place(new THREE.ConeGeometry(0.2, 0.4, 7), { y: 0.85 }), lighten(sp.leaf, 0.03), LEAF.EVERGREEN));
  } else {
    for (let i = 0; i < 3; i++) parts.push(tag(place(new THREE.IcosahedronGeometry(0.17, 0), { x: (r() - 0.5) * 0.2, y: 0.65 + i * 0.12, z: (r() - 0.5) * 0.2 }), leafColor(sp.leaf, r), sp.id === 'silverwood' ? LEAF.GLOW : sp.blossom ? LEAF.BLOSSOM : LEAF.DECIDUOUS, sp.leafAutumn));
  }
  return parts;
}

// The same tree, with a plainer copy of itself behind it that only its shadow
// is made of: nobody counts the facets of a shadow, and they were a third of
// all that was drawn. `fine` and `coarse` say which part is which.
let round = 1; // how round the crowns are made
export function withShade(geo, spId, variant, stage) {
  if (stage < 2) return geo;
  const key = `shade|${geo.uuid}`; if (cache.has(key)) return cache.get(key);
  const sp = SPECIES_BY_ID[spId]; round = 0;
  const parts = (builders[sp.shape] || builders.oak)(sp, mulberry32(variant * 7919 + spId.length * 31 + 17)); round = 1;
  const plain = mergeGeometries(parts, false), n = geo.attributes.position.count, both = mergeGeometries([geo, plain], false);
  for (const g of [...parts, plain]) g.dispose();
  both.userData = { fine: [0, n], coarse: [n, both.attributes.position.count - n] }; both.setDrawRange(0, n);
  both.boundingSphere = geo.boundingSphere?.clone() ?? null; both.boundingBox = geo.boundingBox?.clone() ?? null;
  cache.set(key, both); return both;
}
export const shadePlainly = (mesh) => {
  const { fine, coarse } = mesh.geometry.userData; if (!coarse) return;
  mesh.onBeforeShadow = (r, o, c, sc, g) => g.setDrawRange(...coarse); mesh.onAfterShadow = (r, o, c, sc, g) => g.setDrawRange(...fine);
};

// Geometry for a species at a stage: 0 sprout, 1 sapling, 2+ full model.
export function treeGeometry(spId, variant = 0, stage = 3) {
  const key = `${spId}|${variant}|${Math.min(stage, 2)}`;
  if (cache.has(key)) return cache.get(key);
  const sp = SPECIES_BY_ID[spId];
  const r = mulberry32(variant * 7919 + spId.length * 31 + 17);
  const parts = stage <= 1 ? sproutParts(sp, stage, r) : (builders[sp.shape] || builders.oak)(sp, r);
  const geo = mergeGeometries(parts, false);
  jitterColors(geo, 0.05, variant + 3);
  geo.computeBoundingSphere();
  geo.computeBoundingBox();
  cache.set(key, geo);
  return geo;
}

// The same tree with leaves of another colour, for the one in its glory.
export function gloryGeometry(spId, variant, stage, look) {
  const key = `glory|${spId}|${variant}|${look.leaf}`;
  if (cache.has(key)) return cache.get(key);
  const geo = treeGeometry(spId, variant, stage).clone();
  const col = geo.attributes.color, leaf = geo.attributes.aLeaf, aut = geo.attributes.aAutumn;
  const a = new THREE.Color(look.leaf), b = new THREE.Color(look.alt), c = new THREE.Color();
  for (let i = 0; i < col.count; i += 3) {
    if (leaf.getX(i) < 0.5) continue;
    const k = Math.abs(Math.sin(i * 12.9898)) % 1; // one tone to a facet
    c.copy(a).lerp(b, k).multiplyScalar(0.9 + k * 0.12);
    for (let j = i; j < i + 3; j++) { col.setXYZ(j, c.r, c.g, c.b); aut.setXYZ(j, c.r, c.g, c.b); leaf.setX(j, look.glow ? LEAF.GLOW : LEAF.DECIDUOUS); }
  }
  cache.set(key, geo);
  return geo;
}

export function stumpGeometry(spId) {
  const key = `stump|${spId}`;
  if (cache.has(key)) return cache.get(key);
  const sp = SPECIES_BY_ID[spId];
  const r = sp.shape === 'oak' ? 0.27 : sp.shape === 'willow' ? 0.22 : sp.shape === 'silverwood' ? 0.14 : sp.shape === 'birch' ? 0.1 : 0.15;
  const parts = [
    tag(cyl(r * 0.95, r * 1.1, 0.26, 8), sp.bark),
    tag(place(new THREE.CylinderGeometry(r * 0.88, r * 0.88, 0.02, 10), { y: 0.265 }), sp.wood),
    tag(place(new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.022, 10), { y: 0.268 }), new THREE.Color(sp.wood).offsetHSL(0, 0, -0.08).getStyle()),
    tag(place(new THREE.CylinderGeometry(r * 0.12, r * 0.12, 0.024, 6), { y: 0.27 }), new THREE.Color(sp.wood).offsetHSL(0, 0, -0.15).getStyle()),
  ];
  const geo = mergeGeometries(parts, false);
  cache.set(key, geo);
  return geo;
}

// The other things a tree gives, small enough to hop home.
export function pieceGeometry(id, spId) {
  const kind = id.endsWith('_log') ? 'log' : id.endsWith('_seed') ? 'seed' : id.endsWith('_figured') ? 'figured' : id;
  if (kind === 'log') return logGeometry(spId);
  const key = `piece|${kind}|${spId}`; if (cache.has(key)) return cache.get(key);
  const sp = SPECIES_BY_ID[spId], cyl = (a, b, l, n, o) => place(new THREE.CylinderGeometry(a, b, l, n), o);
  const parts = {
    bark: () => [tag(place(new THREE.CylinderGeometry(0.13, 0.13, 0.42, 8, 1, false, 0, 3.4), { rz: Math.PI / 2 }), sp.bark), tag(place(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 7, 1, false, 1, 3), { rz: 1.2, z: 0.12 }), sp.bark)],
    branch: () => [tag(cyl(0.022, 0.034, 0.75, 5, { rz: 1.4 }), sp.bark), tag(cyl(0.014, 0.02, 0.34, 4, { rz: 0.8, x: 0.14, y: 0.12 }), sp.bark), tag(place(new THREE.IcosahedronGeometry(0.09, 0), { x: 0.3, y: 0.22 }), sp.leaf)],
    resin: () => [tag(place(new THREE.IcosahedronGeometry(0.13, 1), { sy: 1.25 }), '#e8a53a'), tag(place(new THREE.IcosahedronGeometry(0.07, 1), { x: 0.13, y: -0.04 }), '#f3c063')],
    seed: () => [0, 1, 2].map((i) => tag(place(new THREE.SphereGeometry(0.065, 6, 5), { x: Math.cos(i * 2.1) * 0.09, z: Math.sin(i * 2.1) * 0.09, sy: 1.4 }), i ? '#8a6238' : sp.leaf)),
    figured: () => [tag(place(new THREE.BoxGeometry(0.62, 0.13, 0.26), {}), sp.wood), ...[-0.18, 0, 0.18].map((x) => tag(place(new THREE.TorusGeometry(0.075, 0.016, 4, 9), { rx: Math.PI / 2, x, y: 0.07 }), '#c8862f'))],
  }[kind]?.() ?? [tag(new THREE.IcosahedronGeometry(0.1, 0), '#d9b98a')];
  const geo = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)), false); cache.set(key, geo); return geo;
}

export function logGeometry(spId) {
  const key = `log|${spId}`;
  if (cache.has(key)) return cache.get(key);
  const sp = SPECIES_BY_ID[spId];
  const len = 0.8, r = 0.12;
  const parts = [
    tag(place(new THREE.CylinderGeometry(r, r, len, 8), { rz: Math.PI / 2 }), sp.bark),
    tag(place(new THREE.CylinderGeometry(r * 0.88, r * 0.88, 0.02, 8), { rz: Math.PI / 2, x: len / 2 }), sp.wood),
    tag(place(new THREE.CylinderGeometry(r * 0.88, r * 0.88, 0.02, 8), { rz: Math.PI / 2, x: -len / 2 }), sp.wood),
  ];
  const geo = mergeGeometries(parts, false);
  cache.set(key, geo);
  return geo;
}

// Height of the full mature model (for notch / effects placement).
export function trunkRadius(spId) {
  const s = SPECIES_BY_ID[spId].shape;
  return s === 'oak' ? 0.28 : s === 'willow' ? 0.21 : s === 'birch' ? 0.09 : s === 'silverwood' ? 0.13 : 0.15;
}
