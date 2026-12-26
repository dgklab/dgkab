// Procedural building and landmark models. Every model is built centred on
// its footprint (w × d tiles, unrotated) with y = 0 at ground level.
// The species chosen for a building's material slot colours its timber.
import * as THREE from 'three';
import { SPECIES_BY_ID } from '../data/species.js';
import { ITEM_BY_ID } from '../data/items.js';
import { mat, glowMat, glowMatShared } from './materials.js';
import { treeGeometry } from './treeModels.js';
import { treeMaterial } from './materials.js';
import { mergeGeometries } from '../../vendor/addons/BufferGeometryUtils.js';
import { vertexColorMaterial } from './merge.js';
import { HOME_MODELS, TOUCH_MODELS } from './folkModels.js';
import { LATHE_MODEL, LATHE_TOUCHES } from './latheModels.js';
import { TURNING_MODELS } from './turningModels.js';
import { TRADE_MODELS } from './tradeModels.js';
import { CAMP_MODELS } from './acrossModels.js';
import { STACK_MODELS } from './stackModels.js';
import { OLD_MODELS } from './oldyardModels.js';

const shade = (hex, l, s = 0) => '#' + new THREE.Color(hex).offsetHSL(0, s, l).getHexString();
const STONE = '#8d8a80', STONE_D = '#6e6b63', IRON = '#5d6266', MOSS = '#66804a', ROOF_DARK = '#5b4636';

class Kit {
  constructor() { this.group = new THREE.Group(); this.glows = []; this.anim = []; }
  add(geo, material, x = 0, y = 0, z = 0, r = {}) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    if (r.rx) m.rotation.x = r.rx; if (r.ry) m.rotation.y = r.ry; if (r.rz) m.rotation.z = r.rz;
    if (r.sx || r.sy || r.sz) m.scale.set(r.sx || 1, r.sy || 1, r.sz || 1);
    m.castShadow = r.shadow !== false; m.receiveShadow = true;
    (r.parent || this.group).add(m);
    return m;
  }
  box(w, h, d, color, x, y, z, r = {}) { return this.add(new THREE.BoxGeometry(w, h, d), typeof color === 'string' ? mat(color, r) : color, x, y + h / 2, z, r); }
  cyl(rt, rb, h, color, x, y, z, r = {}) { return this.add(new THREE.CylinderGeometry(rt, rb, h, r.seg || 7), typeof color === 'string' ? mat(color, r) : color, x, y + h / 2, z, r); }
  plainMat(color) { return mat(color); }
  cone(rad, h, color, x, y, z, r = {}) { return this.add(new THREE.ConeGeometry(rad, h, r.seg || 6), typeof color === 'string' ? mat(color, r) : color, x, y + h / 2, z, r); }
  rock(s, x, y, z, color = STONE) { return this.add(new THREE.DodecahedronGeometry(s, 0), mat(color, { rough: 1 }), x, y + s * 0.4, z, { rx: x * 3, ry: z * 5 }); }
  // Mark meshes that animations move, so flatten() leaves them separate.
  // Those that world/flameView.js draws.
  flames() { const out = []; this.group.traverse((o) => { if (o.userData.flame) out.push(o); }); return out; }
  live(...meshes) { for (const m of meshes) m.userData.live = true; }

  // Merge every static part sharing a material into one mesh: a cabin of
  // ~80 boxes becomes ~10 draw calls. Animated ("live") parts stay separate.
  flatten() {
    const groups = new Map();
    this.group.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(this.group.matrixWorld).invert();
    const victims = [];
    this.group.traverse((o) => {
      if (!o.isMesh || o.userData.live) return;
      for (let p = o.parent; p && p !== this.group; p = p.parent) if (p.userData.live) return;
      const g0 = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g0.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      // Plain matte colours are baked into vertex colours, so most of a model
      // becomes a single mesh whatever its palette.
      const plain = o.material.userData?.plain && !this.noBake;
      if (plain) {
        for (const k of Object.keys(g0.attributes)) if (k !== 'position' && k !== 'normal') g0.deleteAttribute(k);
        const c = o.material.color, n = g0.attributes.position.count, col = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
        g0.setAttribute('color', new THREE.BufferAttribute(col, 3));
      }
      const attrs = Object.keys(g0.attributes).sort().join(',');
      const key = plain ? `plain|${o.castShadow}` : `${o.material.uuid}|${o.castShadow}|${attrs}`;
      if (!groups.has(key)) groups.set(key, { material: plain ? vertexColorMaterial : o.material, cast: o.castShadow, geos: [] });
      groups.get(key).geos.push(g0);
      victims.push(o);
    });
    for (const o of victims) o.removeFromParent();
    for (const { material, cast, geos } of groups.values()) {
      const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
      if (!merged) continue;
      merged.userData.parts = geos.map((g) => g.attributes.position.count); // for world/raising.js
      const m = new THREE.Mesh(merged, material);
      m.castShadow = cast; m.receiveShadow = true;
      this.group.add(m);
    }
    return this;
  }
  // Glowing parts of one model share a material per colour (one draw call),
  // unless they animate on their own (flames, waterfall), which pass solo.
  glow(geo, color, x, y, z, r = {}) {
    this.glowCache ??= new Map();
    let m = r.solo ? null : this.glowCache.get(color);
    if (!m) { m = glowMat(color); this.glows.push(m); if (!r.solo) this.glowCache.set(color, m); }
    return this.add(geo, m, x, y, z, { ...r, shadow: false });
  }

  // A gable roof spanning `len` along z, `span` along x, ridge height `rise`.
  gable(span, len, rise, color, y, opts = {}) {
    const half = span / 2 + (opts.overhang ?? 0.15);
    const oz = opts.z ?? 0;
    const slope = Math.hypot(half, rise);
    const ang = Math.atan2(rise, half);
    const th = opts.thick ?? 0.08;
    for (const side of [-1, 1]) {
      const m = this.box(slope, th, len + (opts.overhangZ ?? 0.3), color, side * half / 2, y + rise / 2 - th / 2, oz, { rz: -side * ang });
      m.position.y = y + rise / 2;
      // Shingle courses for texture
      if (opts.courses) for (let i = 1; i < opts.courses; i++) {
        const t = i / opts.courses;
        const c = this.box(0.03, 0.025, len + (opts.overhangZ ?? 0.3), shade(color, -0.06), side * half * (1 - t), y + rise * t + th * 0.5, oz, { shadow: false });
        c.position.y = y + rise * t + th * 0.55;
      }
    }
    this.box(0.1, 0.1, len + (opts.overhangZ ?? 0.3) + 0.04, shade(color, -0.1), 0, y + rise - 0.02, oz);
    // Gable end triangles
    if (opts.endColor) {
      const shape = new THREE.Shape([new THREE.Vector2(-span / 2, 0), new THREE.Vector2(span / 2, 0), new THREE.Vector2(0, rise * 0.97)]);
      const g = new THREE.ShapeGeometry(shape);
      for (const sz of [-1, 1]) this.add(g, mat(opts.endColor, { side: 'double' }), 0, y, oz + sz * len / 2);
    }
  }
}

// Timber quality (systems/quality.js) deepens and warms the wood: Fine timber
// is a little richer, Exquisite noticeably so. Set while a model is built.
let GRADE = 0, GRADE_SP = null;
const graded = (hex, sp) => GRADE && sp === GRADE_SP ? shade(hex, GRADE === 2 ? -0.05 : -0.025, GRADE === 2 ? 0.16 : 0.08) : hex;
// Painted wood is asked for as “~#rrggbb” (systems/paint.js).
const inPaint = (sp) => (typeof sp === 'string' && sp[0] === '~' ? sp.slice(1) : null);
const woodOf = (sp) => inPaint(sp) ?? graded(SPECIES_BY_ID[sp]?.wood ?? '#d9b98a', sp);
// The light of the valley is deeper than that of a card: paint is laid on a little lighter, to look the same.
const plankOf = (sp) => (inPaint(sp) ? shade(inPaint(sp), 0.07) : shade(woodOf(sp), -0.06, -0.05));
export const TOWER_LEG = () => shade(woodOf('pine'), -0.1);
const barkOf = (sp) => (inPaint(sp) ? shade(inPaint(sp), -0.12) : null) ?? graded(SPECIES_BY_ID[sp]?.bark ?? '#6b5137', sp);

// One tile of free-build wall, optionally with a window or a door opening.
function modWall(k, m, opening) {
  const H = 1.25, W = 1.0, T = 0.12, courses = 8, ch = H / courses;
  const wall = plankOf(m), post = shade(woodOf(m), -0.14), frame = plankOf('pine');
  // Boards lie tight and flush: gaps and ledges catch the lamp inside at night.
  const course = (x0, x1, i) => { if (x1 - x0 > 0.01) k.box(x1 - x0, ch, T, shade(wall, i % 2 ? -0.05 : 0.02), (x0 + x1) / 2, i * ch, 0); };
  for (let i = 0; i < courses; i++) {
    const y = (i + 0.5) * ch;
    if (opening === 'window' && y > 0.42 && y < 0.95) { course(-W / 2, -0.2, i); course(0.2, W / 2, i); continue; }
    if (opening === 'door' && y < 0.98) { course(-W / 2, -0.22, i); course(0.22, W / 2, i); continue; }
    course(-W / 2, W / 2, i);
  }
  // Corner posts make neighbouring walls meet cleanly.
  for (const x of [-W / 2, W / 2]) k.box(0.14, H + 0.02, 0.14, post, x, 0, 0);
  if (opening === 'window') {
    k.add(new THREE.BoxGeometry(0.38, 0.5, 0.03), glowMatShared('#ffb766'), 0, 0.69, 0, { shadow: false });
    k.box(0.46, 0.05, T + 0.06, frame, 0, 0.4, 0);
    k.box(0.46, 0.05, T + 0.04, frame, 0, 0.94, 0);
    k.box(0.03, 0.5, T + 0.02, frame, 0, 0.44, 0, { shadow: false });
  }
  if (opening === 'door') {
    // Hung ajar on its hinge, swinging inwards: the way in is plain to see.
    const th = -1.1;
    k.box(0.4, 0.94, 0.05, plankOf('oak'), -0.2 + 0.2 * Math.cos(th), 0.02, -0.2 * Math.sin(th), { ry: th });
    k.box(0.04, 0.04, 0.04, IRON, -0.2 + 0.32 * Math.cos(th), 0.48, -0.32 * Math.sin(th) - 0.03, { shadow: false });
    k.box(0.52, 0.07, T + 0.04, frame, 0, 0.96, 0);
  }
}

// Log-course wall: alternating shades read as stacked logs from any angle.
function logWall(k, w, h, d, color, x, z, ry = 0) {
  const courses = Math.max(3, Math.round(h / 0.16));
  const ch = h / courses;
  for (let i = 0; i < courses; i++) k.box(w, ch, d - (i % 2) * 0.014, shade(color, i % 2 ? -0.035 : 0.02), x, i * ch, z, { ry });
}

// The walls stand again, with pale new planks between the old logs: one can see
// what is Ember's and what is yours.
// Where one has sat the first nights, until there is a hearth: a ring of stones
// beside the door, that glows when it is dark, and a blanket on a log.
function firePlace(k, x, z) {
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; k.rock(0.075 + (i % 2) * 0.015, x + Math.cos(a) * 0.21, 0.02, z + Math.sin(a) * 0.21, i % 2 ? STONE : STONE_D); }
  for (const r of [0.4, 2.2]) k.box(0.3, 0.05, 0.055, '#4a3a2d', x, 0.05, z, { ry: r });
  k.glow(new THREE.SphereGeometry(0.085, 7, 4), '#ff8a2e', x, 0.05, z);
  const f1 = k.glow(flame(0.12, 0.42), '#ff7a1e', x, 0.05, z, { solo: true }), f2 = k.glow(flame(0.07, 0.24), '#ffc646', x, 0.06, z, { solo: true }); k.live(f1, f2); k.night = [f1, f2]; // it burns when it is dark
  k.anim.push((t) => { f1.scale.set(1, 1 + Math.sin(t * 9) * 0.1, 1); f1.rotation.y = t; f2.scale.y = 1 + Math.sin(t * 13 + 1) * 0.14; });
  (k.lamps ??= []).push([x, 0.5, z]);
  k.cyl(0.085, 0.085, 0.62, barkOf('pine'), x + 0.42, 0.09, z + 0.18, { rx: Math.PI / 2, seg: 7 });
  k.box(0.2, 0.03, 0.3, '#a8503c', x + 0.42, 0.17, z + 0.2); k.box(0.2, 0.034, 0.05, '#e3d3b0', x + 0.42, 0.17, z + 0.27);
}
function emberCabin(k, mend, wall, dark) {
  const fresh = plankOf('pine'), H = 1.12, y0 = 0.15, hole = '#1f1a17', n = 7, ch = H / n;
  k.box(1.95, 0.25, 2.3, STONE_D, 0, -0.1, 0);
  const logs = (w, d, x, z, from = 0, to = n, seed = 0) => { for (let i = from; i < to; i++) k.box(w, ch * 0.98, d, (i * 3 + seed) % 5 === 1 ? fresh : shade(wall, i % 2 ? -0.035 : 0.03), x, y0 + i * ch, z); };
  logs(1.7, 0.12, 0, -1, 0, n, 2); logs(0.12, 2, -0.85, 0, 0, n, 1); logs(0.12, 2, 0.85, 0, 0, n, 4);
  // The front, with room for a door and a window.
  logs(0.3, 0.12, -0.72, 1, 0, 6, 3); logs(0.22, 0.12, 0, 1, 0, 6, 3); logs(0.26, 0.12, 0.74, 1, 0, 6, 3); logs(0.52, 0.12, 0.36, 1, 0, 2, 3); logs(1.7, 0.12, 0, 1, 6, n, 1); logs(0.52, 0.12, 0.36, 1, 5, 6, 2);
  k.box(1.5, H - 0.05, 0.05, hole, 0, y0, 0.9);
  for (const [x, z] of [[-0.85, -1], [0.85, -1], [-0.85, 1], [0.85, 1]]) k.box(0.18, H + 0.05, 0.18, dark, x, y0, z);
  // The roof: her beam, a little bent and mossy, or a straight new one.
  const old = mend.roof === 0, R = 0.78;
  k.gable(1.7, 2.1, R, old ? '#8d7557' : shade(woodOf('pine'), -0.1), y0 + H, { courses: 5, endColor: old ? wall : fresh, overhang: 0.24, overhangZ: 0.42 });
  k.box(0.13, 0.13, 2.7, old ? dark : shade(fresh, -0.06), 0, y0 + H + R - 0.07, 0, { rx: old ? 0.025 : 0 });
  if (old) for (const [x, y, z, r] of [[0.32, 0.56, 0.6, 0.17], [-0.5, 0.36, -0.5, 0.2], [0.68, 0.23, -0.85, 0.15], [-0.75, 0.16, 0.8, 0.13]]) k.add(new THREE.IcosahedronGeometry(r, 0), mat(MOSS), x, y0 + H + y, z, { sy: 0.4 });
  const at = 0.36, sill = y0 + ch * 2; // the window
  if (mend.door !== undefined || mend.lamp !== undefined) (k.lamps ??= []).push([at, sill + ch * 1.5, 1.35]);
  if (mend.door === undefined && mend.lamp !== undefined) { // resin on a branch, hung from the log above the opening
    k.box(0.5, 0.04, 0.04, barkOf('pine'), at, sill + ch * 3 - 0.06, 1.07, { rz: 0.07 }); k.glow(new THREE.SphereGeometry(0.075, 8, 6), '#ffd890', at, sill + ch * 3 - 0.17, 1.07);
    k.glow(new THREE.BoxGeometry(0.46, ch * 2.9, 0.02), '#d9853a', at, sill + ch * 1.45, 0.95); // and the wall behind it, lit
  }
  if (mend.door === undefined) { k.box(0.42, 0.05, 0.8, dark, -0.95, 0.02, 1.45, { ry: 0.5, rz: 0.04 }); } else {
    const oak = mend.door === 1, plank = oak ? plankOf('oak') : '#94866f';
    k.box(0.42, 0.93, 0.06, plank, -0.35, y0, 1.01); for (const y of [0.18, 0.7]) k.box(0.4, 0.06, 0.03, oak ? shade(plank, -0.08) : dark, -0.35, y0 + y, 1.05); k.box(0.04, 0.05, 0.04, IRON, -0.2, y0 + 0.44, 1.06);
    // Small notches down the doorpost, and one's own below them, paler.
    k.box(0.09, 0.9, 0.03, oak ? shade(dark, 0.05) : dark, -0.64, y0, 1.07); for (let i = 0; i < 9; i++) k.box(0.06, 0.012, 0.01, shade(dark, 0.16), -0.64, y0 + 0.44 + i * 0.045, 1.087);
    for (let i = 0; i < Math.min(6, mend.notch ?? 0); i++) k.box(0.07, 0.024, 0.012, '#f0d9ad', -0.64, y0 + 0.385 - i * 0.055, 1.088, { rz: 0.12 - i * 0.05 });
    if (!oak) k.box(0.1, 0.72, 0.02, fresh, -0.46, y0 + 0.1, 1.045); // one board had to be new
    k.glow(new THREE.BoxGeometry(0.5, ch * 3, 0.04), '#ffb766', at, sill + ch * 1.5, 1.0);
    k.glow(new THREE.BoxGeometry(0.04, ch * 3, 0.46), '#ffb766', 0.9, sill + ch * 1.5, 0.1); for (const [h, d, y, z] of [[0.05, 0.56, -0.04, 0.1], [0.05, 0.56, ch * 3 - 0.01, 0.1], [ch * 3, 0.035, 0, 0.1], [0.03, 0.46, ch * 1.45, 0.1]]) k.box(0.07, h, d, fresh, 0.92, sill + y, z);
    for (const [w, h, x, y] of [[0.58, 0.05, at, sill - 0.03], [0.58, 0.05, at, sill + ch * 3], [0.035, ch * 3, at, sill], [0.5, 0.03, at, sill + ch * 1.45]]) k.box(w, h, 0.09, fresh, x, y, 1.03);
  }
  const wide = mend.hearth === 1, cx = wide ? -0.28 : -0.45;
  if (mend.hearth === undefined) { k.box(0.36, 0.3, 0.36, STONE, 0.6, 0, -1.35, { ry: 0.6 }); firePlace(k, 0.75, 1.62); } else {
    const top = y0 + H + R + 0.12, w = wide ? 0.62 : 0.36;
    for (let i = 0; i < 5; i++) k.box(w + (i % 2) * 0.04, 0.16, 0.36 + ((i + 1) % 2) * 0.04, i % 2 ? STONE : STONE_D, cx + (wide ? 0 : i * 0.014), top - 0.5 + i * 0.155, -0.55, { ry: wide ? 0 : i * 0.05 });
    k.chimney = [cx + 0.05, top + 0.35, -0.55];
    // A bench by the door, and two cups on it.
    k.box(0.62, 0.05, 0.22, fresh, 0.4, 0.24, 1.32); for (const x of [0.16, 0.64]) k.box(0.05, 0.26, 0.18, dark, x, 0, 1.32);
    k.cyl(0.05, 0.04, 0.09, '#7a4a2c', 0.3, 0.29, 1.32); k.cyl(0.05, 0.04, 0.09, '#7a4a2c', 0.5, 0.29, 1.32); k.cyl(0.056, 0.05, 0.03, '#c8452f', 0.5, 0.315, 1.32);
  }
}

