// The brook as one sees it: a bed of dark earth with stones along it, water
// that runs, chimes that swing when something passes under them, and whatever
// is sailing. Two ribbons and a few instanced meshes, however long it gets.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/addons/BufferGeometryUtils.js';
import { tag, LEAF, uniforms, staticMaterial, staticMaterialInstanced, treeMaterialInstanced } from './materials.js';
import { waterSky } from './terrainView.js';
import { bedOf, Fleet } from '../systems/brook.js';
import { TILE } from '../core/worldgen.js';
import { MOST, CHIME_COLORS } from '../data/brook.js';
import { mailNow } from '../systems/downstream.js';

const BED = 0.41, WATER = 0.29, STEPS = 4, RUN = 0.075; // seconds for the water to run one tile further
const hash = (n, k = 0) => { const x = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };

// `paper`: one that has come back, with a larger sail that has writing on it.
const sailGeo = () => boatGeo(true);
const lit = (g) => { const c = g.attributes.color; for (let i = 0; i < c.array.length; i++) c.array[i] *= 1.9; return g; }; // light through paper
function boatGeo(paper = false) {
  const hull = new THREE.CylinderGeometry(0.15, 0.09, 0.09, 8); hull.scale(0.62, 1, 1.35);
  const p = hull.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0.1) p.setX(i, p.getX(i) * 0.45); // a bow
  hull.translate(0, 0.05, 0);
  const mast = new THREE.CylinderGeometry(0.009, 0.011, 0.34, 4).translate(0, 0.24, 0.02);
  const sail = new THREE.BufferGeometry(); sail.setAttribute('position', new THREE.Float32BufferAttribute([0.012, 0.4, 0.01, 0.012, 0.13, 0.01, 0.075, 0.15, -0.21, 0.012, 0.4, 0.01, 0.075, 0.15, -0.21, 0.012, 0.13, 0.01], 3)); sail.computeVertexNormals();
  sail.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2));
  if (!paper) return mergeGeometries([tag(hull, '#8a5a3a'), tag(mast, '#d8c49a'), tag(sail, '#f3e6c4')]);
  sail.dispose(); const line = (y, w) => tag(new THREE.PlaneGeometry(w, 0.012).translate(-0.005, y, 0.035), '#5d6f8c'), sheet = new THREE.PlaneGeometry(0.24, 0.24).translate(0, 0.27, 0.03), back = sheet.clone().rotateY(Math.PI).translate(0, 0, 0.056);
  return mergeGeometries([tag(hull, '#8a5a3a'), tag(mast, '#d8c49a'), lit(tag(sheet, '#fffaf0')), lit(tag(back, '#fffaf0')), line(0.33, 0.17), line(0.285, 0.15), line(0.24, 0.17), line(0.195, 0.08)]);
}
function coneGeo() { const g = new THREE.IcosahedronGeometry(0.1, 1); g.scale(0.85, 0.75, 1.35); g.translate(0, 0.07, 0); return mergeGeometries([tag(g, '#7a5236'), tag(new THREE.ConeGeometry(0.03, 0.06, 5).rotateX(-Math.PI / 2).translate(0, 0.07, -0.15), '#5b3b28')]); }
function leafGeo() { const g = new THREE.CircleGeometry(0.11, 6); g.rotateX(-Math.PI / 2); g.scale(0.6, 1, 1.3); g.translate(0, 0.02, 0); return tag(g, '#c9a24a'); }
function frameGeo() { // two forked sticks and one across
  const parts = []; for (const s of [-1, 1]) { parts.push(tag(new THREE.CylinderGeometry(0.018, 0.024, 0.78, 4, 1, true).rotateZ(s * 0.08).translate(s * 0.4, 0.36, 0), '#8b6a48')); parts.push(tag(new THREE.CylinderGeometry(0.012, 0.018, 0.14, 3, 1, true).rotateZ(-s * 0.7).translate(s * 0.42, 0.74, 0), '#8b6a48')); }
  parts.push(tag(new THREE.CylinderGeometry(0.015, 0.018, 0.96, 4, 1, true).rotateZ(Math.PI / 2 + 0.03).translate(0, 0.72, 0), '#a07b52')); return mergeGeometries(parts);
}
const tubeGeo = () => mergeGeometries([tag(new THREE.CylinderGeometry(0.062, 0.062, 1, 6).translate(0, -0.5, 0), '#ffffff'), tag(new THREE.CylinderGeometry(0.004, 0.004, 0.1, 3).translate(0, 0.04, 0), '#6b5a44')]);
function stoneGeo() { const g = new THREE.IcosahedronGeometry(0.105, 0); g.scale(1, 0.6, 0.85); return tag(g, '#a19d92'); }
function irisGeo() {
  const parts = []; for (let i = 0; i < 4; i++) { const g = new THREE.ConeGeometry(0.018, 0.34 + (i % 2) * 0.08, 3, 1, true).translate(0, 0.17, 0); g.rotateZ((i - 1.5) * 0.2); g.rotateY(i * 1.7); parts.push(tag(g, i % 2 ? '#6f9a4a' : '#5c8740', LEAF.DECIDUOUS, '#a8915a')); }
  for (let i = 0; i < 3; i++) { const g = new THREE.ConeGeometry(0.034, 0.09, 3, 1, true); g.rotateZ(1.15); g.translate(-0.035, 0.4, 0); g.rotateY(i * 2.1); parts.push(tag(g, i === 1 ? '#8f7bd0' : '#7461bd', LEAF.DECIDUOUS, '#a8915a')); }
  return mergeGeometries(parts);
}

