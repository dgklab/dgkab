// Yards that grow from being used (docs/DESIGN.md, “A place of its own”).
// `seed`: what one begins with, the best first. `with`: what belongs there.
// `asks`: what the place leaves for you to find, and the answers. No answer is
// better than another; each leaves something of its own and has a name in it.
export const REACH = 7; // steps from the heart of a yard to what belongs to it
export const YARDS = {
  timber: {
    name: 'The timber yard', by: 'workbench', seen: 'A timber yard, by the look of it', seed: ['workbench', 'sawmill', 'watermill', 'carpentry', 'carving'],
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
    name: 'The homestead', by: 'cabin', seen: 'It looks lived in here', seed: ['cabin'],
    with: ['campfire', 'bench', 'bench_two', 'arbour', 'lantern', 'torch', 'notice_board', 'garden_bed', 'planter', 'beehive', 'birdhouse', 'cat_basket', 'woodpile', 'fence', 'wattle', 'wicker_goose', 'snow_lantern', 'year_pole', 'owl_shelf', 'home_halvard', 'home_isa', 'home_tobben', 'home_raskin', 'home_solve'],
    trodden: [1, 2], // mornings
    asks: [
      { id: 'flat', model: 'y_flat', from: 2, says: 'a place where the grass lies flat', line: 'Somebody has sat here in the night, looking at your window.', ways: [
        { say: 'Lay a warm flat stone', model: 'y_stone', says: 'a stone that keeps the sun', reply: 'It is still warm long after dark.', name: 'Warmstone' },
        { say: 'Leave a light on', model: 'y_lamp', says: 'a light, for whoever it is', reply: 'It can be seen from the edge of the wood.', name: 'Lamplight' },
        { say: 'Sow flowers there', model: 'y_bloom', says: 'flowers where somebody sat', reply: 'They come up in the shape of somebody sitting.', name: 'Flower Seat' }] },
    ],
  },
  // `soon`: what has been done there before the second question.
  garden: {
    name: 'The garden', by: 'kitchen bed', seen: 'It has become a garden', seed: ['garden_bed'], wide: 0.72, soon: 5,
    with: ['garden_bed', 'planter', 'beehive', 'nursery', 'birdhouse', 'arbour', 'bench', 'fence', 'wattle', 'wicker_goose'],
    trodden: [1, 4], // sown or picked
    asks: [
      { id: 'row', model: 'y_row', from: 1.6, says: 'seedlings in a straight row', line: 'You did not sow them. And nothing sows itself that straight.', ways: [
        { say: 'Give them sticks', model: 'y_sticks', says: 'sticks, and something climbing', reply: 'They are at the top before you have turned around.', name: 'Climbing Row' },
        { say: 'Let them flower', model: 'y_flowers', says: 'a row in flower', reply: 'Now the bees know about it too.', name: 'Flower Row' },
        { say: 'Set a chair beside them', model: 'y_chair', says: 'a chair to wait in', reply: 'Whoever sowed them may want to see how it went.', name: 'Waiting Chair' }] },
      { id: 'bite', model: 'y_bite', from: 1.6, says: 'a turnip with one bite out of it', line: 'Small teeth. Then it was put back in the earth, the right way up.', ways: [
        { say: 'Leave a bowl out', model: 'y_bowl', says: 'a small bowl, always empty', reply: 'It is empty in the morning. It has also been washed.', name: 'Empty Bowl' },
        { say: 'Sow one row more', model: 'y_more', says: 'a row that is not for you', reply: 'It is eaten from the far end, a little at a time.', name: 'Shared Row' },
        { say: 'Hang up some spoons', model: 'y_spoons', says: 'spoons that ring in the wind', reply: 'They scare nobody. Some nights they ring without a wind.', name: 'Ringing Spoons' }] },
    ],
  },
  shore: {
    name: 'The waterside', by: 'dock', seen: 'Somebody keeps a boat here, one would think', seed: ['dock'], wide: 0.85, soon: 6,
    with: ['dock', 'rowboat', 'stilt_house', 'bench', 'bench_two', 'lantern', 'torch', 'campfire', 'watermill'],
    trodden: [1, 4], // fish pulled up, crossings, mornings with a line out
    asks: [
      { id: 'post', model: 'y_post', from: 2, says: 'a post with a rope around it', line: 'You did not put it there. The rope goes down into the water, and is tied to something.', ways: [
        { say: 'Pull it up', model: 'y_bell', says: 'a small bell, green from the lake', reply: 'There was a bell in the other end. It still rings.', name: 'Lake Bell' },
        { say: 'Tie a knot of your own', model: 'y_knots', says: 'a post with two knots', reply: 'Now there are two knots on it, side by side.', name: 'Two Knots' },
        { say: 'Leave it as it is', model: 'y_post', says: 'a rope with something at the end', reply: 'Some evenings it moves a little.', name: 'Slack Rope' }] },
      { id: 'prints', model: 'y_prints', from: 2, says: 'a row of wet footprints', line: 'They come up out of the water, and end here. None of them go back.', ways: [
        { say: 'Lay out a towel', model: 'y_towel', says: 'a towel that is never quite dry', reply: 'In the morning it is damp, and neatly folded.', name: 'Towel Shore' },
        { say: 'Set a light there', model: 'y_lamp', says: 'a light by the water', reply: 'It shines a long way out.', name: 'Low Light' },
        { say: 'Stand beside them', model: 'y_feet', says: 'two pairs of footprints', reply: 'Yours are bigger. A little.', name: 'Barefoot Shore' }] },
    ],
  },
};
export const YARD_IDS = Object.keys(YARDS);
// What people say who have taken to working there.
export const AT_WORK = ['I hope you do not mind. One works better where somebody else has been working.', 'I had a hat like that once. I still have, it seems.'];
