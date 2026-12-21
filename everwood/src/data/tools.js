// Felling tools. The best tool the player owns is used automatically.
// power – damage per swing; interval – seconds between swings.
export const TOOLS = [
  { id: 'hatchet', name: 'Stone Hatchet', tier: 1, power: 1.0, interval: 0.78, motion: 'chop', sound: 'stone',
    desc: 'Fells pine and birch.' },
  { id: 'felling_axe', name: 'Felling Axe', tier: 2, power: 1.6, interval: 0.66, motion: 'chop', sound: 'steel',
    desc: 'Fells oak and cedar, and everything faster.' },
  { id: 'bow_saw', name: 'Bow Saw', tier: 3, power: 2.3, interval: 0.5, motion: 'saw', sound: 'saw',
    desc: 'Cuts silverwood and makes light work of all timber.' },
];
export const TOOL_BY_ID = Object.fromEntries(TOOLS.map((t) => [t.id, t]));
