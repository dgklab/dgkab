// The rendered world: renderer, camera rig, atmosphere (sun, sky, fog,
// seasons, weather) and the views that mirror the simulation.
import { pieceModel } from './pieceModels.js';
import { SkyView } from './skyView.js';
import { fitWithin, PICTURE_SIDE } from '../core/album.js';
import * as THREE from 'three';
import { FishingView } from './fishingView.js';
import { buildTerrain, buildWater, buildDecor, waterSky } from './terrainView.js';
import { Soil } from './soil.js';
import { ForestView } from './forestView.js';
import { BuildingView } from './buildingView.js';
import { ModuleView } from './moduleView.js';
import { mergeRigid } from './merge.js';
import { Character } from './character.js';
import { LEVEL_H, FLOOR_T } from '../systems/modules.js';
import { BrookView } from './brookView.js';
import { FlameView } from './flameView.js';
import { TurningView } from './turningView.js';
import { GatherView } from './gatherView.js';
import { GreetingView } from './greetingView.js';
import { hasBrook } from '../systems/brook.js';
import { stoneAt } from '../systems/greetings.js';
import { SeasonalView } from './seasonalView.js';
import { patchAt } from '../systems/seasonal.js';
import { SiteView } from './siteView.js';
import { RainView } from './rainView.js';
import { Sight } from './sight.js';
import { CatView } from './catView.js';
import { VisitorView } from './visitorView.js';
import { FolkView } from './folkView.js';
import { standHeight } from '../systems/modules.js';
import { BUILDING_BY_ID } from '../data/buildings.js';
import { FISH } from '../data/fish.js';
import { fishModel } from './fishingView.js';
import { DAYS_PER_SEASON } from '../data/world.js';
import { lookOf } from '../data/look.js';
import { Particles } from './particles.js';
import { lightBoost } from '../systems/perks.js';
import { Wildlife, animalPortrait } from './wildlife.js';
import { uniforms } from './materials.js';
import { buildModel } from './buildingModels.js';
import { treeGeometry } from './treeModels.js';
import { clearTurn, hides, restTurn } from '../core/yard.js';
import { treeMaterial, treeMaterialInstanced, treeMaterialThin } from './materials.js';

// Sky keyframes over the day (t in 0..1).
// Night is moonlit rather than black: dark enough for windows and lanterns
// to glow, light enough to find your way (median screen luminance ≥ 0.12).
const KEYS = [
  { t: 0.0, top: '#101a2e', hor: '#2b3858', sun: '#9cb2e0', si: 0.95, hs: '#5f73a0', hg: '#2c3444', hi: 1.35 },
  { t: 0.17, top: '#1d2944', hor: '#4b4f6c', sun: '#a2b0d8', si: 0.85, hs: '#5f6e9a', hg: '#2c3240', hi: 1.35 },
  { t: 0.23, top: '#7288b4', hor: '#f2b89a', sun: '#ffb98e', si: 1.8, hs: '#c2b6cc', hg: '#66595a', hi: 1.65 },
  { t: 0.31, top: '#89aed2', hor: '#ece0c8', sun: '#fff0d6', si: 2.35, hs: '#c9dbe6', hg: '#787058', hi: 1.6 },
  { t: 0.5, top: '#86b4da', hor: '#dde9ea', sun: '#fffaf0', si: 2.65, hs: '#d2e3ee', hg: '#7f7a60', hi: 1.7 },
  { t: 0.72, top: '#93abcb', hor: '#f0d2a8', sun: '#ffdcb0', si: 2.15, hs: '#d4d8d4', hg: '#786a55', hi: 1.55 },
  { t: 0.775, top: '#7d8bb6', hor: '#f3b98e', sun: '#ffc490', si: 2.35, hs: '#d0c3d4', hg: '#78655c', hi: 1.75 },
  { t: 0.815, top: '#5f6a9a', hor: '#e8a088', sun: '#ffa988', si: 1.9, hs: '#b4a9d0', hg: '#5f5562', hi: 1.7 },
  { t: 0.85, top: '#38426c', hor: '#96708a', sun: '#c8a4c4', si: 1.25, hs: '#8481b4', hg: '#413f54', hi: 1.6 },
  { t: 0.88, top: '#1f2a48', hor: '#5a4a68', sun: '#a2b0d8', si: 0.85, hs: '#5f6e9a', hg: '#2c3240', hi: 1.45 },
  { t: 1.0, top: '#101a2e', hor: '#2b3858', sun: '#9cb2e0', si: 0.95, hs: '#5f73a0', hg: '#2c3444', hi: 1.35 },
];
const tmpA = new THREE.Color(), tmpB = new THREE.Color();
function sample(t) {
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].t <= t) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const k = (t - a.t) / (b.t - a.t);
  const mix = (x, y) => '#' + tmpA.set(x).lerp(tmpB.set(y), k).getHexString();
  return { top: mix(a.top, b.top), hor: mix(a.hor, b.hor), sun: mix(a.sun, b.sun), si: a.si + (b.si - a.si) * k, hs: mix(a.hs, b.hs), hg: mix(a.hg, b.hg), hi: a.hi + (b.hi - a.hi) * k };
}

function trimShadows(root, minRadius) {
  root.updateMatrixWorld(true);
  const sc = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.isMesh || !o.castShadow) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    o.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), sc);
    if (o.geometry.boundingSphere.radius * Math.max(sc.x, sc.y, sc.z) < minRadius) o.castShadow = false;
  });
}

const WIDE = 0.66; // further off than one usually plays (0.7); closer than this a late shadow would show on whoever walks
export class World {
  // `lent`: a renderer from a world that was got ready and not used. It keeps
  // the programs it has made, which is most of the work.
  constructor(game, container, settings, lent = null) {
    this.game = game; this.settings = settings; this.container = container;
    const renderer = lent ?? new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 0.95;
    // Asking for errors makes the browser wait for each program. The automated checks still ask.
    renderer.debug.checkShaderErrors = location.search.includes('autostart');
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(renderer.domElement);
    this.renderer = renderer;

    const scene = new THREE.Scene();
    this.scene = scene;
    scene.fog = new THREE.Fog('#dde9ea', 60, 120);

    // Camera rig: orthographic "miniature" view.
    this.camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 300);
    this.zoom = 0.7; this.zoomTarget = 0.7;
    this.target = new THREE.Vector3(game.state.player.x, 0, game.state.player.z);
    this.targetGoal = this.target.clone();
    this.azimuth = Math.PI / 4; this.azimuthTarget = this.azimuth;
    this.elev = 0.62;
    this.follow = true;

