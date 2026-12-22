// The forester: a small, characterful figure with procedural animation.
import * as THREE from 'three';
import { mat } from './materials.js';

export class Character {
  constructor(settings) {
    this.group = new THREE.Group();
    this.body = new THREE.Group();
    this.group.add(this.body);
    this.group.scale.setScalar(1.3);
    const skin = mat('#e8c4a2'), boots = mat('#3b3029'), trousers = mat('#4b4a44');
    this.jacketMat = new THREE.MeshStandardMaterial({ color: settings.jacket, roughness: 0.9, flatShading: true });
    this.hatMat = new THREE.MeshStandardMaterial({ color: settings.hat, roughness: 0.95, flatShading: true });
    const add = (geo, m, x, y, z, parent = this.body) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh; };

    this.legs = [-1, 1].map((s) => {
      const hip = new THREE.Group(); hip.position.set(s * 0.065, 0.3, 0); this.body.add(hip);
      add(new THREE.BoxGeometry(0.085, 0.24, 0.09), trousers, 0, -0.12, 0, hip);
      add(new THREE.BoxGeometry(0.095, 0.07, 0.14), boots, 0, -0.26, 0.02, hip);
      return hip;
    });
    this.torso = add(new THREE.CylinderGeometry(0.12, 0.15, 0.32, 7), this.jacketMat, 0, 0.46, 0);
    add(new THREE.BoxGeometry(0.2, 0.03, 0.2), mat('#5a4030'), 0, 0.33, 0); // belt
    add(new THREE.CylinderGeometry(0.11, 0.12, 0.06, 7), mat('#d9cbb0'), 0, 0.63, 0); // scarf
    this.head = add(new THREE.SphereGeometry(0.105, 10, 8), skin, 0, 0.74, 0);
    add(new THREE.SphereGeometry(0.02, 5, 4), mat('#2a2420'), -0.04, 0.755, 0.095);
    add(new THREE.SphereGeometry(0.02, 5, 4), mat('#2a2420'), 0.04, 0.755, 0.095);
    add(new THREE.SphereGeometry(0.06, 7, 5), mat('#8a5a3a'), 0, 0.705, -0.05); // hair at back
    const hat = add(new THREE.CylinderGeometry(0.075, 0.115, 0.12, 8), this.hatMat, 0, 0.83, 0);
    add(new THREE.SphereGeometry(0.04, 6, 5), mat('#efe6d2'), 0, 0.92, 0);
    add(new THREE.TorusGeometry(0.11, 0.02, 4, 10), this.hatMat, 0, 0.78, 0).rotation.x = Math.PI / 2;
    this.hat = hat;
    add(new THREE.BoxGeometry(0.18, 0.2, 0.08), mat('#7a5a3c'), 0, 0.48, -0.14); // backpack
    add(new THREE.CylinderGeometry(0.04, 0.04, 0.2, 6), mat('#b98a5a'), 0, 0.6, -0.17).rotation.z = Math.PI / 2;

    this.arms = [-1, 1].map((s) => {
      const sh = new THREE.Group(); sh.position.set(s * 0.15, 0.58, 0); this.body.add(sh);
      add(new THREE.BoxGeometry(0.07, 0.24, 0.08), this.jacketMat, 0, -0.11, 0, sh);
      add(new THREE.SphereGeometry(0.038, 6, 5), skin, 0, -0.25, 0, sh);
      return sh;
    });
    // Tool in the right hand
    this.tool = new THREE.Group();
    this.tool.position.set(0, -0.25, 0.02);
    this.arms[1].add(this.tool);
    this.setTool('hatchet');

