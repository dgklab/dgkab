// Timber quality. Every felled tree is graded from how cleanly it was cut and
// how long it had grown. Fine and Exquisite timber is set aside per species and
// used for the next building made of that species, which then looks richer.
// Quality changes how things look, never how many you get.
import { SPECIES_BY_ID, STAGE_ANCIENT } from '../data/species.js';

export const GRADES = ['Common', 'Fine', 'Exquisite'];
export const GRADE_NOTES = [
  '',
  'Tight, even grain.',
  'Flawless heartwood, rich with colour.',
];

// 0 Common, 1 Fine, 2 Exquisite. `chop` is { hits, clean }.
export function gradeFor(tree, chop) {
  if (tree.stage === STAGE_ANCIENT) return 2;
  const sp = SPECIES_BY_ID[tree.sp];
  const clean = chop.hits ? chop.clean / chop.hits : 0;
  const maturity = Math.min(1, (tree.age || 0) / (sp.growSec * 3));
  const score = 0.65 * clean + 0.35 * maturity;
  return score >= 0.85 ? 2 : score >= 0.5 ? 1 : 0;
}

const stockOf = (state, sp) => (state.graded[sp] ??= [0, 0]);

export function addGraded(state, sp, grade) {
  if (grade > 0) stockOf(state, sp)[grade - 1]++;
}

// Best grade set aside for a species (0 if none).
export function bestStock(state, sp) {
  const st = state.graded?.[sp];
  return st ? (st[1] > 0 ? 2 : st[0] > 0 ? 1 : 0) : 0;
}

// Use the best graded timber of a species; returns the grade used.
export function takeBest(state, sp) {
  const g = bestStock(state, sp);
  if (g) stockOf(state, sp)[g - 1]--;
  return g;
}