// Closed wooden shutters on a workshop wall; `side` 1 faces along x.
function shutters(k, wall, frame, spots, y) {
  for (const [x, z, side] of spots) {
    const r = { ry: side ? Math.PI / 2 : 0 };
    k.box(0.46, 0.42, 0.05, shade(wall, -0.12), x, y, z, r); k.box(0.02, 0.42, 0.07, frame, x, y, z, r);
    for (const dy of [-0.05, 0.42]) k.box(0.56, 0.05, 0.08, frame, x, y + dy, z, r);
  }
}

export // Half a rail: from the middle of the tile out to its edge, rising `up`.
const LEVEL = [[-1, 0, 0, true], [1, 0, 0, true]];
function slat(x, z, up, h, d, long = 0.5) {
  const g = new THREE.BoxGeometry(long, h, d); g.translate(long / 2, 0, 0);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + up * p.getX(i) / long);
  g.rotateY(-Math.atan2(z, x)); return g;
}
// A flame: round below, drawn out to a tip that leans a little.
function flame(r, h) {
  const g = new THREE.LatheGeometry([[0, 0], [0.75, 0.1], [1, 0.27], [0.72, 0.52], [0.34, 0.76], [0, 1]].map(([x, y]) => new THREE.Vector2(x * r, y * h)), 7), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const q = p.getY(i) / h; p.setX(i, p.getX(i) + Math.sin(q * 4.2) * r * 0.22 * q); }
  return g;
}

export const ROOF_RISE = 0.62; // how much a roof climbs over one tile

