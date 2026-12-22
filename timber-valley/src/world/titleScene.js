// The picture behind the title: a cabin by a lake, made of the game's own
// models and seen from the water. It has the season, the light and the
// forester of the world you would return to. A picture only: nothing here
// knows the rules of the game, and all of it is thrown away on the way in.
import * as THREE from 'three';
import { treeGeometry } from './treeModels.js';
import { buildModel } from './buildingModels.js';
import { treeMaterialInstanced, staticMaterialInstanced, uniforms, tag, LEAF } from './materials.js';
import { Character } from './character.js';
import { sitting } from './catView.js';
import { mergeRigid } from './merge.js';
import { COATS } from '../data/cat.js';
import { mulberry32 } from '../core/rng.js';

const LIGHT = {
  dawn: { top: '#5f7fae', mid: '#d9a9a0', hor: '#ffdcae', far: '#8d93ae', near: '#4c6470', sun: '#ffc48e', si: 2.0, hs: '#b9b6cc', hg: '#4d4a3c', hi: 1.15, glow: 0.75, stars: 0, disc: '#fff0cf', at: [-0.42, 0.13] },
  day: { top: '#5f9dcd', mid: '#a5cfe2', hor: '#eaf0dd', far: '#8fb0b6', near: '#5b8579', sun: '#fff3da', si: 2.8, hs: '#cfe2ee', hg: '#5f5a45', hi: 1.15, glow: 0.25, stars: 0, disc: '#fffdf0', at: [0.36, 0.5] },
  dusk: { top: '#35407c', mid: '#d2737c', hor: '#ffbd7a', far: '#75607f', near: '#39455f', sun: '#ffa268', si: 1.9, hs: '#a99cbe', hg: '#3c3540', hi: 1.0, glow: 1, stars: 0.35, disc: '#ffe3b0', at: [-0.36, 0.1] },
  night: { top: '#0c1630', mid: '#223459', hor: '#4d6189', far: '#2b3d5f', near: '#182840', sun: '#a9c0f0', si: 1.0, hs: '#5b6f9c', hg: '#232a38', hi: 0.95, glow: 1, stars: 1, disc: '#f4f1df', at: [0.15, 0.225] },
};
// The light to show for the hour a world was left at.
export const lightFor = (t) => (t === undefined || t === null ? 'dusk' : t < 0.2 || t >= 0.87 ? 'night' : t < 0.32 ? 'dawn' : t < 0.7 ? 'day' : 'dusk');
const SEASON = { spring: [0, 0, 1], summer: [0, 0, 0], autumn: [0.95, 0, 0], winter: [0.7, 0.85, 0] };
const FRAME = 1000 / 31;

