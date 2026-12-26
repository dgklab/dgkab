// Terrain, water and scattered ground detail (grass, flowers, rocks, ferns,
// mushrooms). All decoration is deterministic from the seed and instanced.
import { onGround } from './merge.js';
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/addons/BufferGeometryUtils.js';
import { TILE, heightAt } from '../core/worldgen.js';
import { mulberry32, makeNoise } from '../core/rng.js';
import { patchMaterial, tag, LEAF, staticMaterialInstanced, treeMaterialInstanced, uniforms } from './materials.js';

const C = {
  grass: new THREE.Color('#86a957'), grassDry: new THREE.Color('#aab262'), grassDeep: new THREE.Color('#628a45'),
  forest: new THREE.Color('#566b3c'), grove: new THREE.Color('#5f7d63'),
  sand: new THREE.Color('#cdbb8c'), rock: new THREE.Color('#8b8a80'), rockDark: new THREE.Color('#6f6e66'),
  alpine: new THREE.Color('#7f9f6a'), lush: new THREE.Color('#93b957'), wet: new THREE.Color('#5f7f4a'), cliff: new THREE.Color('#6d7077'), scree: new THREE.Color('#8d9094'), snow: new THREE.Color('#f1f5f8'),
  bank: new THREE.Color('#6e6247'), under: new THREE.Color('#58625a'),
};

// Every square is folded along the diagonal that lies most level, so that a
// shore running aslant is a line and not the teeth of a saw.
function fold(geo, w, d, height) {
  for (let z = 0, q = 0; z < d; z++) for (let x = 0; x < w; x++, q += 6) {
    const a = z * (w + 1) + x, b = a + w + 1, c = b + 1, e = a + 1;
    if (Math.abs(height(a) - height(c)) < Math.abs(height(b) - height(e))) [a, b, c, a, c, e].forEach((v, k) => geo.index.setX(q + k, v));
  }
}

export function buildTerrain(terrain, scene) {
  const { W, H, heights, tiles, region, seed } = terrain;
  const noise = makeNoise(seed ^ 0x1234);
  const VW = W + 1;
  // Extend the mesh beyond the map so the island sinks gently into the sea.
  const PAD = 16;
  const GW = W + PAD * 2, GH = H + PAD * 2;
  const geo = new THREE.PlaneGeometry(GW, GH, GW, GH);
  geo.rotateX(-Math.PI / 2);
  geo.translate(W / 2, 0, H / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const tmp = new THREE.Color();
  const tileAt = (x, z) => (x < 0 || z < 0 || x >= W || z >= H) ? TILE.WATER : tiles[z * W + x];

  for (let i = 0; i < pos.count; i++) {
    const x = Math.round(pos.getX(i)), z = Math.round(pos.getZ(i));
    let h;
    if (x >= 0 && z >= 0 && x <= W && z <= H) h = heights[z * VW + x];
    else h = -1.2 - Math.min(3, Math.max(Math.abs(Math.min(x, W - x)), Math.abs(Math.min(z, H - z))) * 0.15);
    const n = noise.fbm(x * 0.15, z * 0.15, 3);
    pos.setY(i, h + (n - 0.5) * 0.06);

    // Colour from the four surrounding tiles.
    let land = 0, water = 0, sand = 0, rock = 0, grove = 0;
    for (const [dx, dz] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) {
      const t = tileAt(x + dx, z + dz);
      if (t === TILE.WATER) water++; else land++;
      if (t === TILE.SAND) sand++;
      if (t === TILE.ROCK) rock++;
      const ri = (z + dz) * W + (x + dx);
      if (x + dx >= 0 && z + dz >= 0 && x + dx < W && z + dz < H && region[ri] === 1) grove++;
    }
    const m = noise.fbm(x * 0.09 + 50, z * 0.09, 3);
    tmp.copy(C.grass).lerp(C.grassDry, Math.max(0, m - 0.5) * 1.6).lerp(C.grassDeep, Math.max(0, 0.45 - m) * 1.8);
    tmp.lerp(C.forest, Math.max(0, noise(x * 0.2 + 9, z * 0.2) - 0.55) * 1.2);
    if (grove) tmp.lerp(C.grove, 0.55 * grove / 4);
    if (rock) tmp.lerp(n > 0.5 ? C.rock : C.rockDark, rock / 4 * 0.9);
    if (sand) tmp.lerp(C.sand, sand / 4 * 0.85);
    if (water) tmp.lerp(water === 4 ? C.under : C.bank, water === 4 ? 1 : 0.6);
    if (h < -0.4) tmp.lerp(C.under, 1);
    if (terrain.place === 'meadow' && h > -0.2 && !sand) { tmp.lerp(C.lush, 0.4); if (water) tmp.lerp(C.wet, 0.7); }
    if (terrain.place === 'alpine' && h > -0.2) {
      // Cooler grass, bare scree above the trees and snow that never melts.
      tmp.lerp(C.alpine, 0.35);
      tmp.lerp(C.scree, 0.85 * Math.min(1, Math.max(0, (h - terrain.treeLine + 0.7) / 0.9)));
      // Snow lies where it can; steep faces stay bare.
      const at = (dx, dz) => heights[Math.min(H, Math.max(0, z + dz)) * VW + Math.min(W, Math.max(0, x + dx))] ?? h;
      const steep = Math.hypot(at(1, 0) - at(-1, 0), at(0, 1) - at(0, -1)) / 2;
      if (h > 2) tmp.lerp(C.cliff, 0.8 * Math.min(1, Math.max(0, (steep - 0.55) / 0.5)));
      tmp.lerp(C.snow, Math.min(1, Math.max(0, (h - terrain.snowLine + (n - 0.5) * 1.6) / 0.35)) * Math.min(1, Math.max(0, (1.25 - steep) / 0.4)));
    }
    const v = 1 + (n - 0.5) * 0.12;
    colors[i * 3] = tmp.r * v; colors[i * 3 + 1] = tmp.g * v; colors[i * 3 + 2] = tmp.b * v;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  fold(geo, GW, GH, (i) => pos.getY(i));
  const n = pos.count;
  geo.setAttribute('aLeaf', new THREE.BufferAttribute(new Float32Array(n).fill(LEAF.GRASS), 1));
  geo.setAttribute('aAutumn', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.computeVertexNormals();
  const material = patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }), { sway: false, autumn: false });
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  mesh.name = 'terrain';
  scene.add(mesh);
  return mesh;
}