const MODELS = {
  workbench(k, m) {
    const top = plankOf('pine'), leg = shade(woodOf('pine'), -0.15);
    k.box(0.86, 0.09, 0.46, top, 0, 0.55, 0);
    for (const [x, z] of [[-0.36, -0.17], [0.36, -0.17], [-0.36, 0.17], [0.36, 0.17]]) k.box(0.08, 0.55, 0.08, leg, x, 0, z);
    k.box(0.75, 0.04, 0.38, leg, 0, 0.16, 0);
    k.box(0.6, 0.05, 0.12, plankOf('birch'), 0.02, 0.2, 0.06);
    k.box(0.6, 0.05, 0.12, plankOf('pine'), 0.02, 0.25, -0.06);
    k.box(0.14, 0.12, 0.16, IRON, 0.36, 0.64, -0.12, { metal: 0.5, rough: 0.5 });
    k.box(0.36, 0.015, 0.09, '#b9c0c4', -0.12, 0.645, 0.08, { metal: 0.6, rough: 0.35 });
    k.box(0.08, 0.06, 0.05, '#8a5a3a', -0.33, 0.645, 0.08);
    k.cyl(0.04, 0.04, 0.12, shade(woodOf('oak'), -0.1), 0.15, 0.645, -0.05, { rx: Math.PI / 2 });
    k.cyl(0.018, 0.018, 0.22, '#6b4a33', 0.15, 0.645, 0.09, { rz: Math.PI / 2 });
  },
  campfire(k) {
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; k.rock(0.09 + (i % 3) * 0.015, Math.cos(a) * 0.3, -0.04, Math.sin(a) * 0.3, i % 2 ? STONE : STONE_D); }
    for (let i = 0; i < 3; i++) k.cyl(0.04, 0.05, 0.46, barkOf('pine'), 0, 0.02, 0, { rz: 1.25, ry: i * 2.1 });
    k.cone(0.08, 0.05, '#2f2a27', 0, 0, 0, { seg: 8 });
    // An orange flame that one sees the yellow heart of the fire through.
    const f1 = k.glow(flame(0.17, 0.62), '#ff7a1e', 0, 0.06, 0), f2 = k.glow(flame(0.1, 0.36), '#ffc646', 0, 0.07, 0);
    f1.material.transparent = true; f1.material.opacity = 0.72; f1.material.depthWrite = false;
    k.live(f1, f2); f1.userData.flame = 'fire'; f2.userData.flame = 'heart';
    // A pot on its hook, while something is cooking.
    const pot = k.add(new THREE.SphereGeometry(0.17, 10, 6, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58), mat('#33302e', { side: 'double' }), 0, 0.62, 0), hook = k.cyl(0.02, 0.025, 1.15, barkOf('pine'), 0.36, 0, -0.12, { rz: 0.32 }), soup = k.add(new THREE.CircleGeometry(0.155, 10), mat('#c98a3a'), 0, 0.655, 0, { rx: -Math.PI / 2, shadow: false });
    k.live(pot, hook, soup);
    k.anim.push((t, active) => { pot.visible = hook.visible = soup.visible = !!active; const s = 1 + Math.sin(t * 13) * 0.1 + Math.sin(t * 7.3) * 0.08; f1.scale.set(1, s, 1); f2.scale.set(1, 2 - s, 1); f1.rotation.y = t; });
    k.fire = true;
    // Log seats
    k.cyl(0.08, 0.08, 0.5, barkOf('pine'), 0.0, 0.08, 0.42, { rz: Math.PI / 2 });
  },
  log_rack(k, m) {
    const bark = barkOf(m), end = woodOf(m);
    for (const x of [-0.32, 0.32]) { k.box(0.06, 0.6, 0.06, shade(woodOf('pine'), -0.2), x, 0, -0.2); k.box(0.06, 0.6, 0.06, shade(woodOf('pine'), -0.2), x, 0, 0.2); }
    let i = 0;
    for (let row = 0; row < 4; row++) for (let c = 0; c < 4 - row; c++) {
      const x = -0.14 * (3 - row) / 2 + c * 0.14, y = 0.06 + row * 0.12;
      k.cyl(0.065, 0.065, 0.56, bark, x * 1.55, y - 0.06, 0, { rx: Math.PI / 2 });
      k.cyl(0.055, 0.055, 0.565, end, x * 1.55, y - 0.06, 0, { rx: Math.PI / 2, shadow: false });
      i++;
    }
  },
  plank_path(k, m) {
    for (let i = 0; i < 5; i++) k.box(0.92, 0.05, 0.17, shade(plankOf(m), (i % 2 ? -0.03 : 0.02) + (i === 2 ? -0.02 : 0)), 0, 0.0, -0.4 + i * 0.2, { ry: (i - 2) * 0.015, shadow: false });
    k.box(0.06, 0.04, 0.96, shade(woodOf(m), -0.22), -0.38, -0.02, 0, { shadow: false });
    k.box(0.06, 0.04, 0.96, shade(woodOf(m), -0.22), 0.38, -0.02, 0, { shadow: false });
  },
  // A post in the middle and rails out to the sides, `arms`: [x, z, how much
  // higher the fence is where they meet it, whether it ends there]. See `armsOf` in buildingView.js.
  fence(k, m, { arms = LEVEL } = {}) {
    const c = plankOf(m), post = shade(woodOf(m), -0.15);
    k.box(0.09, 0.8, 0.09, post, 0, -0.2, 0); k.box(0.11, 0.03, 0.11, shade(post, 0.06), 0, 0.6, 0);
    for (const [x, z,, end] of arms) if (end) k.box(0.08, 0.76, 0.08, post, x * 0.46, -0.2, z * 0.46);
    for (const [x, z, up] of arms) for (const [y, color] of [[0.45, c], [0.25, shade(c, -0.03)]]) k.add(slat(x, z, up, 0.06, 0.05), mat(color), 0, y, 0);
  },
  bench(k, m) {
    const c = plankOf(m), dark = shade(woodOf(m), -0.15);
    for (const x of [-0.32, 0.32]) { k.box(0.07, 0.28, 0.32, dark, x, 0, 0); k.box(0.07, 0.42, 0.06, dark, x, 0.28, -0.14); }
    for (let i = 0; i < 3; i++) k.box(0.8, 0.04, 0.1, shade(c, i % 2 ? -0.03 : 0), 0, 0.28, -0.1 + i * 0.11);
    for (let i = 0; i < 2; i++) k.box(0.8, 0.08, 0.035, c, 0, 0.45 + i * 0.14, -0.16, { rx: -0.15 });
  },
  garden_bed(k, m, { crop = 'squash', stage = 3 } = {}) {
    const c = plankOf(m), leaf = '#6f9a4a', dark = '#557c3c';
    for (const s of [-1, 1]) { k.box(0.94, 0.2, 0.06, c, 0, 0, s * 0.44); k.box(0.06, 0.2, 0.86, shade(c, -0.06), s * 0.44, 0, 0); }
    k.box(0.84, 0.16, 0.84, '#4a3728', 0, 0, 0); for (const z of [-0.24, 0, 0.24]) k.box(0.76, 0.03, 0.12, '#5a4534', 0, 0.16, z, { shadow: false });
    if (stage < 0 || !crop) return;
    const y = 0.18, f = [0.12, 0.45, 0.85, 1][stage], blob = (r, col, x, h, z, o) => k.add(new THREE.IcosahedronGeometry(r, 0), mat(col), x, h, z, o);
    if (!stage) { for (let i = 0; i < 9; i++) k.cone(0.02, 0.06, leaf, (i % 3 - 1) * 0.26, y, (Math.floor(i / 3) - 1) * 0.24, { seg: 4 }); return; }
    if (crop === 'peas') for (const z of [-0.2, 0.2]) for (let i = 0; i < 4; i++) {
      const x = -0.3 + i * 0.2; k.cyl(0.012, 0.014, 0.62, '#a98a62', x, y, z, { rx: z > 0 ? -0.16 : 0.16, seg: 4 });
      for (let j = 0; j < Math.round(4 * f); j++) blob(0.065, j % 2 ? leaf : dark, x + (j % 2 ? 0.03 : -0.03), y + 0.08 + j * 0.13, z * (1 - j * 0.12));
      if (stage === 2) blob(0.028, '#f6eef4', x + 0.05, y + 0.4, z * 0.8 + 0.06);
      if (stage === 3) for (const h of [0.2, 0.36]) k.box(0.028, 0.1, 0.02, '#a8cf5e', x + 0.06, y + h, z * 0.9 + 0.07, { rz: 0.3 });
    } else if (crop === 'potatoes') for (let i = 0; i < 6; i++) {
      const x = (i % 3 - 1) * 0.27, z = i < 3 ? -0.2 : 0.2;
      blob(0.17 * f, i % 2 ? dark : '#5f8742', x, y + 0.08 * f, z, { sy: 0.8 }); blob(0.1 * f, leaf, x + 0.05, y + 0.19 * f, z + 0.03);
      if (stage > 1) for (const a of [0, 2]) blob(0.028, '#f4eefa', x + Math.cos(a + i) * 0.07, y + 0.27, z + Math.sin(a + i) * 0.07);
      if (stage === 3) blob(0.05, '#b98a55', x + 0.13, y + 0.02, z + 0.11, { sx: 1.3 });
    } else if (crop === 'rhubarb') for (const [px, pz] of [[-0.2, -0.17], [0.2, -0.13], [0, 0.2]]) for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + px * 5, h = (0.2 + (i % 2) * 0.07) * f, r = 0.12 * f;
      k.cyl(0.016, 0.02, h, '#c64a5a', px + Math.cos(a) * r * 0.5, y, pz + Math.sin(a) * r * 0.5, { rz: -Math.cos(a) * 0.35, rx: Math.sin(a) * 0.35, seg: 5 });
      blob(0.1 * f, i % 2 ? leaf : dark, px + Math.cos(a) * r, y + h, pz + Math.sin(a) * r, { sy: 0.35 });
    } else {
      for (let i = 0; i < 11; i++) { const a = i * 2.4, r = Math.sqrt(i / 11) * 0.34; blob(0.1 * f, i % 2 ? leaf : dark, Math.cos(a) * r, y + 0.1 * f + (i % 3) * 0.03, Math.sin(a) * r, { sy: 0.4 }); }
      if (stage === 2) for (const [x, z] of [[-0.18, 0.1], [0.2, -0.1], [0.05, 0.27]]) blob(0.05, '#f2c53d', x, y + 0.17, z, { sy: 0.6 });
      if (stage === 3) for (const [x, z, r] of [[-0.18, 0.16, 0.15], [0.22, -0.06, 0.12], [0.12, 0.29, 0.09]]) { k.add(new THREE.SphereGeometry(r, 8, 6), mat('#e08b34'), x, y + r * 0.75, z, { sy: 0.78 }); k.cyl(0.014, 0.022, 0.06, '#7a8a4a', x, y + r * 1.45, z, { seg: 5 }); }
    }
  },
  cat_basket(k) {
    const cane = '#b08a55', dark = '#8d6b3e', wool = '#c4574a';
    k.cyl(0.33, 0.29, 0.05, dark, 0, 0, 0, { seg: 14 });
    // A rim of bundles, lower in front.
    for (let r = 0; r < 3; r++) for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2, front = Math.cos(a) > 0.72;
      if (front && r) continue;
      k.add(new THREE.CylinderGeometry(0.032, 0.032, 0.165, 5), mat((i + r) % 2 ? cane : dark), Math.sin(a) * (0.335 + r * 0.012), 0.06 + r * 0.05, Math.cos(a) * (0.335 + r * 0.012), { ry: a, rz: Math.PI / 2 });
    }
    k.cyl(0.29, 0.29, 0.03, wool, 0, 0.045, 0, { seg: 12, shadow: false }); k.cyl(0.2, 0.2, 0.012, '#d9806f', 0, 0.072, 0, { seg: 10, shadow: false });
    k.box(0.16, 0.02, 0.2, wool, 0.1, 0.07, 0.3, { rx: 0.5 });
  },
  bench_two(k, m) {
    const c = plankOf(m), dark = shade(woodOf(m), -0.17), cut = shade(woodOf(m), -0.42);
    for (const x of [-0.82, 0, 0.82]) { k.box(0.09, 0.28, 0.36, dark, x, 0, 0); k.box(0.09, 0.5, 0.07, dark, x, 0.28, -0.15); }
    for (let i = 0; i < 3; i++) k.box(1.8, 0.045, 0.11, shade(c, i % 2 ? -0.03 : 0), 0, 0.28, -0.1 + i * 0.12);
    for (let i = 0; i < 2; i++) k.box(1.8, 0.11, 0.04, shade(c, i ? 0.02 : 0), 0, 0.45 + i * 0.16, -0.17, { rx: -0.12 });
    // An E in one end; the other is left plain.
    k.box(0.018, 0.1, 0.012, cut, -0.7, 0.615, -0.135, { shadow: false }); for (const y of [0, 0.041, 0.083]) k.box(0.055, 0.016, 0.012, cut, -0.675, 0.615 + y, -0.135, { shadow: false });
    for (const s of [-1, 1]) { k.box(0.06, 0.2, 0.06, dark, s * 0.86, 0.3, 0.13); k.box(0.07, 0.045, 0.36, dark, s * 0.86, 0.5, 0); }
    // A lantern at the foot, and two tufts of flowers.
    k.box(0.13, 0.03, 0.13, IRON, 0.98, 0, 0.3); k.glow(new THREE.BoxGeometry(0.1, 0.13, 0.1), '#ffc46b', 0.98, 0.1, 0.3); k.cone(0.1, 0.06, IRON, 0.98, 0.165, 0.3, { seg: 4, ry: Math.PI / 4 });
    k.lightAt = [0.98, 0.2, 0.3];
    for (const [x, z, col] of [[-0.95, 0.28, '#e9eef6'], [-0.88, -0.32, '#f3e3a0'], [0.8, -0.34, '#e9eef6']]) for (let i = 0; i < 4; i++) { const a = i * 1.7, h = 0.09 + (i % 3) * 0.04; k.box(0.012, h, 0.012, MOSS, x + Math.cos(a) * 0.06, 0, z + Math.sin(a) * 0.05, { shadow: false }); k.add(new THREE.IcosahedronGeometry(0.03, 0), mat(col), x + Math.cos(a) * 0.06, h + 0.01, z + Math.sin(a) * 0.05); }
  },
  planter(k, m) {
    const c = plankOf(m);
    k.box(0.8, 0.3, 0.8, c, 0, 0, 0);
    k.box(0.84, 0.05, 0.84, shade(c, -0.08), 0, 0.3, 0);
    k.box(0.7, 0.04, 0.7, '#4a3a2c', 0, 0.3, 0, { shadow: false });
    const cols = ['#f1d45a', '#e66f5c', '#f4f0f6', '#b38ad6', '#f2a35c'];
    for (let i = 0; i < 12; i++) {
      const x = ((i % 4) - 1.5) * 0.16, z = (Math.floor(i / 4) - 1) * 0.2;
      k.cyl(0.01, 0.01, 0.2, '#5f7d3e', x, 0.32, z, { shadow: false });
      k.add(new THREE.IcosahedronGeometry(0.05, 0), mat(cols[i % cols.length]), x, 0.54, z);
    }
  },
  birdhouse(k) {
    k.box(0.07, 1.15, 0.07, shade(woodOf('pine'), -0.2), 0, 0, 0);
    k.box(0.3, 0.28, 0.26, plankOf('birch'), 0, 1.1, 0);
    k.gable(0.3, 0.3, 0.16, shade(woodOf('pine'), -0.12), 1.38, { overhang: 0.05, overhangZ: 0.06, thick: 0.035 });
    k.add(new THREE.CircleGeometry(0.045, 10), mat('#2a2420'), 0, 1.26, 0.132);
    k.box(0.12, 0.015, 0.04, shade(woodOf('pine'), -0.2), 0, 1.17, 0.15);
  },
  lantern(k) {
    const post = shade(woodOf('oak'), -0.12);
    k.box(0.1, 1.45, 0.1, post, 0, 0, 0);
    k.box(0.42, 0.06, 0.06, post, 0.16, 1.38, 0);
    k.box(0.02, 0.14, 0.02, IRON, 0.32, 1.24, 0);
    k.box(0.17, 0.03, 0.17, IRON, 0.32, 1.04, 0, { metal: 0.5 });
    k.glow(new THREE.BoxGeometry(0.13, 0.17, 0.13), '#ffc46b', 0.32, 1.155, 0);
    k.cone(0.13, 0.08, IRON, 0.32, 1.235, 0, { seg: 4, ry: Math.PI / 4 });
    k.lightAt = [0.32, 1.15, 0];
  },
  torch(k) {
    const stick = barkOf('pine');
    // Three branches lashed into a stake, a bark-wrapped head and a flame.
    for (let i = 0; i < 3; i++) k.cyl(0.025, 0.03, 1.05, stick, Math.cos(i * 2.1) * 0.03, 0, Math.sin(i * 2.1) * 0.03, { rz: Math.cos(i * 2.1) * 0.04, rx: Math.sin(i * 2.1) * 0.04 });
    k.cyl(0.07, 0.055, 0.16, shade(barkOf('birch'), -0.1), 0, 0.92, 0);
    k.box(0.15, 0.02, 0.02, '#c9b48a', 0, 0.97, 0);
    // One flame (not two, as on the campfire): torches come in numbers, and
    // each animated part is a draw call of its own.
    const f1 = k.glow(flame(0.085, 0.34), '#ff8f26', 0, 1.06, 0);
    k.live(f1); f1.userData.flame = 'torch';
    k.anim.push((t) => { const s = 1 + Math.sin(t * 11 + 1) * 0.12 + Math.sin(t * 6.1) * 0.07; f1.scale.set(1, s, 1); f1.rotation.y = -t; });
    k.fire = true;
    k.lightAt = [0, 1.15, 0];
    for (let i = 0; i < 4; i++) k.add(new THREE.IcosahedronGeometry(0.055, 0), mat(i % 2 ? STONE : STONE_D, { rough: 1 }), Math.cos(i * 1.6) * 0.12, 0, Math.sin(i * 1.6) * 0.12, { rx: i, ry: i * 2, shadow: false });
  },
  woodpile(k) {
    const ends = shade(woodOf('birch'), -0.04), bark = barkOf('pine'), bark2 = barkOf('birch');
    // Rows of cut branches, ends out, each row a little shorter.
    const rows = [[5, 0.0], [4, 0.1], [4, 0.2], [3, 0.3]];
    rows.forEach(([n, y], r) => {
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 0.15 + (r % 2 ? 0.035 : 0);
        k.cyl(0.055, 0.055, 0.7, i % 2 ? bark : bark2, x, y + 0.06 - 0.35, 0, { rx: Math.PI / 2, seg: 6 });
        k.add(new THREE.CircleGeometry(0.048, 6), mat(ends), x, y + 0.06, 0.351);
      }
    });
    for (const x of [-0.43, 0.43]) for (const z of [-0.33, 0.33]) k.box(0.05, 0.5, 0.05, shade(woodOf('pine'), -0.2), x, 0, z);
    for (let i = 0; i < 5; i++) k.box(0.98, 0.035, 0.18, shade(woodOf('cedar'), i % 2 ? -0.12 : -0.08), 0, 0.5, -0.36 + i * 0.18, { rz: 0.06 });
  },
  // ---- Keepsakes from the patrons
  kiln(k) {
    k.add(new THREE.SphereGeometry(0.4, 9, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat('#5f6b45'), 0, 0.02, 0, { sy: 1.25 });
    for (let i = 0; i < 9; i++) k.rock(0.085, Math.cos(i * 0.7) * 0.41, -0.02, Math.sin(i * 0.7) * 0.41, i % 2 ? STONE : STONE_D);
    // The fire mouth, and the cap of the flue.
    k.box(0.2, 0.2, 0.1, STONE_D, 0, 0, 0.36);
    k.glow(new THREE.BoxGeometry(0.11, 0.1, 0.02), '#ff8a3a', 0, 0.08, 0.415);
    k.cyl(0.08, 0.1, 0.12, STONE_D, 0, 0.47, 0);
    for (let i = 0; i < 5; i++) k.cyl(0.028, 0.03, 0.5, barkOf(i % 2 ? 'pine' : 'birch'), 0.36 + (i % 2) * 0.05, 0.02 + (i >> 1) * 0.05 - 0.25, 0.06 * (i % 2) - 0.02, { rx: Math.PI / 2, seg: 5 });
    k.smoking = [0, 0.62, 0];
  },
  beehive(k, m) {
    const wood = plankOf(m), leg = shade(woodOf(m), -0.16), straw = '#d9b25f';
    k.box(0.92, 0.05, 0.42, wood, 0, 0.3, 0);
    for (const x of [-0.38, 0.38]) for (const z of [-0.14, 0.14]) k.box(0.06, 0.3, 0.06, leg, x, 0, z);
    for (const [x, s] of [[-0.23, 1], [0.23, 0.88]]) {
      // Coils of straw, each a little narrower.
      for (let i = 0; i < 6; i++) { const r = 0.19 * s * Math.sqrt(1 - (i / 6.2) ** 2); k.cyl(r * 0.96, r, 0.065 * s, shade(straw, i % 2 ? -0.07 : 0), x, 0.35 + i * 0.062 * s, 0, { seg: 10 }); }
      k.box(0.07, 0.05, 0.03, '#4a3826', x, 0.36, 0.185 * s, { shadow: false });
    }
    // The bees: one mesh of small dots that circles the skeps.
    const dots = [];
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.3 + (i % 4) * 0.08, g = new THREE.BoxGeometry(0.028, 0.02, 0.02); g.translate(Math.cos(a) * r, 0.52 + (i % 5) * 0.09, Math.sin(a) * r); dots.push(g); }
    const bees = k.add(mergeGeometries(dots), mat('#f0b830'), 0, 0, 0, { shadow: false });
    k.live(bees);
    k.anim.push((t) => { bees.rotation.y = t * 0.8; bees.position.y = Math.sin(t * 2.3) * 0.04; });
  },
  cairn(k) {
    for (const [s, x, y, z] of [[0.27, -0.16, 0, 0.06], [0.24, 0.2, 0, 0.1], [0.23, 0.04, 0, -0.2], [0.2, 0.03, 0.2, 0.02], [0.14, -0.08, 0.38, 0.02]]) k.rock(s, x, y, z, y > 0.3 ? '#a8a294' : '#7a746a');
    k.rock(0.09, 0.32, 0, 0.3, STONE); k.rock(0.07, -0.36, 0, 0.26, '#7a746a');
    k.add(new THREE.DodecahedronGeometry(0.1, 0), mat(MOSS), -0.26, 0.26, 0.12, { sy: 0.35 });
    // The sapling.
    k.cyl(0.014, 0.024, 0.52, barkOf('oak'), 0.12, 0.3, 0.04, { rz: -0.1, seg: 5 });
    for (const [x, y, z, s] of [[0.15, 0.86, 0.04, 0.15], [0.05, 0.74, 0.08, 0.1], [0.26, 0.74, 0, 0.1]]) k.add(new THREE.IcosahedronGeometry(s, 0), mat('#8fb04e'), x, y, z);
  },
  rowboat(k, m) {
    const wood = plankOf(m), dark = shade(woodOf(m), -0.2), trim = '#5d8fb8';
    // Strakes: each side in three straight runs that close at bow and stern.
    const runs = [[-0.86, 0.04, -0.5, 0.3], [-0.5, 0.3, 0.42, 0.33], [0.42, 0.33, 0.84, 0.2]];
    for (const side of [-1, 1]) for (const [z0, x0, z1, x1] of runs) for (let i = 0; i < 3; i++) {
      const f = 0.7 + i * 0.15, len = Math.hypot(z1 - z0, (x1 - x0) * f);
      k.box(0.045, 0.13, len + 0.03, i === 2 ? trim : shade(wood, i ? 0 : -0.05), side * (x0 + x1) / 2 * f, 0.06 + i * 0.115, (z0 + z1) / 2, { ry: side * Math.atan2((x1 - x0) * f, z1 - z0) });
    }
    k.box(0.36, 0.34, 0.05, dark, 0, 0.06, 0.84);
    k.box(0.44, 0.04, 1.2, dark, 0, 0.06, 0.02);
    for (const z of [-0.34, 0.36]) k.box(0.58, 0.04, 0.15, wood, 0, 0.3, z);
    // Earth and flowers between the seats.
    k.box(0.5, 0.18, 0.5, '#5a4432', 0, 0.09, 0.01);
    const petals = ['#e98a8a', '#f3e3a0', '#e9eef6', '#c79ad6'];
    for (let i = 0; i < 12; i++) { const x = Math.sin(i * 2.1) * 0.2, z = Math.cos(i * 3.7) * 0.2, h = 0.12 + (i % 3) * 0.05; k.box(0.015, h, 0.015, MOSS, x, 0.26, z, { shadow: false }); k.add(new THREE.IcosahedronGeometry(0.05, 0), mat(petals[i % 4]), x, 0.28 + h, z, { shadow: false }); }
    // One oar, and the lantern in the bow.
    k.cyl(0.018, 0.018, 1.3, shade(woodOf('pine'), -0.06), 0.36, -0.2, 0.12, { rx: Math.PI / 2 - 0.12, seg: 5 });
    k.box(0.03, 0.62, 0.03, IRON, 0, 0.2, -0.76);
    k.glow(new THREE.BoxGeometry(0.11, 0.15, 0.11), '#ffc46b', 0, 0.86, -0.76);
    k.cone(0.11, 0.07, IRON, 0, 0.94, -0.76, { seg: 4, ry: Math.PI / 4 });
    k.lightAt = [0, 0.86, -0.76];
  },
  snow_lantern(k) {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) { const a = j / 7 * Math.PI * 2 + i * 0.45, r = 0.3 - i * 0.055; if (i < 1 || j % 2 === i % 2 || i === 3) k.rock(0.115 - i * 0.012, Math.cos(a) * r, i * 0.17, Math.sin(a) * r, (i + j) % 2 ? STONE : STONE_D); }
    k.rock(0.13, 0, 0.7, 0, STONE); k.rock(0.07, 0.02, 0.86, 0, '#e8eef2');
    k.glow(new THREE.IcosahedronGeometry(0.13, 0), '#ffc46b', 0, 0.36, 0);
  },
  ship_vane(k, m) {
    const pole = shade(woodOf(m), -0.14), hull = woodOf(m);
    k.cyl(0.035, 0.055, 1.75, pole, 0, 0, 0);
    for (let i = 0; i < 5; i++) k.rock(0.08, Math.cos(i * 1.26) * 0.12, -0.02, Math.sin(i * 1.26) * 0.12, i % 2 ? STONE : STONE_D);
    for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) k.box(x ? 0.3 : 0.02, 0.02, z ? 0.3 : 0.02, IRON, x * 0.15, 1.42, z * 0.15, { shadow: false });
    // The ship is one mesh, so the whole vane turns for a single draw call.
    const parts = [], part = (g, c, x, y, z) => { g = g.index ? g.toNonIndexed() : g; g.translate(x, y, z); g.deleteAttribute('uv'); const col = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g); };
    const sail = (w, h) => new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(w, 0.02), new THREE.Vector2(0, h)]), { depth: 0.015, bevelEnabled: false });
    part(new THREE.BoxGeometry(0.44, 0.1, 0.12), hull, 0, 1.83, 0);
    part(new THREE.BoxGeometry(0.16, 0.07, 0.08), hull, 0.27, 1.86, 0); part(new THREE.BoxGeometry(0.1, 0.09, 0.1), shade(hull, -0.1), -0.25, 1.88, 0);
    part(new THREE.BoxGeometry(0.02, 0.48, 0.02), pole, 0.02, 2.1, 0);
    part(sail(0.24, 0.36), '#f1e9d6', 0.04, 1.92, -0.008); part(sail(-0.2, 0.38), '#d8694a', 0, 1.92, -0.008);
    const ship = k.add(mergeGeometries(parts), vertexColorMaterial);
    k.live(ship);
    k.anim.push((t) => { ship.rotation.y = 0.6 + Math.sin(t * 0.23) * 0.7 + Math.sin(t * 1.1) * 0.08; });
  },
  year_pole(k, m) {
    const wood = woodOf(m), leaf = shade(wood, -0.1);
    k.cyl(0.04, 0.06, 2.3, wood, 0, 0, 0);
    for (let i = 0; i < 9; i++) k.rock(0.055, Math.cos(i * 1.9) * 0.05, 0.35 + i * 0.2, Math.sin(i * 1.9) * 0.05, i % 2 ? '#6f9a52' : '#5c8446');
    k.box(1.05, 0.05, 0.05, leaf, 0, 1.78, 0);
    for (let i = 0; i < 5; i++) k.rock(0.08, Math.cos(i * 1.26) * 0.14, -0.02, Math.sin(i * 1.26) * 0.14, i % 2 ? STONE : STONE_D);
    // Rings hanging from the arms, and two more round the pole.
    const ring = (x, y, z, r, green, dot, flat) => { for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, u = Math.cos(a) * r, v = Math.sin(a) * r; k.rock(i % 3 ? 0.05 : 0.043, x + u, y + (flat ? 0 : v), z + (flat ? v : 0), i % 3 ? green : dot); } };
    for (const s of [-1, 1]) k.box(0.012, 0.14, 0.012, '#b08a5a', s * 0.42, 1.64, 0, { shadow: false });
    ring(-0.42, 1.45, 0, 0.19, '#7d9f55', '#fdfaf5'); ring(0.42, 1.45, 0, 0.19, '#5c8a4a', '#4a66ae');
    ring(0, 1.05, 0, 0.2, '#c2482c', '#f4ae2c', true); ring(0, 2.1, 0, 0.16, '#3f6b57', '#a9c0dd', true);
  },
  owl_shelf(k, m) {
    const wood = plankOf(m), post = shade(woodOf(m), -0.16);
    for (const x of [-0.42, 0.42]) k.box(0.06, 1.12, 0.26, post, x, 0, 0);
    for (const y of [0.1, 0.44, 0.78]) k.box(0.8, 0.04, 0.24, wood, 0, y, 0);
    for (const s of [-1, 1]) k.box(1.0, 0.035, 0.24, shade(woodOf('cedar'), s * 0.02 - 0.08), 0, 1.14, s * 0.1, { rx: s * 0.45 });
    const tones = ['pine', 'birch', 'oak', 'cedar'].map(woodOf);
    let n = 0;
    for (const [y, count] of [[0.14, 4], [0.48, 4], [0.82, 3]]) for (let i = 0; i < count; i++, n++) {
      const x = (i - (count - 1) / 2) * 0.19, c = tones[n % 4], good = n >= 9, lump = 0.8 + ((n * 37) % 10) / 22;
      k.add(new THREE.DodecahedronGeometry(0.075, 0), mat(c), x, y + 0.085, 0.02, { sx: good ? 0.9 : lump, sy: good ? 1.35 : 1.5 - lump * 0.4, ry: n, rz: good ? 0 : (n % 3 - 1) * 0.16 });
      for (const s of [-1, 1]) {
        k.box(good ? 0.03 : 0.022, good ? 0.03 : 0.022, 0.02, '#2e2620', x + s * 0.027, y + 0.105 + (good ? 0 : (n * s % 3) * 0.007), 0.085, { shadow: false });
        if (good) k.cone(0.02, 0.05, shade(c, -0.1), x + s * 0.045, y + 0.155, 0.02, { seg: 4 });
      }
      k.box(0.016, 0.02, 0.02, '#d99a3a', x, y + 0.075, 0.09, { shadow: false });
    }
  },
  notice_board(k) {
    const post = shade(woodOf('pine'), -0.18), board = plankOf('pine');
    for (const x of [-0.32, 0.32]) k.box(0.08, 1.55, 0.08, post, x, 0, 0);
    k.box(0.72, 0.5, 0.05, board, 0, 0.72, 0);
    k.box(0.8, 0.05, 0.08, post, 0, 1.22, 0.01);
    k.box(0.8, 0.05, 0.08, post, 0, 0.68, 0.01);
    k.gable(0.72, 0.22, 0.16, shade(woodOf('cedar'), -0.1), 1.5, { overhang: 0.06, overhangZ: 0.06, thick: 0.03 });
    // Pinned notes
    for (const [x, y, w, h, rz, c] of [[-0.18, 0.98, 0.18, 0.22, 0.08, '#efe6cf'], [0.06, 0.95, 0.16, 0.18, -0.06, '#f3ecd8'], [0.22, 0.84, 0.15, 0.2, 0.1, '#e7dcc0'], [-0.04, 0.76, 0.2, 0.12, -0.03, '#efe6cf']]) {
      k.box(w, h, 0.01, c, x, y - h / 2, 0.033, { rz, shadow: false });
      k.box(0.025, 0.025, 0.012, '#b5523b', x, y - 0.03, 0.042, { shadow: false });
    }
  },
  sawmill(k) {
    const pine = plankOf('pine'), dark = shade(woodOf('pine'), -0.18);
    k.box(1.9, 0.12, 1.9, shade(woodOf('oak'), -0.1), 0, 0, 0);
    for (const [x, z] of [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]]) k.box(0.12, 1.4, 0.12, dark, x, 0.12, z);
    k.gable(1.8, 2.1, 0.6, shade(woodOf('pine'), -0.05), 1.52, { courses: 4, endColor: pine });
    // Carriage rails and a log being sawn
    k.box(0.08, 0.1, 1.8, IRON, -0.2, 0.12, 0, { metal: 0.4 });
    k.box(0.08, 0.1, 1.8, IRON, 0.2, 0.12, 0, { metal: 0.4 });
    k.cyl(0.17, 0.17, 1.2, barkOf('oak'), 0, 0.22, -0.25, { rx: Math.PI / 2 });
    k.box(0.36, 0.06, 0.6, pine, 0, 0.38, 0.55);
    const blade = k.add(new THREE.CylinderGeometry(0.34, 0.34, 0.02, 20), mat('#c3cacf', { metal: 0.7, rough: 0.3 }), 0, 0.55, 0.32, { rz: Math.PI / 2 });
    k.live(blade);
    k.anim.push((t, active) => { blade.rotation.x += active ? 0.4 : 0.004; });
    k.cyl(0.05, 0.05, 0.4, IRON, 0.12, 0.55, 0.32, { rz: Math.PI / 2 });
    // Plank stack & sawdust
    for (let i = 0; i < 5; i++) k.box(0.9, 0.05, 0.22, shade(pine, i % 2 ? -0.03 : 0.02), 0.62, 0.12 + i * 0.05, 0.3, { ry: Math.PI / 2 });
    k.cone(0.25, 0.16, '#e2c792', -0.62, 0.12, 0.55, { seg: 8 });
  },
  carpentry(k, m) {
    const wall = plankOf(m), frame = shade(woodOf('pine'), -0.15), roof = shade(woodOf('cedar'), -0.08);
    k.box(1.9, 0.12, 1.9, STONE_D, 0, 0, 0);
    logWall(k, 1.8, 1.2, 0.1, wall, 0, -0.85);
    logWall(k, 0.1, 1.2, 1.8, wall, -0.85, 0);
    logWall(k, 0.1, 1.2, 1.8, wall, 0.85, 0);
    for (const x of [-0.85, 0.85]) k.box(0.14, 1.2, 0.14, frame, x, 0.12, 0.88);
    shutters(k, wall, frame, [[-0.92, -0.1, 1], [0.92, -0.45, 1], [0, -0.92, 0]], 0.6);
    k.gable(1.8, 2.0, 0.65, roof, 1.32, { courses: 5, endColor: wall });
    // Inside: bench, chair in progress, tools on wall
    k.box(1.0, 0.08, 0.35, plankOf('oak'), 0, 0.6, -0.55);
    for (const x of [-0.45, 0.45]) k.box(0.06, 0.48, 0.3, frame, x, 0.12, -0.55);
    k.box(0.3, 0.04, 0.3, plankOf('birch'), 0.3, 0.42, 0.2); for (const [x, z] of [[0.18, 0.08], [0.42, 0.08], [0.18, 0.32], [0.42, 0.32]]) k.box(0.03, 0.3, 0.03, plankOf('birch'), x, 0.12, z);
    k.box(0.4, 0.3, 0.02, '#4a3d30', -0.3, 0.85, -0.79);
    // Lumber outside
    for (let i = 0; i < 4; i++) k.box(0.15, 0.06, 1.5, shade(wall, i % 2 ? -0.04 : 0), 1.12, 0.06 * i, 0.1, { ry: 0.04 * i });
    k.box(0.36, 0.2, 0.03, plankOf('oak'), 0, 1.6, 1.02);
  },
  nursery(k, m) {
    const c = plankOf(m);
    for (const [x, z] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45]]) {
      k.box(0.75, 0.2, 0.75, c, x, 0, z);
      k.box(0.66, 0.03, 0.66, '#4a3a2c', x, 0.2, z, { shadow: false });
      for (let i = 0; i < 4; i++) {
        const sx = x + ((i % 2) - 0.5) * 0.3, sz = z + (Math.floor(i / 2) - 0.5) * 0.3;
        k.cyl(0.012, 0.015, 0.18, '#6f8a45', sx, 0.22, sz, { shadow: false });
        k.add(new THREE.IcosahedronGeometry(0.06, 0), mat(i % 2 ? '#7aa84e' : '#5f8a3d'), sx, 0.42, sz);
      }
    }
    // Cold frame
    k.box(0.75, 0.25, 0.75, shade(c, -0.1), 0.45, 0, 0.45);
    k.box(0.72, 0.02, 0.72, mat('#cfe6ea', { opacity: 0.45, rough: 0.1 }), 0.45, 0.3, 0.45, { rx: -0.25, shadow: false });
    k.cyl(0.06, 0.07, 0.14, '#7d8a8e', -0.85, 0, 0.85, { metal: 0.5 });
  },
  watermill(k, m, { picture = false } = {}) {
    // Stands on the bank; the wheel hangs over the water in front (+z).
    const wall = plankOf(m), beam = shade(woodOf('oak'), -0.15), roof = shade(woodOf('spruce'), -0.12);
    k.box(1.8, 0.5, 1.7, STONE, 0, -0.35, -0.05);
    for (let i = 0; i < 8; i++) k.box(1.64, 0.145, 1.44, shade(wall, i % 2 ? -0.04 : 0.02), 0, 0.15 + i * 0.15, -0.1);
    for (const x of [-0.82, 0.82]) for (const z of [-0.82, 0.62]) k.box(0.14, 1.25, 0.14, beam, x, 0.12, z);
    k.gable(1.64, 1.6, 0.75, roof, 1.35, { courses: 5, endColor: wall, overhang: 0.2, z: -0.1 });
    k.glow(new THREE.BoxGeometry(0.03, 0.32, 0.32), '#ffb766', 0.83, 0.85, -0.3); k.box(0.36, 0.75, 0.05, plankOf('oak'), -0.4, 0.15, -0.84);
    // The wheel turns in a stone race with water in it, however low the stream runs.
    const deep = picture ? 2 : 6; // courses of stone down into the bank
    for (const x of [-0.97, 0.97]) k.box(0.14, 0.09 + 0.26 * deep, 0.74, STONE, x, -0.14 - 0.26 * deep, 1.01);
    for (let i = 0; i < deep; i++) k.box(2.08 + i * 0.02, 0.255, 0.12 + i * 0.02, shade(STONE, i % 2 ? 0.05 : 0.1), 0, -0.41 - i * 0.26, 1.37); k.box(1.84, 0.56, 0.56, '#8cc3d4', 0, -0.72, 1.04);
    for (const [x, z] of [[-0.5, 1.2], [0.2, 0.84], [0.62, 1.18]]) k.box(0.3, 0.012, 0.03, '#d6eef2', x, -0.158, z, { shadow: false });
    const wheel = new THREE.Group(); wheel.position.set(0, 0.35, 0.98); k.group.add(wheel);
    const wood = (geo, c, x, y, z, r = {}) => k.add(geo, mat(c), x, y, z, { ...r, parent: wheel });
    for (const z of [-0.13, 0.13]) wood(new THREE.TorusGeometry(0.72, 0.045, 5, 16), beam, 0, 0, z);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; wood(new THREE.BoxGeometry(0.2, 0.03, 0.3), plankOf('oak'), Math.cos(a) * 0.74, Math.sin(a) * 0.74, 0, { rz: a }); }
    for (let i = 0; i < 3; i++) wood(new THREE.BoxGeometry(1.4, 0.06, 0.06), beam, 0, 0, 0, { rz: i * Math.PI / 3 });
    const one = mergeWheel(wheel); k.live(one); wheel.add(one);
    k.anim.push((t, active) => { one.rotation.z = -t * (active ? 1.5 : 0.35); });
    k.lightAt = [0.9, 0.9, -0.3];
  },
  mountain_lodge(k, m) {
    const wall = plankOf(m), beam = shade(woodOf('spruce'), -0.2), roof = shade(woodOf('cedar'), -0.12);
    k.box(2.7, 0.75, 2.3, STONE, 0, -0.1, -0.25);
    for (let i = 0; i < 9; i++) k.rock(0.13, -1.3 + (i % 5) * 0.62, 0.05 + (i % 2) * 0.3, 0.9, i % 2 ? STONE_D : STONE);
    for (let i = 0; i < 9; i++) k.box(2.5, 0.145, 2.1, shade(wall, i % 2 ? -0.04 : 0.02), 0, 0.65 + i * 0.15, -0.25);
    for (const x of [-1.25, 1.25]) for (const z of [-1.3, 0.8]) k.box(0.15, 1.4, 0.15, beam, x, 0.62, z);
    // A low, broad roof with stones on it, so the wind leaves it alone.
    k.gable(2.5, 2.1, 0.85, roof, 2.0, { courses: 6, endColor: wall, overhang: 0.36, overhangZ: 0.55, z: -0.25 });
    for (const [x, z] of [[-0.9, -0.9], [-1.0, 0.4], [0.9, -0.5], [1.05, 0.7]]) k.rock(0.1, x, 2.33, z, STONE_D);
    // Balcony over the door
    k.box(2.5, 0.08, 0.5, plankOf('spruce'), 0, 1.35, 1.05);
    for (let i = 0; i < 9; i++) k.box(0.06, 0.32, 0.04, beam, -1.2 + i * 0.3, 1.43, 1.28);
    k.box(2.5, 0.06, 0.07, beam, 0, 1.75, 1.28);
    for (const x of [-1.15, 1.15]) k.box(0.1, 1.4, 0.1, beam, x, 0, 1.25);
    k.box(0.42, 0.85, 0.05, plankOf('oak'), 0, 0.12, 0.93); k.box(0.7, 0.12, 0.35, STONE_D, 0, 0, 1.1);
    for (const [x, y, z, ry] of [[-0.75, 1.55, 0.82, 0], [0.75, 1.55, 0.82, 0], [0, 1.6, 0.82, 0], [-0.6, 1.25, -1.32, 0], [0.6, 1.25, -1.32, 0], [1.27, 1.25, -0.7, 1], [1.27, 1.25, 0.2, 1], [-1.27, 1.25, -0.7, 1], [-1.27, 1.25, 0.2, 1]]) k.glow(new THREE.BoxGeometry(0.34, 0.36, 0.04), '#ffb766', x, y, z, { ry: ry * Math.PI / 2 });
    // Red flowers along the balcony, as there have to be
    for (let i = 0; i < 6; i++) k.add(new THREE.IcosahedronGeometry(0.08, 0), mat(i % 2 ? '#c23b32' : '#dd6a52'), -1.05 + i * 0.42, 1.82, 1.32);
    k.box(0.4, 1.3, 0.4, STONE, 0.7, 2.1, -0.75); k.box(0.48, 0.08, 0.48, STONE_D, 0.7, 3.4, -0.75);
    k.lightAt = [0, 1.3, 1.2]; k.chimney = [0.7, 3.5, -0.75];
  },
  cabin(k, m) {
    // Footprint 2 (x) by 3 (z). Walls of the chosen timber, oak frame, cedar roof.
    const wall = plankOf(m), oak = shade(woodOf('oak'), -0.12), roof = shade(woodOf('cedar'), -0.05);
    k.box(1.8, 0.25, 2.5, STONE, 0, -0.1, -0.2);
    const H = 1.25, y0 = 0.15;
    const g = new THREE.Group(); g.position.y = y0; k.group.add(g);
    const wallBox = (w, h, d, x, z) => { const courses = Math.round(h / 0.15); for (let i = 0; i < courses; i++) k.box(w, h / courses * 0.98, d, shade(wall, i % 2 ? -0.04 : 0.02), x, y0 + i * h / courses, z); };
    wallBox(1.6, H, 0.12, 0, -1.35);
    wallBox(1.6, H, 0.12, 0, 0.95);
    wallBox(0.12, H, 2.3, -0.8, -0.2);
    wallBox(0.12, H, 2.3, 0.8, -0.2);
    for (const [x, z] of [[-0.8, -1.35], [0.8, -1.35], [-0.8, 0.95], [0.8, 0.95]]) k.box(0.18, H + 0.05, 0.18, oak, x, y0, z);
    k.gable(1.6, 2.3, 0.85, roof, y0 + H, { courses: 6, endColor: wall, overhang: 0.22, overhangZ: 0.4, z: -0.2 });
    // Chimney
    k.box(0.32, 1.5, 0.32, STONE, 0.45, y0 + 0.6, -0.9);
    k.box(0.38, 0.08, 0.38, STONE_D, 0.45, y0 + 2.1, -0.9);
    // Door and windows (front faces +z)
    k.box(0.36, 0.78, 0.05, plankOf('oak'), -0.3, y0, 0.99);
    k.box(0.04, 0.04, 0.03, IRON, -0.18, y0 + 0.4, 1.02);
    for (const [x, z, ry] of [[0.35, 1.02, 0], [0, -1.42, 0], [-0.87, -0.2, Math.PI / 2], [0.87, -0.75, Math.PI / 2], [0.87, 0.35, Math.PI / 2]]) {
      k.glow(new THREE.BoxGeometry(0.34, 0.34, 0.04), '#ffb766', x, y0 + 0.62, z, { ry });
      k.box(0.4, 0.05, 0.07, plankOf('pine'), x, y0 + 0.43, z, { ry });
      k.box(0.03, 0.34, 0.05, plankOf('pine'), x, y0 + 0.45, z, { ry });
    }
    // Porch
    k.box(1.8, 0.07, 0.45, plankOf('cedar'), 0, y0 - 0.04, 1.28);
    for (const x of [-0.82, 0.82]) k.box(0.08, 1.0, 0.08, oak, x, y0, 1.45);
    k.box(1.8, 0.06, 0.6, roof, 0, y0 + 1.0, 1.32, { rx: 0.25 });
    k.box(0.22, 0.05, 0.22, plankOf('birch'), 0.45, y0 + 0.24, 1.3); for (const [dx, dz] of [[-0.09, -0.09], [0.09, -0.09], [-0.09, 0.09], [0.09, 0.09]]) k.box(0.025, 0.24, 0.025, plankOf('birch'), 0.45 + dx, y0, 1.3 + dz);
    k.box(0.22, 0.25, 0.03, plankOf('birch'), 0.45, y0 + 0.27, 1.2);
    k.lightAt = [0, y0 + 0.7, -0.2];
    k.chimney = [0.45, y0 + 2.2, -0.9];
  },
  bridge(k, m) {
    // Footprint 1 (x) by 4 (z). Arched deck; the view sets y to bank height.
    // Stone under both ends, down into the bank.
    for (const z of [-1.82, 1.82]) k.box(0.98, 0.9, 0.34, STONE, 0, -0.93, z);
    const c = plankOf(m), oak = shade(woodOf('oak'), -0.12);
    const n = 14, L = 3.9;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), z = -L / 2 + t * L;
      const y = Math.sin(t * Math.PI) * 0.45;
      k.box(0.9, 0.06, L / n * 0.92, shade(c, i % 2 ? -0.03 : 0.02), 0, y, z, { rx: Math.cos(t * Math.PI) * -0.33 });
    }
    for (const x of [-0.45, 0.45]) {
      for (let i = 0; i < 5; i++) {
        const t = i / 4, z = -L / 2 + t * L * 0.98 + 0.04, y = Math.sin(t * Math.PI) * 0.45;
        k.box(0.07, 0.5, 0.07, oak, x, y - 0.05, z);
      }
      for (let i = 0; i < 8; i++) {
        const t0 = i / 8, t1 = (i + 1) / 8;
        const z0 = -L / 2 + t0 * L, z1 = -L / 2 + t1 * L;
        const y0 = Math.sin(t0 * Math.PI) * 0.45 + 0.42, y1 = Math.sin(t1 * Math.PI) * 0.45 + 0.42;
        const len = Math.hypot(z1 - z0, y1 - y0);
        k.box(0.06, 0.05, len, oak, x, (y0 + y1) / 2 - 0.025, (z0 + z1) / 2, { rx: -Math.atan2(y1 - y0, z1 - z0) });
      }
      // Arched beams under deck
      for (let i = 0; i < 8; i++) {
        const t0 = i / 8, t1 = (i + 1) / 8;
        const z0 = -L / 2 + t0 * L, z1 = -L / 2 + t1 * L;
        const y0 = Math.sin(t0 * Math.PI) * 0.45 - 0.12, y1 = Math.sin(t1 * Math.PI) * 0.45 - 0.12;
        k.box(0.1, 0.12, Math.hypot(z1 - z0, y1 - y0), oak, x * 0.8, (y0 + y1) / 2 - 0.06, (z0 + z1) / 2, { rx: -Math.atan2(y1 - y0, z1 - z0) });
      }
    }
  },
  dock(k, m) {
    const c = plankOf('cedar'), oak = shade(woodOf('oak'), -0.15);
    const L = 2.9;
    for (let i = 0; i < 12; i++) k.box(0.95, 0.06, L / 12 * 0.9, shade(c, i % 2 ? -0.04 : 0.02), 0, 0.02, -L / 2 + (i + 0.5) * L / 12, { shadow: true });
    for (const z of [-0.4, 0.5, 1.4]) for (const x of [-0.42, 0.42]) k.cyl(0.06, 0.06, 1.1, oak, x, -1.05, z);
    k.cyl(0.07, 0.07, 0.4, oak, 0.42, 0.06, 1.4);
    k.cyl(0.07, 0.07, 0.4, oak, -0.42, 0.06, 1.4);
    k.cyl(0.08, 0.08, 0.1, '#c9b27a', 0.42, 0.26, 1.2, { rx: Math.PI / 2 });
  },
  watchtower(k, m) {
    const beam = shade(woodOf('pine'), -0.1), c = plankOf(m), roof = shade(woodOf('cedar'), -0.1);
    const P = 0.7, Hh = 3.0;
    for (const [x, z] of [[-P, -P], [P, -P], [-P, P], [P, P]]) k.box(0.14, Hh + 1.1, 0.14, beam, x, 0, z);
    for (const lvl of [0.8, 1.9]) {
      k.box(1.4, 0.07, 0.07, beam, 0, lvl, -P, { rz: 0.5 }); k.box(1.4, 0.07, 0.07, beam, 0, lvl, P, { rz: -0.5 });
      k.box(0.07, 0.07, 1.4, beam, -P, lvl, 0, { rx: 0.5 }); k.box(0.07, 0.07, 1.4, beam, P, lvl, 0, { rx: -0.5 });
    }
    k.box(1.7, 0.08, 1.7, c, 0, Hh, 0);
    for (const s of [-1, 1]) { k.box(1.6, 0.06, 0.05, c, 0, Hh + 0.45, s * 0.82); k.box(0.05, 0.06, 1.6, c, s * 0.82, Hh + 0.45, 0); }
    for (const [x, z] of [[-0.82, 0], [0.82, 0], [0, -0.82], [0, 0.82]]) k.box(0.05, 0.45, 0.05, c, x, Hh, z);
    k.cone(1.35, 0.75, roof, 0, Hh + 1.1, 0, { seg: 4, ry: Math.PI / 4 });
    // Ladder
    for (const x of [-0.18, 0.18]) k.box(0.05, Hh, 0.05, beam, x, 0, P + 0.25, { rx: -0.08 });
    for (let i = 0; i < 9; i++) k.box(0.36, 0.035, 0.04, beam, 0, 0.3 + i * 0.32, P + 0.25 - i * 0.025);
    k.glow(new THREE.BoxGeometry(0.12, 0.15, 0.12), '#ffc46b', 0.55, Hh + 0.8, 0.55);
    k.lightAt = [0.55, Hh + 0.85, 0.55];
  },
  carving(k, m) {
    const wall = plankOf(m), roof = shade(woodOf('cedar'), -0.06), oak = shade(woodOf('oak'), -0.12);
    k.box(1.8, 0.12, 1.8, STONE, 0, 0, 0);
    logWall(k, 1.5, 1.15, 0.1, wall, 0, -0.7);
    logWall(k, 0.1, 1.15, 1.5, wall, -0.75, 0);
    logWall(k, 0.1, 1.15, 1.5, wall, 0.75, 0);
    logWall(k, 0.5, 1.15, 0.1, wall, -0.5, 0.7);
    logWall(k, 0.5, 1.15, 0.1, wall, 0.5, 0.7);
    k.glow(new THREE.BoxGeometry(0.48, 0.5, 0.04), '#ffcf8a', 0, 0.5, 0.71);
    k.box(0.52, 0.05, 0.08, oak, 0, 0.46, 0.73);
    for (const [x, z] of [[-0.75, -0.7], [0.75, -0.7], [-0.75, 0.7], [0.75, 0.7]]) k.box(0.14, 1.25, 0.14, oak, x, 0.12, z);
    k.gable(1.5, 1.7, 0.75, roof, 1.27, { courses: 5, endColor: wall, overhang: 0.2 });
    // Totem pole with owl
    const tx = 0.75, tz = 1.0;
    k.cyl(0.13, 0.15, 1.5, woodOf('cedar'), tx, 0, tz, { seg: 8 });
    for (let i = 0; i < 3; i++) k.cyl(0.155, 0.155, 0.05, shade(woodOf('cedar'), -0.15), tx, 0.3 + i * 0.4, tz, { seg: 8 });
    k.add(new THREE.SphereGeometry(0.16, 8, 6), mat(woodOf('birch')), tx, 1.6, tz);
    for (const s of [-1, 1]) k.add(new THREE.SphereGeometry(0.045, 6, 4), mat('#2a2420'), tx + s * 0.06, 1.63, tz + 0.13);
    k.cone(0.04, 0.07, '#c98a3a', tx, 1.52, tz + 0.15, { rx: Math.PI });
    k.box(0.4, 0.3, 0.3, oak, -0.55, 0, 1.08);
    for (const [x, z, ry] of [[-0.81, 0, Math.PI / 2], [0.81, 0, Math.PI / 2], [0, -0.76, 0]]) { k.glow(new THREE.BoxGeometry(0.4, 0.36, 0.04), '#ffcf8a', x, 0.72, z, { ry }); k.box(0.48, 0.05, 0.08, oak, x, 0.5, z, { ry }); k.box(0.48, 0.05, 0.08, oak, x, 0.9, z, { ry }); k.box(0.03, 0.36, 0.06, oak, x, 0.54, z, { ry }); }
  },
  pavilion(k) {
    const silver = woodOf('silverwood'), oak = shade(woodOf('oak'), -0.1), roof = shade(woodOf('cedar'), -0.12);
    k.cyl(1.45, 1.55, 0.2, STONE, 0, -0.05, 0, { seg: 6 });
    k.cyl(1.3, 1.3, 0.06, shade(silver, -0.08), 0, 0.15, 0, { seg: 6 });
    const chimes = [];
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + Math.PI / 6;
      const x = Math.cos(a) * 1.15, z = Math.sin(a) * 1.15;
      k.cyl(0.08, 0.1, 1.9, silver, x, 0.2, z, { seg: 6 });
      k.cyl(0.11, 0.11, 0.06, oak, x, 2.05, z, { seg: 6 });
      // Chimes
      const cx = Math.cos(a + 0.52) * 1.0, cz = Math.sin(a + 0.52) * 1.0;
      for (let n = 0; n < 3; n++) chimes.push(new THREE.CylinderGeometry(0.02, 0.02, 0.28 + n * 0.08, 5).rotateZ((n - 1) * 0.05).translate(cx + (n - 1) * 0.05, 1.7 - n * 0.04, cz));
    }
    const ring = k.glow(mergeGeometries(chimes), '#cffaf2', 0, 0, 0);
    k.live(ring); k.anim.push((t) => { ring.rotation.y = Math.sin(t * 1.7) * 0.03; ring.position.y = Math.sin(t * 2.3) * 0.008; });
    k.cyl(1.25, 1.25, 0.1, oak, 0, 2.08, 0, { seg: 6 });
    k.cone(1.75, 0.9, roof, 0, 2.18, 0, { seg: 6 });
    k.cone(0.5, 0.5, shade(roof, -0.05), 0, 2.95, 0, { seg: 6 });
    k.cyl(0.03, 0.03, 0.4, silver, 0, 3.4, 0);
    k.glow(new THREE.OctahedronGeometry(0.12, 0), '#bdf5ea', 0, 3.85, 0);
    // A small point at every corner of the roof
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + Math.PI / 6;
      k.cone(0.07, 0.3, roof, Math.cos(a) * 1.7, 2.17, Math.sin(a) * 1.7);
    }
    k.glow(new THREE.IcosahedronGeometry(0.16, 0), '#bdf5ea', 0, 1.5, 0);
    k.cyl(0.01, 0.01, 0.5, silver, 0, 1.62, 0);
    k.lightAt = [0, 1.5, 0];
  },
  // --- Free-build pieces. Edge pieces run along x, centred on the origin, with
  // the outside facing -z. Tile pieces cover x, z in [-0.5, 0.5]. y = 0 is the
  // bottom of the storey (see systems/modules.js for LEVEL_H = 1.25).
  m_floor(k, m, opts = {}) {
    const p = plankOf(m);
    for (let i = 0; i < 5; i++) k.box(0.2, 0.08, 1.0, shade(p, i % 2 ? -0.035 : 0.015), -0.4 + i * 0.2, 0.02, 0);
    k.box(1.0, 0.06, 0.08, shade(barkOf(m), 0.05), 0, -0.04, -0.46, { shadow: false });
    k.box(1.0, 0.06, 0.08, shade(barkOf(m), 0.05), 0, -0.04, 0.46, { shadow: false });
    // Short posts carry the deck down to the ground on a slope.
    if (!opts.upper) for (const [x, z] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) k.box(0.09, 1.6, 0.09, shade(woodOf(m), -0.2), x, -1.58, z, { shadow: false });
  },
  m_wall(k, m) { modWall(k, m, null); },
  m_window(k, m) { modWall(k, m, 'window'); },
  m_door(k, m) { modWall(k, m, 'door'); },
  m_rail(k, m) {
    const p = plankOf(m), post = shade(woodOf(m), -0.12);
    for (const x of [-0.46, 0.46]) k.box(0.07, 0.72, 0.07, post, x, 0.1, 0);
    k.box(1.0, 0.06, 0.06, p, 0, 0.74, 0);
    k.box(1.0, 0.045, 0.045, p, 0, 0.44, 0);
    for (let i = 0; i < 4; i++) k.box(0.035, 0.58, 0.035, shade(p, -0.04), -0.3 + i * 0.2, 0.18, 0, { shadow: false });
  },
  m_stairs(k, m) {
    // Six treads climbing towards -z (north) from floor height to the next
    // storey; rotated to face their direction. Matches LEVEL_H (1.25) plus
    // the floor's thickness.
    const p = plankOf(m), side = shade(woodOf(m), -0.14), H = 1.25, n = 6;
    for (let i = 0; i < n; i++) {
      const top = 0.1 + (i + 1) * H / n;
      k.box(0.78, 0.05, 1 / n + 0.01, shade(p, i % 2 ? -0.03 : 0.02), 0, top - 0.05, 0.5 - (i + 0.5) / n);
      k.box(0.74, top - 0.05, 0.03, shade(p, -0.12), 0, 0, 0.5 - (i + 1) / n + 0.015);
    }
    // Stringers along both sides, and a handrail on one.
    const len = Math.hypot(1, H), ang = Math.atan2(H, 1);
    for (const x of [-0.41, 0.41]) { const s = k.box(0.05, 0.22, len, side, x, 0, 0, { rx: ang }); s.position.set(x, 0.1 + H / 2 - 0.05, 0); }
    for (const z of [0.42, -0.42]) k.box(0.05, 0.75, 0.05, side, 0.41, 0.1 + (0.5 - z) * H, z);
    const rail = k.box(0.05, 0.05, len, p, 0.41, 0, 0, { rx: ang }); rail.position.set(0.41, 0.1 + H / 2 + 0.75, 0);
  },
  // --- Furniture. Stands on a floor (0.1 up); the front faces +z.
  f_table(k, m, opts = {}) {
    const p = plankOf(m), leg = shade(woodOf(m), -0.14);
    for (const x of [-0.34, 0.34]) for (const z of [-0.26, 0.26]) k.box(0.07, 0.38, 0.07, leg, x, 0.1, z);
    for (let i = 0; i < 4; i++) k.box(0.86, 0.05, 0.165, shade(p, i % 2 ? -0.03 : 0.02), 0, 0.48, -0.255 + i * 0.17);
    if (opts.on) return setThing(k, opts.on, 0, 0.53, 0);
    k.cyl(0.075, 0.05, 0.05, '#c8a36a', -0.2, 0.53, 0.06); k.cyl(0.075, 0.05, 0.05, '#b5674a', 0.2, 0.53, -0.1);
    k.cyl(0.07, 0.09, 0.13, '#6d7f8c', 0.02, 0.53, 0.02); k.cone(0.07, 0.05, '#5b6b77', 0.02, 0.66, 0.02);
  },
  f_chair(k, m) {
    const c = plankOf(m), dark = shade(woodOf(m), -0.14);
    for (const x of [-0.19, 0.19]) { k.box(0.05, 0.28, 0.05, dark, x, 0.1, 0.16); k.box(0.05, 0.74, 0.05, dark, x, 0.1, -0.18); }
    k.box(0.45, 0.045, 0.42, c, 0, 0.37, 0);
    for (let i = 0; i < 3; i++) k.box(0.36, 0.06, 0.03, shade(c, i % 2 ? -0.03 : 0.02), 0, 0.5 + i * 0.12, -0.18);
  },
  f_bed(k, m) {
    const c = plankOf(m), dark = shade(woodOf(m), -0.1);
    k.box(0.72, 0.5, 0.06, dark, 0, 0.1, -0.46); k.box(0.72, 0.3, 0.06, dark, 0, 0.1, 0.46);
    k.box(0.7, 0.12, 0.88, c, 0, 0.18, 0); k.box(0.64, 0.1, 0.86, '#f1e9da', 0, 0.3, 0);
    k.box(0.68, 0.09, 0.56, '#a8483c', 0, 0.34, 0.14); k.box(0.69, 0.095, 0.08, '#efe2c8', 0, 0.34, -0.1); k.box(0.69, 0.095, 0.05, '#e0b04c', 0, 0.34, 0.26);
    k.box(0.46, 0.09, 0.2, '#fbf6ec', 0, 0.39, -0.31, { rx: 0.12 });
  },
  f_shelf(k, m, opts = {}) {
    const c = plankOf(m), dark = shade(woodOf(m), -0.12), book = ['#8c3f35', '#3f6b57', '#c79a3e', '#44607d', '#7a5a78', '#d8c7a4'];
    for (const x of [-0.41, 0.41]) k.box(0.05, 0.98, 0.26, dark, x, 0.1, -0.33);
    k.box(0.8, 0.96, 0.03, shade(c, -0.1), 0, 0.1, -0.45);
    for (let s = 0; s < 4; s++) k.box(0.8, 0.035, 0.25, c, 0, 0.14 + s * 0.3, -0.33);
    for (let s = 0; s < 3; s++) { let x = -0.35; for (let i = 0; x < 0.3 - (s === 1 ? 0.25 : 0); i++) { const w = 0.045 + ((i * 7 + s * 3) % 4) * 0.012, h = 0.17 + ((i * 5 + s) % 3) * 0.025; k.box(w, h, 0.15, book[(i * 5 + s * 2) % 6], x + w / 2, 0.175 + s * 0.3, -0.33, { shadow: false }); x += w + 0.004; } }
    k.cyl(0.05, 0.035, 0.08, '#b5674a', 0.25, 0.475, -0.33); k.add(new THREE.IcosahedronGeometry(0.075, 0), mat('#5f8a48'), 0.25, 0.6, -0.33);
    if (opts.on) setThing(k, opts.on, 0, 1.075, -0.33);
  },
  f_lamp(k, m) {
    const c = shade(woodOf(m), -0.1);
    k.cyl(0.15, 0.17, 0.05, c, 0, 0.1, 0, { seg: 8 }); k.cyl(0.025, 0.03, 0.72, c, 0, 0.14, 0);
    k.add(new THREE.CylinderGeometry(0.1, 0.18, 0.24, 8), glowMatShared('#ffb766'), 0, 0.94, 0, { shadow: false });
    k.cyl(0.105, 0.105, 0.02, c, 0, 1.05, 0, { seg: 8 }); k.cyl(0.187, 0.187, 0.02, c, 0, 0.81, 0, { seg: 8 });
  },
  f_stove(k, m) {
    const iron = '#4a4f52', bark = barkOf(m), end = woodOf(m);
    k.box(0.84, 0.05, 0.74, STONE, 0, 0.1, -0.06); // hearth stone
    for (const x of [-0.2, 0.2]) for (const z of [-0.28, 0.08]) k.box(0.05, 0.1, 0.05, IRON, x, 0.15, z);
    k.box(0.52, 0.44, 0.44, iron, 0, 0.24, -0.1); k.box(0.58, 0.04, 0.5, IRON, 0, 0.68, -0.1);
    k.add(new THREE.BoxGeometry(0.28, 0.2, 0.02), glowMatShared('#ff9a4a'), 0, 0.45, 0.125, { shadow: false });
    k.box(0.33, 0.03, 0.03, IRON, 0, 0.32, 0.13); k.box(0.33, 0.03, 0.03, IRON, 0, 0.56, 0.13); k.box(0.02, 0.24, 0.03, IRON, 0, 0.33, 0.135);
    k.cyl(0.07, 0.07, 0.53, iron, 0, 0.71, -0.22);
    k.cyl(0.09, 0.08, 0.1, '#a8483c', 0.14, 0.72, 0); // kettle
    k.box(0.02, 0.05, 0.02, IRON, 0.14, 0.82, 0);
    for (let i = 0; i < 3; i++) { const y = 0.2 + (i === 2 ? 0.1 : 0), x = 0.36 + (i === 1 ? 0.09 : i === 2 ? 0.045 : 0); k.cyl(0.05, 0.05, 0.4, bark, x, y - 0.2, -0.06, { rx: Math.PI / 2 }); k.cyl(0.04, 0.04, 0.41, end, x, y - 0.205, -0.06, { rx: Math.PI / 2, shadow: false }); }
  },
  f_rug(k, m) {
    const c = new THREE.Color(woodOf(m)).lerp(new THREE.Color('#a8483c'), 0.45).getStyle();
    k.box(0.92, 0.015, 0.72, shade(c, 0.02), 0, 0.1, 0, { shadow: false });
    for (const [z, w, col] of [[-0.24, 0.08, '#efe2c8'], [0, 0.16, '#44607d'], [0.24, 0.08, '#efe2c8']]) k.box(0.925, 0.018, w, col, 0, 0.1, z, { shadow: false });
    for (let i = 0; i < 7; i++) for (const x of [-0.49, 0.49]) k.box(0.05, 0.01, 0.025, '#efe2c8', x, 0.1, -0.3 + i * 0.1, { shadow: false });
  },
  // `up`: how many tiles of the same slope lie below this one, so that a deep
  // house has one roof and not the teeth of a saw. The sides and the high back
  // are boarded up unless another part of the roof is there.
  m_roof(k, m, { up = 0, left = true, right = true, back = true } = {}) {
    // Slopes down towards -z (north) from a ridge at +z; rotate to face.
    const roof = shade(woodOf('cedar'), -0.05), rise = ROOF_RISE, run = 1.0, foot = 0.1 + rise * up;
    const ang = Math.atan2(rise, run), len = Math.hypot(rise, run) + 0.16;
    const slab = k.box(1.22, 0.07, len, roof, 0, 0, -0.02, { rx: -ang });
    slab.position.y = foot + rise / 2;
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      const c = k.box(1.22, 0.025, 0.03, shade(roof, -0.07), 0, 0, 0, { shadow: false });
      c.position.set(0, foot + rise * t + 0.045, -0.5 + run * t - 0.02);
    }
    if (!up) k.box(0.08, 0.08, 1.0, shade(woodOf(m), -0.15), 0, 0.02, 0, { ry: Math.PI / 2, shadow: false });
    // Boards flush with the wall below them.
    const eave = foot - 0.01, H = eave + rise, n = 4 * (up + 1), tone = (i) => mat(shade(plankOf(m), i % 2 ? -0.05 : 0.02));
    const line = (y) => Math.max(-0.5, Math.min(0.5, -0.5 + (y - eave) / rise));
    for (let i = 0; i < n; i++) {
      const y0 = H * i / n, y1 = H * (i + 1) / n;
      if (back) k.add(new THREE.BoxGeometry(1, y1 - y0, 0.12), tone(i), 0, (y0 + y1) / 2, 0.5);
      if (!left && !right) continue;
      const pts = [[0.5, y0], [0.5, y1], [line(y1), y1]];
      if (y0 < eave && y1 > eave) pts.push([-0.5, eave]);
      pts.push([line(y0), y0]);
      const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(-z, y))), { depth: 0.12, bevelEnabled: false });
      g.translate(0, 0, -0.06); g.rotateY(Math.PI / 2); g.deleteAttribute('uv');
      if (left) k.add(g, tone(i), -0.5, 0, 0);
      if (right) k.add(left ? g.clone() : g, tone(i), 0.5, 0, 0);
    }
  },

};

