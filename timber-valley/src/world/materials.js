// Shared materials and the shader patch that gives the world its life:
// wind sway, autumn colour, snow cover and the silverwood night glow.
import * as THREE from 'three';

export const uniforms = {
  uTime: { value: 0 },
  uWind: { value: 1 },
  uAutumn: { value: 0 },
  uSnow: { value: 0 },
  uBloom: { value: 0 }, // cherries in flower
  uGlow: { value: 0 },
  uWet: { value: 0 },
  uSing: { value: new THREE.Vector4(0, 0, 99, 0) }, // the ice was touched here (x, z), so many seconds ago
  uEve: { value: new THREE.Vector4(0, 0, 0, 0) }, // the colour low down in the sky, and how much of it lies on the water
  uRain: { value: 0 }, // falling just now, not what lies on the ground
  // Where something is about to be placed: the plants in front of it thin out.
  uSpot: { value: new THREE.Vector4() }, // x and z in the world, and the way to the camera
  uSolid: { value: new THREE.Vector2(-99, -99) }, // the tree one is at work on: that one never thins out
  uSpotPx: { value: new THREE.Vector4() }, // x, y and radius on the screen, and how low plants are left alone
};

// aLeaf attribute codes
export const LEAF = { WOOD: 0, DECIDUOUS: 1, EVERGREEN: 2, GLOW: 3, GRASS: 4, BLOSSOM: 5 };

