// The picture behind the title: a cabin by a lake, made of the game's own
// models and seen from the water. Whoever has not begun sees what it can
// become; after that it has the season, the hour, the weather, the forester
// and the yard of the world you would return to (core/yard.js). A picture only: nothing here
// knows the rules of the game, and all of it is thrown away on the way in.
import * as THREE from 'three';
import { treeGeometry } from './treeModels.js';
import { deerModel, birdModel } from './wildlife.js';
import { DREAM } from '../core/yard.js';
import { buildModel } from './buildingModels.js';
import { treeMaterialInstanced, staticMaterialInstanced, uniforms, tag, LEAF } from './materials.js';
import { Character } from './character.js';
import { sitting } from './catView.js';
import { mergeRigid } from './merge.js';
import { COATS } from '../data/cat.js';
import { mulberry32 } from '../core/rng.js';

// Each light: the sky from top to horizon, the hills from far to near, the sun
// (or moon), what fills the shadows, and how much mist, glow and stars there is.
// `from` is where the light comes from, `at` where the disc stands in the sky.
const LIGHT = {
  dawn: { top: '#6688b4', mid: '#dfb3a4', hor: '#ffe3ba', far: '#a3a7be', near: '#5c7a78', sun: '#ffcf9e', si: 2.5, from: [-11, 5, 4], hs: '#b9c0d4', hg: '#4d5140', hi: 1.15, glow: 0.7, stars: 0, disc: '#fff0cf', at: [-0.2, 0.13], mist: 0.85, veil: '#ffe9d2' },
  day: { top: '#5a9acb', mid: '#a9d2e2', hor: '#eef2dc', far: '#9bbac0', near: '#5f8d78', sun: '#fff1d2', si: 3.0, from: [-8, 11, 6], hs: '#cfe2ee', hg: '#5f5e42', hi: 1.2, glow: 0.2, stars: 0, disc: '#fffdf0', at: [0.36, 0.5], mist: 0.3, veil: '#eef5ec' },
  golden: { top: '#6f8fb6', mid: '#efc08e', hor: '#ffe2a0', far: '#b59f98', near: '#6f7f5c', sun: '#ffc877', si: 3.3, from: [-13, 5.5, 1.6], hs: '#c9bfae', hg: '#5c4c30', hi: 1.05, glow: 0.55, stars: 0, disc: '#fff3c8', at: [-0.24, 0.14], mist: 0.55, veil: '#ffdfa6' },
  dusk: { top: '#2f3f6e', mid: '#c2747a', hor: '#ffc184', far: '#80687f', near: '#3c5058', sun: '#ff9f63', si: 2.3, from: [-13, 4.6, -1.2], hs: '#9a98bd', hg: '#34362f', hi: 1.05, glow: 1, stars: 0.4, disc: '#ffe3b0', at: [-0.19, 0.1], mist: 0.6, veil: '#f0a98c' },
  night: { top: '#0b1630', mid: '#203457', hor: '#4a628a', far: '#2f4364', near: '#172b38', sun: '#a9c4f4', si: 1.15, from: [8, 9, 5], hs: '#54709c', hg: '#1f2a30', hi: 0.95, glow: 1, stars: 1, disc: '#f4f1df', at: [-0.205, 0.25], mist: 0.4, veil: '#6f8cb8' },
};
// Rain takes the sun out of whichever hour it is.
function rained(L, night) {
  const g = new THREE.Color(night ? '#1d2a3a' : '#8d9ba0'), k = (h, q) => `#${new THREE.Color(h).lerp(g, q).getHexString()}`;
  return { ...L, top: k(L.top, 0.75), mid: k(L.mid, 0.8), hor: k(L.hor, 0.62), far: k(L.far, 0.6), near: k(L.near, 0.35), sun: k(L.sun, 0.6), si: L.si * 0.32, hs: k(L.hs, 0.5), hi: L.hi * 1.15, glow: Math.max(0.75, L.glow), stars: 0, disc: k(L.hor, 0.62), mist: 0.95, veil: k(L.veil, 0.7) };
}
const SEASON = { spring: [0, 0, 1], summer: [0, 0, 0], autumn: [0.95, 0, 0], winter: [0.7, 0.85, 0] };
const LEAVES = { spring: ['#f0b9c6', 6], summer: ['#a9bb5c', 5], autumn: ['#d98a3c', 20] };
const FRAME = 1000 / 31, NEAR = 2.3; // seconds the way in takes
const ease = (k) => { const q = Math.max(0, Math.min(1, k)); return q * q * (3 - 2 * q); };

