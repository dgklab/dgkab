// Two foresters side by side, waiting to be asked (ui/title.js). They stand as
// they do in the game; whoever is chosen steps forward and waves. A picture
// only, with a renderer of its own that goes away with the view.
import * as THREE from 'three';
import { Character } from './character.js';

export class Choosing {
  constructor(holder, looks, { still = false } = {}) {
    this.holder = holder; this.still = still; this.chosen = -1;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.08;
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.domElement.setAttribute('aria-hidden', 'true'); holder.prepend(r.domElement);
    const s = this.scene = new THREE.Scene(), sun = new THREE.DirectionalLight('#ffe2bd', 2.5), rim = new THREE.DirectionalLight('#ffbd7a', 1.5);
    s.add(new THREE.HemisphereLight('#dfe4f2', '#6a5c48', 1.5)); sun.position.set(-3, 5, 6); rim.position.set(4, 3, -5); s.add(sun, rim);
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 40); this.camera.position.set(0, 2.1, 9); this.camera.lookAt(0, 0.66, 0);
    const disc = new THREE.CircleGeometry(0.42, 24).rotateX(-Math.PI / 2), dark = new THREE.MeshBasicMaterial({ color: '#0b0f22', transparent: true, opacity: 0.32, depthWrite: false });
    this.people = looks.map((look, i) => { const c = new Character(look, true); c.idleT = i * 6.5 + 4; c.blink = 1 + i; const shade = new THREE.Mesh(disc, dark); s.add(c.group, shade); return { c, shade, k: 0 }; });
    this.size = () => { this.resize(); this.draw(0); }; window.addEventListener('resize', this.size); this.resize();
    if (still) this.draw(1); else this.tick = requestAnimationFrame((t) => this.loop(t));
  }
  resize() {
    const w = this.holder.clientWidth || 300, h = this.holder.clientHeight || 190, n = this.people?.length ?? 2; this.renderer.setSize(w, h, false);
    const tall = 1.62, wide = tall * w / h; Object.assign(this.camera, { top: tall / 2, bottom: -tall / 2, left: -wide / 2, right: wide / 2 }); this.camera.updateProjectionMatrix();
    this.people?.forEach((p, i) => { p.x = ((i + 0.5) / n - 0.5) * wide; });
  }
  choose(i) {
    if (this.chosen === i) return; this.chosen = i;
    this.people.forEach((p, j) => { p.c.wave = j === i ? 1.7 : 0; }); if (this.still) this.draw(1);
  }
  loop(now) {
    this.tick = requestAnimationFrame((t) => this.loop(t)); if (document.hidden) return;
    const dt = Math.min(0.05, (now - (this.last ?? now)) / 1000); this.last = now; this.draw(dt);
  }
  draw(dt) {
    this.people.forEach((p, i) => {
      const on = this.chosen === i; p.k += ((on ? 1 : 0) - p.k) * (this.still ? 1 : 1 - Math.exp(-7 * dt));
      // Turned a little towards the other one until asked, then to you.
      p.c.targetHeading = on ? 0 : (i ? -0.42 : 0.42); if (this.still) p.c.heading = p.c.targetHeading;
      p.c.group.position.set(p.x, 0, p.k * 0.9 - 0.4); p.c.size(); p.c.group.scale.multiplyScalar(0.94 + p.k * 0.1); p.shade.position.set(p.x, 0.005, p.k * 0.9 - 0.4);
      p.c.update(dt, this.still);
    });
    this.renderer.render(this.scene, this.camera);
  }
  dispose() {
    cancelAnimationFrame(this.tick); window.removeEventListener('resize', this.size);
    for (const { c } of this.people) { c.mesh.geometry.dispose(); c.tool.geometry.dispose(); c.mesh.material.dispose(); c.outline.material.dispose(); }
    this.renderer.dispose(); this.renderer.domElement.remove();
  }
}
