// Procedural soundscape: every sound is synthesised with WebAudio, so the
// game ships no audio files and the ambience never loops audibly.
//
// Buses: master → { music, ambience, sfx }. ASMR mode lifts close, detailed
// sounds (chopping, footsteps, fire, leaves) and lowers the music.

import { Conductor, SWING, TUNES, stepOf } from '../data/music.js';
import { foleyFor } from '../data/foley.js';
import { STRINGS } from '../data/strings.js';

const PENTA = [0, 2, 4, 7, 9]; // major pentatonic degrees
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

const LEADS = new Set(['kalimba', 'bell', 'hum', 'piano']);
export class AudioEngine {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.started = false;
    this.amb = {};
    this.conductor = new Conductor(); this.musicAt = 0;
    this.lastStep = 0;
  }

  // Must be called from a user gesture.
  start() {
    if (this.started) { this.ctx?.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 3;
    this.master.connect(comp).connect(ctx.destination);
    this.music = ctx.createGain(); this.ambience = ctx.createGain(); this.sfx = ctx.createGain();
    this.reverb = this.makeReverb(3.2);
    this.reverbIn = ctx.createGain(); this.reverbIn.gain.value = 0.5;
    // The reverb tail is made of white noise; a lowpass keeps it warm, not hissy.
    const warm = ctx.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 3800; warm.Q.value = 0.5;
    this.reverbIn.connect(this.reverb).connect(warm).connect(this.master);
    // The ambience is softened above ~6 kHz: nature has little real energy up there.
    const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 6000; soft.Q.value = 0.5;
    this.ambience.connect(soft).connect(this.master);
    for (const b of [this.music, this.sfx]) b.connect(this.master);
    this.music.connect(this.reverbIn);
    // Echo follows the volume of the sound it belongs to.
    this.ambienceVerb = ctx.createGain(); this.sfxVerb = ctx.createGain();
    this.ambienceVerb.connect(this.reverbIn); this.sfxVerb.connect(this.reverbIn);
    this.noise = this.makeNoise(4);
    this.brown = this.makeBrown(4);
    this.setupAmbience();
    this.applyVolumes();
    this.started = true;
  }

  // Up from silence, the first time anything is heard; and the small sound of setting out.
  rise(secs) { if (!this.ctx) return; const t = this.ctx.currentTime, g = this.master.gain; g.cancelScheduledValues(t); g.setValueAtTime(0, t); g.linearRampToValueAtTime(this.settings.master, t + secs); }
  leaving() { if (!this.started) return; [0, 7, 12].forEach((n, i) => this.pluck(midi(62 + n), 0.05, this.sfx, 2.6, i * 0.32)); }
  applyVolumes() {
    if (!this.ctx) return;
    const s = this.settings, t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(s.master, t, 0.1);
    this.music.gain.setTargetAtTime(s.music, t, 0.2);
    this.ambience.gain.setTargetAtTime(s.ambience * 0.9, t, 0.2);
    this.ambienceVerb.gain.setTargetAtTime(s.ambience, t, 0.2);
    this.sfxVerb.gain.setTargetAtTime(s.sfx, t, 0.1);
    this.sfx.gain.setTargetAtTime(s.sfx * (s.asmr ? 1.25 : 1), t, 0.1);
  }

  makeNoise(sec) {
    const b = this.ctx.createBuffer(1, this.ctx.sampleRate * sec, this.ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  makeBrown(sec) {
    const b = this.ctx.createBuffer(1, this.ctx.sampleRate * sec, this.ctx.sampleRate);
    const d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
    return b;
  }
  makeReverb(sec) {
    const ctx = this.ctx, len = ctx.sampleRate * sec;
    const b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    const conv = ctx.createConvolver(); conv.buffer = b; return conv;
  }
  loopNoise(buffer, filterType, freq, q, gain, bus) {
    const src = this.ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
    src.loopStart = Math.random(); src.loopEnd = buffer.duration;
    const f = this.ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
    const g = this.ctx.createGain(); g.gain.value = gain;
    src.connect(f).connect(g).connect(bus);
    src.start();
    return { src, f, g };
  }

  setupAmbience() {
    const a = this.amb;
    // No constant hiss: wind and leaves follow gusts (see update), the stream
    // is a low wash with bubbles on top, and rain is soft rather than bright.
    a.wind = this.loopNoise(this.brown, 'lowpass', 400, 0.5, 0, this.ambience);
    a.leaves = this.loopNoise(this.brown, 'bandpass', 1300, 0.6, 0, this.ambience);
    a.stream = this.loopNoise(this.brown, 'bandpass', 650, 0.7, 0, this.ambience);
    a.stream2 = this.loopNoise(this.brown, 'lowpass', 300, 0.6, 0, this.ambience);
    a.rain = this.loopNoise(this.noise, 'bandpass', 1500, 0.45, 0, this.ambience);
    a.rainLow = this.loopNoise(this.brown, 'lowpass', 700, 0.5, 0, this.ambience);
    this.gust = 0.3; this.gustGoal = 0.3; this.gustTimer = 0; this.bubbleTimer = 0;
    a.fire = this.loopNoise(this.brown, 'lowpass', 400, 0.7, 0.0, this.ambience);
    this.birdTimer = 1; this.cricketTimer = 0; this.owlTimer = 20; this.crackleTimer = 0; this.chimeTimer = 5;
  }

  // Called every frame with the world context.
  update(dt, ctx) {
    if (!this.started) return;
    const now = this.ctx.currentTime;
    const a = this.amb, s = this.settings;
    const set = (node, v, tc = 0.8) => node.g.gain.setTargetAtTime(v, now, tc);
    // Gusts: the wind picks a new strength every few seconds and eases
    // towards it, with long calm spells. Wind and leaves both follow it.
    this.gustTimer -= dt;
    if (this.gustTimer <= 0) {
      this.gustTimer = 2.5 + Math.random() * 5;
      this.gustGoal = Math.random() < 0.35 ? 0.05 + Math.random() * 0.15 : 0.3 + Math.random() * 0.7;
    }
    this.gust += (this.gustGoal - this.gust) * Math.min(1, dt * 0.6);
    const weatherK = ctx.weather === 'rain' ? 1.5 : ctx.weather === 'cloudy' ? 1.2 : 1;
    const g = this.gust * weatherK * ({ wind: 2.4, fog: 0.25, snow: 0.2, aurora: 0.3 }[ctx.sky] ?? 1);
    set(a.wind, 0.06 + 0.16 * g, 1.2);
    a.wind.f.frequency.setTargetAtTime(220 + 300 * g, now, 1.2);
    set(a.leaves, (ctx.season === 'winter' ? 0.01 : 0.05) * g * g * (s.asmr ? 1.5 : 1), 0.9);
    a.leaves.f.frequency.setTargetAtTime(900 + 900 * g, now, 1);
    set(a.stream, 0.1 * ctx.waterNear);
    set(a.stream2, 0.16 * ctx.waterNear);
    set(a.rain, ctx.weather === 'rain' ? 0.035 : 0, 2);
    set(a.rainLow, ctx.weather === 'rain' ? 0.14 : 0, 2);
    // The stream babbles: small rising bubbles over the low wash.
    this.bubbleTimer -= dt;
    if (ctx.waterNear > 0.15 && this.bubbleTimer <= 0) { this.bubbleTimer = 0.05 + Math.random() * 0.22; this.bubble(ctx.waterNear); }
    set(a.fire, 0.35 * ctx.fireNear * (s.asmr ? 1.4 : 1), 0.5);

    // Birdsong by day, crickets and owls by night.
    this.birdTimer -= dt;
    if (this.birdTimer <= 0) {
      this.birdTimer = ctx.night > 0.5 ? 999 : 1.5 + Math.random() * 5 / (1 + ctx.birds);
      if (ctx.night < 0.5 && ctx.weather !== 'rain' && ctx.season !== 'winter' && ctx.sky !== 'wind') this.bird();
      else if (ctx.season === 'winter' && Math.random() < 0.3) this.bird(true);
    }
    // Geese, far up: two soft notes, answered.
    this.gooseTimer = (this.gooseTimer ?? 0) - dt;
    if (ctx.sky === 'geese' && this.gooseTimer <= 0) { this.gooseTimer = 0.5 + Math.random() * 1.8; const f = 300 + Math.random() * 90; this.pluck(f, 0.02, this.ambience, 0.25); this.pluck(f * 1.32, 0.026, this.ambience, 0.3, 0.13); }
    if (ctx.night > 0.5) this.birdTimer = Math.min(this.birdTimer, 5);
    this.cricketTimer -= dt;
    if (ctx.night > 0.5 && ctx.season !== 'winter' && this.cricketTimer <= 0) { this.cricketTimer = 0.4 + Math.random() * 0.6; this.cricket(); }
    this.owlTimer -= dt;
    if (ctx.night > 0.7 && this.owlTimer <= 0) { this.owlTimer = 25 + Math.random() * 40; this.owl(); ctx.onOwl?.(); }
    this.crackleTimer -= dt;
    if (ctx.fireNear > 0.05 && this.crackleTimer <= 0) { this.crackleTimer = 0.05 + Math.random() * 0.3; this.crackle(ctx.fireNear); }
    this.chimeTimer -= dt;
    if (ctx.chimesNear > 0.05 && this.chimeTimer <= 0) { this.chimeTimer = 2 + Math.random() * 5; this.chime(ctx.chimesNear); }

    this.updateMusic(ctx);
  }

  // ---------- Music
  // Plays the loop in data/music.js, a second and a half ahead of the clock so
  // that a slow frame never leaves a hole in it.
  updateMusic(ctx) {
    // Somebody is playing: the tune stays as it is, and leaves the melody to them.
    if (this.accompany) ctx = this.accompany.ctx ??= ctx;
    const now = this.ctx.currentTime;
    if (!this.musicAt || this.musicAt < now - 0.05) this.musicAt = now + 0.3; // first note, or back from a pause
    while (this.musicAt < now + 1.5) {
      const { key, secs, odd, notes } = this.conductor.step(ctx);
      const t = this.musicAt + (odd ? secs * SWING : 0);
      for (const n of notes) if (!this.accompany || !LEADS.has(n.voice)) this.playNote(n, key, t, secs);
      this.musicAt += secs;
    }
  }
  // `on`: the player's own tune has the melody for now.
  setAccompany(on) { this.accompany = on ? { ctx: null } : null; }
  get eighth() { return this.conductor.tune ? stepOf(this.conductor.tune) : 0.47; }
  // A thin metal string over a hollow box: a fingertip, a bright edge that is
  // gone at once, and a long warm ring.
  string(semis, vol = 0.16, pan = 0) {
    const ctx = this.ctx, t = ctx.currentTime + 0.004, freq = midi((this.conductor.tune ? TUNES[this.conductor.tune].key : 62) + semis), out = this.panTo(pan, this.sfx), wet = this.panTo(pan, this.sfxVerb), ring = 3.4 - semis * 0.07;
    for (const [mul, k, dur] of [[1, 1, ring], [2.003, 0.34, ring * 0.55], [3.01, 0.12, 0.7], [4.02, 0.05, 0.3]]) {
      if (freq * mul > 3400) continue;
      const o = ctx.createOscillator(); o.frequency.value = freq * mul;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * k, t + 0.007); g.gain.exponentialRampToValueAtTime(vol * k * 0.3, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + dur);
    }
    this.puff(700, 1.4, vol * 1.6, 0.03, t, out);
  }
  // A bird somewhere in the woods sings the end of your phrase back, high and
  // a little slurred. At night it is an owl, who has only the one tune.
  answer(semis, night = false) {
    if (night) return this.owl();
    const ctx = this.ctx, key = this.conductor.tune ? TUNES[this.conductor.tune].key : 62, pan = Math.random() < 0.5 ? -0.6 : 0.6, out = this.panTo(pan, this.ambience), wet = this.panTo(pan, this.ambienceVerb);
    let up = 24; while (up > 12 && midi(key + Math.max(...semis) + up) > 2900) up -= 12;
    semis.forEach((n, i) => {
      const t = ctx.currentTime + 0.05 + i * 0.27 + Math.random() * 0.02, f = midi(key + n + up), len = i === semis.length - 1 ? 0.42 : 0.2, o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(f * 0.93, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.045);
      if (i === semis.length - 1) for (let k = 1; k <= 5; k++) o.frequency.linearRampToValueAtTime(f * (k % 2 ? 1.012 : 0.99), t + 0.1 + k * 0.05);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.1, t + 0.03); g.gain.linearRampToValueAtTime(0.065, t + len * 0.6); g.gain.linearRampToValueAtTime(0, t + len);
      o.connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + len + 0.03);
    });
  }
  playNote(n, key, t, secs) {
    const len = (n.len || 1) * secs, late = Math.random() * 0.014; // nobody plays exactly on time
    switch (n.voice) {
      case 'pad': n.chord.forEach((c) => this.pad(midi(key + c - 12), len * 1.25, 0.02, t)); break;
      case 'bass': this.felt(midi(key + n.n), 0.12, len, t, 420, 0); break;
      case 'felt': this.felt(midi(key + n.n - 12), 0.075 + Math.random() * 0.02, len, t + late, 1100, -0.2); break;
      case 'piano': this.felt(midi(key + n.n), 0.1 + Math.random() * 0.02, len, t + late, 1500, 0.15); break;
      case 'kalimba': this.kalimba(midi(key + n.n), 0.1 + Math.random() * 0.02, len, t + late); break;
      case 'hum': this.hum(midi(key + n.n - 12), 0.06 + Math.random() * 0.008, len, t + late); break;
      case 'bell': this.bell(midi(key + n.n), 0.075 + Math.random() * 0.015, len, t + late); break;
      case 'tap': this.tap(n.pan, n.soft ? 0.1 : 0.2, t + late); break;
      case 'drop': this.drop(n.pan, t + late); break;
    }
  }
  panTo(x, bus = this.music) { const p = this.ctx.createStereoPanner(); p.pan.value = x; p.connect(bus); return p; }
  // A piano played through felt: round, with the soft thump of the hammer.
  felt(freq, vol, len, t, bright, pan) {
    const ctx = this.ctx, out = this.panTo(pan), end = t + len + 1.4;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(bright, t); lp.frequency.exponentialRampToValueAtTime(bright * 0.5, t + 0.8);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.018); g.gain.exponentialRampToValueAtTime(vol * 0.35, t + len); g.gain.exponentialRampToValueAtTime(0.0001, end);
    lp.connect(g).connect(out);
    for (const [type, mul, k] of [['triangle', 1, 0.8], ['sine', 2, 0.22]]) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq * mul; const og = ctx.createGain(); og.gain.value = k;
      o.connect(og).connect(lp); o.start(t); o.stop(end);
    }
    this.puff(260, 1, vol * 0.9, 0.05, t, out);
  }
  // A thumb piano: a warm tone with a short wooden pluck on top.
  kalimba(freq, vol, len, t) {
    const ctx = this.ctx, out = this.panTo(0.18), end = t + len + 1.6;
    for (const [mul, k, dur] of [[1, 1, end - t], [2, 0.16, 0.5], [3.9, 0.07, 0.09]]) {
      if (freq * mul > 3400) continue;
      const o = ctx.createOscillator(); o.frequency.value = freq * mul;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * k, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(out); o.start(t); o.stop(t + dur);
    }
    this.puff(1100, 2, vol * 1.5, 0.03, t, out);
  }
  // A small glass bell, struck with a fingertip: slow to arrive, long to fade.
  // Somebody humming with their mouth closed: slow to start, a little unsteady.
  hum(freq, vol, len, t) {
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    const wob = c.createOscillator(), depth = c.createGain(), end = t + len * 0.95;
    o.type = 'triangle'; o2.type = 'sine'; o.frequency.setValueAtTime(freq * 0.985, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.12); o2.frequency.value = freq * 2.003;
    wob.frequency.value = 4.6 + Math.random() * 0.6; depth.gain.setValueAtTime(0, t); depth.gain.linearRampToValueAtTime(freq * 0.006, t + Math.min(len, 0.9)); wob.connect(depth); depth.connect(o.frequency);
    f.type = 'lowpass'; f.frequency.value = 720; f.Q.value = 0.8;
    const g2 = c.createGain(); g2.gain.value = 0.16;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.16, len * 0.3)); g.gain.setValueAtTime(vol, Math.max(t + 0.17, end - 0.25)); g.gain.linearRampToValueAtTime(0.0001, end + 0.12);
    o.connect(f); o2.connect(g2).connect(f); f.connect(g).connect(this.panTo(0.25));
    for (const x of [o, o2, wob]) { x.start(t); x.stop(end + 0.15); }
  }
  bell(freq, vol, len, t) {
    const ctx = this.ctx, out = this.panTo(-0.15), end = t + len + 2.2;
    for (const [mul, k, dur] of [[1, 1, end - t], [2.01, 0.22, 1.4], [3.02, 0.06, 0.5]]) {
      if (freq * mul > 3400) continue;
      const o = ctx.createOscillator(); o.frequency.value = freq * mul;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * k, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(out); o.start(t); o.stop(t + dur);
    }
  }
  // A short breath of dark noise: the body of every tap and thump.
  puff(freq, q, vol, dur, t, out) {
    const ctx = this.ctx, src = ctx.createBufferSource(); src.buffer = this.brown;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(out); src.start(t, Math.random() * 3, dur + 0.02);
  }
  // Fingertips on a wooden box, right by the ear.
  tap(pan, vol, t) {
    const out = this.panTo(pan), k = this.settings.asmr ? 1.5 : 1;
    for (const [d, v, f] of [[0, 1, 330], [0.055, 0.55, 390]]) {
      const at = t + d, o = this.ctx.createOscillator(), g = this.ctx.createGain(), hz = f * (0.95 + Math.random() * 0.1);
      o.frequency.setValueAtTime(hz, at); o.frequency.exponentialRampToValueAtTime(hz * 0.7, at + 0.05);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol * v * k * 0.4, at + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.075);
      o.connect(g).connect(out); o.start(at); o.stop(at + 0.09);
      this.puff(900, 1.6, vol * v * k * 3.6, 0.035, at, out);
    }
  }
  // One drop of water in a wooden bowl.
  drop(pan, t) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(1150, t + 0.07);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.045, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(g).connect(this.panTo(pan)); o.start(t); o.stop(t + 0.18);
  }
  // Something small and round meets water, `at` seconds from now.
  plop(size = 1, at = 0) {
    if (!this.started) return;
    const t = this.ctx.currentTime + at, o = this.ctx.createOscillator(), g = this.ctx.createGain(), f = 520 - size * 230;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.1, t + 0.05 + size * 0.05);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05 + size * 0.09, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14 + size * 0.12);
    o.connect(g).connect(this.sfx); o.start(t); o.stop(t + 0.3 + size * 0.12);
  }
  // A few people clapping, out of time.
  clap(n = 12) { if (!this.started) return; const t = this.ctx.currentTime + 0.01; for (let i = 0; i < n; i++) this.puff(950 + Math.random() * 700, 1.6, 0.13 * (1 - i / n * 0.6), 0.045, t + i * 0.085 + Math.random() * 0.05, this.sfx); }
  // A ladle going round, and a wide brush over boards.
  slosh() { if (!this.started) return; const t = this.ctx.currentTime + 0.004; this.puff(420 + Math.random() * 160, 1.3, 0.34, 0.1, t, this.sfx); if (Math.random() < 0.4) this.plop(0.15, 0.1); }
  brush() { if (!this.started) return; const t = this.ctx.currentTime + 0.004; this.puff(1300, 0.8, 0.26, 0.09, t, this.sfx); this.puff(1050, 0.8, 0.3, 0.08, t + 0.24, this.sfx); }
  // A curl coming off the lathe: higher and finer towards the heart.
  shave(deep = 0) { if (!this.started) return; const t = this.ctx.currentTime + 0.004; this.puff(900 + deep * 1500 + Math.random() * 220, 1.1 + deep, 0.16, 0.13 + Math.random() * 0.05, t, this.sfx); this.puff(240, 0.8, 0.1, 0.12, t, this.sfx); }
  // What the brook turns, each thing with a small voice of its own.
  tick(tone, vol = 1) {
    if (!this.started) return; const c = this.ctx, t = c.currentTime + 0.005, v = vol * 0.5;
    const ping = (type, a, b, dur, k) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * k, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(this.sfx); g.connect(this.sfxVerb); o.start(t); o.stop(t + dur + 0.03); };
    if (tone === 'tok') { ping('sine', 560, 380, 0.07, 0.13); this.puff(1100, 2, v * 0.12, 0.02, t, this.sfx); }
    else if (tone === 'tink') ping('sine', 1568, 1560, 0.5, 0.035);
    else if (tone === 'peep') ping('sine', 1900, 2300, 0.09, 0.035);
    else if (tone === 'honk') ping('triangle', 262, 330, 0.12, 0.05);
    else if (tone === 'creak') ping('triangle', 150, 185, 0.22, 0.05);
    else if (tone === 'drip') this.plop(0.12);
    else if (tone === 'saw') this.puff(1500, 1.2, v * 0.16, 0.16, t, this.sfx);
    else if (tone === 'puff') this.puff(260, 0.8, v * 0.4, 0.3, t, this.sfx);
    else this.puff(700, 0.9, v * 0.18, 0.13, t, this.sfx);
  }
  // Somebody small and green, who has the last word.
  croak(vol = 1) {
    if (!this.started) return; const c = this.ctx, t = c.currentTime + 0.01, f = c.createBiquadFilter(), g = c.createGain(), o = c.createOscillator(); o.type = 'triangle'; f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = 2.2;
    o.frequency.setValueAtTime(205, t); o.frequency.linearRampToValueAtTime(255, t + 0.32); g.gain.setValueAtTime(0, t);
    for (let k = 0; k < 8; k++) { const a = t + k * 0.034 + (k > 3 ? 0.06 : 0); g.gain.linearRampToValueAtTime(vol * 0.16, a + 0.009); g.gain.linearRampToValueAtTime(0.0001, a + 0.03); }
    o.connect(f).connect(g).connect(this.sfx); g.connect(this.sfxVerb); o.start(t); o.stop(t + 0.42);
  }
  quack(vol = 1, small = false) {
    if (!this.started) return; const c = this.ctx;
    for (let k = 0; k < (small ? 3 : 2); k++) { const t = c.currentTime + 0.01 + k * (small ? 0.13 : 0.21), o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(), p = small ? 1500 : 330; o.type = small ? 'sine' : 'triangle'; f.type = 'lowpass'; f.frequency.value = small ? 3000 : 1300;
      o.frequency.setValueAtTime(p, t); o.frequency.linearRampToValueAtTime(p * (small ? 1.25 : 0.78), t + 0.1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * (small ? 0.025 : 0.06), t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + (small ? 0.09 : 0.15)); o.connect(f).connect(g).connect(this.sfx); g.connect(this.sfxVerb); o.start(t); o.stop(t + 0.2); }
  }
  // A chime over the brook: a wooden tube, brushed by a mast.
  // Somebody hums the tune of the brook to themselves (systems/hums.js).
  humTune(notes, low = false, vol = 1, step = this.eighth) {
    if (!this.started) return; const key = (this.conductor.tune ? TUNES[this.conductor.tune].key : 62) - (low ? 12 : 0); let t = this.ctx.currentTime + 0.08;
    notes.forEach(([g, n], k) => { t += k ? g * step : 0; const next = notes[k + 1]?.[0] ?? 2; this.hum(midi(key + STRINGS[n]), vol * (low ? 0.085 : 0.06), Math.min(next, 2.4) * step, t + Math.random() * 0.02); });
  }
  waterChime(i, vol = 1) {
    if (!this.started) return;
    const ctx = this.ctx, t = ctx.currentTime + 0.004, f = midi((this.conductor.tune ? TUNES[this.conductor.tune].key : 62) + STRINGS[i] + 12), out = this.panTo((i - 3.5) * 0.08, this.sfx), wet = this.panTo((3.5 - i) * 0.08, this.sfxVerb);
    for (const [mul, k, dur] of [[1, 0.17, 1.9 - i * 0.09], [2.76, 0.035, 0.5], [0.5, 0.03, 0.8]]) {
      if (f * mul > 3600) continue;
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * mul;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * k, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + dur + 0.02);
    }
    this.puff(900, 1.6, vol * 0.12, 0.025, t, out);
  }
  // Lake ice: a note that falls into place, long and hollow, and once more from the other shore.
  ice(n, vol = 1) {
    if (!this.started) return;
    const ctx = this.ctx, f = midi(n);
    for (const [at, k, side] of [[0.004, 1, -0.2], [0.95, 0.34, 0.45]]) {
      const t = ctx.currentTime + at, out = this.panTo(side, this.sfx), wet = this.panTo(-side, this.sfxVerb);
      for (const [mul, v, dur] of [[1, 0.13, 2.6], [2, 0.05, 1.5], [3.01, 0.014, 0.7]]) {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f * mul * 1.9, t); o.frequency.exponentialRampToValueAtTime(f * mul, t + 0.3);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * k * v, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + dur + 0.02);
      }
    }
  }
  // In and out, in and out: a low, round rumble.
  purr(secs = 4.2) {
    if (!this.started) return;
    const ctx = this.ctx, t = ctx.currentTime + 0.05, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 330; f.Q.value = 0.4;
    g.gain.setValueAtTime(0, t);
    for (let at = 0, i = 0; at < secs - 0.3; at += 0.7, i++) {
      o.frequency.setValueAtTime(i % 2 ? 23 : 26, t + at);
      g.gain.linearRampToValueAtTime(i % 2 ? 0.1 : 0.16, t + at + 0.3); g.gain.linearRampToValueAtTime(0.02, t + at + 0.68);
    }
    g.gain.linearRampToValueAtTime(0, t + secs);
    o.connect(f).connect(g).connect(this.sfx); o.start(t); o.stop(t + secs + 0.05);
  }
  pad(freq, dur, vol, t = this.ctx.currentTime) {
    const ctx = this.ctx;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + dur * 0.35);
    g.gain.linearRampToValueAtTime(0, t + dur);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
    for (const det of [-6, 5]) {
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = freq; o.detune.value = det;
      o.connect(f); o.start(t); o.stop(t + dur + 0.1);
    }
    f.connect(g).connect(this.music);
  }
  // A soft plucked note. `at` delays it (seconds), scheduled on the audio
  // clock rather than with timers so phrases stay in time.
  pluck(freq, vol, bus = this.sfx, decay = 1.6, at = 0) {
    const ctx = this.ctx, t = ctx.currentTime + at;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq;
    // The bright overtone that gives the pluck its edge; for high notes an
    // octave instead, so nothing rings piercingly.
    const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * (freq * 3 < 3000 ? 3.01 : 2);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    const g2 = ctx.createGain(); g2.gain.setValueAtTime(vol * 0.3, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g); o2.connect(g2).connect(g); g.connect(bus);
    if (bus === this.sfx) g.connect(this.sfxVerb);
    o.start(t); o2.start(t); o.stop(t + decay); o2.stop(t + decay);
  }

  // ---------- Nature
  bird(winter = false) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    // Kept mostly below 4 kHz: synthesised pure tones up there sound shrill,
    // even though real birds sing higher.
    const base = winter ? 2300 : 1700 + Math.random() * 1100;
    const notes = 2 + Math.floor(Math.random() * 5);
    const pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 1.6 - 0.8; pan.connect(this.ambience); pan.connect(this.ambienceVerb);
    const style = Math.floor(Math.random() * 3);
    for (let i = 0; i < notes; i++) {
      const t = t0 + i * (style === 0 ? 0.11 : 0.16) + Math.random() * 0.03;
      const o = ctx.createOscillator(); o.type = 'sine';
      const f = base * (style === 1 ? 1 + (i % 2) * 0.25 : 1 + Math.random() * 0.3);
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * (style === 2 ? 0.65 : 1.2), t + 0.08);
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.03, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      o.connect(g).connect(pan); o.start(t); o.stop(t + 0.12);
    }
  }
  cricket() {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const f = 2700 + Math.random() * 500; // lower than real crickets, to stay gentle
    const pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 2 - 1; pan.connect(this.ambience);
    for (let i = 0; i < 3; i++) {
      const t = t0 + i * 0.06;
      const o = ctx.createOscillator(); o.frequency.value = f;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.012, t + 0.012); g.gain.linearRampToValueAtTime(0, t + 0.04);
      o.connect(g).connect(pan); o.start(t); o.stop(t + 0.05);
    }
  }
  owl() {
    const ctx = this.ctx, t0 = ctx.currentTime;
    [[0, 0.35], [0.55, 0.15], [0.8, 0.6]].forEach(([dt, len]) => {
      const t = t0 + dt;
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(390, t); o.frequency.linearRampToValueAtTime(350, t + len);
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.03, t + 0.05); g.gain.linearRampToValueAtTime(0, t + len);
      o.connect(g); g.connect(this.ambience); g.connect(this.ambienceVerb); o.start(t); o.stop(t + len + 0.05);
    });
  }
  crackle(amt) {
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noise; src.playbackRate.value = 0.5 + Math.random();
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 800 + Math.random() * 1600; f.Q.value = 2.5;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2800;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.2 * amt * (this.settings.asmr ? 1.5 : 1), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    src.connect(f).connect(lp).connect(g).connect(this.ambience); src.start(t, Math.random() * 3, 0.05);
  }
  chime(amt, at = 0) {
    const notes = [74, 78, 81, 85, 86, 90];
    for (let i = 0; i < 3; i++) this.pluck(midi(notes[Math.floor(Math.random() * notes.length)]), 0.025 * amt, this.ambience, 3, at + (i * 180 + Math.random() * 120) / 1000);
  }

  // ---------- Effects
  // A strike on a tree. `voice` is the species' entry in data/foley.js (a
  // plain number, from older callers, means pine).
  chop(voice, tool = 'stone', clean = false, at = 0, level = 1) {
    if (!this.started) return;
    const v = voice && typeof voice === 'object' ? voice : foleyFor('pine');
    const ctx = this.ctx, t = ctx.currentTime + at;
    const out = ctx.createGain(); out.gain.value = level; out.connect(this.sfx);
    const steel = tool === 'steel';
    // Body: a short falling knock, deeper and longer for dense timber.
    const [f0, f1, dk] = v.thunk;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(f0 * (steel ? 1.12 : 1), t); o.frequency.exponentialRampToValueAtTime(f1, t + dk * 0.7);
    const g = ctx.createGain(); g.gain.setValueAtTime(clean ? 0.6 : 0.42, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dk);
    o.connect(g).connect(out); o.start(t); o.stop(t + dk + 0.02);
    // Fibres: a burst of filtered noise.
    const [fc, q, lvl, len] = v.crack;
    const src = ctx.createBufferSource(); src.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fc * (steel ? 1.3 : 1); f.Q.value = q;
    const g2 = ctx.createGain(); g2.gain.setValueAtTime(lvl * (clean ? 1.15 : 0.75), t); g2.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(f).connect(g2); g2.connect(out); g2.connect(this.sfxVerb); src.start(t, Math.random() * 3, len + 0.03);
    // The timber's own ring: a fundamental and a soft inharmonic partial.
    if (v.tone) {
      const [hz, tl, td] = v.tone;
      // A woody inharmonic partial for low tones; high tones get a soft octave
      // instead, so nothing rings in the piercing range.
      for (const [mul, k] of [[1, 1], hz * 2.76 < 2500 ? [2.76, 0.35] : [2, 0.2]]) {
        const r = ctx.createOscillator(); r.type = 'sine'; r.frequency.value = hz * mul;
        const rg = ctx.createGain(); rg.gain.setValueAtTime(tl * k * (clean ? 1.4 : 1), t); rg.gain.exponentialRampToValueAtTime(0.0001, t + td);
        r.connect(rg); rg.connect(out); rg.connect(this.sfxVerb); r.start(t); r.stop(t + td + 0.02);
      }
    }
    // The steel of a good axe on a clean strike.
    if (steel && clean) {
      const r = ctx.createOscillator(); r.frequency.value = 1760; r.type = 'sine';
      const rg = ctx.createGain(); rg.gain.setValueAtTime(0.02, t); rg.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      r.connect(rg).connect(out); r.start(t); r.stop(t + 0.36);
    }
    // Resin and bark: a few small crackles just after.
    const n = Math.round(v.grit * (this.settings.asmr ? 5 : 3));
    for (let i = 0; i < n; i++) {
      const tt = t + 0.04 + Math.random() * 0.14;
      const c = ctx.createBufferSource(); c.buffer = this.noise; c.playbackRate.value = 0.8 + Math.random();
      const cf = ctx.createBiquadFilter(); cf.type = 'bandpass'; cf.frequency.value = 1400 + Math.random() * 1600; cf.Q.value = 3;
      const cg = ctx.createGain(); cg.gain.setValueAtTime(0.06, tt); cg.gain.exponentialRampToValueAtTime(0.0001, tt + 0.025);
      c.connect(cf).connect(cg).connect(out); c.start(tt, Math.random() * 3, 0.04);
    }
  }
  saw(voice) {
    if (!this.started) return;
    const v = voice && typeof voice === 'object' ? voice : foleyFor('pine');
    const ctx = this.ctx, t = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const st = t + i * 0.22;
      const src = ctx.createBufferSource(); src.buffer = this.noise;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(v.saw, st); f.frequency.linearRampToValueAtTime(v.saw * (i ? 0.82 : 1.15), st + 0.2); f.Q.value = 2;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3000; lp.Q.value = 0.5; // rasp, not hiss
      const g = ctx.createGain(); g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(0.4, st + 0.05); g.gain.linearRampToValueAtTime(0, st + 0.21);
      src.connect(f).connect(lp).connect(g).connect(this.sfx); src.start(st, Math.random() * 3, 0.25);
    }
    if (v.tone) {
      const [hz, tl] = v.tone;
      const r = ctx.createOscillator(); r.frequency.value = hz;
      const rg = ctx.createGain(); rg.gain.setValueAtTime(tl * 0.5, t); rg.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      r.connect(rg).connect(this.sfx); r.start(t); r.stop(t + 0.42);
    }
  }
  bubble(amt) {
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine';
    const f0 = 280 + Math.random() * 420;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * (1.6 + Math.random() * 0.6), t + 0.04);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.012 * amt, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    const pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 1.2 - 0.6;
    o.connect(g).connect(pan).connect(this.ambience); o.start(t); o.stop(t + 0.07);
  }
  // The tree gives way: a low groan of the trunk, fibres snapping ever
  // faster, and the crown sweeping through the air. Kept low and warm:
  // nothing here sits in the piercing range above 4 kHz.
  creak() {
    if (!this.started) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 0.7;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.35); g.gain.linearRampToValueAtTime(0.0001, t + 1.25);
    lp.connect(g); g.connect(this.sfx); g.connect(this.sfxVerb);
    for (const det of [1, 1.013]) {
      const o = ctx.createOscillator(); o.type = 'triangle';
      o.frequency.setValueAtTime(96 * det, t); o.frequency.exponentialRampToValueAtTime(58 * det, t + 1.2);
      o.connect(lp); o.start(t); o.stop(t + 1.3);
    }
    // Fibres: short woody snaps, closer together as the cut gives.
    let at = t + 0.12;
    for (let i = 0; i < 8; i++) {
      at += 0.2 * Math.pow(0.78, i) + Math.random() * 0.03;
      const c = ctx.createBufferSource(); c.buffer = this.brown;
      const cf = ctx.createBiquadFilter(); cf.type = 'bandpass'; cf.frequency.value = 600 + Math.random() * 700; cf.Q.value = 2.5;
      const cg = ctx.createGain(); cg.gain.setValueAtTime(0.0001, at); cg.gain.linearRampToValueAtTime(0.35 + i * 0.03, at + 0.004); cg.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
      c.connect(cf).connect(cg).connect(this.sfx); c.start(at, Math.random() * 3, 0.07);
    }
    // The crown sweeping down: a soft whoosh, low and rounded.
    const src = ctx.createBufferSource(); src.buffer = this.brown;
    const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.Q.value = 0.8;
    nf.frequency.setValueAtTime(500, t + 0.7); nf.frequency.linearRampToValueAtTime(1400, t + 1.5);
    const ng = ctx.createGain(); ng.gain.setValueAtTime(0, t + 0.7); ng.gain.linearRampToValueAtTime(0.22, t + 1.4); ng.gain.linearRampToValueAtTime(0, t + 1.8);
    src.connect(nf).connect(ng).connect(this.sfx); src.start(t + 0.7, Math.random(), 1.2);
  }
  thud() {
    if (!this.started) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(35, t + 0.5);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.45, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    o.connect(g); g.connect(this.sfx); g.connect(this.sfxVerb); o.start(t); o.stop(t + 0.8);
    const src = ctx.createBufferSource(); src.buffer = this.brown;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
    const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.35, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    src.connect(f).connect(g2).connect(this.sfx); src.start(t, Math.random(), 1);
    // Branches and leaves settling: a short, soft rustle.
    const s2 = ctx.createBufferSource(); s2.buffer = this.brown;
    const hf = ctx.createBiquadFilter(); hf.type = 'bandpass'; hf.frequency.value = 1100; hf.Q.value = 0.6;
    const g3 = ctx.createGain(); g3.gain.setValueAtTime(0.0001, t); g3.gain.linearRampToValueAtTime(0.18, t + 0.08); g3.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    s2.connect(hf).connect(g3).connect(this.sfx); s2.start(t, Math.random(), 1);
  }
  step(surface = 'grass') {
    if (!this.started) return;
    const now = this.ctx.currentTime;
    if (now - this.lastStep < 0.2) return;
    this.lastStep = now;
    const src = this.ctx.createBufferSource(); src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass';
    f.frequency.value = surface === 'wood' ? 500 : surface === 'snow' ? 1400 : surface === 'sand' ? 1800 : 1000; f.Q.value = surface === 'wood' ? 3 : 0.9;
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; lp.Q.value = 0.5; // a soft footfall, not a hiss
    const g = this.ctx.createGain(); const v = (surface === 'wood' ? 0.22 : 0.1) * (this.settings.asmr ? 1.6 : 1);
    g.gain.setValueAtTime(v, now); g.gain.exponentialRampToValueAtTime(0.0001, now + (surface === 'snow' ? 0.15 : 0.08));
    src.connect(f).connect(lp).connect(g).connect(this.sfx); src.start(now, Math.random() * 3, 0.16);
  }
  // A log set down on the ground: a soft, low knock.
  tapWood() { if (this.started) this.chop(foleyFor('birch'), 'stone', false, 0, 0.13); } // somebody at work, not a blow
  setDown() { if (this.started) this.chop(foleyFor('oak'), 'stone', false, 0, 0.45); }
  pickup(i = 0) { if (this.started) this.pluck(midi(74 + PENTA[i % 5]), 0.16, this.sfx, 0.5); }
  ui() { if (this.started) this.pluck(midi(81), 0.025, this.sfx, 0.25); }
  build() {
    if (!this.started) return;
    // A few hammer taps on timber, then a little chime.
    [0, 0.12, 0.24, 0.36].forEach((d) => this.chop(foleyFor('pine'), 'stone', false, d, 0.4));
    this.chime(1, 0.5);
  }
  // A piece of a house that comes to rest: `k` is how far it has come, and it sounds lighter the higher one gets.
  knock(k = 0, n = 1) {
    if (!this.started) return; const t = this.ctx.currentTime; if (t - (this.knocked ?? -1) < 0.085) return; this.knocked = t;
    this.chop(foleyFor(k < 0.35 ? 'oak' : k < 0.75 ? 'pine' : 'birch'), 'stone', false, Math.random() * 0.02, 0.2 + Math.min(0.12, n * 0.03));
  }
  raised() { if (this.started) this.chime(1, 0.05); }
  success() { if (!this.started) return; [0, 4, 7, 12].forEach((n, i) => this.pluck(midi(74 + n), 0.05, this.sfx, 1.4, i * 0.11)); }
  discover() { if (!this.started) return; [0, 7, 12, 16, 19].forEach((n, i) => this.pluck(midi(69 + n), 0.045, this.sfx, 2, i * 0.14)); }
  // A rising shimmer of notes, kept below the piercing range.
  sparkle() { if (!this.started) return; [0, 4, 7, 11, 14, 19].forEach((n, i) => this.pluck(midi(79 + n), 0.025, this.sfx, 1.2, i * 0.07)); }
  plant(later = 0) {
    if (!this.started) return;
    const t = this.ctx.currentTime + later;
    const src = this.ctx.createBufferSource(); src.buffer = this.brown;
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    src.connect(f).connect(g).connect(this.sfx); src.start(t, Math.random(), 0.4);
    this.pluck(midi(79), 0.04, this.sfx, 0.8, 0.15 + later);
  }
}