// ---- Landmarks
export const POI_MODELS = {
  elderOak(k) {
    const geo = treeGeometry('oak', 2, 3);
    const tree = new THREE.Mesh(geo, treeMaterial);
    tree.scale.setScalar(2.5); tree.castShadow = true; tree.receiveShadow = true;
    k.group.add(tree);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; k.cyl(0.08, 0.2, 0.9, '#5b4836', Math.cos(a) * 0.65, -0.05, Math.sin(a) * 0.65, { rz: -Math.cos(a) * 1.25, rx: Math.sin(a) * 1.25 }); }
    for (let i = 0; i < 5; i++) { const a = i * 1.3; k.add(new THREE.IcosahedronGeometry(0.16, 0), mat(MOSS), Math.cos(a) * 0.9, 0.05, Math.sin(a) * 0.9); }
    k.sway = true;
  },
  // Ember’s cabin: a ruin, and then as far as it is mended ({ roof, door,
  // hearth }: 0 the old way, 1 the new; systems/ember.js). Its front is to +z.
  ruinCabin(k, _m, { mend = null, picture = false } = {}) {
    const wall = '#6e5d4c', dark = '#4f4339';
    if (mend) return emberCabin(k, mend, wall, dark);
    if (!picture) firePlace(k, 0.75, 1.62);
    k.box(1.9, 0.2, 2.2, STONE_D, 0, -0.05, 0);
    logWall(k, 1.7, 0.9, 0.12, wall, 0, -1.0);
    logWall(k, 0.12, 0.65, 2.0, wall, -0.85, 0);
    logWall(k, 0.12, 1.1, 1.2, wall, 0.85, -0.4);
    logWall(k, 0.8, 0.4, 0.12, wall, -0.45, 1.0);
    k.box(2.0, 0.08, 1.2, dark, 0.15, 0.55, -0.2, { rz: 0.45, rx: 0.1 });
    k.box(0.12, 0.12, 2.2, dark, -0.3, 0.2, 0.1, { rx: 0.25 });
    k.box(0.12, 0.12, 1.8, dark, 0.4, 0.05, 0.4, { ry: 0.7 });
    k.box(0.32, 1.2, 0.32, STONE, -0.6, 0, -0.75);
    for (let i = 0; i < 6; i++) k.add(new THREE.IcosahedronGeometry(0.14 + (i % 3) * 0.04, 0), mat(MOSS), Math.cos(i * 2.1) * 0.8, 0.1 + (i % 2) * 0.4, Math.sin(i * 2.1) * 0.9);
  },
  ruinWorkshop(k, m, { horse = false } = {}) {
    if (horse) { const c = '#a08c70', y = 0.52; k.box(0.24, 0.1, 0.09, c, 0.02, y + 0.1, 0.02); k.box(0.07, 0.16, 0.07, c, 0.13, y + 0.16, 0.02, { rz: -0.4 }); k.box(0.12, 0.07, 0.07, c, 0.19, y + 0.29, 0.02, { rz: -0.25 }); for (const [x, z] of [[-0.07, -0.02], [0.11, -0.02], [-0.07, 0.06]]) k.box(0.035, 0.14, 0.03, c, x, y - 0.02, z); }
    for (let i = 0; i < 7; i++) k.box(0.4, 0.25 + (i % 3) * 0.1, 0.35, i % 2 ? STONE : STONE_D, -0.9 + (i % 4) * 0.6, 0, -0.9 + Math.floor(i / 4) * 1.8);
    k.box(1.2, 0.08, 0.4, '#5d4f42', 0, 0.45, 0, { rz: 0.2 });
    k.box(0.08, 0.45, 0.08, '#5d4f42', -0.5, 0, -0.15); k.box(0.08, 0.3, 0.08, '#5d4f42', 0.5, 0, 0.15);
    const wheel = k.cyl(0.45, 0.45, 0.1, '#4f4339', 0.9, 0.1, 0.6, { seg: 10, rx: 1.3 });
    wheel.position.y = 0.45;
    for (let i = 0; i < 5; i++) k.box(0.7, 0.04, 0.12, '#7a6a55', -0.4 + i * 0.05, 0.02 + i * 0.01, 0.7, { ry: i * 0.3 });
    for (let i = 0; i < 6; i++) k.add(new THREE.IcosahedronGeometry(0.13, 0), mat(MOSS), Math.cos(i * 1.9) * 0.9, 0.15, Math.sin(i * 1.9) * 0.9);
  },
  // The spring wells up among mossy stones on the bluff, runs over the edge
  // (+x) and falls `drop` down into the stream.
  waterfall(k, m, { drop = 2.7 } = {}) {
    const D = -drop, moss = (s, x, y, z) => k.add(new THREE.IcosahedronGeometry(s, 0), mat(MOSS), x, y, z, { sy: 0.45 });
    for (let i = 0; i < 8; i++) { const a = 0.75 + i / 7 * (Math.PI * 2 - 1.5), r = 0.28 + (i % 3) * 0.07; k.rock(r, -0.35 + Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85, i % 2 ? STONE : STONE_D); if (i % 2) moss(r * 0.7, -0.35 + Math.cos(a) * 0.85, r * 1.25, Math.sin(a) * 0.85); }
    const wet = mat('#7fb9c4', { rough: 0.2, emissive: '#3f7f8c', emissiveIntensity: 0.25 });
    k.add(new THREE.CylinderGeometry(0.66, 0.66, 0.05, 10), wet, -0.35, 0.09, 0, { shadow: false });
    // Boulders on both sides of the fall, all the way down.
    for (const [r, x, y, z] of [[0.34, 0.45, -0.1, 0.72], [0.36, 0.4, -0.12, -0.72], [0.36, 0.95, -0.95, 0.78], [0.33, 0.98, -0.95, -0.76], [0.34, 1.45, -1.75, 0.8], [0.38, 1.4, -1.7, -0.8], [0.27, 1.95, D + 0.02, 0.95], [0.3, 1.9, D + 0.02, -0.95], [0.17, 2.5, D + 0.02, 0.6], [0.15, 2.45, D + 0.02, -0.5]]) { k.rock(r, x, y, z, x > 0.9 && z > 0 ? STONE_D : STONE); if (r > 0.33) moss(r * 0.6, x - 0.05, y + r * 1.25, z); }
    // One ribbon of water, with white streaks running down it.
    const path = [[-0.1, 0.13], [0.35, 0.12], [0.62, -0.02], [0.92, -0.5], [1.22, -1.15], [1.6, D + 0.75], [1.98, D + 0.04]], at = [], uv = [], ix = [];
    let run = 0;
    path.forEach(([x, y], i) => {
      if (i) run += Math.hypot(x - path[i - 1][0], y - path[i - 1][1]);
      const w = i ? 0.42 + i * 0.03 : 0.3;
      for (const [z, u, dip] of [[-w, 0, 0.05], [0, 0.5, 0], [w, 1, 0.05]]) { at.push(x, y - dip, z); uv.push(u, -run / 1.6); }
      if (i) for (const o of [0, 1]) { const a = (i - 1) * 3 + o; ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    const c = document.createElement('canvas'); c.width = c.height = 64; const p = c.getContext('2d');
    p.fillStyle = '#a9d6de'; p.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 22; i++) { p.fillStyle = i % 3 ? '#e8f6f7' : '#7dbac8'; p.fillRect((i * 23) % 64, (i * 37) % 64, 2 + i % 3, 10 + (i * 7) % 18); }
    const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
    const fall = k.add(g, new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.22, roughness: 0.35, side: THREE.DoubleSide }), 0, 0, 0, { shadow: false });
    // Foam where it lands.
    const foam = k.add(mergeGeometries([[0, 0, 0.2], [0.14, 0.26, 0.15], [0.12, -0.27, 0.16], [0.34, 0.08, 0.12], [0.02, 0.44, 0.11], [0.02, -0.46, 0.12]].map(([x, z, s]) => new THREE.IcosahedronGeometry(s, 0).scale(1, 0.5, 1).translate(x, 0, z))), mat('#f2fafa', { emissive: '#cfe8ec', emissiveIntensity: 0.2 }), 2.02, D + 0.02, 0, { shadow: false });
    k.live(fall, foam);
    k.anim.push((t) => { tex.offset.y = (t * 0.9) % 1; foam.scale.setScalar(1 + Math.sin(t * 5) * 0.07); foam.rotation.y = Math.sin(t * 1.3) * 0.12; });
    k.mist = [2.0, D + 0.25, 0];
  },
  landing(k) {
    const c = '#8a7358', d = '#5d4f42';
    for (let i = 0; i < 11; i++) k.box(0.9, 0.06, 0.24, i % 2 ? c : '#7d684f', 0, 0.12, -0.3 + i * 0.28);
    for (const z of [0.4, 1.5, 2.5]) for (const x of [-0.42, 0.42]) k.cyl(0.06, 0.06, 1.3, d, x, -0.9, z);
    k.cyl(0.07, 0.07, 0.75, d, 0.42, 0.1, 2.55); k.glow(new THREE.BoxGeometry(0.12, 0.16, 0.12), '#ffc46b', 0.42, 0.93, 2.55);
    // The boat, sail furled
    const boat = new THREE.Group(); boat.position.set(-1.15, 0, 2.1); k.group.add(boat);
    const put = (geo, color, x, y, z, r = {}) => k.add(geo, mat(color), x, y, z, { ...r, parent: boat });
    const hull = new THREE.CylinderGeometry(0.42, 0.24, 0.34, 8, 1); hull.scale(0.8, 1, 2);
    put(hull, '#7a4f34', 0, 0.12, 0); const inside = new THREE.CylinderGeometry(0.36, 0.36, 0.02, 8); inside.scale(0.8, 1, 2); put(inside, '#4f3626', 0, 0.295, 0);
    put(new THREE.BoxGeometry(0.6, 0.04, 0.16), c, 0, 0.32, -0.2); put(new THREE.CylinderGeometry(0.03, 0.04, 1.7, 5), d, 0, 1.0, 0.15);
    put(new THREE.CylinderGeometry(0.07, 0.07, 1.0, 6), '#efe6d2', 0, 1.35, -0.02, { rx: 1.25 });
  },
  refuge(k) {
    for (let i = 0; i < 5; i++) { k.box(1.7, 0.21, 0.16, i % 2 ? STONE : STONE_D, 0, i * 0.2, -0.75); k.box(0.16, 0.21, 1.6, i % 2 ? STONE_D : STONE, -0.8, i * 0.2, 0); k.box(0.16, 0.21, 1.6, i % 2 ? STONE : STONE_D, 0.8, i * 0.2, 0); k.box(1.7, 0.21, 0.16, i % 2 ? STONE_D : STONE, 0, i * 0.2, 0.75); }
    k.gable(1.7, 1.75, 0.6, '#6f6253', 1.0, { courses: 4, endColor: '#7f6a52', overhang: 0.2 });
    k.box(0.4, 0.75, 0.05, '#a2452f', 0, 0, 0.85); k.glow(new THREE.BoxGeometry(0.22, 0.2, 0.04), '#ffc46b', 0.5, 0.62, 0.85);
    for (let i = 0; i < 6; i++) k.cyl(0.07, 0.07, 0.5, barkOf('spruce'), 1.05, 0.02 + Math.floor(i / 3) * 0.13, -0.3 + (i % 3) * 0.15, { rx: Math.PI / 2 });
  },
  ruinMill(k) {
    for (let i = 0; i < 9; i++) k.box(0.42, 0.25 + (i % 3) * 0.14, 0.36, i % 2 ? STONE : STONE_D, -0.9 + (i % 5) * 0.42, 0, i < 5 ? 0.7 : -0.8);
    k.box(0.36, 0.9, 1.5, STONE_D, -0.95, 0, -0.05); k.box(1.5, 0.1, 0.12, '#5d4f42', -0.1, 0.45, 0, { rz: 0.35 });
    const w = k.add(new THREE.TorusGeometry(0.75, 0.06, 5, 14), mat('#5d4f42'), 0.35, 0.62, -0.25, { rx: -0.3 });
    for (let i = 0; i < 4; i++) k.add(new THREE.BoxGeometry(1.45, 0.06, 0.07), mat('#4f4339'), 0.35, 0.62, -0.25, { rx: -0.3, rz: i * Math.PI / 4 });
    w.castShadow = true;
    for (let i = 0; i < 6; i++) k.add(new THREE.IcosahedronGeometry(0.13, 0), mat(MOSS), Math.cos(i * 1.9) * 0.95, 0.15 + (i % 2) * 0.2, Math.sin(i * 1.9) * 0.8);
  },
  weaverHut(k) {
    const wood = woodOf('willow'), dark = shade(wood, -0.28), straw = '#b7a45e';
    k.box(1.7, 0.12, 1.5, dark, 0, 0.1, -0.1); for (const x of [-0.75, 0.75]) for (const z of [-0.75, 0.5]) k.cyl(0.06, 0.06, 0.4, dark, x, -0.25, z);
    // Woven walls: withies in and out of the stakes.
    for (let i = 0; i < 8; i++) { const y = 0.22 + i * 0.11, c = i % 2 ? wood : shade(wood, -0.09); k.box(1.52, 0.1, 0.07, c, 0, y, -0.78); k.box(0.07, 0.1, 1.24, c, -0.74, y, -0.15); k.box(0.07, 0.1, 1.24, c, 0.74, y, -0.15); if (i < 7) for (const s of [-1, 1]) k.box(0.5, 0.1, 0.07, c, s * 0.5, y, 0.45); }
    for (let i = 0; i < 6; i++) { k.cyl(0.035, 0.035, 1, dark, -0.7 + i * 0.28, 0.2, -0.82); }
    for (const x of [-0.76, -0.25, 0.25, 0.76]) k.cyl(0.04, 0.04, 1, dark, x, 0.2, 0.47);
    k.gable(1.6, 1.5, 0.75, straw, 1.1, { courses: 5, endColor: shade(wood, -0.05), overhang: 0.24, overhangZ: 0.4, z: -0.15, thick: 0.13 });
    k.glow(new THREE.BoxGeometry(0.2, 0.2, 0.03), '#ffc46b', 0.5, 0.62, 0.495);
    for (let i = 0; i < 9; i++) k.cyl(0.014, 0.02, 1.05, i % 2 ? '#8f9f55' : '#a88b5a', 0.95 + (i % 3) * 0.05, 0, -0.55 + i * 0.09, { rz: 0.16, seg: 4 }); // withies in soak
    k.box(0.28, 0.16, 0.95, dark, 1.02, 0, -0.2);
    for (const [x, z, s] of [[-0.55, 0.85, 1], [-0.2, 0.98, 0.75], [-0.75, 1.1, 0.7]]) { k.cyl(0.15 * s, 0.11 * s, 0.17 * s, '#c99a5b', x, 0, z, { seg: 9 }); k.cyl(0.16 * s, 0.16 * s, 0.03 * s, '#a87a42', x, 0.16 * s, z, { seg: 9 }); k.add(new THREE.TorusGeometry(0.12 * s, 0.014, 4, 10, Math.PI), mat('#a87a42'), x, 0.18 * s, z); }
  },
  grandmotherWillow(k) {
    const tree = new THREE.Mesh(treeGeometry('willow', 1, 3), treeMaterial);
    tree.scale.set(2.5, 2.05, 2.5); tree.castShadow = true; tree.receiveShadow = true; k.group.add(tree);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; k.cyl(0.07, 0.17, 0.8, '#7a6d58', Math.cos(a) * 0.62, -0.08, Math.sin(a) * 0.62, { rz: -Math.cos(a) * 1.25, rx: Math.sin(a) * 1.25 }); }
    k.box(0.14, 0.22, 0.04, '#a2452f', 0.05, 0.02, 0.6); k.add(new THREE.SphereGeometry(0.014, 5, 4), mat('#e9c24a'), 0.09, 0.13, 0.625);
    k.sway = true;
  },
  heronHide(k) {
    const w = '#8a7658', d = '#64543f';
    for (const x of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) k.cyl(0.055, 0.07, 1.15, d, x, -0.1, z);
    for (const z of [-0.45, 0.45]) k.box(1.1, 0.06, 0.05, d, 0, 0.45, z, { rz: z * 1.1 });
    k.box(1.25, 0.08, 1.15, w, 0, 1.0, 0);
    for (let i = 0; i < 6; i++) { if (i !== 3) k.box(1.15, 0.11, 0.05, i % 2 ? w : shade(w, -0.05), 0, 1.08 + i * 0.115, 0.5); for (const x of [-0.56, 0.56]) k.box(0.05, 0.11, 1.0, i % 2 ? w : shade(w, -0.05), x, 1.08 + i * 0.115, 0); }
    k.box(1.4, 0.07, 1.35, '#7d8a4f', 0, 1.82, 0, { rx: 0.13 });
    for (let i = 0; i < 6; i++) k.box(0.34, 0.035, 0.05, d, 0, 0.12 + i * 0.16, -0.62 + i * 0.012);
    for (const x of [-0.18, 0.18]) k.box(0.04, 1.15, 0.04, d, x, 0, -0.6);
    for (let i = 0; i < 9; i++) k.cone(0.022, 0.5 + (i % 3) * 0.12, i % 2 ? '#7b8a4a' : '#93a357', Math.cos(i * 0.7) * 0.85, 0, Math.sin(i * 0.7) * 0.85 + 0.1, { seg: 4 });
  },
  ringStones(k) {
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.2, h = 0.45 + ((i * 5) % 4) * 0.14; k.box(0.26, h, 0.18, i % 2 ? STONE : STONE_D, Math.cos(a) * 1.3, -0.06, Math.sin(a) * 1.3, { ry: -a, rz: ((i % 3) - 1) * 0.09 }); if (i % 3 === 0) k.add(new THREE.IcosahedronGeometry(0.09, 0), mat(MOSS), Math.cos(a) * 1.3, h - 0.06, Math.sin(a) * 1.3, { sy: 0.5 }); }
    for (let i = 0; i < 16; i++) k.add(new THREE.CircleGeometry(0.03, 4), mat(i % 2 ? '#f6c3d0' : '#fbe6ec'), Math.cos(i * 2.4) * (0.2 + i * 0.06), 0.045, Math.sin(i * 2.4) * (0.2 + i * 0.06), { rx: -Math.PI / 2, shadow: false });
  },
  wicker_goose(k) {
    const c = '#c99a5b', d = '#a87a42', w = '#d9b277';
    k.add(new THREE.SphereGeometry(0.27, 9, 7), mat(c), 0, 0.27, -0.04, { sx: 0.85, sy: 0.8, sz: 1.25 });
    for (let i = 0; i < 4; i++) k.add(new THREE.TorusGeometry(0.235 - Math.abs(i - 1.5) * 0.03, 0.015, 3, 11), mat(i % 2 ? d : w), 0, 0.27, -0.22 + i * 0.12, { sy: 0.92, shadow: false });
    k.cyl(0.05, 0.08, 0.42, w, 0, 0.36, 0.27, { rx: 0.12 }); k.cyl(0.06, 0.06, 0.02, d, 0, 0.5, 0.28, {}); k.add(new THREE.SphereGeometry(0.075, 8, 6), mat(w), 0, 0.82, 0.32); k.cone(0.03, 0.12, '#d99a2b', 0, 0.75, 0.42, { rx: Math.PI / 2, seg: 5 });
    for (const s of [-1, 1]) k.add(new THREE.SphereGeometry(0.012, 5, 4), mat('#2e2620'), s * 0.05, 0.84, 0.365, { shadow: false });
    k.cone(0.09, 0.22, c, 0, 0.24, -0.42, { rx: -1.9, seg: 5 });
    for (let i = 0; i < 9; i++) { const x = Math.cos(i * 2.4) * 0.13, z = -0.08 + Math.sin(i * 2.4) * 0.17, y = 0.52 + (i % 3) * 0.04; k.add(new THREE.IcosahedronGeometry(0.05, 0), mat('#6a9048'), x, y - 0.05, z); k.add(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 7), mat('#fbf7f2'), x, y + 0.01, z); k.add(new THREE.SphereGeometry(0.014, 5, 4), mat('#f2c53c'), x, y + 0.02, z); }
  },
  wattle(k, m, { arms = LEVEL } = {}) {
    const c = '#b08a55', d = '#8a6a3f', w = '#c7a26b';
    k.cyl(0.03, 0.035, 0.66, d, 0, -0.03, 0, { seg: 5 });
    for (const [x, z, up] of arms) {
      for (const r of [0.25, 0.5]) k.cyl(0.024, 0.028, r === 0.5 ? 0.6 : 0.63, d, x * r * 0.98, -0.03 + up * r * 2, z * r * 0.98, { seg: 5 });
      for (let i = 0; i < 9; i++) for (const j of [0, 1]) { const o = ((i + j) % 2 ? 1 : -1) * 0.026; k.add(slat(x, z, up / 2, 0.045, 0.022, 0.25), mat((i + j) % 3 ? c : w), x * 0.25 * j + z * o, 0.072 + i * 0.054 + up * 0.5 * j, z * 0.25 * j + x * o); }
    }
  },
  arbour(k, m) {
    const seat = plankOf(m), rod = '#8f9f55', dark = '#7a6d42', leaf = '#93b04f';
    for (let i = 0; i < 5; i++) { const z = -0.38 + i * 0.17; k.add(new THREE.TorusGeometry(0.44, 0.022, 4, 12, Math.PI), mat(i % 2 ? dark : rod), 0, 0.68, z); for (const s of [-1, 1]) k.cyl(0.022, 0.028, 0.7, i % 2 ? dark : rod, s * 0.44, 0, z, { seg: 5 }); }
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * Math.PI; k.box(0.03, 0.03, 0.72, dark, Math.cos(a) * 0.44, 0.665 + Math.sin(a) * 0.44, -0.04); }
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.box(0.025, 0.025, 0.72, i % 2 ? rod : dark, s * 0.44, 0.12 + i * 0.16, -0.04);
    for (let i = 0; i < 7; i++) k.cyl(0.016, 0.02, 0.75 + Math.sin((i + 1) / 8 * Math.PI) * 0.38, i % 2 ? rod : dark, -0.36 + i * 0.12, 0, -0.38, { seg: 4 });
    for (let i = 0; i < 30; i++) { const a = (i * 0.618 % 1) * Math.PI, z = -0.4 + (i * 0.37 % 1) * 0.74; k.add(new THREE.IcosahedronGeometry(0.07 + (i % 3) * 0.018, 0), mat(i % 2 ? leaf : shade(leaf, -0.08)), Math.cos(a) * 0.47, 0.68 + Math.sin(a) * 0.47, z, { sy: 0.7 }); }
    for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1; k.cone(0.05, 0.4 + (i % 3) * 0.1, i % 3 ? leaf : shade(leaf, 0.05), s * 0.49, 0.36, -0.36 + i * 0.095, { rx: Math.PI, seg: 5 }); }
    k.box(0.74, 0.05, 0.3, seat, 0, 0.3, -0.14); k.box(0.74, 0.05, 0.05, shade(seat, -0.1), 0, 0.25, 0.0); for (const s of [-1, 1]) k.box(0.05, 0.27, 0.24, shade(seat, -0.14), s * 0.32, 0.03, -0.14);
  },
  stilt_house(k, m) {
    const wall = plankOf(m), post = shade(woodOf('oak'), -0.2), roof = '#8a9a55', trim = '#efe6d2';
    // The deck reaches out in front over the water, on long legs.
    k.box(1.9, 0.1, 2.5, shade(wall, -0.12), 0, 0.42, 0.3);
    for (let i = 0; i < 12; i++) k.box(1.9, 0.02, 0.03, shade(wall, -0.24), 0, 0.515, -0.85 + i * 0.21, { shadow: false });
    for (const x of [-0.85, 0.85]) for (const [z, len] of [[-0.85, 0.7], [0.4, 0.9], [1.45, 1.6]]) k.cyl(0.07, 0.08, len, post, x, 0.45 - len, z);
    for (let i = 0; i < 9; i++) k.box(1.56, 0.13, 1.3, shade(wall, i % 2 ? -0.03 : 0.03), 0, 0.52 + i * 0.13, -0.25);
    for (const x of [-0.79, 0.79]) for (const z of [-0.91, 0.41]) k.box(0.1, 1.2, 0.1, post, x, 0.52, z);
    k.gable(1.6, 1.35, 0.95, roof, 1.68, { courses: 6, endColor: wall, overhang: 0.3, overhangZ: 0.55, z: -0.25, thick: 0.13 });
    k.box(0.4, 0.82, 0.05, '#5b8a96', -0.38, 0.52, 0.42); k.add(new THREE.SphereGeometry(0.025, 6, 5), mat('#e9c24a'), -0.24, 0.93, 0.46);
    for (const [x, y, z, w, d] of [[0.33, 1.1, 0.42, 0.42, 0.04], [0.8, 1.1, -0.3, 0.04, 0.42], [-0.8, 1.1, -0.3, 0.04, 0.42], [0, 2.0, 0.44, 0.26, 0.04]]) { k.glow(new THREE.BoxGeometry(w, 0.36, d), '#ffc873', x, y, z); const side = d > w; k.box(side ? 0.05 : w + 0.1, 0.05, side ? d + 0.1 : 0.05, trim, x, y - 0.23, z); k.box(side ? 0.05 : w + 0.1, 0.05, side ? d + 0.1 : 0.05, trim, x, y + 0.18, z); k.box(side ? 0.05 : 0.03, 0.36, side ? 0.03 : 0.05, trim, x, y - 0.18, z); }
    // Railing, a stool, a rod and a lantern
    for (let i = 0; i < 7; i++) if (i !== 3) k.box(0.05, 0.36, 0.05, post, -0.9 + i * 0.3, 0.52, 1.5); for (const s of [-1, 1]) { k.box(0.68, 0.05, 0.06, post, s * 0.58, 0.88, 1.5); k.box(0.05, 0.05, 1.05, post, s * 0.92, 0.88, 1.0); k.box(0.05, 0.36, 0.05, post, s * 0.92, 0.52, 0.95); }
    k.cyl(0.12, 0.12, 0.05, wall, 0.45, 0.76, 1.1, { seg: 8 }); for (let i = 0; i < 3; i++) k.cyl(0.02, 0.02, 0.25, post, 0.45 + Math.cos(i * 2.1) * 0.08, 0.52, 1.1 + Math.sin(i * 2.1) * 0.08, { seg: 4 });
    k.cyl(0.008, 0.014, 1.3, '#a88b5a', 0.72, 0.55, 1.55, { rx: 0.75, seg: 4 });
    k.glow(new THREE.BoxGeometry(0.11, 0.15, 0.11), '#ffc46b', -0.9, 1.06, 1.5); k.box(0.14, 0.03, 0.14, IRON, -0.9, 1.13, 1.5);
    k.box(0.22, 0.75, 0.22, STONE, 0.45, 2.1, -0.6); k.lightAt = [0, 1.2, 0.95]; k.chimney = [0.45, 2.95, -0.6];
  },
  // The tongue of a glacier: broad steps of old ice under snow, higher towards
  // the mountain (-x), split by blue cracks and broken off steeply in front.
  glacier(k) {
    const block = (w, h, d, c, x, z, ry, snow = true) => {
      const g = new THREE.CylinderGeometry(0.62, 0.74, h, 6, 1).rotateY(Math.PI / 6); g.scale(w, 1, d);
      k.add(g, mat(c, { rough: 0.35, emissive: '#3f86ad', emissiveIntensity: 0.12 }), x, h / 2 - 0.15, z, { ry });
      if (snow) k.add(new THREE.CylinderGeometry(0.56, 0.65, 0.12, 6).rotateY(Math.PI / 6).scale(w, 1, d), mat('#f3f8fb'), x, h - 0.12, z, { ry });
    };
    const ICE = ['#9fcfe6', '#86bfdc', '#b7dcec'];
    for (const [w, h, d, c, x, z, ry] of [[1.5, 1.75, 1.3, 1, -1.15, -0.75, 0.2], [1.4, 1.5, 1.2, 0, -1.2, 0.75, -0.3], [1.15, 1.2, 1.1, 2, 0.0, -0.95, 0.5], [1.2, 1.05, 1.1, 1, 0.05, 0.25, -0.1], [1.0, 0.85, 0.95, 0, -0.1, 1.3, 0.4], [0.85, 0.65, 0.8, 1, 1.0, -0.5, 0.1], [0.75, 0.5, 0.7, 2, 0.95, 0.65, -0.4]]) block(w, h, d, ICE[c], x, z, ry);
    for (const [w, h, x, z, ry] of [[0.3, 0.35, 1.65, 0.1, 0.3], [0.22, 0.28, 1.55, -1.05, 0.8], [0.25, 0.3, 1.35, 1.35, 1.2]]) block(w, h, w, ICE[2], x, z, ry, false);
    for (const [r, x, z] of [[0.22, 1.75, 0.75], [0.17, 1.9, -0.55], [0.26, 0.7, -1.75], [0.24, 0.55, 1.95]]) k.rock(r, x, -0.02, z, x > 1 ? STONE : STONE_D);
    k.glow(new THREE.IcosahedronGeometry(0.2, 0), '#8fd0f0', 0.55, 0.3, -0.25);
    k.mist = [1.5, 0.15, 0.2];
  },
  highCairn(k) {
    for (let i = 0; i < 9; i++) k.box(0.95 - i * 0.09, 0.2, 0.85 - i * 0.075, i % 2 ? STONE : STONE_D, Math.sin(i * 2) * 0.04, i * 0.19, Math.cos(i * 3) * 0.04, { ry: i * 0.7 });
    k.cyl(0.03, 0.03, 0.8, '#6b5a45', 0.05, 1.65, 0); for (let i = 0; i < 3; i++) k.box(0.02, 0.12, 0.2, ['#c2452f', '#e9c24a', '#3f77a8'][i], 0.05, 2.2 - i * 0.16, 0.12);
    for (let i = 0; i < 5; i++) k.rock(0.16, Math.cos(i * 1.3) * 0.85, 0, Math.sin(i * 1.3) * 0.8, STONE);
  },
  lookout(k) {
    k.rock(0.7, 0, 0, 0, STONE); k.rock(0.5, 0.7, 0, 0.4, STONE_D); k.rock(0.45, -0.5, 0.1, 0.6, STONE); k.rock(0.35, 0.3, 0.75, -0.2, STONE_D);
    for (let i = 0; i < 4; i++) k.add(new THREE.IcosahedronGeometry(0.12, 0), mat('#b8b37a'), Math.cos(i * 1.7) * 0.5, 0.75 + (i % 2) * 0.2, Math.sin(i * 1.7) * 0.4);
  },
  pool(k) {
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; k.rock(0.14 + (i % 3) * 0.05, 2.5 + Math.cos(a) * 1.9, -0.1, 0.5 + Math.sin(a) * 1.9, i % 2 ? STONE : STONE_D); }
    for (let i = 0; i < 6; i++) k.add(new THREE.CircleGeometry(0.16, 8), mat('#5f8a4a'), 2.2 + Math.cos(i * 1.4) * 0.9, 0.0, 0.6 + Math.sin(i * 1.4) * 0.7, { rx: -Math.PI / 2, shadow: false });
    for (let i = 0; i < 5; i++) k.glow(new THREE.IcosahedronGeometry(0.06, 0), '#bdf5ea', 0.4 + Math.cos(i * 1.3) * 0.5, 0.2, Math.sin(i * 1.3) * 0.5);
  },
};

