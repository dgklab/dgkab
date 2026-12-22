// What grows in a kitchen bed. A bed is sown once and keeps coming back: it
// grows at its own pace, waits when it is ripe, and never withers.
export const CROPS = [
  { id: 'peas', name: 'Peas', kind: 'peas', desc: 'Sweetest straight from the pod, standing up.' },
  { id: 'potatoes', name: 'Potatoes', kind: 'potatoes', desc: 'Digging for them is the best part. Every time a surprise.' },
  { id: 'rhubarb', name: 'Rhubarb', kind: 'rhubarb', desc: 'Leaves like umbrellas. Something is always asleep underneath.' },
  { id: 'squash', name: 'Squash', kind: 'squash', desc: 'It grows while you look away, and then it is enormous.' },
];
export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));
export const GROW = 10 * 60; // seconds from sown to ripe
export const PICK = 3;
export const STAGE_WORDS = ['just sown', 'coming up', 'in full leaf', 'ripe'];
