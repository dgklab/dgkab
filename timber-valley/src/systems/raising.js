// How long it takes to put a building together before one’s eyes, and in which
// order its pieces come. What is seen: world/raising.js.
export const FALL = 0.42; // seconds for a piece to come down
export const lasts = (pieces) => Math.max(1, Math.min(4.6, 0.9 + pieces * 0.03));
// Something added to what stands already: a wall, a chair. That is over almost at once.
export const adds = (pieces) => Math.max(FALL + 0.06, Math.min(1.1, FALL + pieces * 0.02));
// When each piece begins, 0…1 of the time there is: low ones first, and those as high as each other from one side to the other.
export function order(list) {
  const at = list.map((p, i) => [p.low * 6 + (p.x + p.z) * 0.35, i]).sort((a, b) => a[0] - b[0]), out = new Array(list.length);
  at.forEach(([, i], n) => { out[i] = list.length > 1 ? n / (list.length - 1) : 0; }); return out;
}
// Those who are near enough stop and look on until it stands. Not who sits down, is in the middle of a talk, is on the way with
// something to say, or has waited for a bridge: nothing holds them.
export const NEAR = 11;
export function lookOn(people, at, secs, waiting = null) {
  const list = people.filter((v) => v !== waiting && v.state !== 'sit' && !(v.talk > 0) && !v.told && Math.hypot(v.x - at.x, v.z - at.z) < NEAR);
  for (const v of list) { v.watch = { x: at.x, z: at.z }; v.pause = Math.max(v.pause ?? 0, secs + 1.2); v.greeted = true; } return list;
}
