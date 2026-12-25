// The forester: a skinned figure (foresterModel.js) with procedural poses.
//
// Every frame a target pose is worked out for what the forester is doing, and
// the joints ease towards it, so any action blends into any other. Feet stay
// on the ground by themselves: the hips are lowered to where the lower foot
// just touches.
import * as THREE from 'three';
import { BONES, BONE_NAMES, BUILDS, THIGH, SHIN, HIP, foresterGeometry, toolGeometry } from './foresterModel.js';
import { lookOf } from '../data/look.js';

const uFill = { value: 0.1 };
// A little light of its own keeps the small figure readable in shade and at night.
function litMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.88, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uFill = uFill;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFill;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * uFill;');
  };
  m.customProgramCacheKey = () => 'forester';
  return m;
}
// Seen only where something stands in front of the forester: a soft dotted
// shape through trees and roofs. The view is orthographic, so moving the shape
// towards the camera changes nothing but its depth; that ignores grass and
// anything else within arm's reach.
function outlineMaterial() {
  const m = new THREE.MeshBasicMaterial({ color: '#fff1cf', depthFunc: THREE.GreaterDepth, depthWrite: false, fog: false, toneMapped: false });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nmvPosition.z += 0.9; gl_Position = projectionMatrix * mvPosition;');
    s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nvec2 q = floor(gl_FragCoord.xy); if (mod(q.x + q.y, 2.0) > 0.5) discard;');
  };
  m.customProgramCacheKey = () => 'forester-outline';
  return m;
}

const BED_Y = 0.36; // the forester's back, over the floor
const ZERO = () => ({ lie: 0, y: 0, z: 0, lean: 0, twist: 0, roll: 0, headX: 0, headY: 0, brow: 0,
  armRx: 0, armRz: 0, foreR: 0, handR: 0, armLx: 0, armLz: 0, foreL: 0,
  legR: 0, legL: 0, legZ: 0, shinR: 0, shinL: 0 });

