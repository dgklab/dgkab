// A market or a fair (data/artisan.js): your table with what you brought on it,
// you behind it, other stalls round about, and whoever has stopped to look. A
// picture with a renderer of its own, that goes away with the view.
import * as THREE from 'three';
import { Character } from './character.js';
import { buildModel } from './buildingModels.js';
import { treeGeometry } from './treeModels.js';
import { treeMaterial, mat, uniforms } from './materials.js';
import { pieceModel } from './pieceModels.js';
import { FAIRS } from '../data/artisan.js';
import { TRADE_LOOK } from '../data/tradeFolk.js';

const TREES = { home: ['birch', 'cedar'], farm: ['birch', 'oak'], spring: ['cherry', 'birch'], summer: ['birch', 'oak'], autumn: ['oak', 'birch'], winter: ['pine', 'spruce'] };
const FACE = 1.15; // how much larger than in the valley people are
export class FairScene {
  constructor(holder, id, look, { still = false, passing = [] } = {}) {
    const f = this.fair = FAIRS[id]; this.id = id; this.still = still; this.holder = holder; this.t = 0; this.own = [];
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true }); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = f.night ? 1.0 : 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.domElement.setAttribute('aria-hidden', 'true'); holder.prepend(r.domElement);
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color(f.sky); s.fog = new THREE.Fog(f.sky, 12, 34);
    const sun = this.sun = new THREE.DirectionalLight(f.night ? '#9fb4e6' : id === 'summer' ? '#ffd9a0' : '#fff1d8', f.night ? 1.1 : 2.5); sun.position.set(-4, 7, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -4, near: 0.5, far: 20 }); sun.shadow.bias = -0.0008;
    s.add(sun, new THREE.HemisphereLight(f.night ? '#7f90c0' : '#e8f0f6', f.night ? '#6a5a4c' : '#8a7a58', f.night ? 1.15 : 1.5));
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
    const ground = this.mesh(new THREE.CircleGeometry(24, 40).rotateX(-Math.PI / 2), f.ground); ground.receiveShadow = true;
    const path = this.mesh(new THREE.PlaneGeometry(30, 2.1).rotateX(-Math.PI / 2), id === 'winter' ? '#cfd6de' : '#c9b48c', 0, 0.006, 1.15); path.receiveShadow = true;
    // Your table, with a cloth.
    this.mesh(new THREE.BoxGeometry(2.7, 0.07, 0.74), '#a9845a', 0, 0.5, 0); this.mesh(new THREE.BoxGeometry(2.74, 0.02, 0.6), f.cloth, 0, 0.545, 0.04); this.mesh(new THREE.BoxGeometry(2.74, 0.34, 0.02), f.cloth, 0, 0.38, 0.375);
    for (let i = 0; i < 9; i++) this.mesh(new THREE.ConeGeometry(0.1, 0.13, 3).rotateX(Math.PI), f.trim[i % 3], -1.2 + i * 0.3, 0.24, 0.385);
    for (const x of [-1.2, 1.2]) for (const z of [-0.25, 0.25]) this.mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), '#6b5137', x, 0.25, z);
    // Poles and bunting overhead.
    for (const x of [-1.55, 1.55]) this.mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.5, 6), '#6b5137', x, 1.25, -0.4);
    for (const [ax, az, bx, bz, y] of [[-1.55, -0.4, 1.55, -0.4, 2.42], [-1.55, -0.4, -5, -3, 2.42], [1.55, -0.4, 5, -3, 2.42]]) for (let i = 1; i < 12; i++) { const k = i / 12, sag = Math.sin(k * Math.PI) * 0.26; if (f.night) this.lamp(ax + (bx - ax) * k, y - sag, az + (bz - az) * k, 0.055); else this.mesh(new THREE.ConeGeometry(0.075, 0.17, 3).rotateX(Math.PI), f.trim[i % 3], ax + (bx - ax) * k, y - sag, az + (bz - az) * k); }
    // Other stalls, and trees behind.
    for (const [x, z, ry, m] of [[-3.5, -2.4, 0.5, 'pine'], [3.6, -2.5, -0.5, 'birch'], [0.2, -4.4, 0, 'cherry']].slice(0, id === 'home' ? 0 : 3)) { const g = buildModel('market_stall', m).group; g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(0.95); this.shade(g); s.add(g); }
    TREES[id].forEach((sp, n) => { for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(treeGeometry(sp, i % 3, 3), treeMaterial), a = -2.75 + (i + n * 0.5) * 0.42; m.position.set(Math.sin(a + 1.6) * (8 + (i % 3)), 0, -7 - Math.cos(a + 1.6) * 2.5 - n); m.scale.setScalar(0.8); s.add(m); } });
    // The trees keep the season of the fair; the valley takes its own back.
    this.was = { uAutumn: uniforms.uAutumn.value, uSnow: uniforms.uSnow.value, uBloom: uniforms.uBloom.value }; Object.assign(uniforms.uAutumn, { value: id === 'autumn' ? 1 : 0 }); uniforms.uSnow.value = id === 'winter' ? 0.9 : 0; uniforms.uBloom.value = id === 'spring' ? 1 : 0;
    this.dress(id);
    // Close by, where one stands oneself: grass or snow, and a few things set down.
    for (let i = 0; i < 46; i++) { const x = Math.sin(i * 5.1) * 3.6, z = 2.55 + ((i * 0.37) % 2.6); this.mesh(new THREE.ConeGeometry(0.045, id === 'winter' ? 0.08 : 0.16 + (i % 3) * 0.05, 4), id === 'winter' ? '#ffffff' : i % 9 === 0 ? f.trim[i % 3] : new THREE.Color(f.ground).offsetHSL(0, 0.02, i % 2 ? -0.07 : -0.03).getStyle(), x, 0.07, z).castShadow = false; }
    this.mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.2, 9), '#b98a4e', -1.15, 0.1, 2.5); for (let i = 0; i < 4; i++) this.mesh(new THREE.IcosahedronGeometry(0.075, 0), f.trim[i % 3], -1.22 + (i % 2) * 0.13, 0.23, 2.45 + (i >> 1) * 0.11);
    // People: you, those who only pass, and room for one who stops.
    const you = this.you = new Character(look, true); you.group.position.set(0, 0.1, -0.7); this.mesh(new THREE.BoxGeometry(1.2, 0.1, 0.6), '#8a6a4a', 0, 0.05, -0.72); you.heading = you.targetHeading = 0; s.add(you.group);
    this.passing = passing.map((g, i) => { const c = new Character(TRADE_LOOK[g], true); c.group.position.set(-6 + i * 4.6, 0, i % 2 ? -1.7 : 2.5); c.dir = i % 2 ? 1 : -1; c.stride = 0.5 + i * 0.12; c.pace = 0.6; c.moving = !still; c.heading = c.targetHeading = c.dir * Math.PI / 2; s.add(c.group); return c; });
    this.goods = new THREE.Group(); s.add(this.goods);
    this.size = () => { this.resize(); this.draw(0); }; window.addEventListener('resize', this.size); this.resize(); if (still) this.draw(1); else this.tick = requestAnimationFrame((t) => this.loop(t));
  }
  mesh(geo, color, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat(color)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; this.scene.add(m); this.own.push(geo); return m; }
  shade(g) { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); }
  lamp(x, y, z, r = 0.09) { const g = new THREE.IcosahedronGeometry(r, 1), m = new THREE.Mesh(g, this.lampMat ??= new THREE.MeshBasicMaterial({ color: '#ffd58a' })); m.position.set(x, y, z); this.scene.add(m); this.own.push(g); return m; }
  dress(id) {
    if (id === 'home') { const g = buildModel('showroom', 'pine').group; g.position.set(0, 0, -3.9); this.shade(g); this.scene.add(g); }
    const ball = (r, c, x, y, z) => this.mesh(new THREE.IcosahedronGeometry(r, 1), c, x, y, z), crate = (x, z, c, n = 5) => { this.mesh(new THREE.BoxGeometry(0.62, 0.26, 0.44), '#a9845a', x, 0.13, z); for (let i = 0; i < n; i++) ball(0.1, c, x - 0.2 + (i % 3) * 0.2, 0.3, z - 0.1 + Math.floor(i / 3) * 0.19); };
    if (id === 'farm') { crate(-2.2, 0.15, '#c8642c'); crate(-2.25, -0.55, '#7fa05a'); crate(2.25, 0.1, '#e8d7e0'); crate(2.3, -0.6, '#8f4a5a'); }
    if (id === 'spring') { for (let i = 0; i < 26; i++) ball(0.045, i % 3 ? '#f6c9d4' : '#fff6f2', Math.sin(i * 7.3) * 5, 0.03, Math.cos(i * 4.1) * 2 - 0.3); for (const x of [-2.1, 2.1]) { this.mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.3, 9), '#b5694a', x, 0.15, 0.1); for (let i = 0; i < 6; i++) ball(0.1, i % 2 ? '#f1b7c4' : '#fff3c8', x + Math.sin(i) * 0.14, 0.42 + (i % 3) * 0.06, 0.1 + Math.cos(i) * 0.14); } }
    if (id === 'summer') { const x = -2.6, z = -3.6; this.mesh(new THREE.CylinderGeometry(0.05, 0.06, 4, 7), '#6f9455', x, 2, z); this.mesh(new THREE.BoxGeometry(1.8, 0.09, 0.09), '#6f9455', x, 3.2, z); for (const d of [-0.7, 0.7]) { const g = new THREE.TorusGeometry(0.3, 0.05, 6, 16), m = this.mesh(g, '#6f9455', x + d, 2.85, z); m.castShadow = false; for (let i = 0; i < 6; i++) ball(0.06, ['#f0c14b', '#5f9cc0', '#ffffff'][i % 3], x + d + Math.cos(i * 1.05) * 0.3, 2.85 + Math.sin(i * 1.05) * 0.3, z + 0.05); } crate(2.25, 0.1, '#d8434a'); }
    if (id === 'autumn') for (const [x, z, r] of [[-2.1, 0.2, 0.28], [-2.55, -0.25, 0.36], [-2.05, -0.5, 0.22], [2.15, 0.15, 0.32], [2.6, -0.4, 0.24]]) { ball(r, x > 0 ? '#d9822c' : '#c8642c', x, r * 0.75, z).scale.y = 0.78; this.mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.12, 5), '#6f7a45', x, r * 1.55, z); }
    if (id === 'winter') {
      this.lampLight = new THREE.PointLight('#ffb766', 9, 7, 1.6); this.lampLight.position.set(0, 1.9, 0.9); this.scene.add(this.lampLight); for (const x of [-1.55, 1.55]) this.lamp(x, 1.5, -0.3, 0.13); for (const [x, z] of [[-3.4, -1.9], [3.5, -2], [0.2, -3.8]]) { this.lamp(x, 1.2, z, 0.1); }
      for (let i = 0; i < 9; i++) ball(0.3 + (i % 3) * 0.12, '#f2f6fa', Math.sin(i * 2.3) * 5.5, 0.02, -2 + Math.cos(i * 3.1) * 1.6).scale.y = 0.35;
      const n = 150, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = Math.sin(i * 12.9) * 6; a[i * 3 + 1] = (i * 0.37) % 5; a[i * 3 + 2] = Math.cos(i * 7.7) * 4; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); this.own.push(g); this.snow = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 0.055 })); this.scene.add(this.snow);
    }
  }
  setTable(list, lit = null) {
    for (const o of [...this.goods.children]) { o.geometry.dispose(); this.goods.remove(o); }
    const n = list.length, wide = Math.min(2.4, n * 0.48);
    list.forEach((p, i) => { const m = pieceModel(p), box = new THREE.Box3().setFromObject(m), h = box.max.y, k = Math.min(1, 0.46 / Math.max(h, box.max.x * 1.25)) * (lit === p.id ? 1.18 : 1); m.scale.setScalar(k); m.position.set(((i + 0.5) / n - 0.5) * wide, 0.555, lit === p.id ? 0.16 : (i % 2 ? -0.06 : 0.08)); m.rotation.y = 0.25 - i * 0.1; this.goods.add(m); }); if (this.still) this.draw(0);
  }
  guest(look) {
    if (this.who) this.gone = this.who; this.who = null; if (look) { const c = this.who = new Character(look, true); c.group.position.set(5.2, 0, 1.5); c.heading = c.targetHeading = -Math.PI / 2; this.scene.add(c.group); if (this.still) c.group.position.set(0.55, 0, 1.12); }
    if (this.still) { this.drop('gone'); this.draw(1); }
  }
  glad() { if (this.who) this.who.wave = 1.6; this.you.wave = 1.2; if (this.still) this.draw(1); }
  drop(k) { const c = this[k]; if (!c) return; this.scene.remove(c.group); c.mesh.geometry.dispose(); c.tool.geometry.dispose(); this[k] = null; }
  resize() {
    const w = this.holder.clientWidth || 320, h = this.holder.clientHeight || 300; this.renderer.setSize(w, h, false); this.camera.aspect = w / h;
    // Far enough off that the whole table is in the picture, on any screen.
    const half = Math.tan(this.camera.fov * Math.PI / 360), d = Math.max(4.6, 1.6 / (half * this.camera.aspect)); this.camera.position.set(-0.5, 1.5 + d * 0.3, d + 0.4); this.camera.lookAt(0, 0.62, 0.1); this.camera.updateProjectionMatrix();
  }
  loop(now) { this.tick = requestAnimationFrame((t) => this.loop(t)); if (document.hidden) return; const dt = Math.min(0.05, (now - (this.last ?? now)) / 1000); this.last = now; this.draw(dt); }
  walk(c, dt, x, z, speed) { const g = c.group.position, dx = x - g.x, dz = z - g.z, d = Math.hypot(dx, dz); if (d < 0.03) return true; const k = Math.min(d, speed * dt); g.x += dx / d * k; g.z += dz / d * k; c.targetHeading = Math.atan2(dx, dz); c.moving = true; return false; }
  draw(dt) {
    this.t += dt; const still = this.still, people = [this.you, ...this.passing]; 
    if (this.who) { people.push(this.who); if (still || this.walk(this.who, dt, 0.55, 1.12, 1.7)) { this.who.moving = false; this.who.targetHeading = Math.PI + 0.25; if (still) this.who.heading = this.who.targetHeading; } }
    if (this.gone) { people.push(this.gone); if (this.walk(this.gone, dt, -5.6, 1.7, 1.5)) this.drop('gone'); }
    if (!still) for (const c of this.passing) { c.group.position.x += c.dir * c.stride * dt; if (Math.abs(c.group.position.x) > 6.5) { c.dir *= -1; c.targetHeading = c.dir * Math.PI / 2; } }
    for (const c of people) if (c.group.parent) { c.size(); c.group.scale.multiplyScalar(FACE); c.update(dt, still); }
    if (this.snow && !still) { const p = this.snow.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - dt * 0.5; if (y < 0) y += 5; p.setY(i, y); } p.needsUpdate = true; }
    this.renderer.render(this.scene, this.camera);
  }
  dispose() {
    for (const [k, v] of Object.entries(this.was)) uniforms[k].value = v; cancelAnimationFrame(this.tick); window.removeEventListener('resize', this.size); for (const g of this.own) g.dispose(); for (const o of this.goods.children) o.geometry.dispose();
    for (const c of [this.you, this.who, this.gone, ...this.passing]) if (c) { c.mesh.geometry.dispose(); c.tool.geometry.dispose(); c.mesh.material.dispose(); c.outline?.material.dispose(); } this.renderer.dispose(); this.renderer.domElement.remove();
  }
}
