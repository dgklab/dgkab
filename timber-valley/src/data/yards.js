// Yards that grow from being used (docs/DESIGN.md, “A place of its own”).
// `seed`: what one begins with, the best first. `with`: what belongs there.
// `asks`: what the place leaves for you to find, and the answers. No answer is
// better than another; each leaves something of its own and has a name in it.
export const REACH = 7; // steps from the heart of a yard to what belongs to it
export const YARDS = {
  timber: {
    name: 'The timber yard', seed: ['workbench', 'sawmill', 'watermill', 'carpentry', 'carving'],
    with: ['workbench', 'sawmill', 'watermill', 'carpentry', 'carving', 'log_rack', 'woodpile', 'kiln', 'lathe', 'dye_pot', 'storage_yard', 'drying_shed', 'treatment_shed', 'loading_station', 'finishing_studio', 'design_workshop'],
    trodden: [3, 6], // work done here before the grass wears, and before it is a yard
    asks: [
      { id: 'logs', model: 'y_logs', from: 2, says: 'logs lying in the wet grass', line: 'They were laid down for a moment. The grass is growing over them.', ways: [
        { say: 'Up on two beams', model: 'y_stack', says: 'logs, up in the dry', reply: 'Now the wind can get at them.', name: 'Dry Beams' },
        { say: 'Split them for winter', model: 'y_split', says: 'firewood, and more to split', reply: 'It smells of resin all the way to the trees.', name: 'Splinter Yard' },
        { say: 'Keep one to sit on', model: 'y_seat', says: 'a log to sit on', reply: 'Room for you, and for one more.', name: 'Sitting Log' }] },
      { id: 'hat', model: 'y_hat', from: 2, says: 'a hat on a stump', line: 'It is not yours. Somebody has sat here and watched you work.', ways: [
        { say: 'Put up a hook for it', model: 'y_hook', says: 'a hook, and mostly a hat on it', reply: 'Whoever it is knows where it hangs.', name: 'Hat Hook' },
        { say: 'Set a cup beside it', model: 'y_cup', says: 'two cups on a stump', reply: 'In the evening the cup is empty.', name: 'Two Cups' }] },
    ],
  },
  home: {
    name: 'The homestead', seed: ['cabin'],
    with: ['campfire', 'bench', 'bench_two', 'arbour', 'lantern', 'torch', 'notice_board', 'garden_bed', 'planter', 'beehive', 'birdhouse', 'cat_basket', 'woodpile', 'fence', 'wattle', 'wicker_goose', 'snow_lantern', 'year_pole', 'owl_shelf', 'home_halvard', 'home_isa', 'home_tobben', 'home_raskin', 'home_solve'],
    trodden: [1, 2], // mornings
    asks: [
      { id: 'flat', model: 'y_flat', from: 2, says: 'a place where the grass lies flat', line: 'Somebody has sat here in the night, looking at your window.', ways: [
        { say: 'Lay a warm flat stone', model: 'y_stone', says: 'a stone that keeps the sun', reply: 'It is still warm long after dark.', name: 'Warmstone' },
        { say: 'Leave a light on', model: 'y_lamp', says: 'a light, for whoever it is', reply: 'It can be seen from the edge of the wood.', name: 'Lamplight' },
        { say: 'Sow flowers there', model: 'y_bloom', says: 'flowers where somebody sat', reply: 'They come up in the shape of somebody sitting.', name: 'Flower Seat' }] },
    ],
  },
};
export const YARD_IDS = Object.keys(YARDS);
// What people say who have taken to working there.
export const AT_WORK = ['I hope you do not mind. One works better where somebody else has been working.', 'I had a hat like that once. I still have, it seems.'];