    // A log on the left shoulder, shown while carrying one home. Its own
    // group with a single mesh, so mergeRigid leaves it free to hide.
    this.log = new THREE.Group();
    this.logMat = new THREE.MeshStandardMaterial({ color: '#7c5238', roughness: 0.95, flatShading: true });
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.72, 7), this.logMat);
    log.rotation.x = Math.PI / 2; log.castShadow = true;
    this.log.add(log);
    this.log.position.set(-0.13, 0.69, 0.04);
    this.log.visible = false;
    this.body.add(this.log);
    this.rest = null; this.restK = 0; // sitting: 'bench' | 'fire', eased in by restK
    this.walkPhase = 0; this.swing = -1; this.swingDur = 0.5; this.motion = 'chop';
    this.heading = 0; this.targetHeading = 0; this.moving = false; this.idleT = 0; this.cheer = 0;
  }

  setTool(id) {
    this.tool.clear();
    const handle = mat('#8a6040'), metal = new THREE.MeshStandardMaterial({ color: '#a9b0b4', metalness: 0.6, roughness: 0.35, flatShading: true });
    const stone = mat('#8b8f8a');
    const add = (geo, m, x, y, z) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = true; this.tool.add(mesh); return mesh; };
    if (id === 'bow_saw') {
      add(new THREE.BoxGeometry(0.02, 0.02, 0.42), mat('#e9dcc0'), 0, 0.02, 0.18);
      add(new THREE.BoxGeometry(0.02, 0.2, 0.02), mat('#e9dcc0'), 0, 0.12, 0.38);
      add(new THREE.BoxGeometry(0.02, 0.2, 0.02), mat('#e9dcc0'), 0, 0.12, -0.02);
      add(new THREE.BoxGeometry(0.005, 0.02, 0.4), metal, 0, 0.21, 0.18);
      this.motion = 'saw';
    } else {
      const long = id === 'felling_axe';
      const len = long ? 0.5 : 0.36;
      add(new THREE.BoxGeometry(0.025, 0.025, len), handle, 0, 0, len / 2 - 0.05);
      add(new THREE.BoxGeometry(0.02, long ? 0.13 : 0.1, long ? 0.09 : 0.07), long ? metal : stone, 0, 0.05, len - 0.07);
      this.motion = 'chop';
    }
    this.toolId = id;
  }

  // Show a log of this bark colour on the shoulder, or none.
  setCarry(color) {
    this.log.visible = !!color;
    if (color) this.logMat.color.set(color);
  }
  // Sit down ('bench' or 'fire') or get up (null).
  setRest(kind) { this.rest = kind; }

  setColors(settings) { this.jacketMat.color.set(settings.jacket); this.hatMat.color.set(settings.hat); }

  startSwing(duration) { this.swing = 0; this.swingDur = duration; }

  update(dt, reduced) {
    // Turn smoothly towards the heading
    let d = this.targetHeading - this.heading;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.heading += d * Math.min(1, dt * 12);
    this.group.rotation.y = this.heading;

    const [la, ra] = this.arms, [ll, rl] = this.legs;
    const carrying = this.log.visible;
    // Ease into and out of sitting (at once with reduced motion).
    this.restK += ((this.rest ? 1 : 0) - this.restK) * (reduced ? 1 : Math.min(1, dt * 3));
    if (this.restK > 0.01 && !this.moving && this.swing < 0) {
      const k = this.restK, bench = this.rest !== 'fire';
      this.idleT += dt;
      // Hips down to the seat (or the ground), legs forward, hands on knees,
      // or held out to the fire; a slow breath.
      this.body.position.y = k * (bench ? -0.06 : -0.25) + Math.sin(this.idleT * 1.2) * 0.004 * (reduced ? 0 : 1);
      ll.rotation.x = rl.rotation.x = -1.35 * k;
      ll.rotation.z = -0.08 * k; rl.rotation.z = 0.08 * k;
      const arm = bench ? -0.55 : -1.05;
      la.rotation.x = ra.rotation.x = arm * k;
      la.rotation.z = -0.12 * k; ra.rotation.z = 0.12 * k;
      this.body.rotation.x = (bench ? -0.06 : 0.12) * k;
      this.head.rotation.x = 0;
      return;
    }
    if (this.restK <= 0.01 && (ll.rotation.z || la.rotation.z) && this.swing < 0) { ll.rotation.z = rl.rotation.z = 0; la.rotation.z = ra.rotation.z = 0; this.body.rotation.x = 0; }
    if (this.moving) {
      this.walkPhase += dt * 11;
      const s = Math.sin(this.walkPhase);
      ll.rotation.x = s * 0.6; rl.rotation.x = -s * 0.6;
      la.rotation.x = -s * 0.5; ra.rotation.x = s * 0.5;
      // With a log, the left hand steadies it on the shoulder.
      if (carrying) { la.rotation.x = -2.75; la.rotation.z = -0.35; }
      this.body.position.y = Math.abs(Math.cos(this.walkPhase)) * 0.03;
      this.body.rotation.z = s * 0.03;
    } else {
      ll.rotation.x *= 0.8; rl.rotation.x *= 0.8;
      this.idleT += dt;
      this.body.position.y = Math.sin(this.idleT * 2) * 0.006;
      this.body.rotation.z *= 0.9;
      if (this.swing < 0) {
        if (carrying) { la.rotation.x = -2.75; la.rotation.z = -0.35; } else { la.rotation.x *= 0.85; la.rotation.z *= 0.85; }
        ra.rotation.x = ra.rotation.x * 0.85 + Math.sin(this.idleT * 1.5) * 0.01;
      }
    }
    if (this.swing >= 0) {
      this.swing += dt / this.swingDur;
      const t = Math.min(1, this.swing);
      if (this.motion === 'saw') {
        const v = Math.sin(t * Math.PI * 2);
        ra.rotation.x = -1.2 + v * 0.35; la.rotation.x = -1.1 + v * 0.35;
        ra.rotation.z = 0.25; la.rotation.z = -0.35;
        this.body.rotation.x = 0.12;
      } else {
        // Wind-up, strike, follow-through
        const a = t < 0.55 ? -2.6 * (t / 0.55) : -2.6 + 3.5 * Math.min(1, (t - 0.55) / 0.2);
        ra.rotation.x = a; la.rotation.x = a * 0.85;
        ra.rotation.z = 0.15; la.rotation.z = -0.25;
        this.body.rotation.x = t < 0.55 ? -0.1 * t / 0.55 : 0.18;
      }
      if (this.swing >= 1) { this.swing = -1; ra.rotation.z = 0; la.rotation.z = 0; this.body.rotation.x = 0; }
    }
    if (this.cheer > 0) {
      this.cheer -= dt;
      const t = this.cheer;
      la.rotation.x = -2.8; la.rotation.z = -0.3;
      this.body.position.y = Math.abs(Math.sin(t * 9)) * 0.08 * (reduced ? 0 : 1);
    }
  }
}