// Masterworks set out on plinths in the Moon Pavilion: one small model each.
const MASTERWORK_MODELS = {
  fiddle: (k, w, x, y, z) => {
    k.add(new THREE.SphereGeometry(0.08, 8, 6), mat(w), x, y + 0.09, z, { sz: 0.4 }); k.add(new THREE.SphereGeometry(0.065, 8, 6), mat(w), x, y + 0.2, z, { sz: 0.4 });
    k.box(0.025, 0.2, 0.025, shade(w, -0.3), x, y + 0.24, z); k.box(0.05, 0.03, 0.03, shade(w, -0.35), x, y + 0.42, z);
  },
  fox: (k, w, x, y, z) => {
    k.add(new THREE.SphereGeometry(0.1, 8, 6), mat(w), x, y + 0.09, z, { sx: 1.4, sy: 0.85 });
    k.add(new THREE.SphereGeometry(0.065, 8, 6), mat(w), x + 0.12, y + 0.16, z);
    k.cone(0.03, 0.07, w, x + 0.1, y + 0.2, z - 0.03, {}); k.cone(0.03, 0.07, w, x + 0.1, y + 0.2, z + 0.03, {});
    k.cone(0.04, 0.16, w, x - 0.16, y + 0.06, z, { rz: Math.PI / 2.4 });
  },
  cradle: (k, w, x, y, z) => { k.add(new THREE.SphereGeometry(0.14, 9, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(w, { side: 'double' }), x, y + 0.15, z, { sx: 1.1, sz: 0.75 }); k.add(new THREE.TorusGeometry(0.14, 0.014, 4, 12), mat(shade(w, -0.2)), x, y + 0.15, z, { rx: Math.PI / 2, sx: 1.1, sy: 0.75 }); for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(0.13, 0.012, 4, 8, Math.PI * 0.7), mat(shade(w, -0.3)), x + s * 0.09, y + 0.14, z, { ry: Math.PI / 2, rx: Math.PI * 1.15 }); },
  bowl: (k, w, x, y, z) => { k.cyl(0.14, 0.08, 0.09, w, x, y, z, { seg: 12 }); k.cyl(0.12, 0.12, 0.01, shade(w, -0.12), x, y + 0.085, z, { seg: 12, shadow: false }); },
  chest: (k, w, x, y, z) => { k.box(0.24, 0.13, 0.15, w, x, y, z); k.cyl(0.075, 0.075, 0.24, shade(w, -0.06), x, y + 0.13, z, { rz: Math.PI / 2, seg: 8 }); },
  box: (k, w, x, y, z) => { k.box(0.18, 0.11, 0.13, w, x, y, z); k.box(0.2, 0.025, 0.15, shade(w, -0.1), x, y + 0.11, z); },
  crown: (k, w, x, y, z) => {
    k.cyl(0.1, 0.1, 0.05, w, x, y, z, { seg: 10 });
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; k.cone(0.025, 0.09, w, x + Math.cos(a) * 0.09, y + 0.05, z + Math.sin(a) * 0.09, { seg: 4 }); }
    k.glow(new THREE.OctahedronGeometry(0.03, 0), '#cffaf2', x, y + 0.12, z);
  },
};

