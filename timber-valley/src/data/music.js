// The music: one slow, sixteen-bar loop (about a minute) with close, soft
// sounds in it: fingertips on wood, a palm brushing cloth, a water drop.
// Written out as data; audio/audio.js plays it.
//
// Time is counted in eighth notes, eight to a bar. Pitches are semitones above
// the key note: D by day, A below it at night.

export const TEMPO = 64;               // quarter notes a minute
export const BAR = 8;                  // eighths in a bar
export const STEP = 60 / TEMPO / 2;    // seconds in an eighth
export const SWING = 0.12;             // off-beats come this much of a step late
export const KEY = { day: 62, night: 57 };

// One chord a bar: [bass, ...voicing].
const HOME = [0, 4, 11, 14], B_MINOR = [-3, 0, 4, 7], G = [-7, 4, 9, 12], A_SUS = [-5, 2, 7, 12], F_SHARP = [4, 7, 11, 14], E_MINOR = [2, 5, 9, 12];
export const CHORDS = [
  HOME, B_MINOR, G, A_SUS, HOME, F_SHARP, G, A_SUS,
  E_MINOR, A_SUS, HOME, B_MINOR, E_MINOR, G, A_SUS, HOME,
];

// The melody, a bar at a time: [eighth, pitch, length in eighths].
const M = [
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
export const MELODY = M.flatMap((bar, b) => bar.map(([s, n, len]) => [b * BAR + s, n, len]));
export const LOOP = CHORDS.length * BAR;   // eighths in the loop

// What sounds at eighth `i` (counted from the start of the music, never
// wrapped). `round` is how many times the loop has been heard: the melody
// rests every third round and the night leaves half of it out, so an hour in
// the forest does not repeat itself every minute.
export function notesAt(i, { night = false } = {}) {
  const at = i % LOOP, round = Math.floor(i / LOOP), bar = Math.floor(at / BAR), s = at % BAR;
  const chord = CHORDS[bar], out = [];
  if (s === 0) { out.push({ voice: 'bass', n: chord[0] - 12, len: 6 }); out.push({ voice: 'pad', chord: chord.slice(1), len: BAR }); }
  // A slow broken chord in the felt piano.
  const roll = { 0: 1, 2: 2, 4: 3, 6: 2 }[s];
  if (roll && !(night && s === 6)) out.push({ voice: 'felt', n: chord[roll], len: 4 });
  const resting = round % 3 === 2 && bar < 8;
  const half = night && bar % 4 > 1;
  if (!resting && !half) for (const [t, n, len] of MELODY) if (t === at) out.push({ voice: 'kalimba', n, len });
  // The close sounds, drifting from ear to ear.
  const side = bar % 2 ? 1 : -1;
  if (s === 0 || s === 4) out.push({ voice: 'brush', pan: side * (s ? 0.75 : -0.75) });
  if ((s === 2 || s === 6 || (s === 7 && bar % 2)) && !(night && s !== 2)) out.push({ voice: 'tap', pan: s === 2 ? -side * 0.6 : side * 0.6, soft: s === 7 });
  if (s === 5 && bar % 4 === 3) out.push({ voice: 'drop', pan: side * 0.5 });
  return out;
}
