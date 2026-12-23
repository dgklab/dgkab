// Sailing between places (data/places.js). Pure.
//
// The state always holds the place you are in, exactly as it did when there
// was only one, so every other system can go on reading `state.trees` and
// `state.buildings`. What belongs to the other places waits in
// `state.elsewhere[id]`, with the play time it was left at.
import { PLACES, PLACE_BY_ID } from '../data/places.js';
import { generateTerrain, generateTrees } from '../core/worldgen.js';

// Everything that belongs to the ground rather than to the forester.
export const OF_THE_PLACE = ['trees', 'buildings', 'modules', 'sites', 'forage', 'jobs', 'bookmarks', 'frame', 'worn', 'brook'];

export const placeOf = (state) => PLACE_BY_ID[state.place] ?? PLACES[0];
export const otherPlaces = (state) => PLACES.filter((p) => p.id !== placeOf(state).id && (!p.after || state.poi[p.after] || state.elsewhere?.[p.id]));
// A boat can be had at any dock you have built, and where it once set you down.
export const canSail = (state) => state.buildings.some((b) => b.type === 'dock') || !!placeOf(state).landing;

// Move the state to another place. Returns { first, since }: whether it is
// the first time, and the seconds of play that have passed there meanwhile.
// The caller builds a new Game from the state and lets it `growFor(since)`.
export function travelTo(state, id) {
  const from = placeOf(state), to = PLACE_BY_ID[id];
  if (!to || to === from) return null;
  const left = { player: { ...state.player }, at: state.playTime };
  for (const k of OF_THE_PLACE) left[k] = state[k];
  state.elsewhere = { ...state.elsewhere, [from.id]: left };
  const there = state.elsewhere[id];
  delete state.elsewhere[id];
  state.place = id;
  if (there) {
    for (const k of OF_THE_PLACE) state[k] = there[k];
    state.worn ??= {}; state.brook ??= null;
    state.player = { ...there.player };
    return { first: false, since: Math.max(0, state.playTime - there.at) };
  }
  const terrain = generateTerrain(state.seed, id), { trees, nextId } = generateTrees(terrain, state.seed);
  // Ids are shared by all places, so nothing is ever mistaken for another.
  const shift = state.nextId;
  for (const t of trees) t.id += shift;
  state.nextId = shift + nextId;
  Object.assign(state, { trees, buildings: [], modules: [], sites: null, forage: null, jobs: [], bookmarks: [], frame: null, worn: {}, brook: null });
  state.player = { x: terrain.start.x + 0.5, z: terrain.start.z + 0.5, lv: 0 };
  return { first: true, since: 0 };
}

// Time spent with the game closed passes everywhere.
export function awayEverywhere(state, seconds) { for (const p of Object.values(state.elsewhere ?? {})) p.at -= seconds; }