// The ground has corners, and would cut through the water on a crest. So the
// brook is drawn straight after the ground and before all else, a little nearer
// than it is, and leaves no mark in the depth: what stands in it is over it.
const overGrass = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 nearer = projectionMatrix * (mvPosition + vec4(0.0, 0.0, 0.3, 0.0)); gl_Position.z = nearer.z / nearer.w * gl_Position.w;'); };
const flow = (() => {
  const run = { value: 1e6 }, m = new THREE.MeshStandardMaterial({ color: '#6fb0ab', roughness: 0.14, metalness: 0.05, depthWrite: false });
  m.onBeforeCompile = (sh) => {
    overGrass(sh); Object.assign(sh.uniforms, uniforms); sh.uniforms.uSky = waterSky; sh.uniforms.uRun = run;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aFlow; varying vec3 vFlow; varying vec2 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlow = aFlow; vAt = position.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uSnow; uniform float uRun; uniform vec3 uSky; varying vec3 vFlow; varying vec2 vAt;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (vFlow.z > uRun) discard;
        float side = abs(vFlow.y), ice = smoothstep(0.35, 0.8, uSnow), t = uTime * (1.0 - ice);
        diffuseColor.rgb = mix(vec3(0.115, 0.29, 0.30), vec3(0.30, 0.55, 0.52), smoothstep(0.15, 1.0, side));
        diffuseColor.rgb = mix(diffuseColor.rgb, uSky, 0.2);
        // Threads of light that go with the stream, quicker in the middle.
        float a = vFlow.x * 1.7 - t * 1.9, b = vFlow.y * 2.6 + 0.6 * sin(vFlow.x * 1.3 - t * 0.6);
        float thread = smoothstep(0.86, 1.0, sin(a * 2.1 + sin(b * 2.2) * 1.6)) * smoothstep(1.0, 0.45, abs(sin(b * 1.5 + a * 0.25)));
        float rim = smoothstep(0.74, 0.98, side + 0.1 * sin(vFlow.x * 7.0 - t * 2.4));
        diffuseColor.rgb += uSky * 0.42 * thread * (1.0 - ice);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.94, 0.92), rim * 0.42);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.68, 0.80) + 0.05 * sin(vAt.x * 9.0 + sin(vAt.y * 7.0) * 2.0), ice * 0.85);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95), smoothstep(0.0, 0.25, uRun - vFlow.z < 0.25 ? 0.25 - (uRun - vFlow.z) : 0.0) * 0.6);`);
  };
  return { m, run };
})();

export class BrookView {
  constructor(game, scene, particles, heightAt, decor, ground) {
    Object.assign(this, { game, scene, particles, heightAt, decor, ground, bank: null, water: null, laid: new Set(), rings: new Map(), run: 1e6, last: null, clock: 0 });
    this.obj = new THREE.Object3D();
    game.on('brook', (e) => this.show(e?.dug)); game.on('spring', () => this.show()); game.on('newDay', () => this.show());
    game.on('chime', ({ i }) => this.rings.set(i, 1));
    this.show();
  }
  inst(name, geo, mat, n, shadow = false) {
    if (this[name]) return this[name];
    const m = new THREE.InstancedMesh(geo(), mat, n); m.frustumCulled = false; m.count = 0; m.visible = false; m.castShadow = shadow; m.receiveShadow = true; this.scene.add(m); return this[name] = m;
  }
  put(mesh, i, x, y, z, ry = 0, s = 1, rx = 0, sy = s) { const o = this.obj; o.position.set(x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); o.scale.set(s, sy, s); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); }
  done(mesh, n) { mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }

  // The ground as it is drawn: two triangles to a tile. Between the corners
  // `heightAt` is rounder than that, and on a crest the grass would cover the water.
  drawn(x, z) {
    const g = this.ground?.geometry, p = g?.parameters; if (!p) return this.heightAt(x, z);
    const { W, H } = this.game.terrain, n = p.widthSegments + 1, ox = (p.widthSegments - W) / 2, oz = (p.heightSegments - H) / 2, X = Math.floor(x), Z = Math.floor(z), u = x - X, v = z - Z, pos = g.attributes.position, y = (a, b) => pos.getY((Z + oz + b) * n + X + ox + a);
    return u + v <= 1 ? y(0, 0) + u * (y(1, 0) - y(0, 0)) + v * (y(0, 1) - y(0, 0)) : y(1, 1) + (1 - u) * (y(0, 1) - y(1, 1)) + (1 - v) * (y(1, 0) - y(1, 1));
  }
  show(fresh = null) {
    const g = this.game, b = g.state.brook, W = g.terrain.W, now = new Set();
    for (const m of [this.bank, this.water, this.things]) if (m) { m.removeFromParent(); m.geometry.dispose(); } this.bank = this.water = this.things = null;
    if (!b) { for (const k of ['irises', 'tubes', 'boats', 'cones', 'leaves', 'sails']) if (this[k]) this.done(this[k], 0); this.clear(now); return; }
    const bed = bedOf(b), late = new Map((fresh ?? []).map((i, k) => [i, k + 1])), lake = (i) => g.terrain.tiles[i] === TILE.WATER, c = (i) => [i % W + 0.5, Math.floor(i / W) + 0.5];
    // How far from the spring, so that the ripples run on from tile to tile.
    const far = new Map([[b.spring, 0]]), q = [b.spring]; for (let k = 0; k < q.length; k++) for (const n of bed.get(q[k]).outs) if (!far.has(n)) { far.set(n, far.get(q[k]) + 1); q.push(n); }
    const P = [[], []], N = [[], []], F = [], C = []; const soil = new THREE.Color('#6f5f43'), wet = new THREE.Color('#4c4433');
    const strip = (pts, at, z) => {
      for (let w = 0; w < 2; w++) {
        const half = w ? WATER : BED, up = w ? 0.062 : 0.045, rows = []; let was = null;
        pts.forEach(([x, y, tx, ty], k) => {
          const [ax, ay] = pts[Math.max(0, k - 1)], [bx, by] = pts[Math.min(pts.length - 1, k + 1)], dx = tx ?? bx - ax, dy = ty ?? by - ay, n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n;
          const wob = half * (1 + (w ? 0.1 : 0.16) * Math.sin(x * 5.1 + y * 3.7 + w)), e = [];
          for (const s of [-1, 0, 1]) { const px = x + nx * wob * s, py = y + ny * wob * s, h = this.drawn(px, py); e.push([px, (lake(Math.floor(py) * W + Math.floor(px)) ? Math.max(h, -0.05) : h) + up, py, s]); }
          const cell = [e, at + k / (pts.length - 1), z === 0 ? -1 : (z - 1 + k / (pts.length - 1)) * RUN];
          rows.push([was, cell]); was = cell;
        });
        for (const [was, cell] of rows) {
          if (was) for (const s of [0, 1]) for (const [r, o] of [[was, s], [was, s + 1], [cell, s], [was, s + 1], [cell, s + 1], [cell, s]]) {
            const v = r[0][o]; P[w].push(v[0], v[1], v[2]); N[w].push(0, 1, 0); if (w) F.push(r[1], v[3], r[2]); else { const col = v[3] ? soil : wet; C.push(col.r, col.g, col.b); }
          }
        }
      }
    };
    const pool = ([x, y], r, at, z) => { for (let w = 0; w < 2; w++) for (let k = 0; k < 12; k++) for (const [a, s] of [[0, 0], [k + 1, 1], [k, 1]]) { const an = a / 12 * Math.PI * 2, rr = s * (w ? r : r + 0.13), px = x + Math.cos(an) * rr, py = y + Math.sin(an) * rr; P[w].push(px, this.drawn(px, py) + (w ? 0.066 : 0.047), py); N[w].push(0, 1, 0); if (w) F.push(at + rr, s, z === 0 ? -1 : z * RUN); else { const col = s ? soil : wet; C.push(col.r, col.g, col.b); } } };
    const curve = (a, m, e) => Array.from({ length: STEPS + 1 }, (_, k) => { const t = k / STEPS, u = 1 - t; return [u * u * a[0] + 2 * u * t * m[0] + t * t * e[0], u * u * a[1] + 2 * u * t * m[1] + t * t * e[1], u * (m[0] - a[0]) + t * (e[0] - m[0]), u * (m[1] - a[1]) + t * (e[1] - m[1])]; }), half = (a, e) => [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2];
    for (const [i, t] of bed) {
      const m = c(i), z = late.get(i) ?? 0, d = far.get(i) ?? 0; if (!lake(i)) now.add(i);
      if (lake(i)) { for (const a of t.ins) strip([half(c(a), m), m], d, z); continue; }
      const ins = t.ins.length ? t.ins.map((a) => half(c(a), m)) : [null], outs = t.outs.length ? t.outs.map((a) => half(m, c(a))) : [null];
      ins.forEach((a, k) => outs.forEach((e, n) => { if ((k && n) || (!a && !e)) return; strip(a && e ? curve(a, m, e) : a ? [a, half(a, m), m] : [m, half(m, e), e], d, z); }));
      if (i === b.spring) pool(m, 0.62, d, 0); else if (!t.outs.length) pool(m, 0.4, d, z);
    }
    const geoOf = (w) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P[w], 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N[w], 3)); return geo; };
    const add = (geo, mat, w) => { geo.computeBoundingSphere(); const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; mesh.name = 'brook'; mesh.renderOrder = w - 3; this.scene.add(mesh); return mesh; };
    // The bed; and the stones and the frames of the chimes, as one mesh.
    const bedGeo = geoOf(0), n = P[0].length / 3; bedGeo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); bedGeo.setAttribute('aLeaf', new THREE.BufferAttribute(new Float32Array(n), 1)); bedGeo.setAttribute('aAutumn', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.bank = add(bedGeo, BrookView.earth(), 1);
    const parts = this.dress(b, bed, lake, c); if (parts.length) { this.things = add(mergeGeometries(parts), staticMaterial, 3); for (const g2 of parts) g2.dispose(); }
    const wetGeo = geoOf(1); wetGeo.setAttribute('aFlow', new THREE.Float32BufferAttribute(F, 3)); this.water = add(wetGeo, flow.m, 2);
    if (fresh?.length) this.run = 0;
    this.hang(); this.clear(now);
  }
  static earth() { if (!this.soil) { this.soil = staticMaterial.clone(); this.soil.onBeforeCompile = (sh, r) => { staticMaterial.onBeforeCompile(sh, r); overGrass(sh); }; this.soil.customProgramCacheKey = () => `${staticMaterial.customProgramCacheKey()}|brook`; Object.assign(this.soil, { depthWrite: false, flatShading: false }); } return this.soil; }
  // Stones, flowers that come after a day or two, and what the chimes hang from.
  dress(b, bed, lake, c) {
    const day = this.game.state.time.day, I = this.inst('irises', irisGeo, treeMaterialInstanced, MOST), dug = new Map(b.links.map((l) => [l[1], l[2] ?? 0])), out = []; let f = 0;
    const o = this.obj, set = (geo, x, y, z, ry, s) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0, 'YXZ'); o.scale.set(s, s, s); o.updateMatrix(); const g = geo.clone().applyMatrix4(o.matrix); g.deleteAttribute('uv'); out.push(g); }, stone = stoneGeo(), frame = frameGeo();
    const [sx, sz] = c(b.spring); for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2 + hash(k) * 0.25, r = 0.76; if (bed.get(b.spring).outs.some((q) => { const [ox, oz] = c(q); return Math.cos(a) * (ox - sx) + Math.sin(a) * (oz - sz) > 0.78; })) continue; const x = sx + Math.cos(a) * r, z = sz + Math.sin(a) * r; set(stone, x, this.heightAt(x, z) + 0.05, z, k * 2, 1.4 + hash(k, 1) * 0.7); }
    for (const [i, t] of bed) {
      if (lake(i) || i === b.spring) continue;
      const [x, z] = c(i), near = [...t.ins, ...t.outs], open = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, d]) => !near.some((q) => { const [ox, oz] = c(q); return ox - x === a && oz - z === d; }));
      open.forEach(([a, d], k) => {
        const h = hash(i, k + 1), px = x + a * 0.41 + (a ? 0 : (h - 0.5) * 0.7), pz = z + d * 0.41 + (d ? 0 : (h - 0.5) * 0.7);
        if (h < 0.42) set(stone, px, this.heightAt(px, pz) + 0.03, pz, h * 20, 0.7 + hash(i, k + 5) * 0.8);
        else if (h > (day - (dug.get(i) ?? day) >= 3 ? 0.62 : 0.84) && day > (dug.get(i) ?? day) && f < MOST) this.put(I, f++, px, this.heightAt(px, pz), pz, h * 30, 0.8 + hash(i, k + 7) * 0.45);
      });
      if (b.bells[i] !== undefined) set(frame, x, this.heightAt(x, z), z, this.across(i, t), 1);
    }
    stone.dispose(); frame.dispose(); this.done(I, f); return out;
  }
  across(i, t) { const W = this.game.terrain.W, a = t.ins[0] ?? i, e = t.outs[0] ?? i; return Math.atan2((e % W) - (a % W), Math.floor(e / W) - Math.floor(a / W)); }
  // The chimes themselves: they swing.
  hang() {
    const b = this.game.state.brook, bells = Object.entries(b?.bells ?? {}); if (!bells.length && !this.tubes?.count) return;
    const T = this.inst('tubes', tubeGeo, staticMaterialInstanced, MOST), W = this.game.terrain.W, bed = bedOf(b), col = new THREE.Color(); let n = 0;
    for (const [k, note] of bells) {
      const i = +k, t = bed.get(i); if (!t || n >= MOST) continue;
      const x = i % W + 0.5, z = Math.floor(i / W) + 0.5, r = this.rings.get(i) ?? 0, swing = r > 0 ? Math.sin((1 - r) * 22) * r * 0.6 : 0;
      this.put(T, n, x, this.heightAt(x, z) + 0.68, z, this.across(i, t), 1, swing, 0.46 - note * 0.036); T.setColorAt(n, col.set(CHIME_COLORS[note])); n++;
    }
    this.done(T, n);
  }
  clear(now) { const W = this.game.terrain.W; for (const i of now) if (!this.laid.has(i)) this.decor.hideTile(i % W, Math.floor(i / W)); for (const i of this.laid) if (!now.has(i)) this.decor.showTile(i % W, Math.floor(i / W)); this.laid = now; }

  update(dt, clock, reduced) {
    const g = this.game, b = g.state.brook; if (!b) return;
    this.run += dt * (reduced ? 6 : 1); flow.run.value = this.run;
    if (this.rings.size) { for (const [k, r] of this.rings) { const n = r - dt * 0.7; if (n <= 0) this.rings.delete(k); else this.rings.set(k, reduced ? Math.min(n, 0.2) : n); } this.hang(); }
    const list = g.fleet?.list ?? [], kinds = { bark: this.inst('boats', boatGeo, staticMaterialInstanced, 12), cone: this.inst('cones', coneGeo, staticMaterialInstanced, 12), leaf: this.inst('leaves', leafGeo, staticMaterialInstanced, 4), sail: this.inst('sails', sailGeo, staticMaterialInstanced, 4) }, n = { bark: 0, cone: 0, leaf: 0, sail: 0 };
    const mail = mailNow(g.state); this.guest = mail ? this.guest?.at === b.spring ? this.guest : { id: 0, kind: 'sail', at: b.spring, from: null, to: null, k: 0.5, state: 'rest', t: 0 } : null;
    for (const o of this.guest ? [...list, this.guest] : list) {
      if (n[o.kind] >= kinds[o.kind].instanceMatrix.count) continue;
      const p = Fleet.placeOf(g, o), goal = Math.atan2(p.dx, p.dz), turn = Math.atan2(Math.sin(goal - (o.ry ?? goal)), Math.cos(goal - (o.ry ?? goal)));
      o.ry = (o.ry ?? goal) + turn * Math.min(1, dt * 9); o.x = p.x; o.z = p.z;
      const ground = this.heightAt(p.x, p.z), y = Math.max(ground + 0.05, -0.06) + (reduced ? 0 : Math.sin(clock * 3 + o.id) * 0.012), fade = o.state === 'out' ? Math.max(0.01, Math.min(1, (6 - o.t) / 1.5)) : 1;
      this.put(kinds[o.kind], n[o.kind]++, p.x, y, p.z, o.ry + (o.state === 'rest' ? Math.sin(clock * 0.7 + o.id) * 0.5 : 0), fade * 1.55, reduced ? 0 : Math.sin(clock * 2.3 + o.id) * 0.05);
    }
    for (const k of Object.keys(kinds)) this.done(kinds[k], n[k]);
    // A glint where the spring wells up, until somebody has led it somewhere.
    if ((!b.met || mail?.read === false) && (this.glim = (this.glim ?? 0) + dt) > 0.35) { this.glim = 0; const W = g.terrain.W, x = b.spring % W + 0.5, z = Math.floor(b.spring / W) + 0.5; this.particles.glint(new THREE.Vector3(x, this.heightAt(x, z) + 0.15, z), reduced); }
  }
}