    // Lights
    this.hemi = new THREE.HemisphereLight('#d2e3ee', '#5f5a45', 1.1);
    scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#fffaf0', 2.8);
    this.sun.castShadow = true;
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.03;
    const sc = this.sun.shadow.camera; sc.left = -20; sc.right = 20; sc.top = 20; sc.bottom = -20; sc.near = 1; sc.far = 120;
    scene.add(this.sun, this.sun.target);
    this.pointLights = [];
    for (let i = 0; i < 6; i++) { const l = new THREE.PointLight('#ffb766', 0, 5, 1.6); scene.add(l); this.pointLights.push(l); }
    this.applyQuality(settings.quality);

    // Content
    const heightAt = (x, z) => game.heightAt(x, z);
    this.heightAt = heightAt;
    this.terrainMesh = buildTerrain(game.terrain, scene); this.terrainMesh.renderOrder = -3;
    this.water = buildWater(game.terrain, scene);
    this.particles = new Particles(scene);
    this.decor = buildDecor(game.terrain, scene, (x, z) => !game.isOccupied(x, z));
    for (const b of game.state.buildings) {
      // decor under existing buildings is hidden by BuildingView
    }
    this.rain = new RainView(game, scene, heightAt);
    this.sight = new Sight();
    this.sites = new SiteView(game, scene, this.terrainMesh, this.decor, heightAt);
    this.forest = new ForestView(game, scene, this.particles, heightAt, this.sight); this.soil = new Soil(scene, heightAt);
    this.buildings = new BuildingView(game, scene, this.particles, heightAt, this.decor);
    this.modules = new ModuleView(game, scene, this.particles, this.decor);
    this.character = new Character(settings);
    scene.add(this.character.group);
    this.brook = new BrookView(game, scene, this.particles, heightAt, this.decor, this.terrainMesh); this.flames = new FlameView(scene, this.buildings); this.turning = new TurningView(game, scene, this.buildings, this.particles, heightAt); this.gather = new GatherView(game, scene, this.particles, heightAt);
    this.greetings = new GreetingView(game, scene, heightAt);
    this.seasonal = new SeasonalView(game, scene, this.particles, heightAt);
    this.fishing = new FishingView(scene);
    this.folk = new FolkView(game, scene, this.particles, heightAt, this.decor, this.terrainMesh);
    this.visitors = new VisitorView(game, scene, (x, z) => this.groundLift(x, z, 0));
    this.cat = new CatView(game, scene, heightAt, (x, z) => this.groundLift(x, z, 0), this.particles);
    this.wildlife = new Wildlife(game, scene, heightAt, this.particles);
    // Small parts (ears, hooves, buttons, beaks) cast shadows nobody can see at
    // this camera distance; skipping them saves a draw call each in the shadow pass.
    // Merge rigid parts of the animals (keeps moving parts separate).
    // Animals keep the shadow of the body; legs and ears are too thin to read.
    const prepare = (model) => { mergeRigid(model, [...(model.userData.wings || []), model.userData.tail].filter(Boolean)); trimShadows(model, 0.25); };
    for (const an of this.wildlife.animals) prepare(an.model);
    // Someone moves in when a worn place has healed.
    game.on('restored', ({ site, def }) => prepare(this.wildlife.settle(def.brings, site).model));

