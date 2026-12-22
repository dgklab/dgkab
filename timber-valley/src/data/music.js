// The music: slow, sixteen-bar loops (about a minute each) with close, soft
// sounds in them: fingertips on wood, a palm brushing cloth, a water drop.
// Written out as data; audio/audio.js plays it.
//
// There is a tune for the day, one for the night, one for winter days and one
// for the High Valley. The
// Conductor below picks one and only ever changes at the end of a phrase, with
// a linking bar between them.
//
// Time is counted in eighth notes, eight to a bar. Pitches are semitones above
// the tune's key note.

export const BAR = 8;                  // eighths in a bar
export const PHRASE = 4 * BAR;         // tunes change only between phrases
export const SWING = 0.12;             // off-beats come this much of a step late

const bars = (list) => list.flatMap((bar, b) => bar.map(([s, n, len]) => [b * BAR + s, n, len]));

// ---------- Day, in D. One chord a bar: [bass, ...voicing].
const HOME = [0, 4, 11, 14], B_MINOR = [-3, 0, 4, 7], G = [-7, 4, 9, 12], A_SUS = [-5, 2, 7, 12], F_SHARP = [4, 7, 11, 14], E_MINOR = [2, 5, 9, 12];
const DAY_CHORDS = [
  HOME, B_MINOR, G, A_SUS, HOME, F_SHARP, G, A_SUS,
  E_MINOR, A_SUS, HOME, B_MINOR, E_MINOR, G, A_SUS, HOME,
];
// Melodies, a bar at a time: [eighth, pitch, length in eighths].
const DAY_MELODY = [
  [[0, 16, 3], [3, 14, 1], [4, 11, 4]],
  [[2, 12, 2], [4, 9, 4]],
  [[0, 16, 2], [2, 14, 1], [3, 12, 1], [4, 9, 4]],
  [[2, 7, 2], [4, 14, 4]],
  [[0, 16, 3], [3, 19, 1], [4, 16, 4]],
  [[2, 14, 2], [4, 11, 4]],
  [[0, 12, 2], [2, 14, 2], [4, 16, 2], [6, 14, 2]],
  [[0, 14, 6]],
  [[0, 17, 3], [3, 16, 1], [4, 14, 4]],
  [[2, 12, 2], [4, 14, 4]],
  [[0, 16, 2], [2, 14, 2], [4, 11, 4]],
  [[2, 9, 2], [4, 12, 4]],
  [[0, 14, 3], [3, 12, 1], [4, 9, 4]],
  [[0, 12, 2], [2, 9, 2], [4, 16, 4]],
  [[0, 14, 4], [4, 12, 2], [6, 7, 2]],
  [[0, 12, 8]],
];

// ---------- Night, in A: a lullaby that rocks, with long rests.
const N1 = [0, 4, 7, 14], N4 = [-7, 5, 9, 16], N6 = [-3, 4, 7, 12], N3 = [-8, 7, 11, 14], N2 = [2, 5, 9, 12], N5 = [-5, 2, 5, 12];
const NIGHT_CHORDS = [N1, N4, N1, N4, N6, N3, N4, N5, N1, N4, N6, N5, N2, N5, N1, N1];
const NIGHT_MELODY = [
  [[0, 12, 3], [3, 11, 1], [4, 7, 4]],
  [[0, 9, 6]],
  [[0, 12, 3], [3, 14, 1], [4, 16, 4]],
  [[0, 14, 6]],
  [[2, 16, 2], [4, 12, 4]],
  [[2, 14, 2], [4, 11, 4]],
  [[0, 12, 3], [3, 11, 1], [4, 9, 4]],
  [[0, 7, 6]],
  [],
  [[4, 9, 4]],
  [[0, 12, 4], [4, 7, 4]],
  [[2, 9, 2], [4, 7, 4]],
  [[0, 9, 3], [3, 12, 1], [4, 14, 4]],
  [[0, 14, 2], [2, 12, 2], [4, 9, 4]],
  [[0, 12, 6]],
  [],
];

