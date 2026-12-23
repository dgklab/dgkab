// Draws the still parts of all finished buildings together: one mesh per
// material and patch of ground, instead of a few per building, so a big
// village costs about as much to draw as a small one. The buildings keep their
// own meshes, unseen, for picking; whatever moves or flickers stays their own.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/addons/BufferGeometryUtils.js';
import { glowMatShared, treeMaterial } from './materials.js';

export const PATCH = 24; // tiles; patches outside the picture are not drawn at all

// All shadows of a patch fall from one mesh, which has nothing to show itself:
// a shadow does not care what a thing is made of.
const shades = new Map();
const shadeMat = (side) => { if (!shades.has(side)) shades.set(side, new THREE.MeshBasicMaterial({ side, colorWrite: false, depthWrite: false })); return shades.get(side); };
function shadeOf(geos, side) {
  const m = new THREE.Mesh(mergeGeometries(geos, false), shadeMat(side)), all = m.geometry.attributes.position.count;
  m.castShadow = true; m.name = 'yard'; m.renderOrder = -10;
  m.onBeforeRender = () => m.geometry.setDrawRange(0, 0); m.onBeforeShadow = () => m.geometry.setDrawRange(0, all);
  return m;
}

export class Yard {
  constructor(root) { this.root = root; this.patches = new Map(); this.stale = new Set(); }
  static key(b) { return `${Math.floor(b.x / PATCH)},${Math.floor(b.z / PATCH)}`; }
  touch(b) { this.stale.add(Yard.key(b)); }

  // The parts of a building that can be drawn together with its neighbours'.
  parts(it) {
    if (it.parts) return it.parts;
    const out = [], own = new Set(it.kit.glows);
    it.group.traverse((o) => {
      if (!o.isMesh || o.material === treeMaterial || o.material.transparent) return;
      for (let p = o; p && p !== it.group; p = p.parent) if (p.userData.live || p === it.display?.group) return;
      const glow = own.has(o.material);
      if (glow && it.kit.fire) return;
      out.push({ mesh: o, material: glow ? glowMatShared(`#${o.material.emissive.getHexString()}`) : o.material });
    });
    return it.parts = out;
  }

  update(items) {
    if (!this.stale.size) return;
    const lists = new Map([...this.stale].map((k) => [k, []]));
    for (const it of items) {
      const list = it.raise >= 1 && lists.get(Yard.key(it.building)); if (!list) continue;
      // What the brook turns (world/turningView.js) has to be drawn by itself.
      if (it.moving) for (const { mesh } of this.parts(it)) mesh.visible = true; else list.push(it);
    }
    this.stale.clear();
    for (const [key, list] of lists) {
      for (const m of this.patches.get(key) ?? []) { m.removeFromParent(); m.geometry.dispose(); }
      const groups = new Map(), shade = new Map();
      for (const it of list) {
        it.group.updateMatrixWorld(true);
        for (const { mesh, material } of this.parts(it)) {
          const geo = (mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()).applyMatrix4(mesh.matrixWorld);
          for (const a of Object.keys(geo.attributes)) if (!['position', 'normal', 'color', 'aLeaf', 'aAutumn'].includes(a)) geo.deleteAttribute(a);
          const id = `${material.uuid}|${Object.keys(geo.attributes).sort()}`;
          if (!groups.has(id)) groups.set(id, { material, geos: [] });
          groups.get(id).geos.push(geo);
          if (mesh.castShadow) { const only = new THREE.BufferGeometry(); only.setAttribute('position', geo.attributes.position); if (!shade.has(material.side)) shade.set(material.side, []); shade.get(material.side).push(only); }
          mesh.visible = false;
        }
      }
      const made = [];
      for (const { material, geos } of groups.values()) {
        const m = new THREE.Mesh(geos.length === 1 ? geos[0] : mergeGeometries(geos, false), material);
        if (geos.length > 1) for (const g of geos) g.dispose();
        m.castShadow = false; m.receiveShadow = true; m.name = 'yard';
        this.root.add(m); made.push(m);
      }
      for (const [side, geos] of shade) { const m = shadeOf(geos, side); this.root.add(m); made.push(m); }
      this.patches.set(key, made);
    }
  }
}