// Smaller things that can be set out on tables and shelves (systems/shelf.js).
const petals = (k, color, x, y, z, n, r, s) => { for (let i = 0; i < n; i++) { const a = i * 2.4, d = r * Math.sqrt((i + 0.5) / n); k.add(new THREE.IcosahedronGeometry(s, 0), mat(color), x + Math.cos(a) * d, y + (i % 3) * s * 0.6, z + Math.sin(a) * d); } };
const bowlOf = (k, x, y, z) => k.cyl(0.13, 0.08, 0.08, '#c8a36a', x, y, z, { seg: 10 });
const wreath = (leaf, dots) => (k, w, x, y, z) => {
  // Leaning back a little on a small stand.
  k.box(0.1, 0.03, 0.12, '#7a5a40', x, y, z); k.add(new THREE.TorusGeometry(0.13, 0.04, 5, 12), mat(leaf), x, y + 0.17, z, { rx: -0.15 });
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; k.add(new THREE.IcosahedronGeometry(0.03, 0), mat(dots), x + Math.cos(a) * 0.13, y + 0.17 + Math.sin(a) * 0.13, z + 0.035); }
};
const THINGS = {
  nuts: (k, w, x, y, z, c) => { bowlOf(k, x, y, z); petals(k, c, x, y + 0.08, z, 9, 0.09, 0.03); },
  soup: (k, w, x, y, z, c) => { bowlOf(k, x, y, z); k.cyl(0.115, 0.115, 0.01, c, x, y + 0.075, z, { seg: 10, shadow: false }); k.box(0.02, 0.02, 0.2, '#8a5a34', x + 0.08, y + 0.1, z, { rx: 0.35, ry: 0.6 }); },
  cup: (k, w, x, y, z, c) => { k.cyl(0.075, 0.06, 0.12, '#e9dfc8', x, y, z, { seg: 9 }); k.cyl(0.062, 0.062, 0.01, c, x, y + 0.115, z, { seg: 9, shadow: false }); k.add(new THREE.TorusGeometry(0.035, 0.012, 4, 8), mat('#e9dfc8'), x + 0.085, y + 0.06, z); },
  jar: (k, w, x, y, z, c) => { k.cyl(0.075, 0.08, 0.13, c, x, y, z, { seg: 9 }); k.cyl(0.06, 0.075, 0.03, c, x, y + 0.13, z, { seg: 9 }); k.cyl(0.085, 0.09, 0.035, '#efe6d2', x, y + 0.155, z, { seg: 9 }); },
  pie: (k, w, x, y, z, c) => {
    k.cyl(0.17, 0.13, 0.07, '#c98d4c', x, y, z, { seg: 14 }); k.cyl(0.145, 0.145, 0.012, c, x, y + 0.066, z, { seg: 14, shadow: false });
    for (const s of [-0.07, 0, 0.07]) { const l = 0.29 - Math.abs(s) * 0.9; k.box(l, 0.012, 0.024, '#e0ad68', x, y + 0.078, z + s, { shadow: false }); k.box(0.024, 0.012, l, '#e0ad68', x + s, y + 0.08, z, { shadow: false }); }
  },
  ...MASTERWORK_MODELS,
  owl: (k, w, x, y, z) => {
    k.add(new THREE.SphereGeometry(0.09, 8, 6), mat(w), x, y + 0.1, z, { sy: 1.2 }); k.add(new THREE.SphereGeometry(0.075, 8, 6), mat(shade(w, -0.05)), x, y + 0.23, z);
    for (const s of [-1, 1]) { k.add(new THREE.SphereGeometry(0.022, 6, 5), mat('#2e2620'), x + s * 0.03, y + 0.24, z + 0.065); k.cone(0.02, 0.05, shade(w, -0.12), x + s * 0.045, y + 0.28, z, { seg: 4 }); }
    k.cone(0.014, 0.03, '#d99a2b', x, y + 0.2, z + 0.075, { seg: 4, rx: 1.8 });
  },
  chime: (k, w, x, y, z) => { for (const s of [-0.13, 0.13]) k.box(0.02, 0.32, 0.02, shade(w, -0.2), x + s, y, z); k.box(0.3, 0.02, 0.03, shade(w, -0.2), x, y + 0.31, z); for (let i = 0; i < 5; i++) k.cyl(0.014, 0.014, 0.2 - i * 0.022, w, x - 0.08 + i * 0.04, y + 0.09 + i * 0.022, z); },
  wicker: (k, w, x, y, z) => { k.cyl(0.13, 0.09, 0.14, '#c99a5b', x, y, z, { seg: 9 }); k.cyl(0.14, 0.14, 0.025, '#a87a42', x, y + 0.13, z, { seg: 9 }); k.cyl(0.115, 0.108, 0.02, '#a87a42', x, y + 0.06, z, { seg: 9 }); k.add(new THREE.TorusGeometry(0.11, 0.013, 4, 10, Math.PI), mat('#a87a42'), x, y + 0.15, z); },
  basket: (k, w, x, y, z) => { k.cyl(0.12, 0.09, 0.12, '#9a7450', x, y, z, { seg: 9 }); k.cyl(0.13, 0.13, 0.02, '#7a5a40', x, y + 0.11, z, { seg: 9 }); k.add(new THREE.TorusGeometry(0.1, 0.012, 4, 10, Math.PI), mat('#7a5a40'), x, y + 0.12, z); },
  wreath_spring: wreath('#7f9f5a', '#fbf7f2'), wreath_summer: wreath('#5c8a4a', '#3d5a9e'), wreath_autumn: wreath('#c2452f', '#f2a71e'), wreath_winter: wreath('#3f6b57', '#5a6fa8'),
  anemone: (k, w, x, y, z) => { k.cyl(0.04, 0.055, 0.13, '#6d8ea0', x, y, z, { seg: 8 }); petals(k, '#fbf7f2', x, y + 0.2, z, 6, 0.08, 0.034); petals(k, '#5f8a48', x, y + 0.15, z, 5, 0.06, 0.03); },
  juniper: (k, w, x, y, z) => { k.cyl(0.04, 0.055, 0.13, '#b5674a', x, y, z, { seg: 8 }); for (let i = 0; i < 4; i++) k.cone(0.035, 0.22, '#4d7a62', x + Math.cos(i * 1.6) * 0.03, y + 0.1, z + Math.sin(i * 1.6) * 0.03, { seg: 5, rz: Math.cos(i * 1.6) * -0.35, rx: Math.sin(i * 1.6) * 0.35 }); },
  blueberry: (k, w, x, y, z) => { bowlOf(k, x, y, z); petals(k, '#3d5a9e', x, y + 0.08, z, 11, 0.1, 0.028); },
  chanterelle: (k, w, x, y, z) => { bowlOf(k, x, y, z); petals(k, '#f2a71e', x, y + 0.08, z, 8, 0.09, 0.04); },
};
// Whittled animals: a few cuts each, on a sliver of a base, all facing +x.
const blob = (k, w, r, x, y, z, sx = 1, sy = 1, sz = 1, o = {}) => k.add(new THREE.IcosahedronGeometry(r, 1), mat(w), x, y, z, { sx, sy, sz, ...o });
const eyes = (k, x, y, z, d) => { for (const s of [-1, 1]) k.add(new THREE.IcosahedronGeometry(0.009, 0), mat('#3a2c22'), x, y, z + s * d, { shadow: false }); };
const stood = (make) => (k, w, x, y, z) => {
  const n = k.group.children.length, S = 1.35;
  k.box(0.24, 0.018, 0.13, shade(w, -0.16), x, y, z); make(k, w, x, y + 0.018, z, shade(w, -0.09));
  for (const m of k.group.children.slice(n)) { m.position.set(x + (m.position.x - x) * S, y + (m.position.y - y) * S, z + (m.position.z - z) * S); m.scale.multiplyScalar(S); }
};
const legs = (k, w, x, y, z, h, dx, dz) => { for (const a of [-1, 1]) for (const b of [-1, 1]) k.cyl(0.012, 0.01, h, w, x + a * dx, y, z + b * dz, { seg: 5 }); };
Object.assign(THINGS, {
  w_robin: stood((k, w, x, y, z, d) => { blob(k, w, 0.075, x, y + 0.075, z, 1.1, 1, 0.9); blob(k, w, 0.048, x + 0.055, y + 0.15, z); k.cone(0.014, 0.04, d, x + 0.115, y + 0.13, z, { rz: -Math.PI / 2, seg: 4 }); k.box(0.09, 0.014, 0.04, d, x - 0.1, y + 0.07, z, { rz: -0.35 }); eyes(k, x + 0.085, y + 0.165, z, 0.034); }),
  w_deer: stood((k, w, x, y, z, d) => { legs(k, w, x, y, z, 0.1, 0.055, 0.025); blob(k, w, 0.06, x, y + 0.125, z, 1.45, 0.85, 0.75); k.cyl(0.018, 0.028, 0.1, w, x + 0.085, y + 0.13, z, { rz: -0.45 }); blob(k, w, 0.032, x + 0.12, y + 0.235, z, 1.4, 0.9, 0.8); for (const s of [-1, 1]) { k.cyl(0.004, 0.007, 0.08, d, x + 0.105, y + 0.25, z + s * 0.022, { rx: s * 0.4, seg: 4 }); k.cyl(0.003, 0.005, 0.04, d, x + 0.12, y + 0.285, z + s * 0.035, { rz: -0.8, seg: 4 }); } eyes(k, x + 0.135, y + 0.245, z, 0.022); }),
  w_fox: stood((k, w, x, y, z, d) => { legs(k, d, x, y, z, 0.07, 0.05, 0.024); blob(k, w, 0.055, x, y + 0.095, z, 1.4, 0.8, 0.75); blob(k, w, 0.042, x + 0.09, y + 0.14, z); k.cone(0.022, 0.06, w, x + 0.14, y + 0.1, z, { rz: -Math.PI / 2, seg: 5 }); for (const s of [-1, 1]) k.cone(0.015, 0.045, d, x + 0.08, y + 0.165, z + s * 0.024, { seg: 4 }); blob(k, d, 0.035, x - 0.115, y + 0.1, z, 1.8, 0.85, 0.85, { rz: -0.5 }); eyes(k, x + 0.12, y + 0.15, z, 0.026); }),
  w_hare: stood((k, w, x, y, z, d) => { blob(k, w, 0.065, x - 0.02, y + 0.065, z, 1.25, 1, 0.8); blob(k, w, 0.04, x + 0.065, y + 0.13, z, 1.15, 1, 0.9); for (const s of [-1, 1]) k.box(0.02, s > 0 ? 0.1 : 0.085, 0.012, d, x + 0.045, y + 0.155, z + s * 0.018, { rz: 0.22, rx: s * 0.1 }); blob(k, d, 0.02, x - 0.105, y + 0.06, z); eyes(k, x + 0.09, y + 0.14, z, 0.031); }),
  w_hedgehog: stood((k, w, x, y, z, d) => { blob(k, w, 0.07, x, y + 0.05, z, 1.2, 0.85, 0.95); k.cone(0.03, 0.07, w, x + 0.095, y + 0.005, z, { rz: -Math.PI / 2, seg: 6 }); for (let i = 0; i < 22; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.5) / 22); k.cone(0.01, 0.045, d, x - 0.015 + Math.cos(a) * r * 0.07, y + 0.05 + Math.sqrt(1 - r * r * 0.85) * 0.055, z + Math.sin(a) * r * 0.055, { rz: -Math.cos(a) * r * 1.1, rx: Math.sin(a) * r * 1.1, seg: 4, shadow: false }); } eyes(k, x + 0.09, y + 0.055, z, 0.022); }),
  w_snail: stood((k, w, x, y, z, d) => { k.box(0.2, 0.025, 0.045, w, x + 0.005, y, z); k.cyl(0.066, 0.066, 0.05, d, x - 0.02, y + 0.06, z, { rx: Math.PI / 2, seg: 10 }); k.cyl(0.036, 0.036, 0.066, w, x - 0.015, y + 0.055, z, { rx: Math.PI / 2, seg: 9 }); k.cyl(0.018, 0.022, 0.08, w, x + 0.095, y + 0.01, z, { rz: -0.15 }); for (const s of [-1, 1]) k.cyl(0.004, 0.005, 0.045, d, x + 0.105, y + 0.09, z + s * 0.012, { rx: s * 0.35, seg: 4 }); }),
  w_heron: stood((k, w, x, y, z, d) => { k.cyl(0.006, 0.006, 0.12, d, x, y, z, { seg: 4 }); blob(k, w, 0.05, x - 0.01, y + 0.155, z, 1.6, 0.8, 0.8, { rz: 0.35 }); k.cyl(0.011, 0.018, 0.12, w, x + 0.065, y + 0.165, z, { rz: -0.1 }); blob(k, w, 0.024, x + 0.078, y + 0.295, z, 1.3, 1, 0.9); k.cone(0.009, 0.08, d, x + 0.14, y + 0.252, z, { rz: -Math.PI / 2, seg: 4 }); eyes(k, x + 0.09, y + 0.3, z, 0.019); }),
  w_swan: stood((k, w, x, y, z, d) => { blob(k, w, 0.065, x - 0.02, y + 0.05, z, 1.5, 0.8, 1); k.cone(0.025, 0.07, w, x - 0.125, y + 0.045, z, { rz: 0.9, seg: 5 }); k.cyl(0.015, 0.024, 0.09, w, x + 0.075, y + 0.055, z, { rz: 0.15 }); k.cyl(0.013, 0.015, 0.08, w, x + 0.078, y + 0.135, z, { rz: -0.25 }); blob(k, w, 0.023, x + 0.095, y + 0.215, z, 1.25, 1, 1); k.cone(0.011, 0.04, d, x + 0.135, y + 0.187, z, { rz: -Math.PI / 2 - 0.3, seg: 4 }); eyes(k, x + 0.106, y + 0.22, z, 0.02); }),
  w_otter: stood((k, w, x, y, z, d) => { blob(k, w, 0.05, x - 0.01, y + 0.045, z, 2, 0.85, 1); blob(k, w, 0.038, x + 0.105, y + 0.07, z); k.cone(0.022, 0.09, w, x - 0.135, y, z, { rz: Math.PI / 2, seg: 5 }); for (const s of [-1, 1]) k.cyl(0.008, 0.01, 0.04, d, x + 0.02, y + 0.075, z + s * 0.022, { rx: -s * 0.6, seg: 4 }); k.add(new THREE.IcosahedronGeometry(0.018, 0), mat('#8d8a80'), x + 0.02, y + 0.118, z); eyes(k, x + 0.12, y + 0.095, z, 0.018); }),
});
function setThing(k, id, x, y, z) { const it = ITEM_BY_ID[id]; if (it) THINGS[it.kind]?.(k, it.kind === 'fox' ? '#e0952f' : it.species ? woodOf(it.species) : '#c8a36a', x, y, z, it.color); }