    // Selection ring
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 32), new THREE.MeshBasicMaterial({ color: '#fff6dc', transparent: true, opacity: 0.8, depthWrite: false }));
    this.ring.rotation.x = -Math.PI / 2; this.ring.visible = false; this.ring.renderOrder = 4;
    scene.add(this.ring);
    // Guidance beacon: a soft shaft of light and a breathing ring on the
    // ground around the tree the first goals point to. Fades in and out.
    {
      const shaftGeo = new THREE.CylinderGeometry(0.5, 0.8, 6, 20, 1, true);
      const n = shaftGeo.attributes.position.count, col = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { const y = shaftGeo.attributes.position.getY(i); col.set([1, 0.9, 0.62, y < 0 ? 1 : 0], i * 4); }
      shaftGeo.setAttribute('color', new THREE.BufferAttribute(col, 4));
      shaftGeo.translate(0, 3, 0);
      const shaft = new THREE.Mesh(shaftGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.0, 40), new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
      halo.rotation.x = -Math.PI / 2; halo.position.y = 0.06;
      shaft.renderOrder = 5; halo.renderOrder = 5;
      this.beacon = new THREE.Group(); this.beacon.add(shaft, halo); this.beacon.visible = false;
      this.beacon.userData = { shaft, halo, a: 0, tree: null, mote: 0 };
      scene.add(this.beacon);
    }
    // Path marker
    this.marker = new THREE.Mesh(new THREE.CircleGeometry(0.18, 20), new THREE.MeshBasicMaterial({ color: '#fff6dc', transparent: true, opacity: 0.0, depthWrite: false }));
    this.marker.rotation.x = -Math.PI / 2; this.marker.renderOrder = 4;
    scene.add(this.marker);

    this.raycaster = new THREE.Raycaster();
    this.clock = 0;
    this.seasonVals = { autumn: 0, snow: 0 };
    this.weatherFx = { dim: 0, wet: 0 };
    this.sky = new SkyView(this.game, this.scene, this.particles, this.heightAt);
    this.photoTime = null;
    this.resize();
    this.onResize = () => this.resize();
    window.addEventListener('resize', this.onResize);
    this.lightTimer = 0;
  }

  applyQuality(q) {
    const r = this.renderer;
    const dpr = Math.min(window.devicePixelRatio || 1, q === 'high' ? 2 : q === 'medium' ? 1.5 : 1);
    this.dpr = dpr; r.setPixelRatio(dpr * (this.sharp ?? 1));
    r.shadowMap.enabled = q !== 'low';
    const size = q === 'high' ? 2048 : 1024;
    if (this.sun.shadow.mapSize.x !== size) { this.sun.shadow.mapSize.set(size, size); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; }
    this.scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
    this.quality = q;
  }

  // Have the browser make its programs beside the game rather than in the
  // middle of it, and draw once unseen, so that the first picture is quick.
  // What is only seen now and then is drawn once as well: the woods that open up
  // for the first view, the light, the ring and the marker. Made in the first
  // seconds of play they were what it stopped for.
  async warm() {
    await this.renderer.compileAsync(this.scene, this.camera);
    this.update(0, { activeStations: new Set() });
    await new Promise((r) => setTimeout(r, 0)); // the title screen may draw in between
    const now = [this.ring, this.marker, this.beacon].map((o) => [o, o.visible]); this.wear(true);
    try { await this.renderer.compileAsync(this.scene, this.camera); for (const [o] of now) o.visible = true; this.renderer.render(this.scene, this.camera); }
    finally { for (const [o, was] of now) o.visible = was; this.wear(this.thinned); }
  }
  // The woods as they are, or as they are while something behind them is looked at.
  wear(thin) {
    const [from, to] = thin ? [treeMaterialInstanced, treeMaterialThin] : [treeMaterialThin, treeMaterialInstanced];
    this.scene.traverse((o) => { if (o.material === from) o.material = to; });
  }
  // Got ready, but another world was chosen: hand back the renderer.
  retire() {
    window.removeEventListener('resize', this.onResize);
    this.scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); o.geometry?.dispose(); });
    this.sun.shadow.map?.dispose();
    return this.renderer;
  }
  // Let go of everything the browser holds for this world.
  dispose() {
    window.removeEventListener('resize', this.onResize);
    this.scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
    this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove();
  }
  // Draw fewer pixels when the device cannot keep up (core/pace.js).
  setSharpness(k) { if (k !== (this.sharp ?? 1)) { this.sharp = k; this.renderer.setPixelRatio(this.dpr * k); } }
  resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    this.renderer.setSize(w, h);
    this.aspect = w / h;
    this.updateCamera();
  }

  updateCamera() {
    const portrait = this.aspect < 0.9;
    const viewH = (portrait ? 19 : 15) / (this.zoom * (this.leaning ?? 1));
    const cam = this.camera;
    const n = this.nudgeOff ?? { x: 0, z: 0 };
    cam.top = viewH / 2; cam.bottom = -viewH / 2;
    cam.left = -viewH * this.aspect / 2; cam.right = viewH * this.aspect / 2;
    const dist = 60;
    // Lifted with the forester on upper storeys, so they stay centred.
    const ty = this.heightAt(this.target.x, this.target.z) + (this.lift || 0);
    const off = new THREE.Vector3(Math.sin(this.azimuth) * Math.cos(this.elev), Math.sin(this.elev), Math.cos(this.azimuth) * Math.cos(this.elev)).multiplyScalar(dist);
    const tx = this.target.x + n.x, tz = this.target.z + n.z;
    cam.position.set(tx, ty, tz).add(off);
    cam.lookAt(tx, ty, tz);
    cam.updateProjectionMatrix();
    if (this.sight?.look({ x: tx, y: ty, z: tz, az: this.azimuth, elev: this.elev, w: cam.right, h: cam.top })) this.decor.show(this.sight);
    else this.decor?.show(this.sight, true);
  }

  // Where trees stand in front of the forester they open up, softly, and close
  // again a moment after one has walked on. 0 is closed, 1 is open.
  seen(me) {
    const now = performance.now() / 1000, dt = Math.min(0.1, now - (this.seenAt ?? now)); this.seenAt = now;
    if (!(now < this.seenNext)) { // a few times a second is enough
      this.seenNext = now + 0.2; const { trees, village } = this.game.state;
      if (!this.follow || me.lv || village) this.hidden = 0;
      else if (hides(trees.filter((t) => !t.stump && t !== this.atWork), me, this.azimuth) >= 0.8 || (this.atWork && hides(trees.filter((t) => !t.stump && t !== this.atWork), { x: this.atWork.x + 0.5, z: this.atWork.z + 0.5 }, this.azimuth) >= 0.8)) this.hidden = now + 1.4;
    }
    const to = now < (this.hidden ?? 0) ? 1 : 0; this.opened = Math.max(0, Math.min(1, (this.opened ?? 0) + (to ? dt * 2.2 : -dt * 1.5)));
    return this.opened;
  }

  // Trees and bushes in front of what is about to be placed thin out.
  makeWay() {
    const mine = this.atWork ?? this.chosen; uniforms.uSolid.value.set(mine ? mine.x + 0.5 : -99, mine ? mine.z + 0.5 : -99);
    const it = this.buildings.ghost ?? this.modules.ghost, room = it ? null : this.room;
    const spot = (at, r, low = -9) => {
      const px = this.renderer.getDrawingBufferSize(new THREE.Vector2()), p = at.clone().project(this.camera), tile = px.y / (this.camera.top - this.camera.bottom);
      uniforms.uSpot.value.set(at.x, at.z, Math.sin(this.azimuth), Math.cos(this.azimuth));
      uniforms.uSpotPx.value.set((p.x + 1) / 2 * px.x, (p.y + 1) / 2 * px.y, tile * r, low);
    };
    if (room) spot(new THREE.Vector3(room.x + room.w / 2, room.y + 0.5, room.z + room.d / 2), Math.max(room.w, room.d) * 0.5 + 0.7, 1.1);
    if (it) {
      const g = it.group, box = it.box ??= new THREE.Box3().setFromObject(g), size = box.getSize(new THREE.Vector3());
      const at = it.own ? g.position.clone().add(new THREE.Vector3(size.x / 2, 0, size.z / 2)) : g.position.clone(); at.y += size.y * 0.4;
      spot(at, Math.max(size.x, size.z) * 0.62 + size.y * 0.25 + 0.9);
    }
    // Looking at one spot on purpose: what stands in front of it thins out too.
    // A card can hold the point of interest to one side of the camera centre.
    const look = !it && !room && this.glance; if (look && (this.follow || (!this.gliding && Math.hypot(this.targetGoal.x - look.x, this.targetGoal.z - look.z) > 4))) this.glance = null;
    else if (look) spot(new THREE.Vector3(look.x, this.heightAt(look.x, look.z) + 0.5, look.z), 1.7);
    // On the way in nothing may stand in front of the forester; it closes again as the view opens.
    const a = !it && !room && !this.glance && this.arriving, me = this.game.state.player; if (a) spot(new THREE.Vector3(me.x, this.heightAt(me.x, me.z) + 0.6, me.z), 1.5 * a.open);
    const s = !it && !room && !this.glance && !a && this.seen(me); if (s) {
      // At work it is the two of them one wants to see: the forester and the tree.
      const w = this.atWork, x = w ? (me.x + w.x + 0.5) / 2 : me.x, z = w ? (me.z + w.z + 0.5) / 2 : me.z; this.spotR = (this.spotR ?? 1.55) + ((w ? 2.1 : 1.55) - (this.spotR ?? 1.55)) * 0.06;
      spot(new THREE.Vector3(x, this.heightAt(x, z) + 0.8, z), this.spotR * s, 0.7);
    }
    const thin = !!(it || room || this.glance || a || s);
    if (!thin && !this.thinned) return;
    if ((room || this.glance || a || s) && !it && this.thinned && (this.thinTick = (this.thinTick ?? 0) + 1) % 30) return; // now and then, for new plants
    this.thinned = thin; this.wear(thin);
  }

  // Convert a screen drag (pixels) to a world-space pan of the camera target.
  pan(dx, dy) {
    const h = this.container.clientHeight;
    const unitsPerPx = (this.camera.top - this.camera.bottom) / h;
    const right = new THREE.Vector3(Math.cos(this.azimuth), 0, -Math.sin(this.azimuth));
    const fwd = new THREE.Vector3(-Math.sin(this.azimuth), 0, -Math.cos(this.azimuth));
    this.targetGoal.addScaledVector(right, -dx * unitsPerPx).addScaledVector(fwd, dy * unitsPerPx / Math.sin(this.elev));
    const t = this.game.terrain;
    this.targetGoal.x = THREE.MathUtils.clamp(this.targetGoal.x, 2, t.W - 2);
    this.targetGoal.z = THREE.MathUtils.clamp(this.targetGoal.z, 2, t.H - 2);
    this.follow = false;
  }
  // Closer while one works with one's hands, and back a moment after. Softly:
  // it is somebody leaning over the work, not a camera.
  updateLean(dt, busy) {
    if (busy) { this.leanFor = 3.2; this.leanBy = busy.near ?? 1.34; } else this.leanFor = Math.max(0, (this.leanFor ?? 0) - dt);
    const on = this.leanFor > 0 && this.follow && !this.gliding && !this.arriving && !this.settings.reducedMotion, to = on ? Math.max(1, Math.min(1.9, this.leanBy / this.zoom)) : 1;
    this.leaning = (this.leaning ?? 1) + (to - (this.leaning ?? 1)) * Math.min(1, dt * (on ? 1.5 : 1.1)); if (!on && this.leaning < 1.004) this.leaning = 1;
  }
  sing(x, z) { uniforms.uSing.value.set(x, z, 0, 0); }
  zoomBy(f) { this.zoomTarget = THREE.MathUtils.clamp(this.zoomTarget * f, 0.45, 2.6); }
  rotate(dir) { this.azimuthTarget += dir * Math.PI / 2; }
  recenter() { this.follow = true; }
  // A look at what one is working towards, and back again. `hold`: seconds there.
  // `near`: how close to come, for something small.
  // The first look at a world: close to the forester and low, as the picture on
  // the title screen left them, and then slowly back to where one plays from.
  arrive(secs) {
    const { trees, player } = this.game.state; this.azimuthTarget += restTurn(trees.filter((t) => !t.stump), player, this.azimuthTarget);
    this.arriving = { t: 0, secs, turn: clearTurn(this.game.state.trees, this.game.state.player, this.azimuthTarget), open: 1 }; this.target.set(this.game.state.player.x, 0, this.game.state.player.z); this.arrived(0);
  }
  hurry() { const a = this.arriving; if (a) { a.secs = a.t + 0.5; a.quick = true; } }
  arrived(dt) {
    const a = this.arriving; if (!a) return; a.t += dt; const k = Math.min(1, a.t / a.secs), e = a.quick ? k : k * k * k * (k * (k * 6 - 15) + 10);
    this.zoom = 2.35 * (this.zoomTarget / 2.35) ** e; this.elev = 0.46 + 0.16 * e; a.open = 1 - e * e; this.azimuth = this.azimuthTarget + a.turn * (1 - e); if (k === 1) { this.arriving = null; this.elev = 0.62; }
  }
  glide(x, z, hold = 2.6, near = 0) { this.lookAt(x, z, true); this.gliding = { x, z, t: 0, hold, zoom: this.zoomTarget }; if (near) this.zoomTarget = Math.max(near, this.zoomTarget); }
  // Reframe immediately on rotation, keeping the hold time, sight line and return zoom.
  reframeGlide(x, z) {
    this.gliding.x = x; this.gliding.z = z;
    this.targetGoal.set(x, 0, z); this.target.copy(this.targetGoal);
  }
  endGlide() { if (!this.gliding) return false; this.zoomTarget = this.gliding.zoom; this.gliding = null; this.glance = null; this.follow = true; return true; }
  lookAt(x, z, through = false) { this.targetGoal.set(x, 0, z); this.follow = false; this.glance = through ? { x, z } : null; }
  // Where on the screen the guiding light stands, if there is one.
  lightAt() { return this.beacon.visible ? this.project(this.beacon.position) : null; }

  updateBeacon(dt, tree, reduced) {
    const b = this.beacon, u = b.userData;
    if (tree && tree !== u.tree && u.a < 0.05) u.tree = tree;
    const want = tree && tree === u.tree ? 1 : 0;
    u.a += (want - u.a) * Math.min(1, dt * (want ? 1.5 : 4));
    b.visible = u.a > 0.01 && !!u.tree;
    if (!b.visible) return;
    const t = u.tree, on = t.patron || t.pose ? 0 : 0.5, x = t.x + on, z = t.z + on; // people and cats stand anywhere
    b.position.set(x, this.heightAt(x, z) - 0.02, z);
    const k = reduced ? 0.85 : 0.75 + Math.sin(this.clock * 2.2) * 0.25;
    u.shaft.material.opacity = u.a * k * 0.45 * (1 - this.night * 0.55); // a glow, never a wall
    u.halo.material.opacity = u.a * (0.3 + 0.3 * k) * (1 - this.night * 0.5);
    u.halo.scale.setScalar(reduced ? 1 : 1 + Math.sin(this.clock * 2.2) * 0.08);
    u.mote -= dt;
    if (!reduced && u.mote < 0 && want) { u.mote = 0.18; this.particles.mote(new THREE.Vector3(x + (Math.random() - 0.5) * 1.1, b.position.y + 0.3 + Math.random() * 1.5, z + (Math.random() - 0.5) * 1.1)); }
  }

  // How far above the terrain someone stands at (x, z): on a deck, a bridge,
  // stairs or an upper floor.
  groundLift(x, z, lv) {
    const g = this.game, tx = Math.floor(x), tz = Math.floor(z), ground = g.heightAt(x, z);
    const stand = standHeight(g, x, z, lv);
    if (stand !== null) return stand - ground;
    const deck = g.modules.floorAt(tx, tz);
    if (deck) return Math.max(0, deck.y + 0.1 - ground);
    const b = g.buildingAt(tx, tz), def = b && BUILDING_BY_ID[b.type];
    if (!def?.place) return 0;
    return Math.max(0, this.buildings.baseY(def, b.x, b.z, b.rot) - ground) + (b.type === 'bridge' ? 0.2 : 0.05);
  }

  // Ray-cast a screen point. Returns { kind, tree?, building?, poi?, point, tile }.
  // The ground under a finger, whatever stands there.
  tileUnder(clientX, clientY) {
    const r = this.renderer.domElement.getBoundingClientRect(), y0 = this.target.y, ray = this.raycaster; ray.setFromCamera(new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1), this.camera);
    const p = ray.intersectObject(this.terrainMesh, false)[0]?.point ?? ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y0), new THREE.Vector3());
    return p ? [Math.floor(p.x), Math.floor(p.z)] : [-1, -1];
  }
  spot(x, z, up = 0) { return new THREE.Vector3(x, this.heightAt(x, z) + up, z); }
  pick(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects([...this.forest.meshList(), ...this.buildings.pickables(), ...this.modules.pickables()], true);
    const ground = this.raycaster.intersectObject(this.terrainMesh, false)[0];
    let point = ground?.point;
    if (!point) { const p = new THREE.Vector3(); this.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p); point = p; }
    // Under water you mean the water you see, not the bottom behind it.
    if (point.y < -0.1) { const p = this.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.07), new THREE.Vector3()); if (p) point = p; }
    const tile = [Math.floor(point.x), Math.floor(point.z)];
    const person = this.visitors.hit(clientX - rect.left, clientY - rect.top, (v) => this.project(v));
    if (person) return { kind: 'person', person, point, tile };
    if (this.cat.hit(clientX - rect.left, clientY - rect.top, (v) => this.project(v))) return { kind: 'cat', point, tile };
    // Under the brambles: what one sees of it, unless something stands before it.
    const old = this.game.folk ? this.folk.oldOnRay(this.raycaster.ray) : null;
    if (old && !(hits[0]?.distance < old.far)) return { kind: 'touch', touch: old.touch, point, tile };
    for (const h of hits) {
      let o = h.object;
      if (h.instanceId !== undefined && o.userData.instTrees) {
        const tree = o.userData.instTrees[h.instanceId];
        if (tree) return { kind: 'tree', tree, point, tile };
      }
      if (o.userData.frame) return { kind: 'frame', point, tile };
      if (o.userData.modules) { const m = this.modules.pieceNear(h.point); if (m) return { kind: 'module', module: m, point, tile }; continue; }
      while (o) {
        if (o.userData.tree) return { kind: 'tree', tree: o.userData.tree, point, tile };
        if (o.userData.building) return { kind: 'building', building: o.userData.building, point, tile };
        if (o.userData.poi) return { kind: 'poi', poi: o.userData.poi, point, tile };
        o = o.parent;
      }
    }
    const touch = this.game.folk ? this.folk.touchAt(point.x, point.z) : null;
    if (touch) return { kind: 'touch', touch, point, tile };
    const beside = this.game.folk ? this.folk.oldNear(clientX - rect.left, clientY - rect.top, (v) => this.project(v)) : null;
    if (beside) return { kind: 'touch', touch: beside, point, tile };
    const wetAt = tile[1] * this.game.terrain.W + tile[0]; if (hasBrook(this.game, ...tile)) return { kind: 'brook', i: wetAt, point, tile };
    const stone = stoneAt(this.game.state, point.x, point.z);
    if (stone) return { kind: 'stone', stone, point, tile };
    const plant = patchAt(this.game, point.x, point.z);
    if (plant) return { kind: 'plant', plant, point, tile };
    // Forgiving touch: a tap on a tree's tile, or right beside its trunk, selects it.
    const tr = this.game.treeAt(tile[0], tile[1]);
    if (tr) return { kind: 'tree', tree: tr, point, tile };
    const b = this.game.buildingAt(tile[0], tile[1]);
    if (b) return { kind: 'building', building: b, point, tile };
    return { kind: 'ground', point, tile };
  }

  // The floor of storey `lv` that is seen at a screen point, whatever ground or
  // wall lies behind it: a tap upstairs means the spot you see there, or null.
  floorAt(clientX, clientY, lv) {
    const rect = this.renderer.domElement.getBoundingClientRect(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0)), at = new THREE.Vector3();
    this.raycaster.setFromCamera(new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1), this.camera);
    for (const m of this.game.state.modules) {
      if (m.m !== 'm_floor' || m.lv !== lv) continue;
      plane.constant = -(m.y + lv * LEVEL_H + FLOOR_T);
      if (this.raycaster.ray.intersectPlane(plane, at) && Math.floor(at.x) === m.x && Math.floor(at.z) === m.z) return at;
    }
    return null;
  }

  // Screen position of a world point (for floating UI).
  project(v) {
    const p = v.clone().project(this.camera);
    return { x: (p.x + 1) / 2 * this.container.clientWidth, y: (1 - p.y) / 2 * this.container.clientHeight };
  }

  updateAtmosphere(dt) {
    const g = this.game;
    const t = this.photoTime ?? g.state.time.t;
    const k = sample(t);
    const weather = g.state.weather.type;
    const dimT = weather === 'rain' ? 0.5 : weather === 'snow' ? 0.35 : weather === 'cloudy' ? 0.3 : 0;
    const wetT = weather === 'rain' ? 1 : 0;
    this.weatherFx.dim += (dimT - this.weatherFx.dim) * Math.min(1, dt * 0.3);
    this.weatherFx.wet += (wetT - this.weatherFx.wet) * Math.min(1, dt * (wetT ? 0.06 : 0.016)); // the ground dries slowly
    const dim = this.weatherFx.dim;
    const grey = new THREE.Color('#9aa3a8');
    const top = new THREE.Color(k.top).lerp(grey, dim * 0.6), hor = new THREE.Color(k.hor).lerp(grey, dim * 0.5);
    this.container.style.background = `linear-gradient(to bottom, #${top.getHexString()} 0%, #${hor.getHexString()} 75%)`;
    this.scene.fog.color.copy(hor);
    this.scene.fog.near = 55 - dim * 20; this.scene.fog.far = 110 - dim * 35;
    waterSky.value.copy(hor).lerp(top, 0.4);
    { const low = (c, w) => Math.max(0, 1 - Math.abs(t - c) / w), eve = Math.max(low(0.79, 0.075), low(0.25, 0.05) * 0.8) * (1 - dim); uniforms.uEve.value.set(hor.r * 1.1, hor.g * 1.12, hor.b * 0.92, eve * 0.86); }
    this.sun.color.set(k.sun).lerp(grey, dim * 0.5);
    this.sun.intensity = k.si * (1 - dim * 0.55);
    this.hemi.color.set(k.hs); this.hemi.groundColor.set(k.hg); this.hemi.intensity = k.hi * (1 - dim * 0.15);
    // Sun arcs across the sky; at night the moon takes over from the opposite side.
    const day = t > 0.2 && t < 0.86;
    const phase = day ? (t - 0.2) / 0.66 : ((t + 0.14) % 1) / 0.34;
    const ang = phase * Math.PI;
    const elev = 0.45 + Math.sin(ang) * 0.6;
    const dir = new THREE.Vector3(Math.cos(ang) * 0.9, 0, -0.5 + Math.sin(ang) * 0.2).normalize();
    const tgt = new THREE.Vector3(this.target.x, 0, this.target.z);
    this.sun.position.copy(tgt).add(new THREE.Vector3(dir.x * Math.cos(elev) * 40, Math.sin(elev) * 40, dir.z * Math.cos(elev) * 40));
    this.sun.target.position.copy(tgt);
    // Night factor for windows, lanterns and glow.
    const night = t < 0.2 ? 1 : t < 0.27 ? 1 - (t - 0.2) / 0.07 : t > 0.86 ? 1 : t > 0.76 ? (t - 0.76) / 0.1 : 0;
    this.night = Math.min(1, night + dim * 0.35);
    // Snow throws the light back up: without that, all that faces down is the colour of ash.
    const lies = Math.min(1, (this.seasonVals?.snow ?? 0) * 1.25) * (1 - this.night * 0.75); if (lies > 0.01) { this.hemi.groundColor.lerp(new THREE.Color('#b4c6e2'), 0.8 * lies); this.hemi.color.lerp(new THREE.Color('#dce8fb'), 0.4 * lies); this.hemi.intensity *= 1 + 0.12 * lies; }
    const special = this.sky.now(this.plain); this.sky.light(this);
    uniforms.uGlow.value = this.night;
    uniforms.uWet.value = this.weatherFx.wet; uniforms.uSing.value.z += dt; uniforms.uRain.value += ((this.game.state.weather.type === 'rain' ? 1 : 0) - uniforms.uRain.value) * Math.min(1, dt * 0.7);
    this.renderer.toneMappingExposure = 0.95 + this.night * 0.25;

    // Seasons blend over the first part of each season.
    const season = g.season.id, sp = g.seasonProgress;
    const first = g.state.time.day < DAYS_PER_SEASON; // no winter came before the first spring: it is green
    const autumnT = season === 'autumn' ? Math.min(1, sp * 2.5) : season === 'winter' ? 0.7 : season === 'spring' && !first ? Math.max(0, 0.7 - sp * 4) : 0;
    const snowT = season === 'winter' ? Math.min(0.85, 0.4 + sp * 3) + (this.sky.id === 'snow' ? special * 0.3 : 0) : season === 'spring' && !first ? Math.max(0, 0.85 - sp * 6) : 0;
    this.seasonVals.autumn += (autumnT - this.seasonVals.autumn) * Math.min(1, dt * 0.5);
    this.seasonVals.snow += (snowT - this.seasonVals.snow) * Math.min(1, dt * 0.5);
    uniforms.uAutumn.value = this.seasonVals.autumn;
    uniforms.uSnow.value = this.seasonVals.snow;
    const bloomT = season === 'spring' ? (first ? 1 : Math.min(1, sp * 6)) * Math.min(1, Math.max(0, (1 - sp) * 6)) : 0;
    this.seasonVals.bloom = (this.seasonVals.bloom ?? bloomT) + (bloomT - (this.seasonVals.bloom ?? bloomT)) * Math.min(1, dt * 0.5);
    uniforms.uBloom.value = this.seasonVals.bloom;
    const windT = this.sky.id === 'wind' ? 1 + 2.4 * special : weather === 'rain' ? 1.8 : weather === 'cloudy' ? 1.3 : 1;
    uniforms.uWind.value += (windT * (this.settings.reducedMotion ? 0.4 : 1) - uniforms.uWind.value) * Math.min(1, dt * 0.3);
    this.particles.wind = uniforms.uWind.value;
    return { daylight: this.night < 0.5 ? 1 - this.night : 0, night: this.night };
  }

  // Six real lights are shared by all lamps, windows and fires: the nearest
  // ones have them. A light that moves on to another lamp fades out and in, so
  // nothing blinks as you walk through a big village.
  assignLights(dt, night) {
    const src = [...this.buildings.lightSources(), ...this.modules.lightSources(night), ...this.folk.lights].filter((l) => l.intensity > 0.05);
    src.sort((a, b) => a.pos.distanceToSquared(this.target) - b.pos.distanceToSquared(this.target));
    const near = new Set(src.slice(0, this.pointLights.length));
    for (const L of this.pointLights) if (near.has(L.src)) near.delete(L.src); else L.fading = true;
    const waiting = [...near], boost = lightBoost(this.game.state);
    for (const L of this.pointLights) {
      if (L.fading) {
        L.k = Math.max(0, (L.k ?? 0) - dt * 2);
        if (L.k === 0) { L.src = waiting.shift() ?? null; L.fading = false; }
      } else L.k = Math.min(1, L.k + dt * 2);
      const s = L.src;
      if (!s) { L.intensity = 0; continue; }
      L.position.copy(s.pos); L.color.copy(s.color); L.distance = s.distance * boost; L.intensity = s.intensity * boost * L.k;
    }
  }

  // A small push of the view along the swing, felt more than seen. Decays in
  // a fraction of a second; skipped with reduced motion.
  nudge(dir, amp) { this.nudgeV = { x: dir.x * amp, z: dir.z * amp, t: 0 }; }
  updateNudge(dt) {
    const v = this.nudgeV;
    if (!v) { this.nudgeOff = null; return; }
    v.t += dt;
    const k = v.t < 0.04 ? v.t / 0.04 : Math.max(0, 1 - (v.t - 0.04) / 0.22);
    this.nudgeOff = { x: v.x * k, z: v.z * k };
    if (v.t > 0.26) this.nudgeV = null;
  }

  update(dt, ctx) {
    this.clock += dt;
    uniforms.uTime.value = this.clock;
    const reduced = this.settings.reducedMotion;
    // Camera easing
    const p = this.game.state.player;
    if (this.riding) this.targetGoal.set(this.riding.x, 0, this.riding.z); // the camera goes along with a boat
    else if (this.perch) { this.targetGoal.set(this.perch.x, 0, this.perch.z); this.follow = true; } else if (this.follow) { this.targetGoal.set(p.x, 0, p.z); const at = ctx.busy?.at; if (at && Math.hypot(at.x - p.x, at.z - p.z) < 9) this.targetGoal.lerp(new THREE.Vector3(at.x, 0, at.z), 0.62); }
    const gl = this.gliding; if (gl && this.follow) this.endGlide(); // one has walked on
    else if (gl && ((Math.hypot(this.target.x - gl.x, this.target.z - gl.z) < 1 && (gl.t += dt) > gl.hold) || (gl.all = (gl.all ?? 0) + dt) > gl.hold + 6)) this.endGlide();
    if (reduced && gl) this.target.copy(this.targetGoal); // there and back in one cut each
    this.target.lerp(this.targetGoal, Math.min(1, dt * (this.gliding ? 2.4 : this.follow ? 4 : 10)));
    // With reduced motion the camera turns and zooms in one quick cut rather
    // than a sweep: a short jump is easier on the stomach than a swing.
    this.atWork = ctx.busy?.sp ? ctx.busy : null; this.updateLean(dt, ctx.busy);
    this.zoom += (this.zoomTarget - this.zoom) * (reduced ? 1 : Math.min(1, dt * 8));
    this.azimuth += (this.azimuthTarget - this.azimuth) * (reduced ? 1 : Math.min(1, dt * 6));
    this.arrived(dt);
    const liftGoal = this.perch ? this.perch.y * 0.6 : this.follow ? Math.max(0, (ctx.onBridge || 0) - 0.3) : (this.lift || 0);
    this.lift = (this.lift || 0) + (liftGoal - (this.lift || 0)) * Math.min(1, dt * 4);
    this.updateNudge(ctx.realDt ?? dt);
    this.chosen = ctx.selected ?? null;
    // Mastery shimmer: a slow trickle of motes over special trees and
    // landmarks not yet visited.
    this.shimmerT = (this.shimmerT || 0) - dt;
    if (this.shimmerT <= 0 && ctx.shimmer?.length) {
      this.shimmerT = this.settings.reducedMotion ? 1.2 : 0.35;
      for (const sp of ctx.shimmer) {
        const y = this.heightAt(sp.x, sp.z);
        const c = sp.kind === 'old' ? '#fff0b8' : sp.kind === 'golden' ? '#ffd36a' : sp.kind === 'ancient' ? '#f4e3a0' : '#e8f4ff';
        this.particles.mote(new THREE.Vector3(sp.x + (Math.random() - 0.5) * 1.6, y + 0.4 + Math.random() * (sp.kind === 'old' ? 1 : sp.kind === 'landmark' ? 2 : 3.5), sp.z + (Math.random() - 0.5) * 1.6), c, 0.03);
      }
    }
    this.updateCamera();

    const { daylight, night } = this.updateAtmosphere(dt);
    // Character
    const c = this.character;
    c.group.position.set(p.x, this.heightAt(p.x, p.z) + (ctx.onBridge || 0), p.z);
    // Sitting on a bench: the forester sits on its seat, not beside it.
    if (c.seat && (c.rest === 'bench' || c.rest === 'bed')) c.group.position.set(c.seat.x, c.seat.y ?? this.heightAt(c.seat.x, c.seat.z), c.seat.z);
    // Up in, or out on, something large (main.js: useLarge).
    if (this.perch) c.group.position.set(this.perch.x, this.heightAt(this.perch.x, this.perch.z) + this.perch.y, this.perch.z);
    c.setNight(night);
    c.outline.visible = !ctx.photo;
    c.update(dt, reduced);
    this.fishing.update(ctx.realDt ?? dt, ctx.fishing ?? null, c.tool, reduced);
    const playerPos = c.group.position;
    this.sites.update(dt); this.brook.update(dt, this.clock, reduced); this.gather.update(dt, this.game.state.player, reduced); this.turning.update(dt, this.game.state.player, reduced, this.camera); this.flames.update(this.camera);
    this.seasonal.update(dt, playerPos, reduced);
    this.visitors.update(dt, reduced); this.folk.update(dt, this.clock, night, reduced);
    this.cat.update(dt, this.clock, reduced);
    this.forest.update(dt, playerPos, reduced); this.soil.update(dt);
    this.buildings.update(dt, this.clock, night, this.night, reduced, ctx.activeStations);
    this.lightTimer -= dt;
    this.modules.update(dt, reduced);
    this.assignLights(dt, night);
    this.wildlife.update(dt, playerPos, daylight, night, this.game.season.id, reduced, this.weatherFx.wet);
    this.rain.update(dt, { target: this.target, azimuth: this.azimuth, wet: this.game.season.id === 'winter' ? 0 : this.weatherFx.wet, night, heightAt: this.heightAt });
    // Weather particles
    const w = this.game.state.weather.type;
    if (w === 'rain') this.particles.rainAround(this.target, Math.round(dt * 260));
    if (w === 'snow' || (this.game.season.id === 'winter' && w === 'cloudy')) this.particles.snowAround(this.target, Math.round(dt * (w === 'snow' ? 70 : 15)));
    // Gentle leaf fall in autumn
    if (this.seasonVals.autumn > 0.4 && Math.random() < dt * 2.5 && !reduced) {
      const trees = this.forest.proxies();
      const m = trees[Math.floor(Math.random() * trees.length)];
      if (m && m.position.distanceTo(this.target) < 14) this.particles.fallingLeaf(m.position.clone().add(new THREE.Vector3(0, 2 * m.scale.y, 0)), '#d08a3a');
    }
    this.sky.update(dt, this, reduced);
    this.particles.update(dt, this.heightAt);
    this.makeWay();
    // Selection ring & marker
    if (ctx.selected) {
      const tr = ctx.selected;
      this.ring.visible = true;
      this.ring.position.set(tr.x + 0.5, this.heightAt(tr.x + 0.5, tr.z + 0.5) + 0.05, tr.z + 0.5);
      const s = 1 + Math.sin(this.clock * 4) * 0.05;
      this.ring.scale.setScalar(s * (tr.stage === 4 ? 1.6 : 1));
    } else this.ring.visible = false;
    this.updateBeacon(dt, ctx.hintTree, reduced); if (ctx.photo) this.beacon.visible = false; // not in pictures
    if (ctx.walkTarget) {
      this.marker.position.set(ctx.walkTarget[0], this.heightAt(ctx.walkTarget[0], ctx.walkTarget[1]) + 0.05, ctx.walkTarget[1]);
      this.marker.material.opacity = 0.5 + Math.sin(this.clock * 5) * 0.2;
    } else this.marker.material.opacity *= 0.9;
    // From the balloon, or far off, everything is in view at once; the shadows can
    // take it a little slower. They are half of what is drawn.
    { const m = this.renderer.shadowMap, every = ctx.photo ? 1 : this.folk?.aloft === 'balloon' ? 4 : this.zoom < WIDE ? 2 : 1; m.autoUpdate = false; if ((this.shadowTick = (this.shadowTick ?? 0) - 1) <= 0) { this.shadowTick = every; m.needsUpdate = true; } }
    this.renderer.render(this.scene, this.camera);
  }

  // A square picture of one place, always seen from the same side and at the
  // same hour (core/views.js). Whoever plays never sees it happen: the frame
  // after it is drawn before the screen is.
  view({ x, z }, hour, side, tiles = 21) {
    const { target, azimuth, azimuthTarget, zoom, zoomTarget, photoTime, lift, follow, nudgeV } = this, was = target.clone(), dim = this.weatherFx.dim, a = this.aspect;
    const zoomed = (a < 0.9 ? 19 : 15) / (a < 1 ? tiles / a : tiles);
    Object.assign(this, { azimuth: Math.PI / 4, azimuthTarget: Math.PI / 4, zoom: zoomed, zoomTarget: zoomed, photoTime: hour, plain: true, lift: 0, follow: false, nudgeV: null }); target.set(x, 0, z); const goal = this.targetGoal.clone(); this.targetGoal.set(x, 0, z); this.weatherFx.dim = 0;
    const c = document.createElement('canvas'); c.width = c.height = side;
    try { this.update(0, { photo: true, activeStations: new Set() }); const from = this.renderer.domElement, q = Math.min(from.width, from.height); c.getContext('2d').drawImage(from, (from.width - q) / 2, (from.height - q) / 2, q, q, 0, 0, side, side); }
    finally { this.plain = false; this.shadowTick = 0; Object.assign(this, { azimuth, azimuthTarget, zoom, zoomTarget, photoTime, lift, follow, nudgeV }); target.copy(was); this.targetGoal.copy(goal); this.weatherFx.dim = dim; }
    return c.toDataURL('image/jpeg', 0.8);
  }
  // Capture the current frame (for photo mode).
  capture() {
    this.renderer.render(this.scene, this.camera);
    const from = this.renderer.domElement, c = document.createElement('canvas');
    [c.width, c.height] = fitWithin(from.width, from.height, PICTURE_SIDE);
    c.getContext('2d').drawImage(from, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.86);
  }
}

