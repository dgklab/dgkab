// How long it takes to put a building together before one’s eyes, and in which
// order its pieces come. What is seen: world/raising.js.
export const FALL = 0.42; // seconds for a piece to come down
export const lasts = (pieces) => Math.max(1, Math.min(4.6, 0.9 + pieces * 0.03));
// When each piece begins, 0…1 of the time there is: low ones first, and those as high as each other from one side to the other.
export function order(list) {
  const at = list.map((p, i) => [p.low * 6 + (p.x + p.z) * 0.35, i]).sort((a, b) => a[0] - b[0]), out = new Array(list.length);
  at.forEach(([, i], n) => { out[i] = list.length > 1 ? n / (list.length - 1) : 0; }); return out;
}