// `items` = [{ kind, species }] in display order. Built once per change.
export function masterworkDisplay(items) {
  const k = new Kit();
  const n = Math.max(6, Math.min(8, items.length));
  items.slice(0, n).forEach((it, i) => {
    const a = i / n * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * 0.72, z = Math.sin(a) * 0.72;
    k.cyl(0.12, 0.14, 0.42, shade(woodOf('silverwood'), -0.04), x, 0.18, z, { seg: 6 });
    const w = it.kind === 'fox' ? '#e0952f' : woodOf(it.species);
    MASTERWORK_MODELS[it.kind]?.(k, w, x, 0.6, z);
  });
  return k.flatten();
}

// Several boxes that turn as one, baked into a single mesh.
function mergeWheel(group) {
  const geos = [];
  for (const o of [...group.children]) {
    o.updateMatrix();
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrix); g.deleteAttribute('uv');
    const n = g.attributes.position.count, c = o.material.color, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); geos.push(g); o.removeFromParent();
  }
  const m = new THREE.Mesh(mergeGeometries(geos, false), vertexColorMaterial); m.castShadow = true; m.receiveShadow = true;
  return m;
}

const TURNS = { ...TURNING_MODELS(vertexColorMaterial), ...LATHE_MODEL(vertexColorMaterial), ...LATHE_TOUCHES(vertexColorMaterial) };
export function buildModel(type, material, grade = 0, opts = {}) {
  const k = new Kit();
  GRADE = grade; GRADE_SP = material || 'pine';
  try { (MODELS[type] || TURNS[type] || TRADE_MODELS[type] || CAMP_MODELS[type] || STACK_MODELS[type] || OLD_MODELS[type] || HOME_MODELS[type] || TOUCH_MODELS[type] || POI_MODELS[type])(k, material || 'pine', opts); } finally { GRADE = 0; GRADE_SP = null; }
  if (grade === 2) k.lustre = true;
  return k.flatten();
}