// ---- Offscreen thumbnails for the build menu and journal.
let thumbRenderer = null, thumbScene = null, thumbCam = null;
const thumbCache = new Map();
function thumbSetup() {
  if (thumbRenderer) return;
  thumbRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  thumbRenderer.debug.checkShaderErrors = location.search.includes('autostart'); // as above: asking makes the game wait
  thumbRenderer.setSize(192, 144);
  thumbRenderer.setPixelRatio(1.5);
  thumbRenderer.outputColorSpace = THREE.SRGBColorSpace;
  thumbRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  thumbScene = new THREE.Scene();
  thumbScene.add(new THREE.HemisphereLight('#e8f0f4', '#6a604c', 1.6));
  const d = new THREE.DirectionalLight('#fff4e0', 2.6); d.position.set(4, 8, 6); thumbScene.add(d);
  thumbCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
}
// Portraits: the forester in Settings, patrons in the journal and when you
// talk to them. The last few are kept.
const portraits = new Map();
let sitter = null;
export function portraitOf(settings) {
  const key = JSON.stringify(lookOf(settings));
  if (portraits.has(key)) return portraits.get(key);
  thumbSetup();
  const who = sitter ??= new Character(settings, true);
  who.setLook(settings);
  who.heading = who.targetHeading = 0.35; who.blink = 1;
  who.update(1, true); who.blink = 1; who.update(0.01, true);
  thumbScene.add(who.group);
  Object.assign(thumbCam, { left: -0.68, right: 0.68, top: 0.5, bottom: -0.52 });
  thumbCam.position.set(0, 1.25, 5); thumbCam.lookAt(0, 0.86, 0); thumbCam.updateProjectionMatrix();
  thumbRenderer.render(thumbScene, thumbCam);
  thumbScene.remove(who.group);
  if (portraits.size >= 12) portraits.delete(portraits.keys().next().value);
  portraits.set(key, thumbRenderer.domElement.toDataURL());
  return portraits.get(key);
}
const FACING = { deer: -0.55, fox: -0.5, chamois: -0.55, swan: -0.4, heron: -0.5, otter: -0.6, snail: -0.6, hare: -0.4, hedgehog: -0.3, marmot: 0.1, firefly: 2.5, dragonfly: -0.2 }; // so that long ones are seen from the side
// How large a model looks from where the pictures are taken, and its middle.
function seenFrom(root) {
  const back = new THREE.Vector3(1, 0.8, 1).normalize(), right = new THREE.Vector3(1, 0, -1).normalize(), up = back.clone().cross(right), v = new THREE.Vector3(), box = new THREE.Box2(), q = new THREE.Vector2();
  root.updateMatrixWorld(true);
  root.traverseVisible((o) => { const p = o.isMesh && o.geometry.attributes.position; if (p) for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); box.expandByPoint(q.set(v.dot(right), v.dot(up))); } });
  const c = box.getCenter(new THREE.Vector2());
  return { w: box.max.x - box.min.x, h: box.max.y - box.min.y, at: right.multiplyScalar(c.x).addScaledVector(up, c.y) };
}
export const hasThumbnail = (kind, id, material) => thumbCache.has(`${kind}|${id}|${material || ''}`);
const thumbKey = (kind, id, material, mend) => `${kind}|${id}|${material || ''}${mend ? JSON.stringify(mend) : ''}`;
export function thumbnail(kind, id, material, mend = null) {
  const key = thumbKey(kind, id, material, mend);
  if (thumbCache.has(key)) return thumbCache.get(key);
  thumbSetup();
  const url = shoot(sitting(kind, id, material, mend), kind);
  thumbCache.set(key, url);
  return url;
}
// The same, but the browser makes the programs beside the game first (ui.js: drawAhead).
let drawing = false;
export const drawingThumbnail = () => drawing;
export async function readyThumbnail(kind, id, material, mend = null) {
  if (drawing) return; drawing = true;
  try {
    thumbSetup(); const holder = sitting(kind, id, material, mend);
    await thumbRenderer.compileAsync(holder, thumbCam, thumbScene);
    await new Promise((r) => setTimeout(r, 0));
    const key = thumbKey(kind, id, material, mend); if (!thumbCache.has(key)) thumbCache.set(key, shoot(holder, kind));
  } catch (e) { console.warn('panel picture', e); } finally { drawing = false; }
}
// Somebody or something to take a picture of, and the picture.
function sitting(kind, id, material, mend = null) {
  let obj;
  if (kind === 'building') {
    const [type, up] = id.split('+'), kit = buildModel(type, material, 0, { upper: true, picture: true, up: +up || 0, mend }); obj = kit.group;
    for (const f of kit.anim) f(0.4, false);
    for (const g of kit.glows) g.emissiveIntensity = kit.fire ? 1 : 0.75; // fires burn and lamps are lit
  }
  else if (kind === 'piece') { obj = new THREE.Group(); obj.add(pieceModel(JSON.parse(id))); obj.rotation.y = 0.5; }
  else if (kind === 'animal') { obj = animalPortrait(id); obj.rotation.y = FACING[id] ?? 0.35; }
  else if (kind === 'fish') { obj = new THREE.Group(); const f = fishModel(FISH.find((q) => q.id === id)); f.rotation.x = Math.PI / 2; obj.add(f); obj.rotation.y = -Math.PI / 4; }
  else obj = new THREE.Mesh(treeGeometry(id, 1, 3), treeMaterial);
  const holder = new THREE.Group(); holder.add(obj); return holder;
}
function shoot(holder, kind) {
  thumbScene.add(holder);
  const box = new THREE.Box3().setFromObject(holder);
  const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
  let r = Math.max(size.x, size.y, size.z) * 0.62;
  const aspect = 192 / 144;
  if (kind === 'building' || kind === 'piece') { const f = seenFrom(holder); r = Math.max(f.h / 2, f.w / 2 / aspect, 0.3) * 1.06; center.copy(f.at); }
  thumbCam.left = -r * aspect; thumbCam.right = r * aspect; thumbCam.top = r; thumbCam.bottom = -r;
  thumbCam.position.copy(center).add(new THREE.Vector3(1, 0.8, 1).normalize().multiplyScalar(20));
  thumbCam.lookAt(center);
  thumbCam.updateProjectionMatrix();
  thumbRenderer.render(thumbScene, thumbCam);
  const url = thumbRenderer.domElement.toDataURL('image/png');
  thumbScene.remove(holder);
  return url;
}
