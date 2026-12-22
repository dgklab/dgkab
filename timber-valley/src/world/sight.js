// What the camera can see. Trees and undergrowth are drawn in batches that
// span the whole map; this says which of them are worth sending. Plain numbers
// (no Three.js), so that it can be tested.
const SLACK = 1.6;    // tiles the picture may move before it is asked again
const SHADOW = 5;     // a shadow may fall into the picture from this far off

export class Sight {
  constructor() { this.version = 0; this.at = null; }
  // `cam`: { x, y, z: what it looks at, az, elev, w, h: half the picture }.
  // True if what is seen has to be worked out again.
  look(cam) {
    const a = this.at;
    if (a && Math.hypot(cam.x - a.x, cam.z - a.z) < 1 && Math.abs(cam.y - a.y) < 0.5 && cam.az === a.az && Math.abs(cam.w - a.w) < 0.4 && Math.abs(cam.h - a.h) < 0.4) return false;
    this.at = { ...cam }; this.version++;
    Object.assign(this, { rx: Math.cos(cam.az), rz: -Math.sin(cam.az), fx: -Math.sin(cam.az), fz: -Math.cos(cam.az), s: Math.sin(cam.elev), c: Math.cos(cam.elev) });
    return true;
  }
  // Something `tall` standing at (x, y, z), `wide` from its middle to its edge.
  sees(x, y, z, tall, wide, shadow = false) {
    const a = this.at;
    if (!a) return true;
    const dx = x - a.x, dz = z - a.z, m = SLACK + wide + (shadow ? SHADOW : 0);
    if (Math.abs(dx * this.rx + dz * this.rz) > a.w + m) return false;
    const up = (dx * this.fx + dz * this.fz) * this.s + (y - a.y) * this.c;
    return up < a.h + m && up + tall * this.c > -a.h - m;
  }
}