// ---------- Winter, in G: high, still and glassy, like snow light.
const W1 = [-12, 4, 7, 11], W3 = [-8, -1, 4, 7], W4 = [-7, 0, 4, 9], W6 = [-15, 0, 4, 9], W2 = [-10, 2, 5, 9], W5 = [-5, 2, 7, 12];
const WINTER_CHORDS = [W1, W3, W4, W1, W6, W3, W4, W5, W2, W5, W1, W6, W2, W4, W5, W1];
const WINTER_MELODY = [
  [[0, 7, 2], [2, 11, 2], [4, 14, 4]],
  [[2, 11, 2], [4, 7, 4]],
  [[0, 9, 2], [2, 12, 2], [4, 16, 4]],
  [[0, 14, 6]],
  [[0, 16, 3], [3, 14, 1], [4, 12, 4]],
  [[2, 11, 2], [4, 7, 4]],
  [[0, 9, 3], [3, 11, 1], [4, 12, 4]],
  [[0, 14, 8]],
  [[0, 17, 3], [3, 16, 1], [4, 14, 4]],
  [[2, 12, 2], [4, 14, 4]],
  [[0, 11, 2], [2, 14, 2], [4, 7, 4]],
  [[2, 9, 2], [4, 12, 4]],
  [[0, 9, 3], [3, 12, 1], [4, 14, 4]],
  [[0, 16, 2], [2, 12, 2], [4, 9, 4]],
  [[0, 14, 4], [4, 11, 2], [6, 9, 2]],
  [[0, 7, 8]],
];

// ---------- The High Valley, in C: somebody calling the animals home across a
// lake, and the mountain answering. The fourth is raised in some bars and plain in others, never both
// at once: that is the thin air.
const H1 = [0, 4, 7, 14], H2 = [2, 6, 9, 14], H6 = [-3, 4, 7, 12], H5 = [-5, 2, 7, 11], H3 = [4, 7, 11, 14], H4 = [-7, 0, 4, 9];
const HIGH_CHORDS = [H1, H1, H2, H1, H6, H3, H2, H5, H4, H1, H6, H2, H4, H3, H5, H1];
const HIGH_MELODY = [
  [[0, 7, 2], [2, 14, 1], [3, 12, 5]],
  [[4, 12, 4]],
  [[0, 14, 2], [2, 18, 1], [3, 16, 1], [4, 14, 4]],
  [[4, 14, 1], [5, 12, 3]],
  [[0, 16, 3], [3, 14, 1], [4, 12, 4]],
  [[2, 11, 2], [4, 7, 4]],
  [[0, 9, 2], [2, 14, 2], [4, 18, 4]],
  [[0, 19, 6]],
  [[0, 16, 3], [3, 14, 1], [4, 12, 4]],
  [],
  [[0, 12, 2], [2, 16, 2], [4, 19, 4]],
  [[0, 18, 3], [3, 16, 1], [4, 14, 4]],
  [[2, 12, 2], [4, 9, 4]],
  [[0, 11, 2], [2, 14, 2], [4, 7, 4]],
  [[0, 14, 4], [4, 11, 4]],
  [[0, 12, 8]],
];

