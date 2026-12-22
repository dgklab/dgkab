// What lives in the water, and what else the water carries (systems/fishing.js).
// Everything that is caught is let go again. Data only.
//
// A fish: { id, name, desc, cm: [least, most], weight, colors: [back, belly],
//   water: which waters ('river' | 'mere' | 'pond' | 'sea'),
//   places?: only there, seasons?: only then, when?: 'day' | 'night' }
export const FISH = [
  { id: 'minnow', name: 'Minnow', cm: [4, 9], weight: 8, colors: ['#8a8f5c', '#e6e2c8'], slim: 1.2, bars: '#5f6740', water: ['river', 'pond'],
    desc: 'Smaller than the hook, and not in the least sorry about it.' },
  { id: 'trout', name: 'Brown Trout', cm: [18, 46], weight: 10, colors: ['#8c6a3c', '#e8cf96'], spots: '#b8382c', water: ['river'],
    desc: 'Red spots, each with a pale ring round it, as if somebody had been given a very small brush and a whole winter.' },
  { id: 'perch', name: 'Perch', cm: [14, 38], weight: 10, colors: ['#6f7f3c', '#e7c56a'], slim: 0.82, bars: '#3c4a26', water: ['mere', 'pond'],
    desc: 'Striped, spiny and cross about everything. Children catch it first, and never forget it.' },
  { id: 'roach', name: 'Roach', cm: [12, 30], weight: 8, colors: ['#7f97a0', '#eef0ea'], slim: 0.88, water: ['mere', 'pond', 'river'],
    desc: 'Silver, with red eyes, like someone who has been reading too late.' },
  { id: 'pike', name: 'Pike', cm: [45, 110], weight: 3, colors: ['#5c6b34', '#d9d39a'], slim: 1.45, spots: '#c9cc8a', water: ['mere'],
    desc: 'It has been lying under the same lily leaf since before you came. It lets you hold it as a favour.' },
  { id: 'eel', name: 'Eel', cm: [40, 90], weight: 4, colors: ['#4a4a38', '#b9a96a'], slim: 2.7, water: ['river', 'mere', 'pond'], when: 'night',
    desc: 'It was born in a sea nobody has shown it on a map, and it is on its way back.' },
  { id: 'burbot', name: 'Burbot', cm: [30, 70], weight: 6, colors: ['#6b5a3c', '#d8c394'], slim: 1.4, spots: '#3f3423', water: ['river', 'mere'], seasons: ['winter'],
    desc: 'One whisker, and a coat like moss. The only one in the lake who looks forward to January.' },
  { id: 'sea_trout', name: 'Sea Trout', cm: [35, 80], weight: 6, colors: ['#6f8796', '#f2f1ea'], spots: '#2d3a44', water: ['sea'], seasons: ['spring', 'autumn'],
    desc: 'A brown trout that went to sea, and came home in silver.' },
  { id: 'flounder', name: 'Flounder', cm: [15, 40], weight: 8, colors: ['#8d7a56', '#f1ead8'], water: ['sea'], flat: true,
    desc: 'Both eyes on the one side. It made that choice when it was young and has stood by it.' },
  { id: 'herring', name: 'Herring', cm: [14, 26], weight: 10, colors: ['#4f7f9a', '#eef3f2'], water: ['sea'],
    desc: 'There is never one herring. The others are waiting just below, and would like it back.' },
  { id: 'moonfish', name: 'Moon Char', cm: [20, 40], weight: 4, colors: ['#9fd8d0', '#f3fbf6'], water: ['pond', 'river'], places: ['vale'], when: 'night', glow: true,
    desc: 'Pale, and a little brighter than the lantern. The silverwoods drink the same water.' },
  { id: 'grayling', name: 'Grayling', cm: [20, 48], weight: 9, colors: ['#7d8ea0', '#e9dff0'], slim: 1.1, bars: '#68788c', water: ['river'], places: ['alpine'],
    desc: 'A fin like a sail, in five colours that only show when it turns.' },
  { id: 'char', name: 'Arctic Char', cm: [22, 60], weight: 9, colors: ['#5a6e6a', '#e8774a'], spots: '#f0b9a0', water: ['mere'], places: ['alpine'],
    desc: 'It was left behind by the ice ten thousand years ago, with a sunset on its belly to remember it by.' },
  { id: 'tench', name: 'Tench', cm: [20, 50], weight: 7, colors: ['#5f6a34', '#c9b45a'], slim: 0.85, water: ['pond'], places: ['meadow'], seasons: ['spring', 'summer'],
    desc: 'Olive green and soft as a slipper. They say the other fish rub against it when they are ill.' },
  { id: 'bream', name: 'Bream', cm: [25, 60], weight: 8, colors: ['#8f7f58', '#e3d6a8'], slim: 0.68, water: ['mere'], places: ['meadow'],
    desc: 'As wide as a tray, and just as talkative.' },
  { id: 'crucian', name: 'Crucian Carp', cm: [12, 32], weight: 8, colors: ['#b58a36', '#f0d27c'], water: ['pond'], places: ['meadow'],
    desc: 'A gold coin that somebody dropped in the pond, long ago, and which has done well.' },
];
export const FISH_BY_ID = Object.fromEntries(FISH.map((f) => [f.id, f]));
export const WATERS = { river: 'The river', mere: 'The lake', pond: 'A pond', sea: 'The sea' };

// Now and then something else is on the hook. The letters come in order.
export const LETTERS = [
  'To whoever finds this. I have written a great many letters that nobody answered, so I have stopped putting addresses on them.',
  'Today I planted a willow where the bank was falling in. It is as long as my arm. I told it that I have time.',
  'The heron has decided that I am a post. I have never been so proud.',
  'Rain for nine days. The willow is standing in water up to its knees, and looks delighted.',
  'Somebody downstream fells trees, and plants again. I can hear it when the wind is right. Thank you.',
  'My hands have grown too old for the oars. I have given the boat away. She was glad to go.',
  'The willow reaches across the whole bend now. I sat under it until it got dark, and did not think about one single thing.',
  'This is the last bottle. I have run out, and it turns out that I have said it. Plant something by the water, if you like. Then we have met.',
];
export const LETTER_FROM = '—\u00a0E.';
