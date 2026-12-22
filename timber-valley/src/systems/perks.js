// What mastery levels do. Every perk named in data/world.js has its effect
// here or is read from here, so the text and the game cannot drift apart.
// Pure: no DOM or rendering.
import { level } from './progress.js';
import { buildingCost } from '../data/buildings.js';
import { STAGE_ANCIENT } from '../data/species.js';

export const has = (state, skill, lvl) => level(state, skill) >= lvl;

// Forestry 7 and Cultivation 6: special trees nearby give off a faint glow;
// Exploration 2: so do landmarks not yet visited. Returns [{ x, z, kind }].
export function shimmerSpots(game, radius = 18) {
  const s = game.state, p = s.player, out = [];
  const sense = has(s, 'forestry', 7);
  for (const t of s.trees) {
    if (t.stump) continue;
    if (!(t.golden || (sense && t.stage === STAGE_ANCIENT))) continue;
    if (Math.hypot(t.x + 0.5 - p.x, t.z + 0.5 - p.z) < radius) out.push({ x: t.x + 0.5, z: t.z + 0.5, kind: t.golden ? 'golden' : 'ancient' });
  }
  if (has(s, 'exploration', 2)) {
    for (const [id, at] of Object.entries(game.terrain.pois)) {
      if (s.poi[id] || !at) continue;
      if (Math.hypot(at.x + 0.5 - p.x, at.z + 0.5 - p.z) < radius + 8) out.push({ x: at.x + 0.5, z: at.z + 0.5, kind: 'landmark' });
    }
  }
  return out;
}

// Exploration 3 and 5: walking speed.
export const walkMultiplier = (state) => (has(state, 'exploration', 3) ? 1.12 : 1) * (has(state, 'exploration', 5) ? 1.1 : 1);
// Exploration 4: wildlife is noticed from further away.
export const noticeMultiplier = (state) => (has(state, 'exploration', 4) ? 1.6 : 1);
// Architecture 3: building lights reach further and shine warmer.
export const lightBoost = (state) => (has(state, 'architecture', 3) ? 1.35 : 1);
// Architecture 5: walls stack one storey higher (four storeys).
export const maxWallLevel = (state) => (has(state, 'architecture', 5) ? 3 : 2);
// Architecture 4: free-build pieces take one board fewer (never none). The
// saving is stored on the piece so removing it refunds what was paid.
export function moduleCost(state, def, mat) {
  const cost = buildingCost(def, mat);
  if (!has(state, 'architecture', 4) || !def.slot) return { cost, saved: 0 };
  const key = `${mat}_${def.slot.tag}`;
  if ((cost[key] || 0) <= 1) return { cost, saved: 0 };
  return { cost: { ...cost, [key]: cost[key] - 1 }, saved: 1 };
}
// Architecture 2: a building leaves offcuts, tied up as kindling.
export const offcuts = (state, def) => (has(state, 'architecture', 2) && !def.module && Object.keys(buildingCost(def, def.slot?.options[0])).length ? 1 : 0);
// Cultivation 6: a planted tree reaching maturity may turn out golden.
export const GOLDEN_CHANCE = 0.12;