// ---------- Company, in F: somebody humming an old tune by the fire while the
// other one listens. Played while a friend spends the evening with you.
const C1 = [0, 4, 7, 12], C6 = [-3, 4, 9, 12], C4 = [-7, 5, 9, 12], C5 = [-5, 2, 7, 11], C2 = [2, 5, 9, 12], C3 = [-8, 4, 7, 11];
const COMPANY_CHORDS = [C1, C6, C4, C1, C1, C6, C2, C5, C4, C3, C6, C4, C1, C2, C5, C1];
const COMPANY_MELODY = [
  [[0, 7, 2], [2, 9, 1], [3, 7, 1], [4, 12, 4]],
  [[0, 16, 3], [3, 14, 1], [4, 12, 4]],
  [[0, 9, 2], [2, 12, 2], [4, 9, 4]],
  [[0, 7, 6]],
  [[0, 7, 2], [2, 9, 1], [3, 7, 1], [4, 12, 4]],
  [[0, 16, 2], [2, 19, 2], [4, 16, 4]],
  [[0, 14, 3], [3, 12, 1], [4, 9, 4]],
  [[0, 14, 6]],
  [[0, 17, 3], [3, 16, 1], [4, 14, 2], [6, 12, 2]],
  [[0, 16, 4], [4, 11, 4]],
  [[0, 12, 2], [2, 14, 2], [4, 16, 4]],
  [[0, 9, 6]],
  [[0, 7, 2], [2, 12, 2], [4, 16, 4]],
  [[0, 14, 3], [3, 12, 1], [4, 9, 4]],
  [[0, 11, 2], [2, 14, 2], [4, 7, 4]],
  [[0, 12, 8]],
];

// ---------- The Water Meadows, in B flat: a piano that is in no hurry to get
// down the river, and lets most notes float.
const B1 = [0, 4, 7, 11], B4 = [-7, 5, 9, 12], B6 = [-3, 4, 7, 12], B2 = [2, 5, 9, 12], B5 = [-5, 2, 5, 11], B3 = [-8, 7, 11, 14];
const MEADOW_CHORDS = [B1, B4, B1, B4, B6, B3, B4, B5, B1, B4, B3, B6, B2, B5, B1, B4];
const MEADOW_MELODY = [
  [[0, 16, 3], [3, 19, 1], [4, 23, 4]],
  [[0, 21, 6]],
  [[0, 16, 3], [3, 14, 1], [4, 19, 4]],
  [[0, 17, 6]],
  [[0, 12, 2], [2, 16, 2], [4, 19, 4]],
  [[0, 23, 4], [4, 19, 4]],
  [[0, 21, 3], [3, 19, 1], [4, 17, 4]],
  [[0, 14, 7]],
  [[0, 16, 3], [3, 19, 1], [4, 24, 4]],
  [[0, 21, 4], [4, 17, 4]],
  [[0, 19, 6]],
  [[0, 16, 2], [2, 14, 2], [4, 12, 4]],
  [[0, 14, 3], [3, 17, 1], [4, 21, 4]],
  [[0, 19, 4], [4, 14, 4]],
  [[0, 16, 8]],
  [],
];

// `roll`: which chord note the felt piano plays at which eighth.
// `taps`: [eighth, which ear (1 same side, -1 other), soft, odd bars only].
export const TUNES = {
  day: { key: 62, tempo: 64, chords: DAY_CHORDS, melody: bars(DAY_MELODY), lead: 'kalimba',
    roll: { 0: 1, 2: 2, 4: 3, 6: 2 }, taps: [[2, -1], [6, 1], [7, 1, true, true]], brush: [0, 4] },
  night: { key: 57, tempo: 56, chords: NIGHT_CHORDS, melody: bars(NIGHT_MELODY), lead: 'kalimba',
    roll: { 0: 1, 3: 2, 6: 3 }, taps: [[3, -1, true]], brush: [0, 4] },
  winter: { key: 67, tempo: 60, chords: WINTER_CHORDS, melody: bars(WINTER_MELODY), lead: 'bell',
    roll: { 0: 1, 3: 2, 4: 3, 7: 2 }, taps: [[2, -1, true], [6, 1, true]], brush: [0] },
  high: { key: 60, tempo: 58, chords: HIGH_CHORDS, melody: bars(HIGH_MELODY), lead: 'kalimba',
    roll: { 0: 1, 2: 2, 5: 3 }, taps: [[4, -1, true], [7, 1, true, true]], brush: [0, 4] },
  meadow: { key: 58, tempo: 58, chords: MEADOW_CHORDS, melody: bars(MEADOW_MELODY), lead: 'piano',
    roll: { 1: 1, 3: 2, 5: 3 }, taps: [[7, 1, true, true]], brush: [0, 4] },
  company: { key: 65, tempo: 60, chords: COMPANY_CHORDS, melody: bars(COMPANY_MELODY), lead: 'hum',
    roll: { 0: 1, 2: 2, 4: 3, 6: 2 }, taps: [[4, -1, true]], brush: [0] },
};
export const LOOP = 16 * BAR;                             // eighths in every tune
export const stepOf = (tune) => 60 / TUNES[tune].tempo / 2; // seconds in an eighth

