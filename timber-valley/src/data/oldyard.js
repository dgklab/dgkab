// Ember’s old yard (systems/oldyard.js, docs/DESIGN.md, “Ember’s old yard”):
// what lies under the brambles in worlds begun from 2.26 on. Each is found,
// taken down, and may be raised again on its own stones, or anywhere else.
//
// type: what can stand there again · near: how far from Ember’s cabin it lies ·
// size · gives: what is sound · rot: how much goes on the pile · found: what is
// under the brambles · told: what one sees when it is down. A question each,
// and never how many there are.
export const RUINS = [
  { id: 'bench', type: 'workbench', near: [3.4, 6], size: [1, 1], gives: { pine_log: 2, branch: 2 }, rot: 2,
    name: 'A workbench', found: 'The roof fell, but every tool still hangs in place.', told: 'The last nail is empty. The smallest one is gone.' },
  { id: 'rack', type: 'log_rack', near: [2.8, 9], size: [1, 1], gives: { pine_log: 4 }, rot: 2,
    name: 'A log rack', found: 'It fell over, still full.', told: 'Cut for a winter. Never burnt.' },
  { id: 'saw', type: 'sawmill', near: [7, 12], size: [2, 2], gives: { pine_plank: 4, oak_log: 2 }, rot: 4,
    name: 'A saw shed', found: 'A half-sawn beam lies on the carriage.', told: 'Nobody stops there.' },
  { id: 'house', type: 'cabin', near: [9, 16], size: [2, 3], gives: { birch_plank: 4, window_frame: 1 }, rot: 6,
    name: 'A small house', found: 'Inside stands a bed, made up.', told: 'The sheets still have their folds. Nobody ever slept here.' },
];
export const RUIN_BY_ID = Object.fromEntries(RUINS.map((r) => [r.id, r]));
export const OVERGROWN = { name: 'Brambles', line: 'Something lies underneath.', say: 'Clear them away', down: 'Take it down', up: (name) => `Build ${name}` };
export const STONES = { name: 'Old stones', line: (name, saves) => (saves ? `Here you save ${saves}.` : `There is room for ${name}.`), beside: (name) => `Close to your ${name}.`, on: 'On its old stones, for less', later: (name) => `There is room here for ${name}, for less than elsewhere.` };
export const PILE = {
  name: 'The pile', day: 'It is dry. It would burn best when it is dark.', dusk: 'Dry, and dark enough.', light: 'Light it',
  none: 'A ring of stones. Many have sat here.', ash: 'Only ash now. The stones are still warm.', feed: 'Lay branches on it',
  burns: ['A small fire, and a good one.', 'It crackles, and the dark takes a step back.', 'It can be seen from the other side of the water.', 'It roars. It must be seen from the mountains.'],
  told: { kicker: 'Dusk', title: 'The pile is dry', line: '' },
  first: { title: 'It catches at once', told: 'The stones are worn from sitting. Where did everybody go?' },
};