export class TitleScene {
  constructor(holder, { season = 'summer', light = 'dusk', rain = false, look = {}, cat = null, yard = DREAM, still = false, plain = false } = {}) {
    this.holder = holder; this.still = still; this.time = 3; this.own = []; this.light = light; this.season = season; this.rain = rain && season !== 'winter';
    const L = this.L = this.rain ? rained(LIGHT[light], light === 'night') : LIGHT[light], r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true;
    r.setPixelRatio(Math.min(plain ? 1 : 2, window.devicePixelRatio || 1));
    r.domElement.setAttribute('aria-hidden', 'true');
    holder.appendChild(r.domElement);
    const [autumn, snow, bloom] = SEASON[season] ?? SEASON.summer;
    // The game's own world, which grows meanwhile, writes to these too: they are set for every picture.
    this.weather = { uAutumn: autumn, uSnow: snow, uBloom: bloom, uGlow: L.glow, uWet: this.rain ? 0.85 : 0, uWind: still ? 0.3 : light === 'day' ? 1.1 : 0.8 };
    this.snow = snow;

    const s = this.scene = new THREE.Scene();
    s.fog = new THREE.Fog(new THREE.Color(L.near).lerp(new THREE.Color(L.mid), 0.62), 13, 40);
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
    this.under = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
    s.add(new THREE.HemisphereLight(L.hs, L.hg, L.hi));
    const sun = new THREE.DirectionalLight(L.sun, L.si);
    sun.position.set(...L.from); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 11, bottom: -9, near: 1, far: 45 });
    s.add(sun);
    // The low sun behind the hills, on the edges of things.
    const rim = new THREE.DirectionalLight(L.hor, L.si * (light === 'day' ? 0.15 : 0.55)); rim.position.set(L.at[0] * 20, 5, -16); s.add(rim);

    this.sky(); this.clouds(); this.hills(); this.ground(); this.woods(); this.yard(look, cat, yard); this.lake(); this.air(); this.mist(); this.life();
    // The water does not show what is small, far up the valley or in the air: that is drawn once, not twice.
    for (const o of [this.cloud, this.deer, ...(this.birds ?? []), this.leaves, this.embers, this.fall, ...this.far, ...this.sheets]) o?.traverse((q) => q.layers.set(1)); this.camera.layers.enable(1);
    this.scene.traverse((o) => { if (o.isLight) o.layers.enable(1); });
    this.resize(); this.onResize = () => { this.resize(); this.draw(); };
    window.addEventListener('resize', this.onResize);
    this.last = 0;
  }
  // Made ready to be seen, a piece at a time, so that the loading screen can move
  // meanwhile (`on` is told how far, 0..1). Then the first picture, truly drawn.
  async ready(on = () => {}) {
    const r = this.renderer, all = [...this.scene.children], pause = () => new Promise((f) => requestAnimationFrame(f));
    for (let i = 0; i < all.length; i += 4) {
      for (const o of all.slice(i, i + 4)) r.compile(o, this.camera, this.scene);
      for (const p of r.info.programs) p.getUniforms(); // waits for it here, and not all at once below
      on(Math.min(1, (i + 4) / all.length)); await pause(); if (this.over) return;
    }
    this.draw(); this.settled(); if (!this.still) this.tick = requestAnimationFrame((t) => this.loop(t));
  }
  keep(...x) { this.own.push(...x); return x[0]; }

  sky() {
    const L = this.L, c = (h) => ({ value: new THREE.Color(h) });
    const m = this.keep(new THREE.ShaderMaterial({ depthWrite: false, fog: false, side: THREE.BackSide,
      uniforms: { top: c(L.top), mid: c(L.mid), hor: c(L.hor), disc: c(L.disc), sunAt: { value: new THREE.Vector3(L.at[0], L.at[1], -1).normalize() }, stars: { value: L.stars }, t: { value: 0 } },
      vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 d; uniform vec3 top, mid, hor, disc, sunAt; uniform float stars, t;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main(){ vec3 n = normalize(d); float y = max(n.y, 0.0);
          vec3 c = mix(hor, mid, smoothstep(0.0, 0.2, y)); c = mix(c, top, smoothstep(0.12, 0.62, y));
          float a = distance(n, sunAt); c += disc * (exp(-a * 5.0) * 0.32); c = mix(c, disc, smoothstep(0.034, 0.031, a));
          vec2 g = vec2(atan(n.x, -n.z) * 46.0, n.y * 46.0), id = floor(g); float k = h(id);
          if (k > 0.86) { vec2 o = vec2(h(id + 3.1), h(id + 7.7)) * 0.6 + 0.2; float s = smoothstep(0.075, 0.0, distance(fract(g), o)); c += stars * s * smoothstep(0.1, 0.4, y) * (0.65 + 0.35 * sin(t * (1.0 + k * 2.0) + k * 90.0)); }
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }` }));
    this.skyMat = m;
    this.dome = new THREE.Mesh(this.keep(new THREE.SphereGeometry(120, 32, 20)), m); this.dome.renderOrder = -10;
    this.scene.add(this.dome);
  }

  // Clouds of a few soft stones each, on their slow way over.
  clouds() {
    const L = this.L, rnd = mulberry32(8), n = this.rain ? 0 : 5; if (!n) return;
    const m = this.cloud = new THREE.InstancedMesh(this.keep(new THREE.IcosahedronGeometry(1, 1)), this.keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(L.hor).lerp(new THREE.Color(L.mid), 0.45), transparent: true, opacity: this.light === 'night' ? 0.25 : 0.62, fog: false, depthWrite: false })), n * 5);
    this.puffs = []; for (let c = 0; c < n; c++) for (let i = 0; i < 5; i++) { const s = 1 - Math.abs(i - 2) * 0.27; this.puffs.push({ x: (c - 2) * 21 + rnd() * 9 + (i - 2) * 1.9, y: 19 + (c * 7 % 5) * 2.1 + rnd() * 0.5, z: -84 - c, s: s * (1.7 + rnd() * 0.5), v: 0.16 + (c % 3) * 0.05 }); }
    m.renderOrder = -9; m.frustumCulled = false; this.scene.add(m); this.keep(m);
  }
  // Mountains with the light on one side of them, then two wooded ridges, each
  // darker than the one behind.
  hills() {
    const L = this.L, C = (h) => new THREE.Color(h), snow = C(L.disc).lerp(C(L.mid), 0.22), lit = C(L.far).lerp(C(L.hor), 0.42), dark = C(L.far).lerp(C(L.top), 0.22), rnd = mulberry32(21), haze = C(L.hor).lerp(C(L.mid), 0.5);
    const p = [], col = [], sunX = Math.sign(L.at[0] || -1), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), c = C('#fff');
    const tri = (u, v, w) => {
      n.crossVectors(a.subVectors(v, u), b.subVectors(w, u)).normalize(); const top = Math.max(u.y, v.y, w.y), mid = (u.y + v.y + w.y) / 3;
      c.copy(dark).lerp(lit, Math.max(0, Math.min(1, 0.45 + n.x * sunX * 0.75 + n.y * 0.2))); if (mid > 11.5 + (rnd() - 0.5) * 2.5 || (this.snow && mid > 4)) c.lerp(snow.clone().lerp(dark, 0.42 - Math.max(-0.4, Math.min(0.42, n.x * sunX * 0.7 + n.y * 0.2))), 0.8); c.lerp(haze, Math.max(0, 0.6 - top * 0.045));
      for (const q of [u, v, w]) { p.push(q.x, q.y, q.z); col.push(c.r, c.g, c.b); }
    };
    // Each summit is a fan of slopes round a peak.
    for (const [x, h, w] of [[-34, 13, 17], [-19, 17.5, 15], [-7, 14.5, 12], [4, 19, 17], [19, 14, 15], [34, 17, 18], [-50, 16, 18], [51, 14, 18]]) {
      const peak = new THREE.Vector3(x + rnd() * 2, h, -78), ring = [], shoulder = [], k = 9;
      for (let i = 0; i <= k; i++) { const an = Math.PI * i / k, r = 0.8 + rnd() * 0.4; ring.push(new THREE.Vector3(x + Math.cos(an) * w * r, -1, -78 + Math.sin(an) * 9)); shoulder.push(new THREE.Vector3(x + Math.cos(an) * w * 0.42 * (0.75 + rnd() * 0.5), h * (0.5 + rnd() * 0.17), -78 + Math.sin(an) * 4)); }
      for (let i = 0; i < k; i++) { tri(peak, shoulder[i + 1], shoulder[i]); tri(shoulder[i], shoulder[i + 1], ring[i]); tri(shoulder[i + 1], ring[i + 1], ring[i]); }
    }
    const g = this.keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    this.scene.add(new THREE.Mesh(g, this.keep(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }))));
    const near = C(L.near);
    [[-54, 5.4, 2.6, 0.09, C(L.far).lerp(near, 0.35), 0.8], [-37, 2.9, 1.5, 0.14, C(L.far).lerp(near, 0.72), 1.1]].forEach(([z, base, amp, f, color, wood], i) => {
      const q = [], w = 72, step = 0.5, y = (x) => base + Math.sin(x * f + i * 2.1) * amp * 0.6 + Math.sin(x * f * 2.7 + i) * amp * 0.34 + Math.abs(x) * 0.03;
      const add = (...v) => q.push(...v);
      for (let x = -w; x < w; x += step) {
        const y0 = y(x), y1 = y(x + step), k = Math.abs(Math.sin(x * 12.9 + i) * 43.7) % 1, h = wood * (0.7 + k * 0.9), m = x + step / 2, yc = y(m) - 0.3; add(x, -2, z, x + step, -2, z, x + step, y1, z, x, -2, z, x + step, y1, z, x, y0, z);
        add(m - 0.4 * wood, yc, z, m + 0.4 * wood, yc, z, m, yc + h, z);
      }
      const e = this.keep(new THREE.BufferGeometry()); e.setAttribute('position', new THREE.Float32BufferAttribute(q, 3));
      this.scene.add(new THREE.Mesh(e, this.keep(new THREE.MeshBasicMaterial({ color: this.snow ? color.lerp(C('#dfe6f2'), 0.25) : color, fog: false }))));
    });
  }

  // The valley opens to the left of the cabin: nothing tall grows there, so one
  // sees over the mist to the mountains.
  static open(x, z) { const d = -z - 4.4; return d > 0 && Math.abs(x + 1.25 + d * 0.13) < 0.55 + d * 0.15; }
  static shore(x) { return 0.35 * Math.sin(x * 0.55) + 0.2 * Math.sin(x * 1.3 + 1) + (Math.abs(x) > 5 ? (Math.abs(x) - 5) * 0.55 : 0); }
  static height(x, z) {
    const d = TitleScene.shore(x) - z; // how far in from the water
    return d < 0 ? d * 0.5 : Math.min(0.32, d * 0.42) + Math.max(0, d - 4.5) * 0.09 + Math.sin(x * 0.8) * Math.sin(z * 0.7) * 0.06 * Math.min(1, d);
  }
  ground() {
    let g = new THREE.PlaneGeometry(60, 34, 170, 96); g.rotateX(-Math.PI / 2); g.translate(0, 0, -11);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, TitleScene.height(p.getX(i), p.getZ(i)));
    g = g.toNonIndexed(); g.computeVertexNormals();
    const q = g.attributes.position, col = [], a = new THREE.Color('#7d9a52'), b = new THREE.Color('#5f8246'), sand = new THREE.Color('#b99f73'), c = new THREE.Color(), rnd = mulberry32(4);
    for (let i = 0; i < q.count; i += 3) {
      const y = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3; c.copy(a).lerp(b, rnd());
      if (y < 0.13) c.lerp(sand, 0.85);
      else { // the path from the water to the door, worn by walking
        const mx = (q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3, mz = (q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)) / 3, k = Math.max(0, Math.min(1, (0.2 - mz) / 2.1)), px = -1.0 + k * k * 1.35;
        if (mz > -2.3 && Math.abs(mx - px) < 0.24 + rnd() * 0.12) c.lerp(sand, 0.62); else if (rnd() < 0.12) c.lerp(new THREE.Color('#a3a85a'), 0.5);
      }
      for (let j = 0; j < 3; j++) col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); this.keep(g);
    const m = this.keep(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }));
    if (this.snow) m.color.set('#ffffff'), m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.93, 0.97), 0.86);'); };
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; this.scene.add(mesh);
  }

  many(geo, material, list, cast = true) {
    const m = new THREE.InstancedMesh(geo, material, list.length), at = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    list.forEach(([x, y, z, s, ry], i) => m.setMatrixAt(i, at.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, ry), new THREE.Vector3(s, s, s))));
    m.castShadow = cast; m.receiveShadow = true; this.scene.add(m); this.keep(m); return m;
  }
  woods() {
    const rnd = mulberry32(11), H = TitleScene.height, S = TitleScene.shore, sets = {}, put = (sp, x, z, s) => (sets[`${sp}|${Math.floor(rnd() * 3)}`] ??= []).push([x, H(x, z) - 0.04, z, s, rnd() * 6.3]);
    // The ones that frame the picture, by hand.
    for (const [sp, x, z, s] of [['birch', -2.75, -2.0, 1.0], ['birch', -3.25, -3.0, 1.15], ['spruce', 3.35, -3.4, 1.3], ['cherry', 2.95, -1.35, 0.7], ['oak', -4.7, -3.2, 1.15], ['pine', 4.6, -2.2, 1.25], ['spruce', 0.15, -5.9, 1.05], ['cedar', 1.5, -6.6, 1.25], ['pine', 2.45, -5.6, 1.1], ['willow', -5.5, -1.0, 1.1], ['spruce', 5.6, -2.9, 1.4], ['spruce', -2.95, -5.4, 0.8]]) put(sp, x, z, s);
    // Behind them the forest, thicker and taller further in, on both sides of the valley.
    const kinds = ['spruce', 'spruce', 'cedar', 'pine', 'oak', 'birch'], taken = [];
    for (let i = 0; i < 1200 && taken.length < 190; i++) {
      const z = -5.2 - rnd() * 16, x = (rnd() - 0.5) * (18 - z * 1.5);
      if ((Math.abs(x - 1.0) < 2.2 && z > -6.6) || S(x) - z < 1.6 || TitleScene.open(x, z) || taken.some(([a, b]) => Math.hypot(a - x, b - z) < 0.95)) continue;
      taken.push([x, z]); put(kinds[Math.floor(rnd() * kinds.length)], x, z, 0.72 + rnd() * 0.4 - z * 0.008);
    }
    // Saplings in the opening: somebody has planted here.
    for (const [x, z] of [[-1.7, -5.3], [-1.1, -5.8], [-2.1, -6.4], [-1.45, -6.9]]) put('spruce', x, z, 0.24 + rnd() * 0.12);
    for (const [k, list] of Object.entries(sets)) { const [sp, v] = k.split('|'); this.many(treeGeometry(sp, +v, 3), treeMaterialInstanced, list); }
    // Reeds at the water, stones and tufts of grass.
    const blade = this.keep(tag(new THREE.ConeGeometry(0.018, 0.62, 3).translate(0, 0.31, 0), '#8c9a52', LEAF.GRASS)), tuft = this.keep(tag(new THREE.ConeGeometry(0.026, 0.15, 3).translate(0, 0.075, 0), '#a5bf66', LEAF.GRASS)), stone = this.keep(tag(new THREE.IcosahedronGeometry(0.2, 0).scale(1.25, 0.7, 1), '#8f918c'));
    const reeds = [], tufts = [], stones = [];
    for (const [cx, n] of [[-3.7, 26], [-2.5, 10], [2.7, 18], [4.6, 30], [-6.2, 24]]) for (let i = 0; i < n; i++) { const x = cx + (rnd() - 0.5) * 0.95; reeds.push([x, -0.16, S(x) + 0.05 + rnd() * 0.42, 0.75 + rnd() * 0.75, rnd() * 6]); }
    for (let i = 0; i < 420; i++) { const x = (rnd() - 0.5) * 13, z = S(x) - 0.45 - rnd() * 4; tufts.push([x, H(x, z), z, 0.6 + rnd() * 0.9, rnd() * 6]); }
    for (let i = 0; i < 26; i++) { const x = (rnd() - 0.5) * 12, z = S(x) + 0.12 - rnd() * 0.4; if (Math.abs(x + 1.1) > 0.8) stones.push([x, H(x, z), z, 0.35 + rnd() * 0.8, rnd() * 6]); }
    this.many(blade, treeMaterialInstanced, reeds, false); this.many(tuft, treeMaterialInstanced, tufts, false); this.many(stone, staticMaterialInstanced, stones);
  }

  yard(look, cat, own) {
    const H = TitleScene.height, s = this.scene, L = this.L; this.kits = []; this.flues = []; this.far = [];
    const put = (type, x, z, ry = 0, y = null, sp = 'pine', opts = {}) => {
      let k; try { k = buildModel(type, sp, 0, opts); } catch { return null; } // a thing that has no model is left out
      k.group.position.set(x, y ?? H(x, z), z); k.group.rotation.y = ry; s.add(k.group); this.kits.push(k);
      if (k.chimney) this.flues.push(new THREE.Vector3(...k.chimney).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry).add(k.group.position));
      return k;
    };
    const lamp = (color, x, y, z, i, d) => { const l = new THREE.PointLight(color, i, d, 1.7); l.position.set(x, y, z); s.add(l); return l; };
    // The house one has built, or the old one that waits to be a house again.
    if (own.cabin) { put('cabin', 1.0, -3.35, -0.42, null, own.cabin); lamp('#ffb35e', 0.62, 0.85, -1.55, 1.1 * L.glow, 2.8); } else { const m = own.mend; put('ruinCabin', 1.0, -3.5, -0.42, null, 'pine', { mend: m }); if (m?.door !== undefined || m?.lamp !== undefined) lamp('#ffb35e', 0.62, 0.85, -1.7, 1.1 * L.glow, 2.8); }
    if (own.dock) put('dock', -1.1, 1.0, 0.1, 0.16);
    if (own.boat) put('rowboat', 2.05, -0.55, 0.9);
    if (own.lantern) { put('lantern', -1.95, -0.5, -0.3); lamp('#ffc06a', -1.65, 1.4, -0.3, 2.2 * L.glow, 3.6); }
    if (own.rack) put('log_rack', 2.75, -2.35, -0.5);
    if (own.bench) put('bench', -1.75, -1.75, 0.35);
    if (own.work) put(own.work, -2.35, -3.7, 0.5);
    if (own.tower) put('watchtower', 3.4, -6.2, 0.3);
    if (own.pavilion) put('pavilion', 4.0, -3.6, -0.6);
    if (own.notice) put('notice_board', 2.2, -0.95, -0.5);
    own.small.forEach((id, i) => put(id, [2.2, 2.75, -2.3][i], [-1.75, -1.25, -2.7][i], [-0.5, -0.4, 0.5][i]));
    // Others who live here: a window and a smoke further up the valley.
    ['home_isa', 'home_tobben', 'home_halvard'].slice(0, own.homes).forEach((id, i) => { const x = [-3.2, -1.7, -4.9][i], z = [-12.6, -16.5, -15][i]; const k = put(id, x, z, [0.35, 0.1, 0.5][i]); if (k) { this.far.push(k.group); k.group.traverse((o) => { o.castShadow = false; }); } });
    this.fire = put('campfire', -0.6, -1.7, 0.5);
    this.fireLight = lamp('#ffa866', -0.55, 0.7, -1.5, 3.4 * L.glow, 4.2);
    const c = this.person = new Character(look); c.outline.visible = false; c.setRest('fire');
    c.group.position.set(-1.1, H(-1.1, -1.25) + 0.02, -1.25); c.heading = c.targetHeading = 0.75; s.add(c.group);
    for (let i = 0; i < 40; i++) c.update(0.1, true);
    const coat = COATS.find((x) => x.id === cat);
    if (coat) { const k = sitting(coat); mergeRigid(k.g, []); k.g.position.set(0.1, H(0.1, -1.1), -1.1); k.g.rotation.y = -0.5; k.g.scale.setScalar(1.35); s.add(k.g); }
  }

  // The lake shows the bank upside down: the scene is drawn once from below
  // the surface, small, and the water looks it up with a ripple.
  lake() {
    this.mirror = this.keep(new THREE.WebGLRenderTarget(16, 16, { samples: 0, type: THREE.HalfFloatType }));
    const L = this.L, m = this.water = this.keep(new THREE.ShaderMaterial({ fog: false,
      uniforms: { pic: { value: this.mirror.texture }, t: { value: 0 }, wet: { value: this.rain ? 1 : 0 }, size: { value: new THREE.Vector2() }, deep: { value: new THREE.Color(L.near).lerp(new THREE.Color(L.top), 0.5) }, shine: { value: new THREE.Color(L.hor) } },
      vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: `varying vec3 w; uniform sampler2D pic; uniform float t, wet;
        float ring(vec2 p){ vec2 id = floor(p), f = fract(p) - 0.5; float k = fract(sin(dot(id, vec2(27.1, 91.7))) * 4358.5), a = fract(t * (0.55 + k * 0.5) + k * 7.0); return smoothstep(0.045, 0.0, abs(length(f * vec2(1.0, 1.25)) - a * 0.42)) * (1.0 - a); } uniform vec2 size; uniform vec3 deep, shine;
        void main(){ vec2 uv = gl_FragCoord.xy / size; float near = smoothstep(-1.0, 9.0, w.z);
          float a = sin(w.z * 7.0 + t * 0.9 + sin(w.x * 1.3 + t * 0.35) * 1.4), b = sin(w.z * 13.0 - t * 0.7 + w.x * 0.9);
          vec2 q = vec2(uv.x + (a * 0.0035 + b * 0.002) * (0.35 + near * 1.6), 1.0 - uv.y + (a + b) * 0.0016 * near);
          float drops = wet > 0.5 ? ring(w.xz * vec2(2.2, 3.0)) + ring(w.xz * vec2(1.7, 2.4) + 5.3) : 0.0; q.y += drops * 0.006;
          vec3 c = texture2D(pic, clamp(q, 0.002, 0.998)).rgb; c = mix(c, deep, 0.16 + near * 0.42);
          float glint = smoothstep(0.93, 1.0, sin(w.z * 19.0 + sin(w.x * 2.1 + t * 0.4) * 1.6 + t * 0.8)) * smoothstep(0.72, 1.0, sin(w.x * 4.3 + sin(w.z * 3.1) * 2.0 + t * 0.3)); c += shine * (glint * 0.16 * (1.0 - near * 0.7) + drops * 0.14);
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }));
    this.surface = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(90, 40)), m); this.surface.rotation.x = -Math.PI / 2; this.surface.position.set(0, 0, 13.4); this.scene.add(this.surface);
  }

  // Smoke from the chimney, and fireflies (or snow) in the air.
  air() {
    const dot = document.createElement('canvas'); dot.width = dot.height = 32; const c = dot.getContext('2d'), g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32);
    const map = this.keep(new THREE.CanvasTexture(dot));
    this.dot = map; const puffs = this.flues.slice(0, 3).flatMap((at, f) => Array.from({ length: f ? 6 : 11 }, (_, i) => ({ i: i / (f ? 6 : 11) + f * 0.13, chimney: at })));
    this.smoke = puffs.map((of) => { const p = new THREE.Sprite(this.keep(new THREE.SpriteMaterial({ map, color: new THREE.Color(this.L.mid).lerp(new THREE.Color('#ffffff'), 0.55), transparent: true, depthWrite: false, fog: false }))); p.userData = of; this.scene.add(p); return p; });
    // What hangs in the air: snow, fireflies, dew on the grass, or gold dust.
    const rnd = mulberry32(5), L = this.L, kind = this.kind = this.snow ? 'snow' : this.rain ? null : L.stars ? 'fly' : this.light === 'dawn' ? 'dew' : 'dust', n = { snow: 150, fly: 24, dew: 46, dust: 26 }[kind] ?? 0, pos = [], H = TitleScene.height;
    for (let i = 0; i < n; i++) { const x = (rnd() - 0.5) * 11, z = this.snow ? -4 + rnd() * 9 : -3.4 + rnd() * 3.2; pos.push(x, kind === 'dew' ? Math.max(0.05, H(x, z)) + 0.1 + rnd() * 0.08 : rnd() * 5, z); }
    const dots = (list, opt) => { const geo = this.keep(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); const m = new THREE.Points(geo, this.keep(new THREE.PointsMaterial({ map, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, ...opt }))); m.frustumCulled = false; this.scene.add(m); return m; };
    if (n) { this.motes = dots(pos, { color: { snow: '#ffffff', fly: '#ffe68a', dew: '#fff6df', dust: '#ffe9b0' }[kind], size: { snow: 0.085, fly: 0.13, dew: 0.06, dust: 0.05 }[kind], opacity: 0.85, blending: this.snow ? THREE.NormalBlending : THREE.AdditiveBlending }); this.home = Float32Array.from(pos); }
    if (!this.rain) this.embers = dots(new Array(30).fill(-9), { color: '#ffb057', size: 0.06, opacity: 0.55 + L.glow * 0.4 });
    if (this.rain) {
      const drops = 260, v = [], seed = []; for (let i = 0; i < drops; i++) { const x = (rnd() - 0.5) * 13, z = -5 + rnd() * 13, k = rnd(); v.push(x, 0, z, x, 1, z); seed.push(k, k); }
      const g = this.keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(seed, 1));
      const m = this.fall = new THREE.LineSegments(g, this.keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(L.hor) } },
        vertexShader: 'attribute float k; uniform float t; void main(){ float y = fract(k - t * (0.95 + k * 0.3)) * 7.0; vec3 p = vec3(position.x + y * 0.09, y + position.y * 0.32, position.z); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
        fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor = vec4(c, 0.34);\n#include <colorspace_fragment>\n}' }))); m.frustumCulled = false; this.scene.add(m);
    }
  }
  // Mist lies in the valley between one row of trees and the next.
  mist() {
    const L = this.L; this.veils = []; this.sheets = [];
    for (const [z, y, h, w, a, v] of [[-8.6, 0.9, 2.6, 26, 0.5, 0.05], [-13.5, 1.7, 4.2, 40, 0.75, 0.035], [-24, 3.0, 7.5, 74, 0.95, 0.02], [1.9, 0.28, 0.8, 16, 0.3, 0.06]]) {
      const m = this.keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(L.veil) }, a: { value: a * L.mist } },
        vertexShader: 'varying vec2 u; varying float x; void main(){ u = uv; x = position.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec2 u; varying float x; uniform vec3 c; uniform float t, a;
          void main(){ float n = 0.62 + 0.22 * sin(x * 0.55 + t * ${v.toFixed(3)} * 9.0) + 0.16 * sin(x * 1.37 - t * ${v.toFixed(3)} * 13.0 + 2.0), h = smoothstep(0.0, 0.3, u.y) * (1.0 - smoothstep(0.3 + n * 0.2, 0.55 + n * 0.45, u.y));
            gl_FragColor = vec4(c, a * h * n * smoothstep(0.0, 0.12, u.x) * smoothstep(1.0, 0.88, u.x)); \n#include <colorspace_fragment>\n}` }));
      const p = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(w, h, 1, 1)), m); p.position.set(0, y, z); this.scene.add(p); this.veils.push(m); this.sheets.push(p);
    }
  }
  // Who else is about: a deer in the opening, birds going over, leaves coming down.
  life() {
    const dark = this.light === 'night', H = TitleScene.height;
    if (!dark && !this.rain) { const d = this.deer = deerModel(); mergeRigid(d, [d.userData.neck]); d.position.set(-1.05, H(-1.05, -9), -9); d.rotation.y = -1.9; d.scale.setScalar(1.3); this.scene.add(d); }
    if (!dark && !this.rain) { this.birds = [...Array(5)].map((_, i) => { const b = birdModel('#4a4a52', '#5a5a62'); b.scale.setScalar(3.2); b.visible = false; b.userData.i = i; this.scene.add(b); return b; }); this.flight = 5; }
    const [color, n] = LEAVES[this.season] ?? []; if (!n || this.rain) return;
    const g = this.keep(new THREE.PlaneGeometry(0.075, 0.05)), m = this.leaves = new THREE.InstancedMesh(g, this.keep(new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })), n), rnd = mulberry32(13); m.frustumCulled = false; this.scene.add(m); this.keep(m);
    this.falling = Array.from({ length: n }, () => ({ x: (rnd() - 0.5) * 8, z: -2.6 + rnd() * 4, k: rnd(), v: 0.05 + rnd() * 0.035, w: 1 + rnd() * 2 }));
  }

  resize() {
    const w = this.holder.clientWidth || 1, h = this.holder.clientHeight || 1, k = w / h, c = this.camera;
    this.renderer.setSize(w, h);
    const px = this.renderer.getDrawingBufferSize(new THREE.Vector2()); this.water.uniforms.size.value.copy(px); this.mirror.setSize(Math.ceil(px.x / 2), Math.ceil(px.y / 2));
    // Upright: the cabin fills the width in the middle. Sideways: it stands to the right of the words.
    const tall = Math.max(0, Math.min(1, (1.35 - k) / 0.75));
    c.aspect = k; c.fov = 28 + tall * 16; const mid = -0.12 - (1 - tall) * 1.9; this.base = new THREE.Vector3(mid, 2.05, 10.4); this.aim = new THREE.Vector3(mid, 1.45 - tall * 0.05, -2);
    c.updateProjectionMatrix(); this.under.fov = c.fov; this.under.aspect = k; this.under.updateProjectionMatrix();
    this.shift = null;
  }
  // The yard stands clear of the words: what is at the forester's feet comes no
  // lower than `floor`, a height in the picture as a part of it, if there is one.
  clear(floor) { this.floor = floor; if (this.still) { this.shift = null; this.draw(); } }
  rise(dt) {
    const w = this.holder.clientWidth || 1, h = this.holder.clientHeight || 1, c = this.camera, u = this.under;
    c.clearViewOffset(); u.clearViewOffset(); c.updateMatrixWorld();
    const p = this.person.group.position, foot = (1 - new THREE.Vector3(p.x, p.y - 0.12, p.z + 0.3).project(c).y) / 2;
    const goal = this.floor == null || this.going ? 0 : Math.max(0, Math.min(0.16, foot - this.floor));
    this.shift = this.shift == null || !dt ? goal : this.shift + (goal - this.shift) * Math.min(1, dt * 3);
    if (this.shift < 0.001) return;
    c.setViewOffset(w, h, 0, this.shift * h, w, h); u.setViewOffset(w, h, 0, -this.shift * h, w, h);
  }

  step(dt) {
    this.time += dt; const t = this.time, L = this.L, sway = this.still ? 0 : 1;
    uniforms.uTime.value = t; for (const [k, v] of Object.entries(this.weather)) uniforms[k].value = v; this.skyMat.uniforms.t.value = t; this.water.uniforms.t.value = t;
    const c = this.camera, go = this.going, k = go ? ease((go.t += dt) / NEAR) : 0;
    c.position.copy(this.base); c.position.x += Math.sin(t * 0.09) * 0.5 * sway; c.position.y += Math.sin(t * 0.13) * 0.07 * sway;
    this.look = (this.look ?? new THREE.Vector3()).copy(this.aim);
    if (go) { // up to whoever sits by the fire, who gets up
      const p = this.person.group.position, tall = c.aspect < 1; c.position.lerp(go.to ??= new THREE.Vector3(p.x + 0.5, p.y + 1.75, p.z + (tall ? 4.6 : 5.4)), k); this.look.lerp(go.at ??= new THREE.Vector3(p.x + 0.05, p.y + 0.62, p.z), Math.min(1, k * 1.25));
      if (!go.up && go.t > 0.45) { go.up = true; this.person.setRest(null); this.person.targetHeading = 0.12; } if (!go.hi && go.t > 1.05) { go.hi = true; this.person.wave = 1.6; }
    }
    c.lookAt(this.look); this.rise(dt);
    for (const q of this.kits) { for (const g of q.glows) g.emissiveIntensity = q.fire ? 1.0 + Math.sin(t * 11) * 0.18 * sway : 0.22 + L.glow * 1.15 + Math.sin(t * 1.7 + g.id) * 0.05 * sway; for (const f of q.anim) f(t * sway, false); }
    this.fireLight.intensity = 3.4 * L.glow * (1 + (Math.sin(t * 9) * 0.08 + Math.sin(t * 5.3) * 0.07) * sway);
    this.person.update(dt, this.still);
    for (const p of this.smoke) { const a = (p.userData.i + t * 0.05) % 1, o = p.userData.chimney, f = 1 / (1 + Math.max(0, -o.z - 6) * 0.06); p.position.set(o.x + a * a * 1.5 + Math.sin(a * 9 + p.userData.i * 9) * 0.07, o.y + a * 2.3, o.z); p.scale.setScalar((0.16 + a * 0.85) * f); p.material.opacity = Math.min(1, a * 7) * (1 - a) * 0.5; }
    for (const m of this.veils) m.uniforms.t.value = t * sway;
    if (this.fall) this.fall.material.uniforms.t.value = t;
    if (this.cloud) { const at = this.mx ??= new THREE.Matrix4(); this.puffs.forEach((q, i) => { const x = ((q.x + t * q.v + 60) % 120 + 120) % 120 - 60; at.makeScale(q.s * 1.9, q.s * 0.62, q.s).setPosition(x, q.y, q.z); this.cloud.setMatrixAt(i, at); }); this.cloud.instanceMatrix.needsUpdate = true; }
    if (this.embers) { const p = this.embers.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const q = i * 0.618 % 1, a = (q + t * (0.16 + q * 0.12) * sway) % 1; p.setXYZ(i, -0.6 + Math.sin(i * 2.4) * 0.12 + Math.sin(t * 1.3 + i) * 0.12 * a, 0.42 + a * 1.7 + (a > 0.96 ? -9 : 0), -1.7 + Math.cos(i * 1.9) * 0.12); } p.needsUpdate = true; }
    this.stir(t, dt);
    if (this.motes) {
      const p = this.motes.geometry.attributes.position, h = this.home, kind = this.kind;
      if (kind !== 'dew') for (let i = 0; i < p.count; i++) { const j = i * 3; if (kind === 'snow') p.setXYZ(i, h[j] + Math.sin(t * 0.6 + i) * 0.25, (((h[j + 1] - t * 0.32) % 5) + 5) % 5, h[j + 2]); else if (kind === 'dust') p.setXYZ(i, h[j] + Math.sin(t * 0.15 + i * 1.7) * 0.9, 0.3 + h[j + 1] * 0.5 + Math.sin(t * 0.3 + i) * 0.15, h[j + 2]); else p.setXYZ(i, h[j] + Math.sin(t * 0.4 + i * 1.7) * 0.5, 0.35 + h[j + 1] * 0.24 + Math.sin(t * 0.7 + i) * 0.18, h[j + 2] + Math.cos(t * 0.33 + i) * 0.3); }
      p.needsUpdate = true; if (kind !== 'snow') this.motes.material.opacity = 0.65 + Math.sin(t * 1.7) * 0.25 * sway;
    }
  }
  // The deer eats and looks up; the birds come by when they like.
  stir(t, dt) {
    if (this.still) return;
    if (this.deer) { const d = this.deer.userData; d.wait = (d.wait ?? 3) - dt; if (d.wait <= 0) { d.down = !d.down; d.wait = d.down ? 3 + Math.random() * 6 : 2 + Math.random() * 4; } d.neck.rotation.x += ((d.down ? 1.75 : 0.05 + Math.sin(t * 0.7) * 0.05) - d.neck.rotation.x) * Math.min(1, dt * 1.8); }
    if (this.birds && (this.flight -= dt) < 0) {
      const a = -this.flight / 26, dir = this.way ??= Math.random() < 0.5 ? 1 : -1;
      for (const b of this.birds) { const i = b.userData.i, side = (i % 2 ? 1 : -1) * Math.ceil(i / 2); b.visible = a < 1; b.position.set(dir * (-17 + a * 34 - Math.ceil(i / 2) * 0.9), 6.6 + Math.sin(a * 4 + i * 0.2) * 0.5 + side * 0.22, -19 + side * 0.7); b.rotation.y = dir * Math.PI / 2; const f = Math.sin(t * 7 + i * 1.1) * (Math.sin(t * 0.9 + i) > -0.3 ? 0.7 : 0.12); b.userData.wings[0].rotation.y = -f; b.userData.wings[1].rotation.y = f; }
      if (a >= 1) { this.flight = 18 + Math.random() * 40; this.way = null; }
    }
    if (this.leaves) { const at = this.mx ??= new THREE.Matrix4(), q = this.qt ??= new THREE.Quaternion(), e = this.eu ??= new THREE.Euler(), one = this.v1 ??= new THREE.Vector3(1, 1, 1), v = this.v2 ??= new THREE.Vector3(); this.falling.forEach((f, i) => { const a = (f.k + t * f.v) % 1; v.set(f.x + a * 1.1 + Math.sin(t * f.w + i) * 0.22, 3.4 - a * 3.5, f.z); at.compose(v, q.setFromEuler(e.set(t * f.w, t * 0.7 + i, Math.sin(t * f.w))), one); this.leaves.setMatrixAt(i, at); }); this.leaves.instanceMatrix.needsUpdate = true; }
  }
  // The way in: closer, and closer. Resolves when it is over; a second call hurries it.
  enter() {
    if (this.still) return Promise.resolve();
    if (this.going) { this.going.t = Math.max(this.going.t, NEAR); this.going.done?.(); return Promise.resolve(); }
    this.going = { t: 0 }; return new Promise((ok) => { this.going.done = ok; setTimeout(ok, NEAR * 1000 + 100); });
  }
  draw(dt = 0) {
    this.step(dt); const { renderer: r, camera: c, under: u } = this;
    u.position.set(c.position.x, -c.position.y, c.position.z); u.lookAt(this.look.x, -this.look.y, this.look.z);
    this.surface.visible = false; r.setRenderTarget(this.mirror); r.render(this.scene, u); r.setRenderTarget(null); this.surface.visible = true;
    r.render(this.scene, c);
  }
  loop(now) {
    this.tick = requestAnimationFrame((t) => this.loop(t));
    // Thirty pictures a second are enough to sit by a fire; the way in has all of them.
    if (document.hidden || (!this.going && now - this.last < FRAME)) return;
    const dt = Math.min(0.1, (now - (this.last || now)) / 1000); this.last = now; this.draw(dt); this.tend(now); this.onTick?.(dt);
  }
  // Waits until what was drawn has really been drawn (reading one dot of it back).
  settled() { try { const g = this.renderer.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); } catch { /* then it is only a little earlier */ } }
  // Back where one was, if the way in was not to be. And the coat one has chosen.
  back() { this.going = null; this.person.setRest('fire'); }
  wear(look) { this.person.setLook(look); }
  // A slower device gets a softer picture rather than a jerky one.
  tend(now) {
    const m = this.pace ??= { n: 0, from: now }; if (now - m.from > 6000 && m.n < 10) { m.n = 0; m.from = now; } if (++m.n < 45) return;
    const each = (now - m.from) / m.n, r = this.renderer; m.n = 0; m.from = now;
    if (each > 46 && !this.going && r.getPixelRatio() > 0.8) { r.setPixelRatio(Math.max(0.8, r.getPixelRatio() * 0.75)); this.resize(); }
  }
  // The forester looks up and waves.
  hello() { this.person.wave = 2.2; if (this.still) this.draw(0.4); }
  stop() { this.over = true; cancelAnimationFrame(this.tick); this.tick = null; window.removeEventListener('resize', this.onResize); }
  dispose() {
    this.stop();
    for (const x of this.own) x.dispose?.();
    for (const k of this.kits) k.group.traverse((o) => o.geometry?.dispose());
    this.person.mesh.geometry.dispose(); this.person.tool.geometry.dispose();
    this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove();
  }
}
