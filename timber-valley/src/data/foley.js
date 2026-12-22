// The voice of each timber when struck, as parameters for the synthesised
// chop and saw in audio/audio.js. No recordings: everything is generated.
//   thunk  – body: start and end pitch (Hz) and decay (s) of the low knock
//   crack  – fibres: band centre (Hz), Q, level and length (s) of a noise burst
//   tone   – a resonance that rings on after the strike: [Hz, level, decay s]
//   grit   – resin or bark: small crackles after the strike, 0–1
//   saw    – band centre (Hz) for the saw's rasp
export const FOLEY = {
  pine:       { thunk: [170, 75, 0.17], crack: [1500, 1.1, 0.45, 0.09], tone: null, grit: 0.5, saw: 1800,
    note: 'Soft and a little sticky: resin crackles after each strike.' },
  birch:      { thunk: [205, 95, 0.13], crack: [2200, 0.9, 0.5, 0.07], tone: null, grit: 0.8, saw: 2100,
    note: 'Bright and quick, with the papery tear of its bark.' },
  oak:        { thunk: [120, 48, 0.26], crack: [950, 1.6, 0.35, 0.12], tone: [210, 0.04, 0.3], grit: 0.1, saw: 1500,
    note: 'Deep and dull: a heavy knock that you feel more than hear.' },
  cedar:      { thunk: [150, 70, 0.2], crack: [1300, 2.2, 0.38, 0.1], tone: [430, 0.05, 0.45], grit: 0.2, saw: 1900,
    note: 'Hollow and warm, with a woody ring like a drum.' },
  spruce:     { thunk: [185, 82, 0.15], crack: [1750, 1.8, 0.42, 0.08], tone: [560, 0.035, 0.35], grit: 0.35, saw: 2000,
    note: 'Light and ringing: the sound boards are made of.' },
  willow:     { thunk: [175, 85, 0.13], crack: [1600, 0.8, 0.34, 0.08], tone: null, grit: 0.15, saw: 1700,
    note: 'Soft and damp: more of a pat than a knock.' },
  cherry:     { thunk: [145, 62, 0.21], crack: [1250, 1.7, 0.38, 0.1], tone: [330, 0.045, 0.4], grit: 0.1, saw: 1700,
    note: 'Round and warm, with a low hum that stays in the wood.' },
  silverwood: { thunk: [160, 90, 0.15], crack: [2400, 2.6, 0.3, 0.06], tone: [1320, 0.03, 1.1], grit: 0, saw: 2300,
    note: 'Clear and glassy: a faint bell lingers in the air.' },
};
export const foleyFor = (sp) => FOLEY[sp] ?? FOLEY.pine;
