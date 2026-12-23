// What the water can turn. A little wheel by the brook turns whatever stands
// beside it, and wooden cogs carry the turning on, from side to side, to
// whatever they touch. Everything answers in its own way, and nobody says so
// beforehand: put something there and see (docs/DESIGN.md, “Water”).
//   move – how it moves (world/turningView.js), or null if it does not
//   beat – which eighths of a round it is heard on, and `tone` as what
//   does – something that comes of it: 'craft' (a workshop, faster), 'water' (a bed, faster)
export const TURNED = {
  birdhouse: { move: 'spin', tone: 'peep', beat: [6], says: 'The birdhouse goes round. Whoever lives there has not moved out. They get in when the door comes past.' },
  planter: { move: 'spin', tone: 'brush', beat: [0, 4], says: 'The flowers turn, so that each of them gets the sun for a while. The bees have to walk to keep up.' },
  bench: { move: 'rock', tone: 'creak', beat: [0, 4], says: 'A bench that rocks. Nobody can say any longer that you built it only to look at.' },
  bench_two: { move: 'rock', tone: 'creak', beat: [0, 4], says: 'It rocks slowly, as if two people sat there who agreed about how fast.' },
  arbour: { move: 'rock', tone: 'brush', beat: [0, 4], says: 'The whole green room sways a little. It is like sitting in a tree without the climbing.' },
  cat_basket: { move: 'rock', tone: 'brush', beat: [2, 6], says: 'The basket rocks. There is no longer any question of where the cat sleeps.' },
  ship_vane: { move: 'sail', tone: 'creak', beat: [1, 5], says: 'Up and down, up and down. The ship has gone to sea at last, on the end of a pole.' },
  owl_shelf: { move: 'nod', tone: 'tok', beat: [0, 2, 4, 6], says: 'Eleven owls, nodding in time. They agree with everything. It is good for the self-confidence to walk past.' },
  wicker_goose: { move: 'waddle', tone: 'honk', beat: [0, 3, 4], says: 'The goose has begun to waddle on the spot. It looks as if it had thought of something, and was on its way home to write it down.' },
  lantern: { move: 'spin', tone: 'tink', beat: [3, 7], says: 'The lantern turns. In the evening the light goes round the valley like somebody looking for their glasses.' },
  snow_lantern: { move: 'spin', tone: 'tink', beat: [3, 7], says: 'The lantern turns, and the light falls out between the stones in new places all the time.' },
  torch: { move: 'nod', tone: 'brush', beat: [0, 4], says: 'The torch bows to everybody who walks past. It is a very polite torch.' },
  year_pole: { move: 'spin', tone: 'tink', beat: [0, 3, 6], says: 'All the seasons go round while you watch. It takes about four seconds. It felt longer when you picked them.' },
  cairn: { move: 'shake', tone: 'tok', beat: [0, 1, 4, 5], says: 'The stones rattle, and the little tree on top holds on. It will be a tough one.' },
  kiln: { move: 'puff', tone: 'puff', beat: [0, 4], says: 'It has a bellows now, and breathes in and out. Tobben says that this is what they sound like when they dream.' },
  beehive: { move: null, says: 'The wheel tried. The bees came out and looked at it. Then it stopped trying.' },
  log_rack: { move: 'shake', tone: 'tok', beat: [0, 3, 6], says: 'The logs lie and jump. One could dry them like this, or play on them.' },
  woodpile: { move: 'shake', tone: 'tok', beat: [1, 4, 7], says: 'The woodpile rattles. The sticks sort themselves with the small ones at the bottom. It is not known why.' },
  rowboat: { move: 'rock', tone: 'creak', beat: [0, 4], says: 'The old ferry rocks as if she had water under her. The flowers are a little seasick.' },
  fence: { move: null, says: 'The fence stood still. That is what a fence is for.' },
  wattle: { move: null, says: 'The fence stood still. That is what a fence is for.' },
  notice_board: { move: 'nod', tone: 'brush', beat: [0, 4], says: 'The notes flap, as if everybody wanted something at once.' },
  campfire: { move: null, tone: 'puff', beat: [0, 4], does: 'craft', says: 'There is a spit that turns by itself. Whatever is in the pot is done sooner, and nothing sticks to the bottom.' },
  workbench: { move: null, tone: 'saw', beat: [0, 2, 4, 6], does: 'craft', says: 'The bench has a saw that goes by water. You only need to hold the other end.' },
  sawmill: { move: null, tone: 'saw', beat: [0, 4], does: 'craft', says: 'The brook saws. It is slower than the river and quicker than you, and it never needs to stretch its back.' },
  carpentry: { move: null, tone: 'tok', beat: [0, 2, 3, 4, 6, 7], does: 'craft', says: 'A lathe that turns by itself! There will be a great many round things now.' },
  lathe: { move: null, tone: 'brush', beat: [0, 2, 4, 6], says: 'The lathe goes by itself now. All that is left for you is to decide when to stop.' },
  carving: { move: null, tone: 'brush', beat: [0, 4], does: 'craft', says: 'The grindstone turns, and the knives have never been so sharp. The owls will get ears.' },
  garden_bed: { move: null, tone: 'drip', beat: [1, 4, 6], does: 'water', says: 'Small ladles lift the water out of the brook and tip it into the bed. Everything there grows faster.' },
  nursery: { move: null, tone: 'drip', beat: [1, 4, 6], says: 'Every pot gets a drop on its head when its turn comes. They stand in a row and wait for it.' },
  cabin: { move: null, tone: 'tok', beat: [0], says: 'The whole house ticks, very softly. In here it is always about to be now.' },
  home_halvard: { move: null, tone: 'tok', beat: [0, 4], says: 'Halvard has looked behind the stove, found the axle, and gone to fetch something to fasten to it.' },
  home_isa: { move: null, tone: 'tink', beat: [2], says: 'Isa has hung a spoon on the end of the axle. Now it stirs the honey.' },
  home_tobben: { move: null, tone: 'creak', beat: [0, 4], says: 'Tobben’s bed rocks. Tobben has not come out to complain. Tobben has not come out at all.' },
  home_raskin: { move: null, tone: 'tok', beat: [0], says: 'Raskin came out, looked at the cogs for a long time, and said: “So that is what the trees were for.”' },
  home_solve: { move: null, tone: 'tok', beat: [0, 1, 2, 3, 4, 5, 6, 7], says: 'Sölve’s drawings go past the window, one after the other. It is an owl who flies. Well. It is an owl who falls.' },
};
export const OTHERWISE = { move: null, tone: 'tok', beat: [0], says: 'Something in there has begun to tick.' };
export const PACE = ['It stands still', 'It turns slowly', 'It turns steadily', 'It turns so that it splashes'];
export const CRAFTS = 0.65;  // of the time it takes otherwise
export const DRINKS = 1.3;   // a bed right beside the brook, wheel or no wheel
export const WATERS = 1.6;   // times as fast