export class Character {
  // `guest`: someone other than the player. No outline and no axe.
  constructor(settings, guest = false, simple = false) {
    this.simple = simple;
    this.group = new THREE.Group();
    this.group.scale.setScalar(1.3);
    this.bones = {};
    for (const n of BONE_NAMES) { this.bones[n] = new THREE.Bone(); this.bones[n].name = n; }
    for (const n of BONE_NAMES) {
      const [parent, x, y, z] = BONES[n], q = parent ? BONES[parent] : [0, 0, 0, 0];
      this.bones[n].position.set(x - q[1], y - q[2], z - q[3]);
      (parent ? this.bones[parent] : this.group).add(this.bones[n]);
    }
    // Bind while the figure stands at the origin, unscaled.
    this.group.scale.setScalar(1); this.group.updateMatrixWorld(true);
    this.look = lookOf(settings);
    const geo = foresterGeometry(this.look, simple);
    const skeleton = new THREE.Skeleton(BONE_NAMES.map((n) => this.bones[n]));
    this.mesh = new THREE.SkinnedMesh(geo, litMaterial());
    this.outline = new THREE.SkinnedMesh(geo, outlineMaterial());
    for (const m of [this.mesh, this.outline]) { m.frustumCulled = false; this.group.add(m); m.updateMatrixWorld(true); m.bind(skeleton); }
    this.size();
    this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    // The outline goes after the world and before the figure itself.
    this.outline.renderOrder = 1; this.mesh.renderOrder = 2;

    this.tool = new THREE.Mesh(toolGeometry('hatchet'), this.mesh.material);
    this.tool.castShadow = true; this.tool.renderOrder = 2;
    this.setTool('hatchet');
    this.holdTool(true);

    if (guest) { this.outline.visible = false; this.tool.visible = false; }

    // A log on the left shoulder, shown while carrying one home.
    this.log = new THREE.Group();
    this.logMat = new THREE.MeshStandardMaterial({ color: '#7c5238', roughness: 0.95, flatShading: true });
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.07, 0.72, 8), this.logMat);
    log.rotation.x = Math.PI / 2; log.castShadow = true; log.renderOrder = 2;
    this.log.add(log);
    this.log.position.set(0.185, 0.3, 0.02);
    this.log.visible = false;
    this.bones.chest.add(this.log);

    this.pose = ZERO();
    this.rest = null; this.packOff = false;
    this.walkPhase = 0; this.swing = -1; this.swingDur = 0.5; this.kind = 'chop';
    this.heading = 0; this.targetHeading = 0; this.moving = false; this.idleT = 0; this.cheer = 0; this.wave = 0; this.pace = 1; this.blink = 2;
  }

  setTool(id) {
    this.tool.geometry.dispose();
    this.tool.geometry = toolGeometry(id, this.look?.paint);
    this.motion = id === 'bow_saw' ? 'saw' : 'chop';
    this.toolId = id;
  }
  // The tool is in the right hand, or strapped to the backpack.
  holdTool(inHand) {
    // An instrument lies in the lap instead.
    if (this.playing && this.rest) inHand = this.rest === 'bench' ? 'lap' : 'knees';
    if (this.inHand === inHand) return;
    this.inHand = inHand;
    if (typeof inHand === 'string') { this.group.add(this.tool); this.tool.position.set(0, inHand === 'lap' ? 0.45 : 0.23, inHand === 'lap' ? 0.2 : 0.19); this.tool.rotation.set(0.18, 0, 0); return; }
    (inHand ? this.bones.handR : this.bones.pack).add(this.tool);
    if (inHand) { this.tool.position.set(0, -0.003, 0.012); this.tool.rotation.set(0, 0, 0); }
    else { this.tool.position.set(0.02, -0.09, -0.11); this.tool.rotation.set(-1.25, 0.12, 0.35); }
  }
  // The backpack comes off while sitting, and stands beside the forester.
  takeOffPack(off, bench) {
    if (this.packOff === off) return;
    this.packOff = off;
    const b = this.bones.pack;
    if (off) { this.group.add(b); b.position.set(bench ? -0.24 : -0.32, bench ? 0.345 : 0.09, bench ? 0.08 : 0.04); b.rotation.set(-0.08, -0.35, 0); } else {
      this.bones.chest.add(b); b.rotation.set(0, 0, 0);
      b.position.set(0, BONES.pack[2] - BONES.chest[2], BONES.pack[3]);
    }
  }

  // Show a log of this bark colour on the shoulder, or none.
  setCarry(color) {
    this.log.visible = !!color;
    if (color) this.logMat.color.set(color);
  }
  // Sit down ('bench' or 'fire') or get up (null).
  setRest(kind) { this.rest = kind; }

  size() { this.group.scale.setScalar(1.3 * (BUILDS[this.look.figure] ?? BUILDS.plain).tall); }
  setLook(settings) {
    const look = lookOf(settings);
    if (JSON.stringify(look) === JSON.stringify(this.look)) return;
    const repaint = this.look?.paint !== look.paint;
    this.look = look;
    if (repaint && this.toolId) this.setTool(this.toolId);
    this.size();
    this.mesh.geometry.dispose();
    this.mesh.geometry = this.outline.geometry = foresterGeometry(look, this.simple);
  }
  // 0 by day to 1 at night.
  setNight(k) { uFill.value = 0.1 + k * 0.16; }

  // `kind`: 'work' (the tool in hand), 'plant' (kneel and tend the ground) or
  // 'pin' (put a note up on a board).
  startSwing(duration, kind = 'work') { this.swing = 0; this.swingDur = duration; this.kind = kind; }

  // The pose to ease towards, and how fast.
  target(dt, reduced) {
    const p = ZERO(), carrying = this.log.visible;
    let rate = 12, grounded = true;
    if (this.swing >= 0) {
      const t = Math.min(1, this.swing);
      rate = this.motion === 'saw' ? 30 : 24;
      if (this.kind === 'plant') {
        const k = Math.sin(Math.min(1, t * 1.6) * Math.PI / 2) * (t > 0.8 ? (1 - t) / 0.2 : 1), pat = Math.sin(t * Math.PI * 6) * 0.12;
        Object.assign(p, { lean: 0.55 * k, headX: 0.15 * k, legR: -0.35 * k, shinR: 1.75 * k, legL: -1.6 * k, shinL: 1.6 * k,
          armRx: (-1.0 + pat) * k, foreR: -0.35 * k, armLx: (-1.0 - pat) * k, foreL: -0.35 * k });
        rate = 20;
      } else if (this.kind === 'pin') {
        // One hand holds the note up, the other presses the pin home, twice.
        const k = Math.min(1, t * 6, (1 - t) * 6), push = Math.max(0, Math.sin(t * Math.PI * 5)) * 0.16;
        Object.assign(p, { lean: 0.06 * k, headX: -0.12 * k, armLx: -1.75 * k, foreL: -0.45 * k, armLz: -0.22 * k, armRx: (-1.5 - push) * k, foreR: (-0.85 + push * 2) * k, armRz: 0.2 * k });
        rate = 16;
      } else if (this.motion === 'saw') {
        const v = Math.sin(t * Math.PI * 2);
        Object.assign(p, { lean: 0.24, twist: v * 0.16, armRx: -1.0 + v * 0.35, foreR: -0.95 - v * 0.55, armLx: -1.05 + v * 0.3, foreL: -0.8 - v * 0.4,
          armRz: 0.1, armLz: -0.5, legR: 0.3, legL: -0.38, shinR: 0.12, shinL: 0.42, headX: 0.12 });
        p.handR = -(p.armRx + p.foreR + p.lean);
      } else {
        // Wind up over the right shoulder, strike at about 0.7, follow through.
        const w = t < 0.46 ? Math.sin(t / 0.46 * Math.PI / 2) ** 2 : 1 - Math.min(1, (t - 0.46) / 0.22) ** 2, hit = 1 - w;
        Object.assign(p, { twist: -0.42 * w + 0.2 * hit, lean: -0.05 * w + 0.2 * hit, headX: -0.08 * w + 0.1 * hit, headY: 0.45 * w - 0.25 * hit,
          armRx: -1.8 * w - 1.05 * hit, foreR: -1.15 * w - 0.25 * hit, handR: 1.15, armLx: -1.6 * w - 1.05 * hit, foreL: -1.2 * w - 0.3 * hit,
          armRz: 0.12, armLz: -0.45, legR: 0.26, legL: -0.34, shinR: 0.1 + 0.12 * hit, shinL: 0.2 + 0.24 * hit, brow: -0.6 });
      }
    } else if (this.cheer > 0) {
      const wave = Math.sin(this.cheer * 14) * 0.18;
      Object.assign(p, { armRx: -2.75, foreR: -0.35, armLx: -2.75, foreL: -0.35, armRz: -0.3 + wave, armLz: 0.3 - wave, headX: -0.2, brow: 1, handR: 0.6 });
      if (!reduced) { p.y = Math.abs(Math.sin(this.cheer * 6)) * 0.035; p.shinR = p.shinL = 0.25; p.legR = p.legL = -0.12; }
      rate = 18;
    } else if (this.moving) {
      const s = Math.sin(this.walkPhase), c = Math.cos(this.walkPhase);
      const load = carrying ? 0.8 : 1;
      Object.assign(p, { legR: -0.58 * s * load, legL: 0.58 * s * load, shinR: 0.14 + 0.95 * Math.max(0, c), shinL: 0.14 + 0.95 * Math.max(0, -c),
        twist: s * 0.12, roll: c * 0.035, lean: 0.07, headY: -s * 0.08,
        armRx: 0.55 * s, foreR: -0.45 - 0.25 * Math.max(0, -s), armLx: -0.55 * s, foreL: -0.45 - 0.25 * Math.max(0, s), armRz: -0.08, armLz: 0.08, handR: 0.35 });
      rate = 30;
    } else if (this.work) {
      const t = reduced ? 0 : this.idleT;
      if (this.work === 'stir') {
        Object.assign(p, { lean: 0.24, headX: 0.16, armRx: -1.05 + Math.sin(t * 2.6) * 0.14, armRz: Math.cos(t * 2.6) * 0.2, foreR: -0.45, armLx: 0.25, foreL: -1.1, armLz: 0.4, legL: -0.14, shinL: 0.14, legR: 0.1 });
      } else if (this.work === 'hands') {
        // Twisting cord: both hands in front of the chest, round and round.
        const a = Math.sin(t * 4), b = Math.cos(t * 4);
        Object.assign(p, { lean: 0.08, headX: 0.24, headY: Math.sin(t * 0.6) * 0.1, armRx: -0.62 + a * 0.12, foreR: -1.05 + b * 0.16, armRz: -0.22, armLx: -0.62 - a * 0.12, foreL: -1.05 - b * 0.16, armLz: 0.22, legL: -0.08, shinL: 0.08 });
      } else {
        // A few taps, then long strokes along the wood, and a look at it.
        const round = t % (this.work === 'raise' ? 3.35 : 7.2), taps = this.motion !== 'saw' && round < 3.4, look = round > 6.2;
        const up = Math.max(0, Math.sin(round * 5.5)), s = Math.sin(round * 3.2);
        Object.assign(p, { legL: -0.2, shinL: 0.2, legR: 0.14, headX: 0.18, headY: look ? 0.3 : 0 });
        if (look) Object.assign(p, { lean: 0.12, armRx: -0.75, foreR: -0.7, armLx: -0.75, foreL: -0.7, headX: 0.26 });
        else if (taps) Object.assign(p, { lean: 0.2 - up * 0.05, armRx: -0.95 - up * 0.4, foreR: -0.55 - up * 0.55, handR: 0.8, armLx: -0.95, foreL: -0.45, armLz: -0.2 });
        else Object.assign(p, { lean: 0.22 + s * 0.07, twist: s * 0.08, armRx: -0.98 - s * 0.2, foreR: -0.7 + s * 0.4, armLx: -0.98 - s * 0.2, foreL: -0.7 + s * 0.4, armRz: -0.08, armLz: 0.08, handR: 0.5 });
        const beat = taps ? Math.floor((round * 5.5 + Math.PI) / (Math.PI * 2)) : 0;
        if (beat && beat !== this.beat) this.tapped = true;
        this.beat = beat;
      }
      rate = 14;
    } else if (this.rest) {
      const breath = reduced ? 0 : Math.sin(this.idleT * 1.2);
      grounded = false;
      if (this.rest === 'bench') Object.assign(p, { y: 0.012 + breath * 0.002, z: 0.045, lean: -0.05 + breath * 0.012, legR: -1.42, legL: -1.42, shinR: 1.15, shinL: 1.28, legZ: 0.07,
        armRx: -0.55, foreR: -0.75, armLx: -0.55, foreL: -0.75, armRz: 0.14, armLz: -0.14 });
      else if (this.rest === 'bed') {
        // Flat on the back, head on the pillow, hands on the blanket.
        Object.assign(p, { lie: 1, y: BED_Y - HIP + breath * 0.004, z: 0.27, legR: -0.95, legL: -0.8, shinR: 1.75, shinL: 1.5, armRx: -0.5, foreR: -1.0, armLx: -0.5, foreL: -1.0, armRz: 0.25, armLz: -0.25, headX: 0.12 });
        return { p, k: reduced ? 1 : 1 - Math.exp(-4 * dt) };
      } else if (this.rest === 'fish') {
        // On the bank, knees up, the rod resting over them.
        Object.assign(p, { y: -0.225 + breath * 0.002, lean: 0.06 + breath * 0.01, legR: -1.75, legL: -1.6, shinR: 1.35, shinL: 1.1, legZ: 0.14, armRx: -0.75 - (this.lift || 0) * 0.3, foreR: -0.55, handR: 0.85 - (this.lift || 0) * 0.22, armLx: -0.8, foreL: -0.75, armRz: 0.02, armLz: -0.35, headX: 0.1 });
        p.headY = reduced ? 0 : Math.sin(this.idleT * 0.21) * 0.22;
        return { p, k: reduced ? 1 : 1 - Math.exp(-6 * dt) };
      } else {
        // By the fire: knees drawn up, palms towards the warmth.
        const warm = reduced ? 0 : Math.sin(this.idleT * 0.7) * 0.06;
        Object.assign(p, { y: -0.225 + breath * 0.002, lean: 0.14 + breath * 0.012, legR: -2.0, legL: -1.85, shinR: 1.75, shinL: 1.6, legZ: 0.12,
          armRx: -1.2 + warm, foreR: -0.35, armLx: -1.25 - warm, foreL: -0.3, armRz: 0.05, armLz: -0.05, headX: 0.05 });
      }
      if (this.playing) {
        // Crossed legs on the ground, both hands over the strings, eyes on them.
        const [r, l] = this.playing.hands ?? [0, 0];
        if (this.rest !== 'bench') Object.assign(p, { lean: 0.1 + breath * 0.01, legR: -1.45, legL: -1.4, shinR: 1.5, shinL: 1.45, legZ: 0.5 });
        Object.assign(p, { armRx: -0.72 - r * 0.16, foreR: -0.95 + r * 0.28, armLx: -0.72 - l * 0.16, foreL: -0.95 + l * 0.28, armRz: -0.12, armLz: 0.12, handR: 0.3, headX: 0.3, headY: reduced ? 0 : Math.sin(this.idleT * 0.8) * 0.09, roll: reduced ? 0 : Math.sin(this.idleT * 0.8) * 0.02 });
        return { p, k: reduced ? 1 : 1 - Math.exp(-14 * dt) };
      }
      p.headY = reduced ? 0 : Math.sin(this.idleT * 0.31) * 0.35;
      p.headX += reduced ? 0 : Math.sin(this.idleT * 0.23) * 0.08;
      rate = 5;
    } else {
      const b = reduced ? 0 : Math.sin(this.idleT * 1.8);
      Object.assign(p, { lean: 0.01 + b * 0.01, armRx: 0.03 + b * 0.015, armLx: 0.03 - b * 0.015, foreR: -0.28, foreL: -0.22, armRz: -0.07, armLz: 0.07, handR: 0.45, legZ: 0.05, shinR: 0.04, shinL: 0.04 });
      // Look about now and then.
      if (!reduced) { const g = Math.sin(this.idleT * 0.41) + Math.sin(this.idleT * 0.67 + 1); p.headY = Math.max(-1, Math.min(1, g * 1.4)) * 0.4; p.headX = Math.sin(this.idleT * 0.53) * 0.07; }
      rate = 9;
      // Each has a way of standing, and something the hands do now and then.
      const fig = this.look.figure, t = this.idleT % 17;
      if (fig === 'woman') Object.assign(p, { legL: -0.07, shinL: 0.12, roll: 0.022, armLz: 0.05 });
      if (fig === 'man') Object.assign(p, { legZ: 0.095, armRz: -0.12, armLz: 0.12, foreL: -0.34 });
      if (!reduced && t > 12.4 && t < 15.4 && (fig === 'woman' || fig === 'man')) {
        const k = Math.sin(Math.min(1, (t - 12.4) / 0.5, (15.4 - t) / 0.5) * Math.PI / 2), s = Math.sin(t * 4.4);
        // Runs a hand down the plait; rubs the chin and thinks about it.
        if (fig === 'woman') Object.assign(p, { armLx: p.armLx + (-0.95 + s * 0.16) * k, foreL: p.foreL + (-1.55 + s * 0.2) * k, armLz: 0.05 - 0.1 * k, headY: 0.22 * k, headX: 0.1 * k });
        else Object.assign(p, { armLx: p.armLx - 1.08 * k, foreL: p.foreL + (-1.42 + s * 0.05) * k, armLz: 0.12 - 0.42 * k, headX: 0.1 * k, headY: -0.12 * k, brow: 0.6 * k });
        rate = 7;
      }
    }
    if (this.wave > 0 && this.swing < 0) { Object.assign(p, { armRx: -2.6, foreR: -0.4, armRz: -0.35 + (reduced ? 0 : Math.sin(this.wave * 11) * 0.28), brow: 1 }); rate = 14; }
    // The left hand steadies a log on the shoulder.
    if (carrying && this.swing < 0 && !this.rest) Object.assign(p, { armLx: -1.45, armLz: 0.28, foreL: -1.75, roll: p.roll - 0.04 });
    if (grounded) {
      const foot = (h, k) => THIGH * Math.cos(h) + SHIN * Math.cos(h + k);
      p.y += Math.max(foot(p.legR, p.shinR), foot(p.legL, p.shinL)) - HIP;
    }
    return { p, k: reduced && this.rest ? 1 : 1 - Math.exp(-rate * dt) };
  }

  update(dt, reduced) {
    // Turn smoothly towards the heading
    let d = this.targetHeading - this.heading;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.heading += d * Math.min(1, dt * 12);
    this.group.rotation.y = this.heading;

    this.idleT += dt;
    if (this.moving) this.walkPhase += dt * 11 * this.pace;
    if (this.swing >= 0) { this.swing += dt / this.swingDur; if (this.swing >= 1) this.swing = -1; }
    if (this.cheer > 0) this.cheer -= dt;
    if (this.wave > 0) this.wave -= dt;
    const sitting = !!this.rest && !this.moving && this.swing < 0;
    this.takeOffPack(sitting, this.rest === 'bench');
    this.holdTool((!sitting || this.rest === 'fish') && !this.log.visible && !(this.swing >= 0 && this.kind === 'plant') && !(this.work && this.work !== 'bench' && this.work !== 'raise' && !this.moving));

    const { p, k } = this.target(dt, reduced), q = this.pose, b = this.bones;
    for (const n in q) q[n] += (p[n] - q[n]) * k;
    b.hips.position.set(0, HIP + q.y, q.z);
    b.hips.rotation.set(-Math.PI / 2 * q.lie, 0, q.roll);
    b.chest.rotation.set(q.lean, q.twist, -q.roll * 0.5);
    b.head.rotation.set(q.headX - q.lean * 0.6, q.headY - q.twist * 0.5, 0);
    b.armR.rotation.set(q.armRx, 0, q.armRz); b.foreR.rotation.x = q.foreR; b.handR.rotation.x = q.handR;
    b.armL.rotation.set(q.armLx, 0, q.armLz); b.foreL.rotation.x = q.foreL;
    b.legR.rotation.set(q.legR, 0, -q.legZ); b.legL.rotation.set(q.legL, 0, q.legZ);
    b.shinR.rotation.x = q.shinR; b.shinL.rotation.x = q.shinL;
    b.brows.position.y = BONES.brows[2] - BONES.head[2] + q.brow * 0.01;
    // Blinking
    this.blink -= dt;
    if (this.blink < -0.12) this.blink = 2.2 + Math.random() * 3.5;
    b.eyes.scale.y = this.blink < 0 || this.rest === 'bed' ? 0.12 : 1;
  }
}