export const tuneFor = ({ night = 0, season = 'summer', place = 'vale', company = false } = {}) => (company ? 'company' : night > 0.5 ? 'night' : season === 'winter' ? 'winter' : place === 'alpine' ? 'high' : place === 'meadow' ? 'meadow' : 'day');

// What sounds at eighth `i` of a tune (counted from its start, never wrapped).
// Every third round the melody rests for half the loop, so an hour in the
// forest does not repeat itself every minute.
export function notesAt(i, name = 'day') {
  const tune = TUNES[name];
  const at = i % LOOP, round = Math.floor(i / LOOP), bar = Math.floor(at / BAR), s = at % BAR;
  const chord = tune.chords[bar], out = [];
  if (s === 0) { out.push({ voice: 'bass', n: chord[0] - 12, len: 6 }); out.push({ voice: 'pad', chord: chord.slice(1), len: BAR }); }
  // A slow broken chord in the felt piano.
  if (tune.roll[s]) out.push({ voice: 'felt', n: chord[tune.roll[s]], len: 4 });
  const resting = round % 3 === 2 && bar < 8;
  if (!resting) for (const [t, n, len] of tune.melody) if (t === at) out.push({ voice: tune.lead, n, len });
  // The close sounds, drifting from ear to ear.
  const side = bar % 2 ? 1 : -1;
  if (tune.brush.includes(s)) out.push({ voice: 'brush', pan: side * (s ? 0.75 : -0.75) });
  for (const [t, ear, soft, odd] of tune.taps) if (t === s && !(odd && bar % 2 === 0)) out.push({ voice: 'tap', pan: ear * side * 0.6, soft: !!soft });
  if (s === 5 && bar % 4 === 3) out.push({ voice: 'drop', pan: side * 0.5 });
  return out;
}

// The bar between two tunes: the new key's open fifth and suspended chord,
// held, with only the brush over it.
export function linkAt(s) {
  if (s === 0) return [{ voice: 'bass', n: -17, len: 6 }, { voice: 'pad', chord: [2, 7, 12], len: BAR }, { voice: 'felt', n: 2, len: 5 }, { voice: 'brush', pan: -0.6 }];
  if (s === 4) return [{ voice: 'bass', n: -5, len: 4 }, { voice: 'felt', n: 12, len: 4 }, { voice: 'brush', pan: 0.6 }];
  return s % 2 ? [] : [{ voice: 'felt', n: 7, len: 4 }];
}

// Decides what plays next. step() returns one eighth: { tune, key, secs, odd,
// notes }, and moves on.
export class Conductor {
  constructor() { this.tune = null; this.i = 0; this.link = 0; }
  step(ctx) {
    const want = tuneFor(ctx);
    if (!this.link && this.i % PHRASE === 0 && want !== this.tune) {
      this.link = this.tune ? BAR : 0; // no link before the very first note
      this.tune = want; this.i = 0;
    }
    const linking = this.link > 0;
    const pos = linking ? BAR - this.link : this.i;
    const notes = linking ? linkAt(pos) : notesAt(pos, this.tune);
    if (linking) this.link--; else this.i++;
    return { tune: this.tune, linking, key: TUNES[this.tune].key, secs: stepOf(this.tune), odd: pos % 2 === 1, notes };
  }
}