export function patchMaterial(mat, { instanced = false, sway = true, snow = true, autumn = true, thin = false } = {}) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uTime; uniform float uWind;
        attribute float aLeaf; attribute vec3 aAutumn;
        varying float vLeaf; varying vec3 vAutumn; varying vec3 vWorldNormal; varying float vHeight;${thin ? 'uniform vec4 uSpot; uniform vec2 uSolid; varying float vFront;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vLeaf = aLeaf; vAutumn = aAutumn; vHeight = position.y;
        #ifdef USE_INSTANCING_COLOR
        vAutumn *= instanceColor.rgb; // lit up in autumn as well
        #endif
        ${instanced ? 'mat4 baseM = modelMatrix * instanceMatrix;' : 'mat4 baseM = modelMatrix;'}
        vec3 rootW = (baseM * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        vWorldNormal = normalize(mat3(baseM) * objectNormal);
        ${thin ? 'vFront = step(0.3, dot(rootW.xz - uSpot.xy, uSpot.zw)) * step(0.2, distance(rootW.xz, uSolid));' : ''}
        ${sway ? `
        float hgt = max(position.y, 0.0);
        float leafy = aLeaf > 0.5 ? 1.0 : 0.3;
        float k = leafy * hgt * hgt * 0.012 * uWind;
        float ph = uTime * 1.6 + rootW.x * 0.45 + rootW.z * 0.31;
        transformed.x += (sin(ph) + 0.35 * sin(ph * 2.7 + 1.3)) * k;
        transformed.z += (cos(ph * 0.83 + 0.7) * 0.7) * k;
        // The flutter depends on where a corner is and not on which face it
        // belongs to, or the crowns come apart along their edges.
        if (aLeaf > 0.5) { transformed += vec3(sin(uTime * 2.7 + position.z * 3.0 + rootW.z), sin(uTime * 3.1 + position.x * 4.0 + rootW.x), sin(uTime * 2.3 + position.y * 3.0 + rootW.x)) * 0.011 * uWind; }` : ''}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uAutumn; uniform float uSnow; uniform float uBloom; uniform float uGlow; uniform float uWet;
        varying float vLeaf; varying vec3 vAutumn; varying vec3 vWorldNormal; varying float vHeight;${thin ? 'uniform vec4 uSpotPx; varying float vFront;' : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${thin ? `if (vFront > 0.5) {
          vec2 cell = mod(floor(gl_FragCoord.xy / max(1.0, floor(uSpotPx.z / 160.0))), 4.0);
          float grain = mod(cell.x + cell.y * 2.0, 4.0) / 4.0 + mod(cell.x * 2.0 + cell.y, 4.0) / 16.0;
          if (grain < 0.93 * smoothstep(uSpotPx.w - 0.7, uSpotPx.w + 0.5, vHeight) * (1.0 - smoothstep(0.62, 1.0, distance(gl_FragCoord.xy, uSpotPx.xy) / uSpotPx.z))) discard;
        }` : ''}
        ${autumn ? `if (vLeaf > 0.5 && vLeaf < 1.5) diffuseColor.rgb = mix(diffuseColor.rgb, vAutumn, uAutumn);
        ${snow ? '/* Hoar frost on what kept its leaves. */ if (vLeaf > 0.5 && vLeaf < 1.5) diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.93, 0.97, 1.03), vec3(0.62, 0.60, 0.60), 0.35 * smoothstep(0.1, -0.6, vWorldNormal.y)), uSnow * 0.86);' : ''}
        if (vLeaf > 4.5) { float lum = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)); diffuseColor.rgb = mix(mix(diffuseColor.rgb, vAutumn, uAutumn), vec3(0.93, 0.53, 0.63) * (0.75 + lum * 1.6), uBloom); }` : ''}
        ${snow ? `// The boughs of a spruce are steep, and still they carry snow: most of it on the side it came from.
        float up = vLeaf > 1.5 && vLeaf < 2.5 ? smoothstep(0.02, 0.34, vWorldNormal.y) * (0.16 + 0.66 * smoothstep(-0.25, 0.45, vWorldNormal.z * 0.6 - vWorldNormal.x * 0.75)) : smoothstep(0.45, 0.85, vWorldNormal.y);
        float snowAmt = uSnow * up * (vLeaf > 3.5 ? 0.7 : 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.95, 0.98), snowAmt);` : ''}
        diffuseColor.rgb *= 1.0 - uWet * 0.12;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (vLeaf > 2.5 && vLeaf < 3.5) totalEmissiveRadiance += diffuseColor.rgb * (0.12 + uGlow * 0.9);`);
  };
  mat.customProgramCacheKey = () => `ew-${instanced}-${sway}-${snow}-${autumn}-${thin}`;
  return mat;
}

export const treeMaterial = patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, metalness: 0 }));
export const treeMaterialInstanced = patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92 }), { instanced: true });
// The same, while something is being placed. Leaving pixels out costs a phone
// something in every picture, so the woods wear it only then.
export const treeMaterialThin = patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92 }), { instanced: true, thin: true });
export const staticMaterial = patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }), { sway: false });
export const staticMaterialInstanced = patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }), { sway: false, instanced: true });

// Simple coloured materials for buildings, cached by colour.
// There is nothing for metal to mirror here, which made it all but black: it is
// drawn as a smooth grey instead.
const cache = new Map();
export function mat(color, opts = {}) {
  const key = `${color}|${opts.emissive || ''}|${opts.emissiveIntensity || 0}|${opts.rough ?? 0.85}|${opts.opacity ?? 1}|${opts.side || ''}`;
  if (!cache.has(key)) {
    const m = new THREE.MeshStandardMaterial({
      color, roughness: opts.rough ?? 0.85, metalness: 0, flatShading: true,
      emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0),
      emissiveIntensity: opts.emissiveIntensity ?? 0,
      transparent: (opts.opacity ?? 1) < 1, opacity: opts.opacity ?? 1,
      side: opts.side === 'double' ? THREE.DoubleSide : THREE.FrontSide,
    });
    patchMaterial(m, { sway: false, autumn: false });
    // Plain matte colours can be baked into vertex colours and merged (see merge.js).
    m.userData.plain = !opts.emissive && (opts.opacity ?? 1) === 1 && opts.side !== 'double';
    cache.set(key, m);
  }
  return cache.get(key);
}

// Windows and lanterns: their glow is driven from the atmosphere each frame.
export const glowMaterials = new Set();
export function glowMat(color) {
  const m = new THREE.MeshStandardMaterial({ color: '#3a3328', emissive: new THREE.Color(color), emissiveIntensity: 0.2, roughness: 0.6 });
  glowMaterials.add(m);
  return m;
}
// One shared glow material per colour, for things built in quantity (free-build windows).
const sharedGlow = new Map();
export const sharedGlowMaterials = () => sharedGlow.values();
export function glowMatShared(color) {
  if (!sharedGlow.has(color)) sharedGlow.set(color, glowMat(color));
  return sharedGlow.get(color);
}

// Geometry helpers: attach the custom attributes every patched material expects.
export function tag(geo, color, leaf = LEAF.WOOD, autumn = null) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count;
  const c = new THREE.Color(color), a = new THREE.Color(autumn ?? color);
  const cols = new Float32Array(n * 3), aut = new Float32Array(n * 3), lf = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    aut[i * 3] = a.r; aut[i * 3 + 1] = a.g; aut[i * 3 + 2] = a.b;
    lf[i] = leaf;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.setAttribute('aAutumn', new THREE.BufferAttribute(aut, 3));
  g.setAttribute('aLeaf', new THREE.BufferAttribute(lf, 1));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

// Ensure a geometry used with a patched material has the custom attributes.
export function ensureAttrs(geo) {
  const n = geo.attributes.position.count;
  if (!geo.attributes.aLeaf) geo.setAttribute('aLeaf', new THREE.BufferAttribute(new Float32Array(n), 1));
  if (!geo.attributes.aAutumn) geo.setAttribute('aAutumn', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  return geo;
}

// Slight per-vertex colour jitter gives faceted surfaces a hand-painted feel.
export function jitterColors(geo, amount = 0.06, seed = 1) {
  const c = geo.attributes.color;
  let s = seed;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < c.count; i += 3) {
    const k = 1 + (r() - 0.5) * amount * 2;
    for (let j = 0; j < 3 && i + j < c.count; j++) {
      c.setXYZ(i + j, c.getX(i + j) * k, c.getY(i + j) * k, c.getZ(i + j) * k);
    }
  }
  return geo;
}