export class TitleScene {
  constructor(holder, { season = 'summer', light = 'dusk', look = {}, cat = null, still = false, plain = false } = {}) {
    this.holder = holder; this.still = still; this.time = 3; this.own = [];
    const L = this.L = LIGHT[light], r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true;
    r.setPixelRatio(Math.min(plain ? 1 : 2, window.devicePixelRatio || 1));
    r.domElement.setAttribute('aria-hidden', 'true');
    holder.appendChild(r.domElement);
    const [autumn, snow, bloom] = SEASON[season] ?? SEASON.summer;
    uniforms.uAutumn.value = autumn; uniforms.uSnow.value = snow; uniforms.uBloom.value = bloom; uniforms.uGlow.value = L.glow; uniforms.uWet.value = 0; uniforms.uWind.value = still ? 0.3 : 0.9;
    this.snow = snow;

    const s = this.scene = new THREE.Scene();
    s.fog = new THREE.Fog(L.mid, 16, 62);
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
    this.under = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
    s.add(new THREE.HemisphereLight(L.hs, L.hg, L.hi));
    const sun = new THREE.DirectionalLight(L.sun, L.si);
    sun.position.set(light === 'night' ? 9 : -10, 9, 9); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 11, bottom: -9, near: 1, far: 45 });
    s.add(sun);
    // The low sun behind the hills, on the edges of things.
    const rim = new THREE.DirectionalLight(L.hor, light === 'day' ? 0.4 : 1.3); rim.position.set(L.at[0] * 20, 5, -16); s.add(rim);

    this.sky(); this.hills(); this.ground(); this.woods(); this.yard(look, cat); this.lake(); this.air();
    this.resize(); this.onResize = () => { this.resize(); this.draw(); };
    window.addEventListener('resize', this.onResize);
    this.last = 0;
    if (still) this.draw(); else this.tick = requestAnimationFrame((t) => this.loop(t));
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

  // Three ridges, each paler than the one before it, the last two wooded.
  hills() {
    const L = this.L, a = new THREE.Color(L.far), b = new THREE.Color(L.near), sky = new THREE.Color(L.hor);
    [[-74, 13, 7, 0.05, a.clone().lerp(new THREE.Color(L.mid), 0.5), 0], [-52, 7.5, 4, 0.09, a.clone().lerp(sky, 0.1), 0.9], [-36, 4.1, 1.8, 0.13, b.clone().lerp(a, 0.45), 1.25]].forEach(([z, base, amp, f, color, wood], i) => {
      const p = [], w = 90, step = wood ? 0.5 : 2.2, y = (x) => base + Math.sin(x * f + i * 2.1) * amp * 0.6 + Math.sin(x * f * 2.7 + i) * amp * 0.34;
      const tri = (...v) => p.push(...v);
      for (let x = -w; x < w; x += step) {
        const y0 = y(x), y1 = y(x + step); tri(x, -2, z, x + step, -2, z, x + step, y1, z, x, -2, z, x + step, y1, z, x, y0, z);
        if (wood) { const k = Math.abs(Math.sin(x * 12.9 + i) * 43.7) % 1, h = wood * (0.7 + k * 0.9), c = x + step / 2, yc = y(c) - 0.3; tri(c - 0.42 * wood, yc, z, c + 0.42 * wood, yc, z, c, yc + h, z); }
      }
      const g = this.keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      const m = new THREE.Mesh(g, this.keep(new THREE.MeshBasicMaterial({ color: this.snow ? color.lerp(new THREE.Color('#dfe6f2'), 0.25) : color, fog: false })));
      this.scene.add(m);
    });
  }

  static shore(x) { return 0.35 * Math.sin(x * 0.55) + 0.2 * Math.sin(x * 1.3 + 1) + (Math.abs(x) > 5 ? (Math.abs(x) - 5) * 0.55 : 0); }
  static height(x, z) {
    const d = TitleScene.shore(x) - z; // how far in from the water
    return d < 0 ? d * 0.5 : Math.min(0.32, d * 0.42) + Math.max(0, d - 4.5) * 0.09 + Math.sin(x * 0.8) * Math.sin(z * 0.7) * 0.06 * Math.min(1, d);
  }
  ground() {
    let g = new THREE.PlaneGeometry(64, 34, 120, 64); g.rotateX(-Math.PI / 2); g.translate(0, 0, -11);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, TitleScene.height(p.getX(i), p.getZ(i)));
    g = g.toNonIndexed(); g.computeVertexNormals();
    const q = g.attributes.position, col = [], a = new THREE.Color('#7d9a52'), b = new THREE.Color('#5f8246'), sand = new THREE.Color('#b99f73'), c = new THREE.Color(), rnd = mulberry32(4);
    for (let i = 0; i < q.count; i += 3) {
      const y = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3; c.copy(a).lerp(b, rnd());
      if (y < 0.13) c.lerp(sand, 0.85);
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
    for (const [sp, x, z, s] of [['birch', -2.65, -1.5, 1.05], ['birch', -3.1, -2.3, 1.2], ['spruce', 3.55, -2.3, 1.25], ['cherry', 3.0, -0.95, 0.72], ['oak', -4.4, -2.9, 1.15], ['pine', 4.5, -1.6, 1.25], ['spruce', -0.9, -5.0, 1.15], ['cedar', 0.5, -5.4, 1.2], ['willow', -5.5, -1.0, 1.1], ['spruce', 5.6, -2.9, 1.4]]) put(sp, x, z, s);
    // Behind them the forest, thicker and taller further in.
    const kinds = ['spruce', 'spruce', 'cedar', 'pine', 'oak', 'birch'], taken = [];
    for (let i = 0; i < 900 && taken.length < 170; i++) {
      const z = -4.6 - rnd() * 13, x = (rnd() - 0.5) * (18 - z * 1.5);
      if ((Math.abs(x - 1.2) < 2.4 && z > -5.6) || S(x) - z < 1.6 || taken.some(([a, b]) => Math.hypot(a - x, b - z) < 0.95)) continue;
      taken.push([x, z]); put(kinds[Math.floor(rnd() * kinds.length)], x, z, 0.8 + rnd() * 0.42 - z * 0.012);
    }
    for (const [k, list] of Object.entries(sets)) { const [sp, v] = k.split('|'); this.many(treeGeometry(sp, +v, 3), treeMaterialInstanced, list); }
    // Reeds at the water, stones and tufts of grass.
    const blade = this.keep(tag(new THREE.ConeGeometry(0.018, 0.62, 3).translate(0, 0.31, 0), '#8c9a52', LEAF.GRASS)), tuft = this.keep(tag(new THREE.ConeGeometry(0.026, 0.15, 3).translate(0, 0.075, 0), '#a5bf66', LEAF.GRASS)), stone = this.keep(tag(new THREE.IcosahedronGeometry(0.2, 0).scale(1.25, 0.7, 1), '#8f918c'));
    const reeds = [], tufts = [], stones = [];
    for (const [cx, n] of [[-3.7, 26], [-2.5, 10], [2.7, 18], [4.6, 30], [-6.2, 24]]) for (let i = 0; i < n; i++) { const x = cx + (rnd() - 0.5) * 0.95; reeds.push([x, -0.16, S(x) + 0.05 + rnd() * 0.42, 0.75 + rnd() * 0.75, rnd() * 6]); }
    for (let i = 0; i < 420; i++) { const x = (rnd() - 0.5) * 13, z = S(x) - 0.45 - rnd() * 4; tufts.push([x, H(x, z), z, 0.6 + rnd() * 0.9, rnd() * 6]); }
    for (let i = 0; i < 26; i++) { const x = (rnd() - 0.5) * 12, z = S(x) + 0.12 - rnd() * 0.4; if (Math.abs(x + 1.1) > 0.8) stones.push([x, H(x, z), z, 0.35 + rnd() * 0.8, rnd() * 6]); }
    this.many(blade, treeMaterialInstanced, reeds, false); this.many(tuft, treeMaterialInstanced, tufts, false); this.many(stone, staticMaterialInstanced, stones);
  }

  yard(look, cat) {
    const H = TitleScene.height, s = this.scene, L = this.L; this.kits = [];
    const put = (type, x, z, ry = 0, y = null, sp = 'pine') => { const k = buildModel(type, sp); k.group.position.set(x, y ?? H(x, z), z); k.group.rotation.y = ry; s.add(k.group); this.kits.push(k); return k; };
    put('cabin', 1.35, -2.7, -0.42); this.dock = put('dock', -1.1, 1.0, 0.1, 0.16);
    put('lantern', -2.0, -0.55, -0.3); put('log_rack', 3.05, -2.0, -0.5); put('bench', -1.75, -1.7, 0.35);
    this.fire = put('campfire', -0.55, -1.75, 0.5);
    const lamp = (color, x, y, z, i, d) => { const l = new THREE.PointLight(color, i, d, 1.7); l.position.set(x, y, z); s.add(l); return l; };
    this.fireLight = lamp('#ff9a4a', -0.5, 0.85, -1.55, 5 * L.glow, 5.5); lamp('#ffc06a', -1.7, 1.45, -0.35, 2.4 * L.glow, 4); lamp('#ffb766', 0.75, 0.95, -0.6, 2.1 * L.glow, 4.5);
    const c = this.person = new Character(look); c.outline.visible = false; c.setRest('fire');
    c.group.position.set(-1.05, H(-1.05, -1.3) + 0.02, -1.3); c.heading = c.targetHeading = 0.75; s.add(c.group);
    for (let i = 0; i < 40; i++) c.update(0.1, true);
    const coat = COATS.find((x) => x.id === cat);
    if (coat) { const k = sitting(coat); mergeRigid(k.g, []); k.g.position.set(0.15, H(0.15, -1.05), -1.05); k.g.rotation.y = -0.35; k.g.scale.setScalar(1.35); s.add(k.g); }
  }

  // The lake shows the bank upside down: the scene is drawn once from below
  // the surface, small, and the water looks it up with a ripple.
  lake() {
    this.mirror = this.keep(new THREE.WebGLRenderTarget(16, 16, { samples: 0, type: THREE.HalfFloatType }));
    const L = this.L, m = this.water = this.keep(new THREE.ShaderMaterial({ fog: false,
      uniforms: { pic: { value: this.mirror.texture }, t: { value: 0 }, size: { value: new THREE.Vector2() }, deep: { value: new THREE.Color(L.near).lerp(new THREE.Color(L.top), 0.5) }, shine: { value: new THREE.Color(L.hor) } },
      vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: `varying vec3 w; uniform sampler2D pic; uniform float t; uniform vec2 size; uniform vec3 deep, shine;
        void main(){ vec2 uv = gl_FragCoord.xy / size; float near = smoothstep(-1.0, 9.0, w.z);
          float a = sin(w.z * 7.0 + t * 0.9 + sin(w.x * 1.3 + t * 0.35) * 1.4), b = sin(w.z * 13.0 - t * 0.7 + w.x * 0.9);
          vec2 q = vec2(uv.x + (a * 0.0035 + b * 0.002) * (0.35 + near * 1.6), 1.0 - uv.y + (a + b) * 0.0016 * near);
          vec3 c = texture2D(pic, clamp(q, 0.002, 0.998)).rgb; c = mix(c, deep, 0.16 + near * 0.42);
          float glint = smoothstep(0.93, 1.0, sin(w.z * 19.0 + sin(w.x * 2.1 + t * 0.4) * 1.6 + t * 0.8)) * smoothstep(0.72, 1.0, sin(w.x * 4.3 + sin(w.z * 3.1) * 2.0 + t * 0.3)); c += shine * glint * 0.16 * (1.0 - near * 0.7);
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
    const map = this.keep(new THREE.CanvasTexture(dot)), chimney = new THREE.Vector3(0.45, 2.3, -0.9).applyEuler(new THREE.Euler(0, -0.42, 0)).add(new THREE.Vector3(1.35, 0.32, -2.7));
    this.smoke = [...Array(11)].map((_, i) => { const p = new THREE.Sprite(this.keep(new THREE.SpriteMaterial({ map, color: new THREE.Color(this.L.mid).lerp(new THREE.Color('#ffffff'), 0.55), transparent: true, depthWrite: false, fog: false }))); p.userData = { i: i / 11, chimney }; this.scene.add(p); return p; });
    const rnd = mulberry32(5), n = this.snow ? 150 : this.L.stars ? 26 : 0, pos = [];
    for (let i = 0; i < n; i++) pos.push((rnd() - 0.5) * 11, rnd() * 5, this.snow ? -4 + rnd() * 9 : -3 + rnd() * 3.4);
    if (!n) return;
    const geo = this.keep(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    this.motes = new THREE.Points(geo, this.keep(new THREE.PointsMaterial({ map, color: this.snow ? '#ffffff' : '#ffe68a', size: this.snow ? 0.085 : 0.13, transparent: true, depthWrite: false, opacity: this.snow ? 0.85 : 0.9, blending: this.snow ? THREE.NormalBlending : THREE.AdditiveBlending, fog: false })));
    this.home = Float32Array.from(pos); this.scene.add(this.motes);
  }

  resize() {
    const w = this.holder.clientWidth || 1, h = this.holder.clientHeight || 1, k = w / h, c = this.camera;
    this.renderer.setSize(w, h);
    const px = this.renderer.getDrawingBufferSize(new THREE.Vector2()); this.water.uniforms.size.value.copy(px); this.mirror.setSize(Math.ceil(px.x / 2), Math.ceil(px.y / 2));
    // Upright: the cabin fills the width in the middle. Sideways: it stands to the right of the words.
    const tall = Math.max(0, Math.min(1, (1.35 - k) / 0.75));
    c.aspect = k; c.fov = 27 + tall * 16.5; this.base = new THREE.Vector3(-0.08 - (1 - tall) * 1.82, 1.75, 10.4); this.aim = new THREE.Vector3(-0.08 - (1 - tall) * 1.82, 1.35 - tall * 0.05, -2);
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
    const goal = this.floor == null ? 0 : Math.max(0, Math.min(0.16, foot - this.floor));
    this.shift = this.shift == null || !dt ? goal : this.shift + (goal - this.shift) * Math.min(1, dt * 3);
    if (this.shift < 0.001) return;
    c.setViewOffset(w, h, 0, this.shift * h, w, h); u.setViewOffset(w, h, 0, -this.shift * h, w, h);
  }

  step(dt) {
    this.time += dt; const t = this.time, L = this.L, sway = this.still ? 0 : 1;
    uniforms.uTime.value = t; this.skyMat.uniforms.t.value = t; this.water.uniforms.t.value = t;
    this.camera.position.copy(this.base); this.camera.position.x += Math.sin(t * 0.09) * 0.55 * sway; this.camera.position.y += Math.sin(t * 0.13) * 0.07 * sway;
    this.camera.lookAt(this.aim); this.rise(dt);
    for (const k of this.kits) { for (const g of k.glows) g.emissiveIntensity = k.fire ? 1.15 + Math.sin(t * 11) * 0.2 * sway : 0.3 + L.glow * 2.3; for (const f of k.anim) f(t * sway, false); }
    this.fireLight.intensity = 5 * L.glow * (1 + (Math.sin(t * 9) * 0.07 + Math.sin(t * 5.3) * 0.06) * sway);
    this.person.update(dt, this.still);
    for (const p of this.smoke) { const a = (p.userData.i + t * 0.055) % 1, c = p.userData.chimney; p.position.set(c.x + a * a * 1.5 + Math.sin(a * 9 + p.userData.i * 9) * 0.07, c.y + a * 2.3, c.z); p.scale.setScalar(0.16 + a * 0.85); p.material.opacity = Math.min(1, a * 7) * (1 - a) * 0.55; }
    if (this.motes) {
      const p = this.motes.geometry.attributes.position, h = this.home;
      for (let i = 0; i < p.count; i++) { const j = i * 3; if (this.snow) { p.setXYZ(i, h[j] + Math.sin(t * 0.6 + i) * 0.25, (((h[j + 1] - t * 0.32) % 5) + 5) % 5, h[j + 2]); } else p.setXYZ(i, h[j] + Math.sin(t * 0.4 + i * 1.7) * 0.5, 0.35 + h[j + 1] * 0.24 + Math.sin(t * 0.7 + i) * 0.18, h[j + 2] + Math.cos(t * 0.33 + i) * 0.3); }
      p.needsUpdate = true; if (!this.snow) this.motes.material.opacity = 0.7 + Math.sin(t * 1.7) * 0.25;
    }
  }
  draw(dt = 0) {
    this.step(dt); const { renderer: r, camera: c, under: u } = this;
    u.position.set(c.position.x, -c.position.y, c.position.z); u.lookAt(this.aim.x, -this.aim.y, this.aim.z);
    this.surface.visible = false; r.setRenderTarget(this.mirror); r.render(this.scene, u); r.setRenderTarget(null); this.surface.visible = true;
    r.render(this.scene, c);
  }
  loop(now) {
    this.tick = requestAnimationFrame((t) => this.loop(t));
    if (document.hidden || now - this.last < FRAME) return;
    const dt = Math.min(0.1, (now - (this.last || now)) / 1000); this.last = now; this.draw(dt);
  }
  // The forester looks up and waves.
  hello() { this.person.wave = 2.2; if (this.still) this.draw(0.4); }
  stop() { cancelAnimationFrame(this.tick); this.tick = null; window.removeEventListener('resize', this.onResize); }
  dispose() {
    this.stop();
    for (const x of this.own) x.dispose?.();
    for (const k of this.kits) k.group.traverse((o) => o.geometry?.dispose());
    this.person.mesh.geometry.dispose(); this.person.tool.geometry.dispose();
    this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove();
  }
}
