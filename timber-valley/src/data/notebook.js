// Somebody lived here before you: Ember Stillwood (data/legend.js). They wrote the letters in the bottles
// (data/fish.js), and left a page of a notebook at every landmark. The pages
// may be found in any order; the journal puts them right. Pure.
import { POIS } from './world.js';

export const PAGES = [
  { poi: 'old_cabin', when: 'First spring', text: 'Roof on. It leaks in four places, which is fewer than yesterday. I have hung the axe over the door, so that I can find it in the dark.' },
  { poi: 'waterfall', when: 'First summer', text: 'Washed my only shirt under the fall and sat on the stones until it was dry. That was the whole day. I would not change it.' },
  { poi: 'elder_oak', when: 'First autumn', text: 'I had thought of felling the big one for beams. I walked round it three times, went home, and apologised from the doorway.' },
  { poi: 'lookout', when: 'Second winter', text: 'From up here, the smoke from my chimney is the only smoke. I had thought that would feel lonely. It feels like a candle in a window.' },
  { poi: 'workshop_ruin', when: 'Third spring', text: 'Built a proper workshop across the stream, so as not to wake the birds at home. The good blade is wrapped in oilcloth. One day somebody will be glad of it. It may be me.' },
  { poi: 'mist_pool', when: 'Third summer', text: 'The pale trees only seed by the pool. I came at night to see how they do it. They wait until you stop looking.' },
  { poi: 'alpine_landing', when: 'Fourth summer', text: 'Rowed north until there were mountains on both sides. Tarred the landing before I went home. Somebody must have done it before me, so it was my turn.' },
  { poi: 'mountain_hut', when: 'Fifth winter', text: 'Caught by snow for six days in the refuge. There was wood, and tea, and a drawing of a house so large that somebody must have been caught here for a month.' },
  { poi: 'old_mill', when: 'Sixth autumn', text: 'Tried to get the old wheel to turn, and very nearly did. Sat in it and ate my sandwiches instead. It is a good wheel for that.' },
  { poi: 'glacier', when: 'Sixth autumn', text: 'Put my ear to the ice. It says the same as the stream at home, only much more slowly.' },
  { poi: 'high_cairn', when: 'Eighth summer', text: 'Laid my stone. Counted the others: two hundred and eleven. I have not met one of them, and I have been in company all day.' },
  { poi: 'meadow_landing', when: 'Tenth spring', text: 'The river went on, so I did too. It is low and green here, and nobody asks the water to be anywhere else.' },
  { poi: 'ring_stones', when: 'Tenth spring', text: 'Sat in the ring when the cherries let go. I had it in my hair all the way home and told nobody, as there was nobody to tell. So I am telling you.' },
  { poi: 'heron_hide', when: 'Twelfth summer', text: 'Built a box on legs to watch the herons from. The herons come to look at the box. We have both learned a great deal.' },
  { poi: 'weaver_hut', when: 'Twentieth autumn', text: 'A child at the weaver’s asked what I do all day. I said that I plant trees I will never sit under. “Who will, then?” I have thought about it ever since, and I am looking forward to meeting you.' },
  { poi: 'grandmother_willow', when: 'Fortieth spring', text: 'Forty springs. My knees make it more. I once carved a very small door in this tree, for no reason. If you have found it: come in.' },
];
export const LAST_PAGE = { when: 'The first page', text: 'It was at the front all along. “For whoever has the cabin after me. The roof leaks in four places. The axe is over the door. Everything else you will find by yourself, and you have all the time there is.”' };
export const PAGE_AT = Object.fromEntries(PAGES.map((p) => [p.poi, p]));

export const pagesFound = (state) => PAGES.filter((p) => state.poi[p.poi]).length;
export const wholeNotebook = (state) => pagesFound(state) === PAGES.length;
export const everyLandmarkHasOne = () => POIS.every((p) => PAGE_AT[p.id]);