export function buildWater(terrain, scene) {
  const { W, H } = terrain;
  const PAD = 60;
  // Fine squares where there are shores to follow, and as few as can be out at sea, which is flat.
  const lines = (n) => [-PAD, -4, ...Array.from({ length: n + 1 }, (_, i) => i), n + 4, n + PAD];
  const xs = lines(W), zs = lines(H), geo = new THREE.PlaneGeometry(1, 1, xs.length - 1, zs.length - 1);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, xs[i % xs.length], -0.06, zs[Math.floor(i / xs.length)]);
  geo.computeBoundingSphere();
  const depth = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const inside = x >= 0 && z >= 0 && x <= W && z <= H;
    depth[i] = inside ? Math.max(0, -heightAt(terrain, x, z)) : 1.5;
    // The sea floor ends at the edge of the map: before that the water has closed over it.
    const rim = Math.min(x, z, W - x, H - z); if (inside && rim < 5 && depth[i] > 0.4) depth[i] = Math.max(depth[i], 1.5 * Math.min(1, (5 - rim) / 4));
  }
  fold(geo, xs.length - 1, zs.length - 1, (i) => depth[i]);
  // Under dry land nobody sees it: leave those triangles out.
  { const ix = geo.index.array, keep = []; for (let i = 0; i < ix.length; i += 3) if (depth[ix[i]] > 0 || depth[ix[i + 1]] > 0 || depth[ix[i + 2]] > 0) keep.push(ix[i], ix[i + 1], ix[i + 2]); geo.setIndex(keep); }
  geo.setAttribute('aDepth', new THREE.BufferAttribute(depth, 1));
  // How far it is to land, in tiles: the bottom falls steeply, and the green water and the ice would be a thin line by the depth alone.
  const shore = new Float32Array(pos.count).fill(9), n = xs.length, m = zs.length, REACH = 5;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const at = j * n + i; if (depth[at] > 0) continue;
    for (let b = -REACH; b <= REACH; b++) for (let a = -REACH; a <= REACH; a++) if (i + a >= 0 && i + a < n && j + b >= 0 && j + b < m) { const q = (j + b) * n + i + a, d = Math.hypot(xs[i + a] - xs[i], zs[j + b] - zs[j]); if (d < shore[q]) shore[q] = d; }
  }
  geo.setAttribute('aShore', new THREE.BufferAttribute(shore, 1));
  const material = new THREE.MeshStandardMaterial({ color: '#4f8a8b', roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.9, depthWrite: false });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.uniforms.uShallow = { value: new THREE.Color('#86d3b4') };
    shader.uniforms.uDeep = { value: new THREE.Color('#1b5a74') };
    shader.uniforms.uSky = waterSky;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aDepth; attribute float aShore; varying float vDepth; varying float vShore; varying vec3 vWPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDepth = aDepth; vShore = aShore; vWPos = (modelMatrix * vec4(position,1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uTime; uniform vec3 uShallow; uniform vec3 uDeep; uniform vec3 uSky; uniform float uSnow; uniform float uRain; uniform vec4 uSing; uniform vec4 uEve;
        varying float vDepth; varying float vShore; varying vec3 vWPos;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float d = clamp(min(vDepth / 0.35, 1.0) * 0.12 + vShore / 5.0, 0.0, 1.0);
        // Green where one could wade, and a deep blue further out.
        vec3 mid = vec3(0.082, 0.352, 0.376);
        diffuseColor.rgb = d < 0.45 ? mix(uShallow, mid, smoothstep(0.0, 0.45, d)) : mix(mid, uDeep, smoothstep(0.45, 1.0, d));
        diffuseColor.rgb = mix(diffuseColor.rgb, uSky, 0.12);
        // Broad patches where the wind lies, and thin glints here and there that
        // come and go. Waves in even rows made the lake striped like an old television.
        vec2 w = vWPos.xz + 0.9 * vec2(sin(vWPos.z * 0.61 + uTime * 0.23), sin(vWPos.x * 0.53 - uTime * 0.19));
        float calm = sin(w.x * 0.37 + w.y * 0.21 + uTime * 0.11) * sin(w.y * 0.43 - w.x * 0.13 - uTime * 0.09);
        vec2 q = w + 0.35 * vec2(sin(w.y * 2.3 + uTime * 0.8), sin(w.x * 1.9 - uTime * 0.7));
        vec2 rt = normalize(vec2(viewMatrix[0][0], viewMatrix[2][0]));
        vec2 uv = vec2(dot(vWPos.xz, rt), dot(vWPos.xz, vec2(-rt.y, rt.x)) + 0.05 * sin(dot(vWPos.xz, rt) * 2.0 + uTime * 0.7)) * vec2(0.62, 1.55);
        uv.x += 0.37 * floor(uv.y);
        vec2 id = floor(uv); float h1 = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453), h2 = fract(h1 * 57.31), h3 = fract(h1 * 113.7);
        vec2 at = fract(uv) - vec2(0.3 + 0.4 * h2, 0.25 + 0.5 * h3);
        float shine = max(0.0, sin(uTime * (0.35 + 0.3 * h2) + h1 * 40.0));
        float glint = step(0.45, h3) * shine * smoothstep(1.0, 0.75, length(at / vec2((0.1 + 0.18 * h2) * (0.5 + 0.5 * shine), 0.055)));
        diffuseColor.rgb += vec3(0.02, 0.05, 0.055) * calm + uSky * 0.42 * glint;
        // Small waves that come in along the shore, one after the other, and are gone before the next.
        float come = fract(vShore * 0.62 + uTime * 0.11 + 0.25 * sin(w.x * 0.8 + w.y * 0.6));
        diffuseColor.rgb += uSky * 0.20 * smoothstep(0.10, 0.0, abs(come - 0.5)) * smoothstep(2.4, 0.6, vShore) * smoothstep(0.1, 0.5, vShore);
        // Morning and evening: the sky lies on the water, in long bands across the way one looks.
        if (uEve.a > 0.01) { float band = 0.5 + 0.5 * sin(uv.y * 0.9 + 1.4 * sin(uv.x * 0.35 + uTime * 0.05) + calm * 1.6); diffuseColor.rgb = mix(diffuseColor.rgb, uEve.rgb, uEve.a * (0.30 + 0.42 * smoothstep(0.35, 0.95, band)) * (0.45 + 0.55 * d)); }
        // Rain: a ring for each drop, never two at the same place.
        if (uRain > 0.02) for (int k = 0; k < 2; k++) {
          vec2 g = vWPos.xz * (k == 0 ? 1.5 : 2.3) + float(k) * 7.3, c = floor(g); float t0 = uTime * 0.9 + fract(sin(dot(c, vec2(41.3, 289.1))) * 9871.3) * 9.0, n = floor(t0), f = fract(t0);
          float r1 = fract(sin(dot(c + n, vec2(12.99, 78.23))) * 43758.5), r2 = fract(r1 * 91.7); vec2 o = fract(g) - vec2(0.3 + 0.4 * r1, 0.3 + 0.4 * r2);
          diffuseColor.rgb += uSky * 0.27 * uRain * (1.0 - f) * smoothstep(0.05, 0.0, abs(length(o) - f * 0.3));
        }
        float foam = smoothstep(0.16, 0.0, vDepth) * (0.6 + 0.4 * sin(uTime * 2.0 + vWPos.x * 5.0 + vWPos.z * 3.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.95, 0.92), foam * 0.55);
        diffuseColor.a = mix(mix(0.5, 0.94, smoothstep(0.0, 0.7, d)), 1.0, smoothstep(0.9, 1.45, vDepth));
        // Ice from the shores in the winter, with open water further out.
        float cold = smoothstep(0.35, 0.85, uSnow);
        if (cold > 0.0) {
          vec2 i2 = vWPos.xz; float rag = 0.4 * sin(i2.x * 0.9 + 1.3 * sin(i2.y * 0.6)) + 0.16 * sin(i2.y * 2.9 + i2.x * 1.1), lim = (1.9 + rag) * cold;
          float ice = smoothstep(lim, lim - 0.07, vShore), lip = ice * smoothstep(lim - 0.22, lim - 0.05, vShore);
          vec2 cr = i2 + 0.4 * sin(i2.yx * 1.3); float crack = smoothstep(0.035, 0.0, abs(sin(cr.x * 0.9 + cr.y * 0.5) * 0.7 + 0.3 * sin(cr.y * 2.1 - cr.x))) * 0.5;
          vec3 frozen = mix(vec3(0.60, 0.78, 0.86), vec3(0.88, 0.93, 0.96), clamp(smoothstep(1.0, 0.0, vShore) + 0.35 * sin(i2.x * 0.8 + sin(i2.y * 0.7) * 2.0), 0.0, 1.0) * 0.8 + lip * 0.2);
          diffuseColor.rgb = mix(diffuseColor.rgb, frozen + crack * 0.12, ice);
          // Touched: it runs along the ice, and lights the cracks as it goes.
          float go = length(i2 - uSing.xy) - uSing.z * 5.0; if (uSing.z < 4.0) diffuseColor.rgb += ice * (1.0 - uSing.z / 4.0) * smoothstep(0.9, 0.0, abs(go)) * (vec3(0.10, 0.16, 0.20) + crack * 0.7); diffuseColor.a = mix(diffuseColor.a, 0.96, ice);
        }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 wn = vec3(sin(q.x * 2.3 + uTime * 1.1) * 0.03 + calm * 0.02, 1.0, cos(q.y * 2.1 + uTime * 0.9) * 0.03);
        normal = normalize((viewMatrix * vec4(normalize(wn), 0.0)).xyz);`);
  };
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'water';
  mesh.renderOrder = 2;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}
export const waterSky = { value: new THREE.Color('#bcd6dc') };

// ---- Ground detail
function grassTuft() {
  const parts = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.ConeGeometry(0.035, 0.26 + i * 0.05, 3, 1, true); // no foot: it stands in the ground
    g.translate(0, 0.13, 0);
    g.rotateZ((i - 1) * 0.35); g.rotateY(i * 2.1);
    g.translate((i - 1) * 0.04, 0, 0);
    parts.push(tag(g, i === 1 ? '#86a35a' : '#6f8c48', LEAF.DECIDUOUS, '#b59a4a'));
  }
  return mergeGeometries(parts);
}
function flower(color) {
  const stem = new THREE.CylinderGeometry(0.01, 0.01, 0.22, 3); stem.translate(0, 0.11, 0);
  const head = new THREE.OctahedronGeometry(0.055, 0); head.translate(0, 0.24, 0);
  return mergeGeometries([tag(stem, '#5f7d3e', LEAF.DECIDUOUS, '#8a7a3a'), tag(head, color, LEAF.DECIDUOUS, '#a8743c')]);
}
function rock() {
  const g = onGround(new THREE.DodecahedronGeometry(0.22, 0));
  g.scale(1, 0.6, 0.85); g.translate(0, 0.05, 0);
  return tag(g, '#8f8e86');
}
function bush() {
  const parts = [];
  for (let i = 0; i < 4; i++) {
    const g = onGround(new THREE.IcosahedronGeometry(0.22 + (i % 2) * 0.06, 0));
    g.translate(Math.cos(i * 1.7) * 0.16, 0.18 + (i % 2) * 0.06, Math.sin(i * 1.7) * 0.16);
    parts.push(tag(g, i % 2 ? '#6a8c45' : '#5b7d3e', LEAF.DECIDUOUS, '#9a5a2e'));
  }
  // Berries
  for (let i = 0; i < 3; i++) { const g = new THREE.OctahedronGeometry(0.038, 0); g.translate(Math.cos(i * 2.2) * 0.24, 0.26, Math.sin(i * 2.2) * 0.24); parts.push(tag(g, '#b3394a', LEAF.DECIDUOUS, '#b3394a')); }
  return mergeGeometries(parts);
}
function fern() {
  const parts = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.ConeGeometry(0.05, 0.42, 3);
    g.scale(1, 1, 0.25); g.translate(0, 0.21, 0); g.rotateX(0.9); g.rotateY(i * Math.PI / 3);
    parts.push(tag(g, i % 2 ? '#4f7a3f' : '#5e8a48', LEAF.DECIDUOUS, '#a0622f'));
  }
  return mergeGeometries(parts);
}
function mushroom() {
  const st = new THREE.CylinderGeometry(0.02, 0.025, 0.08, 5); st.translate(0, 0.04, 0);
  const cap = new THREE.SphereGeometry(0.055, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2); cap.translate(0, 0.075, 0);
  return mergeGeometries([tag(st, '#ece2cf'), tag(cap, '#b8473a')]);
}
function reed() {
  const parts = [];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.CylinderGeometry(0.008, 0.012, 0.5 + i * 0.07, 3); g.translate(0, 0.27, 0); g.rotateZ((i - 1.5) * 0.12); g.translate((i - 1.5) * 0.03, 0, (i % 2) * 0.03);
    parts.push(tag(g, '#7b8a4a', LEAF.DECIDUOUS, '#a8915a'));
  }
  const head = new THREE.CylinderGeometry(0.02, 0.02, 0.09, 4); head.translate(0, 0.55, 0);
  parts.push(tag(head, '#6b4a33'));
  return mergeGeometries(parts);
}

function lily() {
  const parts = [];
  for (let i = 0; i < 3; i++) { const g = new THREE.CircleGeometry(0.13 - i * 0.02, 8, 0.4, Math.PI * 2 - 0.5); g.rotateX(-Math.PI / 2); g.rotateY(i * 2); g.translate(Math.cos(i * 2.1) * 0.13, i * 0.002, Math.sin(i * 2.1) * 0.13); parts.push(tag(g, i % 2 ? '#5f9150' : '#6fa15a')); }
  for (let i = 0; i < 5; i++) { const g = new THREE.ConeGeometry(0.02, 0.07, 3); g.translate(0, 0.035, 0); g.rotateX(0.6); g.rotateY(i * 1.26); g.translate(0.13, 0.01, 0); parts.push(tag(g, '#fbeef2')); }
  return mergeGeometries(parts.map((g) => g.index ? g.toNonIndexed() : g));
}

export function buildDecor(terrain, scene, isFree) {
  const { W, H, tiles, region, seed } = terrain;
  const rnd = mulberry32(seed ^ 0xdec0);
  const noise = makeNoise(seed ^ 0x77);
  const lists = { grass: [], flowerY: [], flowerW: [], flowerP: [], rock: [], bush: [], fern: [], mush: [], reed: [], lily: [] }, wet = terrain.place === 'meadow';
  // Beside the water in the meadows: reeds, and lilies further out.
  const waters = (x, z) => { let n = 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (tiles[(z + dz) * W + x + dx] === TILE.WATER) n++; return n; };
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const t = tiles[z * W + x];
    if (wet && x && z && x < W - 1 && z < H - 1 && Math.hypot(x - 32, z - 32) < 26) {
      const n = waters(x, z);
      if (t === TILE.WATER && n === 3 && rnd() < 0.55) for (let i = 0; i < 3; i++) lists.lily.push([x + rnd(), z + rnd()]);
      if (t !== TILE.WATER && n && rnd() < 0.7) for (let i = 0; i < 5; i++) lists.reed.push([x + rnd(), z + rnd()]);
    }
    if (t === TILE.WATER || terrain.elevTile[z * W + x] > terrain.treeLine + 0.3) continue;
    const grove = region[z * W + x] === 1;
    const n = noise.fbm(x * 0.13, z * 0.13, 2);
    const k = 2 + Math.floor(rnd() * 3);
    for (let i = 0; i < k; i++) {
      const px = x + rnd(), pz = z + rnd();
      const r = rnd();
      const free = isFree(x, z);
      if (t === TILE.ROCK) { if (r < 0.25) lists.rock.push([px, pz]); continue; }
      if (t === TILE.SAND) { if (r < 0.18) lists.reed.push([px, pz]); else if (r < 0.24) lists.rock.push([px, pz]); continue; }
      if (r < 0.5 * (0.5 + n)) { lists.grass.push([px, pz]); continue; }
      const r2 = rnd();
      if (r2 < 0.12 && free && n > 0.42) lists[grove ? 'flowerW' : n > 0.55 ? 'flowerY' : 'flowerP'].push([px, pz]);
      else if (r2 < 0.15 && free && n < 0.5) lists.bush.push([px, pz]);
      else if (r2 < 0.22 && (grove || n < 0.4)) lists.fern.push([px, pz]);
      else if (r2 < 0.235) lists.mush.push([px, pz]);
      else if (r2 < 0.26) lists.rock.push([px, pz]);
    }
  }
  const meshes = [];
  const byTile = new Map(), cleared = new Set(); // tile -> what grows there or leans in over it, so buildings can clear the ground
  const sets = [];          // one per mesh: every plant it has, of which those in the picture are sent
  const make = (geo, list, mat, scale = [0.8, 1.3], shadow = false, level = null, wide = 0) => {
    if (!list.length) return;
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler();
    const set = { mesh, plants: [], shadow, stale: true }; sets.push(set);
    list.forEach(([x, z]) => {
      const sc = scale[0] + rnd() * (scale[1] - scale[0]);
      p.set(x, level ?? heightAt(terrain, x, z) - 0.02, z);
      q.setFromEuler(e.set(0, rnd() * Math.PI * 2, 0));
      s.set(sc, sc, sc);
      m.compose(p, q, s);
      const plant = { set, hidden: 0, matrix: m.clone(), x, y: p.y, z, k: sc }, r = wide * sc;
      set.plants.push(plant);
      for (let tz = Math.floor(z - r); tz <= Math.floor(z + r); tz++) for (let tx = Math.floor(x - r); tx <= Math.floor(x + r); tx++) {
        const key = tz * W + tx; if (!byTile.has(key)) byTile.set(key, []);
        byTile.get(key).push(plant);
      }
    });
    mesh.castShadow = shadow; mesh.receiveShadow = true;
    mesh.frustumCulled = false; mesh.count = 0;
    scene.add(mesh); meshes.push(mesh);
  };
  make(grassTuft(), lists.grass, treeMaterialInstanced, [0.7, 1.4]);
  make(flower('#f1d45a'), lists.flowerY, treeMaterialInstanced);
  make(flower('#e9e6f2'), lists.flowerW, treeMaterialInstanced);
  make(flower('#c98bc4'), lists.flowerP, treeMaterialInstanced);
  make(rock(), lists.rock, staticMaterialInstanced, [0.6, 1.8], true, null, 0.18);
  make(bush(), lists.bush, treeMaterialInstanced, [0.8, 1.3], true, null, 0.36);
  make(fern(), lists.fern, treeMaterialInstanced, [0.8, 1.4], false, null, 0.25);
  make(mushroom(), lists.mush, staticMaterialInstanced, [0.7, 1.3]);
  make(reed(), lists.reed, treeMaterialInstanced, wet ? [0.9, 1.7] : [0.8, 1.3]);
  make(lily(), lists.lily, staticMaterialInstanced, [0.8, 1.4], false, -0.045);
  const setTile = (x, z, visible) => {
    const key = z * W + x; if (cleared.has(key) !== visible) return;
    if (visible) cleared.delete(key); else cleared.add(key);
    for (const e of byTile.get(key) ?? []) { e.hidden += visible ? -1 : 1; e.set.stale = true; }
  };
  // Send what `sight` sees. `touched`: only where buildings have come or gone.
  const show = (sight, touched = false) => {
    for (const set of sets) {
      if (touched && !set.stale) continue;
      set.stale = false;
      let i = 0;
      for (const e of set.plants) if (!e.hidden && sight.sees(e.x, e.y, e.z, 0.9 * e.k, 0.7 * e.k, set.shadow)) set.mesh.setMatrixAt(i++, e.matrix);
      set.mesh.count = i; set.mesh.visible = i > 0; set.mesh.instanceMatrix.needsUpdate = true;
    }
  };
  return { meshes, show, hideTile: (x, z) => setTile(x, z, false), showTile: (x, z) => setTile(x, z, true) };
}
